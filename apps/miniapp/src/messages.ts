import { matchLocale, sharedMessages, type Locale } from '@geliospace/i18n';
import { createTranslator } from 'use-intl/core';

import en from '../messages/en.json' with { type: 'json' };
import hy from '../messages/hy.json' with { type: 'json' };
import ru from '../messages/ru.json' with { type: 'json' };

const appMessages: Record<Locale, typeof en> = { en, ru, hy };

export function localeFor(language: string | undefined): Locale {
  return matchLocale(language === undefined ? [] : [language]);
}

export function translator(locale: Locale) {
  return createTranslator({
    locale,
    messages: { ...sharedMessages[locale], ...appMessages[locale] },
  });
}

export type Translator = ReturnType<typeof translator>;
