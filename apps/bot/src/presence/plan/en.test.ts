import { describe, expect, it } from 'vitest';

import { formatTime } from '../time.ts';
import { notToday, readPlan, tooFar } from './read.ts';

// 14:00 in Yerevan
const now = Date.parse('2026-12-19T10:00:00Z');

function read(text: string) {
  const plan = readPlan(text, now);
  if (plan === tooFar) return 'too far';
  if (plan === notToday) return 'not today';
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
    ['half past seven', ['19:30', undefined]],
    ['at a quarter to eight', ['19:45', undefined]],
    ['quarter past 8, soldering', ['20:15', 'soldering']],
    ['at twenty past eight', ['20:20', undefined]],
    ['ten minutes to nine', ['20:50', undefined]],
    ['around 7ish', ['19:00', undefined]],
    ['between 4 and 5', ['16:00', undefined]],
    ['in two hours', ['16:00', undefined]],
    ['in a couple of hours', ['16:00', undefined]],
    ['in twenty-five minutes', ['14:25', undefined]],
    ['in 1h30m', ['15:30', undefined]],
    ['in two and a half hours', ['16:30', undefined]],
    ['tomorrow at 8', 'not today'],
    ['on Monday', 'not today'],
    ['today at 8', ['20:00', undefined]],
    ['bring two half-finished boards', [undefined, 'bring two half-finished boards']],
    ['at noon', 'too far'],
    ['for 2 hours', [undefined, 'for 2 hours']],
  ])('%s', (text, expected) => {
    expect(read(text)).toEqual(expected);
  });
});
