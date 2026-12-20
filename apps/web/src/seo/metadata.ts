import { defaultLocale, locales, type Locale } from '@geliospace/i18n';
import { name } from '@geliospace/space';
import type { Metadata } from 'next';
import type { StaticImageData } from 'next/image';

/** Address of the page in every language. Only the bare `/` picks a language itself. */
export function languageUrls(path: string): Record<string, string> {
  return {
    ...Object.fromEntries(locales.map((locale) => [locale, `/${locale}${path}`])),
    'x-default': path === '' ? '/' : `/${defaultLocale}${path}`,
  };
}

interface Page {
  locale: Locale;
  /** Without the language, empty for the home page. */
  path: string;
  title: string;
  description: string;
  cover: StaticImageData;
  coverAlt: string;
}

const openGraphLocales: Record<Locale, string> = { en: 'en_US', ru: 'ru_RU', hy: 'hy_AM' };

/** Next.js replaces nested metadata instead of merging it, so every page sets all of it. */
export function pageMetadata({
  locale,
  path,
  title,
  description,
  cover,
  coverAlt,
}: Page): Metadata {
  const url = `/${locale}${path}`;

  return {
    title,
    description,
    alternates: { canonical: url, languages: languageUrls(path) },
    openGraph: {
      type: 'website',
      siteName: name,
      url,
      title,
      description,
      locale: openGraphLocales[locale],
      alternateLocale: locales
        .filter((other) => other !== locale)
        .map((other) => openGraphLocales[other]),
      images: [{ url: cover.src, width: cover.width, height: cover.height, alt: coverAlt }],
    },
    twitter: { card: 'summary_large_image' },
  };
}
