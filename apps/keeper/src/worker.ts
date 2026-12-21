// Cloudflare Workers entry point, woken every minute (wrangler.jsonc). There is nothing to copy:
// D1 keeps its own history, and wrangler applies the migrations, see the README.
import { d1Database, type D1Database } from '@geliospace/database/d1';

import { syncTemperature } from './temperature/sync.ts';
import { homeAssistantThermometer, parseHomeAssistant } from './vendor/home-assistant/index.ts';

interface Env {
  HASS_HOST?: string;
  HASS_TOKEN?: string;
  DB: D1Database;
}

export default {
  async scheduled(_event: unknown, env: Env): Promise<void> {
    const home = parseHomeAssistant(env);
    if (!home)
      throw new Error('Missing secrets HASS_HOST and HASS_TOKEN: the keeper has no other work');
    await syncTemperature(d1Database(env.DB), homeAssistantThermometer(home));
  },
};
