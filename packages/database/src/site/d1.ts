import { d1Database, type D1Database } from '../d1.ts';
import { siteData, type SiteData } from './data.ts';

export type { D1Database, SiteData };

export function d1SiteData(binding: D1Database): SiteData {
  return siteData(d1Database(binding));
}
