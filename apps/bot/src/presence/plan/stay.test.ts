import { describe, expect, it } from 'vitest';

import { formatTime } from '../time.ts';
import { readStay } from './stay.ts';

// 14:00 in Yerevan
const now = Date.parse('2026-12-19T10:00:00Z');

function read(text: string, at = now) {
  const until = readStay(text, at);
  return until === undefined ? undefined : formatTime(until);
}

describe('how long somebody stays', () => {
  it.each([
    ['22:00', '22:00'],
    ['22', '22:00'],
    ['до 22', '22:00'],
    ['до 10 вечера', '22:00'],
    ['до десяти', '22:00'],
    ['до полвосьмого', '19:30'],
    ['до 22, паяю', '22:00'],
    ['на 2 часа', '16:00'],
    ['ещё на час', '15:00'],
    ['на пару часов', '16:00'],
    ['на полчасика', '14:30'],
    ['2 часа', '16:00'],
    ['полтора часа', '15:30'],
    ['until 10pm', '22:00'],
    ['till half past nine', '21:30'],
    ['for 2h', '16:00'],
    ['for 7h', '21:00'],
    ['for 1h 10m', '15:10'],
    ['for an hour', '15:00'],
    ['2h', '16:00'],
    ['մինչև 22-ը', '22:00'],
    ['մինչև ժամը 10-ը', '22:00'],
    ['2 ժամով', '16:00'],
    ['երկու ժամով', '16:00'],
  ])('%s', (text, expected) => {
    expect(read(text)).toBe(expected);
  });

  it.each(['вечером', 'в новом спейсе', 'до завтра', 'на 30 часов', '13:00', '../../dev/tty0'])(
    'does not guess what "%s" means',
    (text) => {
      expect(read(text)).toBeUndefined();
    },
  );

  it('may last until the morning', () => {
    const evening = Date.parse('2026-12-19T18:00:00Z'); // 22:00
    expect(read('до 8 утра', evening)).toBe('08:00');
    expect(read('9:30', evening)).toBe('09:30');
    expect(read('for 7h', evening)).toBe('05:00');
  });
});
