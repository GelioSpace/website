import { readOnlySqliteDatabase } from '../sqlite.ts';
import { siteData, type SiteData } from './data.ts';

export function sqliteSiteData(path: string): SiteData {
  return siteData(readOnlySqliteDatabase(path));
}
