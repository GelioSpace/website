import { openDay } from '@geliospace/space';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';

import { chatTag } from '@/components/chat-tag';

import { Rows } from './rows';

const steps = ['when', 'write', 'entrance', 'who', 'next', 'busy', 'alone'] as const;

const tags = {
  ...chatTag,
  directions: (chunks: ReactNode) => (
    <a href="#directions" className="underline">
      {chunks}
    </a>
  ),
};

export function FirstTime() {
  const t = useTranslations('FirstTime');

  return (
    <section id="first-time" className="px-5 pt-20 sm:px-10 sm:pt-28">
      <h2 className="bulbs text-[min(3.75rem,18vw)] sm:text-8xl">{t('title')}</h2>
      <p className="mt-10 max-w-[40ch] text-2xl font-bold sm:text-3xl">{t('lead')}</p>
      <Rows
        rows={steps.map((step) => ({
          id: step,
          term: t(`${step}.term`),
          text: t.rich(`${step}.text`, { ...tags, opens: openDay.opens }),
        }))}
      />
    </section>
  );
}
