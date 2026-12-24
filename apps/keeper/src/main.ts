// Self-hosted entry point. The one process that changes the shape of the database and copies it,
// and the one that asks the hangar's devices. The bot and the website only use the tables.
import { join } from 'node:path';

import { Backups } from '@geliospace/database/backup';
import { sqliteDatabase } from '@geliospace/database/sqlite';
import { requireEnv } from '@geliospace/service/env';
import { report } from '@geliospace/service/report';
import { readSecret } from '@geliospace/service/secret';

import { syncTemperature } from './temperature/sync.ts';
import { homeAssistantThermometer, parseHomeAssistant } from './vendor/home-assistant/index.ts';

// The same place seen from src/ and from dist/, in the repository and in the container.
const migrations = join(import.meta.dirname, '../../../packages/database/migrations');
const path = requireEnv('DATABASE_PATH');
const home = parseHomeAssistant({
  HASS_HOST: process.env['HASS_HOST'],
  HASS_TOKEN: readSecret('HASS_TOKEN'),
});
const thermometer = home && homeAssistantThermometer(home);
const backups = new Backups(path);
const database = backups.aroundMigration(() => sqliteDatabase(path, migrations));

type Thermometer = NonNullable<typeof thermometer>;

async function copyTemperature(from: Thermometer): Promise<void> {
  try {
    await syncTemperature(database, from);
  } catch (error) {
    report('Copying the temperature', error);
  }
}

function everyMinute(): void {
  try {
    backups.daily(Date.now());
  } catch (error) {
    report('Copying the database', error);
  }
  if (thermometer) void copyTemperature(thermometer);
}

everyMinute();
const clock = setInterval(everyMinute, 60_000);

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, () => {
    clearInterval(clock);
  });
}
