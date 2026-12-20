import { expect, it } from 'vitest';

import { fingerprints, savedFingerprints } from './fingerprints.ts';

it('preview pictures match what they are drawn from', async () => {
  expect(
    await savedFingerprints(),
    'Preview pictures are out of date. Redraw them: pnpm --filter @geliospace/web og',
  ).toEqual(await fingerprints());
});
