import { beforeEach, describe, expect, it } from 'vitest';

import { publishMenu, publishProfile } from './commands.ts';
import { anya, boss, guest, publicChat, telegram, type Telegram } from './testing.ts';

let tg: Telegram;

beforeEach(() => {
  tg = telegram();
});

/** What one person's menu was set to, per language: the commands, or null where it was removed. */
const menuOf = (userId: number) =>
  tg.calls
    .filter(
      ({ payload }) => (payload['scope'] as { chat_id?: number } | undefined)?.chat_id === userId,
    )
    .map(({ method, payload }) => ({
      language: payload['language_code'] ?? 'default',
      commands:
        method === 'deleteMyCommands'
          ? null
          : (payload['commands'] as { command: string }[]).map(({ command }) => command),
    }));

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
    expect(menu?.payload['commands']).toContainEqual(
      expect.objectContaining({ command: 'help' }) as unknown,
    );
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
