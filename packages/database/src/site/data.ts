import { and, eq, exists, gt } from 'drizzle-orm';

import type { Database } from '../index.ts';
import { opening, presence, temperature, type Place } from '../schema.ts';

/**
 * A sensor silent for longer is not shown: an old temperature is a wrong one. The one downstairs
 * speaks when the temperature moves and once an hour when it does not, sometimes later: an hour
 * hid it every time it was a minute late. The hangar warms and cools slowly.
 */
const temperatureLifetime = 3 * 60 * 60_000;

/**
 * Everything the website may know. The database also holds names, Telegram ids and invite links,
 * and none of them may come out of here.
 */
export interface SiteData {
  isOpenForGuests: (now: number) => Promise<boolean>;
  /** Degrees Celsius, only where the sensor has spoken lately. */
  temperature: (now: number) => Promise<Partial<Record<Place, number>>>;
}

export function siteData(database: Database): SiteData {
  return {
    /** The website cannot delete expired marks as the bot does, so it has to look past them. */
    async isOpenForGuests(now) {
      const here = database
        .select({ until: presence.until })
        .from(presence)
        .where(and(eq(presence.state, 'here'), gt(presence.until, now)));
      const rows = await database.select().from(opening).where(exists(here));
      return rows.length > 0;
    },

    async temperature(now) {
      const rows = await database
        .select()
        .from(temperature)
        .where(gt(temperature.measuredAt, now - temperatureLifetime));
      return Object.fromEntries(rows.map(({ place, celsius }) => [place, celsius]));
    },
  };
}
