'use client';

import { useTranslations } from 'next-intl';
import { useCallback, useRef, useState, type ComponentType, type ReactNode } from 'react';
import { flushSync } from 'react-dom';

type Game = ComponentType<{
  onOpen: () => void;
  onFail: (error: unknown) => void;
  onClose: () => void;
}>;

/** Wraps the photo of the hoist. Nothing of the game is downloaded until it is asked for. */
export function PlayablePhoto({ children }: { children: ReactNode }) {
  const t = useTranslations('Hoist');
  const [state, setState] = useState<'photo' | 'loading' | 'opening' | 'failed' | 'playing'>(
    'photo',
  );
  const [Game, setGame] = useState<Game>();
  const start = useRef<HTMLButtonElement>(null);

  const onOpen = useCallback(() => {
    setState('playing');
  }, []);
  const onFail = useCallback((error: unknown) => {
    setState('failed');
    throw error;
  }, []);

  async function play() {
    setState('loading');
    try {
      const [{ HoistGame }, { loadLayers }] = await Promise.all([
        import('./game'),
        import('./layers'),
      ]);
      await loadLayers();
      setGame(() => HoistGame);
      setState('opening');
    } catch (error) {
      setState('failed');
      throw error;
    }
  }

  const isLoading = state === 'loading' || state === 'opening';
  return (
    <div className="relative overflow-hidden">
      {children}
      {(state === 'opening' || state === 'playing') && Game !== undefined && (
        <Game
          onOpen={onOpen}
          onFail={onFail}
          onClose={() => {
            flushSync(() => {
              setState('photo');
            });
            start.current?.focus({ preventScroll: true });
          }}
        />
      )}
      {state !== 'playing' && (
        <button
          ref={start}
          type="button"
          aria-disabled={isLoading}
          onClick={() => {
            if (!isLoading) void play();
          }}
          className="absolute right-4 bottom-4 min-h-12 cursor-pointer bg-background px-5 py-2 text-base font-medium text-foreground outline-none focus-visible:ring-4 focus-visible:ring-foreground sm:right-8"
        >
          {t(isLoading ? 'loading' : state === 'failed' ? 'failed' : 'start')}
        </button>
      )}
    </div>
  );
}
