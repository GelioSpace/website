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

/** An update together with the language its chat was set to with /language, if it was. */
export type BotContext = Context & { chatLanguage: Locale | undefined };

/**
 * For the answer to an update. A pop-up is seen only by whoever pressed the button, so it speaks their
 * language; a message speaks the chat's.
 */
export function translatorFor(ctx: BotContext): Translator {
  return ctx.callbackQuery === undefined
    ? translatorForChat(ctx)
    : translatorForLanguage(ctx.from?.language_code);
}

/** For a message everyone in the chat reads: the chat's language, or the sender's if none is set. */
export function translatorForChat(ctx: BotContext): Translator {
  return ctx.chatLanguage === undefined
    ? translatorForLanguage(ctx.from?.language_code)
    : translator(ctx.chatLanguage);
}

export function translatorForLanguage(language: string | undefined): Translator {
  return translator(matchLocale(language === undefined ? [] : [language]));
}
