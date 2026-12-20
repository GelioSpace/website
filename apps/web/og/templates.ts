import { readFileSync } from 'node:fs';

import type { Locale } from '@geliospace/i18n';
import { name } from '@geliospace/space';

import { done, unfinished } from '../src/components/progress/data.ts';

const fonts = [
  '@fontsource-variable/handjet/full.css',
  '@fontsource-variable/noto-sans/standard.css',
  '@fontsource-variable/noto-sans-armenian/standard.css',
].map((file) => import.meta.resolve(file));

const asset = (file: string) => new URL(`../src/${file}`, import.meta.url).href;

const wolf = /<path[^>]*>/.exec(
  readFileSync(new URL('../src/app/icon.svg', import.meta.url), 'utf8'),
)?.[0];
if (wolf === undefined) throw new Error('icon.svg has no path');

function document(locale: Locale, styles: string, body: string): string {
  return `<!doctype html>
<html lang="${locale}">
<meta charset="utf-8">
${fonts.map((href) => `<link rel="stylesheet" href="${href}">`).join('\n')}
<style>
  * { box-sizing: border-box; margin: 0; }
  body {
    position: relative; width: 100vw; height: 100vh; overflow: hidden;
    background: #ffcc00; color: #2b2b2b;
    font: 700 44px/1.15 'Noto Sans Variable', 'Noto Sans Armenian Variable';
  }
  .bulbs {
    font-family: 'Handjet Variable'; font-weight: 350; line-height: .8;
    font-variation-settings: 'ELSH' 8, 'ELGR' 1;
  }
  ${styles}
</style>
${body}
</html>`;
}

export function homeCover(locale: Locale, kind: string): string {
  return document(
    locale,
    `
  .photo {
    position: absolute; inset: 0 0 0 auto; width: 480px;
    background: url('${asset('images/hero/full.webp')}') 47% 83% / 840px;
  }
  .wolf { position: absolute; left: 52px; top: 56px; width: 270px; }
  .wolf path { fill: #2b2b2b; }
  .name { position: absolute; left: 48px; bottom: 150px; font-size: 184px; }
  .kind { position: absolute; left: 52px; bottom: 56px; width: 640px; }`,
    `<div class="photo"></div>
<svg class="wolf" viewBox="103 132 1000 602">${wolf}</svg>
<p class="name bulbs">${name}</p>
<p class="kind">${kind}</p>`,
  );
}

/** One bulb for every item of the timeline. The unfinished ones hang at the end, unlit. */
export function progressCover(locale: Locale, title: string): string {
  const count = done.length + unfinished.length;
  const bulbs = Array.from({ length: count }, (_, index) => {
    const position = (index + 0.5) / count;
    const x = position * 1200;
    const y = wireHeight(position);
    const lit = index < done.length;
    return `<g transform="translate(${x} ${y})">
  <rect x="-9" y="-2" width="18" height="24" fill="#8a8577"/>
  <circle cy="46" r="27" ${lit ? 'fill="#ffcc00"' : 'fill="#2b2b2b" stroke="#8a8577" stroke-width="3"'}/>
</g>`;
  });
  const wire = Array.from({ length: 61 }, (_, step) => {
    const position = step / 60;
    return `${position * 1200},${wireHeight(position)}`;
  });

  return document(
    locale,
    `
  body { background: #2b2b2b; color: #ffcc00; }
  svg { position: absolute; inset: 0; }
  .title { position: absolute; left: 56px; bottom: 128px; white-space: nowrap; font-size: 152px; }
  .name { position: absolute; left: 60px; bottom: 48px; color: #f4f0e6; font-size: 36px; }`,
    `<svg viewBox="0 0 1200 630">
<polyline points="${wire.join(' ')}" fill="none" stroke="#8a8577" stroke-width="4"/>
${bulbs.join('\n')}
</svg>
<p class="title bulbs">${title}</p>
<p class="name">${name}</p>`,
  );
}

/** Sag of a wire hung between the two edges of the picture. */
function wireHeight(position: number): number {
  return 70 + 110 * 4 * position * (1 - position);
}

/** The whole logo. The tab icon is the same drawing cropped to the head, to be readable at 16 pixels. */
export function iconPage(): string {
  return `<!doctype html>
<style>
  body { margin: 0; height: 100vh; display: grid; place-items: center; background: #ffcc00; }
  svg { width: 86vw; }
</style>
<svg viewBox="103 132 1000 602">${wolf}</svg>`;
}
