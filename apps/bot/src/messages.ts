import { matchLocale, sharedMessages, type Locale } from '@geliospace/i18n';
import type { Context } from 'grammy';
import { createTranslator } from 'use-intl/core';

import en from '../messages/en.json' with { type: 'json' };
import hy from '../messages/hy.json' with { type: 'json' };
import ru from '../messages/ru.json' with { type: 'json' };

const botMessages: Record<Locale, typeof en> = { en, ru, hy };

export function translator(locale: Locale) {
  return createTranslator({
    locale,
    messages: { ...sharedMessages[locale], ...botMessages[locale] },
  });
}

export type Translator = ReturnType<typeof translator>;

/** Speaks the language set in the sender's Telegram. */
export function translatorFor(ctx: Context): Translator {
  return translatorForLanguage(ctx.from?.language_code);
}

export function translatorForLanguage(language: string | undefined): Translator {
  return translator(matchLocale(language === undefined ? [] : [language]));
}
