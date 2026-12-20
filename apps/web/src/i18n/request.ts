import { isLocale } from '@geliospace/i18n';
import { notFound } from 'next/navigation';
import { locale as localeParam } from 'next/root-params';
import { getRequestConfig } from 'next-intl/server';

import { messagesFor } from './messages';

export default getRequestConfig(async () => {
  const locale = await localeParam();
  if (!isLocale(locale)) notFound();
  return { locale, messages: messagesFor(locale), timeZone: 'Asia/Yerevan' };
});
