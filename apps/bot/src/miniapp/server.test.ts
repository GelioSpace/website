import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { Hono } from 'hono';
import { afterEach, beforeEach, expect, it } from 'vitest';

import { serveMiniapp } from './server.ts';

let folder: string;
let server: Awaited<ReturnType<typeof serveMiniapp>> | undefined;

beforeEach(async () => {
  folder = await mkdtemp(join(tmpdir(), 'miniapp-'));
});
afterEach(async () => {
  server?.close();
  server = undefined;
  await rm(folder, { recursive: true });
});

async function start() {
  const api = new Hono();
  api.get('/api/state', (c) => c.json({}));
  // Any free port.
  server = await serveMiniapp(api, folder, 0);
  const address = server.address();
  if (address === null || typeof address === 'string') throw new Error('No port');
  return (path: string) => fetch(`http://127.0.0.1:${address.port}${path}`);
}

it('hands out the app with its headers', async () => {
  await writeFile(join(folder, 'index.html'), '<title>app</title>');
  await mkdir(join(folder, 'assets'));
  await writeFile(join(folder, 'assets/index-abc.js'), '1');
  const get = await start();

  const page = await get('/?tgWebAppStartParam=x');
  expect(await page.text()).toBe('<title>app</title>');
  expect(page.headers.get('content-security-policy')).toContain(
    'frame-ancestors https://web.telegram.org',
  );
  expect(page.headers.get('cache-control')).toBe('no-cache');
  const script = await get('/assets/index-abc.js');
  expect(script.headers.get('content-type')).toContain('javascript');
  expect(script.headers.get('cache-control')).toContain('immutable');
  const missing = await get('/assets/old.js');
  expect(missing.status).toBe(404);
  expect(missing.headers.get('cache-control')).toBe('no-cache');
  expect((await get('/api/state')).headers.get('cache-control')).toBe('no-store');
  expect((await get('/..%2f..%2fetc/passwd')).status).toBe(404);
});

it('does not start without the app', async () => {
  await expect(start()).rejects.toThrow('ENOENT');
});
