// What the pictures drawn with WebGL have in common.
type Attributes = readonly (readonly [name: string, size: number])[];

/** Makes the program current and tells it how the numbers of a vertex follow each other. */
export function setUp(
  gl: WebGL2RenderingContext,
  sources: { vertex: string; fragment: string },
  attributes: Attributes,
): WebGLProgram {
  const program = gl.createProgram();
  for (const [kind, source] of [
    [gl.VERTEX_SHADER, sources.vertex],
    [gl.FRAGMENT_SHADER, sources.fragment],
  ] as const) {
    const shader = gl.createShader(kind);
    // Happens only when the context is lost, and then everything is set up anew later.
    if (shader === null) return program;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (gl.getShaderParameter(shader, gl.COMPILE_STATUS) !== true && !gl.isContextLost()) {
      throw new Error(`A shader does not compile: ${gl.getShaderInfoLog(shader) ?? 'no reason'}`);
    }
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (gl.getProgramParameter(program, gl.LINK_STATUS) !== true && !gl.isContextLost()) {
    throw new Error(`Shaders do not fit: ${gl.getProgramInfoLog(program) ?? 'no reason'}`);
  }
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  const stride = strideOf(attributes);
  let offset = 0;
  for (const [name, size] of attributes) {
    const place = gl.getAttribLocation(program, name);
    gl.enableVertexAttribArray(place);
    gl.vertexAttribPointer(place, size, gl.FLOAT, false, stride * 4, offset * 4);
    offset += size;
  }
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  return program;
}

export function strideOf(attributes: Attributes): number {
  return attributes.reduce((sum, [, size]) => sum + size, 0);
}

/** Phones take the graphics away from pages in the background and give them back later. */
export function onRevival(gl: WebGL2RenderingContext, revive: () => void): void {
  gl.canvas.addEventListener('webglcontextlost', (event) => {
    event.preventDefault();
  });
  gl.canvas.addEventListener('webglcontextrestored', revive);
}

/** Gives the canvas as many pixels as it takes on the screen, and clears it. */
export function wipe(gl: WebGL2RenderingContext): void {
  const { canvas } = gl;
  if (canvas instanceof HTMLCanvasElement) {
    const detail = Math.min(devicePixelRatio, 2);
    const width = Math.round(canvas.clientWidth * detail);
    const height = Math.round(canvas.clientHeight * detail);
    // Setting the size is slow even when it stays the same.
    if (canvas.width !== width) canvas.width = width;
    if (canvas.height !== height) canvas.height = height;
  }
  gl.viewport(0, 0, canvas.width, canvas.height);
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
}
