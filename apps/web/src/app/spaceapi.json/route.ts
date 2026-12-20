import { defaultLocale } from '@geliospace/i18n';
import { coordinates, countryCode, links, name, siteUrl, timeZone } from '@geliospace/space';

import { messagesFor } from '@/i18n/messages';
import logo from '@/images/logo.png';
import type { Now } from '@/lib/now';
import { readNow } from '@/lib/site-data';

export const dynamic = 'force-dynamic';

/** The hackerspace directory format, https://spaceapi.io. */
export async function GET(): Promise<Response> {
  const { Address, Route } = messagesFor(defaultLocale);

  return Response.json(
    {
      api_compatibility: ['15'],
      space: name,
      logo: new URL(logo.src, siteUrl).href,
      url: siteUrl,
      location: {
        address: `${Address.street}, ${Address.city}, Armenia`,
        lat: coordinates.latitude,
        lon: coordinates.longitude,
        timezone: timeZone,
        country_code: countryCode,
        hint: [Route.metro, Route.turn, Route.gate, Route.hangar].join(' '),
      },
      contact: {},
      links: [
        { name: 'Telegram chat', url: links.chat },
        { name: 'Photos from the hangar', url: links.live },
        { name: 'Wiki', url: links.lore },
      ],
      projects: [links.github],
      ...(await live()),
    },
    {
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Cache-Control': 'public, max-age=60',
        'Content-Type': 'application/json; charset=utf-8',
      },
    },
  );
}

/** No `state` means that a space does not report it at all, `state` without `open` that it cannot now. */
async function live() {
  let now: Now | undefined;
  try {
    now = await readNow();
  } catch (error) {
    // The address and the links are worth giving out even when the database is not.
    console.error('Reading the state for SpaceAPI failed', error);
    return { state: {} };
  }
  if (!now) return {};

  const { office, downstairs } = now.temperature;
  const temperature = [
    { location: 'Upstairs', value: office },
    { location: 'Workshop', value: downstairs },
  ].flatMap(({ location, value }) =>
    value === undefined ? [] : [{ location, value, unit: '°C' }],
  );
  return {
    state: {
      open: now.open,
      ...(now.open ? {} : { message: 'Nobody has marked us open. Ask in the chat anyway.' }),
    },
    ...(temperature.length > 0 ? { sensors: { temperature } } : {}),
  };
}
