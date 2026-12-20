// Puts the rendered pictures on the rough body, each from where its camera stood.

export const vertex = `#version 300 es
uniform vec3 eye, across, downwards, forwards;
uniform vec4 seen; // the part of the photo on the screen: left, top, width, height
uniform vec2 centre;
uniform float focal;
in vec3 corner;
out vec3 at;
void main() {
  at = corner;
  vec3 way = corner - eye;
  float depth = dot(way, forwards);
  vec2 place = centre * depth + focal * vec2(dot(way, across), dot(way, downwards));
  vec2 part = (place - seen.xy * depth) / seen.zw;
  // Between half a metre and ten metres from the camera.
  gl_Position = vec4(part.x * 2.0 - depth, depth - part.y * 2.0, depth * 1.10526 - 1.05263, depth);
}`;

export const fragment = `#version 300 es
precision highp float;
struct View { vec3 eye, across, downwards, forwards; vec4 window; };
uniform View views[2];
uniform sampler2D first, second;
uniform float towardsSecond;
uniform vec2 centre;
uniform float focal;
in vec3 at;
out vec4 colour;
vec2 placeIn(View view) {
  vec3 way = at - view.eye;
  vec2 place = centre + focal * vec2(dot(way, view.across), dot(way, view.downwards)) / dot(way, view.forwards);
  return (place - view.window.xy) / view.window.zw;
}
void main() {
  vec4 both = mix(texture(first, placeIn(views[0])), texture(second, placeIn(views[1])), towardsSecond);
  float cover = smoothstep(0.1, 0.7, both.a);
  if (cover < 0.04) discard;
  colour = vec4(both.rgb / both.a, 1) * cover;
}`;
