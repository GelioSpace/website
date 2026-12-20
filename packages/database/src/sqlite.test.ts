import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { inspect } from 'node:util';

import { is, sql, Table } from 'drizzle-orm';
import { getTableConfig, type SQLiteTable } from 'drizzle-orm/sqlite-core';
import { expect, it, onTestFinished } from 'vitest';

import { migrations } from './testing.ts';
import * as schema from './schema.ts';
import { sqliteDatabase } from './sqlite.ts';

const tables: SQLiteTable[] = Object.values(schema).filter((value) => is(value, Table));

it('keeps marks across a restart and does not migrate twice', async () => {
  const directory = mkdtempSync(join(tmpdir(), 'bot-'));
  onTestFinished(() => {
    rmSync(directory, { recursive: true });
  });
  const path = join(directory, 'bot.db');
  const mark = {
    id: 5_000_000_000,
    name: 'Аня',
    state: 'here',
    arrivesAt: null,
    until: 1,
  } as const;
  await sqliteDatabase(path, migrations).insert(schema.presence).values(mark);
  expect(await sqliteDatabase(path, migrations).select().from(schema.presence)).toEqual([mark]);
});

it('has every table as the schema describes it, and strict', () => {
  const database = sqliteDatabase(':memory:', migrations);
  expect(tables).toHaveLength(7);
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
  sql`INSERT INTO presence VALUES (1, 'a', 'gone', NULL, 1)`,
  sql`INSERT INTO presence VALUES (1, 'a', 'here', NULL, 'soon')`,
  sql`INSERT INTO presence VALUES (1, NULL, 'here', NULL, 1)`,
  sql`INSERT INTO opening VALUES (2)`,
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
  const error: unknown = await add().catch((failure: unknown) => failure);
  expect(inspect(error)).toContain('UNIQUE constraint failed');
  expect(inspect(error)).not.toMatch(/Аня|t\.me/);
});
