import { Composer, type Api, type Context } from 'grammy';

import type { Board } from '../board/board.ts';
import { translatorFor, translatorForLanguage } from '../messages.ts';
import { tell } from '../telegram.ts';
import type { Residents } from '../residents/store.ts';
import type { Person, PresenceStore, Status } from './store.ts';
import { readPlan, tooFar } from './plan/read.ts';
import { endOfToday, formatTime, furthestHours, nextTime } from './time.ts';
import {
  buttons,
  describeInPublic,
  describeToGuest,
  describeToResident,
  guestKeyboard,
  residentKeyboard,
  stillHereKeyboard,
} from './view.ts';

const hour = 60 * 60_000;
/** How long a mark lasts when nobody says until when. */
const defaultHours = 4;
/** How long to keep expecting someone who is late. */
const latenessHours = 1;
/** How long before a mark runs out its owner is asked whether they are still there. */
const questionMinutes = 15;
/** What "still here" adds. */
const stayHours = 2;
/** Telegram's limit for a pop-up window. */
const longestAlert = 200;

/** Who is in the hangar and who is coming. Residents see names, everyone else does not. */
export class Presence {
  readonly #store: PresenceStore;
  readonly #residents: Residents;
  readonly #board: Board;

  constructor(store: PresenceStore, residents: Residents, board: Board) {
    this.#store = store;
    this.#residents = residents;
    this.#board = board;
  }

  commands(): Composer<Context> {
    const composer = new Composer();

    composer.command('who', (ctx) => this.show(ctx));

    // The other names are ones people know from other bots. They stay out of the menu.
    composer.command(['here', 'in'], async (ctx) => {
      const person = await this.#requireResident(ctx);
      if (person === undefined) return;
      const t = translatorFor(ctx);
      const now = Date.now();
      const until = ctx.match === '' ? now + defaultHours * hour : nextTime(ctx.match, now);
      if (until === undefined) {
        await ctx.reply(t('Presence.hereUsage', { hours: defaultHours, furthest: furthestHours }));
        return;
      }
      await this.#store.mark({
        ...person,
        state: 'here',
        arrivesAt: null,
        until,
        note: null,
        language: ctx.from?.language_code ?? null,
      });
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
      await this.#tellWaiting(ctx);
    });

    composer.command('close', async (ctx) => {
      if ((await this.#requireResident(ctx)) === undefined) return;
      await ctx.reply(await this.#close(ctx));
      await this.#board.sync();
    });

    composer.callbackQuery(buttons.who, async (ctx) => {
      const status = await this.#store.status(Date.now());
      const text = (await this.#residents.has(ctx.from.id))
        ? await this.#describeToResident(ctx, status)
        : describeInPublic(translatorFor(ctx), status, await this.#residents.ids());
      await ctx.answerCallbackQuery(
        text.length > longestAlert
          ? { url: `https://t.me/${ctx.me.username}?start=who` }
          : { text, show_alert: true },
      );
    });

    composer.callbackQuery(buttons.notify, async (ctx) => {
      const t = translatorFor(ctx);
      const now = Date.now();
      if ((await this.#store.status(now)).open) {
        await ctx.answerCallbackQuery({ text: t('Presence.guestWelcome'), show_alert: true });
        return;
      }
      // A bot may not write first to someone who has never opened it: send them there instead.
      if (!(await tell(ctx.api, ctx.from.id, t('Presence.notify.waiting')))) {
        await ctx.answerCallbackQuery({ url: `https://t.me/${ctx.me.username}?start=notify` });
        return;
      }
      await this.#store.wait(ctx.from.id, ctx.from.language_code ?? null, endOfToday(now));
      await ctx.answerCallbackQuery({ text: t('Presence.notify.waitingShort') });
    });

    const actions = {
      [buttons.today]: (ctx: Context, person: Person) => this.#comeToday(ctx, person),
      [buttons.here]: (ctx: Context, person: Person) => this.arrive(ctx, person),
      [buttons.open]: (ctx: Context, person: Person) => this.#open(ctx, person),
      [buttons.close]: (ctx: Context) => this.#close(ctx),
      [buttons.stay]: (ctx: Context, person: Person) => this.#stay(ctx, person),
      [buttons.away]: (ctx: Context, person: Person) => this.leave(ctx, person),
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
        const text = await act(ctx, { id: ctx.from.id, name: ctx.from.first_name });
        // A guest has to notice that a plan is not an agreement. A resident only needs a nod.
        await ctx.answerCallbackQuery({ text, show_alert: !isResident });
        await this.#board.sync();
        if (button === buttons.open) await this.#tellWaiting(ctx);
        if (!(await this.#board.isBoard(ctx.chat?.id, ctx.msg?.message_id)))
          await this.#redraw(ctx);
      });
    }

    return composer;
  }

  /** Answers with who is there, as much of it as this person and this chat may see. */
  /** Who is there, with the buttons where they belong. Other text may go above and below it. */
  async show(ctx: Context, { lead, tail }: { lead?: string; tail?: string } = {}): Promise<void> {
    const { text, keyboard } = await this.#view(ctx);
    const parts = [lead, text, tail].filter((part) => part !== undefined);
    await ctx.reply(parts.join('\n\n'), {
      ...(keyboard === undefined ? {} : { reply_markup: keyboard }),
    });
  }

  /** Marks a resident as being there. A second time must not shorten a stay announced earlier. */
  async arrive(ctx: Context, person: Person): Promise<string> {
    const now = Date.now();
    const { here } = await this.#store.status(now);
    const until = Math.max(
      now + defaultHours * hour,
      here.find(({ id }) => id === person.id)?.until ?? 0,
    );
    await this.#store.mark({
      ...person,
      state: 'here',
      arrivesAt: null,
      until,
      note: null,
      language: ctx.from?.language_code ?? null,
    });
    return translatorFor(ctx)('Presence.here', { time: formatTime(until) });
  }

  async #comeToday(ctx: Context, person: Person): Promise<string> {
    const t = translatorFor(ctx);
    const now = Date.now();
    const { here, coming } = await this.#store.status(now);
    if (here.some(({ id }) => id === person.id)) return t('Presence.alreadyHere');
    // Somebody who has named the hour keeps it.
    if (!coming.some(({ id }) => id === person.id)) {
      await this.#store.mark({
        ...person,
        state: 'coming',
        arrivesAt: null,
        until: endOfToday(now),
        note: null,
        language: ctx.from?.language_code ?? null,
      });
    }
    if (await this.#residents.has(person.id)) return t('Presence.today');
    return `${t('Presence.today')} ${await this.#guestNote(ctx)}`;
  }

  /** "/coming к 21 паять": the time and the note are both optional, and both are kept. */
  async #plan(ctx: Context, person: Person, text: string): Promise<string> {
    const t = translatorFor(ctx);
    const now = Date.now();
    const plan = readPlan(text, now);
    // "/coming 25:00" names neither a time nor a reason.
    if (plan === tooFar || (plan.arrivesAt === undefined && plan.note === undefined))
      return t('Presence.comingUsage', { furthest: furthestHours });
    const { coming } = await this.#store.status(now);
    const before = coming.find(({ id }) => id === person.id);
    // "/coming паять" after "/coming 19:00" adds what for, it does not forget when.
    const arrivesAt = plan.arrivesAt ?? before?.arrivesAt ?? null;
    const note = plan.note ?? (plan.arrivesAt === undefined ? null : (before?.note ?? null));
    await this.#store.mark({
      ...person,
      state: 'coming',
      arrivesAt,
      until: arrivesAt === null ? endOfToday(now) : arrivesAt + latenessHours * hour,
      note,
      language: ctx.from?.language_code ?? null,
    });
    return (
      [
        arrivesAt === null
          ? t('Presence.today')
          : t('Presence.coming', { time: formatTime(arrivesAt) }),
        ...(note === null ? [] : [t('Presence.plan', { note })]),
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

  async leave(ctx: Context, person: Person): Promise<string> {
    await this.#store.remove(person.id);
    return translatorFor(ctx)('Presence.away');
  }

  async #stay(ctx: Context, person: Person): Promise<string> {
    const now = Date.now();
    const { here } = await this.#store.status(now);
    const until =
      Math.max(now, here.find(({ id }) => id === person.id)?.until ?? now) + stayHours * hour;
    await this.#store.mark({
      ...person,
      state: 'here',
      arrivesAt: null,
      until,
      note: null,
      language: ctx.from?.language_code ?? null,
    });
    return translatorFor(ctx)('Presence.here', { time: formatTime(until) });
  }

  /** "Tell me when it opens", from the link the button sends a stranger to. */
  async waitInPrivate(ctx: Context): Promise<string> {
    const t = translatorFor(ctx);
    const now = Date.now();
    if (ctx.from === undefined) throw new Error('A /start without a sender');
    if ((await this.#store.status(now)).open) return t('Presence.guestWelcome');
    await this.#store.wait(ctx.from.id, ctx.from.language_code ?? null, endOfToday(now));
    return t('Presence.notify.waiting');
  }

  /** Everyone is tried even if someone fails; then the first failure is reported. */
  async #tellWaiting(ctx: Context): Promise<void> {
    const waiting = await this.#store.takeWaiting(Date.now());
    const results = await Promise.allSettled(
      waiting.map(({ id, language }) =>
        tell(ctx.api, id, translatorForLanguage(language ?? undefined)('Presence.notify.opened')),
      ),
    );
    const failure = results.find((result) => result.status === 'rejected');
    if (failure !== undefined) throw failure.reason;
  }

  async #guestNote(ctx: Context): Promise<string> {
    const { open } = await this.#store.status(Date.now());
    return translatorFor(ctx)(open ? 'Presence.guestWelcome' : 'Presence.guestAsk');
  }

  async #open(ctx: Context, person: Person): Promise<string> {
    // Guests need somebody to come to, so whoever lets them in is there.
    await this.arrive(ctx, person);
    await this.#store.open(person, Date.now());
    return translatorFor(ctx)('Presence.opened');
  }

  async #close(ctx: Context): Promise<string> {
    await this.#store.close();
    return translatorFor(ctx)('Presence.closed');
  }

  async #redraw(ctx: Context): Promise<void> {
    const { text, keyboard } = await this.#view(ctx);
    // Telegram refuses an edit that changes nothing.
    if (keyboard === undefined || ctx.msg?.text === text) return;
    await ctx.editMessageText(text, { reply_markup: keyboard });
  }

  /** In a public chat the answer is for everyone who reads it, whoever asked. */
  async #view(ctx: Context) {
    const t = translatorFor(ctx);
    const status = await this.#store.status(Date.now());
    const isPrivate = ctx.chat?.type === 'private';
    const isResidentsChat =
      ctx.chat !== undefined && ctx.chat.id === (await this.#residents.chatId());
    if (isResidentsChat || (isPrivate && (await this.#residents.has(ctx.from?.id)))) {
      return {
        text: await this.#describeToResident(ctx, status),
        keyboard: residentKeyboard(t, status.open),
      };
    }
    return {
      text: describeToGuest(t, status, await this.#residents.ids()),
      keyboard: isPrivate ? guestKeyboard(t, status.open) : undefined,
    };
  }

  async #describeToResident(ctx: Context, status: Status): Promise<string> {
    return describeToResident(translatorFor(ctx), status, await this.#residents.ids());
  }

  async #requireResident(ctx: Context): Promise<Person | undefined> {
    const person = personOf(ctx);
    if (person !== undefined && (await this.#residents.has(person.id))) return person;
    await ctx.reply(translatorFor(ctx)('Presence.residentsOnly'));
    return undefined;
  }
}

/** Nobody when the message was sent on behalf of a chat. */
export function personOf(ctx: Context): Person | undefined {
  if (ctx.from === undefined || ctx.from.is_bot) return undefined;
  return { id: ctx.from.id, name: ctx.from.first_name };
}
