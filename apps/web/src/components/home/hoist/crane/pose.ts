// Where the camera is for the model of the hoist. The model counts in metres: x along the beam towards
// the camera, y up, z to the right, from the far end of the drum and its axis.
import {
  depthWhere,
  photo,
  placeAt,
  project,
  type Place,
  type Point,
  type Vector,
} from '../camera.ts';

/** The axis of the drum, as it fits the photo: a little to the left of the ropes and above them. */
const axis = { side: -0.04, down: -0.12 };
export const focal = depthWhere(1);

/**
 * The beam, by its edges in the photo: the underside of its lower flange is at `bottom`, the upper
 * flange rests at `top`, and its middle is a little to the left of the axis of the drum.
 */
export const beam = { side: -0.048, half: 0.061, bottom: 0.3, top: 0.58 };

/** End of the bar that holds the cable of the remote clear of the ropes. */
export const bracket: Vector = [0.36, 0.1, -0.72];

/** The same end in the hangar. */
export function bracketAt(trolley: number): Place {
  return inHangar(bracket, trolley);
}

/** Where in the photo a point of the model was seen. */
export function seenInPhoto(point: Vector): Point {
  return project(inHangar(point, 0));
}

function inHangar([x, y, z]: Vector, trolley: number): Place {
  return { along: x + trolley, side: z + axis.side, down: axis.down - y };
}

export interface Pose {
  eye: Vector;
  across: Vector;
  downwards: Vector;
  forwards: Vector;
}

/** The camera as seen from a hoist that has gone so many metres from where it was photographed. */
export function poseAt(trolley: number): Pose {
  const centre = { x: photo.width / 2, y: photo.height / 2 };
  const model = ({ along, side, down }: Place): Vector => [
    along - trolley,
    axis.down - down,
    side - axis.side,
  ];
  const eye = model(placeAt(centre, 0));
  const ahead = model(placeAt(centre, 1));
  const aside = model(placeAt({ x: centre.x + focal, y: centre.y }, 1));
  const below = model(placeAt({ x: centre.x, y: centre.y + focal }, 1));
  return {
    eye,
    forwards: minus(ahead, eye),
    across: minus(aside, ahead),
    downwards: minus(below, ahead),
  };
}

export interface Window {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** The part of the photo where the hoist is seen, or would be if the photo were larger. */
export function windowOf({ eye, across, downwards, forwards }: Pose): Window {
  const corners: Vector[] = [bracket];
  for (const x of [-0.24, 1.03]) {
    for (const y of [-0.21, 0.53]) for (const z of [-0.45, 0.21]) corners.push([x, y, z]);
  }
  const seen = corners.map((corner) => {
    const way = minus(corner, eye);
    const depth = dot(way, forwards);
    return {
      x: photo.width / 2 + (focal * dot(way, across)) / depth,
      y: photo.height / 2 + (focal * dot(way, downwards)) / depth,
    };
  });
  const [x, y] = [
    Math.floor(Math.min(...seen.map((point) => point.x))) - 6,
    Math.floor(Math.min(...seen.map((point) => point.y))) - 6,
  ];
  return {
    x,
    y,
    width: Math.ceil(Math.max(...seen.map((point) => point.x))) + 6 - x,
    height: Math.ceil(Math.max(...seen.map((point) => point.y))) + 6 - y,
  };
}

/**
 * Places of the trolley for which there is a rendered picture. Nearer to the camera only the far end
 * of the hoist is still in the photo, and the last picture serves for it.
 */
export const renderedAt = [-1.75, -1.25, -0.75, -0.3, 0.1, 0.5] as const;

/** The two rendered places the trolley is between, and how near it is to the second one. */
export function between(trolley: number): { index: number; part: number } {
  const last = renderedAt.length - 2;
  const after = renderedAt.findIndex((place) => place > trolley);
  const index = after === -1 ? last : Math.min(last, Math.max(0, after - 1));
  const [from, to] = [renderedAt[index], renderedAt[index + 1]];
  if (from === undefined || to === undefined) throw new Error('No views of the hoist');
  return { index, part: Math.min(1, Math.max(0, (trolley - from) / (to - from))) };
}

function minus(a: Vector, b: Vector): Vector {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}

function dot(a: Vector, b: Vector): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}
