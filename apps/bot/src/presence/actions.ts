import type { Api } from 'grammy';

import { translatorForLanguage } from '../messages.ts';
import { tell } from '../telegram.ts';
import type { Mark, Person, PresenceStore } from './store.ts';
import { endOfToday } from './time.ts';

const hour = 60 * 60_000;
/** How long a mark lasts when nobody says until when. */
export const defaultHours = 4;
/** How long to keep expecting someone who is late. */
const latenessHours = 1;
/** What "still here" adds. */
const stayHours = 2;

/** A person together with the language Telegram says they read, to write to them in it later. */
export interface Visitor extends Person {
  language: string | null;
}

/**
 * What people can do about being in the hangar, whichever way they say it: a command, a button or the
 * app. Who may do what is up to the caller, and so is bringing the board up to date afterwards.
 */
export class PresenceActions {
  readonly #api: Api;
  readonly #store: PresenceStore;

  constructor(api: Api, store: PresenceStore) {
    this.#api = api;
    this.#store = store;
  }

  /** In the hangar, for the usual time. A second time must not shorten a stay announced earlier. */
  async arrive(visitor: Visitor): Promise<number> {
    const now = Date.now();
    const before = await this.#hereUntil(visitor, now);
    return this.arriveUntil(visitor, Math.max(now + defaultHours * hour, before ?? 0));
  }

  async arriveUntil(visitor: Visitor, until: number): Promise<number> {
    await this.#store.mark({ ...visitor, state: 'here', arrivesAt: null, until, note: null });
    return until;
  }

  /** Still there, for a while longer. */
  async stay(visitor: Visitor): Promise<number> {
    const now = Date.now();
    const until = Math.max(now, (await this.#hereUntil(visitor, now)) ?? now) + stayHours * hour;
    return this.arriveUntil(visitor, until);
  }

  /** Coming today. Without a time the plan lasts as long as the day does. */
  async plan(visitor: Visitor, { arrivesAt, note }: Pick<Mark, 'arrivesAt' | 'note'>) {
    await this.#store.mark({
      ...visitor,
      state: 'coming',
      arrivesAt,
      until: arrivesAt === null ? endOfToday(Date.now()) : arrivesAt + latenessHours * hour,
      note,
    });
  }

  async leave({ id }: Person): Promise<void> {
    await this.#store.remove(id);
  }

  /** Guests need somebody to come to, so whoever lets them in is there. */
  async open(visitor: Visitor): Promise<void> {
    await this.arrive(visitor);
    await this.#store.open({ id: visitor.id, name: visitor.name }, Date.now());
  }

  async close(): Promise<void> {
    await this.#store.close();
  }

  /** Remembers whom to tell when it opens. The bot must be able to write to them. */
  async wait({ id, language }: Visitor): Promise<void> {
    await this.#store.wait(id, language, endOfToday(Date.now()));
  }

  /** Tells those who asked that it is open. Everyone is tried even if someone fails. */
  async tellWaiting(): Promise<void> {
    const waiting = await this.#store.takeWaiting(Date.now());
    const results = await Promise.allSettled(
      waiting.map(({ id, language }) =>
        tell(this.#api, id, translatorForLanguage(language ?? undefined)('Presence.notify.opened')),
      ),
    );
    const failure = results.find((result) => result.status === 'rejected');
    if (failure !== undefined) throw failure.reason;
  }

  async #hereUntil({ id }: Person, now: number): Promise<number | undefined> {
    const { here } = await this.#store.status(now);
    return here.find((mark) => mark.id === id)?.until;
  }
}
