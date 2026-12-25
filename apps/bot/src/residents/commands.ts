import { locales } from '@geliospace/i18n';
import { Composer, InlineKeyboard, Keyboard } from 'grammy';

import { translator, translatorFor, type BotContext } from '../messages.ts';
import { personOf } from '../presence/commands.ts';
import { missingRights } from '../telegram.ts';
import type { Membership } from './membership.ts';
import type { Residents } from './store.ts';

/** Telegram's limit for one choice. */
const mostAtOnce = 10;

/** Superadmins keep the list of residents in private, so that people are not discussed in front of all. */
export function residentsCommands(
  residents: Residents,
  membership: Membership,
): Composer<BotContext> {
  const composer = new Composer<BotContext>();

  composer.command('residents', async (ctx) => {
    const t = translatorFor(ctx);
    if (!residents.isSuperadmin(ctx.from?.id)) {
      await ctx.reply(t('Residents.superadminsOnly'));
    } else if (ctx.chat.type !== 'private') {
      await ctx.reply(t('Residents.inPrivate'));
    } else {
      const { text, keyboard } = await list(ctx);
      await ctx.reply(text, { reply_markup: keyboard });
    }
  });

  // Written in the residents' chat. Those who are in it already then ask to be put on the list.
  composer.command('link', async (ctx) => {
    const t = translatorFor(ctx);
    if (!residents.isSuperadmin(ctx.from?.id)) {
      await ctx.reply(t('Residents.superadminsOnly'));
      return;
    }
    // A chat with a public name is open to everyone, so it cannot be the residents' own.
    if (ctx.chat.type !== 'supergroup' || ctx.chat.username !== undefined) {
      await ctx.reply(t('Residents.whereToLink'));
      return;
    }
    const missing = await missingRights(ctx.api, ctx.chat.id, ctx.me.id, [
      'can_invite_users',
      'can_restrict_members',
    ]);
    if (missing.length > 0) {
      await ctx.reply(t('Residents.needsRights'));
      return;
    }
    await residents.linkChat(ctx.chat.id);
    await ctx.reply(t('Residents.linked'), {
      reply_markup: new InlineKeyboard().text(t('Residents.buttons.claim'), 'residents:claim'),
    });
  });

  composer.callbackQuery('residents:claim', async (ctx) => {
    const t = translatorFor(ctx);
    const answer = (text: string) => ctx.answerCallbackQuery({ text, show_alert: true });
    const person = { id: ctx.from.id, name: ctx.from.first_name };
    if (ctx.chat?.id !== (await residents.chatId())) {
      await answer(t('Residents.superadminsOnly'));
    } else if (await residents.has(person.id)) {
      await answer(t('Residents.youAreAlready'));
    } else if (!(await residents.request(person))) {
      await answer(t('Residents.askedAlready'));
    } else if (await membership.ask(person, ctx.from.username)) {
      await answer(t('Residents.asked'));
    } else {
      // Otherwise the person could never ask again.
      await residents.takeRequest(person.id);
      await answer(t('Residents.nobodyToAsk'));
    }
  });

  const forSuperadmins = composer.filter(
    (ctx) => ctx.chat?.type === 'private' && residents.isSuperadmin(ctx.from?.id),
  );

  forSuperadmins.callbackQuery(/^residents:(approve|decline):(\d+)$/, async (ctx) => {
    const t = translatorFor(ctx);
    const person = await residents.takeRequest(Number(ctx.match[2]));
    await ctx.answerCallbackQuery();
    if (person === undefined) {
      await ctx.editMessageText(t('Residents.answered'));
    } else if (ctx.match[1] === 'approve') {
      await ctx.editMessageText(await membership.add(t, person, author(ctx)));
    } else {
      await ctx.editMessageText(t('Residents.declined', { name: person.name }));
    }
  });

  forSuperadmins.callbackQuery('residents:list', async (ctx) => {
    const { text, keyboard } = await list(ctx);
    await ctx.answerCallbackQuery();
    await ctx.editMessageText(text, { reply_markup: keyboard });
  });

  forSuperadmins.callbackQuery(/^residents:card:(\d+)$/, async (ctx) => {
    const t = translatorFor(ctx);
    const person = await residents.find(Number(ctx.match[1]));
    await ctx.answerCallbackQuery();
    if (person === undefined) {
      await ctx.editMessageText(t('Residents.alreadyRemoved'), { reply_markup: back(ctx) });
      return;
    }
    await ctx.editMessageText(t('Residents.confirm', { name: person.name }), {
      reply_markup: new InlineKeyboard()
        .text(t('Residents.buttons.remove'), `residents:remove:${person.id}`)
        .text(t('Residents.buttons.back'), 'residents:list'),
    });
  });

  forSuperadmins.callbackQuery(/^residents:remove:(\d+)$/, async (ctx) => {
    const text = await membership.remove(translatorFor(ctx), Number(ctx.match[1]), author(ctx));
    await ctx.answerCallbackQuery();
    await ctx.editMessageText(text, { reply_markup: back(ctx) });
  });

  forSuperadmins.callbackQuery('residents:add', async (ctx) => {
    const t = translatorFor(ctx);
    await ctx.answerCallbackQuery();
    await ctx.reply(t('Residents.choose'), {
      reply_markup: new Keyboard()
        .requestUsers(t('Residents.buttons.choose'), 1, {
          user_is_bot: false,
          max_quantity: mostAtOnce,
          request_name: true,
        })
        .row()
        .text(t('Residents.buttons.cancel'))
        .resized()
        .oneTime(),
    });
  });

  forSuperadmins.on('message:users_shared', async (ctx) => {
    const t = translatorFor(ctx);
    for (const { user_id: id, first_name: name } of ctx.msg.users_shared.users) {
      const text =
        name === undefined
          ? t('Residents.noName')
          : await membership.add(t, { id, name }, author(ctx));
      await ctx.reply(text, { reply_markup: { remove_keyboard: true } });
    }
  });

  forSuperadmins.hears(
    locales.map((locale) => translator(locale)('Residents.buttons.cancel')),
    async (ctx) => {
      await ctx.reply(translatorFor(ctx)('Residents.cancelled'), {
        reply_markup: { remove_keyboard: true },
      });
    },
  );

  async function list(ctx: BotContext) {
    const t = translatorFor(ctx);
    const people = await residents.list();
    const keyboard = new InlineKeyboard();
    for (const { id, name } of people) keyboard.text(name, `residents:card:${id}`).row();
    keyboard.text(t('Residents.buttons.add'), 'residents:add');
    return { text: t('Residents.list', { count: people.length }), keyboard };
  }

  return composer;
}

function back(ctx: BotContext): InlineKeyboard {
  return new InlineKeyboard().text(translatorFor(ctx)('Residents.buttons.back'), 'residents:list');
}

function author(ctx: BotContext) {
  const person = personOf(ctx);
  if (person === undefined) throw new Error('A superadmin is always a person');
  return person;
}
