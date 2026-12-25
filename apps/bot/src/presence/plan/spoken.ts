/** Turns one way of saying a time into digits, which the patterns in read.ts understand. */
export interface Rule {
  /** With the flag g. */
  pattern: RegExp;
  digits: (groups: Readonly<Record<string, string | undefined>>) => string | undefined;
}

/** Whole words only. JavaScript's \b knows just the Latin letters. */
export function rule(source: string, digits: Rule['digits']): Rule {
  return {
    pattern: new RegExp(String.raw`(?<![\p{L}\d])(?:${source})(?![\p{L}\d])`, 'giu'),
    digits,
  };
}

/** What a rule does not recognize after all stays as it was written. */
export function applyRules(rules: readonly Rule[], text: string): string {
  return rules.reduce((before, { pattern, digits }) => {
    let result = '';
    let done = 0;
    for (const match of before.matchAll(pattern)) {
      result += before.slice(done, match.index) + (digits(match.groups ?? {}) ?? match[0]);
      done = match.index + match[0].length;
    }
    return result + before.slice(done);
  }, text);
}

/** "Двадцать пять" is 25: the words of a number add up. */
export function numberFrom(
  words: Readonly<Record<string, number>>,
  text: string | undefined,
): number | undefined {
  if (text === undefined) return undefined;
  if (/^\d+$/.test(text)) return Number(text);
  let sum = 0;
  for (const word of text.toLowerCase().split(/[\s-]+/u)) {
    const value = words[word];
    if (value === undefined) return undefined;
    sum += value;
  }
  return sum;
}

/** 7:45 from the eighth hour and fifteen minutes before it, 8:15 from fifteen after. */
export function clockAround(hour: number | undefined, minutes: number | undefined) {
  if (hour === undefined || minutes === undefined) return undefined;
  if (hour < 1 || hour > 23 || Math.abs(minutes) >= 60) return undefined;
  const isBefore = minutes < 0;
  // The hour before one is twelve.
  const shown = isBefore ? (hour === 1 ? 12 : hour - 1) : hour;
  return `${shown}:${String(isBefore ? 60 + minutes : minutes).padStart(2, '0')}`;
}

export const oneOf = (words: Readonly<Record<string, number>>) =>
  Object.keys(words)
    .sort((left, right) => right.length - left.length)
    .join('|');
