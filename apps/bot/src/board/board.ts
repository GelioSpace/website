import { GrammyError, type Api } from 'grammy';

import type { AppButton } from '../miniapp/button.ts';
import type { ChatLanguages } from '../language/store.ts';
import { translator, type Translator } from '../messages.ts';
import type { PresenceStore, Status } from '../presence/store.ts';
import type { Residents } from '../residents/store.ts';
import { openDay } from '@geliospace/space';

import { dayOf, isPast } from '../presence/time.ts';
import { boardKeyboard, describeInPublic } from '../presence/view.ts';
import type { BoardStore, Pinned, Place } from './store.ts';

/** On Sundays, when the board reminds the chat that it is the open day. */
const sundayReminderAt = '11:00';

/**
 * One message for the whole chat cannot follow each reader's language. Until /language says otherwise,
 * it is what our chat speaks.
 */
const usualLanguage = 'ru';

/** The pinned message in the public chat, and the announcement when guests are welcome. */
export class Board {
  readonly #api: Api;
  readonly #store: BoardStore;
  readonly #presence: PresenceStore;
  readonly #residents: Residents;
  readonly #appButton: AppButton;
  readonly #languages: ChatLanguages;

  constructor(
    api: Api,
    store: BoardStore,
    presence: PresenceStore,
    residents: Residents,
    appButton: AppButton,
    languages: ChatLanguages,
  ) {
    this.#api = api;
    this.#store = store;
    this.#presence = presence;
    this.#residents = residents;
    this.#appButton = appButton;
    this.#languages = languages;
  }

  async isBoard(chatId: number | undefined, messageId: number | undefined): Promise<boolean> {
    const board = await this.#store.get();
    return board !== undefined && board.chatId === chatId && board.messageId === messageId;
  }

  /** Puts the board into a chat and pins it there without a sound. The previous one retires. */
  async post(place: Place): Promise<void> {
    const t = await this.#translatorFor(place.chatId);
    const previous = await this.#store.get();
    const status = await this.#presence.status(Date.now());
    const text = describeInPublic(t, status, await this.#residents.ids());
    const { message_id: messageId } = await this.#api.sendMessage(place.chatId, text, {
      ...inTopic(place),
      disable_notification: true,
      reply_markup: boardKeyboard(t, status.open, this.#appButton.inGroup(t)),
    });
    const announcementId = previous?.chatId === place.chatId ? previous.announcementId : null;
    await this.#store.set({ ...place, messageId, text, announcementId });
    await this.#api.pinChatMessage(place.chatId, messageId, { disable_notification: true });
    if (previous !== undefined) await this.#retire(previous, place.chatId);
    await this.sync();
  }

  /** Brings the messages in the chat in line with who is in the hangar now. */
  async sync(): Promise<void> {
    const status = await this.#presence.status(Date.now());
    const board = await this.#store.get();
    if (board === undefined) return;
    if (await this.#updateText(board, status)) await this.#updateAnnouncement(board, status.open);
  }

  /** False if the board is no longer there. */
  async #updateText(board: Pinned, status: Status): Promise<boolean> {
    const t = await this.#translatorFor(board.chatId);
    const text = describeInPublic(t, status, await this.#residents.ids());
    if (text === board.text) return true;
    const result = await this.#edit(board.chatId, board.messageId, text, {
      reply_markup: boardKeyboard(t, status.open, this.#appButton.inGroup(t)),
    });
    if (result === 'done') await this.#store.setText(board.messageId, text);
    // Somebody deleted the message or removed the bot. A superadmin can post a new one.
    if (result === 'gone') await this.#store.forget(board.messageId);
    return result !== 'gone';
  }

  async #updateAnnouncement(board: Pinned, open: boolean): Promise<void> {
    const { announcementId } = board;
    if (open && announcementId === null) {
      const t = await this.#translatorFor(board.chatId);
      if (!(await this.#store.claimAnnouncement())) return;
      try {
        const message = await this.#api.sendMessage(
          board.chatId,
          t('Board.opened'),
          inTopic(board),
        );
        await this.#store.setAnnouncement(message.message_id);
      } catch (error) {
        await this.#store.setAnnouncement(null);
        throw error;
      }
    } else if (!open && announcementId !== null) {
      const isSent = announcementId !== 0;
      if (isSent && (await this.#closeAnnouncement(board.chatId, announcementId)) === 'later') {
        return;
      }
      await this.#store.setAnnouncement(null);
    }
  }

  /** The announcement stays in the history, so it must not go on inviting people. */
  async #closeAnnouncement(chatId: number, messageId: number) {
    const t = await this.#translatorFor(chatId);
    return this.#edit(chatId, messageId, t('Board.closed'));
  }

  async #retire(previous: Pinned, newChatId: number): Promise<void> {
    const { chatId, messageId, announcementId } = previous;
    const t = await this.#translatorFor(chatId);
    const result = await this.#edit(chatId, messageId, t('Board.moved'));
    if (result === 'done') await this.#api.unpinChatMessage(chatId, messageId);
    if (chatId !== newChatId && announcementId !== null && announcementId !== 0) {
      await this.#closeAnnouncement(chatId, announcementId);
    }
  }

  async #translatorFor(chatId: number): Promise<Translator> {
    return translator((await this.#languages.of(chatId)) ?? usualLanguage);
  }

  async #edit(
    chatId: number,
    messageId: number,
    text: string,
    options: Parameters<Api['editMessageText']>[3] = {},
  ): Promise<'done' | 'gone' | 'later'> {
    try {
      await this.#api.editMessageText(chatId, messageId, text, options);
      return 'done';
    } catch (error) {
      if (!(error instanceof GrammyError)) throw error;
      if (/message is not modified/i.test(error.description)) return 'done';
      if (error.error_code === 403 || /message to edit not found/i.test(error.description)) {
        return 'gone';
      }
      // Too many edits at once. The next sync, at most a minute away, catches up.
      if (error.error_code === 429) return 'later';
      throw error;
    }
  }

  /**
   * On a Sunday morning, a word under the board: people are usually in today, the board says who
   * is coming, and residents who are coming should say so. Once a Sunday, without a sound.
   */
  async remindOnSunday(now: number): Promise<void> {
    const { date, sunday } = dayOf(now);
    if (!sunday || !isPast(sundayReminderAt, now) || isPast(openDay.closes, now)) return;
    const pinned = await this.#store.get();
    if (pinned === undefined || !(await this.#store.claimSunday(date))) return;
    const t = await this.#translatorFor(pinned.chatId);
    await this.#api.sendMessage(pinned.chatId, t('Board.sunday', openDay), {
      ...inTopic(pinned),
      disable_notification: true,
      reply_parameters: { message_id: pinned.messageId, allow_sending_without_reply: true },
    });
  }
}

function inTopic({ threadId }: Place): { message_thread_id?: number } {
  return threadId === null ? {} : { message_thread_id: threadId };
}
