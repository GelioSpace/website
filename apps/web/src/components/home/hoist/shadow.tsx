import { project, type Place } from './camera';
import type { Hoist } from './physics';

/**
 * The shadow of the block and the hook on the wall. The floor under them is below the edge of the
 * photo. With so many bulbs about, a shadow is soft and shows only close to the wall.
 */
const wall = -2.25;
/** Metres from the wall at which little more than a third of the darkness is left. */
const fades = 0.8;
const darkest = 0.8;
/** The bulbs hang above and to the left, so the shadow falls this far down and right per metre. */
const falls = { side: 0.45, down: 0.35 };

/** Half the width and height of the things themselves, metres. */
const shapes = [
  { of: 'block', width: 0.15, height: 0.22 },
  { of: 'hook', width: 0.09, height: 0.12 },
] as const;

export function Shadow() {
  return (
    <g data-part="shadow">
      <radialGradient id="hoist-shadow">
        <stop offset="0" stopColor="#1c150d" />
        <stop offset="0.45" stopColor="#1c150d" stopOpacity="0.65" />
        <stop offset="0.75" stopColor="#1c150d" stopOpacity="0.18" />
        <stop offset="1" stopColor="#1c150d" stopOpacity="0" />
      </radialGradient>
      {shapes.map(({ of }) => (
        <ellipse key={of} fill="url(#hoist-shadow)" />
      ))}
    </g>
  );
}

function onWall({ along, side, down }: Place) {
  const gap = along - wall;
  return {
    gap,
    place: { along: wall, side: side + gap * falls.side, down: down + gap * falls.down },
  };
}

export function drawShadow(group: Element, hoist: Hoist): void {
  const ellipses = group.querySelectorAll('ellipse');
  for (const [index, { of, width, height }] of shapes.entries()) {
    const { gap, place } = onWall(hoist[of]);
    const centre = project(place);
    const below = project({ ...place, down: place.down + 1 });
    const metre = Math.hypot(below.x - centre.x, below.y - centre.y);
    const turn = (Math.atan2(below.y - centre.y, below.x - centre.x) * 180) / Math.PI - 90;
    const soft = 0.04 + gap * 0.13;
    const ellipse = ellipses[index];
    ellipse?.setAttribute('rx', ((width + soft) * metre).toFixed(1));
    ellipse?.setAttribute('ry', ((height + soft) * metre).toFixed(1));
    ellipse?.setAttribute('opacity', (darkest * Math.exp(-gap / fades)).toFixed(3));
    ellipse?.setAttribute(
      'transform',
      `translate(${centre.x.toFixed(1)} ${centre.y.toFixed(1)}) rotate(${turn.toFixed(1)})`,
    );
  }
}
