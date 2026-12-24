import { afterEach, expect, it, vi } from 'vitest';

import { ask } from './api.ts';

afterEach(() => {
  vi.unstubAllGlobals();
});

const state = {
  role: 'guest',
  open: true,
  mine: null,
  waiting: false,
  somebody: true,
  coming: { count: 0, firstAt: null, notes: [] },
};

function answerWith(answer: () => Response) {
  const fetch = vi.fn<typeof globalThis.fetch>(
    () =>
      // Whatever the answer throws comes out as fetch would give it: a rejection.
      new Promise<Response>((resolve) => {
        resolve(answer());
      }),
  );
  vi.stubGlobal('fetch', fetch);
  return fetch;
}

it('sends what Telegram signed and returns the state', async () => {
  const fetch = answerWith(() => Response.json(state));
  expect(await ask('signed', { name: 'coming', body: { time: null, note: 'x' } })).toEqual({
    state,
  });
  const [url, init] = fetch.mock.calls[0] ?? [];
  expect(url).toBe('/api/coming');
  expect(init).toMatchObject({
    method: 'POST',
    headers: { authorization: 'tma signed' },
    body: '{"time":null,"note":"x"}',
  });
});

it.each([
  ['what the bot refused', () => Response.json({ error: 'time' }, { status: 422 }), 'time'],
  ['a proxy without the bot', () => new Response('', { status: 502 }), 'network'],
  ['a page instead of JSON', () => new Response('<html>', { status: 504 }), 'network'],
  [
    'no connection',
    () => {
      throw new TypeError('Failed to fetch');
    },
    'network',
  ],
  [
    'a silent server',
    () => {
      throw new DOMException('', 'TimeoutError');
    },
    'network',
  ],
])('tells %s', async (_name, answer, problem) => {
  answerWith(answer);
  expect(await ask('signed')).toEqual({ problem });
});

it('does not show an answer it does not understand', async () => {
  answerWith(() => Response.json({ ...state, coming: undefined }));
  await expect(ask('signed')).rejects.toThrow();
});
