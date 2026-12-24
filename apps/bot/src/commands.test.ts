import { beforeEach, describe, expect, it } from 'vitest';
import { z } from 'zod';

import { publishMenu, publishProfile } from './commands.ts';
import { anya, boss, guest, publicChat, telegram, type Telegram } from './testing.ts';

let tg: Telegram;

beforeEach(async () => {
  tg = await telegram();
});

const menuOf = (userId: number) => tg.menusOf(userId);

describe('the profile', () => {
  it('describes the bot and lists the common commands in every language', async () => {
    await publishProfile(tg.api);
    const short = tg.calls.filter(({ method }) => method === 'setMyShortDescription');
    expect(short.map(({ payload }) => payload['language_code'] ?? 'default')).toEqual([
      'default',
      'ru',
      'hy',
    ]);
    expect(short[1]?.payload['short_description']).toMatch(/Гелиоспейса/);
    const menu = tg.calls.find(({ method }) => method === 'setMyCommands');
    const commands = z.array(z.object({ command: z.string() })).parse(menu?.payload['commands']);
    expect(commands.map(({ command }) => command)).toContain('help');
  });
});

describe('the menu of one person', () => {
  it('gives a resident their commands when they open the bot', async () => {
    await tg.addResident(anya);
    await tg.say(anya, '/start');
    const ru = menuOf(anya.id).find(({ language }) => language === 'ru');
    expect(ru?.commands).toEqual(expect.arrayContaining(['here', 'open', 'close', 'help']));
    expect(ru?.commands).not.toContain('residents');
  });

  it('gives a superadmin the list of residents too', async () => {
    await tg.say(boss, '/help');
    expect(menuOf(boss.id)[0]?.commands).toContain('residents');
  });

  it('leaves a guest the common menu', async () => {
    await tg.say(guest, '/start');
    expect(menuOf(guest.id).map(({ commands }) => commands)).toEqual([null, null, null]);
  });

  it('is not touched from a group', async () => {
    await tg.addResident(anya);
    await tg.say(anya, '/start', publicChat);
    expect(menuOf(anya.id)).toEqual([]);
  });

  it('waits for someone who has never opened the bot', async () => {
    tg.strangers.add(anya.id);
    expect(await publishMenu(tg.api, anya.id, 'resident')).toBe(false);
  });

  it('is set for everyone on the list when the bot starts', async () => {
    await tg.addResident(anya);
    await tg.publishMenus();
    expect(menuOf(anya.id)[0]?.commands).toContain('here');
    expect(menuOf(boss.id)[0]?.commands).toContain('residents');
  });
});
