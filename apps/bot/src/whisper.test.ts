import { beforeEach, describe, expect, it } from 'vitest';

import { publishProfile } from './commands.ts';
import { anya, boss, guest, publicChat, telegram, type Telegram } from './testing.ts';

let tg: Telegram;
const tourist = { ...guest, id: 70, language_code: 'en' };

beforeEach(async () => {
  tg = await telegram();
  await tg.addResident(anya);
});

describe('a command only its sender sees', () => {
  it.each(['/who', '/when', '/where', '/help'])('%s is answered to them alone', async (command) => {
    await tg.whisper(guest, command, publicChat);
    const sent = tg.calls.filter(({ method }) => method.startsWith('send'));
    expect(sent).toHaveLength(command === '/where' ? 2 : 1);
    for (const { payload } of sent) {
      expect(payload['ephemeral_message_parameters']).toEqual({ receiver_user_id: guest.id });
      expect(payload['reply_parameters']).toHaveProperty('ephemeral_message_id');
    }
  });

  it('is answered in their language whatever the chat speaks', async () => {
    await tg.say(boss, '/language', publicChat);
    await tg.press(boss, 'Русский', publicChat);
    expect(await tg.whisper(tourist, '/when', publicChat)).toMatch(/Sunday/);
    expect(await tg.whisper(tourist, '/who', publicChat)).toMatch(/hangar/);
    expect(await tg.say(tourist, '/when', publicChat)).toMatch(/воскресеньям/);
  });

  it('names people to a resident, not to a guest', async () => {
    await tg.say(anya, '/here');
    expect(await tg.whisper(anya, '/who', publicChat)).toContain('Аня');
    expect(await tg.whisper(guest, '/who', publicChat)).not.toContain('Аня');
    expect(await tg.say(anya, '/who', publicChat)).not.toContain('Аня');
  });

  it('comes with buttons that update the same message', async () => {
    const before = await tg.whisper(guest, '/who', publicChat);
    const answer = tg.last(publicChat);
    await tg.press(guest, 'Зайду сегодня', publicChat);
    expect(tg.last(publicChat)).toBe(answer);
    expect(answer?.text).not.toBe(before);
  });
});

it('hides questions in groups and leaves plans public', async () => {
  await publishProfile(tg.api);
  const menus = tg.calls.filter(({ payload }) => {
    const scope = payload['scope'];
    return JSON.stringify(scope) === '{"type":"all_group_chats"}';
  });
  expect(menus).toHaveLength(3);
  expect(menus[0]?.payload['commands']).toEqual(
    expect.arrayContaining([
      expect.objectContaining({ command: 'who', is_ephemeral: true }),
      expect.objectContaining({ command: 'coming', is_ephemeral: false }),
    ]),
  );
});
