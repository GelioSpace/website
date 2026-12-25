import { clockAround, numberFrom, oneOf, rule } from './spoken.ts';
import type { Words } from './words.ts';

const raw = String.raw;

const numbers = {
  a: 1,
  an: 1,
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
  eleven: 11,
  twelve: 12,
  fifteen: 15,
  twenty: 20,
  thirty: 30,
  forty: 40,
  fifty: 50,
};
const number = raw`\d{1,3}|(?:twenty|thirty|forty|fifty)[\s-]+(?:${oneOf(numbers)})|${oneOf(numbers)}`;
const hour = raw`(?<hour>\d{1,2}|${oneOf(numbers)})`;
const minutes = raw`(?:minutes?|mins?|m)`;
const hours = raw`(?:hours?|hrs?|h)`;

const spoken = [
  rule(raw`between\s+(?<first>\d{1,2})\s+and\s+\d{1,2}`, ({ first }) => `at ${first ?? ''}`),
  rule(raw`half\s+past\s+${hour}`, (said) => clockAround(numberFrom(numbers, said['hour']), 30)),
  rule(raw`(?:a\s+)?quarter\s+(?:past|after)\s+${hour}`, (said) =>
    clockAround(numberFrom(numbers, said['hour']), 15),
  ),
  rule(raw`(?:a\s+)?quarter\s+(?:to|till|before)\s+${hour}`, (said) =>
    clockAround(numberFrom(numbers, said['hour']), -15),
  ),
  rule(raw`(?<count>${number})(?:\s+${minutes})?\s+past\s+${hour}`, (said) =>
    clockAround(numberFrom(numbers, said['hour']), numberFrom(numbers, said['count'])),
  ),
  // "Five to eight" may as well be a range, so it takes the word "minutes".
  rule(raw`(?<count>${number})\s+${minutes}\s+to\s+${hour}`, (said) => {
    const left = numberFrom(numbers, said['count']);
    return left === undefined ? undefined : clockAround(numberFrom(numbers, said['hour']), -left);
  }),
  rule(raw`(?<count>\d{1,2})\s?-?ish`, ({ count }) => count),
  rule(raw`in\s+(?<count>${number})\s+and\s+a\s+half\s+${hours}`, ({ count }) =>
    inMinutes((numberFrom(numbers, count) ?? NaN) * 60 + 30),
  ),
  // "in 1h30m", "in an hour and twenty minutes"
  rule(
    raw`in\s+(?<first>${number})\s*${hours}\s*(?:and\s+)?(?<count>${number})\s*${minutes}`,
    ({ first, count }) =>
      inMinutes((numberFrom(numbers, first) ?? NaN) * 60 + (numberFrom(numbers, count) ?? NaN)),
  ),
  rule(raw`in\s+a\s+couple\s+(?:of\s+)?hours`, () => inMinutes(120)),
  rule(
    raw`in\s+(?<count>${number})\s+(?<unit>${hours}|${minutes})(?!\s+and\s+a\s+half)`,
    (said) => {
      const count = numberFrom(numbers, said['count']) ?? NaN;
      return inMinutes(said['unit']?.toLowerCase().startsWith('h') === true ? count * 60 : count);
    },
  ),
];

function inMinutes(count: number): string | undefined {
  return Number.isNaN(count) ? undefined : `in ${count} minutes`;
}

export const english: Words = {
  before: [String.raw`around`, 'about', 'after', 'by', 'at', 'eta', '~'],
  hourAfter: ["o'clock", 'h'],
  spelledHours: {
    midnight: 0,
    one: 1,
    two: 2,
    three: 3,
    four: 4,
    five: 5,
    six: 6,
    seven: 7,
    eight: 8,
    nine: 9,
    ten: 10,
    eleven: 11,
    twelve: 12,
    noon: 12,
  },
  morning: [String.raw`a\.?m\.?`, String.raw`in\s+the\s+morning`],
  afternoon: [
    String.raw`p\.?m\.?`,
    'tonight',
    String.raw`in\s+the\s+(?:afternoon|evening)`,
    String.raw`this\s+(?:afternoon|evening)`,
  ],
  night: [String.raw`at\s+night`],
  or: ['or'],
  durationBefore: ['in', 'eta'],
  durations: {
    [String.raw`half\s+an\s+hour`]: 30,
    [String.raw`an\s+hour\s+and\s+a\s+half`]: 90,
    [String.raw`an\s+hour`]: 60,
  },
  minuteUnits: ['minutes', 'minute', 'mins', 'min', 'm'],
  hourUnits: ['hours', 'hour', 'hrs', 'hr', 'h'],
  spoken,
  stay: [
    rule(raw`(?<=^\s*)for(?=\s)`, () => 'in'),
    rule(raw`(?<=^\s*)(?:until|till|til)(?=\s)`, () => 'by'),
  ],
  today: ['today'],
  otherDays: ['tomorrow', raw`the\s+day\s+after\s+tomorrow`],
  weekdays: Object.fromEntries(
    ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].map((name) => [
      raw`(?:(?:on|this|next)\s+)?${name}`,
      name,
    ]),
  ),
};
