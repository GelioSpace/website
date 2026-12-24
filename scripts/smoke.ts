// Checks a running site the same way on every host: node scripts/smoke.ts http://127.0.0.1:3000
import assert from 'node:assert/strict';

const base = process.argv[2];
if (base === undefined) throw new Error('Usage: node scripts/smoke.ts <base url>');

async function get(path: string, headers: Record<string, string> = {}): Promise<Response> {
  return fetch(new URL(path, base), {
    headers,
    redirect: 'manual',
    signal: AbortSignal.timeout(10_000),
  });
}

async function redirectsTo(expected: string, headers: Record<string, string>): Promise<void> {
  const response = await get('/', headers);
  assert.equal(response.status, 307);
  const location = response.headers.get('location');
  assert.ok(location !== null);
  assert.equal(new URL(location, base).href, new URL(expected, base).href);
}

await redirectsTo('/ru', { 'accept-language': 'ru-RU,ru;q=0.9,en;q=0.8' });
await redirectsTo('/hy', { 'accept-language': 'de,hy;q=0.5,en;q=0.1' });
await redirectsTo('/en', { 'accept-language': 'de' });
await redirectsTo('/hy', { 'accept-language': 'ru', cookie: 'NEXT_LOCALE=hy' });

const terminal = await get('/', { 'user-agent': 'curl/8.7.1', 'accept-language': 'ru' });
assert.equal(terminal.status, 200);
assert.match(terminal.headers.get('content-type') ?? '', /^text\/plain/);
assert.match(await terminal.text(), /По воскресеньям/);
for (const locale of ['en', 'ru', 'hy']) {
  const text = await (await get(`/${locale}/txt`)).text();
  assert.ok(text.includes('https://t.me/hackthesun') && !text.includes('\u001B'), locale);
}
assert.equal((await get('/de/txt')).status, 404);

const headings = {
  '/en': 'We have',
  '/ru': 'У нас есть',
  '/hy': 'Ինչ ունենք',
  '/en/progress': 'done so far?',
  '/ru/progress': 'Что уже сделано?',
  '/hy/progress': 'Ի՞նչ ենք արդեն արել',
};
for (const [path, heading] of Object.entries(headings)) {
  const locale = path.slice(1, 3);
  const response = await get(path);
  const html = await response.text();
  assert.equal(response.status, 200, path);
  assert.equal(response.headers.get('x-content-type-options'), 'nosniff', path);
  assert.match(html, new RegExp(`<html lang="${locale}"`));
  assert.ok(html.includes(heading), `${path} has no "${heading}"`);
  for (const [link] of html.matchAll(/<a [^>]*href="https?:[^>]*>/g)) {
    assert.match(link, /target="_blank"/, `${path} leaves the site in the same tab: ${link}`);
  }
}

for (const path of ['/de', '/en/missing']) {
  const response = await get(path);
  assert.equal(response.status, 404, path);
  assert.ok((await response.text()).includes('404'), path);
}

// Addresses inside these files point at the real domain, so only their paths are checked here.
const onThisHost = (url: string) => new URL(url).pathname;

const sitemap = await (await get('/sitemap.xml')).text();
const pages = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, url]) => url ?? '');
assert.equal(pages.length, Object.keys(headings).length, 'sitemap and pages differ');
for (const url of pages) {
  const html = await (await get(onThisHost(url))).text();
  assert.ok(html.includes(`<link rel="canonical" href="${url}"`), `${url} is not canonical`);

  const cover = /<meta property="og:image" content="([^"]+)"/.exec(html)?.[1];
  assert.ok(cover !== undefined, `${url} has no preview picture`);
  const picture = await get(onThisHost(cover));
  assert.equal(picture.headers.get('content-type'), 'image/jpeg', cover);
}
assert.match(await (await get('/robots.txt')).text(), /Sitemap: .+\/sitemap\.xml/);

const space = await get('/spaceapi.json');
assert.equal(space.headers.get('access-control-allow-origin'), '*');
assert.match(await space.text(), /"api_compatibility":\["15"\]/);

// Without the database there is nothing to say. With it, only this much may come out.
const now = await get('/now.json');
assert.ok(now.status === 200 || now.status === 204, `/now.json: ${now.status}`);
if (now.status === 200) {
  const body: unknown = await now.json();
  assert.ok(isRecord(body), '/now.json is not an object');
  const { open, temperature, ...rest } = body;
  assert.equal(typeof open, 'boolean');
  assert.equal(typeof temperature, 'object');
  assert.deepEqual(rest, {});
}

assert.equal((await get('/version')).status, 200);

const page = await (await get('/en')).text();
const assets = new Set(page.match(/\/_next\/static\/[^"\\ ]+\.(?:css|js|webp)/g));
assert.ok(assets.size > 0, 'no static assets on the page');
for (const asset of assets) assert.equal((await get(asset)).status, 200, asset);

process.stdout.write(`ok ${base} (${assets.size} assets)\n`);

// The image job runs this with Node alone, without the workspace's packages, so no zod here.
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
