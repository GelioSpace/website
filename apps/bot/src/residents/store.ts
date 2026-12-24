import { eq } from 'drizzle-orm';

import type { Database } from '@geliospace/database';
import { resident, residentRequest, residentsChat } from '@geliospace/database/schema';
import type { Person } from '../presence/store.ts';
import type { Role } from '../commands.ts';

/** Who counts as a resident. The residents' chat follows this list, not the other way round. */
export class Residents {
  readonly #database: Database;
  /** Set on the server, so nobody can lock them out through the bot. */
  readonly superadmins: readonly number[];

  constructor(database: Database, superadmins: readonly number[]) {
    this.#database = database;
    this.superadmins = superadmins;
  }

  isSuperadmin(id: number | undefined): boolean {
    return id !== undefined && this.superadmins.includes(id);
  }

  async roleOf(id: number): Promise<Role> {
    if (this.isSuperadmin(id)) return 'superadmin';
    return (await this.has(id)) ? 'resident' : 'guest';
  }

  async has(id: number | undefined): Promise<boolean> {
    if (id === undefined) return false;
    return this.isSuperadmin(id) || (await this.find(id)) !== undefined;
  }

  async find(id: number): Promise<Person | undefined> {
    const [person] = await this.#database.select().from(resident).where(eq(resident.id, id));
    return person;
  }

  /** Without the superadmins. */
  async list(): Promise<Person[]> {
    return this.#database.select().from(resident).orderBy(resident.name, resident.id);
  }

  /** With the superadmins. */
  async ids(): Promise<ReadonlySet<number>> {
    const residents = await this.list();
    return new Set([...this.superadmins, ...residents.map(({ id }) => id)]);
  }

  /** False if the person is a resident already. */
  async add({ id, name }: Person): Promise<boolean> {
    await this.#database.delete(residentRequest).where(eq(residentRequest.id, id));
    if (this.isSuperadmin(id)) return false;
    const added = await this.#database
      .insert(resident)
      .values({ id, name })
      .onConflictDoNothing()
      .returning();
    return added.length > 0;
  }

  /** Returns who was removed, or nothing if somebody was faster. */
  async remove(id: number): Promise<typeof resident.$inferSelect | undefined> {
    const [removed] = await this.#database.delete(resident).where(eq(resident.id, id)).returning();
    return removed;
  }

  async keepInviteLink(id: number, inviteLink: string): Promise<void> {
    await this.#database.update(resident).set({ inviteLink }).where(eq(resident.id, id));
  }

  /** False if this person has asked already. */
  async request({ id, name }: Person): Promise<boolean> {
    const added = await this.#database
      .insert(residentRequest)
      .values({ id, name })
      .onConflictDoNothing()
      .returning();
    return added.length > 0;
  }

  /** Takes the request off the list. Nothing if another superadmin has answered it. */
  async takeRequest(id: number): Promise<Person | undefined> {
    const [person] = await this.#database
      .delete(residentRequest)
      .where(eq(residentRequest.id, id))
      .returning();
    return person;
  }

  async chatId(): Promise<number | undefined> {
    const [chat] = await this.#database.select().from(residentsChat);
    return chat?.chatId;
  }

  async linkChat(chatId: number): Promise<void> {
    await this.#database
      .insert(residentsChat)
      .values({ onlyRow: 1, chatId })
      .onConflictDoUpdate({ target: residentsChat.onlyRow, set: { chatId } });
  }
}
