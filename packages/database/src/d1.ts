import type { D1Database } from '@cloudflare/workers-types';
import { drizzle } from 'drizzle-orm/d1';

export type { D1Database };

export function d1Database(binding: D1Database) {
  return drizzle(binding);
}
