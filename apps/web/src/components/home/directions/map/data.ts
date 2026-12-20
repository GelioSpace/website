import { name } from '@geliospace/space';
import type { LatLngTuple } from 'leaflet';

import data from './data.json';
import { metresBetween } from './progress';

/** The file keeps every line as one flat list: latitude, longitude, latitude... */
function unpack(flat: readonly number[]): LatLngTuple[] {
  const points: LatLngTuple[] = [];
  for (let i = 0; i < flat.length; i += 2) {
    const [latitude, longitude] = flat.slice(i, i + 2);
    if (latitude === undefined || longitude === undefined) {
      throw new Error('Map data has a point without a pair of coordinates');
    }
    points.push([latitude, longitude]);
  }
  return points;
}

/** A line through `to`, square to the way from `from`, reaching `reach` metres to each side. */
function across(from: LatLngTuple, to: LatLngTuple, reach: number): LatLngTuple[] {
  const shrink = Math.cos((to[0] * Math.PI) / 180);
  const north = to[0] - from[0];
  const east = (to[1] - from[1]) * shrink;
  const scale = reach / metresBetween(from, to);
  return [-scale, scale].map((side) => [to[0] + east * side, to[1] - (north * side) / shrink]);
}

export const streets = data.streets.map(unpack);
export const driveways = data.driveways.map(unpack);
export const buildings = data.buildings.map(unpack);
export const building37 = unpack(data.building37);
export const hangar = unpack(data.hangar);
export const steps = data.steps.map(unpack);

const gate = steps[2]?.at(-1);
const beforeGate = steps[2]?.at(-2);
if (!gate || !beforeGate) throw new Error('Map data has no step to the gate');

/** The gate itself: a bar across the driveway, reaching so many metres to each side. */
export const gateBar = (reach: number) => across(beforeGate, gate, reach);

/** Where the names stand. The side is the one free of the route. */
export const places = {
  metro: { at: [40.15098, 44.48325], side: 'top' },
  street: { at: [40.1493, 44.4815], side: 'right' },
  building: { at: [40.14805, 44.47838], side: 'center' },
  gate: { at: gate, side: 'right' },
  hangar: { at: [40.14589, 44.47908], side: 'bottom', name },
} as const satisfies Record<
  string,
  { at: LatLngTuple; side: 'left' | 'right' | 'top' | 'bottom' | 'center'; name?: string }
>;
