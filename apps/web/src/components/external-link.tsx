import { ArrowUpRight } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';

interface Props {
  href: string;
  className?: string;
  children: ReactNode;
}

/** Every link to another site: opens in a new tab and says so, to the eye and to a screen reader. */
export function ExternalLink({ href, className, children }: Props) {
  const t = useTranslations('Links');

  return (
    <a href={href} target="_blank" rel="noopener" className={className}>
      {children}
      {/* The word joiner keeps the arrow on the line of the last word. */}
      <span className="whitespace-nowrap">
        {'\u2060'}
        <ArrowUpRight aria-hidden className="ml-0.5 inline size-[0.8em] align-baseline" />
      </span>
      <span className="sr-only"> ({t('newTab')})</span>
    </a>
  );
}
