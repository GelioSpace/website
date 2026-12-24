import { expect, it } from 'vitest';

import { anya } from '../fixtures.ts';
import { readInitData } from './init-data.ts';
import { signInitData } from './signing.ts';

const token = '1:test';
const now = Date.parse('2026-12-19T15:00:00Z');
const hour = 60 * 60_000;

it('knows the person Telegram signed for', async () => {
  const user = { ...anya, first_name: 'Аня & "Co" = 100%' };
  expect(await readInitData(signInitData(user, token, now), token, now)).toEqual({
    id: anya.id,
    name: 'Аня & "Co" = 100%',
    language: 'ru',
  });
});

it('trusts the signature for a day', async () => {
  const initData = signInitData(anya, token, now);
  expect(await readInitData(initData, token, now + 23 * hour)).toBeDefined();
  expect(await readInitData(initData, token, now + 24 * hour)).toBeUndefined();
});

it.each([
  ['nothing', () => ''],
  ['another bot', () => signInitData(anya, '2:other', now)],
  ['another person', () => signInitData(anya, token, now).replace('A8%2C', 'A1%2C')],
  [
    'a later date',
    () => signInitData(anya, token, now).replace(/auth_date=\d+/, 'auth_date=1999999999'),
  ],
  ['an extra field', () => `${signInitData(anya, token, now)}&start_param=x`],
  ['no hash', () => signInitData(anya, token, now).replace(/&hash=.*/, '')],
  ['a broken hash', () => signInitData(anya, token, now).replace(/hash=.*/, 'hash=zz')],
])('turns down %s', async (_name, make) => {
  const initData = make();
  expect(initData).not.toBe(signInitData(anya, token, now));
  expect(await readInitData(initData, token, now)).toBeUndefined();
});
