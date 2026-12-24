import { cpSync, mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { inspect } from 'node:util';

import { is, sql, Table } from 'drizzle-orm';
import { getTableConfig, type SQLiteTable } from 'drizzle-orm/sqlite-core';
import { expect, it, onTestFinished } from 'vitest';

import { migrations } from './testing.ts';
import * as schema from './schema.ts';
import { currentSqliteDatabase, sqliteDatabase } from './sqlite.ts';

const tables: SQLiteTable[] = Object.values(schema).filter((value) => is(value, Table));

function temporaryDirectory(): string {
  const directory = mkdtempSync(join(tmpdir(), 'database-'));
  onTestFinished(() => {
    rmSync(directory, { recursive: true });
  });
  return directory;
}

it('keeps marks across a restart and does not migrate twice', async () => {
  const path = join(temporaryDirectory(), 'bot.db');
  const mark = {
    id: 5_000_000_000,
    name: 'Аня',
    state: 'here',
    arrivesAt: null,
    until: 1,
    note: 'паять',
    language: 'ru',
    askedAt: null,
  } as const;
  await sqliteDatabase(path, migrations).insert(schema.presence).values(mark);
  expect(await sqliteDatabase(path, migrations).select().from(schema.presence)).toEqual([mark]);
});

it('has every table as the schema describes it, and strict', () => {
  const database = sqliteDatabase(':memory:', migrations);
  expect(tables).toHaveLength(8);
  for (const table of tables) {
    const { name, columns } = getTableConfig(table);
    expect(database.all(sql`SELECT strict FROM pragma_table_list WHERE name = ${name}`)).toEqual([
      { strict: 1 },
    ]);
    expect(
      database.all(
        sql`SELECT name, lower(type) AS type, "notnull" FROM pragma_table_info(${name})`,
      ),
    ).toEqual(
      columns.map((column) => ({
        name: column.name,
        type: column.getSQLType(),
        // SQLite does not list a whole-number primary key as NOT NULL, though it can never be empty.
        notnull: column.notNull && !(column.primary && column.getSQLType() === 'integer') ? 1 : 0,
      })),
    );
  }
});

it.each([
  sql`INSERT INTO presence VALUES (1, 'a', 'gone', NULL, 1, NULL, NULL, NULL)`,
  sql`INSERT INTO presence VALUES (1, 'a', 'here', NULL, 'soon', NULL, NULL, NULL)`,
  sql`INSERT INTO presence VALUES (1, NULL, 'here', NULL, 1, NULL, NULL, NULL)`,
  sql`INSERT INTO opening VALUES (2, NULL, NULL, NULL)`,
])('refuses rows that the types do not allow (%#)', (statement) => {
  expect(() => sqliteDatabase(':memory:', migrations).run(statement)).toThrow();
});

it('does not put names and links into errors, which end up in the log', async () => {
  const database = sqliteDatabase(':memory:', migrations);
  const add = async () => {
    await database
      .insert(schema.resident)
      .values({ id: 1, name: 'Аня', inviteLink: 'https://t.me/+x' });
  };
  await add();
  let error: unknown;
  try {
    await add();
  } catch (failure) {
    error = failure;
  }
  expect(inspect(error)).toContain('UNIQUE constraint failed');
  expect(inspect(error)).not.toMatch(/Аня|t\.me/);
});

it('lets an app that does not migrate wait for the keeper to make the file', async () => {
  const path = join(temporaryDirectory(), 'shared.db');
  const opening = currentSqliteDatabase(path, migrations, { pause: 5 });
  await new Promise((resolve) => setTimeout(resolve, 20));
  sqliteDatabase(path, migrations);
  const database = await opening;
  expect(await database.select().from(schema.presence)).toEqual([]);
});

it('names the migrations the keeper has not applied when it gives up', async () => {
  const directory = temporaryDirectory();
  const [first, ...rest] = readdirSync(migrations).sort();
  if (!first || rest.length === 0) throw new Error('The test needs at least two migrations');
  cpSync(join(migrations, first), join(directory, 'old', first), { recursive: true });
  const path = join(directory, 'shared.db');
  sqliteDatabase(path, join(directory, 'old'));
  let failure: unknown;
  try {
    await currentSqliteDatabase(path, migrations, { patience: 0 });
  } catch (error) {
    failure = error;
  }
  expect(String(failure)).toContain(rest.join(', '));
  expect(String(failure)).not.toContain(first);
});
