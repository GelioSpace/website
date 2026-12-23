import type { Words } from './words.ts';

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
};
