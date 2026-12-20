import { name } from '@geliospace/space';
import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';

import { Timeline } from '@/components/progress/timeline';
import { covers } from '@/seo/covers';
import { pageMetadata } from '@/seo/metadata';

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const t = await getTranslations('Progress');

  return pageMetadata({
    locale,
    path: '/progress',
    title: `${t('title')} - ${name}`,
    description: t('description'),
    cover: covers.progress[locale],
    coverAlt: t('title'),
  });
}

export default function ProgressPage() {
  return <Timeline />;
}
