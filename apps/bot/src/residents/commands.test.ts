import { beforeEach, describe, expect, it, vi } from 'vitest';

import { resident, residentsChat as residentsChatTable } from '@geliospace/database/schema';
import {
  anya,
  bob,
  boss,
  deputy,
  guest,
  publicChat,
  residentsChat,
  telegram,
  type Telegram,
} from '../testing.ts';

let tg: Telegram;

beforeEach(() => {
  tg = telegram();
  tg.people.set(residentsChat.id, new Set([boss.id, deputy.id, bob.id]));
});

const residents = async () =>
  (await tg.database.select().from(resident).orderBy(resident.name)).map(({ name }) => name);
const privately = (person: typeof boss) =>
  ({ id: person.id, type: 'private', first_name: person.first_name }) as const;
const choose = (from: typeof boss, ...people: (typeof boss)[]) =>
  tg.service(from, privately(from), {
    users_shared: {
      request_id: 1,
      users: people.map(({ id, first_name }) => ({ user_id: id, first_name })),
    },
  });
const link = () => tg.say(boss, '/link', residentsChat);
const menuMethods = (userId: number) =>
  tg.calls
    .filter(
      ({ payload }) => (payload['scope'] as { chat_id?: number } | undefined)?.chat_id === userId,
    )
    .map(({ method }) => method);

describe('adding', () => {
  it('sends the new resident a link and tells the other superadmin', async () => {
    await link();
    await tg.say(boss, '/residents');
    await tg.press(boss, 'Добавить');
    await choose(boss, anya);
    expect(await residents()).toEqual(['Аня']);
    expect(tg.last(anya)?.text).toContain('https://t.me/+once');
    expect(tg.last(deputy)?.text).toBe('Босс: Аня теперь резидент.');
    expect(tg.last(boss)?.text).toContain('отправил сам');
    expect(tg.calls.find(({ method }) => method === 'createChatInviteLink')?.payload).toMatchObject(
      { chat_id: residentsChat.id, member_limit: 1 },
    );
    expect(await tg.say(anya, '/here')).toMatch(/^Записано/);
    expect(menuMethods(anya.id)).toEqual(['setMyCommands', 'setMyCommands', 'setMyCommands']);
  });

  it('gives the superadmin the link when the bot may not write first', async () => {
    await link();
    tg.strangers.add(anya.id).add(deputy.id);
    await choose(boss, anya);
    expect(tg.last(boss)?.text).toMatch(/Перешлите[^]*t\.me\/\+once[^]*не смог об этом написать/);
  });

  it('adds the resident and says so when there is no link to give', async () => {
    await link();
    const description = 'not enough rights to manage chat invite link';
    tg.refusals.set('createChatInviteLink', { code: 400, description });
    const log = vi.spyOn(console, 'error').mockReturnValue();
    await choose(boss, anya);
    expect(await residents()).toEqual(['Аня']);
    expect(tg.last(boss)?.text).toMatch(/Аня теперь резидент[^]*пригласите руками/);
    expect(log).toHaveBeenCalledExactlyOnceWith(expect.stringContaining(description));
    log.mockRestore();
  });

  it('works without a chat, for several people, and not twice', async () => {
    await choose(boss, anya, bob);
    expect(await residents()).toEqual(['Bob', 'Аня']);
    await choose(deputy, anya, boss);
    expect(tg.messages.slice(-2).map(({ text }) => text)).toEqual([
      'Аня и так резидент.',
      'Босс и так резидент.',
    ]);
    expect(await residents()).toHaveLength(2);
  });

  it('can be called off', async () => {
    expect(await tg.say(boss, 'Отмена')).toBe('Ладно.');
  });
});

describe('removing', () => {
  beforeEach(async () => {
    await link();
    await choose(boss, anya);
    tg.people.get(residentsChat.id)?.add(anya.id);
    await tg.say(anya, '/open');
    await tg.say(boss, '/residents');
  });

  it('takes away the mark, the link and the chat, after a confirmation', async () => {
    await tg.press(boss, 'Аня');
    expect(await residents()).toEqual(['Аня']);
    await tg.press(boss, 'Убрать');
    expect(await residents()).toEqual([]);
    expect(tg.last(boss)?.text).toBe('Аня больше не резидент.');
    expect(tg.last(deputy)?.text).toBe('Босс: Аня больше не резидент.');
    expect(tg.people.get(residentsChat.id)?.has(anya.id)).toBe(false);
    expect(tg.calls.some(({ method }) => method === 'revokeChatInviteLink')).toBe(true);
    expect(await tg.say(guest, '/who')).toMatch(/^Сейчас в ангаре никто не отметился/);
    expect(await tg.say(anya, '/here')).toMatch(/^Это для резидентов/);
    expect(menuMethods(anya.id).slice(-3)).toEqual([
      'deleteMyCommands',
      'deleteMyCommands',
      'deleteMyCommands',
    ]);
  });

  it('says so when Telegram does not let the bot remove the person from the chat', async () => {
    tg.refusals.set('unbanChatMember', { code: 400, description: "can't remove chat owner" });
    const log = vi.spyOn(console, 'error').mockReturnValue();
    await tg.press(boss, 'Аня');
    await tg.press(boss, 'Убрать');
    expect(await residents()).toEqual([]);
    expect(tg.last(boss)?.text).toContain('уберите руками');
    expect(log).toHaveBeenCalledExactlyOnceWith(expect.stringContaining("can't remove chat owner"));
    expect(String(log.mock.calls)).not.toContain('Аня');
    log.mockRestore();
  });

  it('copes with another superadmin who was faster', async () => {
    await tg.press(boss, 'Аня');
    await tg.database.delete(resident);
    await tg.press(boss, 'Убрать');
    expect(tg.last(boss)?.text).toMatch(/уже нет/);
  });
});

describe('people who are in the chat already', () => {
  beforeEach(link);

  const claim = (person: typeof boss) => tg.press(person, 'Я резидент', residentsChat);

  it('ask once, and the first superadmin decides', async () => {
    expect((await claim(bob)).text).toMatch(/Спросил/);
    expect((await claim(bob)).text).toMatch(/Уже спросил/);
    await tg.press(boss, 'Записать');
    expect(await residents()).toEqual(['Bob']);
    await tg.press(
      deputy,
      'Нет',
      undefined,
      tg.messages.find(({ chatId, keyboard }) => chatId === deputy.id && keyboard !== undefined),
    );
    expect(await residents()).toEqual(['Bob']);
    expect((await claim(bob)).text).toMatch(/и так/);
    // They need no link to a chat they are in.
    expect(tg.calls.some(({ method }) => method === 'createChatInviteLink')).toBe(false);
  });

  it('may ask again after a refusal, or if nobody could be asked', async () => {
    await claim(bob);
    await tg.press(boss, 'Нет');
    expect(await residents()).toEqual([]);
    tg.strangers.add(boss.id).add(deputy.id);
    expect((await claim(bob)).text).toMatch(/Не смог написать/);
    tg.strangers.clear();
    expect((await claim(bob)).text).toMatch(/Спросил/);
  });
});

describe('everybody else', () => {
  it('cannot manage residents', async () => {
    await tg.addResident(bob);
    expect(await tg.say(bob, '/residents')).toMatch(/только суперадмины/);
    expect(await tg.say(bob, '/link', residentsChat)).toMatch(/только суперадмины/);
    await choose(bob, guest);
    await choose(guest, guest);
    expect(await residents()).toEqual(['Bob']);
  });

  it('cannot use the buttons of a superadmin either', async () => {
    await tg.addResident(bob);
    await tg.say(boss, '/residents');
    const on = tg.last(boss);
    await expect(tg.press(guest, 'Bob', undefined, on)).rejects.toThrow('kept spinning');
    expect(await residents()).toEqual(['Bob']);
  });
});

describe('/link and /residents', () => {
  it('refuse the wrong chat', async () => {
    expect(await tg.say(boss, '/residents', publicChat)).toMatch(/в личку/);
    expect(await tg.say(boss, '/link', publicChat)).toMatch(/в закрытом чате/);
    tg.demote();
    expect(await link()).toMatch(/администратором/);
    expect(await tg.database.select().from(residentsChatTable)).toEqual([]);
  });
});
