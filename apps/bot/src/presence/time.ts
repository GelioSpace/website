import { timeZone } from '@geliospace/space';

const minute = 60_000;
const day = 24 * 60;

/** For staying: further ahead than this, a time is more likely one that has just passed. */
export const furthestHours = 18;

const clock = new Intl.DateTimeFormat('en-GB', {
  timeZone,
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

/** 21:30, as the clock in Yerevan shows it. */
export function formatTime(time: number): string {
  return clock.format(time);
}

/** The next moment when clocks in Yerevan show the given time, unless it is later than `latest`. */
export function nextTime(
  text: string,
  now: number,
  latest = now + furthestHours * 60 * minute,
): number | undefined {
  const wanted = minutesOfDay(text);
  const current = minutesOfDay(formatTime(now));
  if (wanted === undefined || current === undefined) return undefined;
  // Armenia does not change its clocks, so every day has 24 hours.
  const ahead = (wanted - current + day) % day;
  const time = now - (now % minute) + ahead * minute;
  return ahead === 0 || time > latest ? undefined : time;
}

/** "Today" lasts until five in the morning: people here stay up late. */
export function endOfToday(now: number): number {
  const current = minutesOfDay(formatTime(now));
  if (current === undefined) throw new Error('The clock shows no time');
  const ahead = (5 * 60 - current + day) % day;
  return now - (now % minute) + (ahead === 0 ? day : ahead) * minute;
}

/**
 * How late a plan for today may be. "10:00" said in the evening is tomorrow, and the board is about
 * today. Said after midnight, a plan is for the day that has begun: "к 20" at one in the night.
 */
export function latestArrival(now: number): number {
  const current = minutesOfDay(formatTime(now));
  if (current === undefined) throw new Error('The clock shows no time');
  if (current >= 5 * 60) return endOfToday(now);
  return now - (now % minute) + (day - current) * minute;
}

function minutesOfDay(text: string): number | undefined {
  const match = /^([01]?\d|2[0-3])[:.]([0-5]\d)$/.exec(text.trim());
  return match === null ? undefined : Number(match[1]) * 60 + Number(match[2]);
}

const calendar = new Intl.DateTimeFormat('en-CA', {
  timeZone,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  weekday: 'short',
});

/** The date in Yerevan, as 2026-12-20, and whether it is a Sunday there. */
export function dayOf(now: number): { date: string; sunday: boolean } {
  const parts = Object.fromEntries(
    calendar.formatToParts(now).map(({ type, value }) => [type, value]),
  );
  const { year, month, day: dayOfMonth, weekday } = parts;
  if (
    year === undefined ||
    month === undefined ||
    dayOfMonth === undefined ||
    weekday === undefined
  ) {
    throw new Error(`The calendar gave no date: ${JSON.stringify(parts)}`);
  }
  return { date: `${year}-${month}-${dayOfMonth}`, sunday: weekday === 'Sun' };
}

/** Whether clocks in Yerevan show at least this time, as 11:00. */
export function isPast(time: string, now: number): boolean {
  const wanted = minutesOfDay(time);
  const current = minutesOfDay(formatTime(now));
  if (wanted === undefined || current === undefined) throw new Error(`Not a time: ${time}`);
  return current >= wanted;
}
