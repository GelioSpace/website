import { describe, expect, it } from 'vitest';

import { formatTime, nextTime } from './time.ts';

// 22:30:40 in Yerevan, which is four hours ahead of UTC.
const now = Date.parse('2026-12-19T18:30:40Z');

describe('nextTime', () => {
  it.each([
    ['23:15', '2026-12-19T19:15:00Z'],
    ['1:00', '2026-12-19T21:00:00Z'],
    ['01.00', '2026-12-19T21:00:00Z'],
    ['16:30', '2026-12-20T12:30:00Z'],
  ])('finds the next %s', (text, expected) => {
    expect(nextTime(text, now)).toBe(Date.parse(expected));
  });

  it.each(['22:30', '22:00', '16:31', '24:00', '7', '19:60', 'soon', ''])(
    'does not guess what %j means',
    (text) => {
      expect(nextTime(text, now)).toBeUndefined();
    },
  );
});

it('shows the time in Yerevan', () => {
  expect(formatTime(Date.parse('2026-12-19T20:05:00Z'))).toBe('00:05');
});
