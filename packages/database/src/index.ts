import type { SQLiteAsyncDatabase } from 'drizzle-orm/sqlite-core';

/** SQLite on our own server or D1 on Cloudflare. Queries look the same for both. */
export type Database = SQLiteAsyncDatabase<'sync' | 'async', unknown>;
