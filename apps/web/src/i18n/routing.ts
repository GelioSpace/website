import { defaultLocale, locales } from '@geliospace/i18n';
import { createNavigation } from 'next-intl/navigation';
import { defineRouting } from 'next-intl/routing';

export const routing = defineRouting({ locales, defaultLocale, localePrefix: 'always' });

export const { Link, usePathname } = createNavigation(routing);
