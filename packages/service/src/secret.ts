import { readFileSync } from 'node:fs';

/**
 * A secret from the file that `<NAME>_FILE` points to, or else from the variable `<NAME>`. In our
 * containers the files are mounted read-only, so the secrets stay out of the environment, where
 * `docker inspect`, child processes and crash reports would see them. When developing, `.env` is fine.
 * A file that is not there is a secret not given, because the folder is mounted even when empty.
 */
export function readSecret(name: string): string | undefined {
  const fromVariable = given(process.env[name]);
  const file = given(process.env[`${name}_FILE`]);
  const content = file === undefined ? undefined : readIfThere(file);
  if (content === undefined) return fromVariable;
  if (fromVariable !== undefined) {
    throw new Error(`Both ${name} and the file ${file} are given: keep one`);
  }
  return given(content.trim());
}

/** Only a missing file is no file. One we may not read is a mistake on the server, said aloud. */
function readIfThere(file: string): string | undefined {
  try {
    return readFileSync(file, 'utf8');
  } catch (error) {
    if (error instanceof Error && 'code' in error && error.code === 'ENOENT') return undefined;
    throw error;
  }
}

/** An empty value, as `KEY=` in a file leaves it, gives nothing. */
function given(value: string | undefined): string | undefined {
  return value === '' ? undefined : value;
}

export function requireSecret(name: string): string {
  const value = readSecret(name);
  if (value === undefined) {
    const file = process.env[`${name}_FILE`];
    throw new Error(`Missing secret ${name}${file ? `: put it into ${file}` : ''}`);
  }
  return value;
}
