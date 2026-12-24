import type { D1Database } from '@geliospace/database/d1';
import { join } from 'node:path';

import { afterAll, afterEach, describe, expect, it, vi } from 'vitest';
import { getPlatformProxy } from 'wrangler';

import type { BotOptions } from './bot.ts';

// Knowing its own identity in advance keeps the bot from asking Telegram for it.
vi.mock('./bot.ts', async (importOriginal) => {
  const original = await importOriginal<typeof import('./bot.ts')>();
  const { botInfo } = await import('./fixtures.ts');
  return {
    createBot: (options: BotOptions) => {
      const made = original.createBot(options);
      made.bot.botInfo = botInfo;
      return made;
    },
  };
});

// A real local D1, empty: nothing in it is set up, so a query fails, and that is what one test wants.
const platform = await getPlatformProxy<{ DB: D1Database }>({
  configPath: join(import.meta.dirname, '../wrangler.jsonc'),
  persist: false,
});
const { DB } = platform.env;
afterAll(() => platform.dispose());
const env = { BOT_TOKEN: '1:test', WEBHOOK_SECRET: 'right', SUPERADMIN_IDS: '1,2', DB };

afterEach(() => {
  vi.resetModules();
});

function post(secret?: string): Request {
  return new Request('https://bot.example/', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      ...(secret === undefined ? {} : { 'x-telegram-bot-api-secret-token': secret }),
    },
    body: JSON.stringify({ update_id: 1 }),
  });
}

// The worker keeps its bot between requests, so each test loads a fresh copy.
async function loadWorker() {
  return (await import('./worker.ts')).default;
}

it.each([
  ['no secret', undefined, 401],
  ['a wrong secret', 'wrong', 401],
  ['the right secret', 'right', 200],
])('answers an update with %s', async (_name, secret, status) => {
  const worker = await loadWorker();
  expect((await worker.fetch(post(secret), env)).status).toBe(status);
});

it.each(['BOT_TOKEN', 'WEBHOOK_SECRET', 'SUPERADMIN_IDS'])(
  'refuses to run without %s',
  async (name) => {
    const worker = await loadWorker();
    await expect(worker.fetch(post('right'), { ...env, [name]: '' })).rejects.toThrow(name);
  },
);

it.each(['1,', 'kai', '-5', '1;2'])('refuses to guess who the superadmins are: %s', async (ids) => {
  const worker = await loadWorker();
  await expect(worker.fetch(post('right'), { ...env, SUPERADMIN_IDS: ids })).rejects.toThrow(
    'SUPERADMIN_IDS',
  );
});

describe('the app', () => {
  const withApp = {
    ...env,
    APP_URL: 'https://bot.example',
    ASSETS: { fetch: () => Promise.resolve(new Response('app')) },
  };
  const get = (path: string) => new Request(`https://bot.example${path}`);

  it('comes from the same address as the updates go to', async () => {
    const worker = await loadWorker();
    const page = await worker.fetch(get('/'), withApp);
    expect(await page.text()).toBe('app');
    expect(page.headers.get('content-security-policy')).toContain('web.telegram.org');
    expect((await worker.fetch(get('/api/state'), withApp)).status).toBe(401);
    expect((await worker.fetch(post('right'), withApp)).status).toBe(200);
  });

  it('is not there without an address', async () => {
    const worker = await loadWorker();
    expect((await worker.fetch(get('/'), { ...withApp, APP_URL: '' })).status).toBe(405);
  });

  it('needs https', async () => {
    const worker = await loadWorker();
    await expect(
      worker.fetch(get('/'), { ...withApp, APP_URL: 'http://bot.example' }),
    ).rejects.toThrow('APP_URL');
  });
});

it('looks at the board on schedule', async () => {
  const worker = await loadWorker();
  await expect(worker.scheduled(undefined, env)).rejects.toThrow(
    /Failed query: delete from "presence"/,
  );
});
