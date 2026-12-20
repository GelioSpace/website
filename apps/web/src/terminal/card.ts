import { locales, type Locale } from '@geliospace/i18n';
import {
  coordinates,
  links,
  maps,
  name,
  openDay,
  siteUrl,
  walkFromMetroMinutes,
} from '@geliospace/space';
import { createTranslator } from 'next-intl';

import { messagesFor } from '../i18n/messages';

import { logo } from './logo';

const columns = 76;

const languageNames: Record<Locale, string> = { en: 'English', ru: 'Русский', hy: 'Հայերեն' };

const steps = ['metro', 'turn', 'gate', 'hangar'] as const;

/** A browser also says it takes HTML. These ask for anything at all. */
export function isTerminal(headers: Headers): boolean {
  const wantsHtml = headers.get('accept')?.includes('text/html') ?? false;
  return !wantsHtml && /^(?:curl|HTTPie|xh)\//.test(headers.get('user-agent') ?? '');
}

/** One screen of plain text for `curl gelio.space`: what this is, when to come and how. */
export function card(locale: Locale, { colour }: { colour: boolean }): string {
  const t = createTranslator({ locale, messages: messagesFor(locale) });
  const yellow = (text: string) => (colour ? `\u001B[33m${text}\u001B[0m` : text);
  const languages = locales
    .filter((other) => other !== locale)
    .map((other) => `${languageNames[other]}: curl -L ${new URL(siteUrl).host}/${other}/txt`);

  return [
    yellow(logo),
    '',
    yellow(name),
    wrap(t('Home.kind')),
    wrap(t('Home.lead')),
    '',
    wrap(t('Space.schedule', openDay)),
    wrap(t('Space.otherDays')),
    `${t('Home.chat')}: ${links.chat}`,
    '',
    yellow(t('Home.where')),
    wrap(t('Space.walk', { minutes: walkFromMetroMinutes })),
    ...steps.map((step, index) =>
      wrap(t.markup(`Route.${step}`, { chat: (chunks) => chunks }), `${index + 1}. `),
    ),
    wrap(t('Space.address')),
    `${t('Links.coordinates')}: ${coordinates.latitude}, ${coordinates.longitude}`,
    maps.yandex,
    '',
    `${siteUrl}/${locale}`,
    ...languages,
    '',
  ].join('\n');
}

export function cardResponse(locale: Locale, headers: Headers): Response {
  return new Response(card(locale, { colour: isTerminal(headers) }), {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'private, no-store',
      // The page says the same and more, so search should lead there.
      'X-Robots-Tag': 'noindex',
    },
  });
}

/** Breaks lines between words; the ones after the first stand under its text. */
function wrap(text: string, bullet = ''): string {
  const indent = ' '.repeat(bullet.length);
  const lines: string[] = [];
  let line = bullet;
  for (const word of text.split(' ')) {
    const longer = line.trim() === '' || line === bullet ? line + word : `${line} ${word}`;
    if (longer.length > columns && line !== bullet) {
      lines.push(line);
      line = indent + word;
    } else {
      line = longer;
    }
  }
  return [...lines, line].join('\n');
}
