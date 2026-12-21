import { join } from 'node:path';

/** The migrations in the repository, for tests. */
export const migrations = join(import.meta.dirname, '../migrations');
