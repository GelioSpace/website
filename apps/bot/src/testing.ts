import { join as joinPath } from 'node:path';

import { GrammyError } from 'grammy';
import type { Chat, InlineKeyboardMarkup, User } from 'grammy/types';

import { createBot } from './bot.ts';
import { resident } from '@geliospace/database/schema';
import { sqliteDatabase } from '@geliospace/database/sqlite';

const migrations = joinPath(import.meta.dirname, '../../../packages/database/migrations');

export const boss: User = { id: 1, is_bot: false, first_name: 'Босс', language_code: 'ru' };
export const deputy: User = { id: 2, is_bot: false, first_name: 'Зам', language_code: 'ru' };
export const anya: User = { id: 8, is_bot: false, first_name: 'Аня', language_code: 'ru' };
export const bob: User = { id: 9, is_bot: false, first_name: 'Bob', language_code: 'ru' };
export const guest: User = { id: 7, is_bot: false, first_name: 'Гость', language_code: 'ru' };

type Group = Chat.SupergroupChat;
export const publicChat: Group = {
  id: -7,
  type: 'supergroup',
  title: 'GelioSpace',
  username: 'hackthesun',
};
export const residentsChat: Group = { id: -100, type: 'supergroup', title: 'Residents' };

interface Message {
  chatId: number;
  id: number;
  text: string;
  keyboard?: InlineKeyboardMarkup;
}

interface Call {
  method: string;
  payload: Record<string, unknown>;
}

/** The bot together with a Telegram that remembers messages, so that a test can tell a whole story. */
export function telegram() {
  const database = sqliteDatabase(':memory:', migrations);
  const { bot, everyMinute, publishMenus } = createBot({
    token: '1:test',
    superadmins: [boss.id, deputy.id],
    database,
  });
  const me = { id: 99, is_bot: true, first_name: 'Geliospace', username: 'geliospace_test_bot' };
  bot.botInfo = me as typeof bot.botInfo;

  const messages: Message[] = [];
  const calls: Call[] = [];
  const pinned = new Set<number>();
  const people = new Map<number, Set<number>>();
  /** Methods that Telegram refuses, and what it says. */
  const refusals = new Map<string, { code: number; description: string }>();
  const strangers = new Set<number>();
  let rights: Record<string, boolean> | undefined = {
    can_pin_messages: true,
    can_invite_users: true,
    can_restrict_members: true,
  };
  let lastId = 100;
  let lastUpdate = 0;

  bot.api.config.use((_previous, method, rawPayload) => {
    const payload = rawPayload as Record<string, unknown>;
    const refuse = (code: number, description: string) =>
      Promise.reject(
        new GrammyError(
          'Refused',
          { ok: false, error_code: code, description },
          method,
          rawPayload,
        ),
      );
    const accept = (result: unknown) => Promise.resolve({ ok: true, result } as never);
    const chatId = Number(payload['chat_id']);
    const userId = Number(payload['user_id']);

    const refusal = refusals.get(method);
    if (refusal !== undefined) return refuse(refusal.code, refusal.description);
    if (method === 'getChatMember') {
      if (userId === me.id) {
        return accept({ status: rights === undefined ? 'member' : 'administrator', ...rights });
      }
      if (people.get(chatId)?.has(userId) === true) return accept({ status: 'member' });
      return refuse(400, 'Bad Request: member not found');
    }
    calls.push({ method, payload });
    const scope = payload['scope'] as { chat_id?: number } | undefined;
    if (scope?.chat_id !== undefined && strangers.has(scope.chat_id)) {
      return refuse(400, 'Bad Request: chat not found');
    }
    if (method === 'sendMessage') {
      if (strangers.has(chatId)) {
        return refuse(403, "Forbidden: bot can't initiate conversation with a user");
      }
      const message = { chatId, id: ++lastId, ...content(payload) };
      messages.push(message);
      return accept({ message_id: message.id, date: 0, chat: { id: chatId }, text: message.text });
    }
    if (method === 'editMessageText') {
      const message = messages.find(
        ({ chatId: chat, id }) => chat === chatId && id === payload['message_id'],
      );
      if (message === undefined) return refuse(400, 'Bad Request: message to edit not found');
      const next = content(payload);
      if (
        next.text === message.text &&
        JSON.stringify(next.keyboard) === JSON.stringify(message.keyboard)
      ) {
        return refuse(400, 'Bad Request: message is not modified');
      }
      delete message.keyboard;
      Object.assign(message, next);
    }
    if (method === 'pinChatMessage') pinned.add(Number(payload['message_id']));
    if (method === 'unpinChatMessage') pinned.delete(Number(payload['message_id']));
    if (method === 'unbanChatMember') people.get(chatId)?.delete(userId);
    if (method === 'createChatInviteLink') return accept({ invite_link: 'https://t.me/+once' });
    return accept(true);
  });

  const update = (content: object) => bot.handleUpdate({ update_id: ++lastUpdate, ...content });
  const privately = (from: User): Chat => ({
    id: from.id,
    type: 'private',
    first_name: from.first_name,
  });
  const last = (chat: { id: number }) => messages.findLast(({ chatId }) => chatId === chat.id);

  const written = (from: User, chat: Chat, messageId: number, text: string) => {
    const [command = ''] = text.split(' ');
    return {
      message_id: messageId,
      date: 0,
      chat,
      from,
      text,
      ...(text.startsWith('/')
        ? { entities: [{ type: 'bot_command', offset: 0, length: command.length }] }
        : {}),
    };
  };
  let lastSaid = 0;

  const say = async (from: User, text: string, chat: Chat = privately(from), extra = {}) => {
    lastSaid = ++lastId;
    await update({ message: { ...written(from, chat, lastSaid, text), ...extra } });
    return last(chat)?.text;
  };

  /** Edits the last message somebody said, as Telegram's "Edit" does. */
  const edit = async (from: User, text: string, chat: Chat = privately(from)) => {
    await update({ edited_message: { ...written(from, chat, lastSaid, text), edit_date: 1 } });
    return last(chat)?.text;
  };

  return {
    api: bot.api,
    database,
    everyMinute,
    publishMenus,
    messages,
    calls,
    pinned,
    people,
    refusals,
    strangers,
    last,
    say,
    edit,
    demote: () => (rights = undefined),
    service: (from: User, chat: Chat, content: object) =>
      update({ message: { message_id: ++lastId, date: 0, chat, from, ...content } }),

    /** Presses a button by what is written on it and returns the pop-up. */
    press: async (from: User, label: string, chat: Chat = privately(from), on = last(chat)) => {
      const button = on?.keyboard?.inline_keyboard.flat().find(({ text }) => text === label);
      if (on === undefined || button === undefined || !('callback_data' in button)) {
        throw new Error(`No button "${label}" on "${String(on?.text)}"`);
      }
      const before = calls.length;
      await update({
        callback_query: {
          id: '1',
          from,
          chat_instance: '1',
          data: button.callback_data,
          message: { message_id: on.id, date: 1, chat, text: on.text },
        },
      });
      const answer = calls.slice(before).find(({ method }) => method === 'answerCallbackQuery');
      if (answer === undefined) throw new Error('The button kept spinning');
      return answer.payload as { text?: string; show_alert?: boolean; url?: string };
    },

    addResident: async ({ id, first_name: name }: User) => {
      await database.insert(resident).values({ id, name });
    },
  };
}

export type Telegram = ReturnType<typeof telegram>;

function content(payload: Record<string, unknown>): Pick<Message, 'text' | 'keyboard'> {
  const markup = payload['reply_markup'] as object | undefined;
  return {
    text: String(payload['text']),
    ...(markup !== undefined && 'inline_keyboard' in markup
      ? { keyboard: JSON.parse(JSON.stringify(markup)) as InlineKeyboardMarkup }
      : {}),
  };
}
