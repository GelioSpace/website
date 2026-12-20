// Renders the pictures of the remote for the hoist game: as it is, and with every button held down.
// Takes a couple of minutes. Needs a Mac with Google Chrome: pnpm --filter @geliospace/web remote
import path from 'node:path';

import { buttons, picture } from '../../src/components/home/hoist/pendant/layout.ts';
import { render } from '../tracer.ts';

const target = path.join(import.meta.dirname, '../../src/images/hoist');
const settings = { ...picture, detail: 2.5, samples: 900, exposure: 1.12 };

await render(
  [path.join(import.meta.dirname, 'scene.glsl')],
  [
    { ...settings, file: path.join(target, 'remote.webp'), uniforms: { sunk: [0] } },
    {
      ...settings,
      file: path.join(target, 'remote-pressed.webp'),
      uniforms: { sunk: [0.8] },
      only: buttons,
    },
  ],
);
