import { describe, expect, it } from 'vitest';

import { shotFor, shots } from './shots';

describe('the photo for a person on the way', () => {
  it('shows none far from the gate', () => {
    expect(shotFor(400)).toBeUndefined();
  });

  it('starts with the gate as the person comes up to it', () => {
    expect(shotFor(165)).toBe(0);
  });

  it('shows every photo at the place it was taken', () => {
    expect(shots.map(({ left }) => shotFor(left))).toEqual([0, 1, 2, 3, 4, 5]);
  });

  it('stays on the door at the very end', () => {
    expect(shotFor(0)).toBe(shots.length - 1);
  });
});
