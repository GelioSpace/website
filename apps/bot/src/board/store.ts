import { eq, isNull } from 'drizzle-orm';

import type { Database } from '@geliospace/database';
import { board } from '@geliospace/database/schema';

export type Pinned = Omit<typeof board.$inferSelect, 'onlyRow'>;
export type Place = Pick<Pinned, 'chatId' | 'threadId'>;

export class BoardStore {
  readonly #database: Database;

  constructor(database: Database) {
    this.#database = database;
  }

  async get(): Promise<Pinned | undefined> {
    const [pinned] = await this.#database.select().from(board);
    return pinned;
  }

  async set(pinned: Pinned): Promise<void> {
    await this.#database
      .insert(board)
      .values({ onlyRow: 1, ...pinned })
      .onConflictDoUpdate({ target: board.onlyRow, set: pinned });
  }

  async setText(messageId: number, text: string): Promise<void> {
    await this.#database.update(board).set({ text }).where(eq(board.messageId, messageId));
  }

  async forget(messageId: number): Promise<void> {
    await this.#database.delete(board).where(eq(board.messageId, messageId));
  }

  /** Only one of several simultaneous updates gets to send the announcement. */
  async claimAnnouncement(): Promise<boolean> {
    const claimed = await this.#database
      .update(board)
      .set({ announcementId: 0 })
      .where(isNull(board.announcementId))
      .returning({ messageId: board.messageId });
    return claimed.length > 0;
  }

  async setAnnouncement(announcementId: number | null): Promise<void> {
    await this.#database.update(board).set({ announcementId });
  }
}
