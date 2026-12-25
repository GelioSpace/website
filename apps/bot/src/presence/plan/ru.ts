import { clockAround, numberFrom, oneOf, rule } from './spoken.ts';
import type { Words } from './words.ts';

const raw = String.raw;

/** "Полвосьмого" is half of the eighth hour, so half past seven. */
const hourBegun = {
  первого: 1,
  второго: 2,
  третьего: 3,
  четвертого: 4,
  четвёртого: 4,
  пятого: 5,
  шестого: 6,
  седьмого: 7,
  восьмого: 8,
  девятого: 9,
  десятого: 10,
  одиннадцатого: 11,
  двенадцатого: 12,
};
const numbers = {
  один: 1,
  одну: 1,
  два: 2,
  две: 2,
  три: 3,
  четыре: 4,
  пять: 5,
  шесть: 6,
  семь: 7,
  восемь: 8,
  девять: 9,
  десять: 10,
  одиннадцать: 11,
  двенадцать: 12,
  тринадцать: 13,
  четырнадцать: 14,
  пятнадцать: 15,
  шестнадцать: 16,
  семнадцать: 17,
  восемнадцать: 18,
  девятнадцать: 19,
  двадцать: 20,
  тридцать: 30,
  сорок: 40,
  пятьдесят: 50,
};
const minutesBefore = {
  пяти: 5,
  десяти: 10,
  четверти: 15,
  пятнадцати: 15,
  двадцати: 20,
};
const number = raw`\d{1,3}|(?:двадцать|тридцать|сорок|пятьдесят)\s+(?:${oneOf(numbers)})|${oneOf(numbers)}`;
const begun = raw`(?<begun>${oneOf(hourBegun)})`;
const minutes = raw`(?:минут\p{L}*|мин)`;
const hours = raw`(?:час\p{L}*|ч)`;

const spoken = [
  // "между 16 и 17", "к 20ти"
  rule(raw`между\s+(?<hour>\d{1,2})\s+и\s+\d{1,2}`, ({ hour }) => `в ${hour ?? ''}`),
  rule(raw`(?<hour>\d{1,2})-?(?:ти|ми)`, ({ hour }) => hour),
  rule(raw`пол(?:овин[аеу])?[\s-]*${begun}`, ({ begun: hour }) =>
    clockAround(numberFrom(hourBegun, hour), -30),
  ),
  rule(raw`четверть\s+${begun}`, ({ begun: hour }) =>
    clockAround(numberFrom(hourBegun, hour), -45),
  ),
  // "Двадцать минут девятого". Without "минут" it would be the 29th.
  rule(raw`(?<count>${number})\s+${minutes}\s+${begun}`, ({ count, begun: hour }) => {
    const past = numberFrom(numbers, count);
    return past === undefined ? undefined : clockAround(numberFrom(hourBegun, hour), past - 60);
  }),
  // "без четверти восемь", "без 15 8", "без двадцати пяти час"
  rule(
    raw`без\s+(?<count>двадцати\s+пяти|${oneOf(minutesBefore)}|\d{1,2})(?:\s+${minutes})?\s+(?<hour>час|\d{1,2}|${oneOf(numbers)})`,
    ({ count, hour }) => {
      const left = numberFrom(minutesBefore, count);
      return left === undefined
        ? undefined
        : clockAround(numberFrom({ ...numbers, час: 1 }, hour), -left);
    },
  ),
  rule(raw`в\s+час\s+(?<part>дня|ночи)`, ({ part = '' }) => `в 1 ${part}`),
  rule(
    raw`(?<lead>к|в|около|после)\s+(?<hour>\d{1,2})\s*${hours}\s*(?<count>\d{1,2})(?:\s*${minutes})?`,
    ({ lead = '', hour, count }) => {
      const time = clockAround(Number(hour), Number(count));
      return time === undefined ? undefined : `${lead} ${time}`;
    },
  ),
  rule(raw`через\s+(?<count>${number})\s+с\s+половиной\s+${hours}`, ({ count }) =>
    through((numberFrom(numbers, count) ?? NaN) * 60 + 30),
  ),
  rule(
    raw`через\s+(?:(?<hour>${number})\s*)?${hours}\s*(?:и\s+)?(?<count>${number})\s*${minutes}`,
    ({ hour, count }) =>
      through((numberFrom(numbers, hour ?? '1') ?? NaN) * 60 + (numberFrom(numbers, count) ?? NaN)),
  ),
  // "часа через два", "через часа два", "через пару часов"
  rule(raw`(?:${hours}\s+через|через\s+${hours})\s+(?<count>${number}|пару)`, ({ count }) =>
    through((numberFrom({ ...numbers, пару: 2 }, count) ?? NaN) * 60),
  ),
  rule(raw`через\s+(?<count>${number}|пару)\s+${hours}`, ({ count }) =>
    through((numberFrom({ ...numbers, пару: 2 }, count) ?? NaN) * 60),
  ),
  rule(
    raw`(?:${minutes}\s+через|через\s+${minutes})\s+(?<count>${number})|через\s+(?<first>${number})\s+${minutes}`,
    ({ count, first }) => through(numberFrom(numbers, count ?? first) ?? NaN),
  ),
];

function through(count: number): string | undefined {
  return Number.isNaN(count) ? undefined : `через ${count} минут`;
}

/** The forms a time takes in a chat message, most of them rough: "к 8", "после 9", "через час". */
export const russian: Words = {
  before: [
    raw`(?:где-то|примерно|приблизительно)\s+(?:к|в|около|после)`,
    'где-то',
    'примерно',
    String.raw`к\s+часам`,
    String.raw`часам\s+к`,
    String.raw`часов\s+в`,
    String.raw`часа\s+в`,
    String.raw`часам\s+в`,
    String.raw`ближе\s+к`,
    String.raw`в\s+районе`,
    'около',
    'после',
    'к',
    'в',
  ],
  hourAfter: ['часикам', 'часам', 'часа', 'часу', 'часов', 'час', 'ч'],
  spelledHours: {
    полуночи: 0,
    часу: 1,
    двум: 2,
    двух: 2,
    трём: 3,
    трем: 3,
    трёх: 3,
    трех: 3,
    четырём: 4,
    четырем: 4,
    четырёх: 4,
    четырех: 4,
    пяти: 5,
    шести: 6,
    семи: 7,
    восьми: 8,
    девяти: 9,
    десяти: 10,
    одиннадцати: 11,
    двенадцати: 12,
    тринадцати: 13,
    четырнадцати: 14,
    пятнадцати: 15,
    шестнадцати: 16,
    семнадцати: 17,
    восемнадцати: 18,
    девятнадцати: 19,
    двадцати: 20,
    // "в семь"
    ...Object.fromEntries(Object.entries(numbers).filter(([, value]) => value > 1 && value <= 20)),
    полудня: 12,
  },
  morning: ['утра', 'утром'],
  afternoon: ['дня', 'днём', 'днем', 'вечера', 'вечером'],
  night: ['ночи', 'ночью'],
  or: ['или'],
  durationBefore: ['через'],
  durations: {
    [String.raw`пол\s?-?\s?часа`]: 30,
    полчаса: 30,
    [String.raw`полчасика`]: 30,
    [String.raw`полтора\s+час(?:а|ика)?`]: 90,
    [String.raw`час(?:ик|ок)?`]: 60,
  },
  minuteUnits: [String.raw`минут\p{L}*`, 'мин'],
  hourUnits: [String.raw`час\p{L}*`, 'ч'],
  spoken,
  stay: [
    rule(raw`(?<=^\s*)(?:ещё\s+|еще\s+)?на(?=\s)`, () => 'через'),
    rule(raw`(?<=^\s*)до(?=\s)`, () => 'к'),
  ],
  today: ['сегодня'],
  otherDays: ['завтра', 'послезавтра'],
  weekdays: {
    [raw`в\s+понедельник`]: 'Monday',
    [raw`во\s+вторник`]: 'Tuesday',
    [raw`в\s+среду`]: 'Wednesday',
    [raw`в\s+четверг`]: 'Thursday',
    [raw`в\s+пятницу`]: 'Friday',
    [raw`в\s+субботу`]: 'Saturday',
    [raw`в\s+воскресенье`]: 'Sunday',
  },
};
