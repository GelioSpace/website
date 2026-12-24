import { report } from '@geliospace/service/report';
import { GrammyError, InlineKeyboard, type Api } from 'grammy';

import type { Board } from '../board/board.ts';
import { publishMenu } from '../commands.ts';
import { translator, type Translator } from '../messages.ts';
import type { Person, PresenceStore } from '../presence/store.ts';
import { isInChat, tell } from '../telegram.ts';
import type { Residents } from './store.ts';

const day = 24 * 60 * 60;
const linkDays = 7;
// Telegram does not say which language a person reads until they write to the bot themselves.
const russian = translator('ru');

/** Adding and removing residents together with everything that follows from it. */
export class Membership {
  readonly #api: Api;
  readonly #residents: Residents;
  readonly #presence: PresenceStore;
  readonly #board: Board;

  constructor(api: Api, residents: Residents, presence: PresenceStore, board: Board) {
    this.#api = api;
    this.#residents = residents;
    this.#presence = presence;
    this.#board = board;
  }

  /** Returns what the superadmin should know. */
  async add(t: Translator, person: Person, superadmin: Person): Promise<string> {
    const { name } = person;
    if (!(await this.#residents.add(person))) return t('Residents.already', { name });
    // Someone who has never opened the bot gets the menu the first time they do.
    await publishMenu(this.#api, person.id, 'resident');
    const told = await this.#tellOthers(
      superadmin,
      russian('Residents.addedBy', { name, superadmin: superadmin.name }),
    );
    const { link, failed } = await this.#createLink(person);
    const reached = await tell(
      this.#api,
      person.id,
      link === undefined
        ? russian('Residents.welcome')
        : russian('Residents.welcomeWithLink', { link }),
    );
    return [
      t('Residents.added', { name }),
      ...(failed ? [t('Residents.linkFailed')] : []),
      ...(link === undefined
        ? []
        : [
            reached
              ? t('Residents.linkSent')
              : t('Residents.linkToForward', { link, days: linkDays }),
          ]),
      ...(told ? [] : [t('Residents.notTold')]),
    ].join('\n\n');
  }

  async remove(t: Translator, id: number, superadmin: Person): Promise<string> {
    const removed = await this.#residents.remove(id);
    if (removed === undefined) return t('Residents.alreadyRemoved');
    const { name, inviteLink } = removed;
    await this.#presence.remove(id);
    await publishMenu(this.#api, id, 'guest');
    await this.#board.sync();
    const isOut = await this.#expel(id, inviteLink);
    const told = await this.#tellOthers(
      superadmin,
      russian('Residents.removedBy', { name, superadmin: superadmin.name }),
    );
    return [
      t('Residents.removed', { name }),
      ...(isOut ? [] : [t('Residents.notExpelled')]),
      ...(told ? [] : [t('Residents.notTold')]),
    ].join('\n\n');
  }

  /** Asks the superadmins about somebody from the residents' chat. False if nobody got the question. */
  async ask({ id, name }: Person, username: string | undefined): Promise<boolean> {
    const keyboard = new InlineKeyboard()
      .text(russian('Residents.buttons.approve'), `residents:approve:${id}`)
      .text(russian('Residents.buttons.decline'), `residents:decline:${id}`);
    const who = username === undefined ? name : `${name} (@${username})`;
    const reached = await Promise.all(
      this.#residents.superadmins.map((superadmin) =>
        tell(this.#api, superadmin, russian('Residents.asks', { name: who }), keyboard),
      ),
    );
    return reached.includes(true);
  }

  /** A link that works once. None if there is no chat or the person is in it already. */
  async #createLink({ id }: Person): Promise<{ link?: string; failed: boolean }> {
    const chatId = await this.#residents.chatId();
    if (chatId === undefined) return { failed: false };
    try {
      if (await isInChat(this.#api, chatId, id)) return { failed: false };
      const { invite_link: link } = await this.#api.createChatInviteLink(chatId, {
        member_limit: 1,
        expire_date: Math.floor(Date.now() / 1000) + linkDays * day,
      });
      await this.#residents.keepInviteLink(id, link);
      return { link, failed: false };
    } catch (error) {
      // For example, the bot is no longer an administrator there. The person is a resident anyway.
      if (!(error instanceof GrammyError)) throw error;
      report("Making a link to the residents' chat", error);
      return { failed: true };
    }
  }

  /** False if a superadmin has to finish the job by hand. */
  async #expel(id: number, inviteLink: string | null): Promise<boolean> {
    const chatId = await this.#residents.chatId();
    if (chatId === undefined) return true;
    try {
      if (inviteLink !== null) await this.#api.revokeChatInviteLink(chatId, inviteLink);
      // In spite of its name this removes a member, and leaves them free to be invited again.
      if (await isInChat(this.#api, chatId, id)) await this.#api.unbanChatMember(chatId, id);
      return true;
    } catch (error) {
      // For example, the chat's administrators cannot be removed by a bot.
      if (!(error instanceof GrammyError)) throw error;
      report("Removing somebody from the residents' chat", error);
      return false;
    }
  }

  /** True if every other superadmin has got the message. */
  async #tellOthers(author: Person, text: string): Promise<boolean> {
    const reached = await Promise.all(
      this.#residents.superadmins
        .filter((id) => id !== author.id)
        .map((id) => tell(this.#api, id, text)),
    );
    return !reached.includes(false);
  }
}
