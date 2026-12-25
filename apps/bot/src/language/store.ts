import { eq } from 'drizzle-orm';

import type { Database } from '@geliospace/database';
import { chatLanguage } from '@geliospace/database/schema';
import type { Locale } from '@geliospace/i18n';

/** The language each shared chat was set to. In private the bot speaks the person's own. */
export class ChatLanguages {
  readonly #database: Database;

  constructor(database: Database) {
    this.#database = database;
  }

  async of(chatId: number): Promise<Locale | undefined> {
    const [row] = await this.#database
      .select()
      .from(chatLanguage)
      .where(eq(chatLanguage.chatId, chatId));
    return row?.language;
  }

  async list(): Promise<{ chatId: number; language: Locale }[]> {
    return this.#database.select().from(chatLanguage);
  }

  /** Without a language the bot follows whoever writes. */
  async set(chatId: number, language: Locale | undefined): Promise<void> {
    if (language === undefined) {
      await this.#database.delete(chatLanguage).where(eq(chatLanguage.chatId, chatId));
      return;
    }
    await this.#database
      .insert(chatLanguage)
      .values({ chatId, language })
      .onConflictDoUpdate({ target: chatLanguage.chatId, set: { language } });
  }
}
