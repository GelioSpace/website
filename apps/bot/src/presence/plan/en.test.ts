import { describe, expect, it } from 'vitest';

import { formatTime } from '../time.ts';
import { readPlan, tooFar } from './read.ts';

// 14:00 in Yerevan
const now = Date.parse('2026-12-19T10:00:00Z');

function read(text: string) {
  const plan = readPlan(text, now);
  if (plan === tooFar) return 'too far';
  return [plan.arrivesAt === undefined ? undefined : formatTime(plan.arrivesAt), plan.note];
}

describe('English', () => {
  it.each([
    ['by 9pm', ['21:00', undefined]],
    ['at 8 p.m. to solder', ['20:00', 'to solder']],
    ['around 7, maybe', ['19:00', 'maybe']],
    ['after eight', ['20:00', undefined]],
    ['tonight at 9', ['21:00', undefined]],
    ['9pm', ['21:00', undefined]],
    ['ETA 20:39', ['20:39', undefined]],
    ['in 10 min', ['14:10', undefined]],
    ['ETA ~20min', ['14:20', undefined]],
    ['in an hour', ['15:00', undefined]],
    ['in half an hour, printing', ['14:30', 'printing']],
    ['in 2 hours', ['16:00', undefined]],
    ['at noon', 'too far'],
    ['for 2 hours', [undefined, 'for 2 hours']],
  ])('%s', (text, expected) => {
    expect(read(text)).toEqual(expected);
  });
});
