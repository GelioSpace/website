'use client';

import { useTranslations } from 'next-intl';
import { useCallback, useEffect, useRef, useState } from 'react';

import { Controls } from './controls';
import { Pendant } from './pendant/pendant';
import type { Direction } from './physics';
import { HoistScene } from './scene';

interface Note {
  text: 'phasesSwapped' | 'phasesFixed';
  shownAt: number;
}

/** Long enough for somebody who is watching the hook and has to notice the note first. */
function readingTime(text: string): number {
  return 1500 + text.length * 70;
}

/** A bar shows how much of it has passed. */
const repairTime = 1750;

const nothing: ReadonlySet<Direction> = new Set();

interface HoistGameProps {
  /** Everything is ready and begins to appear. */
  onOpen: () => void;
  onFail: (error: unknown) => void;
  onClose: () => void;
}

/** The photo of the hoist with a working hoist in it. */
export function HoistGame({ onOpen, onFail, onClose }: HoistGameProps) {
  const t = useTranslations('Hoist');
  const [controls] = useState(() => new Controls());
  const [held, setHeld] = useState(nothing);
  const [note, setNote] = useState<Note>();
  const socket = useRef<HTMLSpanElement>(null);
  const wake = useRef<() => void>(undefined);

  const [isOpen, setIsOpen] = useState(false);
  const remote = useRef<HTMLDivElement>(null);

  const onReady = useCallback(
    (start: () => void) => {
      wake.current = start;
      setIsOpen(true);
      onOpen();
    },
    [onOpen],
  );
  useEffect(() => {
    if (isOpen) remote.current?.querySelector('button')?.focus();
  }, [isOpen]);
  const changed = useCallback(() => {
    setHeld(new Set(controls.pressed));
    wake.current?.();
  }, [controls]);

  useEffect(() => {
    // Otherwise the hoist keeps going after the reader has switched to another window.
    const stop = () => {
      if (controls.pressed.size === 0) return;
      controls.releaseAll();
      changed();
    };
    window.addEventListener('blur', stop);
    return () => {
      window.removeEventListener('blur', stop);
    };
  }, [controls, changed]);

  useEffect(() => {
    // Listens on the window: a mouse leaves the focus outside the game.
    const closeOnEscape = (event: KeyboardEvent) => {
      // An open photo takes the key for itself.
      if (event.key !== 'Escape' || document.querySelector('dialog[open]') !== null) return;
      onClose();
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => {
      window.removeEventListener('keydown', closeOnEscape);
    };
  }, [onClose]);

  useEffect(() => {
    if (note === undefined) return;
    const swapped = note.text === 'phasesSwapped';
    const time = swapped ? repairTime : readingTime(t(note.text)) * 2;
    const timer = setTimeout(
      () => {
        if (swapped) {
          controls.fixPhases();
          // The hook must not turn round under a finger: it stops, and "down" has to be pressed again.
          controls.releaseAll();
          changed();
          setNote({ text: 'phasesFixed', shownAt: performance.now() });
        } else setNote(undefined);
      },
      Math.max(0, note.shownAt + time - performance.now()),
    );
    return () => {
      clearTimeout(timer);
    };
  }, [note, changed, controls, t]);

  return (
    <div
      inert={!isOpen}
      className={`@container-size absolute inset-0 select-none [-webkit-touch-callout:none] ${isOpen ? 'animate-appear' : 'opacity-0'}`}
    >
      <HoistScene controls={controls} socket={socket} onReady={onReady} onFail={onFail} />
      {/* On a small photo the remote is smaller and lower, under the hook and beside the button. */}
      <div
        ref={remote}
        className="absolute bottom-20 left-1/2 origin-bottom -translate-x-1/2 [@container(max-height:38rem)]:bottom-4 [@container(max-height:38rem)]:left-[38%] [@container(max-height:38rem)]:scale-62"
      >
        <Pendant
          socket={socket}
          held={held}
          onPress={(direction) => {
            const before = controls.phases;
            controls.press(direction);
            if (controls.phases !== before) {
              setNote({ text: 'phasesSwapped', shownAt: performance.now() });
            }
            changed();
          }}
          onRelease={(direction) => {
            controls.release(direction);
            changed();
          }}
        />
      </div>
      <p
        role="status"
        className="absolute inset-x-4 top-4 ml-auto w-fit sm:left-[42%] bg-background px-3 py-2 text-base text-foreground empty:hidden sm:right-8"
      >
        {note === undefined ? null : t(note.text)}
        {note?.text === 'phasesSwapped' && (
          <span aria-hidden className="mt-2 mb-1 block h-1.5 bg-foreground/25">
            <span
              className="block h-full origin-left animate-fill bg-foreground"
              style={{ animationDuration: `${String(repairTime)}ms` }}
            />
          </span>
        )}
      </p>
      <button
        type="button"
        onClick={onClose}
        className="absolute right-4 bottom-4 min-h-12 [@container(max-height:38rem)]:max-w-[calc(62%-4rem)] cursor-pointer bg-foreground px-4 py-2 text-base font-medium text-background outline-none focus-visible:ring-4 focus-visible:ring-background sm:right-8"
      >
        {t('stop')}
      </button>
    </div>
  );
}
