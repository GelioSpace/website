'use client';

import { useEffect, useRef, type RefObject } from 'react';

import { Cable, settling } from './cable/physics';
import { Beam } from './beam';
import { CablePicture } from './cable/picture';
import { depthWhere, photo, placeAt, project, ride, type Point, type Vector } from './camera';
import type { Controls } from './controls';
import { CranePicture } from './crane/picture';
import { bracketAt, type Window } from './crane/pose';
import { Layer } from './layer';
import { advance, isStill, parkedHoist, trolley, type Hoist } from './physics';
import { drawShadow, Shadow } from './shadow';

// Measured in the photo.
const ropes: { top: Point; bottom: Point }[] = [
  { top: { x: 574, y: 372 }, bottom: { x: 467, y: 893 } },
  { top: { x: 668, y: 352 }, bottom: { x: 570, y: 930 } },
];

/**
 * At the remote when it is drawn in its full size. Beside a smaller photo the same remote is held
 * nearer, and drawn smaller it is farther away.
 */
const metresPerPixel = 0.0008;
/** The way of the sleeve, down into the leaning remote, metres: right, down, away. */
const intoSleeve: Vector = [0, 0.022, -0.01];
/** The cable is still straight for a moment after it has come out. */
const outOfSleeve: Vector = [0, -0.011, 0.005];

const longestFrame = 0.05;
/** How much of the settling is worked out in one go: a few milliseconds of work. */
const settlingAtOnce = 0.25;

interface SceneProps {
  controls: Controls;
  /** Where the cable goes into the remote. */
  socket: RefObject<HTMLElement | null>;
  /** Called once everything is drawn, with the function that sets a resting hoist in motion. */
  onReady: (wake: () => void) => void;
  onFail: (error: unknown) => void;
}

/** The hoist from the photo, drawn over the photo. */
export function HoistScene({ controls, socket, onReady, onFail }: SceneProps) {
  const svg = useRef<SVGSVGElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const craneCanvas = useRef<HTMLCanvasElement>(null);
  const cableCanvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const picture = svg.current;
    const held = socket.current;
    if (picture === null || held === null) return;
    if (stage.current === null || craneCanvas.current === null || cableCanvas.current === null) {
      return;
    }
    const [wireOn, craneOn] = [cableCanvas.current, craneCanvas.current];
    const move = createPainter(stage.current);
    const hoist = parkedHoist();
    const damping = matchMedia('(prefers-reduced-motion: reduce)').matches ? 3 : 0.35;
    let closed = false;
    let stop = () => {
      closed = true;
    };

    // All of this takes a while on a slow computer. The page must not freeze meanwhile, so it is done
    // piece by piece, and nothing is shown before everything is ready.
    const prepare = async () => {
      let view = measure(picture, held);
      let cable = hangCable(view, hoist);
      for (let left = settling; left > 0; left -= settlingAtOnce) {
        cable.advance(bracketAt(hoist.trolley), settlingAtOnce);
        await pause();
        if (closed) return;
      }
      const wire = CablePicture.on(wireOn);
      await pause();
      if (closed) return;
      const crane = CranePicture.on(craneOn);
      const draw = () => {
        move(hoist);
        crane?.draw(hoist.trolley, view.seen);
        wire?.draw(cable.places, view.seen);
      };
      let frame: number | undefined;
      let last = 0;
      let owed = 0;

      const run = (now: number) => {
        owed += Math.min((now - last) / 1000, longestFrame);
        last = now;
        const whole = Math.floor(owed * 240) / 240;
        owed -= whole;
        advance(hoist, controls.motors, whole, damping);
        cable.advance(bracketAt(hoist.trolley), whole);
        draw();
        const resting = controls.motors.size === 0 && whole > 0 && isStill(hoist) && cable.isStill;
        frame = resting ? undefined : requestAnimationFrame(run);
      };

      draw();
      // Calls back at once, and then whenever the remote gets to another place in the picture.
      const resized = new ResizeObserver(() => {
        const now = measure(picture, held);
        if (isSame(view, now)) return;
        view = now;
        cable = hangCable(view, hoist);
        cable.advance(bracketAt(hoist.trolley), settling);
        draw();
      });
      resized.observe(picture);
      stop = () => {
        resized.disconnect();
        if (frame !== undefined) cancelAnimationFrame(frame);
      };
      onReady(() => {
        if (frame !== undefined) return;
        last = performance.now();
        frame = requestAnimationFrame(run);
      });
    };
    const start = async () => {
      try {
        await prepare();
      } catch (error) {
        onFail(error);
      }
    };
    void start();
    return () => {
      stop();
    };
  }, [controls, socket, onReady, onFail]);

  const whole = 'absolute inset-0 size-full';
  const frame = {
    viewBox: `0 0 ${String(photo.width)} ${String(photo.height)}`,
    preserveAspectRatio: 'xMidYMid slice',
    className: whole,
  };
  return (
    <div ref={stage} aria-hidden className="pointer-events-none absolute inset-0">
      <svg ref={svg} {...frame}>
        <Layer name="background" />
        <Layer name="room" />
        <Beam />
        <Shadow />
        <g stroke="#48413a" strokeLinecap="round">
          {ropes.map(({ top }) => (
            <line key={top.x} data-part="rope" />
          ))}
        </g>
      </svg>
      <canvas ref={craneCanvas} className={whole} />
      <svg {...frame}>
        <Layer name="lamp" />
        <g data-part="hook">
          <Layer name="hook" />
        </g>
        <g data-part="block">
          <Layer name="block" />
        </g>
      </svg>
      <canvas ref={cableCanvas} className={whole} />
    </div>
  );
}

/** How the photo lies on the screen, and where in it the remote is. */
interface View {
  seen: Window;
  /** Where the cable goes into the remote, in the photo. */
  entry: Point;
  /** How far away the remote is, metres. */
  depth: number;
}

function measure(picture: SVGSVGElement, socket: HTMLElement): View {
  const toPhoto = fromScreen(picture);
  const { left, top, width } = socket.getBoundingClientRect();
  const { x, y } = new DOMPoint(left, top).matrixTransform(toPhoto);
  const size = width / socket.offsetWidth;
  return {
    seen: visiblePart(picture),
    entry: { x, y },
    depth: depthWhere(metresPerPixel / (size * toPhoto.a)),
  };
}

/** Scrolling moves both and changes only the last digits. */
function isSame(a: View, b: View): boolean {
  const numbers = ({ seen, entry, depth }: View) => [
    seen.width,
    seen.height,
    entry.x,
    entry.y,
    depth * 1000,
  ];
  const other = numbers(b);
  return numbers(a).every((value, index) => Math.abs(value - (other[index] ?? NaN)) < 0.5);
}

function hangCable({ entry, depth }: View, hoist: Hoist): Cable {
  return new Cable(
    bracketAt(hoist.trolley),
    { mouth: placeAt(entry, depth, outOfSleeve), inside: placeAt(entry, depth, intoSleeve) },
    bracketAt(trolley.from),
  );
}

/** Lets the page do everything else it has to do. */
function pause(): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve);
  });
}

/** The photo covers the whole scene, so on most screens a part of it is cut off. */
function visiblePart(picture: SVGSVGElement): Window {
  const toPhoto = fromScreen(picture);
  const { left, top, right, bottom } = picture.getBoundingClientRect();
  const from = new DOMPoint(left, top).matrixTransform(toPhoto);
  const to = new DOMPoint(right, bottom).matrixTransform(toPhoto);
  return { x: from.x, y: from.y, width: to.x - from.x, height: to.y - from.y };
}

function fromScreen(picture: SVGSVGElement): DOMMatrix {
  const toScreen = picture.getScreenCTM();
  if (toScreen === null) throw new Error('The scene is not on the screen');
  return toScreen.inverse();
}

function createPainter(stage: HTMLElement): (hoist: Hoist) => void {
  const part = (name: string) => {
    const element = stage.querySelector(`[data-part="${name}"]`);
    if (element === null) throw new Error(`The scene has no ${name}`);
    return element;
  };
  const lines = [...stage.querySelectorAll('[data-part="rope"]')];
  const [block, hook, shadow] = [part('block'), part('hook'), part('shadow')];
  const photographed = look(parkedHoist());

  return (hoist) => {
    drawShadow(shadow, hoist);
    const now = look(hoist);
    const blockPose: Pose = {
      from: photographed.hook,
      to: now.hook,
      turn: now.lean - photographed.lean,
      size: now.hook.size / photographed.hook.size,
    };
    block.setAttribute('transform', toTransform(blockPose));
    hook.setAttribute('transform', toTransform(blockPose));
    for (const [index, rope] of ropes.entries()) {
      const line = lines[index];
      if (line === undefined) throw new Error('A rope is missing');
      const top = ride(rope.top, hoist.trolley);
      const bottom = place(rope.bottom, blockPose);
      line.setAttribute('x1', String(top.x));
      line.setAttribute('y1', String(top.y));
      line.setAttribute('x2', String(bottom.x));
      line.setAttribute('y2', String(bottom.y));
      line.setAttribute('stroke-width', String(4.5 * blockPose.size));
    }
  };
}

interface Pose {
  from: Point;
  to: Point;
  /** Radians, clockwise on the screen. */
  turn: number;
  size: number;
}

/**
 * The picture of the block and the hook is flat, so it is held at one point, the inside of the hook.
 */
function look({ block, hook }: Hoist) {
  const seen = project(hook);
  return { hook: seen, lean: angle(project(block), seen) };
}

function angle(from: Point, to: Point): number {
  return Math.atan2(to.y - from.y, to.x - from.x);
}

function place(point: Point, { from, to, turn, size }: Pose): Point {
  const x = (point.x - from.x) * size;
  const y = (point.y - from.y) * size;
  return {
    x: to.x + x * Math.cos(turn) - y * Math.sin(turn),
    y: to.y + x * Math.sin(turn) + y * Math.cos(turn),
  };
}

function toTransform({ from, to, turn, size }: Pose): string {
  const degrees = (turn * 180) / Math.PI;
  return `translate(${String(to.x)} ${String(to.y)}) rotate(${String(degrees)}) scale(${String(size)}) translate(${String(-from.x)} ${String(-from.y)})`;
}
