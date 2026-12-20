/**
 * Where each photo was taken, in metres of walking left to the hangar. Worked out from the time in
 * the video and an even pace, so good to several metres. `step` is the step of the route it is on,
 * `heading` where the camera looked, in degrees from north, judged by what is in the picture.
 */
export const shots = [
  { id: 'gate', step: 2, left: 130, heading: 170 },
  { id: 'shed', step: 3, left: 108, heading: 195 },
  { id: 'wall', step: 3, left: 80, heading: 228 },
  { id: 'trailer', step: 3, left: 63, heading: 225 },
  { id: 'yard', step: 3, left: 36, heading: 190 },
  { id: 'door', step: 3, left: 6, heading: 215 },
] as const;

/** Before this the person is still on the street side and no photo can help. */
const startsWithin = 170;
/** The next photo comes a little early: it shows what to do next. */
const early = 8;

/** The photo for a person with so many metres left to walk. */
export function shotFor(left: number): number | undefined {
  if (left > startsWithin) return undefined;
  const passed = shots.findLastIndex((shot) => shot.left >= left - early);
  return Math.max(0, passed);
}
