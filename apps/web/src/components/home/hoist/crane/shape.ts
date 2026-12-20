// A rough body of the hoist for its rendered pictures to lie on. Every part is a little larger than
// the real one: the picture cuts it to shape. Sizes are those of render/crane/scene.glsl.
import type { Vector } from '../camera';

import { beam } from './pose';

const sides = 28;

export function shape(): Float32Array<ArrayBuffer> {
  const corners: Vector[] = [
    // From the gearbox over the drum to the motor with its fan.
    ...tube([-0.23, 0, 0], [-0.07, 0, 0], 0.14),
    ...tube([-0.095, 0, 0], [-0.04, 0, 0], 0.196),
    ...tube([-0.05, 0, 0], [0.72, 0, 0], 0.181),
    ...tube([0.685, 0, 0], [0.755, 0, 0], 0.196),
    ...tube([0.73, 0, 0], [0.93, 0, 0], 0.17),
    ...tube([0.91, 0, 0], [1.01, 0, 0], 0.172),
    ...block([0.83, -0.1, -0.13], [0.075, 0.055, 0.05]),
    // The cabinet, what holds it, its cables, the bar for the cable of the remote.
    ...block([0.36, 0.07, -0.285], [0.282, 0.147, 0.075]),
    ...block([0.19, 0.08, -0.2], [0.025, 0.035, 0.035]),
    ...block([0.53, 0.08, -0.2], [0.025, 0.035, 0.035]),
    ...tube([0.55, -0.06, -0.25], [0.83, -0.1, -0.17], 0.032),
    ...tube([0.2, -0.07, -0.28], [-0.06, -0.1, -0.15], 0.032),
    ...tube([0.36, 0.2, -0.3], [0.5, 0.36, -0.25], 0.014),
    ...tube([0.36, 0.1, -0.3], [0.36, 0.1, -0.735], 0.016),
    ...[0.06, 0.61].flatMap(trolley),
  ];
  return new Float32Array(corners.flat());
}

function trolley(x: number): Vector[] {
  const z = beam.side;
  return [
    ...block([x, 0.2, z], [0.074, 0.06, 0.125]),
    ...tube([x, 0.235, z - 0.15], [x, 0.235, z + 0.15], 0.024),
    ...block([x, 0.33, z - 0.125], [0.154, 0.089, 0.011]),
    ...block([x, 0.33, z + 0.125], [0.154, 0.089, 0.011]),
    ...tube([x, 0.37, z - 0.37], [x, 0.37, z - 0.13], 0.078),
    ...[x - 0.1, x + 0.1].flatMap((wheel) => [
      ...tube([wheel, 0.41, z - 0.158], [wheel, 0.41, z - 0.04], 0.113),
      ...tube([wheel, 0.41, z + 0.04], [wheel, 0.41, z + 0.158], 0.103),
    ]),
  ];
}

/** Triangles of a cylinder with both ends closed. */
function tube(from: Vector, to: Vector, radius: number): Vector[] {
  const way: Vector = [to[0] - from[0], to[1] - from[1], to[2] - from[2]];
  // Any two directions square to the way and to each other will do.
  const first = unit(cross(way, Math.abs(way[1]) > Math.abs(way[0]) ? [1, 0, 0] : [0, 1, 0]));
  const second = unit(cross(way, first));
  // The flat faces of a prism would lie inside the round part.
  const reach = radius / Math.cos(Math.PI / sides);
  const rim = (end: Vector, index: number): Vector => {
    const turn = (index / sides) * 2 * Math.PI;
    const [a, b] = [Math.cos(turn) * reach, Math.sin(turn) * reach];
    return [
      end[0] + first[0] * a + second[0] * b,
      end[1] + first[1] * a + second[1] * b,
      end[2] + first[2] * a + second[2] * b,
    ];
  };
  return Array.from({ length: sides }, (_, index): Vector[] => {
    const [a, b, c, d] = [
      rim(from, index),
      rim(from, index + 1),
      rim(to, index),
      rim(to, index + 1),
    ];
    return [a, b, c, c, b, d, from, a, b, to, c, d];
  }).flat();
}

function block([x, y, z]: Vector, [a, b, c]: Vector): Vector[] {
  const corner = (i: number, j: number, k: number): Vector => [x + i * a, y + j * b, z + k * c];
  return [-1, 1].flatMap((end) => [
    ...face(corner(end, -1, -1), corner(end, 1, -1), corner(end, -1, 1), corner(end, 1, 1)),
    ...face(corner(-1, end, -1), corner(1, end, -1), corner(-1, end, 1), corner(1, end, 1)),
    ...face(corner(-1, -1, end), corner(1, -1, end), corner(-1, 1, end), corner(1, 1, end)),
  ]);
}

function face(a: Vector, b: Vector, c: Vector, d: Vector): Vector[] {
  return [a, b, c, c, b, d];
}

function cross(a: Vector, b: Vector): Vector {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}

function unit(vector: Vector): Vector {
  const length = Math.hypot(...vector);
  return [vector[0] / length, vector[1] / length, vector[2] / length];
}
