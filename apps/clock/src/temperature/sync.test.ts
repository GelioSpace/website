import { temperature, type Place } from '@geliospace/database/schema';
import { sqliteDatabase } from '@geliospace/database/sqlite';
import { migrations } from '@geliospace/database/testing';
import { beforeEach, expect, it } from 'vitest';

import { syncTemperature, type Reading } from './sync.ts';

let database: ReturnType<typeof sqliteDatabase>;
let readings: Record<Place, Reading | undefined | Error>;
const rows = () => database.select().from(temperature).orderBy(temperature.place);
const thermometer = (place: Place) => {
  const reading = readings[place];
  return reading instanceof Error ? Promise.reject(reading) : Promise.resolve(reading);
};

beforeEach(() => {
  database = sqliteDatabase(':memory:', migrations);
  readings = {
    office: { celsius: 20.08, measuredAt: 1 },
    downstairs: { celsius: -5.2, measuredAt: 1 },
  };
});

it('keeps the latest reading of each sensor', async () => {
  await syncTemperature(database, thermometer);
  readings.office = { celsius: 21, measuredAt: 2 };
  await syncTemperature(database, thermometer);
  expect(await rows()).toEqual([
    { place: 'downstairs', celsius: -5.2, measuredAt: 1 },
    { place: 'office', celsius: 21, measuredAt: 2 },
  ]);
});

it('leaves the old reading when a sensor goes silent', async () => {
  await syncTemperature(database, thermometer);
  readings.office = undefined;
  await syncTemperature(database, thermometer);
  expect((await rows())[1]).toEqual({ place: 'office', celsius: 20.08, measuredAt: 1 });
});

it('reports a broken sensor and still saves the other one', async () => {
  readings.office = new Error('office: HTTP 404');
  const failure: unknown = await syncTemperature(database, thermometer).catch(
    (error: unknown) => error,
  );
  expect(String(failure)).toContain('office: HTTP 404');
  expect((await rows()).map(({ place }) => place)).toEqual(['downstairs']);
});
