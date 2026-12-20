import { useTranslations } from 'next-intl';

import { Link } from '@/i18n/routing';

export function About() {
  const t = useTranslations();

  return (
    <section className="px-5 py-20 sm:px-10 sm:py-28">
      <h2 className="bulbs text-[min(3.75rem,18vw)] sm:text-8xl">{t('About.title')}</h2>
      <div className="mt-10 grid gap-x-16 gap-y-12 lg:grid-cols-2">
        <div>
          <p className="max-w-[30ch] text-2xl font-bold sm:text-3xl">{t('About.what')}</p>
          <p className="mt-6 max-w-[38rem] text-xl">{t('About.origin')}</p>
          <p className="mt-6 text-xl">
            <Link href="/progress" className="underline">
              {t('Progress.title')}
            </Link>
          </p>
        </div>
        <div>
          <h3 className="text-2xl font-bold">{t('People.title')}</h3>
          <div className="mt-4 max-w-[38rem] space-y-4 text-xl">
            <p>{t('People.who')}</p>
            <p>{t('People.hosts')}</p>
            <p>{t('People.language')}</p>
          </div>
        </div>
      </div>
    </section>
  );
}
