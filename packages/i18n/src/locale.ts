import { match } from '@formatjs/intl-localematcher';

export const locales = ['en', 'ru', 'hy'] as const;

export type Locale = (typeof locales)[number];

export const defaultLocale: Locale = 'en';

export function isLocale(value: string | undefined): value is Locale {
  return locales.some((locale) => locale === value);
}

/** Picks the closest supported locale for BCP 47 tags given in order of preference. */
export function matchLocale(requested: readonly string[]): Locale {
  const wellFormed = requested.filter(isLanguageTag);
  const matched = match(wellFormed, locales, defaultLocale, { algorithm: 'lookup' });
  return isLocale(matched) ? matched : defaultLocale;
}

// Tags come from request headers and Telegram clients, so malformed ones are expected input.
function isLanguageTag(tag: string): boolean {
  try {
    return Intl.getCanonicalLocales(tag).length === 1;
  } catch (error) {
    if (error instanceof RangeError) return false;
    throw error;
  }
}
