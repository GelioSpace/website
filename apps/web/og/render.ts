// Draws the link preview pictures and the icons with the fonts and colours of the site.
// Needs Google Chrome: pnpm --filter @geliospace/web og
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

import { chromium } from 'playwright-core';

import { fingerprints, saveFingerprints } from './fingerprints.ts';
import { pictures } from './pictures.ts';

const source = path.join(import.meta.dirname, '../src');

const scratch = await mkdtemp(path.join(tmpdir(), 'geliospace-og-'));
const browser = await chromium.launch({ channel: 'chrome' });
try {
  const page = await browser.newPage();
  for (const { file, html, size } of pictures) {
    // A real file, because a page without an address may not load local fonts and photos.
    const draft = path.join(scratch, 'draft.html');
    await writeFile(draft, html);
    await page.setViewportSize(size);
    await page.goto(pathToFileURL(draft).href);
    await page.evaluate(() => document.fonts.ready);

    const target = path.join(source, file);
    await mkdir(path.dirname(target), { recursive: true });
    await page.screenshot(
      file.endsWith('.jpg')
        ? { path: target, type: 'jpeg', quality: 88 }
        : { path: target, type: 'png' },
    );
    process.stdout.write(`${file}\n`);
  }
} finally {
  await browser.close();
  await rm(scratch, { recursive: true });
}

// Last, so that an interrupted run still counts as stale.
await saveFingerprints(await fingerprints());
