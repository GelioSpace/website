import type { D1Database } from '@geliospace/database/d1';
import { afterEach, expect, it, vi } from 'vitest';

import type { BotOptions } from './bot.ts';

// Knowing its own identity in advance keeps the bot from asking Telegram for it.
vi.mock('./bot.ts', async (importOriginal) => {
  const original = await importOriginal<typeof import('./bot.ts')>();
  return {
    createBot: (options: BotOptions) => {
      const made = original.createBot(options);
      made.bot.botInfo = { id: 1, is_bot: true, first_name: 'Test' } as typeof made.bot.botInfo;
      return made;
    },
  };
});

const DB = {
  prepare: () => {
    throw new Error('An empty update needs no database');
  },
} as unknown as D1Database;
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

it('looks at the board on schedule', async () => {
  const worker = await loadWorker();
  await expect(worker.scheduled(undefined, env)).rejects.toMatchObject({
    errors: [{ cause: { message: expect.stringContaining('needs no database') as string } }],
  });
});
