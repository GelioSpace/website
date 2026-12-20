import { coordinates, maps, walkFromMetroMinutes } from '@geliospace/space';
import { NextIntlClientProvider, useMessages, useTranslations } from 'next-intl';

import { ExternalLink } from '@/components/external-link';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';

import { Food } from './food';
import { RouteGuide } from './guide';

export function Directions() {
  const t = useTranslations();
  const { Route, RouteMap, Walk, Links } = useMessages();

  return (
    <section id="directions" className="px-5 pt-20 sm:px-10 sm:pt-28">
      <h2 className="bulbs text-[min(3.75rem,18vw)] sm:text-8xl">{t('Home.where')}</h2>
      <div className="relative mt-10">
        <div className="max-w-[38rem] space-y-5 text-xl xl:max-w-[min(38rem,50%)]">
          <p>{t('Space.walk', { minutes: walkFromMetroMinutes })}</p>
          <NextIntlClientProvider messages={{ Route, RouteMap, Walk, Links }}>
            <RouteGuide closeLabel={t('Home.closePhoto')} />
          </NextIntlClientProvider>
          <p>{t('Space.address')}</p>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3 py-2">
            <ExternalLink
              href={maps.yandex}
              className={cn(
                buttonVariants(),
                'h-auto min-h-12 shrink px-6 py-2 text-base whitespace-normal',
              )}
            >
              {t('Links.openYandexMaps')}
            </ExternalLink>{' '}
            <ExternalLink href={maps.openStreetMap} className="py-1 underline">
              OpenStreetMap
            </ExternalLink>
          </div>
          <p className="tabular-nums">
            {t('Links.coordinates')}: {coordinates.latitude}, {coordinates.longitude}
          </p>
          <h3 className="pt-5 text-2xl font-bold">{t('Nearby.carTitle')}</h3>
          <p>{t('Nearby.car')}</p>
          <Food />
        </div>
      </div>
    </section>
  );
}
