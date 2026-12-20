import { existsSync } from 'node:fs';

import type { D1Database, SiteData } from '@geliospace/database/site/d1';

import type { Now } from './now';

declare global {
  interface CloudflareEnv {
    DB?: D1Database;
  }
}

/** What is going on in the hangar. Nothing where the site runs without the bot and its database. */
export async function readNow(): Promise<Now | undefined> {
  const data = await openSiteData();
  if (!data) return undefined;
  const time = Date.now();
  const [open, temperature] = await Promise.all([
    data.isOpenForGuests(time),
    data.temperature(time),
  ]);
  return { open, temperature };
}

let fromFile: SiteData | undefined;

/** A SQLite file on our own server, D1 on Cloudflare. */
async function openSiteData(): Promise<SiteData | undefined> {
  const path = process.env['DATABASE_PATH'];
  if (path) {
    // The bot makes the file when it first starts.
    if (!fromFile && existsSync(path)) {
      const { sqliteSiteData } = await import('@geliospace/database/site/sqlite');
      fromFile = sqliteSiteData(path);
    }
    return fromFile;
  }
  if (navigator.userAgent !== 'Cloudflare-Workers') return undefined;
  const { getCloudflareContext } = await import('@opennextjs/cloudflare');
  const { DB } = getCloudflareContext().env;
  if (!DB) throw new Error('The D1 binding DB is missing from wrangler.jsonc');
  const { d1SiteData } = await import('@geliospace/database/site/d1');
  return d1SiteData(DB);
}
