import { links, openDay } from '@geliospace/space';
import { getImageProps } from 'next/image';
import { NextIntlClientProvider, useMessages, useTranslations } from 'next-intl';

import { ExternalLink } from '@/components/external-link';
import { LanguageSwitch } from '@/components/language-switch';
import { Logo } from '@/components/logo';
import { buttonVariants } from '@/components/ui/button';
import full from '@/images/hero/full.webp';
import phone from '@/images/hero/phone.webp';
import { cn } from '@/lib/utils';

import { PlayablePhoto } from './hoist/photo';
import { Now } from './now';

export function Hero() {
  const t = useTranslations();
  const { Hoist, Now: now } = useMessages();
  const { props: photo } = getImageProps({
    src: phone,
    alt: t('Home.photoAlt'),
    loading: 'eager',
    fetchPriority: 'high',
    className: 'max-h-[70svh] w-full object-cover lg:absolute lg:inset-0 lg:h-full lg:max-h-none',
  });

  return (
    <header className="grid grid-cols-[minmax(0,1fr)] lg:min-h-svh lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
      <div className="flex flex-col gap-8 px-5 py-5 sm:gap-12 sm:px-10 sm:py-8 lg:gap-[clamp(1.25rem,5svh,3rem)] lg:py-[clamp(1.25rem,3.5svh,2rem)]">
        <LanguageSwitch label={t('Home.languages')} />

        <div className="my-auto">
          <figure className="w-48 max-w-full sm:w-80 lg:w-[clamp(10rem,30svh,26rem)]">
            <Logo className="w-full" />
            <figcaption className="mt-3 text-sm">{t('Home.logoCaption')}</figcaption>
          </figure>
          <h1 className="bulbs mt-8 text-[min(22vw,clamp(4.5rem,15vw,12rem))] sm:mt-10 leading-[0.75] lg:mt-[clamp(1rem,4svh,2.5rem)] lg:text-[min(12.5vw,clamp(6rem,20svh,17rem))]">
            Geliospace
          </h1>
          <p className="mt-8 text-xl font-bold sm:text-2xl lg:mt-[clamp(1.25rem,4svh,2rem)]">
            {t('Home.kind')}
          </p>
          <p className="mt-2 max-w-[34rem] text-xl sm:text-2xl lg:max-w-[42rem]">
            {t('Home.lead')}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-x-6 gap-y-4">
          <div className="flex w-full flex-wrap items-baseline gap-x-6 gap-y-1 text-xl sm:text-2xl">
            <p className="font-bold text-balance">{t('Space.schedule', openDay)}</p>
            <a href="#directions" className="py-1 text-lg underline">
              {t('Home.where')}
            </a>
          </div>
          <ExternalLink
            href={links.chat}
            className={cn(
              buttonVariants(),
              'h-auto min-h-12 shrink px-6 py-2 text-base whitespace-normal',
            )}
          >
            {t('Home.chat')}
          </ExternalLink>{' '}
          <span>{t('Home.chatNote')}</span>
          <p className="w-full">
            <NextIntlClientProvider messages={{ Now: now }}>
              <Now otherwise={t('Space.otherDays')} />
            </NextIntlClientProvider>
          </p>
        </div>
      </div>

      <NextIntlClientProvider messages={{ Hoist }}>
        <PlayablePhoto>
          <picture>
            <source media="(min-width: 40rem)" srcSet={full.src} />
            <img {...photo} />
          </picture>
        </PlayablePhoto>
      </NextIntlClientProvider>
    </header>
  );
}
