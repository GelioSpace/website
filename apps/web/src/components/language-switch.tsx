'use client';

import { locales, type Locale } from '@geliospace/i18n';
import { useLocale } from 'next-intl';

import { Link, usePathname } from '@/i18n/routing';

const names: Record<Locale, string> = { en: 'English', ru: 'Русский', hy: 'Հայերեն' };

export function LanguageSwitch({ label }: { label: string }) {
  const current = useLocale();
  const pathname = usePathname();

  return (
    <nav aria-label={label}>
      <ul className="flex flex-wrap gap-x-5 gap-y-1">
        {locales.map((locale) => (
          <li key={locale}>
            <Link
              href={pathname}
              locale={locale}
              lang={locale}
              aria-current={locale === current ? 'page' : undefined}
              className="inline-block py-1 hover:underline aria-[current=page]:font-bold"
            >
              {names[locale]}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
