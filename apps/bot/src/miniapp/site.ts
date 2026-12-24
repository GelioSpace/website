import { Hono, type MiddlewareHandler } from 'hono';

const headers = {
  // Telegram's script comes from telegram.org and writes a style element of its own. In a browser
  // Telegram opens the app in a frame; nobody else may.
  'Content-Security-Policy': [
    "default-src 'self'",
    "script-src 'self' https://telegram.org",
    "style-src 'self' 'unsafe-inline'",
    "base-uri 'none'",
    "form-action 'none'",
    "object-src 'none'",
    'frame-ancestors https://web.telegram.org',
  ].join('; '),
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  'Referrer-Policy': 'no-referrer',
  'X-Content-Type-Options': 'nosniff',
};

/** The app's pages and what they ask, on one address. Where the files come from is up to the host. */
export function miniappSite(api: Hono, files: MiddlewareHandler): Hono {
  const site = new Hono();
  site.use(async (c, next) => {
    await next();
    for (const [name, value] of Object.entries(headers)) c.header(name, value);
    // The names of files in assets change with their content. Everything else is asked for anew.
    const isLasting = c.req.path.startsWith('/assets/') && c.res.ok;
    const isApi = c.req.path.startsWith('/api/');
    c.header(
      'Cache-Control',
      isLasting ? 'public, max-age=31536000, immutable' : isApi ? 'no-store' : 'no-cache',
    );
  });
  site.route('/', api);
  site.get('*', files);
  return site;
}
