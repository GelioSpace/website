'use client';

import { useFormatter, useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';

import type { Now as State } from '@/lib/now';

/** Until it is known, and when it cannot be known, the page says what is true on any day. */
export function Now({ otherwise }: { otherwise: string }) {
  const t = useTranslations('Now');
  const format = useFormatter();
  const now = useNow();
  if (!now) return otherwise;

  const degrees = (celsius: number) =>
    format.number(celsius, {
      style: 'unit',
      unit: 'celsius',
      maximumFractionDigits: 0,
      signDisplay: 'negative',
    });
  const { office, downstairs } = now.temperature;
  return [
    t(now.open ? 'open' : 'closed'),
    office !== undefined && downstairs !== undefined
      ? t('both', { office: degrees(office), downstairs: degrees(downstairs) })
      : office !== undefined
        ? t('office', { degrees: degrees(office) })
        : downstairs !== undefined && t('downstairs', { degrees: degrees(downstairs) }),
  ]
    .filter(Boolean)
    .join(' ');
}

function useNow(): State | undefined {
  const [now, setNow] = useState<State>();

  useEffect(() => {
    const gone = new AbortController();
    // Someone who comes back to the tab an hour later should not read what was true then.
    const ask = async () => {
      if (document.visibilityState !== 'visible') return;
      try {
        setNow(await fetchNow(gone.signal));
      } catch (error) {
        if (gone.signal.aborted) return;
        setNow(undefined);
        reportError(error);
      }
    };
    const askNow = () => void ask();
    askNow();
    document.addEventListener('visibilitychange', askNow);
    return () => {
      gone.abort();
      document.removeEventListener('visibilitychange', askNow);
    };
  }, []);

  return now;
}

async function fetchNow(gone: AbortSignal): Promise<State | undefined> {
  const response = await fetch('/now.json', {
    signal: AbortSignal.any([gone, AbortSignal.timeout(10_000)]),
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  if (response.status === 204) return undefined;
  const { nowSchema } = await import('@/lib/now');
  return nowSchema.parse(await response.json());
}
