import { failureSchema, stateSchema } from '@geliospace/miniapp/contract';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { User } from 'grammy/types';

import { board, resident } from '@geliospace/database/schema';
import {
  anya,
  bob,
  boss,
  guest,
  publicChat,
  telegram,
  testToken,
  type Telegram,
} from '../testing.ts';
import { signInitData } from './signing.ts';

let tg: Telegram;

beforeEach(async () => {
  vi.useFakeTimers({ now: Date.parse('2026-12-19T15:00:00Z'), toFake: ['Date'] }); // 19:00
  tg = await telegram({ appUrl: 'https://app.example' });
  await tg.addResident(anya);
  await tg.addResident(bob);
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const request = (user: User, path: string, body?: object | string) =>
  tg.miniappApi.request(`/api/${path}`, {
    method: path === 'state' ? 'GET' : 'POST',
    headers: { authorization: `tma ${signInitData(user, testToken)}` },
    ...(body === undefined ? {} : { body: typeof body === 'string' ? body : JSON.stringify(body) }),
  });

/** What the app shows afterwards. */
async function ask(user: User, path = 'state', body?: object) {
  const response = await request(user, path, body);
  expect(response.status).toBe(200);
  return stateSchema.parse(await response.json());
}

async function refusal(user: User, path: string, body?: object | string) {
  const response = await request(user, path, body);
  return [response.status, failureSchema.parse(await response.json()).error];
}

describe('who may do what', () => {
  it.each([undefined, '', 'tma', 'tma x=1', 'Bearer x'])(
    'nobody without Telegram: %s',
    async (header) => {
      for (const [method, path] of [
        ['GET', 'state'],
        ['POST', 'open'],
      ] as const) {
        const response = await tg.miniappApi.request(`/api/${path}`, {
          method,
          ...(header === undefined ? {} : { headers: { authorization: header } }),
        });
        expect(response.status).toBe(401);
      }
    },
  );

  it.each([
    ['here', { until: null }],
    ['open', undefined],
    ['close', undefined],
  ])('a guest cannot say /%s', async (path, body) => {
    await ask(anya, 'open');
    expect(await refusal(guest, path, body)).toEqual([403, 'residents_only']);
    expect(await ask(guest)).toMatchObject({ open: true, mine: null });
  });

  it('somebody taken off the list loses the right with the app open', async () => {
    await ask(anya, 'here', { until: null });
    await tg.database.delete(resident);
    expect(await refusal(anya, 'open')).toEqual([403, 'residents_only']);
    expect((await ask(anya)).role).toBe('guest');
    expect((await ask(boss)).role).toBe('resident');
  });

  it('a guest gets neither names, nor other guests’ words, nor the time when it will be empty', async () => {
    await ask(anya, 'here', { until: '21:45' });
    await ask(bob, 'coming', { time: '20:30', note: 'паять' });
    await ask(guest, 'coming', { time: '20:00', note: 'реклама' });
    const other: User = { ...guest, id: 70 };
    const text = await (await request(other, 'state')).text();
    expect(JSON.parse(text)).toEqual({
      role: 'guest',
      open: false,
      mine: null,
      waiting: false,
      somebody: true,
      coming: { count: 2, firstAt: '20:30', notes: ['паять'] },
    });
    expect(text).not.toMatch(/Аня|Bob|21:45|реклама/);
  });
});

describe('coming and going', () => {
  it('is the same mark as in the chat', async () => {
    await tg.say(anya, '/coming 21:00 паять');
    expect((await ask(anya)).mine).toEqual({
      state: 'coming',
      arrivesAt: '21:00',
      until: '22:00',
      note: 'паять',
    });
    await ask(anya, 'here', { until: null });
    expect(await tg.say(anya, '/who')).toBe('В ангаре:\nАня, примерно до 23:00');
    await ask(anya, 'here', { until: '20:00' });
    expect(await tg.say(anya, '/who')).toBe('В ангаре:\nАня, примерно до 20:00');
    expect((await ask(anya, 'away')).mine).toBeNull();
    expect(await tg.say(anya, '/who')).toBe('Никто не отметился.');
  });

  it('takes a plan without a time or a reason, and tidies the reason up', async () => {
    expect((await ask(guest, 'coming', { time: null, note: '' })).mine).toMatchObject({
      arrivesAt: null,
      until: '05:00',
      note: null,
    });
    const long = await ask(guest, 'coming', { time: null, note: `  паять\n\n${'а'.repeat(200)}` });
    expect(long.mine?.note).toMatch(/^паять а+…$/);
    expect(long.mine?.note).toHaveLength(60);
  });

  it.each([
    ['coming', { time: '19:00', note: '' }, 422, 'time'],
    ['coming', { time: '18:00', note: '' }, 422, 'time'],
    ['coming', { time: 'soon', note: '' }, 422, 'time'],
    ['here', { until: '18:00' }, 422, 'time'],
    ['coming', { time: 5 }, 400, 'bad_request'],
    ['coming', 'not json', 400, 'bad_request'],
    ['here', undefined, 400, 'bad_request'],
    ['coming', { time: null, note: 'x'.repeat(9000) }, 413, 'bad_request'],
  ])('refuses /%s with %j', async (path, body, status, error) => {
    expect(await refusal(anya, path, body)).toEqual([status, error]);
    expect((await ask(anya)).mine).toBeNull();
  });
});

describe('opening for guests', () => {
  it('shows on the board and tells those who asked, once', async () => {
    await tg.say(boss, '/board', publicChat);
    expect(await ask(guest, 'notify')).toMatchObject({ waiting: true });
    const opened = await ask(anya, 'open');
    expect(opened).toMatchObject({
      open: true,
      openedBy: { name: 'Аня', at: '19:00' },
      here: [{ name: 'Аня', guest: false, until: '23:00' }],
    });
    expect(tg.last(guest)?.text).toContain('открыт для гостей');
    const onBoard = tg.messages.find(({ id }) => tg.pinned.has(id));
    expect(onBoard?.text).toContain('Открыто для гостей');
    expect(await ask(guest)).toMatchObject({ open: true, waiting: false });
    expect(await ask(anya, 'close')).toMatchObject({ open: false, openedBy: null });
    expect(onBoard?.text).not.toContain('Открыто для гостей');
  });

  it('asks for the right to write before promising to', async () => {
    tg.strangers.add(guest.id);
    expect(await refusal(guest, 'notify')).toEqual([409, 'write_access']);
    expect(await ask(guest)).toMatchObject({ waiting: false });
    tg.strangers.clear();
    expect(await ask(guest, 'notify')).toMatchObject({ waiting: true });
  });

  it('keeps the mark when Telegram does not take the board, and writes that down', async () => {
    await tg.say(boss, '/board', publicChat);
    const errors = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    tg.refusals.set('editMessageText', { code: 500, description: 'Internal Server Error' });
    expect(await ask(anya, 'here', { until: null })).toMatchObject({ mine: { state: 'here' } });
    expect(errors).toHaveBeenCalledWith(
      expect.stringContaining('Updating the board after the app'),
    );
    tg.refusals.clear();
    await tg.everyMinute();
    expect(tg.messages.find(({ id }) => tg.pinned.has(id))?.text).toContain('кто-то есть');
  });
});

describe('the button', () => {
  const appButtons = (chat: { id: number }) =>
    tg
      .last(chat)
      ?.keyboard?.inline_keyboard.flat()
      .filter(({ text }) => text === 'Открыть приложение');

  it('opens the app in private', async () => {
    for (const person of [guest, anya]) {
      await tg.say(person, '/start');
      expect(appButtons(person)).toMatchObject([{ web_app: { url: 'https://app.example' } }]);
    }
  });

  it('is a link on the board, and only once the app is set up in @BotFather', async () => {
    await tg.say(boss, '/board', publicChat);
    expect(appButtons(publicChat)).toEqual([]);
    tg.bot.botInfo = { ...tg.bot.botInfo, has_main_web_app: true };
    await tg.database.delete(board);
    await tg.say(boss, '/board', publicChat);
    expect(appButtons(publicChat)).toMatchObject([
      { url: 'https://t.me/geliospace_test_bot?startapp' },
    ]);
  });

  it('is not there without an address', async () => {
    tg = await telegram();
    await tg.say(guest, '/start');
    expect(appButtons(guest)).toEqual([]);
  });
});
