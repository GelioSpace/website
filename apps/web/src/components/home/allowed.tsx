import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';

import { Rows } from './rows';

const questions = [
  'look',
  'tools',
  'alone',
  'borrow',
  'materials',
  'leave',
  'kids',
  'dog',
  'photos',
  'smoke',
  'drink',
  'food',
  'event',
] as const;

const tags = {
  nearby: (chunks: ReactNode) => (
    <a href="#food" className="underline">
      {chunks}
    </a>
  ),
};

/** The heading starts the question and each term finishes it. */
export function Allowed() {
  const t = useTranslations('Allowed');

  return (
    <section id="allowed" className="px-5 py-20 sm:px-10 sm:py-28">
      <h2 className="bulbs text-[min(3.75rem,18vw)] sm:text-8xl">{t('title')}</h2>
      <Rows
        rows={questions.map((question) => ({
          id: question,
          term: t(`${question}.question`),
          text: t.rich(`${question}.answer`, tags),
        }))}
      />
    </section>
  );
}
