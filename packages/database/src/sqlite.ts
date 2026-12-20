import { DatabaseSync } from 'node:sqlite';

import { drizzle } from 'drizzle-orm/node-sqlite';
import { migrate } from 'drizzle-orm/node-sqlite/migrator';

/** The bot and the website share the file, so one may have to wait for the other. */
const busyTimeout = 5000;

/** Opens the file and brings its tables up to date. Only the bot does this, so nobody races it. */
export function sqliteDatabase(path: string, migrationsFolder: string) {
  const database = drizzle({ client: new DatabaseSync(path, { timeout: busyTimeout }) });
  migrate(database, { migrationsFolder });
  return database;
}

/** Throws if the file is not there yet. */
export function readOnlySqliteDatabase(path: string) {
  return drizzle({ client: new DatabaseSync(path, { readOnly: true, timeout: busyTimeout }) });
}
