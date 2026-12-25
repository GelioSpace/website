import type { Rule } from './spoken.ts';

/** The words one language uses to say when somebody will come. Every entry is a regex source. */
export interface Words {
  /** Before an hour: "к 21", "after 8", "ժամը 8". */
  before: readonly string[];
  /** After an hour: "21 часу", "8 o'clock". */
  hourAfter: readonly string[];
  /** Spelled-out hours in the form they take after `before`: "к семи", "at seven". */
  spelledHours: Readonly<Record<string, number>>;
  /** Parts of the day, before or after the hour: "в 8 вечера", "tonight at 8". */
  morning: readonly string[];
  afternoon: readonly string[];
  night: readonly string[];
  /** Joins the two ends of a range: "7 или 8". */
  or: readonly string[];
  /** Before a duration: "через час", "in 10 min". */
  durationBefore: readonly string[];
  /** A whole duration after `durationBefore`, in minutes: "полчаса", "an hour". */
  durations: Readonly<Record<string, number>>;
  /** Units after a number: "20 минут", "2 hours". */
  minuteUnits: readonly string[];
  hourUnits: readonly string[];
  /** Units that say "in" by themselves: Armenian "10 րոպեից". */
  minuteUnitsAlone?: readonly string[];
  hourUnitsAlone?: readonly string[];
  /** Whole durations that say "in" by themselves: "կես ժամից". */
  durationsAlone?: Readonly<Record<string, number>>;
  /** Ways to say a time without digits: "полвосьмого", "quarter to eight". Applied in this order. */
  spoken: readonly Rule[];
  /** "До 22", "на 2 часа": how long somebody stays, turned into how the same time is said of coming. */
  stay: readonly Rule[];
  /** Days, to tell a plan for today from one the board has no place for. */
  today: readonly string[];
  otherDays: readonly string[];
  /** With the English name of the day. */
  weekdays: Readonly<Record<string, string>>;
  /** Endings on the number itself that make it a time: Armenian "8-ին", "8-ից հետո". */
  hourEndings?: readonly string[];
}
