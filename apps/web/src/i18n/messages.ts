import { sharedMessages, type Locale } from '@geliospace/i18n';

import en from '../../messages/en.json' with { type: 'json' };
import hy from '../../messages/hy.json' with { type: 'json' };
import ru from '../../messages/ru.json' with { type: 'json' };

const webMessages: Record<Locale, typeof en> = { en, ru, hy };

export function messagesFor(locale: Locale) {
  return { ...sharedMessages[locale], ...webMessages[locale] };
}

export type Messages = ReturnType<typeof messagesFor>;
