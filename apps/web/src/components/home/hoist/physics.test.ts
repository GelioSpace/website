import { describe, expect, it } from 'vitest';

import { project } from './camera';
import { Controls } from './controls';
import { advance, isStill, parkedHoist, type Direction, type Hoist } from './physics';

const hold = (...directions: Direction[]) => new Set(directions);

function lean({ trolley, block }: Hoist): number {
  return Math.atan2(block.along - trolley, block.down);
}

describe('hoist', () => {
  it('hangs where it was photographed until somebody touches it', () => {
    const hoist = parkedHoist();
    advance(hoist, hold(), 5, 0);
    expect(isStill(hoist)).toBe(true);
    const { x, y } = project(hoist.block);
    expect(Math.hypot(x - 518, y - 945)).toBeLessThan(6);
  });

  it('lags behind the trolley, then swings like a pendulum of its length', () => {
    const hoist = parkedHoist();
    advance(hoist, hold('right'), 0.3, 0);
    expect(lean(hoist)).toBeLessThan(0);

    const crossings: number[] = [];
    let before = lean(hoist);
    for (let frame = 0; frame < 60 * 20; frame += 1) {
      advance(hoist, hold(), 1 / 60, 0);
      const now = lean(hoist);
      if (before < 0 && now >= 0) crossings.push(frame / 60);
      before = now;
    }
    const [first = 0] = crossings;
    const period = ((crossings.at(-1) ?? 0) - first) / (crossings.length - 1);
    // Between a rope alone and a rope with the hook at its end.
    expect(period).toBeGreaterThan(2 * Math.PI * Math.sqrt(hoist.rope / 9.81));
    expect(period).toBeLessThan(2 * Math.PI * Math.sqrt((hoist.rope + 0.42) / 9.81));
  });

  it('swings wider when the rope is wound up', () => {
    const swing = (wind: boolean) => {
      const hoist = parkedHoist();
      advance(hoist, hold('right'), 0.6, 0);
      advance(hoist, wind ? hold('up') : hold(), 9, 0);
      let widest = 0;
      for (let frame = 0; frame < 300; frame += 1) {
        advance(hoist, hold(), 1 / 60, 0);
        widest = Math.max(widest, Math.abs(lean(hoist)));
      }
      return widest;
    };
    expect(swing(true)).toBeGreaterThan(swing(false) * 1.2);
  });

  it('stays within its limits and keeps its rope whatever is pressed', () => {
    const hoist = parkedHoist();
    const presses: Direction[] = ['right', 'down', 'left', 'up', 'right', 'up', 'left', 'down'];
    for (let round = 0; round < 40; round += 1) {
      advance(hoist, hold(presses[round % 8] ?? 'up', presses[(round * 3) % 8] ?? 'up'), 0.7, 0.2);
      const length = Math.hypot(hoist.block.along - hoist.trolley, hoist.block.down);
      expect(length).toBeLessThan(hoist.rope + 0.001);
      expect(hoist.trolley).toBeGreaterThanOrEqual(-1.75);
      expect(hoist.trolley).toBeLessThanOrEqual(1.45);
      expect(hoist.hook.along).toBeGreaterThanOrEqual(-2.16);
      expect(Math.abs(lean(hoist))).toBeLessThan(1);
    }
  });

  it('does not reach the camera even when rocked in time with the swing', () => {
    for (const reel of [hold(), hold('up'), hold('down')]) {
      const hoist = parkedHoist();
      advance(hoist, reel, 4, 0.35);
      let largest = 0;
      for (let frame = 0; frame < 60 * 60; frame += 1) {
        const push = hoist.block.speed.along > hoist.trolleySpeed ? 'left' : 'right';
        advance(hoist, hold(push), 1 / 60, 0.35);
        const still = project({ along: 1.45, side: 0, down: hoist.rope }).size;
        largest = Math.max(largest, project(hoist.block).size / still);
      }
      expect(largest).toBeLessThan(1.35);
    }
  });

  it('comes to rest', () => {
    const hoist = parkedHoist();
    advance(hoist, hold('right', 'down'), 1, 0.35);
    advance(hoist, hold(), 60, 0.35);
    expect(isStill(hoist)).toBe(true);
  });
});

describe('controls', () => {
  it('goes up on "down" until the phases are put back', () => {
    const controls = new Controls();
    controls.press('down');
    expect([...controls.motors]).toEqual(['up']);
    controls.release('down');
    controls.press('down');
    expect([...controls.motors]).toEqual(['up']);
    controls.fixPhases();
    expect([...controls.motors]).toEqual(['down']);
  });

  it('does not let both buttons of a pair work at once', () => {
    const controls = new Controls();
    controls.press('left');
    controls.press('right');
    controls.press('up');
    expect([...controls.motors]).toEqual(['left', 'up']);
  });
});
