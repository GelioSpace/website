import './globals.css';

import { defaultLocale, locales } from '@geliospace/i18n';
import type { Metadata } from 'next';

import { Pull } from '@/components/tensile/pull';
import { messagesFor } from '@/i18n/messages';

export const metadata: Metadata = { title: '404 - Geliospace' };

// The address matched no language, so the page speaks all of them.
export default function GlobalNotFound() {
  const texts = locales.map((locale) => ({ locale, ...messagesFor(locale).NotFound }));

  return (
    <html lang={defaultLocale}>
      <body className="night bg-background text-foreground">
        <main className="grid min-h-svh sm:grid-cols-2">
          <h1 className="sr-only">404</h1>
          <Pull
            again={texts.map(({ again }) => again).join(' / ')}
            className="h-[58svh] sm:order-last sm:h-auto"
          />
          <ul className="flex flex-col justify-center gap-6 px-5 py-8 sm:gap-10 sm:px-10">
            {texts.map(({ locale, title, torn, back }) => (
              <li key={locale} lang={locale} className="max-w-[34rem]">
                <p className="text-xl lg:text-3xl">
                  {title}.{' '}
                  <a href={`/${locale}`} className="font-bold text-(--sun) underline">
                    {back}
                  </a>
                </p>
                <p className="mt-1 text-muted-foreground lg:mt-2 lg:text-lg">{torn}</p>
              </li>
            ))}
          </ul>
        </main>
      </body>
    </html>
  );
}
