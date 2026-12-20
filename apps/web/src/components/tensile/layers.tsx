import Image, { type StaticImageData } from 'next/image';
import type { CSSProperties, Ref } from 'react';

import { unit, view } from './machine';
import type { Sheet, Stage } from './sheet';

// Every layer is a picture that only gets moved: redrawing them at each step is too slow on phones.
// Each has its own place in the memory of the graphics card from the start: Safari blinks when it has to
// make one, or to decode a picture, half way.
export const layer = 'absolute inset-0 size-full max-w-none will-change-transform';

export const percent = (part: number, whole: number) => `${((100 * part) / whole).toFixed(3)}%`;
/** A height of the picture, in its units. */
export const heightOf = (y: number) => percent(y, view.height * unit);

export function Layer({
  picture,
  ref,
  style,
}: {
  picture: StaticImageData;
  ref?: Ref<HTMLImageElement>;
  style?: CSSProperties;
}) {
  return (
    <Image
      ref={ref}
      src={picture}
      alt=""
      unoptimized
      loading="eager"
      decoding="sync"
      className={layer}
      style={style}
    />
  );
}

export const cutout = ({ columns, rows }: Sheet, { column, row }: Stage) =>
  `translate(${percent(-column, columns)}, ${percent(-row, rows)})`;

/** One stage, cut out of the sheet. */
export function Cutout({
  sheet,
  picture,
  stage,
  ref,
}: {
  sheet: Sheet;
  picture: StaticImageData;
  stage: Stage;
  ref?: Ref<HTMLImageElement>;
}) {
  const { tile } = sheet;
  return (
    <div
      className="absolute overflow-hidden"
      style={{
        left: percent(tile.left - view.left, view.width),
        top: percent(view.top - tile.top, view.height),
        width: percent(tile.width, view.width),
        height: percent(tile.height, view.height),
      }}
    >
      <Image
        ref={ref}
        src={picture}
        alt=""
        unoptimized
        loading="eager"
        decoding="sync"
        className="absolute top-0 left-0 max-w-none will-change-transform"
        style={{
          width: percent(sheet.columns, 1),
          height: percent(sheet.rows, 1),
          transform: cutout(sheet, stage),
        }}
      />
    </div>
  );
}
