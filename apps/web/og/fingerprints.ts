import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

import { pictures } from './pictures.ts';

const saved = new URL('./fingerprints.json', import.meta.url);

/** What each picture is drawn from, by file. Where the repository is checked out does not matter. */
export async function fingerprints(): Promise<Record<string, string>> {
  return Object.fromEntries(
    await Promise.all(
      pictures.map(async ({ file, html, size }) => [file, await fingerprint(html, size)] as const),
    ),
  );
}

async function fingerprint(html: string, size: object): Promise<string> {
  const hash = createHash('sha256').update(JSON.stringify(size));
  const localFiles = /file:\/\/[^"')]+/g;

  hash.update(html.replace(localFiles, ''));
  for (const [url] of html.matchAll(localFiles)) {
    hash.update(await readFile(fileURLToPath(url)));
    // A stylesheet only names its font files, so the version of the package stands in for them.
    if (url.endsWith('.css')) hash.update(await readFile(new URL('./package.json', url)));
  }
  return hash.digest('hex');
}

export async function savedFingerprints(): Promise<unknown> {
  return JSON.parse(await readFile(saved, 'utf8'));
}

export async function saveFingerprints(current: Record<string, string>): Promise<void> {
  await writeFile(saved, `${JSON.stringify(current, null, 2)}\n`);
}
