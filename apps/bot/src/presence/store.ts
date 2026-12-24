import { and, eq, gt, isNull, lte, notExists } from 'drizzle-orm';

import type { Database } from '@geliospace/database';
import { opening, presence, waiting } from '@geliospace/database/schema';

export interface Person {
  id: number;
  name: string;
}

export type Mark = typeof presence.$inferSelect;

export interface Status {
  here: Mark[];
  coming: Mark[];
  /** Guests may drop in. Being there is not enough: people also come to weld or to sleep. */
  open: boolean;
  /** Who said so. The residents answer for guests together; this is only a record. */
  openedBy: { name: string; at: number } | undefined;
}

function openingOf(rows: (typeof opening.$inferSelect)[]): Pick<Status, 'open' | 'openedBy'> {
  const [row] = rows;
  const { openedByName: name, openedAt: at } = row ?? {};
  return {
    open: row !== undefined,
    openedBy:
      name === undefined || name === null || at === undefined || at === null
        ? undefined
        : { name, at },
  };
}

export class PresenceStore {
  readonly #database: Database;

  constructor(database: Database) {
    this.#database = database;
  }

  /** Replaces whatever this person said before, and so may ask them again later. */
  async mark(said: Omit<Mark, 'askedAt'>): Promise<void> {
    const mark = { ...said, askedAt: null };
    await this.#database
      .insert(presence)
      .values(mark)
      .onConflictDoUpdate({ target: presence.id, set: mark });
  }

  /** People in the hangar whose mark ends within `ahead` and who have not been asked about it. */
  async endingSoon(now: number, ahead: number): Promise<Mark[]> {
    return this.#database
      .select()
      .from(presence)
      .where(
        and(
          eq(presence.state, 'here'),
          gt(presence.until, now),
          lte(presence.until, now + ahead),
          isNull(presence.askedAt),
        ),
      );
  }

  async asked(id: number, now: number): Promise<void> {
    await this.#database.update(presence).set({ askedAt: now }).where(eq(presence.id, id));
  }

  async remove(id: number): Promise<void> {
    await this.#database.delete(presence).where(eq(presence.id, id));
  }

  /** The first to open is the one on record; opening again while open changes nothing. */
  async open({ id, name }: Person, now: number): Promise<void> {
    await this.#database
      .insert(opening)
      .values({ onlyRow: 1, openedBy: id, openedByName: name, openedAt: now })
      .onConflictDoNothing();
  }

  async close(): Promise<void> {
    await this.#database.delete(opening);
  }

  /** Replaces an earlier wish of the same person. */
  async wait(id: number, language: string | null, until: number): Promise<void> {
    await this.#database
      .insert(waiting)
      .values({ id, language, until })
      .onConflictDoUpdate({ target: waiting.id, set: { language, until } });
  }

  async isWaiting(id: number, now: number): Promise<boolean> {
    const rows = await this.#database
      .select()
      .from(waiting)
      .where(and(eq(waiting.id, id), gt(waiting.until, now)));
    return rows.length > 0;
  }

  /** Everyone who still waits, removed in the same step: two openings at once tell nobody twice. */
  async takeWaiting(now: number): Promise<{ id: number; language: string | null }[]> {
    const taken = await this.#database
      .delete(waiting)
      .returning({ id: waiting.id, language: waiting.language, until: waiting.until });
    return taken.filter(({ until }) => until > now).map(({ id, language }) => ({ id, language }));
  }

  /** Expired marks are deleted, not just hidden: the bot keeps no history of visits. */
  async status(now: number): Promise<Status> {
    await this.#database.delete(presence).where(lte(presence.until, now));
    await this.#database.delete(waiting).where(lte(waiting.until, now));
    // The last one to leave closes for guests.
    const here = this.#database.select().from(presence).where(eq(presence.state, 'here'));
    await this.#database.delete(opening).where(notExists(here));
    const marks = await this.#database
      .select()
      .from(presence)
      .orderBy(isNull(presence.arrivesAt), presence.arrivesAt, presence.until, presence.id);
    return {
      here: marks.filter((mark) => mark.state === 'here'),
      coming: marks.filter((mark) => mark.state === 'coming'),
      ...openingOf(await this.#database.select().from(opening)),
    };
  }
}
