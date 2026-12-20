import { jaws, project, stroke } from './machine.ts';
import { reaching, type Sheet, stageAt, steps } from './sheet.ts';

// The number 404 cut out of a steel plate and held by both ends. All of it stretches at first, then one
// place gets thinner than the rest and tears there, as mild steel does. Its shape and its steel are in
// render/tensile/specimen.glsl, drawn at several stages; here is how far it goes and which one to show.

const length = jaws.upper - jaws.lower;
const evenUntil = 0.15;
export const breaksAt = 0.25;

/** Length, even stretch, where along the length it tears and how far around that it thins. */
export const steel = [length, evenUntil, 0.3, 0.035] as const;
/** How far the plate goes into the upper grip. */
export const held = 0.03;

/** How far it is pulled at each stage: more of them where it thins. */
const whole = [...steps(0, evenUntil, 9), ...steps(evenUntil, breaksAt, 16), breaksAt];
const bottom = jaws.lower - 0.02;
/** The last two stages are the halves. */
export const sheet = {
  columns: 7,
  rows: 4,
  tile: { left: -0.235, top: 2.15, width: 0.47, height: 2.15 - bottom },
  poses: [...whole, breaksAt, breaksAt],
} as const satisfies Sheet;
export const halves = {
  lower: stageAt(sheet, whole.length),
  upper: stageAt(sheet, whole.length + 1),
} as const;

export const isTorn = (pulled: number) => pulled > breaksAt;

export const stretched = (pulled: number) =>
  reaching({ columns: sheet.columns, poses: whole }, length, pulled);
/** The height that stays in place when a stage is drawn longer. */
export const foot = project(0, jaws.lower).y;

const evenly = 1.9;
const thinningTakes = 1.5;

/** How far the grip has gone after so many seconds: slowly, then the tear lets it jump. */
export function pulledAfter(seconds: number): number {
  if (seconds <= 0) return 0;
  if (seconds < evenly) return (evenUntil * seconds) / evenly;
  const since = seconds - evenly;
  if (since < thinningTakes) return evenUntil + ((breaksAt - evenUntil) * since) / thinningTakes;
  const free = since - thinningTakes;
  return breaksAt + (stroke - breaksAt) * (1 - Math.exp(-free * 9) * Math.cos(free * 24));
}

/** How far the tear has thrown the whole machine down, in metres. */
export function shakenAfter(seconds: number): number {
  const since = Math.max(0, seconds - evenly - thinningTakes);
  return -0.008 * Math.exp(-since * 11) * Math.sin(since * 55);
}

export const pullTakes = 4.2;
