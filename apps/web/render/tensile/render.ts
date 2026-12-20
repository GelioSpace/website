// Renders the pictures of the 404 page: what stands still in the tensile machine, what goes up, the
// bellows between them and the number the machine tears. Takes a few minutes. Needs a Mac with Google
// Chrome: pnpm --filter @geliospace/web tensile [machine|frame|bellows|specimen]
import path from 'node:path';

import * as bellows from '../../src/components/tensile/bellows.ts';
import { camera, jaws, unit, view } from '../../src/components/tensile/machine.ts';
import type { Sheet } from '../../src/components/tensile/sheet.ts';
import * as specimen from '../../src/components/tensile/specimen.ts';
import { render } from '../tracer.ts';

const target = path.join(import.meta.dirname, '../../src/images/tensile');
const settings = { detail: 0.56, samples: 420, exposure: 1.15 };

const part = (number: number) => ({
  files: ['light', 'machine'],
  width: view.width * unit,
  height: view.height * unit,
  uniforms: { seen: [view.left, view.top, view.width, view.height], part: [number] },
});

const stages = (
  name: string,
  { columns, rows, tile, poses }: Sheet,
  uniforms: Record<string, readonly number[]>,
) => ({
  files: ['light', 'sheet', name],
  width: tile.width * unit * columns,
  height: tile.height * unit * rows,
  quality: 0.7,
  uniforms: {
    seen: [tile.left, tile.top, tile.width, tile.height],
    sheet: [columns, rows, poses.length],
    poses,
    ...uniforms,
  },
});

const pictures = {
  machine: part(0),
  frame: part(1),
  bellows: stages('bellows', bellows.sheet, { ends: [...bellows.ends, 0, 0] }),
  specimen: stages('specimen', specimen.sheet, {
    steel: specimen.steel,
    hold: [jaws.lower, jaws.upper, specimen.held],
  }),
};

const only = process.argv[2];
if (only !== undefined && !(only in pictures)) throw new Error(`No picture called ${only}`);

for (const [name, { files, uniforms, ...size }] of Object.entries(pictures)) {
  if (only !== undefined && only !== name) continue;
  await render(
    files.map((file) => path.join(import.meta.dirname, `${file}.glsl`)),
    [
      {
        ...settings,
        ...size,
        file: path.join(target, `${name}.webp`),
        uniforms: { ...camera, ...uniforms },
      },
    ],
  );
}
