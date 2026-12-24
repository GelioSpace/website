import { once } from 'node:events';
import { access } from 'node:fs/promises';
import { join } from 'node:path';

import { serve } from '@hono/node-server';
import { serveStatic } from '@hono/node-server/serve-static';
import type { Hono } from 'hono';

import { miniappSite } from './site.ts';

/** On our own server the bot hands out the app by itself; a proxy in front of it speaks HTTPS. */
export async function serveMiniapp(api: Hono, folder: string, port: number) {
  // Said at the start, not with a 404 to the first person who opens the app.
  await access(join(folder, 'index.html'));
  const server = serve({
    fetch: miniappSite(api, serveStatic({ root: folder })).fetch,
    hostname: '0.0.0.0',
    port,
  });
  // Rejects if the port is taken.
  await once(server, 'listening');
  return server;
}
