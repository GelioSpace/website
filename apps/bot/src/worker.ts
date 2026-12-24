// Cloudflare Workers entry point: Telegram calls us through a webhook.
import { d1Database, type D1Database } from '@geliospace/database/d1';
import { webhookCallback } from 'grammy';
import type { Hono } from 'hono';

import { createBot } from './bot.ts';
import { parseAppUrl, parseSuperadmins } from './env.ts';
import { miniappSite } from './miniapp/site.ts';

interface Env {
  BOT_TOKEN?: string;
  WEBHOOK_SECRET?: string;
  SUPERADMIN_IDS?: string;
  /** The app's address, which is this worker's own. Without it there is no app. */
  APP_URL?: string;
  /** The built app, see wrangler.jsonc. */
  ASSETS?: { fetch: (request: Request) => Promise<Response> };
  DB: D1Database;
}

interface Running {
  site: Hono | undefined;
  handle: (request: Request) => Promise<Response>;
  everyMinute: () => Promise<void>;
}

// Built once per isolate, so getMe is not called again for every update.
let running: Running | undefined;

function start({ BOT_TOKEN, WEBHOOK_SECRET, SUPERADMIN_IDS, APP_URL, ASSETS, DB }: Env): Running {
  if (!BOT_TOKEN) throw new Error('Missing secret BOT_TOKEN');
  // Without a secret anyone who finds the address could pose as Telegram.
  if (!WEBHOOK_SECRET) throw new Error('Missing secret WEBHOOK_SECRET');
  if (!SUPERADMIN_IDS) throw new Error('Missing secret SUPERADMIN_IDS');
  const appUrl = parseAppUrl(APP_URL);
  if (appUrl !== undefined && ASSETS === undefined) throw new Error('Missing binding ASSETS');
  const { bot, everyMinute, miniappApi } = createBot({
    token: BOT_TOKEN,
    superadmins: parseSuperadmins(SUPERADMIN_IDS),
    database: d1Database(DB),
    ...(appUrl === undefined ? {} : { appUrl }),
  });
  return {
    site:
      appUrl === undefined || ASSETS === undefined
        ? undefined
        : miniappSite(miniappApi, (c) => ASSETS.fetch(c.req.raw)),
    handle: webhookCallback(bot, 'cloudflare-mod', { secretToken: WEBHOOK_SECRET }),
    everyMinute,
  };
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    running ??= start(env);
    // The app posts only to /api. Any other post is an update from Telegram.
    const isApi = new URL(request.url).pathname.startsWith('/api/');
    if (request.method === 'POST' && !isApi) return running.handle(request);
    if (running.site !== undefined) return running.site.fetch(request);
    return new Response(null, { status: 405 });
  },

  /** Every minute, see wrangler.jsonc. */
  async scheduled(_event: unknown, env: Env): Promise<void> {
    running ??= start(env);
    await running.everyMinute();
  },
};
