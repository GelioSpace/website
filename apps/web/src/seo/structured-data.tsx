import {
  alternateNames,
  coordinates,
  countryCode,
  links,
  maps,
  name,
  openDay,
  siteUrl,
} from '@geliospace/space';
import { useLocale, useTranslations } from 'next-intl';
import type { Graph } from 'schema-dts';

import logo from '@/images/logo.png';
import hangar from '@/images/inventory/hangar/wide.webp';

const organizationId = `${siteUrl}/#organization`;
const hangarId = `${siteUrl}/#hangar`;

/** Says only what the page itself says, so the two cannot disagree. */
export function StructuredData() {
  const t = useTranslations();
  const locale = useLocale();

  const graph: Graph = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': organizationId,
        name,
        alternateName: [...alternateNames],
        description: t('Home.description', openDay),
        url: siteUrl,
        logo: new URL(logo.src, siteUrl).href,
        location: { '@id': hangarId },
        sameAs: [
          links.chat,
          links.live,
          links.lore,
          links.github,
          maps.yandex,
          maps.openStreetMapNode,
        ],
      },
      {
        '@type': 'Place',
        '@id': hangarId,
        name,
        image: new URL(hangar.src, siteUrl).href,
        address: {
          '@type': 'PostalAddress',
          streetAddress: t('Address.street'),
          addressLocality: t('Address.city'),
          addressCountry: countryCode,
        },
        geo: { '@type': 'GeoCoordinates', ...coordinates },
        hasMap: [maps.yandex, maps.openStreetMapNode],
        openingHoursSpecification: {
          '@type': 'OpeningHoursSpecification',
          dayOfWeek: 'https://schema.org/Sunday',
          ...openDay,
        },
      },
      {
        '@type': 'WebSite',
        '@id': `${siteUrl}/#website`,
        name,
        alternateName: [...alternateNames],
        url: siteUrl,
        inLanguage: locale,
        publisher: { '@id': organizationId },
      },
    ],
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(graph).replaceAll('<', '\\u003c') }}
    />
  );
}
