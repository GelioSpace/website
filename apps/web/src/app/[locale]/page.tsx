import { name, openDay } from '@geliospace/space';
import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';

import { Footer } from '@/components/footer';
import { About } from '@/components/home/about';
import { Allowed } from '@/components/home/allowed';
import { Clothes } from '@/components/home/clothes';
import { Contents } from '@/components/home/contents';
import { Directions } from '@/components/home/directions/section';
import { FirstTime } from '@/components/home/first-time';
import { Help } from '@/components/home/help';
import { Hero } from '@/components/home/hero';
import { Inventory } from '@/components/home/inventory/section';
import { Visit } from '@/components/home/visit/section';
import { covers } from '@/seo/covers';
import { pageMetadata } from '@/seo/metadata';
import { StructuredData } from '@/seo/structured-data';

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const t = await getTranslations('Home');

  return pageMetadata({
    locale,
    path: '',
    title: `${name} - ${t('kind')}`,
    description: t('description', openDay),
    cover: covers.home[locale],
    coverAlt: t('photoAlt'),
  });
}

export default function HomePage() {
  return (
    <>
      <main>
        <Hero />
        <Contents />
        <About />
        <Visit />
        <FirstTime />
        <Directions />
        <Clothes />
        <Allowed />
        <Inventory />
        <Help />
      </main>
      <Footer />
      <StructuredData />
    </>
  );
}
