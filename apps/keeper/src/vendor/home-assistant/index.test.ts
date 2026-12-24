import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import { homeAssistantThermometer, parseHomeAssistant } from './index.ts';

const thermometer = homeAssistantThermometer({ host: 'hass.example', token: 'secret' });
const office = 'sensor.office_thermal_temperature';
const time = '2026-12-20T16:20:14.798+00:00';
const good = (state: string) => ({
  state,
  last_reported: time,
  attributes: { unit_of_measurement: '°C' },
});

let answers: Record<string, unknown>;

beforeEach(() => {
  answers = { [office]: good('20.08'), 'sensor.office_temp_temperature': good('-5.2') };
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

it('reads each place from its own sensor', async () => {
  const measuredAt = Date.parse(time);
  expect(await thermometer('office')).toEqual({ celsius: 20.08, measuredAt });
  expect(await thermometer('downstairs')).toEqual({ celsius: -5.2, measuredAt });
});

it.each(['unavailable', 'unknown'])('reads nothing from a sensor that is %s', async (state) => {
  answers[office] = { ...good(state), last_reported: '2026-12-20T18:00:00+00:00' };
  expect(await thermometer('office')).toBeUndefined();
});

it.each([
  ['a missing sensor', undefined, 'HTTP 404'],
  ['an empty state', good(''), 'unexpected answer'],
  ['a word', good('warm'), 'unexpected answer'],
  ['no time', { ...good('20'), last_reported: undefined }, 'unexpected answer'],
  ['Fahrenheit', { ...good('68'), attributes: { unit_of_measurement: '°F' } }, 'unexpected answer'],
])('refuses %s, without the token in the message', async (_, answer, message) => {
  answers[office] = answer;
  let failure: unknown;
  try {
    await thermometer('office');
  } catch (error) {
    failure = error;
  }
  expect(String(failure)).toContain(`${office}: ${message}`);
  expect(String(failure)).not.toContain('secret');
});

it('works without Home Assistant, but not with half of its settings', () => {
  expect(parseHomeAssistant({ HASS_HOST: '', HASS_TOKEN: undefined })).toBeUndefined();
  expect(() => parseHomeAssistant({ HASS_HOST: 'a' })).toThrow('HASS_TOKEN');
  expect(() => parseHomeAssistant({ HASS_TOKEN: 'a' })).toThrow('HASS_HOST');
});
