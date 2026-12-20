// Builds the walking map from OpenStreetMap data: pnpm --filter @geliospace/web route
// The map is committed, so the site asks no map service for anything.
import { writeFile } from 'node:fs/promises';
import path from 'node:path';

import { coordinates } from '@geliospace/space';
import * as z from 'zod';

import { Graph, length, type Point } from './graph.ts';

const target = path.join(import.meta.dirname, '../src/components/home/directions/map/data.json');

/** South, west, north, east: the hangar in one corner, the metro in the other. */
const area = [40.1451, 44.4766, 40.1517, 44.4848] as const;

const metro: Point = [40.150785, 44.483484];
/** Off Manandyan Street, right before building 37. */
const turn: Point = [40.14868, 44.478774];
/** Two driveways; the right-hand one leads to the gate. */
const fork: Point = [40.147244, 44.47948];
const gate: Point = [40.146765, 44.479631];
const door: Point = [40.145957, 44.479162];
/** OpenStreetMap has the building but not its number. */
const building37: Point = [40.148447, 44.478617];

const waySchema = z.object({
  tags: z.record(z.string(), z.string()),
  geometry: z.array(z.object({ lat: z.number(), lon: z.number() })),
});
const answerSchema = z.object({ elements: z.array(waySchema) });

type Way = z.infer<typeof waySchema>;

async function download(): Promise<Way[]> {
  const box = area.join(',');
  const query = `[out:json][timeout:40];(way[highway](${box});way[building](${box}););out tags geom;`;
  const response = await fetch('https://overpass-api.de/api/interpreter', {
    method: 'POST',
    headers: { 'User-Agent': 'walking-map-script' },
    body: new URLSearchParams({ data: query }),
    signal: AbortSignal.timeout(60_000),
  });
  if (!response.ok) throw new Error(`Overpass answered ${response.status}`);
  const { elements } = answerSchema.parse(await response.json());
  if (elements.length === 0) throw new Error('Overpass returned no streets or buildings');
  return elements;
}

const pointsOf = (way: Way): Point[] => way.geometry.map(({ lat, lon }) => [lat, lon]);

/** Ray casting: is the place inside the outline? */
function contains(outline: readonly Point[], [latitude, longitude]: Point): boolean {
  let inside = false;
  outline.forEach((a, index) => {
    const b = outline.at(index - 1);
    if (!b || a[0] > latitude === b[0] > latitude) return;
    if (longitude < ((b[1] - a[1]) * (latitude - a[0])) / (b[0] - a[0]) + a[1]) inside = !inside;
  });
  return inside;
}

function single(outlines: readonly Point[][], place: Point): Point[] {
  const found = outlines.filter((outline) => contains(outline, place));
  const [only] = found;
  if (!only || found.length > 1) {
    throw new Error(`Expected one building at ${place.join(', ')}, found ${found.length}`);
  }
  return only;
}

/** Flat and rounded to about 10 cm, to keep the file small. */
const pack = (points: readonly Point[]) => points.flat().map((n) => Number(n.toFixed(6)));

const ways = await download();
const buildings = ways.filter(({ tags }) => tags['building']).map(pointsOf);
const paths = ways.filter(({ tags }) => tags['highway']);
const roads = (kinds: RegExp) =>
  paths.filter(({ tags }) => kinds.test(tags['highway'] ?? '') && !tags['tunnel']).map(pointsOf);

const graph = new Graph(paths.map(pointsOf));
const stops = [metro, turn, fork, gate, door].map((place) => graph.nearest(place));
const steps = stops.slice(1).map((stop, index) => {
  const start = stops[index];
  if (!start) throw new Error(`Step ${index} has no start`);
  return graph.shortest(start, stop);
});

const hangar = single(buildings, [coordinates.latitude, coordinates.longitude]);
const corner = single(buildings, building37);

await writeFile(
  target,
  JSON.stringify({
    streets: roads(/^(primary|secondary|tertiary|residential|unclassified)/).map(pack),
    driveways: roads(/^service$/).map(pack),
    buildings: buildings.filter((outline) => outline !== hangar && outline !== corner).map(pack),
    building37: pack(corner),
    hangar: pack(hangar),
    steps: steps.map(pack),
  }),
);

process.stdout.write(`${Math.round(steps.map(length).reduce((a, b) => a + b, 0))} m on foot\n`);
