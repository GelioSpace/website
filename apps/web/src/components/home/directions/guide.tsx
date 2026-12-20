'use client';

import { useTranslations } from 'next-intl';
import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';

import { chatTag } from '@/components/chat-tag';
import { cn } from '@/lib/utils';

import { photos } from './walk/photos';
import { shotFor } from './walk/shots';
import { Slides } from './walk/slides';

const steps = ['metro', 'turn', 'gate', 'hangar'] as const;

// The map weighs more than the rest of the page's code, so it comes only to those who scroll to it.
const MapCanvas = lazy(() => import('./map/canvas'));

/** Holds the room of the map and its button, so nothing jumps when they arrive. */
const MapSpace = () => (
  <div className="night mb-15 h-[min(34rem,65svh)] bg-background xl:h-[min(40rem,65svh)]" />
);

function useNearScreen() {
  const ref = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);

  useEffect(() => {
    if (!ref.current) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        setNear(true);
        observer.disconnect();
      },
      { rootMargin: '600px' },
    );
    observer.observe(ref.current);
    return () => {
      observer.disconnect();
    };
  }, []);

  return { ref, near };
}

/** The way from the metro in words and on a map, one step at a time. */
export function RouteGuide({ closeLabel }: { closeLabel: string }) {
  const t = useTranslations();
  const { ref, near } = useNearScreen();
  const [active, setActive] = useState<number>();
  const [photo, setPhoto] = useState<number>();
  const text = active === undefined ? undefined : steps[active];

  const walk = useCallback((left: number) => {
    setPhoto(shotFor(left));
  }, []);

  const choice = (step: number | undefined, label: string, name?: string) => (
    <button
      key={label}
      type="button"
      aria-label={name}
      aria-pressed={active === step}
      onClick={() => {
        setActive(step);
        const first = photos.findIndex((shot) => shot.step === step);
        setPhoto(first === -1 ? undefined : first);
      }}
      className="min-h-12 min-w-12 cursor-pointer border-2 border-foreground px-3 text-base font-bold aria-pressed:bg-foreground aria-pressed:text-background"
    >
      {label}
    </button>
  );

  return (
    <>
      <ol className="list-decimal space-y-2 pl-6">
        {steps.map((step, index) => (
          <li key={step} className={cn(active === index && 'xl:font-bold')}>
            {t.rich(`Route.${step}`, chatTag)}
          </li>
        ))}
      </ol>
      <div ref={ref} className="xl:absolute xl:inset-y-0 xl:right-0 xl:left-[min(44rem,56%)]">
        <div className="flex flex-col gap-3 xl:sticky xl:top-10">
          <div className="flex flex-wrap gap-2">
            {choice(undefined, t('RouteMap.whole'))}
            {steps.map((_, index) =>
              choice(index, `${index + 1}`, t('RouteMap.step', { number: index + 1 })),
            )}
          </div>
          <p aria-live="polite" className="xl:sr-only">
            {/* Plain words: on a wide screen this is hidden from the eye, and a link here would still take focus. */}
            {text && t.rich(`Route.${text}`, { chat: (chunks) => chunks })}
          </p>
          {near ? (
            <Suspense fallback={<MapSpace />}>
              <MapCanvas
                step={active}
                photo={photo === undefined ? undefined : photos[photo]}
                onFollow={() => {
                  setActive(undefined);
                }}
                onWalk={walk}
              />
            </Suspense>
          ) : (
            <MapSpace />
          )}
        </div>
      </div>
      <Slides
        shown={photo}
        closeLabel={closeLabel}
        onTurn={(index) => {
          setPhoto(index);
          setActive(photos[index]?.step);
        }}
      />
    </>
  );
}
