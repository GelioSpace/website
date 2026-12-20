// Renders the hoist for the game from several places on the beam.
// Takes a few minutes. Needs a Mac with Google Chrome: pnpm --filter @geliospace/web crane
import path from 'node:path';

import {
  beam,
  bracket,
  focal,
  poseAt,
  renderedAt,
  windowOf,
} from '../../src/components/home/hoist/crane/pose.ts';
import { render } from '../tracer.ts';

const target = path.join(import.meta.dirname, '../../src/images/crane');

await render(
  [path.join(import.meta.dirname, 'scene.glsl')],
  renderedAt.map((trolley, index) => {
    const { eye, across, downwards, forwards } = poseAt(trolley);
    const { x, y, width, height } = windowOf({ eye, across, downwards, forwards });
    return {
      file: path.join(target, `${String(index)}.webp`),
      width,
      height,
      // The pictures from nearby are larger already.
      detail: trolley < -1 ? 1.6 : 1.2,
      samples: 220,
      exposure: 0.8,
      uniforms: {
        eye,
        across,
        downwards,
        forwards,
        seen: [x, y, width, height],
        focal: [focal],
        bracket,
        beamSide: [beam.side],
      },
    };
  }),
);
