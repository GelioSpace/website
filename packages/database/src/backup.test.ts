import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

import { beforeEach, expect, it, onTestFinished } from 'vitest';

import { Backups } from './backup.ts';
import { opening, presence, resident } from './schema.ts';
import { readOnlySqliteDatabase, sqliteDatabase } from './sqlite.ts';
import { migrations } from './testing.ts';

const day = 24 * 60 * 60_000;
const now = Date.UTC(2026, 11, 20, 12);
let folder: string;
let path: string;
let backups: Backups;

beforeEach(() => {
  folder = mkdtempSync(join(tmpdir(), 'backup-'));
  onTestFinished(() => {
    rmSync(folder, { recursive: true });
  });
  path = join(folder, 'geliospace.db');
  backups = new Backups(path);
});

const copies = () => readdirSync(join(folder, 'backups')).sort();

it('copies the residents but not who was in the hangar', async () => {
  const database = sqliteDatabase(path, migrations);
  await database.insert(resident).values({ id: 1, name: 'Аня' });
  await database
    .insert(presence)
    .values({ id: 2, name: 'Visitor', state: 'here', arrivesAt: null, until: now });
  await database.insert(opening).values({ onlyRow: 1 });
  backups.daily(now);

  const file = join(folder, 'backups/2026-12-20.db');
  // Opened the way the bot does it after somebody has put the copy back.
  const copy = sqliteDatabase(file, migrations);
  expect(await copy.select().from(resident)).toMatchObject([{ id: 1, name: 'Аня' }]);
  expect(await copy.select().from(presence)).toEqual([]);
  expect(await copy.select().from(opening)).toEqual([]);
  expect(readFileSync(file).includes('Visitor')).toBe(false);
  expect(await database.select().from(presence)).toHaveLength(1);
});

it('makes one copy a day and keeps the last seven', async () => {
  const database = sqliteDatabase(path, migrations);
  for (let passed = 0; passed < 9; passed++) backups.daily(now + passed * day);
  expect(copies()).toEqual([22, 23, 24, 25, 26, 27, 28].map((date) => `2026-12-${date}.db`));
  await database.insert(resident).values({ id: 1, name: 'Аня' });
  backups.daily(now + 8 * day);
  const last = readOnlySqliteDatabase(join(folder, 'backups/2026-12-28.db'));
  expect(await last.select().from(resident)).toEqual([]);
});

it('keeps the state before a migration, and only then', () => {
  const open = () => backups.aroundMigration(() => sqliteDatabase(path, migrations));
  open();
  open();
  expect(copies()).toEqual([]);
  backups.aroundMigration(() => {
    const database = new DatabaseSync(path);
    database.exec('DROP TABLE resident');
    database.close();
  });
  expect(copies()).toEqual(['before-migration.db']);
  open();
  expect(copies()).toEqual(['before-migration.db']);
  const kept = new DatabaseSync(join(folder, 'backups/before-migration.db'));
  expect(kept.prepare('SELECT count(*) AS residents FROM resident').get()).toEqual({
    residents: 0,
  });
  kept.close();
});
