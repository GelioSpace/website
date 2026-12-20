import { useLocale, useTranslations } from 'next-intl';
import type { ReactNode } from 'react';

import { Rows } from '../rows';
import { cases } from './cases';

const offers = ['tools', 'advice', 'hands'] as const;
const refusals = ['repairs', 'shelter'] as const;

const tags = {
  inventory: (chunks: ReactNode) => (
    <a href="#inventory" className="underline">
      {chunks}
    </a>
  ),
};

export function Visit() {
  const t = useTranslations('Visit');
  const locale = useLocale();

  return (
    <section id="visit" className="px-5 sm:px-10">
      <h2 className="bulbs text-[min(3.75rem,18vw)] sm:text-8xl">{t('title')}</h2>
      <p className="mt-10 max-w-[40ch] text-2xl font-bold sm:text-3xl">{t('lead')}</p>
      <Rows
        rows={cases.map(({ item, name, text }) => ({
          id: item,
          term: (
            <a href={`#${item}`} className="underline">
              {name[locale]}
            </a>
          ),
          text: text[locale],
        }))}
      />
      <div className="mt-12 grid gap-x-16 gap-y-12 lg:grid-cols-2">
        <div className="max-w-[38rem]">
          <h3 className="text-2xl font-bold">{t('offers.title')}</h3>
          <ul className="mt-4 text-xl">
            {offers.map((offer) => (
              <li key={offer} className="border-t border-foreground py-4">
                {t.rich(`offers.${offer}`, tags)}
              </li>
            ))}
          </ul>
        </div>
        <div className="max-w-[38rem]">
          <h3 className="text-2xl font-bold">{t('refusals.title')}</h3>
          <ul className="mt-4 text-xl">
            {refusals.map((refusal) => (
              <li key={refusal} className="border-t border-foreground py-4">
                {t(`refusals.${refusal}`)}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
