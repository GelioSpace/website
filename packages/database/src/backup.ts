import { existsSync, mkdirSync, readdirSync, renameSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const daysKept = 7;
const daily = /^\d{4}-\d\d-\d\d\.db$/;

/**
 * Copies of the database file, in `backups` next to it. They help after our own mistakes; against a
 * dead disk somebody has to take them off the server, see deploy/README.md.
 */
export class Backups {
  readonly #path: string;
  readonly #folder: string;

  constructor(path: string) {
    this.#path = path;
    this.#folder = join(dirname(path), 'backups');
  }

  /** Makes the copy of the day unless there is one, so it may be called as often as you like. */
  daily(now: number): void {
    const name = `${new Date(now).toISOString().slice(0, 10)}.db`;
    if (existsSync(join(this.#folder, name))) return;
    this.#copy();
    this.#keep(name);
    const copies = readdirSync(this.#folder).filter((file) => daily.test(file));
    for (const old of copies.sort().slice(0, -daysKept)) rmSync(join(this.#folder, old));
  }

  /** Runs what may migrate the database, and keeps the state before it if the tables did change. */
  aroundMigration<T>(migrate: () => T): T {
    if (!existsSync(this.#path)) return migrate();
    const before = this.#schemaVersion();
    this.#copy();
    const result = migrate();
    if (this.#schemaVersion() === before) rmSync(this.#unfinished);
    else this.#keep('before-migration.db');
    return result;
  }

  get #unfinished(): string {
    return join(this.#folder, 'unfinished.db');
  }

  /** The bot promises to keep no history of visits, so the copies have no marks in them. */
  #copy(): void {
    mkdirSync(this.#folder, { recursive: true });
    rmSync(this.#unfinished, { force: true });
    // Copying the file itself could catch it in the middle of a change.
    using(this.#path, (database) => {
      database.prepare('VACUUM INTO ?').run(this.#unfinished);
    });
    using(this.#unfinished, (copy) => {
      // In memory, because the container has no other place to write. VACUUM wipes what was deleted.
      copy.exec('PRAGMA temp_store = MEMORY; DELETE FROM presence; DELETE FROM opening; VACUUM');
    });
  }

  #keep(name: string): void {
    renameSync(this.#unfinished, join(this.#folder, name));
  }

  /** SQLite changes this number whenever the tables change. */
  #schemaVersion(): unknown {
    return using(this.#path, (database) =>
      Object.values(database.prepare('PRAGMA schema_version').get() ?? {}).at(0),
    );
  }
}

function using<T>(path: string, act: (database: DatabaseSync) => T): T {
  const database = new DatabaseSync(path, { timeout: 5000 });
  try {
    return act(database);
  } finally {
    database.close();
  }
}
