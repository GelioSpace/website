import { openDay } from '@geliospace/space';
import { useFormatter, useLocale, useTranslations } from 'next-intl';

import { LanguageSwitch } from '@/components/language-switch';
import { Link } from '@/i18n/routing';
import { cn } from '@/lib/utils';

import { done, unfinished } from './data';

const years = [...Map.groupBy(done, ({ year }) => year)];

// The items hang on a wire like the bulbs in the hangar: lit when done, empty when not.
const wire = 'mt-8 ml-2 max-w-[38rem] space-y-10 border-l-2 border-foreground pl-8 sm:pl-10';
const bulb =
  'relative before:absolute before:top-1.5 before:-left-[calc(2rem+1px)] before:size-4 before:-translate-x-1/2 before:rounded-full before:border-2 before:border-foreground sm:before:-left-[calc(2.5rem+1px)]';

export function Timeline() {
  const t = useTranslations();
  const format = useFormatter();
  const locale = useLocale();

  function monthName(year: number, month: number) {
    return format.dateTime(new Date(Date.UTC(year, month - 1, 15)), { month: 'long' });
  }

  return (
    <>
      <header className="flex flex-col gap-2 px-5 pt-5 sm:flex-row sm:items-baseline sm:justify-between sm:px-10 sm:pt-8">
        <Link href="/" className="py-1 text-xl font-bold hover:underline">
          Geliospace
        </Link>
        <LanguageSwitch label={t('Home.languages')} />
      </header>

      <main className="px-5 pb-5 sm:px-10 sm:pb-8">
        <h1 className="bulbs mt-16 text-[min(3.75rem,18vw)] sm:mt-24 sm:text-8xl">
          {t('Progress.title')}
        </h1>

        <div className="mt-16 space-y-20 pb-16 sm:pb-20">
          {years.map(([year, items]) => (
            <section key={year}>
              <h2 className="text-3xl font-bold tabular-nums sm:text-4xl">{year}</h2>
              <ol className={wire}>
                {items.map(({ month, name, note }) => (
                  <li key={name.en} className={cn(bulb, 'before:bg-foreground')}>
                    <p>{monthName(year, month)}</p>
                    <h3 className="text-2xl font-bold">{name[locale]}</h3>
                    <p className="mt-1 text-xl">{note[locale]}</p>
                  </li>
                ))}
              </ol>
            </section>
          ))}

          <section id="unfinished">
            <h2 className="text-3xl font-bold sm:text-4xl">{t('Progress.unfinished')}</h2>
            <ul className={wire}>
              {unfinished.map(({ name, note }) => (
                <li key={name.en} className={cn(bulb, 'before:bg-background')}>
                  <h3 className="text-2xl font-bold">{name[locale]}</h3>
                  <p className="mt-1 text-xl">{note[locale]}</p>
                </li>
              ))}
            </ul>
          </section>

          <section className="text-xl">
            <h2 className="text-3xl font-bold sm:text-4xl">{t('Progress.visit')}</h2>
            <p className="mt-4">{t('Space.schedule', openDay)}</p>
            <Link
              href={{ pathname: '/', hash: 'directions' }}
              className="mt-2 inline-block py-1 underline"
            >
              {t('Home.where')}
            </Link>
          </section>
        </div>
      </main>
    </>
  );
}
