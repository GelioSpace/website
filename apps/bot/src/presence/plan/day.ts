import { timeZone } from '@geliospace/space';

import type { Words } from './words.ts';

const weekdayName = new Intl.DateTimeFormat('en-US', { timeZone, weekday: 'long' });

/**
 * Finds the day a person named. The board is only about today, so "завтра к 8" must not become eight
 * today. A day counts only at the start of the text or next to the time: "паять к субботе" and
 * "к 8, завтра экзамен" are about today.
 */
export class DayReader {
  readonly #today: string;
  readonly #other: string;
  readonly #weekdays: Readonly<Record<string, string>>;

  constructor(languages: readonly Words[]) {
    this.#today = languages.flatMap(({ today }) => today).join('|');
    this.#other = languages.flatMap(({ otherDays }) => otherDays).join('|');
    this.#weekdays = Object.fromEntries(
      languages.flatMap(({ weekdays }) => Object.entries(weekdays)),
    );
  }

  /** `before` and `after` are what stands around the time. Without a time all the text is `before`. */
  isAnother(before: string, after: string, now: number): boolean {
    const today = weekdayName.format(now);
    const others = Object.entries(this.#weekdays)
      .filter(([, name]) => name !== today)
      .map(([source]) => source);
    const day = String.raw`(?<![\p{L}\d])(?:${[this.#other, ...others].join('|')})(?![\p{L}\d])`;
    return (
      new RegExp(String.raw`^\s*${day}`, 'iu').test(before) ||
      new RegExp(String.raw`${day}\s*$`, 'iu').test(before) ||
      new RegExp(String.raw`^\s*${day}`, 'iu').test(after)
    );
  }

  /** "Сегодня" says nothing the board does not. */
  withoutToday(text: string): string {
    return text.replace(new RegExp(String.raw`^\s*(?:${this.#today})(?![\p{L}\d])`, 'iu'), ' ');
  }
}
