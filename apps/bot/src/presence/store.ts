import { eq, isNull, lte, notExists } from 'drizzle-orm';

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
}

export class PresenceStore {
  readonly #database: Database;

  constructor(database: Database) {
    this.#database = database;
  }

  /** Replaces whatever this person said before. */
  async mark(mark: Mark): Promise<void> {
    await this.#database
      .insert(presence)
      .values(mark)
      .onConflictDoUpdate({ target: presence.id, set: mark });
  }

  async remove(id: number): Promise<void> {
    await this.#database.delete(presence).where(eq(presence.id, id));
  }

  async open(): Promise<void> {
    await this.#database.insert(opening).values({ onlyRow: 1 }).onConflictDoNothing();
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
      open: (await this.#database.select().from(opening)).length > 0,
    };
  }
}
