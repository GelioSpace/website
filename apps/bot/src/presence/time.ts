import { timeZone } from '@geliospace/space';

const minute = 60_000;
const day = 24 * 60;

/** Further ahead than this, a time is more likely one that has just passed. */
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

/** The next moment when clocks in Yerevan show the given time, if it is near enough. */
export function nextTime(text: string, now: number): number | undefined {
  const wanted = minutesOfDay(text);
  const current = minutesOfDay(formatTime(now));
  if (wanted === undefined || current === undefined) return undefined;
  // Armenia does not change its clocks, so every day has 24 hours.
  const ahead = (wanted - current + day) % day;
  if (ahead === 0 || ahead > furthestHours * 60) return undefined;
  return now - (now % minute) + ahead * minute;
}

/** "Today" lasts until five in the morning: people here stay up late. */
export function endOfToday(now: number): number {
  const current = minutesOfDay(formatTime(now));
  if (current === undefined) throw new Error('The clock shows no time');
  const ahead = (5 * 60 - current + day) % day;
  return now - (now % minute) + (ahead === 0 ? day : ahead) * minute;
}

function minutesOfDay(text: string): number | undefined {
  const match = /^([01]?\d|2[0-3])[:.]([0-5]\d)$/.exec(text.trim());
  return match === null ? undefined : Number(match[1]) * 60 + Number(match[2]);
}
