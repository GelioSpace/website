import type { Place } from '@geliospace/database/schema';
import * as z from 'zod';

import type { Reading, Thermometer } from '../../temperature/sync.ts';

export interface HomeAssistant {
  host: string;
  /** Belongs to a user who may only read, see the README. */
  token: string;
}

/** The names are misleading: "office_temp" hangs in the toilet, which is as cold as the workshop. */
const sensors: Record<Place, string> = {
  office: 'sensor.office_thermal_temperature',
  downstairs: 'sensor.office_temp_temperature',
};

/** Nothing when the keeper is run without Home Assistant. Half of the settings is a mistake. */
export function parseHomeAssistant(env: {
  HASS_HOST?: string | undefined;
  HASS_TOKEN?: string | undefined;
}): HomeAssistant | undefined {
  const { HASS_HOST: host, HASS_TOKEN: token } = env;
  if (!host && !token) return undefined;
  if (!host) throw new Error('HASS_TOKEN is set without HASS_HOST');
  if (!token) throw new Error('HASS_HOST is set without HASS_TOKEN');
  return { host, token };
}

export function homeAssistantThermometer(home: HomeAssistant): Thermometer {
  return (place) => readState(home, sensors[place]);
}

async function readState(
  { host, token }: HomeAssistant,
  sensor: string,
): Promise<Reading | undefined> {
  const response = await fetch(`https://${host}/api/states/${sensor}`, {
    headers: { authorization: `Bearer ${token}` },
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) throw new Error(`${sensor}: HTTP ${response.status}`);
  return parseState(sensor, await response.json());
}

const silent = z.object({ state: z.enum(['unavailable', 'unknown']) });

const spoken = z.object({
  state: z.string().trim().min(1).pipe(z.coerce.number()),
  last_reported: z.iso.datetime({ offset: true }),
  attributes: z.object({ unit_of_measurement: z.literal('°C') }),
});

function parseState(sensor: string, body: unknown): Reading | undefined {
  if (silent.safeParse(body).success) return undefined;
  const { data, error } = spoken.safeParse(body);
  if (error) throw new Error(`${sensor}: unexpected answer\n${z.prettifyError(error)}`);
  return { celsius: data.state, measuredAt: Date.parse(data.last_reported) };
}
