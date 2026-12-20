import { useTranslations } from 'next-intl';

import { Rows } from './rows';

const occasions = ['winter', 'work', 'safety'] as const;

export function Clothes() {
  const t = useTranslations('Clothes');

  return (
    <section id="clothes" className="px-5 pt-20 sm:px-10 sm:pt-28">
      <h2 className="bulbs text-[min(3.75rem,18vw)] sm:text-8xl">{t('title')}</h2>
      <Rows
        rows={occasions.map((occasion) => ({
          id: occasion,
          term: t(`${occasion}.when`),
          text: t(`${occasion}.text`),
        }))}
      />
    </section>
  );
}
