import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { beforeEach, expect, it, onTestFinished } from 'vitest';

import { opening, presence, temperature } from '../schema.ts';
import { readOnlySqliteDatabase, sqliteDatabase } from '../sqlite.ts';
import { migrations } from '../testing.ts';
import { sqliteSiteData } from './sqlite.ts';

const now = 1000;
const here = { id: 1, name: 'Аня', state: 'here', arrivesAt: null, until: now + 1 } as const;
let path: string;

beforeEach(() => {
  const directory = mkdtempSync(join(tmpdir(), 'site-'));
  onTestFinished(() => {
    rmSync(directory, { recursive: true });
  });
  path = join(directory, 'geliospace.db');
});

it('sees what the bot writes while both have the file open', async () => {
  const bot = sqliteDatabase(path, migrations);
  const site = sqliteSiteData(path);
  expect(await site.isOpenForGuests(now)).toBe(false);
  await bot.insert(presence).values(here);
  expect(await site.isOpenForGuests(now)).toBe(false);
  await bot.insert(opening).values({ onlyRow: 1 });
  expect(await site.isOpenForGuests(now)).toBe(true);
  await bot.delete(opening);
  expect(await site.isOpenForGuests(now)).toBe(false);
});

it.each([
  ['the mark has expired', { ...here, until: now }],
  ['the only person is still on the way', { ...here, state: 'coming' as const }],
])('is closed when %s, even if the bot has not noticed yet', async (_, mark) => {
  const bot = sqliteDatabase(path, migrations);
  await bot.insert(opening).values({ onlyRow: 1 });
  await bot.insert(presence).values(mark);
  expect(await sqliteSiteData(path).isOpenForGuests(now)).toBe(false);
});

it('shows the temperature only while it is fresh', async () => {
  const bot = sqliteDatabase(path, migrations);
  const hour = 60 * 60_000;
  await bot.insert(temperature).values([
    { place: 'office', celsius: 20.08, measuredAt: hour },
    { place: 'downstairs', celsius: 5.3, measuredAt: hour + 1 },
  ]);
  const site = sqliteSiteData(path);
  expect(await site.temperature(hour * 4 - 1)).toEqual({ office: 20.08, downstairs: 5.3 });
  expect(await site.temperature(hour * 4)).toEqual({ downstairs: 5.3 });
  expect(await site.temperature(hour * 4 + 1)).toEqual({});
});

it('cannot write', () => {
  sqliteDatabase(path, migrations);
  expect(() => readOnlySqliteDatabase(path).insert(opening).values({ onlyRow: 1 }).run()).toThrow(
    /insert into/,
  );
});

it('does not create a database that the bot has not made', () => {
  expect(() => sqliteSiteData(path)).toThrow('unable to open database file');
});
