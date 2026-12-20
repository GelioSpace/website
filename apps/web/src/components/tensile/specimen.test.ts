import { describe, expect, it } from 'vitest';

import * as bellows from './bellows';
import { jaws, stroke } from './machine';
import {
  breaksAt,
  halves,
  isTorn,
  pulledAfter,
  pullTakes,
  shakenAfter,
  sheet,
  stretched,
} from './specimen';

const length = jaws.upper - jaws.lower;
const indexOf = ({ column, row }: { column: number; row: number }) => row * sheet.columns + column;

describe('specimen', () => {
  it('reaches from grip to grip until it tears', () => {
    for (let pulled = 0; pulled <= breaksAt; pulled += 0.001) {
      const { longer, ...stage } = stretched(pulled);
      const drawn = sheet.poses[indexOf(stage)] ?? NaN;
      expect((length + drawn) * longer).toBeCloseTo(length + pulled, 6);
      expect(Math.abs(longer - 1)).toBeLessThan(0.025);
      expect(isTorn(pulled)).toBe(false);
    }
  });

  it('ends whole at the place where the halves begin', () => {
    expect(indexOf(stretched(breaksAt))).toBe(indexOf(halves.lower) - 1);
    expect(indexOf(halves.upper)).toBe(sheet.poses.length - 1);
  });

  it('fits on the sheet and into the shader', () => {
    expect(sheet.poses.length).toBeLessThanOrEqual(sheet.columns * sheet.rows);
    expect(sheet.poses.length).toBeLessThanOrEqual(32);
  });
});

describe('bellows', () => {
  it('stay on the cylinder and reach the beam all the way up', () => {
    for (let pulled = 0; pulled <= stroke; pulled += 0.001) {
      const { longer, column, row } = bellows.extended(pulled);
      const drawn = bellows.sheet.poses[row * bellows.sheet.columns + column] ?? NaN;
      expect((bellows.length + drawn) * longer).toBeCloseTo(bellows.length + pulled, 6);
      expect(Math.abs(longer - 1)).toBeLessThan(0.07);
    }
    expect(bellows.sheet.poses.length).toBe(bellows.sheet.columns * bellows.sheet.rows);
  });
});

describe('pull', () => {
  it('begins at rest and ends at the end of the stroke', () => {
    expect(pulledAfter(0)).toBe(0);
    expect(pulledAfter(pullTakes)).toBeCloseTo(stroke, 3);
  });

  it('shakes the machine only at the tear', () => {
    expect(shakenAfter(3.3)).toBeCloseTo(0, 9);
    expect(shakenAfter(3.43)).toBeLessThan(-0.002);
    expect(Math.abs(shakenAfter(pullTakes))).toBeLessThan(0.00001);
  });

  it('has no jumps', () => {
    for (let t = 0; t < pullTakes; t += 0.01) {
      expect(Math.abs(pulledAfter(t + 0.01) - pulledAfter(t))).toBeLessThan(0.02);
    }
  });
});
