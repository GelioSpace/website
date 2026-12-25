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

describe('Armenian', () => {
  it.each([
    ['ժամը 8-ին', ['20:00', undefined]],
    ['8-ին կգամ', ['20:00', 'կգամ']],
    ['20:30-ին', ['20:30', undefined]],
    ['8-ից հետո', ['20:00', undefined]],
    ['7-ի կողմերը, զոդել', ['19:00', 'զոդել']],
    ['երեկոյան 8-ին', ['20:00', undefined]],
    ['ժամը յոթին', ['19:00', undefined]],
    ['10 րոպեից', ['14:10', undefined]],
    ['20 րոպե հետո', ['14:20', undefined]],
    ['կես ժամից', ['14:30', undefined]],
    ['մի ժամից կգամ', ['15:00', 'կգամ']],
    ['2 ժամից', ['16:00', undefined]],
    ['ութն անց կես', ['20:30', undefined]],
    ['ժամը յոթն անց կեսին', ['19:30', undefined]],
    ['ութն անց տասը', ['20:10', undefined]],
    ['ութին տասնհինգ պակաս', ['19:45', undefined]],
    ['երկու ժամից', ['16:00', undefined]],
    ['քսան րոպեից', ['14:20', undefined]],
    ['այսօր 8-ին', ['20:00', undefined]],
    ['վաղը 8-ին', 'not today'],
    ['կիրակի օրը', 'not today'],
  ])('%s', (text, expected) => {
    expect(read(text)).toEqual(expected);
  });
});
