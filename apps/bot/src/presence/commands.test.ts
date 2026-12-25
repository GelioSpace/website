import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { presence, residentsChat as residentsChatTable } from '@geliospace/database/schema';
import {
  anya,
  bob,
  guest,
  publicChat,
  residentsChat,
  telegram,
  type Telegram,
} from '../testing.ts';

let tg: Telegram;

beforeEach(async () => {
  vi.useFakeTimers({ now: Date.parse('2026-12-19T15:00:00Z'), toFake: ['Date'] }); // 19:00
  tg = await telegram();
  await tg.addResident(anya);
  await tg.addResident(bob);
});

afterEach(() => {
  vi.useRealTimers();
});

const marks = () => tg.database.select().from(presence);

describe('/who', () => {
  it('names people to residents in private and in their own chat, and tells guests apart', async () => {
    await tg.database.insert(residentsChatTable).values({ onlyRow: 1, chatId: residentsChat.id });
    await tg.say(anya, '/here 22:00');
    await tg.say(guest, '/coming');
    await tg.say(bob, '/coming 20:30');
    const list = 'В ангаре:\nАня, примерно до 22:00\n\nСобираются:\nBob, к 20:30\nГость (гость)';
    expect(await tg.say(anya, '/who')).toBe(list);
    expect(await tg.say(guest, '/who', residentsChat)).toBe(list);
  });

  it('gives guests and the public chat neither names nor the time when it will be empty', async () => {
    await tg.say(anya, '/here 21:45');
    for (const answer of [
      await tg.say(guest, '/who'),
      await tg.say(guest, '/who', publicChat),
      await tg.say(anya, '/who', publicChat),
    ]) {
      expect(answer).toMatch(/^Сейчас в ангаре кто-то есть, но для гостей не открыто\./);
      expect(answer).not.toMatch(/Аня|21:45/);
    }
  });
});

describe('checking in', () => {
  it('lasts four hours unless told otherwise, then leaves no trace', async () => {
    expect(await tg.say(anya, '/here')).toContain('до 23:00');
    vi.setSystemTime(Date.parse('2026-12-19T18:59:00Z'));
    expect(await tg.say(anya, '/who')).toContain('Аня');
    vi.setSystemTime(Date.parse('2026-12-19T19:00:00Z'));
    expect(await tg.say(anya, '/who')).toBe('Никто не отметился.');
    expect(await marks()).toEqual([]);
  });

  it('expects a late person for one more hour', async () => {
    await tg.say(bob, '/coming 20:00');
    vi.setSystemTime(Date.parse('2026-12-19T16:59:00Z'));
    expect(await tg.say(bob, '/who')).toContain('Bob');
    vi.setSystemTime(Date.parse('2026-12-19T17:00:00Z'));
    expect(await tg.say(bob, '/who')).toBe('Никто не отметился.');
  });

  it('keeps "today" until five in the morning', async () => {
    await tg.say(guest, '/coming');
    vi.setSystemTime(Date.parse('2026-12-20T00:59:00Z'));
    expect(await marks()).toHaveLength(1);
    expect(await tg.say(anya, '/who')).toContain('Гость');
    vi.setSystemTime(Date.parse('2026-12-20T01:00:00Z'));
    expect(await tg.say(anya, '/who')).toBe('Никто не отметился.');
  });

  it('says so when a plan takes back that somebody is in', async () => {
    await tg.say(anya, '/here на 2 часа');
    expect(await tg.say(anya, '/coming через 3 часа')).toMatch(/Отметка, что вы в ангаре, снята/);
    expect(await tg.say(anya, '/coming через 4 часа')).not.toMatch(/снята/);
  });

  it("does not put a plan for another day on today's board", async () => {
    expect(await tg.say(guest, '/coming завтра к 8')).toMatch(/только сегодняшний день/);
    expect(await tg.say(guest, '/who')).not.toMatch(/собираются/);
  });

  it.each(['/here вечером', '/here 18:00', '/coming 25:00'])(
    'explains itself instead of guessing after %s',
    async (text) => {
      expect(await tg.say(anya, text)).toMatch(/^Вот так: /);
      expect(await marks()).toEqual([]);
    },
  );

  it.each(['/here', '/open', '/close'])('is refused to guests: %s', async (text) => {
    await tg.say(anya, '/open');
    expect(await tg.say(guest, text)).toMatch(/^Это для резидентов/);
    expect(await marks()).toHaveLength(1);
    expect(await tg.say(guest, '/who')).toMatch(/Открыто для гостей/);
  });

  it('tells a guest that a plan is not an arrangement, unless guests are welcome now', async () => {
    expect(await tg.say(guest, '/coming 20:00')).toContain('не договорённость');
    expect(await tg.say(guest, '/coming')).toContain('не договорённость');
    expect(await tg.say(bob, '/coming')).not.toContain('не договорённость');
    await tg.say(anya, '/open');
    expect(await tg.say(guest, '/coming')).toContain('Сейчас открыто');
  });
});

describe('buttons in private', () => {
  it('check in, let guests in, shut the door and leave, in the same message', async () => {
    await tg.say(anya, '/who');
    await tg.press(anya, 'Открыть для гостей');
    expect(tg.last(anya)?.text).toBe(
      'Открыто для гостей с 19:00 (Аня).\n\nВ ангаре:\nАня, примерно до 23:00',
    );
    await tg.press(anya, 'Закрыть для гостей');
    expect(tg.last(anya)?.text).toBe('В ангаре:\nАня, примерно до 23:00');
    await tg.press(anya, 'Снять отметку');
    expect(tg.last(anya)?.text).toBe('Никто не отметился.');
    expect(tg.messages).toHaveLength(1);
  });

  it('do not shorten a longer stay, lose the hour or move a person out of the hangar', async () => {
    await tg.say(bob, '/coming 21:30');
    await tg.say(bob, '/who');
    await tg.press(bob, 'Зайду сегодня');
    expect(await tg.say(bob, '/who')).toContain('Bob, к 21:30');
    await tg.say(anya, '/here 2:00');
    await tg.say(anya, '/who');
    await tg.press(anya, 'Я в ангаре');
    expect((await tg.press(anya, 'Зайду сегодня')).text).toContain('и так отмечены');
    expect(await tg.say(anya, '/who')).toContain('Аня, примерно до 02:00');
  });

  it('give guests only what is theirs', async () => {
    await tg.say(guest, '/who');
    expect(
      tg
        .last(guest)
        ?.keyboard?.inline_keyboard.flat()
        .map(({ text }) => text),
    ).toEqual(['Зайду сегодня', 'Снять отметку', 'Сообщить, когда откроют']);
    const answer = await tg.press(guest, 'Зайду сегодня');
    expect(answer).toMatchObject({ show_alert: true });
    expect(tg.last(guest)?.text).toContain('Сегодня собираются прийти: 1');
  });
});

describe('the sticker at the door', () => {
  it('checks a resident in and only answers a guest', async () => {
    await tg.say(guest, '/start here');
    expect(await marks()).toEqual([]);
    expect(tg.last(guest)?.text).toMatch(/^Сейчас в ангаре никто не отметился/);
    await tg.say(anya, '/start here');
    expect(tg.last(anya)?.text).toBe('В ангаре:\nАня, примерно до 23:00');
  });
});

describe('other names for the commands', () => {
  it('answers to the names people know from other bots', async () => {
    expect(await tg.say(anya, '/in 22:00')).toContain('до 22:00');
    expect(await tg.say(bob, '/going 20:30')).toContain('к 20:30');
    expect(await tg.say(anya, '/out')).toBe('Записано: вас нет в ангаре, и вы не собираетесь.');
  });
});

describe('fixing a plan', () => {
  it('says how to fix it', async () => {
    expect(await tg.say(anya, '/coming к 8 паять')).toMatch(/Не так\? Напишите \/coming ещё раз/);
  });

  it('follows an edited message as if it were said again', async () => {
    await tg.say(anya, '/coming к 8 паять');
    expect(await tg.edit(anya, '/coming к 9 паять')).toMatch(/^Записано: вы будете к 21:00\./);
    expect(await marks()).toMatchObject([{ id: anya.id, note: 'паять' }]);
    expect(await marks()).toHaveLength(1);
  });

  it('leaves alone an edited message that is not a plan', async () => {
    await tg.say(anya, '/coming к 8');
    const before = tg.messages.length;
    await tg.edit(anya, 'просто текст');
    await tg.edit(anya, '/coming@SomeOtherBot к 9');
    expect(tg.messages).toHaveLength(before);
  });
});

describe('leaving', () => {
  const at = (time: string) => vi.setSystemTime(Date.parse(`2026-12-19T${time}:00+04:00`));
  const questions = () =>
    tg.messages.filter(
      ({ chatId, text }) => chatId === anya.id && text.startsWith('Вы ещё в ангаре'),
    );

  it('asks once, shortly before the mark ends', async () => {
    await tg.say(anya, '/here 21:00');
    at('20:40');
    await tg.everyMinute();
    expect(questions()).toHaveLength(0);
    at('20:46');
    await tg.everyMinute();
    await tg.everyMinute();
    expect(questions()).toEqual([
      expect.objectContaining({ text: 'Вы ещё в ангаре? Отметка кончится в 21:00.' }),
    ]);
  });

  it('stays two more hours, and asks again before those end', async () => {
    await tg.say(anya, '/here 21:00');
    at('20:50');
    await tg.everyMinute();
    await tg.press(anya, 'Ещё 2 часа');
    expect(await marks()).toMatchObject([{ until: Date.parse('2026-12-19T23:00:00+04:00') }]);
    at('22:50');
    await tg.everyMinute();
    expect(tg.last(anya)?.text).toBe('Вы ещё в ангаре? Отметка кончится в 23:00.');
  });

  it('checks out from the question', async () => {
    await tg.say(anya, '/here 21:00');
    at('20:50');
    await tg.everyMinute();
    await tg.press(anya, 'Снять отметку');
    expect(await marks()).toEqual([]);
  });

  it('checks out from the sticker inside the door', async () => {
    await tg.say(anya, '/here');
    expect(await tg.say(anya, '/start bye')).toBe(
      'Записано: вас нет в ангаре, и вы не собираетесь.',
    );
    expect(await marks()).toEqual([]);
  });
});
