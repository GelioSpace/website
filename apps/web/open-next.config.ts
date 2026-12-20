import { defineCloudflareConfig } from '@opennextjs/cloudflare';
import staticAssetsIncrementalCache from '@opennextjs/cloudflare/overrides/incremental-cache/static-assets-incremental-cache';

// Pages are prerendered and never revalidated, so the cache can be read-only static assets.
// Switch to the R2 cache when something starts using revalidation.
export default defineCloudflareConfig({ incrementalCache: staticAssetsIncrementalCache });
