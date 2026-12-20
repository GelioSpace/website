import { locales } from '@geliospace/i18n';

import en from '../messages/en.json' with { type: 'json' };
import hy from '../messages/hy.json' with { type: 'json' };
import ru from '../messages/ru.json' with { type: 'json' };
import { homeCover, iconPage, progressCover } from './templates.ts';

const messages = { en, ru, hy };
const cover = { width: 1200, height: 630 };

/** Every drawn picture: where it goes under `src`, what is on it, and its size. */
export const pictures = [
  ...locales.flatMap((locale) => [
    {
      file: `images/og/home/${locale}.jpg`,
      html: homeCover(locale, messages[locale].Home.kind),
      size: cover,
    },
    {
      file: `images/og/progress/${locale}.jpg`,
      html: progressCover(locale, messages[locale].Progress.title),
      size: cover,
    },
  ]),
  { file: 'images/logo.png', html: iconPage(), size: { width: 512, height: 512 } },
  { file: 'app/apple-icon.png', html: iconPage(), size: { width: 180, height: 180 } },
];
