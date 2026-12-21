import { chmodSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import { readSecret, requireSecret } from './secret.ts';

let folder: string;
const file = () => join(folder, 'token');

beforeEach(() => {
  folder = mkdtempSync(join(tmpdir(), 'secret-'));
  vi.stubEnv('TOKEN_FILE', file());
});
afterEach(() => {
  vi.unstubAllEnvs();
  rmSync(folder, { recursive: true });
});

it('reads the file without the line break an editor leaves', () => {
  writeFileSync(file(), 'abc\n');
  expect(readSecret('TOKEN')).toBe('abc');
});

it('takes the variable when there is no file', () => {
  vi.stubEnv('TOKEN', 'abc');
  expect(readSecret('TOKEN')).toBe('abc');
});

it('has nothing when neither is given, or the file is empty', () => {
  expect(readSecret('TOKEN')).toBeUndefined();
  writeFileSync(file(), '\n');
  expect(readSecret('TOKEN')).toBeUndefined();
});

it('refuses to choose between the file and the variable', () => {
  writeFileSync(file(), 'abc');
  vi.stubEnv('TOKEN', 'def');
  expect(() => readSecret('TOKEN')).toThrow('keep one');
});

it('says where the missing secret goes', () => {
  expect(() => requireSecret('TOKEN')).toThrow(`Missing secret TOKEN: put it into ${file()}`);
});

// Root reads anything, so these mean something only for an ordinary user.
it.skipIf(process.getuid?.() === 0).each([
  [
    'the file',
    () => {
      chmodSync(file(), 0);
    },
  ],
  [
    'its folder',
    () => {
      chmodSync(folder, 0);
    },
  ],
])('does not take a secret it may not read for a missing one: %s', (_, lock) => {
  writeFileSync(file(), 'abc');
  vi.stubEnv('TOKEN', 'def');
  lock();
  try {
    expect(() => readSecret('TOKEN')).toThrow('EACCES');
  } finally {
    chmodSync(folder, 0o700);
  }
});
