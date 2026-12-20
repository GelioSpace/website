// Cloudflare Workers entry point: Telegram calls us through a webhook.
import { d1Database, type D1Database } from '@geliospace/database/d1';
import { webhookCallback } from 'grammy';

import { createBot } from './bot.ts';
import { parseSuperadmins } from './env.ts';
import { parseHomeAssistant } from './temperature/home-assistant.ts';
import { syncTemperature, throwFailures } from './temperature/sync.ts';

interface Env {
  BOT_TOKEN?: string;
  WEBHOOK_SECRET?: string;
  SUPERADMIN_IDS?: string;
  HASS_HOST?: string;
  HASS_TOKEN?: string;
  DB: D1Database;
}

interface Running {
  handle: (request: Request) => Promise<Response>;
  everyMinute: () => Promise<void>;
}

// Built once per isolate, so getMe is not called again for every update.
let running: Running | undefined;

function start({ BOT_TOKEN, WEBHOOK_SECRET, SUPERADMIN_IDS, DB, ...env }: Env): Running {
  if (!BOT_TOKEN) throw new Error('Missing secret BOT_TOKEN');
  // Without a secret anyone who finds the address could pose as Telegram.
  if (!WEBHOOK_SECRET) throw new Error('Missing secret WEBHOOK_SECRET');
  if (!SUPERADMIN_IDS) throw new Error('Missing secret SUPERADMIN_IDS');
  const database = d1Database(DB);
  const home = parseHomeAssistant(env);
  const { bot, syncBoard } = createBot({
    token: BOT_TOKEN,
    superadmins: parseSuperadmins(SUPERADMIN_IDS),
    database,
  });
  return {
    handle: webhookCallback(bot, 'cloudflare-mod', { secretToken: WEBHOOK_SECRET }),
    everyMinute: async () => {
      // Neither has to wait for the other or suffer when it fails.
      const results = await Promise.allSettled([
        syncBoard(),
        ...(home ? [syncTemperature(database, home)] : []),
      ]);
      throwFailures(results, 'Scheduled work');
    },
  };
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    if (request.method !== 'POST') return new Response(null, { status: 405 });
    running ??= start(env);
    return running.handle(request);
  },

  /** Every minute, see wrangler.jsonc. */
  async scheduled(_event: unknown, env: Env): Promise<void> {
    running ??= start(env);
    await running.everyMinute();
  },
};
