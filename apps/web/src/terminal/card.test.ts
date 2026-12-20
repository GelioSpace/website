import { locales } from '@geliospace/i18n';
import { describe, expect, it } from 'vitest';

import { card, isTerminal } from './card';

describe.each(locales)('card in %s', (locale) => {
  const text = card(locale, { colour: false });

  it('fits a terminal', () => {
    const lines = text.split('\n');
    expect(Math.max(...lines.map((line) => line.length))).toBeLessThanOrEqual(80);
    expect(lines.length).toBeLessThanOrEqual(50);
  });

  it('has no markup or missing texts left in it', () => {
    expect(text).not.toContain('\u001B');
    expect(text).not.toMatch(/[<>{}]|\b(?:Home|Space|Route|Links)\./);
  });

  it('says when, where and whom to ask', () => {
    expect(text).toContain('15:00');
    expect(text).toContain('31/6');
    expect(text).toContain('https://t.me/hackthesun');
  });
});

describe('isTerminal', () => {
  it.each([
    [{ 'user-agent': 'curl/8.7.1', accept: '*/*' }, true],
    [{ 'user-agent': 'HTTPie/3.2.4' }, true],
    [{ 'user-agent': 'curl/8.7.1', accept: 'text/html' }, false],
    [{ 'user-agent': 'Mozilla/5.0 (Macintosh)', accept: 'text/html,*/*' }, false],
    [{}, false],
  ])('%j -> %s', (headers, expected) => {
    expect(isTerminal(new Headers(headers))).toBe(expected);
  });
});
