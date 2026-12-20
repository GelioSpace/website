// The cable is drawn as a flat strip that always faces the camera. What makes it round is the light:
// every pixel gets the direction in which a real tube would face there.

export const vertex = `#version 300 es
uniform vec4 seen;  // the part of the photo on the screen: left, top, width, height
in vec2 spot;       // pixels of the photo
in float across;    // -1 at one edge, 1 at the other
in vec3 side;       // where the edge at 1 faces
in vec3 front;      // where the middle faces
in float radius;    // pixels of the screen
in float along;     // metres
out float vAcross, vRadius, vAlong;
out vec3 vSide, vFront;
void main() {
  vAcross = across; vRadius = radius; vAlong = along; vSide = side; vFront = front;
  gl_Position = vec4((spot - seen.xy) / seen.zw * vec2(2, -2) + vec2(-1, 1), 0, 1);
}`;

// The lamps are those of the rendered remote, see remote/scene.glsl.
export const fragment = `#version 300 es
precision highp float;
in float vAcross, vRadius, vAlong;
in vec3 vSide, vFront;
out vec4 colour;
const vec3 lamps[6] = vec3[6](
  vec3(-.62, .62, .5), vec3(-.85, .42, .35), vec3(-.2, .9, .45),
  vec3(.75, .55, .42), vec3(.95, .2, .12), vec3(.25, .75, .7));
const float power[6] = float[6](1.0, .5, .7, .75, .45, .35);
float grain(float x) {
  float i = floor(x), f = fract(x);
  return mix(fract(sin(i * 12.9898) * 43758.5453), fract(sin((i + 1.0) * 12.9898) * 43758.5453), f * f * (3.0 - 2.0 * f));
}
void main() {
  // The strip is a pixel wider than the cable, for a soft edge.
  float t = vAcross * (vRadius + 1.0) / vRadius;
  float cover = clamp((1.0 - abs(t)) * vRadius + 0.5, 0.0, 1.0);
  float u = clamp(t, -1.0, 1.0);
  vec3 n = normalize(normalize(vSide) * u + normalize(vFront) * sqrt(1.0 - u * u));
  vec3 eye = normalize(vFront);
  float worn = grain(vAlong * 23.0) * 0.5 + grain(vAlong * 90.0) * 0.5;
  vec3 rubber = vec3(.0125, .0112, .0102) * (0.85 + 0.4 * worn);
  float sky = 0.5 + 0.5 * n.y;
  vec3 light = rubber * mix(vec3(.45, .38, .3), vec3(1.5, 1.4, 1.25), sky);
  for (int i = 0; i < 6; i++) {
    vec3 lamp = normalize(lamps[i]);
    vec3 tint = i < 3 ? vec3(1, .86, .66) : vec3(.95, .98, 1);
    float shine = pow(max(dot(n, normalize(lamp + eye)), 0.0), 30.0);
    light += tint * power[i] * (rubber * 1.6 * max(dot(n, lamp), 0.0) + 0.05 * (0.8 + 0.4 * worn) * shine);
  }
  // Rubber seen at a low angle reflects the walls.
  light += vec3(.035, .031, .026) * pow(1.0 - max(dot(n, eye), 0.0), 3.0);
  colour = vec4(pow(light, vec3(1.0 / 2.2)), 1) * cover;
}`;
