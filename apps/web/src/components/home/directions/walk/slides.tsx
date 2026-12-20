'use client';

import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useRef } from 'react';

import { Photo } from '@/components/photo';
import { stillness } from '@/lib/stillness';

import { photos } from './photos';

interface Props {
  /** The photo to show. Undefined until somebody asks for one: then the first is simply there. */
  shown: number | undefined;
  /** Called when the person turns to another photo themselves. */
  onTurn: (index: number) => void;
  closeLabel: string;
}

/** What the last stretch looks like, one photo at a time. */
export function Slides({ shown = 0, onTurn, closeLabel }: Props) {
  const t = useTranslations('Walk');
  const strip = useRef<HTMLUListElement>(null);
  /** Where the strip is being scrolled to by the page, so that it is not taken for a swipe. */
  const heading = useRef<number>(undefined);

  useEffect(() => {
    const list = strip.current;
    if (!list || Math.round(list.scrollLeft / list.clientWidth) === shown) return;
    heading.current = shown;
    list.scrollTo({
      left: shown * list.clientWidth,
      behavior: stillness() ? 'instant' : 'smooth',
    });
  }, [shown]);

  const settle = () => {
    const list = strip.current;
    if (!list) return;
    const index = Math.round(list.scrollLeft / list.clientWidth);
    if (heading.current !== undefined) {
      if (index === heading.current) heading.current = undefined;
      return;
    }
    if (index !== shown) onTurn(index);
  };

  const letGo = () => {
    heading.current = undefined;
  };

  const turn = (by: number, label: string, Icon: typeof ChevronLeft) => {
    const next = shown + by;
    const possible = next >= 0 && next < photos.length;
    return (
      <button
        type="button"
        aria-label={label}
        aria-disabled={!possible}
        onClick={() => {
          if (possible) onTurn(next);
        }}
        className="grid size-12 cursor-pointer place-items-center border-2 border-foreground aria-disabled:cursor-default aria-disabled:opacity-40"
      >
        <Icon aria-hidden className="size-6" />
      </button>
    );
  };

  return (
    <section aria-labelledby="walk" className="space-y-3 pt-2">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <h3 id="walk" className="mr-auto text-2xl font-bold">
          {t('title')}
        </h3>
        <div className="flex items-center gap-3">
          {turn(-1, t('previous'), ChevronLeft)}
          <span className="text-base tabular-nums">
            {t('count', { number: shown + 1, total: photos.length })}
          </span>
          {turn(1, t('next'), ChevronRight)}
        </div>
      </div>
      <ul
        ref={strip}
        onScroll={settle}
        onPointerDown={letGo}
        onWheel={letGo}
        className="flex snap-x snap-mandatory [scrollbar-width:none] overflow-x-auto overscroll-x-contain"
      >
        {photos.map(({ id, src }, index) => (
          <li key={id} inert={index !== shown} className="w-full shrink-0 snap-start snap-always">
            <Photo src={src} alt={t(`${id}.alt`)} closeLabel={closeLabel} />
            <p className="mt-3">{t(`${id}.text`)}</p>
          </li>
        ))}
      </ul>
      <p className="text-base">{t('taken')}</p>
    </section>
  );
}
