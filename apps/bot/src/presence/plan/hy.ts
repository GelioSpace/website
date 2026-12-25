import { clockAround, numberFrom, oneOf, rule } from './spoken.ts';
import type { Words } from './words.ts';

const raw = String.raw;

const numbers = {
  մեկ: 1,
  մի: 1,
  երկու: 2,
  երեք: 3,
  չորս: 4,
  հինգ: 5,
  վեց: 6,
  յոթ: 7,
  ութ: 8,
  ինը: 9,
  տասը: 10,
  տասնմեկ: 11,
  տասներկու: 12,
  տասնհինգ: 15,
  քսան: 20,
  քսանհինգ: 25,
  երեսուն: 30,
  քառասուն: 40,
  հիսուն: 50,
};
/** The hour in "ութն անց կես" (half past eight) and in "ութին տասը պակաս" (ten to eight). */
const hourStems = {
  մեկ: 1,
  երկուս: 2,
  երեք: 3,
  չորս: 4,
  հինգ: 5,
  վեց: 6,
  յոթ: 7,
  ութ: 8,
  ինն: 9,
  տաս: 10,
  տասնմեկ: 11,
  տասներկուս: 12,
};
const number = raw`\d{1,3}|${oneOf(numbers)}`;
const hourStem = raw`(?<hour>\d{1,2}|${oneOf(hourStems)})`;

const spoken = [
  rule(raw`${hourStem}-?(?:ն|ը)?\s+անց\s+(?:կես(?:ին)?|(?<count>${number})(?:ին)?)`, (said) =>
    clockAround(
      numberFrom(hourStems, said['hour']),
      said['count'] === undefined ? 30 : numberFrom(numbers, said['count']),
    ),
  ),
  rule(raw`${hourStem}-?ին\s+(?<count>${number})\s+պակաս`, (said) => {
    const left = numberFrom(numbers, said['count']);
    return left === undefined ? undefined : clockAround(numberFrom(hourStems, said['hour']), -left);
  }),
  rule(
    raw`(?<count>${oneOf(numbers)})\s+(?<unit>(?:ժամ|րոպե)(?:ից|\s+հետո))`,
    ({ count, unit = '' }) => {
      const value = numberFrom(numbers, count);
      return value === undefined ? undefined : `${value} ${unit}`;
    },
  ),
];

/**
 * Eastern Armenian puts the case on the number: 8-ին "at 8", 8-ից հետո "after 8" (հետո takes the
 * ablative), 10 րոպեից "in 10 minutes". These come from grammar references and want a native
 * speaker's check.
 */
export const armenian: Words = {
  before: ['ժամը', 'մոտավորապես', 'մոտ'],
  hourAfter: [],
  spelledHours: {
    մեկին: 1,
    երկուսին: 2,
    երեքին: 3,
    չորսին: 4,
    հինգին: 5,
    վեցին: 6,
    յոթին: 7,
    ութին: 8,
    իննին: 9,
    տասին: 10,
    տասնմեկին: 11,
    տասներկուսին: 12,
  },
  morning: ['առավոտյան'],
  afternoon: ['ցերեկը', 'կեսօրից հետո', 'երեկոյան'],
  night: ['գիշերը'],
  or: ['կամ'],
  durationBefore: [],
  durations: {},
  minuteUnits: [],
  hourUnits: [],
  spoken,
  stay: [
    // "մինչև 22-ը" is until 22, "2 ժամով" is for two hours
    rule(
      raw`(?<=^\s*)մինչև\s+(?:ժամը\s+)?(?<hour>\d{1,2}(?::[0-5]\d)?)(?:-?(?:ը|ն))?`,
      ({ hour }) => `ժամը ${hour ?? ''}`,
    ),
    rule(raw`(?<unit>ժամ|րոպե)ով`, ({ unit }) => `${unit ?? ''}ից`),
  ],
  today: ['այսօր'],
  otherDays: ['վաղը', raw`վաղը\s+չէ\s+մյուս\s+օրը`],
  weekdays: {
    [raw`երկուշաբթի(?:\s+օրը)?`]: 'Monday',
    [raw`երեքշաբթի(?:\s+օրը)?`]: 'Tuesday',
    [raw`չորեքշաբթի(?:\s+օրը)?`]: 'Wednesday',
    [raw`հինգշաբթի(?:\s+օրը)?`]: 'Thursday',
    [raw`ուրբաթ(?:\s+օրը)?`]: 'Friday',
    [raw`շաբաթ(?:\s+օրը)?`]: 'Saturday',
    [raw`կիրակի(?:\s+օրը)?`]: 'Sunday',
  },
  minuteUnitsAlone: ['րոպեից', String.raw`րոպե\s+հետո`],
  hourUnitsAlone: ['ժամից', String.raw`ժամ\s+հետո`],
  durationsAlone: {
    [String.raw`կես\s+ժամից`]: 30,
    [String.raw`կես\s+ժամ\s+հետո`]: 30,
    [String.raw`մեկուկես\s+ժամից`]: 90,
    [String.raw`(?:մի|մեկ)\s+ժամից`]: 60,
    [String.raw`(?:մի|մեկ)\s+ժամ\s+հետո`]: 60,
  },
  hourEndings: [
    String.raw`-?\s*ից\s+հետո`,
    String.raw`-?\s*ի\s+կողմերը`,
    String.raw`-?\s*ի\s+մոտ`,
    String.raw`-?\s*ին`,
  ],
};
