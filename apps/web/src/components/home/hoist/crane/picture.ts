import { photo } from '../camera';
import { craneView, craneViews } from '../layers';
import { onRevival, setUp, wipe } from '../webgl';

import { between, focal, poseAt, renderedAt, windowOf, type Pose, type Window } from './pose';
import { fragment, vertex } from './shaders';
import { shape } from './shape';

const corners = shape();
const views = renderedAt.map((trolley) => {
  const pose = poseAt(trolley);
  return { pose, window: windowOf(pose) };
});

/** Draws the hoist itself, as it is seen from below wherever it is on the beam. */
export class CranePicture {
  readonly #gl: WebGL2RenderingContext;
  #uniform: (name: string) => WebGLUniformLocation | null = () => null;
  #textures: WebGLTexture[] = [];
  #redraw: () => void = () => undefined;

  private constructor(gl: WebGL2RenderingContext) {
    this.#gl = gl;
    this.#prepare();
    onRevival(gl, () => {
      this.#prepare();
      this.#redraw();
    });
  }

  /** Nothing if the browser has no WebGL 2: the hook works without it too. */
  static on(canvas: HTMLCanvasElement): CranePicture | undefined {
    const gl = canvas.getContext('webgl2');
    return gl === null ? undefined : new CranePicture(gl);
  }

  #prepare(): void {
    const gl = this.#gl;
    const program = setUp(gl, { vertex, fragment }, [['corner', 3]]);
    this.#uniform = (name) => gl.getUniformLocation(program, name);
    gl.bufferData(gl.ARRAY_BUFFER, corners, gl.STATIC_DRAW);
    gl.enable(gl.DEPTH_TEST);
    this.#textures = craneViews.map(({ src }) => {
      const texture = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, craneView(src));
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      return texture;
    });
    gl.uniform1i(this.#uniform('first'), 0);
    gl.uniform1i(this.#uniform('second'), 1);
    gl.uniform1f(this.#uniform('focal'), focal);
    gl.uniform2f(this.#uniform('centre'), photo.width / 2, photo.height / 2);
  }

  draw(trolley: number, seen: Window): void {
    this.#redraw = () => {
      this.draw(trolley, seen);
    };
    const gl = this.#gl;
    wipe(gl);
    this.#pose('', poseAt(trolley));
    gl.uniform4f(this.#uniform('seen'), seen.x, seen.y, seen.width, seen.height);
    const { index, part } = between(trolley);
    gl.uniform1f(this.#uniform('towardsSecond'), part);
    for (const unit of [0, 1]) {
      const view = views[index + unit];
      const texture = this.#textures[index + unit];
      if (view === undefined || texture === undefined) throw new Error('A view is missing');
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      const name = `views[${String(unit)}].`;
      this.#pose(name, view.pose);
      const { x, y, width, height } = view.window;
      gl.uniform4f(this.#uniform(`${name}window`), x, y, width, height);
    }
    gl.drawArrays(gl.TRIANGLES, 0, corners.length / 3);
  }

  #pose(prefix: string, pose: Pose): void {
    for (const name of ['eye', 'across', 'downwards', 'forwards'] as const) {
      this.#gl.uniform3fv(this.#uniform(prefix + name), pose[name]);
    }
  }
}
