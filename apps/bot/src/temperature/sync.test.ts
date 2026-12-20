import { join } from 'node:path';

import { temperature } from '@geliospace/database/schema';
import { sqliteDatabase } from '@geliospace/database/sqlite';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import { parseHomeAssistant } from './home-assistant.ts';
import { syncTemperature } from './sync.ts';

const migrations = join(import.meta.dirname, '../../../../packages/database/migrations');
const home = { host: 'hass.example', token: 'secret' };
const office = 'sensor.office_thermal_temperature';
const downstairs = 'sensor.office_temp_temperature';
const time = '2026-12-20T16:20:14.798+00:00';
const good = (state: string) => ({
  state,
  last_reported: time,
  attributes: { unit_of_measurement: '°C' },
});

let answers: Record<string, unknown>;
let database: ReturnType<typeof sqliteDatabase>;
const rows = () => database.select().from(temperature).orderBy(temperature.place);

beforeEach(() => {
  database = sqliteDatabase(':memory:', migrations);
  answers = { [office]: good('20.08'), [downstairs]: good('-5.2') };
  vi.stubGlobal('fetch', (url: string, init: RequestInit) => {
    expect(new Headers(init.headers).get('authorization')).toBe('Bearer secret');
    const answer = answers[url.replace('https://hass.example/api/states/', '')];
    return Promise.resolve(
      answer === undefined ? new Response(null, { status: 404 }) : Response.json(answer),
    );
  });
});
afterEach(() => {
  vi.unstubAllGlobals();
});

it('keeps the latest reading of each sensor', async () => {
  await syncTemperature(database, home);
  answers[office] = good('21');
  await syncTemperature(database, home);
  const measuredAt = Date.parse(time);
  expect(await rows()).toEqual([
    { place: 'downstairs', celsius: -5.2, measuredAt },
    { place: 'office', celsius: 21, measuredAt },
  ]);
});

it('leaves the old reading when a sensor goes silent', async () => {
  await syncTemperature(database, home);
  answers[office] = { ...good('unavailable'), last_reported: '2026-12-20T18:00:00+00:00' };
  await syncTemperature(database, home);
  expect((await rows())[1]).toEqual({
    place: 'office',
    celsius: 20.08,
    measuredAt: Date.parse(time),
  });
});

it.each([
  ['a missing sensor', undefined, 'HTTP 404'],
  ['an empty state', good(''), 'unexpected answer'],
  ['a word', good('warm'), 'unexpected answer'],
  ['no time', { ...good('20'), last_reported: undefined }, 'unexpected answer'],
  ['Fahrenheit', { ...good('68'), attributes: { unit_of_measurement: '°F' } }, 'unexpected answer'],
])('reports %s and still saves the other sensor', async (_, answer, message) => {
  answers[office] = answer;
  const failure: unknown = await syncTemperature(database, home).catch((error: unknown) => error);
  expect(String(failure)).toContain(message);
  expect(String(failure)).not.toContain('secret');
  expect((await rows()).map(({ place }) => place)).toEqual(['downstairs']);
});

it('works without Home Assistant, but not with half of its settings', () => {
  expect(parseHomeAssistant({ HASS_HOST: '', HASS_TOKEN: undefined })).toBeUndefined();
  expect(() => parseHomeAssistant({ HASS_HOST: 'a' })).toThrow('HASS_TOKEN');
  expect(() => parseHomeAssistant({ HASS_TOKEN: 'a' })).toThrow('HASS_HOST');
});
