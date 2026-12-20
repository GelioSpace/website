// A crane: a trolley on a beam, a rope that gets longer and shorter, a heavy block on it and a hook
// on the block.
import { fly, isResting, massAt, settle, step, tie, type Mass } from './solver';

export type Direction = 'up' | 'down' | 'left' | 'right';

export interface Hoist {
  /** How far the trolley has gone from where it was photographed, metres. */
  trolley: number;
  trolleySpeed: number;
  rope: number;
  ropeSpeed: number;
  block: Mass;
  hook: Mass;
}

interface Motor {
  speed: number;
  acceleration: number;
  from: number;
  to: number;
}

/** From the axle of the block to the inside of the hook. */
const hookLength = 0.42;
// The hoist is a Bulgarian one; the speeds are those of the T10 series: 20 m a minute along the beam,
// 8 m a minute up and down.
/** From almost the wall to almost the person with the camera. */
export const trolley: Motor = { speed: 20 / 60, acceleration: 0.9, from: -1.75, to: 1.45 };
/** Down to the floor. */
const winch: Motor = { speed: 8 / 60, acceleration: 0.6, from: 0.8, to: 4.2 };
const photographedRope = 2.28;
/** The wall the beam goes into, less half the thickness of the block. */
const wall = -2.15;

/**
 * Not physics: whoever rocks the hook in time with its swing would bring it right up to the
 * camera, so beyond this lean (radians) the swing is held back more and more.
 */
const calmLean = 0.1;
const wideSwingDamping = 30;

export function parkedHoist(): Hoist {
  return {
    trolley: 0,
    trolleySpeed: 0,
    rope: photographedRope,
    ropeSpeed: 0,
    block: massAt({ along: 0, side: 0, down: photographedRope }, 45),
    hook: massAt({ along: 0, side: 0, down: photographedRope + hookLength }, 8),
  };
}

/** Moves everything on by `seconds`. `damping` is the part of the swing lost each second. */
export function advance(
  hoist: Hoist,
  held: ReadonlySet<Direction>,
  seconds: number,
  damping: number,
): void {
  for (let left = Math.round(seconds / step); left > 0; left -= 1) tick(hoist, held, damping);
}

export function isStill({ trolleySpeed, ropeSpeed, block, hook }: Hoist): boolean {
  if (trolleySpeed !== 0 || ropeSpeed !== 0) return false;
  return isResting(block) && isResting(hook) && Math.abs(hook.along - block.along) < 0.002;
}

function tick(hoist: Hoist, held: ReadonlySet<Direction>, damping: number): void {
  const { block, hook } = hoist;
  const wantedTrolley = Number(held.has('right')) - Number(held.has('left'));
  const wantedRope = Number(held.has('down')) - Number(held.has('up'));
  [hoist.trolley, hoist.trolleySpeed] = drive(
    hoist.trolley,
    hoist.trolleySpeed,
    wantedTrolley,
    trolley,
  );
  [hoist.rope, hoist.ropeSpeed] = drive(hoist.rope, hoist.ropeSpeed, wantedRope, winch);

  const blockBefore = fly(block);
  const hookBefore = fly(hook);
  const top = { ...massAt({ along: hoist.trolley, side: 0, down: 0 }, 1), ease: 0 };
  for (let pass = 0; pass < 4; pass += 1) {
    tie(block, hook, hookLength, 'rod');
    tie(top, block, hoist.rope, 'rope');
    block.along = Math.max(wall, block.along);
    hook.along = Math.max(wall, hook.along);
  }

  const lean = Math.abs(block.along - hoist.trolley) / hoist.rope;
  const swing = Math.max(0, lean - calmLean) * wideSwingDamping;
  settle(block, blockBefore, damping + swing);
  settle(hook, hookBefore, damping + swing);
}

function drive(
  position: number,
  speed: number,
  wanted: number,
  motor: Motor,
): [position: number, speed: number] {
  const change = wanted * motor.speed - speed;
  const most = motor.acceleration * step;
  const next = speed + Math.min(most, Math.max(-most, change));
  const moved = position + next * step;
  // The end stops do not brake, they stop.
  if (moved < motor.from) return [motor.from, 0];
  if (moved > motor.to) return [motor.to, 0];
  return [moved, next];
}
