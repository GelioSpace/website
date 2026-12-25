import { once } from 'node:events';
import { createServer, type IncomingMessage } from 'node:http';
import { join as joinPath } from 'node:path';
import type { Readable } from 'node:stream';
import { buffer, text } from 'node:stream/consumers';

import busboy from 'busboy';

import type { Chat, User } from 'grammy/types';
import { z } from 'zod';

import { createBot } from './bot.ts';
import { resident } from '@geliospace/database/schema';
import { sqliteDatabase } from '@geliospace/database/sqlite';
import type { StickerTemplates } from './stickers/draw.ts';
import { botInfo, boss, deputy } from './fixtures.ts';

export { anya, bob, boss, deputy, guest, publicChat, residentsChat } from './fixtures.ts';

export const testToken = '1:test';

const migrations = joinPath(import.meta.dirname, '../../../packages/database/migrations');

const buttonSchema = z.object({
  text: z.string(),
  callback_data: z.string().optional(),
  url: z.string().optional(),
  web_app: z.object({ url: z.string() }).optional(),
});
const keyboardSchema = z.object({ inline_keyboard: z.array(z.array(buttonSchema)) });
export type Keyboard = z.infer<typeof keyboardSchema>;

/** What the bot sends with most methods. Telegram reads more; the tests look at no more. */
// A form with files carries numbers as text, as Telegram accepts them.
const fieldsSchema = z.object({
  chat_id: z.coerce.number().optional(),
  user_id: z.coerce.number().optional(),
  message_id: z.coerce.number().optional(),
  ephemeral_message_id: z.number().optional(),
  ephemeral_message_parameters: z.object({ receiver_user_id: z.number() }).optional(),
  text: z.string().optional(),
  reply_markup: z.unknown().optional(),
  scope: z.object({ chat_id: z.number().optional() }).optional(),
});

/** A pop-up a button answered with. */
export const answerSchema = z.object({
  text: z.string().optional(),
  show_alert: z.boolean().optional(),
  url: z.string().optional(),
});

/** One person's menu as the bot set it: the commands, or none where it took them away. */
const menuSchema = z.object({
  scope: z.object({ chat_id: z.number() }),
  language_code: z.string().optional(),
  commands: z.array(z.object({ command: z.string(), description: z.string() })).optional(),
});

interface Message {
  chatId: number;
  id: number;
  text: string;
  keyboard?: Keyboard;
  /** The only person who sees it. */
  onlyFor?: number;
}

interface Call {
  method: string;
  /** What the bot sent: JSON as it is, or the fields of a form with files in it. */
  payload: Record<string, unknown>;
}

/** The bot together with a Telegram that remembers messages, so that a test can tell a whole story. */
export async function telegram({
  stickers,
  appUrl,
}: { stickers?: StickerTemplates; appUrl?: string } = {}) {
  const database = sqliteDatabase(':memory:', migrations);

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

  const answer = (method: string, payload: Record<string, unknown>) => {
    const refuse = (code: number, description: string) => ({
      ok: false,
      error_code: code,
      description,
    });
    const accept = (result: unknown) => ({ ok: true, result });
    const fields = fieldsSchema.parse(payload);
    const chatId = fields.chat_id;
    const userId = fields.user_id;

    const refusal = refusals.get(method);
    if (refusal !== undefined) return refuse(refusal.code, refusal.description);
    if (method === 'getChatMember') {
      if (userId === botInfo.id) {
        return accept({ status: rights === undefined ? 'member' : 'administrator', ...rights });
      }
      if (
        chatId !== undefined &&
        userId !== undefined &&
        people.get(chatId)?.has(userId) === true
      ) {
        return accept({ status: 'member' });
      }
      return refuse(400, 'Bad Request: member not found');
    }
    calls.push({ method, payload });
    const scoped = fields.scope?.chat_id;
    if (scoped !== undefined && strangers.has(scoped)) {
      return refuse(400, 'Bad Request: chat not found');
    }
    if (method === 'sendMessage') {
      if (chatId === undefined) return refuse(400, 'Bad Request: chat_id is empty');
      if (strangers.has(chatId)) {
        return refuse(403, "Forbidden: bot can't initiate conversation with a user");
      }
      const onlyFor = fields.ephemeral_message_parameters?.receiver_user_id;
      const message = {
        chatId,
        id: ++lastId,
        ...content(fields),
        ...(onlyFor === undefined ? {} : { onlyFor }),
      };
      messages.push(message);
      return accept({ message_id: message.id, date: 0, chat: { id: chatId }, text: message.text });
    }
    if (method === 'editMessageText' || method === 'editEphemeralMessageText') {
      const isEphemeral = method === 'editEphemeralMessageText';
      const edited = isEphemeral ? fields.ephemeral_message_id : fields.message_id;
      const message = messages.find(
        ({ chatId: chat, id, onlyFor }) =>
          chat === chatId && id === edited && (onlyFor !== undefined) === isEphemeral,
      );
      if (message === undefined) return refuse(400, 'Bad Request: message to edit not found');
      const next = content(fields);
      if (
        next.text === message.text &&
        JSON.stringify(next.keyboard) === JSON.stringify(message.keyboard)
      ) {
        return refuse(400, 'Bad Request: message is not modified');
      }
      delete message.keyboard;
      Object.assign(message, next);
    }
    if (method === 'pinChatMessage' && fields.message_id !== undefined)
      pinned.add(fields.message_id);
    if (method === 'unpinChatMessage' && fields.message_id !== undefined) {
      pinned.delete(fields.message_id);
    }
    if (method === 'unbanChatMember' && chatId !== undefined && userId !== undefined) {
      people.get(chatId)?.delete(userId);
    }
    if (method === 'createChatInviteLink') return accept({ invite_link: 'https://t.me/+once' });
    if (method === 'sendMediaGroup') return accept([]);
    return accept(true);
  };

  // Telegram's side of the HTTP calls, on a port of its own, so that the bot is tested with what it
  // really sends.
  const server = createServer((incoming, outgoing) => {
    const path = incoming.url ?? '';
    const method = path.slice(path.lastIndexOf('/') + 1);
    const reply = async () => {
      try {
        const payload = await readPayload(incoming);
        outgoing.setHeader('content-type', 'application/json');
        outgoing.end(JSON.stringify(answer(method, payload)));
      } catch (error) {
        outgoing.statusCode = 500;
        outgoing.end(String(error));
      }
    };
    void reply();
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  server.unref();
  const address = server.address();
  if (address === null || typeof address === 'string')
    throw new Error('The fake Telegram has no port');

  const { bot, everyMinute, publishMenus, miniappApi } = createBot({
    token: testToken,
    superadmins: [boss.id, deputy.id],
    database,
    ...(stickers === undefined ? {} : { stickers }),
    ...(appUrl === undefined ? {} : { appUrl }),
    client: { apiRoot: `http://127.0.0.1:${String(address.port)}` },
  });
  bot.botInfo = botInfo;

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

  /** Picks a command from the menu that nobody else in the group sees. */
  const whisper = (from: User, text: string, chat: Chat) =>
    say(from, text, chat, { message_id: 0, ephemeral_message_id: ++lastId });

  /** Edits the last message somebody said, as Telegram's "Edit" does. */
  const edit = async (from: User, text: string, chat: Chat = privately(from)) => {
    await update({ edited_message: { ...written(from, chat, lastSaid, text), edit_date: 1 } });
    return last(chat)?.text;
  };

  return {
    bot,
    miniappApi,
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
    whisper,
    edit,
    demote: () => (rights = undefined),
    service: (from: User, chat: Chat, content: object) =>
      update({ message: { message_id: ++lastId, date: 0, chat, from, ...content } }),

    /** Presses a button by what is written on it and returns the pop-up. */
    press: async (from: User, label: string, chat: Chat = privately(from), on = last(chat)) => {
      const button = on?.keyboard?.inline_keyboard.flat().find(({ text }) => text === label);
      if (on === undefined || button?.callback_data === undefined) {
        throw new Error(`No button "${label}" on "${String(on?.text)}"`);
      }
      const before = calls.length;
      await update({
        callback_query: {
          id: '1',
          from,
          chat_instance: '1',
          data: button.callback_data,
          message: {
            // Telegram gives such messages no usual number.
            ...(on.onlyFor === undefined
              ? { message_id: on.id }
              : { message_id: 0, ephemeral_message_id: on.id, receiver_user: from }),
            date: 1,
            chat,
            text: on.text,
          },
        },
      });
      const popUp = calls.slice(before).find(({ method }) => method === 'answerCallbackQuery');
      if (popUp === undefined) throw new Error('The button kept spinning');
      return answerSchema.parse(popUp.payload);
    },

    /** What one person's menu was set to, per language: the commands, or null where it was removed. */
    menusOf: (userId: number) =>
      calls.flatMap(({ method, payload }) => {
        const menu = menuSchema.safeParse(payload);
        if (!menu.success || menu.data.scope.chat_id !== userId) return [];
        return [
          {
            method,
            language: menu.data.language_code ?? 'default',
            commands: menu.data.commands?.map(({ command }) => command) ?? null,
          },
        ];
      }),

    addResident: async ({ id, first_name: name }: User) => {
      await database.insert(resident).values({ id, name });
    },
  };
}

export type Telegram = Awaited<ReturnType<typeof telegram>>;

/** JSON as it is, or the fields of a form with files in it. */
async function readPayload(incoming: IncomingMessage): Promise<Record<string, unknown>> {
  if (incoming.headers['content-type']?.startsWith('multipart/form-data') === true) {
    return readForm(incoming);
  }
  return z.record(z.string(), z.unknown()).parse(JSON.parse(await text(incoming)));
}

async function readForm(incoming: IncomingMessage): Promise<Record<string, unknown>> {
  const payload: Record<string, unknown> = {};
  const files: Promise<void>[] = [];
  const keep = async (name: string, stream: Readable, filename: string | undefined) => {
    if (filename === undefined) throw new Error(`The file ${name} came without a name`);
    payload[name] = new File([await buffer(stream)], filename);
  };
  const form = busboy({ headers: incoming.headers });
  form.on('field', (name, value) => {
    payload[name] = value;
  });
  form.on('file', (name, stream, { filename }) => {
    files.push(keep(name, stream, filename));
  });
  incoming.pipe(form);
  await once(form, 'close');
  await Promise.all(files);
  return payload;
}

function content(fields: z.infer<typeof fieldsSchema>): Pick<Message, 'text' | 'keyboard'> {
  const keyboard = keyboardSchema.safeParse(fields.reply_markup);
  return {
    text: fields.text ?? '',
    ...(keyboard.success ? { keyboard: keyboard.data } : {}),
  };
}
