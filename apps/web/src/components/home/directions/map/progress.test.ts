import { describe, expect, it } from 'vitest';

import { steps } from './data';
import { metresBetween, movedBy, placeWithLeft, type Place, whereabouts } from './progress';

const pointOf = (step: number, index: number): Place => {
  const point = steps[step]?.at(index);
  if (!point) throw new Error('No such point on the route');
  return point;
};

function nearRoute(place: Place, accuracy = 10) {
  const found = whereabouts(steps, place, accuracy);
  if (found.kind === 'far') throw new Error('Expected a place near the route');
  return found;
}

describe('whereabouts', () => {
  it('has the whole way ahead at the metro', () => {
    const { kind, left, step } = nearRoute(pointOf(0, 0));
    expect(kind).toBe('onRoute');
    expect(step).toBe(0);
    // "10 minutes on foot" in the text.
    expect(left).toBeGreaterThan(800);
    expect(left).toBeLessThan(950);
  });

  it('leads from the gate to the hangar', () => {
    const { kind, left, step, ahead } = nearRoute(pointOf(2, -1));
    expect(kind).toBe('onRoute');
    expect(step).toBe(3);
    expect(left).toBeGreaterThan(80);
    expect(left).toBeLessThan(140);
    expect(ahead.at(-1)).toEqual(pointOf(3, -1));
  });

  it('knows when the person has arrived', () => {
    expect(nearRoute(pointOf(3, -1)).kind).toBe('arrived');
  });

  it('notices a wrong turn, unless the position is too blurry to tell', () => {
    const besideTheGate: Place = [40.146765, 44.4804];
    expect(nearRoute(besideTheGate).kind).toBe('aside');
    expect(nearRoute(besideTheGate, 80).kind).toBe('onRoute');
  });

  it('does not lead across the whole city', () => {
    expect(whereabouts(steps, [40.1777, 44.5126], 10).kind).toBe('far');
  });
});

describe('a place by the metres left', () => {
  const corner = [40.146, 44.479] as const;
  const bent = [
    [movedBy(corner, 180, 100), corner],
    [corner, movedBy(corner, 90, 50)],
  ];

  it('is measured from the end, around the corner', () => {
    const place = placeWithLeft(bent, 80);
    expect(metresBetween(place, corner)).toBeCloseTo(30, 1);
    expect(place[1]).toBeCloseTo(corner[1], 6);
  });

  it('agrees with the metres left that the person is told', () => {
    expect(nearRoute(placeWithLeft(steps, 80)).left).toBeCloseTo(80, 0);
  });

  it('refuses a place the route does not reach', () => {
    expect(() => placeWithLeft(bent, 1000)).toThrow('shorter');
  });
});
