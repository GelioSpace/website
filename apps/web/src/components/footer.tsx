import { email, links } from '@geliospace/space';
import { useTranslations } from 'next-intl';

import { ExternalLink } from './external-link';

export function Footer() {
  const t = useTranslations();

  return (
    <footer className="px-5 pb-10 sm:px-10">
      <p className="text-lg">
        {t('Links.withoutTelegram')}{' '}
        <a href={`mailto:${email}`} className="inline-block py-1.5 underline">
          {email}
        </a>
      </p>
      <ul className="mt-2 flex flex-wrap gap-x-8 gap-y-1 text-lg [&_a]:inline-block [&_a]:py-1.5 [&_a]:underline">
        <li>
          <ExternalLink href={links.live}>{t('Links.live')}</ExternalLink>
        </li>
        <li>
          <ExternalLink href={links.lore}>{t('Links.lore')}</ExternalLink>
        </li>
        <li>
          <ExternalLink href={links.github}>{t('Links.github')}</ExternalLink>
        </li>
      </ul>
    </footer>
  );
}
