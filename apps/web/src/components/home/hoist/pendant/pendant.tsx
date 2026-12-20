import { useTranslations } from 'next-intl';
import type { Ref } from 'react';

import type { Direction } from '../physics';

import { remotePictures } from '../layers';

import { body, buttons, picture, reach, socket as sleeve } from './layout';

const keys: Partial<Record<string, Direction>> = {
  ArrowUp: 'up',
  ArrowDown: 'down',
  ArrowLeft: 'left',
  ArrowRight: 'right',
};

interface PendantProps {
  /** Where the cable goes into the remote. */
  socket: Ref<HTMLSpanElement>;
  held: ReadonlySet<Direction>;
  onPress: (direction: Direction) => void;
  onRelease: (direction: Direction) => void;
}

/**
 * On an iPhone a long press selects the nearest text on the page, wherever that is, unless the touch
 * itself is cancelled. React listens for touches passively and cannot do that. Pointer events stay.
 */
function cancelLongPress(remote: HTMLElement | null) {
  if (remote === null) return;
  const cancel = (event: TouchEvent) => {
    event.preventDefault();
  };
  remote.addEventListener('touchstart', cancel, { passive: false });
  return () => {
    remote.removeEventListener('touchstart', cancel);
  };
}

/** The yellow remote: push and hold, let go to stop. */
export function Pendant({ socket, held, onPress, onRelease }: PendantProps) {
  const t = useTranslations('Hoist');
  return (
    <div
      ref={cancelLongPress}
      role="group"
      aria-label={t('remote')}
      className="relative touch-none select-none"
      style={{ width: body.width, height: body.height }}
      onKeyDown={(event) => {
        const direction = keys[event.key];
        if (direction === undefined) return;
        event.preventDefault();
        if (!event.repeat) onPress(direction);
      }}
      onKeyUp={(event) => {
        const direction = keys[event.key];
        if (direction !== undefined) onRelease(direction);
      }}
    >
      <div
        className="absolute"
        style={{ left: -body.left, top: -body.top, ...shown(remotePictures.remote.src) }}
      >
        <span ref={socket} className="absolute size-px" style={{ left: sleeve.x, top: sleeve.y }} />
        {buttons.map(({ direction, x, y, radius }, index) => (
          <button
            key={direction}
            type="button"
            aria-label={t(direction)}
            style={{ left: x - radius, top: y - radius, width: radius * 2, height: radius * 2 }}
            className="absolute cursor-pointer rounded-full outline-none focus-visible:ring-4 focus-visible:ring-foreground"
            onPointerDown={(event) => {
              if (event.button !== 0) return;
              event.currentTarget.setPointerCapture(event.pointerId);
              onPress(direction);
            }}
            onLostPointerCapture={() => {
              onRelease(direction);
            }}
            onContextMenu={(event) => {
              event.preventDefault();
            }}
            onKeyDown={(event) => {
              if (event.key !== ' ' && event.key !== 'Enter') return;
              event.preventDefault();
              if (!event.repeat) onPress(direction);
            }}
            onKeyUp={(event) => {
              if (event.key === ' ' || event.key === 'Enter') onRelease(direction);
            }}
            onBlur={() => {
              onRelease(direction);
            }}
            // Screen readers click without pressing: give them a short push.
            onClick={(event) => {
              if (event.detail !== 0) return;
              onPress(direction);
              setTimeout(() => {
                onRelease(direction);
              }, 600);
            }}
          >
            <span
              className="absolute hidden pointer-coarse:block"
              style={{
                left: body.left - (x - radius),
                width: body.width,
                top: reach(index).top - (y - radius),
                height: reach(index).height,
              }}
            />
            <span
              hidden={!held.has(direction)}
              className="absolute inset-0 overflow-hidden rounded-full"
            >
              <span
                className="absolute"
                style={{ left: radius - x, top: radius - y, ...shown(remotePictures.pressed.src) }}
              />
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

function shown(address: string) {
  return { ...picture, backgroundImage: `url(${address})`, backgroundSize: '100% 100%' };
}
