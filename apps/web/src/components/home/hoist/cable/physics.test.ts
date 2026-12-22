import { describe, expect, it } from 'vitest';

import { placeAt, project, type Place } from '../camera';
import { distance } from '../solver';

import { Cable, settling, type Sleeve } from './physics';

const upper = { along: 0.5, side: -0.5, down: -0.5 };
const farthest = { ...upper, along: -1.25 };
const remote = placeAt({ x: 1100, y: 1100 }, 0.6);
const sleeve = { mouth: remote, inside: placeAt({ x: 1100, y: 1100 }, 0.6, [0, 0.03, 0]) };

function hang(from: Place, held: Sleeve, end: Place): Cable {
  const cable = new Cable(from, held, end);
  cable.advance(from, settling);
  return cable;
}

function length(cable: Cable): number {
  const { places } = cable;
  return places.slice(1).reduce((sum, place, index) => {
    const last = places[index];
    return last === undefined ? sum : sum + distance(last, place);
  }, 0);
}

describe('placeAt', () => {
  it('is the opposite of project', () => {
    const seen = project(remote);
    expect(seen.x).toBeCloseTo(1100);
    expect(seen.y).toBeCloseTo(1100);
  });
});

describe('Cable', () => {
  it('comes into the remote from above, held at both ends', () => {
    const { places } = hang(upper, sleeve, farthest);
    expect(places[0]).toMatchObject(upper);
    expect(places.at(-1)).toMatchObject(sleeve.inside);
    expect(distance(places.at(-2) ?? upper, sleeve.mouth)).toBeCloseTo(0);
    expect(places.at(-3)?.down).toBeLessThan(remote.down);
  });

  it('bends instead of breaking, the most where it leaves the remote', () => {
    const { places } = hang(upper, sleeve, farthest);
    for (const [index, place] of places.entries()) {
      const [next, afterNext] = [places[index + 1], places[index + 2]];
      if (next === undefined || afterNext === undefined) break;
      const straight = distance(place, next) + distance(next, afterNext);
      expect(distance(place, afterNext) / straight).toBeGreaterThan(0.8);
    }
  });

  it('does not crawl in or out of the remote while the hoist rides', () => {
    const cable = hang(upper, sleeve, farthest);
    const atRemote = () => {
      const last = cable.places.slice(-16);
      return last
        .slice(1)
        .reduce((sum, place, index) => sum + distance(last[index] ?? place, place), 0);
    };
    const before = atRemote();
    for (let along = upper.along; along > farthest.along; along -= 1 / 180) {
      cable.advance({ ...upper, along }, 1 / 60);
      expect(Math.abs(atRemote() / before - 1)).toBeLessThan(0.01);
    }
  });

  it('hangs lower when the hoist is near than when it is far', () => {
    const lowest = (cable: Cable) => Math.max(...cable.places.map(({ down }) => down));
    expect(lowest(hang(upper, sleeve, farthest))).toBeGreaterThan(
      lowest(hang(farthest, sleeve, farthest)) + 0.1,
    );
  });

  it('follows the hoist without stretching, then comes to rest', () => {
    const cable = hang(upper, sleeve, farthest);
    const whole = length(cable);
    for (let along = upper.along; along > farthest.along; along -= 1 / 180) {
      cable.advance({ ...upper, along }, 1 / 60);
      expect(length(cable)).toBeLessThan(whole * 1.1);
    }
    expect(cable.isStill).toBe(false);
    // It stops swinging in about 2.5 s. Simulating past that only made the test slow on CI.
    let waited = 0;
    while (!cable.isStill && waited < 5) {
      cable.advance(farthest, 0.25);
      waited += 0.25;
    }
    expect(cable.isStill).toBe(true);
  });
});
