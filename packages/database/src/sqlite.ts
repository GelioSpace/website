import { existsSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { setTimeout } from 'node:timers/promises';

import { drizzle } from 'drizzle-orm/node-sqlite';
import { migrate } from 'drizzle-orm/node-sqlite/migrator';
import { readMigrationFiles } from 'drizzle-orm/migrator';

/** The apps share the file, so one may have to wait for another. */
const busyTimeout = 5000;

/** Opens the file and brings its tables up to date. Only the keeper does this, so nobody races it. */
export function sqliteDatabase(path: string, migrationsFolder: string) {
  const database = drizzle({ client: new DatabaseSync(path, { timeout: busyTimeout }) });
  migrate(database, { migrationsFolder });
  return database;
}

/**
 * Opens the file for an app that writes to it but leaves migrating to the keeper. Waits while the
 * keeper has not made the file or not applied every migration this app knows, then gives up.
 */
export async function currentSqliteDatabase(
  path: string,
  migrationsFolder: string,
  { patience = 60_000, pause = 1000 } = {},
) {
  const known = readMigrationFiles({ migrationsFolder }).map(({ name }) => name);
  const deadline = Date.now() + patience;
  for (;;) {
    const missing = missingMigrations(path, known);
    if (missing.length === 0) {
      return drizzle({ client: new DatabaseSync(path, { timeout: busyTimeout }) });
    }
    if (Date.now() >= deadline) {
      throw new Error(`${path} lacks the migrations ${missing.join(', ')}. Is the keeper running?`);
    }
    await setTimeout(pause);
  }
}

function missingMigrations(path: string, known: string[]): string[] {
  if (!existsSync(path)) return known;
  const client = new DatabaseSync(path, { readOnly: true, timeout: busyTimeout });
  try {
    const journal = client
      .prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = '__drizzle_migrations'")
      .get();
    if (!journal) return known;
    const applied = new Set(
      client
        .prepare('SELECT name FROM __drizzle_migrations')
        .all()
        .map(({ name }) => {
          if (typeof name !== 'string')
            throw new Error(`A migration without a name: ${String(name)}`);
          return name;
        }),
    );
    return known.filter((name) => !applied.has(name));
  } finally {
    client.close();
  }
}

/** Throws if the file is not there yet. */
export function readOnlySqliteDatabase(path: string) {
  return drizzle({ client: new DatabaseSync(path, { readOnly: true, timeout: busyTimeout }) });
}
