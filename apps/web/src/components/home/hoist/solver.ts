// Position based dynamics: move every mass as if it were free, put it back where the ropes
// let it be, and read its speed off how far it really got. Such a thing cannot blow up.
import type { Place } from './camera';

const axes = ['along', 'side', 'down'] as const;

export interface Mass extends Place {
  speed: Place;
  /** How easily it is moved: one divided by kilograms. */
  ease: number;
}

export const step = 1 / 240;
const gravity = 9.81;

export function massAt(place: Place, kilograms: number): Mass {
  return { ...place, speed: { along: 0, side: 0, down: 0 }, ease: 1 / kilograms };
}

/** Not `Math.hypot`: that is many times slower, and the cable asks for distances all the time. */
export function distance(a: Place, b: Place): number {
  return Math.sqrt((a.along - b.along) ** 2 + (a.side - b.side) ** 2 + (a.down - b.down) ** 2);
}

/** Lets a mass fly for one step and returns where it was. */
export function fly(mass: Mass): Place {
  const before = { along: mass.along, side: mass.side, down: mass.down };
  mass.speed.down += gravity * step;
  for (const axis of axes) mass[axis] += mass.speed[axis] * step;
  return before;
}

export function settle(mass: Mass, before: Place, damping: number): void {
  const kept = Math.exp(-damping * step);
  for (const axis of axes) mass.speed[axis] = ((mass[axis] - before[axis]) / step) * kept;
}

/** Keeps two masses `length` apart. A rope lets them come closer, a prop lets them move away. */
export function tie(a: Mass, b: Mass, length: number, kind: 'rod' | 'rope' | 'prop'): void {
  const now = distance(a, b);
  if (now === 0 || (kind === 'rope' && now <= length) || (kind === 'prop' && now >= length)) return;
  const share = (now - length) / now / (a.ease + b.ease);
  // Written out, because this runs a million times before the cable hangs still.
  const along = (b.along - a.along) * share;
  const side = (b.side - a.side) * share;
  const down = (b.down - a.down) * share;
  a.along += along * a.ease;
  a.side += side * a.ease;
  a.down += down * a.ease;
  b.along -= along * b.ease;
  b.side -= side * b.ease;
  b.down -= down * b.ease;
}

export function isResting({ speed }: Mass): boolean {
  return axes.every((axis) => Math.abs(speed[axis]) < 0.004);
}
