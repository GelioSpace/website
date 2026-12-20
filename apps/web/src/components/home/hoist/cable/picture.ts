import { fromCamera, projectVector, type Place, type Vector } from '../camera';
import type { Window } from '../crane/pose';
import { onRevival, setUp, strideOf, wipe } from '../webgl';

import { fragment, vertex } from './shaders';

/** Metres. */
const radius = 0.0056;
/** Steps in which every bead is rounded off. */
const steps = 5;
const attributes = [
  ['spot', 2],
  ['across', 1],
  ['side', 3],
  ['front', 3],
  ['radius', 1],
  ['along', 1],
] as const;
const stride = strideOf(attributes);

/** Draws the cable on a canvas that lies over the picture of the hangar. */
export class CablePicture {
  readonly #gl: WebGL2RenderingContext;
  #window: WebGLUniformLocation | null = null;
  /** Pixels of the canvas in a pixel of the photo. */
  #scale = 1;
  #redraw: () => void = () => undefined;

  private constructor(gl: WebGL2RenderingContext) {
    this.#gl = gl;
    this.#prepare();
    onRevival(gl, () => {
      this.#prepare();
      this.#redraw();
    });
  }

  /** Nothing if the browser has no WebGL 2: the hoist works without a visible cable too. */
  static on(canvas: HTMLCanvasElement): CablePicture | undefined {
    const gl = canvas.getContext('webgl2', { antialias: false });
    return gl === null ? undefined : new CablePicture(gl);
  }

  #prepare(): void {
    const gl = this.#gl;
    const program = setUp(gl, { vertex, fragment }, attributes);
    this.#window = gl.getUniformLocation(program, 'seen');
  }

  draw(places: readonly Place[], { x, y, width, height }: Window): void {
    const gl = this.#gl;
    this.#redraw = () => {
      this.draw(places, { x, y, width, height });
    };
    wipe(gl);
    this.#scale = gl.canvas.width / width;
    gl.uniform4f(this.#window, x, y, width, height);
    const strip = weave(round(places.map(fromCamera)), this.#scale);
    gl.bufferData(gl.ARRAY_BUFFER, strip, gl.DYNAMIC_DRAW);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, strip.length / stride);
  }
}

/** A smooth curve along the beads: a quadratic B-spline, which starts and ends in them. */
function round(beads: readonly Vector[]): Vector[] {
  const curve: Vector[] = [];
  for (const [index, bead] of beads.entries()) {
    const from = mix(beads[index - 1] ?? bead, bead, 0.5);
    const to = mix(bead, beads[index + 1] ?? bead, 0.5);
    for (let step = 0; step < steps; step += 1) {
      const part = step / steps;
      curve.push(mix(mix(from, bead, part), mix(bead, to, part), part));
    }
  }
  const last = beads.at(-1);
  if (last !== undefined) curve.push(last);
  return curve;
}

function weave(curve: readonly Vector[], scale: number): Float32Array<ArrayBuffer> {
  const strip = new Float32Array(curve.length * 2 * stride);
  let at = 0;
  // Counted from the remote, so that the wear of the rubber stays in its place there.
  let along = -curve.reduce(
    (sum, point, index) => sum + Math.hypot(...minus(point, curve[index - 1] ?? point)),
    0,
  );
  for (const [index, point] of curve.entries()) {
    const before = curve[index - 1] ?? point;
    const after = curve[index + 1] ?? point;
    along += Math.hypot(...minus(point, before));
    const seen = projectVector(point);
    // How wide it looks: the same point moved aside by the radius, parallel to the picture.
    const edge = projectVector([point[0] + radius, point[1], point[2]]);
    const onScreen = (edge.x - seen.x) * scale;
    const [a, b] = [projectVector(before), projectVector(after)];
    const length = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const normal = { x: -(b.y - a.y) / length, y: (b.x - a.x) / length };
    const tangent = unit(minus(after, before));
    const eye = unit([-point[0], -point[1], -point[2]]);
    // The part of the look back at the eye that is square to the cable.
    const slant = dot(eye, tangent);
    const front = unit([
      eye[0] - tangent[0] * slant,
      eye[1] - tangent[1] * slant,
      eye[2] - tangent[2] * slant,
    ]);
    let side = cross(tangent, front);
    if (side[0] * normal.x + side[1] * normal.y < 0) side = [-side[0], -side[1], -side[2]];
    for (const across of [-1, 1]) {
      const reach = (across * (onScreen + 1)) / scale;
      strip.set(
        [
          seen.x + normal.x * reach,
          seen.y + normal.y * reach,
          across,
          ...lit(side),
          ...lit(front),
          onScreen,
          along,
        ],
        at,
      );
      at += stride;
    }
  }
  return strip;
}

/** The lamps count up and towards the viewer, the camera down and away. */
function lit([x, y, z]: Vector): Vector {
  return [x, -y, -z];
}

function mix(a: Vector, b: Vector, part: number): Vector {
  return [a[0] + (b[0] - a[0]) * part, a[1] + (b[1] - a[1]) * part, a[2] + (b[2] - a[2]) * part];
}

function minus(a: Vector, b: Vector): Vector {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}

function dot(a: Vector, b: Vector): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

function cross(a: Vector, b: Vector): Vector {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}

function unit(vector: Vector): Vector {
  const length = Math.hypot(...vector) || 1;
  return [vector[0] / length, vector[1] / length, vector[2] / length];
}
