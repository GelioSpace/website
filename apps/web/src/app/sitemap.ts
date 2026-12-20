import { locales } from '@geliospace/i18n';
import { siteUrl } from '@geliospace/space';
import type { MetadataRoute } from 'next';

import { languageUrls } from '@/seo/metadata';

const paths = ['', '/progress'];

export default function sitemap(): MetadataRoute.Sitemap {
  return paths.flatMap((path) => {
    const languages = Object.fromEntries(
      Object.entries(languageUrls(path)).map(([language, url]) => [language, siteUrl + url]),
    );
    return locales.map((locale) => ({
      url: `${siteUrl}/${locale}${path}`,
      alternates: { languages },
    }));
  });
}
