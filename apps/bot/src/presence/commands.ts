import { Composer, type Api } from 'grammy';
import type { User } from 'grammy/types';

import type { Board } from '../board/board.ts';
import type { AppButton } from '../miniapp/button.ts';
import {
  isOnlyForSender,
  sameAudience,
  translatorFor,
  translatorForChat,
  translatorForLanguage,
  type BotContext,
} from '../messages.ts';
import { tell } from '../telegram.ts';
import type { Residents } from '../residents/store.ts';
import { defaultHours, type PresenceActions, type Visitor } from './actions.ts';
import type { PresenceStore } from './store.ts';
import { notToday, readPlan, tooFar } from './plan/read.ts';
import { readStay } from './plan/stay.ts';
import { formatTime, furthestHours } from './time.ts';
import {
  buttons,
  describeInPublic,
  describeToGuest,
  describeToResident,
  guestKeyboard,
  residentKeyboard,
  stillHereKeyboard,
} from './view.ts';

/** How long before a mark runs out its owner is asked whether they are still there. */
const questionMinutes = 15;
/** Telegram's limit for a pop-up window. */
const longestAlert = 200;

/** Who is in the hangar and who is coming. Residents see names, everyone else does not. */
export class Presence {
  readonly #store: PresenceStore;
  readonly #residents: Residents;
  readonly #board: Board;
  readonly #actions: PresenceActions;
  readonly #appButton: AppButton;

  constructor(
    store: PresenceStore,
    residents: Residents,
    board: Board,
    actions: PresenceActions,
    appButton: AppButton,
  ) {
    this.#store = store;
    this.#residents = residents;
    this.#board = board;
    this.#actions = actions;
    this.#appButton = appButton;
  }

  commands(): Composer<BotContext> {
    const composer = new Composer<BotContext>();

    composer.command('who', (ctx) => this.show(ctx));

    // The other names are ones people know from other bots. They stay out of the menu.
    composer.command(['here', 'in'], async (ctx) => {
      const person = await this.#requireResident(ctx);
      if (person === undefined) return;
      const t = translatorFor(ctx);
      if (ctx.match === '') {
        await ctx.reply(await this.arrive(ctx, person));
        await this.#board.sync();
        return;
      }
      const until = readStay(ctx.match, Date.now());
      if (until === undefined) {
        await ctx.reply(t('Presence.hereUsage', { hours: defaultHours, furthest: furthestHours }));
        return;
      }
      await this.#actions.arriveUntil(person, until);
      await ctx.reply(t('Presence.here', { time: formatTime(until) }));
      await this.#board.sync();
    });

    composer.command(['coming', 'going'], async (ctx) => {
      const person = personOf(ctx);
      if (person === undefined) return;
      if (ctx.match === '') {
        await ctx.reply(await this.#comeToday(ctx, person));
      } else {
        await ctx.reply(await this.#plan(ctx, person, ctx.match));
      }
      await this.#board.sync();
    });

    // Telegram's "Edit" is how people fix a typo, but commands only see new messages.
    composer.on('edited_message:text', async (ctx, next) => {
      const edited = /^\/(?:coming|going)(?:@(?<bot>\w+))?(?:\s+(?<text>[\s\S]*))?$/u.exec(
        ctx.editedMessage.text,
      );
      const person = personOf(ctx);
      const bot = edited?.groups?.['bot'];
      if (
        edited === null ||
        person === undefined ||
        (bot !== undefined && bot !== ctx.me.username)
      ) {
        await next();
        return;
      }
      const text = edited.groups?.['text']?.trim() ?? '';
      await ctx.reply(
        text === '' ? await this.#comeToday(ctx, person) : await this.#plan(ctx, person, text),
        {
          reply_parameters: { message_id: ctx.editedMessage.message_id },
        },
      );
      await this.#board.sync();
    });

    composer.command(['bye', 'out'], async (ctx) => {
      const person = personOf(ctx);
      if (person === undefined) return;
      await ctx.reply(await this.leave(ctx, person));
      await this.#board.sync();
    });

    composer.command('open', async (ctx) => {
      const person = await this.#requireResident(ctx);
      if (person === undefined) return;
      await ctx.reply(await this.#open(ctx, person));
      await this.#board.sync();
      await this.#actions.tellWaiting();
    });

    composer.command('close', async (ctx) => {
      if ((await this.#requireResident(ctx)) === undefined) return;
      await ctx.reply(await this.#close(ctx));
      await this.#board.sync();
    });

    composer.callbackQuery(buttons.who, async (ctx) => {
      const t = translatorFor(ctx);
      const status = await this.#store.status(Date.now());
      const residentIds = await this.#residents.ids();
      const text = (await this.#residents.has(ctx.from.id))
        ? describeToResident(t, status, residentIds)
        : describeInPublic(t, status, residentIds);
      await ctx.answerCallbackQuery(
        text.length > longestAlert
          ? { url: `https://t.me/${ctx.me.username}?start=who` }
          : { text, show_alert: true },
      );
    });

    composer.callbackQuery(buttons.notify, async (ctx) => {
      const t = translatorFor(ctx);
      if ((await this.#store.status(Date.now())).open) {
        await ctx.answerCallbackQuery({ text: t('Presence.guestWelcome'), show_alert: true });
        return;
      }
      // A bot may not write first to someone who has never opened it: send them there instead.
      if (!(await tell(ctx.api, ctx.from.id, t('Presence.notify.waiting')))) {
        await ctx.answerCallbackQuery({ url: `https://t.me/${ctx.me.username}?start=notify` });
        return;
      }
      await this.#actions.wait(visitorFrom(ctx.from));
      await ctx.answerCallbackQuery({ text: t('Presence.notify.waitingShort') });
    });

    const actions = {
      [buttons.today]: (ctx: BotContext, person: Visitor) => this.#comeToday(ctx, person),
      [buttons.here]: (ctx: BotContext, person: Visitor) => this.arrive(ctx, person),
      [buttons.open]: (ctx: BotContext, person: Visitor) => this.#open(ctx, person),
      [buttons.close]: (ctx: BotContext) => this.#close(ctx),
      [buttons.stay]: (ctx: BotContext, person: Visitor) => this.#stay(ctx, person),
      [buttons.away]: (ctx: BotContext, person: Visitor) => this.leave(ctx, person),
    };
    const forResidents: readonly string[] = [
      buttons.here,
      buttons.stay,
      buttons.open,
      buttons.close,
    ];

    for (const [button, act] of Object.entries(actions)) {
      composer.callbackQuery(button, async (ctx) => {
        const isResident = await this.#residents.has(ctx.from.id);
        if (forResidents.includes(button) && !isResident) {
          const text = translatorFor(ctx)('Presence.residentsOnly');
          await ctx.answerCallbackQuery({ text, show_alert: true });
          return;
        }
        const text = await act(ctx, visitorFrom(ctx.from));
        // A guest has to notice that a plan is not an agreement. A resident only needs a nod.
        await ctx.answerCallbackQuery({ text, show_alert: !isResident });
        await this.#board.sync();
        if (button === buttons.open) await this.#actions.tellWaiting();
        if (!(await this.#board.isBoard(ctx.chat?.id, ctx.msg?.message_id)))
          await this.#redraw(ctx);
      });
    }

    return composer;
  }

  /** Who is there, with the buttons where they belong. Other text may go above and below it. */
  async show(
    ctx: BotContext,
    { lead, tail }: { lead?: string; tail?: string } = {},
  ): Promise<void> {
    const { text, keyboard } = await this.#view(ctx);
    const parts = [lead, text, tail].filter((part) => part !== undefined);
    await ctx.reply(parts.join('\n\n'), {
      ...sameAudience(ctx),
      ...(keyboard === undefined ? {} : { reply_markup: keyboard }),
    });
  }

  /** Marks a resident as being there and says until when. */
  async arrive(ctx: BotContext, person: Visitor): Promise<string> {
    const until = await this.#actions.arrive(person);
    return translatorFor(ctx)('Presence.here', { time: formatTime(until) });
  }

  async #comeToday(ctx: BotContext, person: Visitor): Promise<string> {
    const t = translatorFor(ctx);
    const { here, coming } = await this.#store.status(Date.now());
    if (here.some(({ id }) => id === person.id)) return t('Presence.alreadyHere');
    // Somebody who has named the hour keeps it.
    if (!coming.some(({ id }) => id === person.id)) {
      await this.#actions.plan(person, { arrivesAt: null, note: null });
    }
    if (await this.#residents.has(person.id)) return t('Presence.today');
    return `${t('Presence.today')} ${await this.#guestNote(ctx)}`;
  }

  /** "/coming к 21 паять": the time and the note are both optional, and both are kept. */
  async #plan(ctx: BotContext, person: Visitor, text: string): Promise<string> {
    const t = translatorFor(ctx);
    const now = Date.now();
    const plan = readPlan(text, now);
    if (plan === notToday) return t('Presence.notToday');
    // "/coming 25:00" names neither a time nor a reason.
    if (plan === tooFar || (plan.arrivesAt === undefined && plan.note === undefined))
      return t('Presence.comingUsage');
    const { here, coming } = await this.#store.status(now);
    const before = coming.find(({ id }) => id === person.id);
    // "/coming паять" after "/coming 19:00" adds what for, it does not forget when.
    const arrivesAt = plan.arrivesAt ?? before?.arrivesAt ?? null;
    const note = plan.note ?? (plan.arrivesAt === undefined ? null : (before?.note ?? null));
    await this.#actions.plan(person, { arrivesAt, note });
    return (
      [
        arrivesAt === null
          ? t('Presence.today')
          : t('Presence.coming', { time: formatTime(arrivesAt) }),
        ...(note === null ? [] : [t('Presence.plan', { note })]),
        ...(here.some(({ id }) => id === person.id) ? [t('Presence.noLongerHere')] : []),
        ...((await this.#residents.has(person.id)) ? [] : [await this.#guestNote(ctx)]),
      ].join(' ') + `\n${t('Presence.fixPlan')}`
    );
  }

  /**
   * Asks in private whether somebody is still there, shortly before their mark runs out. People
   * forget to check out and forget to stay checked in; one question a visit fixes both.
   */
  async askWhoIsLeaving(api: Api): Promise<void> {
    const now = Date.now();
    const ending = await this.#store.endingSoon(now, questionMinutes * 60_000);
    for (const { id, until, language } of ending) {
      // Asked before the message goes, so a failed send is not retried every minute.
      await this.#store.asked(id, now);
      const t = translatorForLanguage(language ?? undefined);
      await tell(
        api,
        id,
        t('Presence.stillHere', { time: formatTime(until) }),
        stillHereKeyboard(t),
      );
    }
  }

  async leave(ctx: BotContext, person: Visitor): Promise<string> {
    await this.#actions.leave(person);
    return translatorFor(ctx)('Presence.away');
  }

  async #stay(ctx: BotContext, person: Visitor): Promise<string> {
    const until = await this.#actions.stay(person);
    return translatorFor(ctx)('Presence.here', { time: formatTime(until) });
  }

  /** "Tell me when it opens", from the link the button sends a stranger to. */
  async waitInPrivate(ctx: BotContext): Promise<string> {
    const t = translatorFor(ctx);
    if (ctx.from === undefined) throw new Error('A /start without a sender');
    if ((await this.#store.status(Date.now())).open) return t('Presence.guestWelcome');
    await this.#actions.wait(visitorFrom(ctx.from));
    return t('Presence.notify.waiting');
  }

  async #guestNote(ctx: BotContext): Promise<string> {
    const { open } = await this.#store.status(Date.now());
    return translatorFor(ctx)(open ? 'Presence.guestWelcome' : 'Presence.guestAsk');
  }

  async #open(ctx: BotContext, person: Visitor): Promise<string> {
    await this.#actions.open(person);
    return translatorFor(ctx)('Presence.opened');
  }

  async #close(ctx: BotContext): Promise<string> {
    await this.#actions.close();
    return translatorFor(ctx)('Presence.closed');
  }

  async #redraw(ctx: BotContext): Promise<void> {
    const { text, keyboard } = await this.#view(ctx);
    // Telegram refuses an edit that changes nothing.
    if (keyboard === undefined || ctx.msg?.text === text) return;
    if (isOnlyForSender(ctx)) {
      await ctx.editEphemeralMessageText(text, { reply_markup: keyboard });
    } else {
      await ctx.editMessageText(text, { reply_markup: keyboard });
    }
  }

  /** An answer the whole chat reads is for everyone in it, whoever asked. */
  async #view(ctx: BotContext) {
    const t = translatorForChat(ctx);
    const status = await this.#store.status(Date.now());
    const residentIds = await this.#residents.ids();
    const isPrivate = ctx.chat?.type === 'private';
    const isPersonal = isPrivate || isOnlyForSender(ctx);
    // The button that opens the app itself works in private chats only.
    const appRow = isPrivate ? this.#appButton.inPrivate(t) : this.#appButton.inGroup(t);
    const isResidentsChat =
      ctx.chat !== undefined && ctx.chat.id === (await this.#residents.chatId());
    if (isResidentsChat || (isPersonal && (await this.#residents.has(ctx.from?.id)))) {
      return {
        text: describeToResident(t, status, residentIds),
        keyboard: residentKeyboard(t, status.open, appRow),
      };
    }
    return {
      text: describeToGuest(t, status, residentIds),
      keyboard: isPersonal ? guestKeyboard(t, status.open, appRow) : undefined,
    };
  }

  async #requireResident(ctx: BotContext): Promise<Visitor | undefined> {
    const person = personOf(ctx);
    if (person !== undefined && (await this.#residents.has(person.id))) return person;
    await ctx.reply(translatorFor(ctx)('Presence.residentsOnly'));
    return undefined;
  }
}

/** Nobody when the message was sent on behalf of a chat. */
export function personOf(ctx: BotContext): Visitor | undefined {
  if (ctx.from === undefined || ctx.from.is_bot) return undefined;
  return visitorFrom(ctx.from);
}

export function visitorFrom({ id, first_name: name, language_code: language }: User): Visitor {
  return { id, name, language: language ?? null };
}
