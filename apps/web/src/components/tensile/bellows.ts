import { cylinder, project, stroke } from './machine.ts';
import { reaching, type Sheet } from './sheet.ts';

// The black bellows over the plunger: the bottom sits on the cylinder, the top goes up with the beam.
// With the beam down they are folded almost flat, at the top of the stroke they are as long as an arm.

const bottom = cylinder.top;
export const length = 0.06;
export const ends = [bottom, bottom + length] as const;

const last = 15;
const top = bottom + length + stroke + 0.02;
export const sheet = {
  columns: 8,
  rows: 2,
  tile: { left: -0.16, top, width: 0.32, height: top - bottom + 0.06 },
  // Each stage is longer than the one before by the same share.
  poses: Array.from(
    { length: last + 1 },
    (_, step) => length * ((length + stroke) / length) ** (step / last) - length,
  ),
} as const satisfies Sheet;

export const extended = (pulled: number) => reaching(sheet, length, pulled);
/** The height that stays in place when a stage is drawn longer. */
export const foot = project(0, bottom).y;
