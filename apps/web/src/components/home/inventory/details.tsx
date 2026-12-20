import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';

/** Opens in place, so nothing covers the photos and it works without JavaScript. */
export function Details({ name, children }: { name: string; children: ReactNode }) {
  const t = useTranslations();

  return (
    <details className="group">
      <summary className="w-fit cursor-pointer list-none py-1 text-(--sun) underline decoration-dotted underline-offset-4 group-open:decoration-solid hover:decoration-solid [&::-webkit-details-marker]:hidden">
        {t('Home.details')}
        <span className="sr-only">: {name}</span>
      </summary>
      <div className="mt-2 mb-4 max-w-[38rem] text-lg whitespace-pre-line text-foreground">
        {children}
      </div>
    </details>
  );
}
