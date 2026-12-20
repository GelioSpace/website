import { describe, expect, it } from 'vitest';

import { trolley } from '../physics';

import { beam, between, poseAt, renderedAt, seenInPhoto, windowOf } from './pose';

describe('the model of the hoist', () => {
  it('lies where the hoist is in the photo', () => {
    // The far end of the drum.
    const drum = seenInPhoto([-0.05, 0, 0]);
    expect(Math.hypot(drum.x - 618, drum.y - 365)).toBeLessThan(15);
  });

  it('rides on the beam that is in the photo', () => {
    // Points on both edges of the underside, from the wall to the hoist, measured in the photo.
    const edges = [
      {
        z: beam.side - beam.half,
        seen: [
          [398, 679],
          [450, 575],
          [471, 537],
          [531, 420],
        ],
      },
      {
        z: beam.side + beam.half,
        seen: [
          [418, 690],
          [454, 628],
          [492, 560],
          [568, 420],
        ],
      },
    ] as const;
    for (const { z, seen } of edges) {
      const [from, to] = [seenInPhoto([-2.5, beam.bottom, z]), seenInPhoto([0, beam.bottom, z])];
      for (const [x, y] of seen) {
        const there = from.x + ((to.x - from.x) * (y - from.y)) / (to.y - from.y);
        expect(Math.abs(there - x)).toBeLessThan(2);
      }
    }
  });

  it('is drawn from the two nearest pictures', () => {
    expect(between(trolley.from)).toEqual({ index: 0, part: 0 });
    expect(between(-1)).toEqual({ index: 1, part: 0.5 });
    expect(between(trolley.to)).toEqual({ index: renderedAt.length - 2, part: 1 });
  });

  it('gets larger on its way to the camera', () => {
    const heights = renderedAt.map((place) => windowOf(poseAt(place)).height);
    expect(heights).toEqual([...heights].sort((a, b) => a - b));
  });
});
