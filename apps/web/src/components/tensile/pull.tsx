'use client';

import { RotateCw } from 'lucide-react';
import { useCallback, useEffect, useRef } from 'react';

import { buttonVariants } from '@/components/ui/button';
import bellowsPicture from '@/images/tensile/bellows.webp';
import frame from '@/images/tensile/frame.webp';
import machine from '@/images/tensile/machine.webp';
import specimenPicture from '@/images/tensile/specimen.webp';
import { stillness } from '@/lib/stillness';
import { cn } from '@/lib/utils';

import * as bellows from './bellows';
import { Cutout, cutout, heightOf, Layer, layer, percent } from './layers';
import { column, crosshead, cylinder, project, unit, view, stroke, type Point } from './machine';
import {
  breaksAt,
  foot,
  halves,
  isTorn,
  pulledAfter,
  pullTakes,
  shakenAfter,
  stretched,
  sheet,
} from './specimen';

const width = view.width * unit;
const height = view.height * unit;
// What stands in front of the moving frame: the crosshead it goes through, the cylinder on top of that
// and the right column.
const { x, z, bottom, top } = crosshead;
const box = [
  project(-x, bottom, z),
  project(x, bottom, z),
  project(x, bottom, -z),
  project(x, top, -z),
  project(-x, top, -z),
  project(-x, top, z),
];
const upright = (middle: number, radius: number, from: number, to: number): Point[] => [
  { x: middle - radius * unit, y: to },
  { x: middle + radius * unit, y: to },
  { x: middle + radius * unit, y: from },
  { x: middle - radius * unit, y: from },
];
const cap = upright(
  project(0, top).x,
  cylinder.radius,
  project(0, cylinder.top).y,
  project(0, top).y,
);
const post = upright(
  project(column.x, bottom).x,
  column.radius,
  project(column.x, bottom).y,
  project(column.x, column.bottom).y,
);
// One outline that goes round all three, back to the first corner after each.
const corners = [box, cap, post].flatMap((shape) => [
  ...shape,
  ...shape.slice(0, 1),
  ...box.slice(0, 1),
]);
const inFront = `polygon(${corners
  .map((corner) => `${percent(corner.x, width)} ${percent(corner.y, height)}`)
  .join(',')})`;

const lift = (pulled: number) => project(0, pulled).y - project(0, 0).y;

const moved = (pulled: number) => `translateY(${heightOf(lift(pulled))})`;

/** The machine pulls 404 apart once, and again when asked. */
export function Pull({ again, className }: { again: string; className?: string }) {
  const scene = useRef<HTMLDivElement>(null);
  const mover = useRef<HTMLImageElement>(null);
  const whole = useRef<HTMLDivElement>(null);
  const specimen = useRef<HTMLImageElement>(null);
  const torn = useRef<HTMLDivElement>(null);
  const upper = useRef<HTMLDivElement>(null);
  const gaiter = useRef<HTMLDivElement>(null);
  const folds = useRef<HTMLImageElement>(null);
  const running = useRef(0);

  const draw = useCallback((pulled: number) => {
    if (
      mover.current === null ||
      whole.current === null ||
      specimen.current === null ||
      torn.current === null ||
      upper.current === null ||
      gaiter.current === null ||
      folds.current === null
    ) {
      return;
    }
    const { longer, ...stage } = stretched(pulled);
    specimen.current.style.transform = cutout(sheet, stage);
    whole.current.style.transform = `scaleY(${longer.toFixed(5)})`;
    whole.current.style.opacity = isTorn(pulled) ? '0' : '1';
    torn.current.style.opacity = isTorn(pulled) ? '1' : '0';
    upper.current.style.transform = moved(pulled - breaksAt);
    mover.current.style.transform = moved(pulled);
    const { longer: opened, ...unfolded } = bellows.extended(pulled);
    folds.current.style.transform = cutout(bellows.sheet, unfolded);
    gaiter.current.style.transform = `scaleY(${opened.toFixed(5)})`;
  }, []);

  const pull = useCallback(
    (delay: number) => {
      cancelAnimationFrame(running.current);
      if (stillness()) {
        draw(stroke);
        return;
      }
      let started: number | undefined;
      const step = (now: number) => {
        started ??= now + delay;
        const seconds = (now - started) / 1000;
        const pulled = pulledAfter(seconds);
        draw(pulled);
        scene.current?.style.setProperty(
          'transform',
          `translateY(${heightOf(shakenAfter(seconds) * unit)})`,
        );
        if (seconds < pullTakes) running.current = requestAnimationFrame(step);
      };
      running.current = requestAnimationFrame(step);
    },
    [draw],
  );

  useEffect(() => {
    let isGone = false;
    const pictures = [machine, frame, specimenPicture, bellowsPicture].map(({ src }) => {
      const picture = new window.Image();
      picture.src = src;
      return picture.decode();
    });
    const startWhenDrawn = async () => {
      await Promise.all(pictures);
      if (!isGone) pull(900);
    };
    void startWhenDrawn();
    return () => {
      isGone = true;
      cancelAnimationFrame(running.current);
    };
  }, [pull]);

  return (
    <div className={cn('@container relative overflow-hidden', className)}>
      <div
        ref={scene}
        aria-hidden="true"
        className="absolute bottom-0 left-1/2 will-change-transform h-[186%] -translate-x-[51%] translate-y-[18%] sm:h-[min(118%,205cqw)] sm:translate-y-[15%]"
        style={{ aspectRatio: `${width} / ${height}` }}
      >
        <Layer picture={machine} />
        <div ref={whole} className={layer} style={{ transformOrigin: `0 ${heightOf(foot)}` }}>
          <Cutout sheet={sheet} picture={specimenPicture} ref={specimen} stage={stretched(0)} />
        </div>
        <div ref={torn} className={layer} style={{ opacity: 0 }}>
          <Cutout sheet={sheet} picture={specimenPicture} stage={halves.lower} />
          <div ref={upper} className={layer}>
            <Cutout sheet={sheet} picture={specimenPicture} stage={halves.upper} />
          </div>
        </div>
        <Layer ref={mover} picture={frame} />
        <Layer picture={machine} style={{ clipPath: inFront }} />
        <div
          ref={gaiter}
          className={layer}
          style={{ transformOrigin: `0 ${heightOf(bellows.foot)}` }}
        >
          <Cutout
            ref={folds}
            sheet={bellows.sheet}
            picture={bellowsPicture}
            stage={bellows.extended(0)}
          />
        </div>
      </div>
      <button
        type="button"
        aria-label={`404: ${again}`}
        onClick={() => {
          pull(250);
        }}
        className={cn(
          buttonVariants(),
          'absolute top-4 right-4 min-h-12 gap-2 border-2 border-(--sun) px-5 text-base',
        )}
      >
        404 <RotateCw aria-hidden className="size-5" />
      </button>
    </div>
  );
}
