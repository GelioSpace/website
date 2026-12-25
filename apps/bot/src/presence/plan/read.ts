import { longestNote } from '@geliospace/miniapp/contract';

import { latestArrival, nextTime } from '../time.ts';
import { english } from './en.ts';
import { DayReader } from './day.ts';
import { armenian } from './hy.ts';
import { russian } from './ru.ts';
import { applyRules, type Rule } from './spoken.ts';
import type { Words } from './words.ts';

const minute = 60_000;

/** What a person wrote after /coming: when, roughly, and what for. Either may be missing. */
export interface Plan {
  arrivesAt: number | undefined;
  note: string | undefined;
}

/** A clock time that is too far ahead: it has most likely just passed. */
export const tooFar = Symbol('too far');
/** Some other day. The board is only about today. */
export const notToday = Symbol('not today');

/**
 * All languages at once: Telegram's language is the one the menus are in, not the one a person
 * types. Somebody with English menus still writes "к 8" in a Russian chat.
 */
export const languages: readonly Words[] = [russian, english, armenian];

const raw = String.raw;
const words = (pick: (language: Words) => readonly string[] | undefined) =>
  languages.flatMap((language) => pick(language) ?? []);
const record = (pick: (language: Words) => Readonly<Record<string, number>> | undefined) =>
  Object.fromEntries(languages.flatMap((language) => Object.entries(pick(language) ?? {})));
// Longer first, so "часам" is not read as "час".
const any = (sources: readonly string[]) =>
  [...sources].sort((left, right) => right.length - left.length).join('|');

const spelledHours = record((language) => language.spelledHours);
const durations = record((language) => language.durations);
const durationsAlone = record((language) => language.durationsAlone);
const minuteUnits = words((language) => [
  ...language.minuteUnits,
  ...(language.minuteUnitsAlone ?? []),
]);
const parts = {
  morning: words((language) => language.morning),
  afternoon: words((language) => language.afternoon),
  night: words((language) => language.night),
};

// "проводов 5" does not end in "в 5", nor does "jam" in "am".
const start = raw`(?<![\p{L}\d])`;
// A number is a time only where it ends: "в 3д" is a printer, not three o'clock.
const end = raw`(?=$|[\s,;:!?()~…–—-]|\.(?!\d))`;
const before = any(words((language) => language.before));
const or = any(words((language) => language.or));
const lead = any(words((language) => language.durationBefore));
const allParts = any([...parts.morning, ...parts.afternoon, ...parts.night]);
const partBefore = raw`(?:(?<partBefore>${allParts})\s+)?`;
// "9pm" has no space, so a part of the day also ends a number.
const endOrPart = raw`(?:${end}|(?=${allParts}))`;
const partAfter = raw`(?:\s*(?<partAfter>${allParts})${end})?`;
const hourAfter = raw`(?:\s*(?:${any(words((language) => language.hourAfter))})${end})?`;
const endings = raw`(?:\s*(?:${any(words((language) => language.hourEndings))})${end})`;
// "19:30-20:00", "к 7 или 8": the end of a range says nothing more about the start.
const rangeEnd = raw`(?:\s*(?:[-–—~]|${or})\s*\d{1,2}(?:[:.][0-5]\d)?${end})?`;
const number = raw`(?<hour>\d{1,2})(?:[:.](?<minutes>[0-5]\d))?`;
const clock = raw`(?:${number}|(?<spelled>${any(Object.keys(spelledHours))}))`;
const otherwise = raw`(?:\s*(?:[-–]|${or})\s*[\p{L}\d]+)?`;

const duration = raw`(?<duration>${any(Object.keys(durations))})${end}`;
const allUnits = any([
  ...words((language) => language.minuteUnits),
  ...words((language) => language.hourUnits),
]);
const countUnit = raw`(?<count>\d+(?:[.,]\d+)?)(?:\s*[-–]\s*\d+(?:[.,]\d+)?)?\s*(?<unit>${allUnits})${end}`;
// "через минут 20", "минут через 30": Russian puts the unit first when it is unsure.
const unitFirst = any(words((language) => language.minuteUnits).filter((unit) => unit.length > 1));
const countAfter = raw`(?<unitFirst>${unitFirst})\s+(?:(?:${lead})\s+)?(?<countAfter>\d+)${end}`;
const alone = raw`(?:(?<count>\d+)\s*(?<unit>${any([...words((language) => language.minuteUnitsAlone), ...words((language) => language.hourUnitsAlone)])})|(?<durationAlone>${any(Object.keys(durationsAlone))}))${end}`;

/** "19-30", "к 1930" and, when there is nothing else, "19 30" and "1930". A range does not end past 23. */
const written: readonly Rule[] = [
  {
    pattern: new RegExp(
      raw`(?<=^\s*|(?<![\p{L}\d])(?:${before})\s+)(?<hour>[01]?\d|2[0-3])-(?<minutes>[3-5]\d)(?!\d|\s*(?:${allUnits})${end})`,
      'giu',
    ),
    digits: toClock,
  },
  {
    pattern: new RegExp(
      raw`(?<=^\s*(?:(?:${before})\s+)?)(?<hour>[01]?\d|2[0-3])\s(?<minutes>[0-5]\d)(?=\s*$)`,
      'giu',
    ),
    digits: toClock,
  },
  {
    pattern: new RegExp(
      raw`(?:(?<=^\s*)(?=\d{4}\s*$)|(?<=(?<![\p{L}\d])(?:${before})\s*~?\s*))(?<hour>[01]\d|2[0-3])(?<minutes>[0-5]\d)(?:-\d{4})?(?!\d|\s*г)`,
      'giu',
    ),
    digits: toClock,
  },
];
const spoken = [...languages.flatMap((language) => language.spoken), ...written];
const days = new DayReader(languages);

function toClock({ hour, minutes }: Readonly<Record<string, string | undefined>>) {
  return `${hour ?? ''}:${minutes ?? ''}`;
}

/** The ways people name a time. Earlier patterns win: "ETA 5 min" is a duration, not five o'clock. */
const patterns: readonly RegExp[] = [
  // через час, in 10 min, ETA ~20min. "на 2 часа" is how long, not when: it needs its "через".
  raw`${start}(?:${lead})\s*~?\s*(?:${duration}|${countUnit}|${countAfter})${otherwise}`,
  raw`${start}${countAfter}${otherwise}`,
  // 10 րոպեից, կես ժամից
  raw`(?:^|\s)${alone}${otherwise}`,
  // 19:00, к ~16:10, ժամը 20:30-ին, 8:30pm
  raw`${start}${partBefore}(?:(?:${before})\s*)?~?\s*(?<hour>\d{1,2})[:.](?<minutes>[0-5]\d)${endOrPart}${endings}?${rangeEnd}${partAfter}`,
  // к 21, после 8-9, часам к 7, в 8 вечера, by 9pm, к семи
  raw`${start}${partBefore}(?:${before})\s*~?\s*${clock}${endOrPart}${hourAfter}${endings}?${rangeEnd}${partAfter}`,
  // 8-ին, 20-ից հետո, երեկոյան 7-ի կողմերը
  raw`${start}${partBefore}${number}${endings}${rangeEnd}`,
  // 20-21, 9pm, 9 вечера: a bare number still needs something that marks it as a time
  raw`${start}${partBefore}${number}\s*(?:[-–]\s*\d{1,2}${end}${hourAfter}${partAfter}|(?<partAfter>${allParts})${end})`,
  // the whole text is an hour: "/coming 8"
  raw`^\s*~?\s*${partBefore}${number}${hourAfter}${partAfter}\s*$`,
].map((source) => new RegExp(source, 'iu'));

/**
 * Reads "к 21", "после 8-9", "через час", "19:00, паять", "by 9pm", "8-ին". An hour up to 12
 * without "утра" or "вечера" is taken as the nearer of its two times ahead: "к 8" said at two in
 * the afternoon means eight in the evening. Whatever is not the time is the note.
 */
export function readPlan(
  said: string,
  now: number,
  latest = latestArrival(now),
): Plan | typeof tooFar | typeof notToday {
  const text = applyRules(spoken, days.withoutToday(said));
  if (days.isAnother(text, '', now)) return notToday;
  for (const pattern of patterns) {
    const match = pattern.exec(text);
    if (match?.groups === undefined) continue;
    const arrivesAt = timeOf(match.groups, now, latest);
    if (arrivesAt === undefined) continue;
    const head = text.slice(0, match.index);
    const tail = text.slice(match.index + match[0].length);
    if (days.isAnother(head, tail, now)) return notToday;
    if (arrivesAt === tooFar) return tooFar;
    return { arrivesAt, note: noteOf(`${head} ${tail}`) };
  }
  return { arrivesAt: undefined, note: noteOf(text) };
}

interface Groups {
  hour?: string | undefined;
  minutes?: string | undefined;
  spelled?: string | undefined;
  partBefore?: string | undefined;
  partAfter?: string | undefined;
  duration?: string | undefined;
  durationAlone?: string | undefined;
  count?: string | undefined;
  countAfter?: string | undefined;
  unit?: string | undefined;
  unitFirst?: string | undefined;
}

function timeOf(groups: Groups, now: number, latest: number): number | typeof tooFar | undefined {
  const ahead = minutesAhead(groups);
  if (ahead !== undefined) {
    if (ahead <= 0) return undefined;
    const time = roundUp(now + ahead * minute);
    return time > latest ? tooFar : time;
  }
  const { hour, minutes, spelled } = groups;
  const value = spelled === undefined ? Number(hour) : lookUp(spelledHours, spelled);
  if (value === undefined || Number.isNaN(value) || value > 23) return undefined;
  const candidates = hoursFor(value, groups.partBefore ?? groups.partAfter);
  const times = candidates
    .map((candidate) => nextTime(`${candidate}:${minutes ?? '00'}`, now, latest))
    .filter((time) => time !== undefined);
  if (times.length === 0) return candidates.length > 0 ? tooFar : undefined;
  return Math.min(...times);
}

function minutesAhead(groups: Groups): number | undefined {
  const named = groups.duration ?? groups.durationAlone;
  if (named !== undefined) return lookUp({ ...durations, ...durationsAlone }, named);
  const count = groups.count ?? groups.countAfter;
  const unit = groups.unit ?? groups.unitFirst;
  if (count === undefined || unit === undefined) return undefined;
  const amount = Number(count.replace(',', '.'));
  return isOne(minuteUnits, unit) ? amount : amount * 60;
}

function hoursFor(hour: number, part: string | undefined): number[] {
  if (part !== undefined && isOne(parts.morning, part)) return hour <= 12 ? [hour % 12] : [];
  if (part !== undefined && isOne(parts.afternoon, part))
    return hour <= 12 ? [(hour % 12) + 12] : [hour];
  if (part !== undefined && isOne(parts.night, part))
    return hour <= 5 || hour === 12 ? [hour % 12] : [];
  if (hour === 0 || hour > 12) return [hour];
  return hour === 12 ? [12] : [hour, hour + 12];
}

/** The entries are regex sources, so the text is matched against each, not looked up. */
function lookUp(entries: Readonly<Record<string, number>>, text: string): number | undefined {
  const found = Object.entries(entries).find(([source]) => isOne([source], text));
  return found?.[1];
}

function isOne(sources: readonly string[], text: string): boolean {
  return new RegExp(raw`^(?:${any(sources)})$`, 'iu').test(text.trim());
}

/** "Через 10 минут" said at 19:03 is 19:15 on the board, not 19:13. */
function roundUp(time: number): number {
  const step = 5 * minute;
  return Math.ceil(time / step) * step;
}

/** What for, tidied up and short enough for the board. Nothing if there is not one letter in it. */
export function noteOf(text: string): string | undefined {
  const note = text
    .replace(/\s+/gu, ' ')
    .replace(/ ([,.;:!?)])/gu, '$1')
    .replace(/[,;:]+\./gu, '.')
    .replace(/^[\s,.;:!?~–—-]+|[\s,;:~–—-]+$/gu, '')
    .trim();
  if (!/\p{L}/u.test(note)) return undefined;
  return note.length > longestNote ? `${note.slice(0, longestNote - 1).trimEnd()}…` : note;
}
