// Renders a picture with a path tracer written as a shader: adds up many noisy pictures of the scene.
import { readFile, writeFile } from 'node:fs/promises';

import { chromium } from 'playwright-core';

interface Job {
  /** Size of the picture before it is multiplied by `detail`. */
  width: number;
  height: number;
  detail: number;
  samples: number;
  exposure: number;
  /** Of the WebP file, from 0 to 1. */
  quality?: number;
  /** Settings of the scene. */
  uniforms: Record<string, readonly number[]>;
  /** If set, everything but these circles is left out. */
  only?: readonly { x: number; y: number; radius: number }[];
}

/** Renders the pictures one after another. The scene is the files joined together. `SAMPLES=20` makes a quick draft. */
export async function render(
  scene: readonly string[],
  pictures: readonly (Job & { file: string })[],
): Promise<void> {
  const source = (await Promise.all(scene.map((file) => readFile(file, 'utf8')))).join('\n');
  const samples = process.env['SAMPLES'];
  const browser = await chromium.launch({
    channel: 'chrome',
    args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'],
  });
  try {
    const page = await browser.newPage();
    for (const { file, ...job } of pictures) {
      const webp = await page.evaluate(trace, {
        ...job,
        samples: samples === undefined ? job.samples : Number(samples),
        width: Math.round(job.width * job.detail),
        height: Math.round(job.height * job.detail),
        scene: source,
      });
      await writeFile(file, Buffer.from(webp, 'base64'));
      process.stdout.write(`${file}\n`);
    }
  } finally {
    await browser.close();
  }
}

/** Runs in the page, so it can use nothing from outside. */
async function trace({
  scene,
  width,
  height,
  detail,
  samples,
  exposure,
  quality = 0.86,
  uniforms,
  only,
}: Job & { scene: string }): Promise<string> {
  const gl = new OffscreenCanvas(width, height).getContext('webgl2');
  if (gl === null || gl.getExtension('EXT_color_buffer_float') === null) {
    throw new Error('Chrome cannot render into floating point textures here');
  }
  const program = gl.createProgram();
  const wholePicture = `#version 300 es
    void main() {
      gl_Position = vec4(vec2((gl_VertexID << 1) & 2, gl_VertexID & 2) * 2.0 - 1.0, 0, 1);
    }`;
  for (const [kind, source] of [
    [gl.VERTEX_SHADER, wholePicture],
    [gl.FRAGMENT_SHADER, scene],
  ] as const) {
    const shader = gl.createShader(kind);
    if (shader === null) throw new Error('No shader');
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (gl.getShaderParameter(shader, gl.COMPILE_STATUS) !== true) {
      throw new Error(gl.getShaderInfoLog(shader) ?? 'The shader does not compile');
    }
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  gl.useProgram(program);

  const sheets = [0, 1].map(() => {
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, width, height);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    const frame = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
    return { texture, frame };
  });
  gl.viewport(0, 0, width, height);
  gl.enable(gl.SCISSOR_TEST);
  gl.uniform2f(gl.getUniformLocation(program, 'size'), width, height);
  for (const [name, value] of Object.entries(uniforms)) {
    const place = gl.getUniformLocation(program, name);
    if (value.length === 3) gl.uniform3fv(place, value);
    else if (value.length === 4) gl.uniform4fv(place, value);
    else gl.uniform1fv(place, value);
  }

  // In strips, or the system takes a long frame for a hung one.
  const strips = 8;
  const sums = new Float32Array(width * height * 4);
  for (let sample = 0; sample < samples; sample += 1) {
    gl.uniform1i(gl.getUniformLocation(program, 'frame'), sample);
    gl.bindTexture(gl.TEXTURE_2D, sheets[sample % 2]?.texture ?? null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, sheets[(sample + 1) % 2]?.frame ?? null);
    for (let strip = 0; strip < strips; strip += 1) {
      gl.scissor(0, Math.floor((height * strip) / strips), width, Math.ceil(height / strips) + 1);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.flush();
    }
    if (sample % 4 === 3) {
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.FLOAT, sums);
      await new Promise((done) => setTimeout(done));
    }
  }
  gl.readPixels(0, 0, width, height, gl.RGBA, gl.FLOAT, sums);

  const developed = new ImageData(width, height);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const from = ((height - 1 - y) * width + x) * 4;
      const to = (y * width + x) * 4;
      const hits = sums[from + 3] ?? 0;
      for (const channel of [0, 1, 2]) {
        const light = (exposure * (sums[from + channel] ?? 0)) / Math.max(hits, 1);
        const exposed = Math.min(1, (1.28 * light * (1 + light / 9)) / (1 + 0.55 * light));
        developed.data[to + channel] =
          255 * (exposed <= 0.0031308 ? 12.92 * exposed : 1.055 * exposed ** (1 / 2.4) - 0.055);
      }
      const shown = Math.max(
        ...(only ?? [{ x: 0, y: 0, radius: Infinity }]).map((circle) =>
          Math.min(
            1,
            circle.radius + 0.5 - Math.hypot(x / detail - circle.x, y / detail - circle.y),
          ),
        ),
      );
      developed.data[to + 3] = (255 * hits * Math.max(0, shown)) / samples;
    }
  }
  const canvas = new OffscreenCanvas(width, height);
  canvas.getContext('2d')?.putImageData(developed, 0, 0);
  const blob = await canvas.convertToBlob({ type: 'image/webp', quality });
  let bytes = '';
  for (const byte of new Uint8Array(await blob.arrayBuffer())) bytes += String.fromCharCode(byte);
  return btoa(bytes);
}
