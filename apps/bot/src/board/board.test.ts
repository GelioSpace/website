import { locales } from '@geliospace/i18n';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { opening, residentsChat as residentsChatTable } from '@geliospace/database/schema';
import {
  anya,
  bob,
  boss,
  guest,
  publicChat,
  residentsChat,
  telegram,
  type Telegram,
} from '../testing.ts';

let tg: Telegram;

beforeEach(async () => {
  vi.useFakeTimers({ now: Date.parse('2026-12-19T15:00:00Z'), toFake: ['Date'] }); // 19:00
  tg = telegram();
  await tg.addResident(anya);
  await tg.addResident(bob);
  await tg.say(boss, '/board', publicChat);
});

afterEach(() => {
  vi.useRealTimers();
});

const inChat = () => tg.messages.filter(({ chatId }) => chatId === publicChat.id);
function board() {
  const message = inChat().find(({ id }) => tg.pinned.has(id));
  if (message === undefined) throw new Error('No board');
  return message;
}
const press = (...[from, label]: [Parameters<Telegram['press']>[0], string]) =>
  tg.press(from, label, publicChat, board());

describe('the board', () => {
  it('is pinned silently', () => {
    expect(inChat()).toHaveLength(1);
    expect(board().text).toBe('Сейчас в ангаре никто не отметился. Хотите зайти, спросите в чате.');
    expect(tg.calls.find(({ method }) => method === 'pinChatMessage')?.payload).toMatchObject({
      disable_notification: true,
    });
  });

  it('follows people without writing to the chat or naming them', async () => {
    await press(guest, 'Зайду сегодня');
    await press(anya, 'Я в ангаре');
    expect(board().text).toBe(
      'Сейчас в ангаре кто-то есть, но для гостей не открыто. Хотите зайти, спросите в чате.\nСегодня собираются прийти: 1',
    );
    expect(inChat()).toHaveLength(1);
  });

  it('shows when the first resident comes, not when a guest does', async () => {
    await tg.say(guest, '/coming 20:00');
    expect(board().text).toMatch(/Сегодня собираются прийти: 1$/);
    await tg.say(anya, '/coming 22:00');
    await tg.say(bob, '/coming 21:00');
    expect(board().text).toMatch(/Сегодня собираются прийти: 3, первый к 21:00$/);
  });

  it('shows what residents come for, but not what guests write', async () => {
    await tg.say(anya, '/coming к 21 паять');
    await tg.say(guest, '/coming к 20 купить что-нибудь');
    expect(board().text).toMatch(/Сегодня собираются прийти: 2, первый к 21:00\nПланы: паять$/);
  });

  it('keeps the time when a reason comes later', async () => {
    await tg.say(anya, '/coming 21:00');
    await tg.say(anya, '/coming паять');
    expect((await press(bob, 'Кто там?')).text).toContain('Аня, к 21:00: паять');
  });

  it('follows what people tell the bot in private', async () => {
    await tg.say(anya, '/here');
    expect(board().text).toMatch(/^Сейчас в ангаре кто-то есть/);
  });

  it('answers "who is there" to each person according to what they may know', async () => {
    await press(anya, 'Я в ангаре');
    expect((await press(bob, 'Кто там?')).text).toContain('Аня');
    expect((await press(guest, 'Кто там?')).text).not.toContain('Аня');
  });

  it('sends a resident to the private chat when the list does not fit the pop-up', async () => {
    for (let id = 20; id < 40; id++) {
      await tg.say({ ...guest, id, first_name: `Константин ${id}` }, '/coming');
    }
    expect(await press(anya, 'Кто там?')).toMatchObject({
      url: 'https://t.me/geliospace_test_bot?start=who',
    });
  });

  it.each(['Я в ангаре', 'Открыть для гостей'])(
    'refuses a guest who presses "%s"',
    async (label) => {
      expect((await press(guest, label)).text).toMatch(/^Это для резидентов/);
      expect(board().text).toMatch(/^Сейчас в ангаре никто не отметился/);
    },
  );

  it.each(locales)('fits every pop-up into the 200 characters of Telegram (%s)', async (locale) => {
    const speaks = (person: typeof anya) => ({ ...person, language_code: locale });
    for (const [person, label] of [
      [guest, 'Зайду сегодня'],
      [guest, 'Я в ангаре'],
      [guest, 'Кто там?'],
      [guest, 'Снять отметку'],
      [anya, 'Зайду сегодня'],
      [anya, 'Открыть для гостей'],
      [guest, 'Зайду сегодня'],
      [anya, 'Зайду сегодня'],
      [anya, 'Закрыть для гостей'],
    ] as const) {
      const { text = '' } = await press(speaks(person), label);
      expect(text).not.toBe('');
      expect(text.length).toBeLessThanOrEqual(200);
    }
  });
});

describe('being open for guests', () => {
  it('is announced once and taken back when it is over', async () => {
    await press(anya, 'Открыть для гостей');
    await press(bob, 'Я в ангаре');
    await tg.everyMinute();
    expect(inChat()).toHaveLength(2);
    expect(inChat()[1]?.text).toMatch(/^☀️ Открыто для гостей/);
    await press(anya, 'Закрыть для гостей');
    expect(inChat()[1]?.text).toMatch(/уже закрыто/);
    // Nobody is thrown out.
    expect((await press(anya, 'Кто там?')).text).toMatch(/Аня[^]*Bob/);
  });

  it('ends with the last person who leaves or is forgotten', async () => {
    await press(anya, 'Открыть для гостей');
    await tg.say(bob, '/here 20:00');
    await press(anya, 'Снять отметку');
    expect(board().text).toMatch(/^☀️ Открыто/);
    vi.setSystemTime(Date.parse('2026-12-19T16:00:00Z'));
    await tg.everyMinute();
    expect(board().text).toMatch(/^Сейчас в ангаре никто не отметился/);
    expect(inChat()[1]?.text).toMatch(/уже закрыто/);
    // The next person to come does not open the door by accident.
    await press(bob, 'Я в ангаре');
    expect(board().text).toMatch(/^Сейчас в ангаре кто-то есть/);
  });

  it('is announced once even if two updates come together', async () => {
    await tg.say(anya, '/here');
    await tg.database.insert(opening).values({ onlyRow: 1 });
    await Promise.all([tg.everyMinute(), tg.everyMinute()]);
    expect(inChat()).toHaveLength(2);
  });

  it('is announced later if Telegram refused the first time', async () => {
    tg.refusals.set('sendMessage', { code: 500, description: 'Internal Server Error' });
    await expect(press(anya, 'Открыть для гостей')).rejects.toThrow('Refused');
    tg.refusals.clear();
    await tg.everyMinute();
    expect(inChat()).toHaveLength(2);
  });
});

describe('trouble with the chat', () => {
  it('catches up after Telegram asked to slow down', async () => {
    tg.refusals.set('editMessageText', { code: 429, description: 'Too Many Requests' });
    await press(anya, 'Я в ангаре');
    expect(board().text).toMatch(/^Сейчас в ангаре никто/);
    tg.refusals.clear();
    await tg.everyMinute();
    expect(board().text).toMatch(/^Сейчас/);
  });

  it('forgets a board that somebody deleted', async () => {
    tg.messages.length = 0;
    await tg.say(anya, '/here');
    const before = tg.calls.length;
    await tg.everyMinute();
    expect(tg.calls).toHaveLength(before);
  });
});

it('goes on working in private after the bot was removed from the chat', async () => {
  tg.refusals.set('editMessageText', { code: 403, description: 'Forbidden: bot was kicked' });
  expect(await tg.say(anya, '/open')).toMatch(/^Открыто/);
  tg.refusals.clear();
  await tg.everyMinute();
  expect(inChat()).toHaveLength(1);
});

describe('/board', () => {
  it('moves the board and leaves the old one without buttons', async () => {
    const old = board();
    await press(anya, 'Открыть для гостей');
    await tg.say(boss, '/board', publicChat);
    expect(board().id).not.toBe(old.id);
    expect(old).toMatchObject({ text: expect.stringMatching(/больше не обновляется/) as string });
    expect(old.keyboard).toBeUndefined();
    // Still the one announcement.
    expect(inChat()).toHaveLength(3);
  });

  it('stays in the topic where it was asked for', async () => {
    const topic = { is_topic_message: true, message_thread_id: 55 };
    await tg.say(boss, '/board', publicChat, topic);
    await press(anya, 'Открыть для гостей');
    const sent = tg.calls.filter(({ method }) => method === 'sendMessage').slice(-2);
    expect(sent.map(({ payload }) => payload['message_thread_id'])).toEqual([55, 55]);
  });

  it('is for superadmins, public chats and bots with the right to pin', async () => {
    const id = board().id;
    expect(await tg.say(anya, '/board', publicChat)).toMatch(/только суперадмины/);
    expect(await tg.say(boss, '/board')).toMatch(/в общем чате/);
    await tg.database.insert(residentsChatTable).values({ onlyRow: 1, chatId: residentsChat.id });
    expect(await tg.say(boss, '/board', residentsChat)).toMatch(/чат резидентов/);
    tg.demote();
    expect(await tg.say(boss, '/board', publicChat)).toMatch(/администратором/);
    expect(board().id).toBe(id);
  });
});

describe('telling a guest when it opens', () => {
  const told = () =>
    tg.messages.filter(({ chatId, text }) => chatId === guest.id && text.startsWith('☀️'));

  it('writes once in private when a resident opens, then forgets the wish', async () => {
    await tg.say(guest, '/start');
    expect(await press(guest, 'Сообщить, когда откроют')).toMatchObject({
      text: 'Напишу вам в личку, когда откроют.',
    });
    expect(tg.last(guest)?.text).toMatch(/^Напишу сюда, когда кто-то откроет/);
    await tg.say(anya, '/open');
    expect(told()).toHaveLength(1);
    await tg.say(anya, '/close');
    await tg.say(anya, '/open');
    expect(told()).toHaveLength(1);
  });

  it('sends a stranger to the private chat first', async () => {
    tg.strangers.add(guest.id);
    const answer = await press(guest, 'Сообщить, когда откроют');
    expect(answer).toMatchObject({ url: expect.stringMatching(/\?start=notify$/) as unknown });
    tg.strangers.delete(guest.id);
    await tg.say(anya, '/open');
    expect(told()).toHaveLength(0);
  });

  it('takes the wish from the link', async () => {
    expect(await tg.say(guest, '/start notify')).toMatch(/^Напишу сюда/);
    await tg.say(anya, '/open');
    expect(told()).toHaveLength(1);
  });

  it('forgets the wish when the day ends', async () => {
    await tg.say(guest, '/start notify');
    vi.setSystemTime(Date.parse('2026-12-20T01:30:00Z')); // 05:30
    await tg.say(anya, '/open');
    expect(told()).toHaveLength(0);
  });

  it('is not offered while it is open', async () => {
    await tg.say(anya, '/open');
    const labels = board()
      .keyboard?.inline_keyboard.flat()
      .map(({ text }) => text);
    expect(labels).not.toContain('Сообщить, когда откроют');
  });
});

describe('the Sunday reminder', () => {
  const at = (moment: string) => vi.setSystemTime(Date.parse(`${moment}+04:00`));
  const reminders = () => inChat().filter(({ text }) => text.startsWith('Сегодня воскресенье'));

  it('goes out once on a Sunday morning, under the board', async () => {
    at('2026-12-20T10:59:00');
    await tg.everyMinute();
    expect(reminders()).toHaveLength(0);
    at('2026-12-20T11:00:00');
    await Promise.all([tg.everyMinute(), tg.everyMinute()]);
    at('2026-12-20T14:00:00');
    await tg.everyMinute();
    expect(reminders()).toHaveLength(1);
    expect(reminders()[0]?.text).toMatch(
      /^Сегодня воскресенье: с 15:00 до 22:00 обычно кто-то есть\./u,
    );
  });

  it('comes again the next Sunday', async () => {
    at('2026-12-20T11:00:00');
    await tg.everyMinute();
    at('2026-12-27T12:00:00');
    await tg.everyMinute();
    expect(reminders()).toHaveLength(2);
  });

  it('stays quiet on other days and once the open day is over', async () => {
    at('2026-12-19T12:00:00');
    await tg.everyMinute();
    at('2026-12-20T22:00:00');
    await tg.everyMinute();
    expect(reminders()).toHaveLength(0);
  });
});

describe('nobody inside', () => {
  it('does not send people to the chat when somebody is coming today', async () => {
    await tg.say(guest, '/coming');
    expect(board().text).toBe('Сейчас в ангаре никто не отметился.\nСегодня собираются прийти: 1');
  });
});
