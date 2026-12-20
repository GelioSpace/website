import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';

import { chatTag } from '@/components/chat-tag';
import { Link } from '@/i18n/routing';

import { Rows } from './rows';

const ways = ['money', 'things', 'hands', 'knowledge'] as const;

const tags = {
  ...chatTag,
  unfinished: (chunks: ReactNode) => (
    <Link href={{ pathname: '/progress', hash: 'unfinished' }} className="underline">
      {chunks}
    </Link>
  ),
};

export function Help() {
  const t = useTranslations('Help');

  return (
    <section id="help" className="px-5 py-20 sm:px-10 sm:py-28">
      <h2 className="bulbs text-[min(3.75rem,18vw)] sm:text-8xl">{t('title')}</h2>
      <p className="mt-10 max-w-[40ch] text-2xl font-bold sm:text-3xl">{t('lead')}</p>
      <Rows
        rows={ways.map((way) => ({
          id: way,
          term: t(`${way}.way`),
          text: t.rich(`${way}.text`, tags),
        }))}
      />
      <h3 className="mt-12 text-2xl font-bold">{t('resident.title')}</h3>
      <p className="mt-4 max-w-[38rem] text-xl">{t('resident.text')}</p>
    </section>
  );
}
