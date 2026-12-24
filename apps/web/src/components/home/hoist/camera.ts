// The camera that took the photo, worked out from the straight lines in it: the beam and the ceiling
// slabs, the uprights, the long wall. They run in three directions at right angles, and the points
// where those vanish fix the focal length and the tilt. All pixels here are those of the full
// 1500 x 2000 picture, all distances are metres, with the camera held 1.6 m above the floor.
export const photo = { width: 1500, height: 2000 };

export interface Point {
  x: number;
  y: number;
}

/** Along the beam from where the hoist was photographed towards the camera, to the right, down. */
export interface Place {
  along: number;
  side: number;
  down: number;
}

/** To the right, down, into the picture: what the camera sees, in metres. */
export type Vector = [number, number, number];

const centre: Point = { x: photo.width / 2, y: photo.height / 2 };
/** Where the beam would end if it never ended. */
const beamVanishes: Point = { x: 52, y: 1350 };
const wallsVanish: Point = { x: 866, y: -832 };
const focal = Math.sqrt(
  -(
    (beamVanishes.x - centre.x) * (wallsVanish.x - centre.x) +
    (beamVanishes.y - centre.y) * (wallsVanish.y - centre.y)
  ),
);

/**
 * Where the ropes leave the hoist in the photo, and how far above the camera that is: just under the
 * beam, which meets the wall 3.4 m above the camera. The floor is then 4.8 m below the hoist and the
 * wall 2.25 m away from it.
 */
const ropesStart: Point = { x: 631, y: 367 };
const ropesStartAbove = 3.2;

const towardsWall = normalize(ray(beamVanishes));
const up = normalize(ray(wallsVanish));
const right: Vector = [
  towardsWall[1] * up[2] - towardsWall[2] * up[1],
  towardsWall[2] * up[0] - towardsWall[0] * up[2],
  towardsWall[0] * up[1] - towardsWall[1] * up[0],
];
const start = scale(ray(ropesStart), ropesStartAbove / dot(ray(ropesStart), up));

export interface Projection extends Point {
  /** How much bigger a thing looks here than at the place where the ropes start. */
  size: number;
}

/** Nothing nearer to the camera than this can be drawn. */
const nearest = 0.2;

/** A place as the camera sees it. */
export function fromCamera({ along, side, down }: Place): Vector {
  const component = (axis: number) =>
    at(start, axis) - along * at(towardsWall, axis) + side * at(right, axis) - down * at(up, axis);
  return [component(0), component(1), component(2)];
}

/** Where in the photo a place is seen. */
export function project(place: Place): Projection {
  return projectVector(fromCamera(place));
}

export function projectVector([x, y, z]: Vector): Projection {
  const depth = Math.max(nearest, z);
  return {
    x: (x / depth) * focal + centre.x,
    y: (y / depth) * focal + centre.y,
    size: start[2] / depth,
  };
}

/** The place seen at this point of the photo, so many metres into the picture, or beside it. */
export function placeAt(point: Point, depth: number, moved: Vector = [0, 0, 0]): Place {
  const [seenX, seenY, seenZ] = scale(ray(point), depth);
  const [x, y, z] = [seenX + moved[0], seenY + moved[1], seenZ + moved[2]];
  const away: Vector = [x - start[0], y - start[1], z - start[2]];
  return { along: -dot(away, towardsWall), side: dot(away, right), down: -dot(away, up) };
}

/** How far away a thing is if a pixel of the photo shows so many metres of it. */
export function depthWhere(metresPerPixel: number): number {
  return focal * metresPerPixel;
}

/** Where something at the ropes is seen once it has ridden along the beam. */
export function ride({ x, y }: Point, along: number): Point {
  const { size } = project({ along, side: 0, down: 0 });
  return {
    x: beamVanishes.x + (x - beamVanishes.x) * size,
    y: beamVanishes.y + (y - beamVanishes.y) * size,
  };
}

function ray({ x, y }: Point): Vector {
  return [(x - centre.x) / focal, (y - centre.y) / focal, 1];
}

function at(vector: Vector, axis: number): number {
  const value = vector[axis];
  if (value === undefined) throw new Error(`No axis ${String(axis)}`);
  return value;
}

function dot(a: Vector, b: Vector): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

function scale([x, y, z]: Vector, factor: number): Vector {
  return [x * factor, y * factor, z * factor];
}

function normalize(vector: Vector): Vector {
  return scale(vector, 1 / Math.sqrt(dot(vector, vector)));
}
