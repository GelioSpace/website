import type { Database } from '@geliospace/database';
import { temperature, type Place } from '@geliospace/database/schema';

export interface Reading {
  celsius: number;
  /** When the sensor last spoke, not when we asked. Unix time in milliseconds. */
  measuredAt: number;
}

/** Whatever knows the sensors. Nothing for a sensor that is silent, say with a dead battery. */
export type Thermometer = (place: Place) => Promise<Reading | undefined>;

/**
 * Copies the latest readings into the database, for the website. A silent sensor keeps its old row,
 * and the website stops showing it by its time. One broken sensor does not hold up the others.
 */
export async function syncTemperature(database: Database, thermometer: Thermometer): Promise<void> {
  const results = await Promise.allSettled(
    temperature.place.enumValues.map(async (place) => {
      const reading = await thermometer(place);
      if (!reading) return;
      await database
        .insert(temperature)
        .values({ place, ...reading })
        .onConflictDoUpdate({ target: temperature.place, set: reading });
    }),
  );
  const reasons = results.flatMap((result): unknown[] =>
    result.status === 'rejected' ? [result.reason] : [],
  );
  if (reasons.length > 0) {
    const message = `Reading the temperature failed: ${reasons.map(String).join('; ')}`;
    throw new AggregateError(reasons, message);
  }
}
