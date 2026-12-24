import { beforeEach, describe, expect, it } from 'vitest';

import {
  anya,
  boss,
  guest,
  publicChat,
  residentsChat,
  telegram,
  type Telegram,
} from './testing.ts';

let tg: Telegram;

beforeEach(async () => {
  tg = await telegram();
});

describe('bot', () => {
  it.each([
    ['en', 'On Sundays, 15:00 to 22:00, somebody is usually in'],
    ['ru', 'По воскресеньям с 15:00 до 22:00 обычно кто-то есть'],
    ['hy', 'Կիրակի օրերին՝ 15:00–22:00, սովորաբար մարդ լինում է'],
    ['de', 'On Sundays, 15:00 to 22:00, somebody is usually in'],
  ])('answers /when in the language of the sender (%s)', async (language, text) => {
    expect(await tg.say({ ...guest, language_code: language }, '/when')).toContain(text);
  });

  it('answers /where with a pin and directions', async () => {
    await tg.say(guest, '/where');
    expect(tg.calls.map((call) => call.method)).toEqual(['sendLocation', 'sendMessage']);
    expect(tg.calls[0]?.payload).toMatchObject({ latitude: 40.145953, longitude: 44.479086 });
  });

  it('greets people who join, in the language of the first one', async () => {
    await tg.service(anya, publicChat, {
      new_chat_members: [anya, { id: 9, is_bot: false, first_name: 'Bob', language_code: 'en' }],
    });
    expect(tg.messages).toHaveLength(1);
    expect(tg.last(publicChat)?.text).toMatch(/^Аня, Bob, привет![^]*#me[^]*15:00/);
  });

  it('does not greet residents in their own chat', async () => {
    await tg.say(boss, '/link', residentsChat);
    const before = tg.messages.length;
    await tg.service(anya, residentsChat, { new_chat_members: [anya] });
    expect(tg.messages).toHaveLength(before);
  });

  it('does not greet bots', async () => {
    const robot = { id: 10, is_bot: true, first_name: 'Robot' };
    await tg.service(robot, publicChat, { new_chat_members: [robot] });
    expect(tg.messages).toEqual([]);
  });

  it('tells each role only about its own commands', async () => {
    await tg.addResident(anya);
    for (const [person, resident, superadmin] of [
      [guest, false, false],
      [anya, true, false],
      [boss, true, true],
    ] as const) {
      const help = (await tg.say(person, '/help')) ?? '';
      expect([help.includes('/here 22:00'), help.includes('/residents')]).toEqual([
        resident,
        superadmin,
      ]);
    }
    await tg.say(boss, '/start', publicChat);
    expect(tg.last(publicChat)?.text).not.toContain('/residents');
  });

  it('starts with one message: who is there, how to say you are coming, and the buttons', async () => {
    await tg.addResident(anya);
    for (const [person, button] of [
      [guest, 'Зайду сегодня'],
      [anya, 'Я в ангаре'],
    ] as const) {
      const before = tg.messages.length;
      const text = await tg.say(person, '/start');
      expect(tg.messages.length - before).toBe(1);
      expect(text).toMatch(
        /^Это бот Гелиоспейса\.\n\n(Сейчас в ангаре никто|Никто) не отметился[^]*\/coming к 19 паять[^]*\/help/,
      );
      const buttons = tg.last(person)?.keyboard?.inline_keyboard.flat() ?? [];
      expect(buttons.map(({ text: label }) => label)).toContain(button);
    }
  });

  it.each(['привет', '/hello'])('answers "%s" in private with the buttons', async (text) => {
    expect(await tg.say(guest, text)).toMatch(/^Я понимаю кнопки и команды[^]*\/help/);
    expect(
      tg
        .last(guest)
        ?.keyboard?.inline_keyboard.flat()
        .map((button) => button.text),
    ).toContain('Зайду сегодня');
  });

  it('keeps quiet about other talk in a group', async () => {
    await tg.say(guest, 'привет', publicChat);
    await tg.say(guest, '/hello', publicChat);
    expect(tg.messages).toEqual([]);
  });
});
