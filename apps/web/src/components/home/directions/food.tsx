import { food } from '@geliospace/space';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';

import { ExternalLink } from '@/components/external-link';

const placeLink = (href: string) =>
  function PlaceLink(chunks: ReactNode) {
    return (
      <ExternalLink href={href} className="underline">
        {chunks}
      </ExternalLink>
    );
  };

const places = {
  nearest: placeLink(food.nearest),
  zovq: placeLink(food.zovq),
  yerevanCity: placeLink(food.yerevanCity),
  kfc: placeLink(food.kfc),
};

/** Where to eat around the hangar and how to have food brought. */
export function Food() {
  const t = useTranslations('Nearby');

  return (
    <>
      <h3 id="food" className="pt-5 text-2xl font-bold">
        {t('foodTitle')}
      </h3>
      <p>{t.rich('food', places)}</p>
      <p>{t('delivery')}</p>
    </>
  );
}
