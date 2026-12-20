import path from 'node:path';

import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

const workspaceRoot = path.join(import.meta.dirname, '../..');

// Pages are prerendered and carry inline scripts, so a nonce is impossible and script-src is left out.
const securityHeaders = [
  {
    key: 'Content-Security-Policy',
    value: "base-uri 'self'; form-action 'self'; frame-ancestors 'none'; object-src 'none'",
  },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(self)' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
];

const nextConfig: NextConfig = {
  // One build for every host: the container runs the standalone server, OpenNext repackages the
  // same output for Cloudflare Workers, and Vercel takes it as is.
  output: 'standalone',
  outputFileTracingRoot: workspaceRoot,
  turbopack: { root: workspaceRoot },
  transpilePackages: ['@geliospace/database', '@geliospace/i18n', '@geliospace/space'],
  poweredByHeader: false,
  headers: () => Promise.resolve([{ source: '/:path*', headers: securityHeaders }]),
  // Lets a phone on the same network open the dev server. Has no effect on a build.
  allowedDevOrigins: ['*.local', '192.168.*.*'],
  // Each host resizes images its own way, so images are committed at the size they are shown.
  images: { unoptimized: true },
  // The root layout sits under [locale], so a 404 outside it has no layout to render in.
  experimental: { globalNotFound: true },
};

export default createNextIntlPlugin()(nextConfig);
