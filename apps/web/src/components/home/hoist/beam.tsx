import { beam, seenInPhoto } from './crane/pose';

/** Metres along the beam: where the photographed one is lost in the haze, and above the camera. */
const part = { from: -1.6, to: 1.2 };

/**
 * The beam the hoist rides on. The far end of it is in the photo; nearer, the photographed hoist hid
 * it, so it is drawn here along the same line: the underside, and left of it the shaded upper flange.
 */
export function Beam() {
  const { side, half, bottom, top } = beam;
  const edge = (z: number, height: number): [Seen, Seen] => [
    seenInPhoto([part.from, height, z]),
    seenInPhoto([part.to, height, z]),
  ];
  const [left, right, upper] = [
    edge(side - half, bottom),
    edge(side + half, bottom),
    edge(side - half, top),
  ];
  const gradient = { x1: left[0].x, y1: left[0].y, x2: left[1].x, y2: left[1].y };
  return (
    <g filter="url(#beam-blur)">
      <linearGradient id="beam-paint" gradientUnits="userSpaceOnUse" {...gradient}>
        <stop offset="0" stopColor="#5a4d3f" stopOpacity="0" />
        <stop offset="0.12" stopColor="#5a4d3f" stopOpacity="0.45" />
        <stop offset="0.3" stopColor="#51463a" stopOpacity="0.9" />
        <stop offset="0.45" stopColor="#463d34" />
        <stop offset="1" stopColor="#38322c" />
      </linearGradient>
      <linearGradient id="beam-shade" gradientUnits="userSpaceOnUse" {...gradient}>
        <stop offset="0" stopColor="#332a22" stopOpacity="0" />
        <stop offset="0.12" stopColor="#332a22" stopOpacity="0.3" />
        <stop offset="0.3" stopColor="#302821" stopOpacity="0.85" />
        <stop offset="1" stopColor="#262220" />
      </linearGradient>
      <filter id="beam-blur">
        <feGaussianBlur stdDeviation="1" />
      </filter>
      <path d={strip(upper, right)} fill="url(#beam-shade)" />
      <path d={strip(left, right)} fill="url(#beam-paint)" />
    </g>
  );
}

type Seen = ReturnType<typeof seenInPhoto>;

function strip([a, b]: [Seen, Seen], [c, d]: [Seen, Seen]): string {
  return `M${[a, b, d, c].map(({ x, y }) => `${String(x)} ${String(y)}`).join('L')}Z`;
}
