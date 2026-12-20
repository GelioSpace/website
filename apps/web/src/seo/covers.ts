import type { Locale } from '@geliospace/i18n';
import type { StaticImageData } from 'next/image';

import homeEn from '@/images/og/home/en.jpg';
import homeHy from '@/images/og/home/hy.jpg';
import homeRu from '@/images/og/home/ru.jpg';
import progressEn from '@/images/og/progress/en.jpg';
import progressHy from '@/images/og/progress/hy.jpg';
import progressRu from '@/images/og/progress/ru.jpg';

/** Pictures for link previews, drawn by `pnpm og`. */
export const covers = {
  home: { en: homeEn, ru: homeRu, hy: homeHy },
  progress: { en: progressEn, ru: progressRu, hy: progressHy },
} satisfies Record<string, Record<Locale, StaticImageData>>;
