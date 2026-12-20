import type { Database } from '@geliospace/database';
import { temperature, type Place } from '@geliospace/database/schema';

import { readTemperature, type HomeAssistant } from './home-assistant.ts';

/** The names are misleading: "office_temp" hangs in the toilet, which is as cold as the workshop. */
const sensors: Record<Place, string> = {
  office: 'sensor.office_thermal_temperature',
  downstairs: 'sensor.office_temp_temperature',
};

/**
 * Copies the latest readings into the database, for the website. A silent sensor keeps its old row,
 * and the website stops showing it by its time. One broken sensor does not hold up the others.
 */
export async function syncTemperature(database: Database, home: HomeAssistant): Promise<void> {
  const places = Object.keys(sensors) as Place[];
  const results = await Promise.allSettled(
    places.map(async (place) => {
      const reading = await readTemperature(home, sensors[place]);
      if (!reading) return;
      await database
        .insert(temperature)
        .values({ place, ...reading })
        .onConflictDoUpdate({ target: temperature.place, set: reading });
    }),
  );
  throwFailures(results, 'Reading the temperature');
}

/** Waits for nothing and hides nothing: every failure ends up in the message. */
export function throwFailures(results: PromiseSettledResult<unknown>[], what: string): void {
  const reasons = results.flatMap((result): unknown[] =>
    result.status === 'rejected' ? [result.reason] : [],
  );
  if (reasons.length > 0) {
    throw new AggregateError(reasons, `${what} failed: ${reasons.map(String).join('; ')}`);
  }
}
