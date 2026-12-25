import { beforeEach, describe, expect, it } from 'vitest';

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
const tourist = { ...guest, id: 70, language_code: 'en' };

beforeEach(async () => {
  tg = await telegram();
  await tg.addResident(anya);
});

const labels = () =>
  tg
    .last(publicChat)
    ?.keyboard?.inline_keyboard.flat()
    .map(({ text }) => text);

async function choose(label: string, chat = publicChat) {
  await tg.say(boss, '/language', chat);
  return tg.press(boss, label, chat);
}

describe('/language', () => {
  it('makes the bot answer everyone in one language', async () => {
    expect(await tg.say(tourist, '/when', publicChat)).toMatch(/Sunday/);
    await choose('Русский');
    expect(tg.last(publicChat)?.text).toBe('Готово: в этом чате отвечаю по-русски.');
    expect(tg.last(publicChat)?.keyboard).toBeUndefined();
    expect(await tg.say(tourist, '/when', publicChat)).toMatch(/воскресеньям/);
    expect(await tg.say(tourist, '/who', publicChat)).toMatch(/Сейчас в ангаре/);
    expect(await tg.say(tourist, '/coming', publicChat)).toMatch(/^Записано/);
  });

  it('can go back to the language of whoever writes', async () => {
    await choose('Русский');
    await choose('На языке того, кто пишет');
    expect(await tg.say(tourist, '/who', publicChat)).toMatch(/hangar/);
    expect(await tg.say(guest, '/who', publicChat)).toMatch(/Сейчас в ангаре/);
  });

  it('marks what is chosen now', async () => {
    await tg.say(boss, '/language', publicChat);
    expect(labels()).toEqual(['English', 'Русский', 'Հայերեն', '✓ На языке того, кто пишет']);
    await tg.press(boss, 'English', publicChat);
    await tg.say(boss, '/language', publicChat);
    expect(labels()).toEqual(['✓ English', 'Русский', 'Հայերեն', 'The language of whoever writes']);
  });

  it('changes neither other chats nor private ones', async () => {
    await choose('Русский');
    expect(await tg.say(tourist, '/who', residentsChat)).toMatch(/hangar/);
    expect(await tg.say(tourist, '/when')).toMatch(/Sunday/);
  });

  it('greets newcomers in the language of the chat', async () => {
    await choose('Русский');
    await tg.service(tourist, publicChat, { new_chat_members: [tourist] });
    expect(tg.last(publicChat)?.text).toMatch(/воскресеньям/);
  });

  it('turns the board over at once and keeps pop-ups personal', async () => {
    await tg.say(boss, '/board', publicChat);
    const board = tg.last(publicChat);
    expect(board?.text).toMatch(/Сейчас в ангаре/);
    await choose('English');
    expect(board?.text).toMatch(/hangar/);
    expect((await tg.press(bob, 'Coming today', publicChat, board)).text).toMatch(/^Записано/);
  });

  it('sets the command menu of the chat, again at every start, and takes it away', async () => {
    await choose('Русский');
    await tg.publishMenus();
    const set = tg.menusOf(publicChat.id);
    expect(set).toHaveLength(2);
    expect(set[1]).toMatchObject({ method: 'setMyCommands', language: 'default' });
    expect(set[1]?.commands).toContain('who');
    await choose('На языке того, кто пишет');
    expect(tg.menusOf(publicChat.id).at(-1)?.method).toBe('deleteMyCommands');
  });

  it('starts even when the bot has been removed from a chat', async () => {
    await choose('Русский');
    tg.strangers.add(publicChat.id);
    await expect(tg.publishMenus()).resolves.toBeUndefined();
  });

  it('is only for superadmins, the buttons too', async () => {
    expect(await tg.say(anya, '/language', publicChat)).toMatch(/только суперадмины/);
    await tg.say(boss, '/language', publicChat);
    expect((await tg.press(anya, 'English', publicChat)).text).toMatch(/только суперадмины/);
    expect(await tg.say(guest, '/who', publicChat)).toMatch(/Сейчас в ангаре/);
  });

  it('explains itself in private', async () => {
    expect(await tg.say(boss, '/language')).toMatch(/в чате, где хотите сменить язык/);
  });
});
