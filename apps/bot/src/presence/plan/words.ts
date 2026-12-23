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
  /** Endings on the number itself that make it a time: Armenian "8-ին", "8-ից հետո". */
  hourEndings?: readonly string[];
}
