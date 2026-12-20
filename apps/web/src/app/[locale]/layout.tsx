import '../globals.css';

import { locales } from '@geliospace/i18n';
import { siteUrl } from '@geliospace/space';
import type { Metadata } from 'next';
import { NextIntlClientProvider } from 'next-intl';
import { getLocale } from 'next-intl/server';

export const dynamicParams = false;

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export const metadata: Metadata = { metadataBase: new URL(siteUrl) };

export default async function LocaleLayout({ children }: LayoutProps<'/[locale]'>) {
  return (
    <html lang={await getLocale()}>
      <body>
        {/* Client components get their texts as props, so no messages are shipped. */}
        <NextIntlClientProvider messages={null}>{children}</NextIntlClientProvider>
      </body>
    </html>
  );
}
