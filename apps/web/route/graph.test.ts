import { describe, expect, it } from 'vitest';

import { Graph, type Point } from './graph.ts';

const a: Point = [40, 44];
const b: Point = [40.001, 44];
const c: Point = [40.001, 44.001];
const far: Point = [41, 45];

describe('Graph', () => {
  it('takes the shorter way', () => {
    const detour: Point = [40.01, 44.01];
    const graph = new Graph([
      [a, detour, c],
      [a, b, c],
    ]);
    expect(graph.shortest(a, c)).toEqual([a, b, c]);
  });

  it('fails when the places are not connected', () => {
    const graph = new Graph([
      [a, b],
      [c, far],
    ]);
    expect(() => graph.shortest(a, c)).toThrow('No way');
  });

  it('refuses to snap to a path that is far away', () => {
    expect(() => new Graph([[a, b]]).nearest(far)).toThrow('No path within');
  });
});
