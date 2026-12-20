import { describe, expect, it } from 'vitest';

import { matchLocale } from './locale.ts';

describe('matchLocale', () => {
  it.each([
    [['ru-RU', 'en'], 'ru'],
    [['hy-AM'], 'hy'],
    [['de', 'hy', 'en'], 'hy'],
    [['de'], 'en'],
    [[], 'en'],
    [['*'], 'en'],
    [['not a tag', 'ru'], 'ru'],
  ])('%j -> %s', (requested, expected) => {
    expect(matchLocale(requested)).toBe(expected);
  });
});
