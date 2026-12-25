import { sql } from 'drizzle-orm';
import { check, integer, real, sqliteTable, text } from 'drizzle-orm/sqlite-core';

// After a change here run `pnpm migration` and make the new tables STRICT, see the README.

/** Superadmins are not here: they come from the settings of the server. */
export const resident = sqliteTable('resident', {
  id: integer('user_id').primaryKey(),
  name: text().notNull(),
  /** The personal link to the residents' chat, kept to be revoked when the person is removed. */
  inviteLink: text('invite_link'),
});

/** People from the residents' chat who wait for a superadmin to confirm them. */
export const residentRequest = sqliteTable('resident_request', {
  id: integer('user_id').primaryKey(),
  name: text().notNull(),
});

/** One row at most, like every table with `onlyRow`. */
export const residentsChat = sqliteTable(
  'residents_chat',
  { onlyRow: integer('id').primaryKey(), chatId: integer('chat_id').notNull() },
  (table) => [check('residents_chat_one_row', sql`${table.onlyRow} = 1`)],
);

/** Chats the bot was told to speak one language in. In the others it follows whoever writes. */
export const chatLanguage = sqliteTable(
  'chat_language',
  {
    chatId: integer('chat_id').primaryKey(),
    language: text({ enum: ['en', 'ru', 'hy'] }).notNull(),
  },
  (table) => [check('chat_language_known', sql`${table.language} in ('en', 'ru', 'hy')`)],
);

/** Who is in the hangar or plans to come. A row is worthless after `until` and gets deleted. */
export const presence = sqliteTable(
  'presence',
  {
    id: integer('user_id').primaryKey(),
    name: text().notNull(),
    state: text({ enum: ['here', 'coming'] }).notNull(),
    /** Unix time in milliseconds. Empty for a person who is there or did not say when. */
    arrivesAt: integer('arrives_at'),
    /** When the mark expires by itself. People forget to say they have left. */
    until: integer().notNull(),
    /** What the person is coming for, in their words: "паять". Empty if they did not say. */
    note: text(),
    /** Telegram's language of the person, to ask them in it whether they are still there. */
    language: text(),
    /** When they were asked, so they are asked once. */
    askedAt: integer('asked_at'),
  },
  (table) => [check('presence_state', sql`${table.state} in ('here', 'coming')`)],
);

/** Who asked to be told in private when it opens. Told once, then forgotten; expires with the day. */
export const waiting = sqliteTable('waiting', {
  id: integer('user_id').primaryKey(),
  /** Telegram's language of the person, to tell them in it. */
  language: text(),
  until: integer().notNull(),
});

/** The row exists while guests are welcome. */
export const opening = sqliteTable(
  'opening',
  {
    onlyRow: integer('id').primaryKey(),
    /**
     * Who said guests are welcome, and when. The residents answer for the guests together; this is
     * a record, not a host. Empty in a row from before it was kept.
     */
    openedBy: integer('opened_by'),
    openedByName: text('opened_by_name'),
    openedAt: integer('opened_at'),
  },
  (table) => [check('opening_one_row', sql`${table.onlyRow} = 1`)],
);

/** The pinned message in the public chat. */
export const board = sqliteTable(
  'board',
  {
    onlyRow: integer('id').primaryKey(),
    chatId: integer('chat_id').notNull(),
    /** The topic, in a chat that has them. */
    threadId: integer('thread_id'),
    messageId: integer('message_id').notNull(),
    /** What the message says now, so that it is not edited for nothing. */
    text: text().notNull(),
    /** The message about being open for guests. 0 while it is being sent, empty when there is none. */
    announcementId: integer('announcement_id'),
    /** The Sunday, as 2026-12-20, of the last Sunday reminder, so it goes out once. */
    sundayReminder: text('sunday_reminder'),
  },
  (table) => [check('board_one_row', sql`${table.onlyRow} = 1`)],
);

export type Place = (typeof temperature.$inferSelect)['place'];

/** The latest reading of each sensor, copied by the keeper from Home Assistant. */
export const temperature = sqliteTable(
  'temperature',
  {
    place: text({ enum: ['office', 'downstairs'] }).primaryKey(),
    celsius: real().notNull(),
    /** When the sensor last spoke, not when the keeper asked. Unix time in milliseconds. */
    measuredAt: integer('measured_at').notNull(),
  },
  (table) => [check('temperature_place', sql`${table.place} in ('office', 'downstairs')`)],
);
