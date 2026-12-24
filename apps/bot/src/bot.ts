import { coordinates, links, openDay, walkFromMetroMinutes } from '@geliospace/space';
import { Bot, type ApiClientOptions, type Context } from 'grammy';

import type { Hono } from 'hono';

import { Board } from './board/board.ts';
import { boardCommands } from './board/commands.ts';
import { BoardStore } from './board/store.ts';
import { publishMenu } from './commands.ts';
import type { Database } from '@geliospace/database';
import { miniappApi } from './miniapp/api.ts';
import { AppButton } from './miniapp/button.ts';
import { translatorFor, translatorForLanguage } from './messages.ts';
import { PresenceActions } from './presence/actions.ts';
import { personOf, Presence } from './presence/commands.ts';
import { PresenceStore } from './presence/store.ts';
import { residentsCommands } from './residents/commands.ts';
import { Membership } from './residents/membership.ts';
import { Residents } from './residents/store.ts';
import { stickerCommands } from './stickers/commands.ts';
import type { StickerTemplates } from './stickers/draw.ts';

export interface BotOptions {
  token: string;
  /** Telegram ids of those who decide who is a resident. */
  superadmins: readonly number[];
  database: Database;
  /** The pictures for /qr. The worker has no files next to it, so it goes without. */
  stickers?: StickerTemplates;
  /** Where people's phones find the app, https only. Without it there is no app and no button. */
  appUrl?: string;
  /** How requests reach Telegram. Tests answer them in Telegram's place. */
  client?: ApiClientOptions;
}

export interface GeliospaceBot {
  bot: Bot;
  /** Marks expire by themselves, so the pinned message has to be looked at about once a minute. */
  everyMinute: () => Promise<void>;
  /** What the app asks, under /api. */
  miniappApi: Hono;
  /** Gives every resident and superadmin their own menu, for when the list changed while the bot was off. */
  publishMenus: () => Promise<void>;
}

/** The bot itself. How updates reach it (polling or webhook) is up to the entry point. */
export function createBot({
  token,
  superadmins,
  database,
  stickers,
  appUrl,
  client,
}: BotOptions): GeliospaceBot {
  const bot = new Bot(token, client === undefined ? {} : { client });
  const residents = new Residents(database, superadmins);
  const presenceStore = new PresenceStore(database);
  const appButton = new AppButton(bot, appUrl);
  const board = new Board(bot.api, new BoardStore(database), presenceStore, residents, appButton);
  const actions = new PresenceActions(bot.api, presenceStore);
  const presence = new Presence(presenceStore, residents, board, actions, appButton);
  const membership = new Membership(bot.api, residents, presenceStore, board);

  /** Everything the bot can do, for the role of whoever asks. In a group only what everyone can use. */
  const help = async (ctx: Context) => {
    const t = translatorFor(ctx);
    const person = personOf(ctx);
    const isPrivate = ctx.chat?.type === 'private';
    await ctx.reply(
      [
        t('Bot.help', { chat: links.chat }),
        ...(isPrivate && (await residents.has(person?.id)) ? [t('Bot.helpResidents')] : []),
        ...(isPrivate && residents.isSuperadmin(person?.id) ? [t('Bot.helpSuperadmins')] : []),
      ].join('\n\n'),
    );
  };

  bot.command('help', async (ctx) => {
    const person = personOf(ctx);
    if (ctx.chat.type === 'private' && person !== undefined) {
      await publishMenu(ctx.api, person.id, await residents.roleOf(person.id));
    }
    await help(ctx);
  });

  bot.command('start', async (ctx) => {
    const t = translatorFor(ctx);
    const person = personOf(ctx);
    if (ctx.chat.type !== 'private' || person === undefined) {
      await help(ctx);
      return;
    }
    // The sticker inside the door opens ?start=bye.
    if (ctx.match === 'bye') {
      await ctx.reply(await presence.leave(ctx, person));
      await board.sync();
      return;
    }
    if (ctx.match === 'notify') {
      await ctx.reply(await presence.waitInPrivate(ctx));
      return;
    }
    // The sticker at the door opens t.me/<bot>?start=here, the pinned message may open ?start=who.
    if (ctx.match === 'here' || ctx.match === 'who') {
      if (ctx.match === 'here' && (await residents.has(person.id))) {
        await ctx.reply(await presence.arrive(ctx, person));
        await board.sync();
      }
      await presence.show(ctx);
      return;
    }
    await publishMenu(ctx.api, person.id, await residents.roleOf(person.id));
    // One message: first what people come for, whether anyone is there, then how to say they are coming.
    await presence.show(ctx, {
      lead: t('Bot.start'),
      tail: `${t('Bot.startComing')}\n\n${t('Bot.startLinks')}`,
    });
  });

  bot.command('when', async (ctx) => {
    const t = translatorFor(ctx);
    await ctx.reply(`${t('Space.schedule', openDay)}\n\n${t('Space.otherDays')}\n${links.chat}`);
  });

  bot.command('where', async (ctx) => {
    const t = translatorFor(ctx);
    await ctx.replyWithLocation(coordinates.latitude, coordinates.longitude);
    await ctx.reply(
      [
        t('Space.walk', { minutes: walkFromMetroMinutes }),
        t('Space.address'),
        t('Space.gate'),
        links.chat,
      ].join('\n\n'),
    );
  });

  bot.on('message:new_chat_members', async (ctx) => {
    const people = ctx.message.new_chat_members.filter((member) => !member.is_bot);
    const [first] = people;
    if (first === undefined) return;
    // The greeting is for newcomers, and residents have been here before.
    if (ctx.chat.id === (await residents.chatId())) return;
    const t = translatorForLanguage(first.language_code);
    await ctx.reply(
      t('Bot.welcome', {
        name: people.map((person) => person.first_name).join(', '),
        schedule: t('Space.schedule', openDay),
        otherDays: t('Space.otherDays'),
      }),
    );
  });

  bot.use(
    presence.commands(),
    boardCommands(board, residents),
    residentsCommands(residents, membership),
    stickerCommands(residents, stickers),
  );

  // Anything else in private, a greeting or a command the bot does not know, gets the buttons instead of
  // silence. In a group the bot keeps quiet, since most of what is written there is not for it.
  bot.chatType('private').on('message', async (ctx) => {
    await presence.show(ctx, { lead: translatorFor(ctx)('Bot.unknown') });
  });

  return {
    bot,
    miniappApi: miniappApi({ bot, token, residents, store: presenceStore, actions, board }),
    everyMinute: async () => {
      // The board's link to the app holds the bot's name.
      await bot.init();
      await board.sync();
      await presence.askWhoIsLeaving(bot.api);
      await board.remindOnSunday(Date.now());
    },
    publishMenus: async () => {
      for (const id of await residents.ids()) {
        await publishMenu(bot.api, id, await residents.roleOf(id));
      }
    },
  };
}
