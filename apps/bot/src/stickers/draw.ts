import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

import { PDFDocument, rgb } from 'pdf-lib';
import { PNG } from 'pngjs';
import QRCode from 'qrcode';
import { z } from 'zod';

type Name = 'here' | 'bye';
type Variant = 'color' | 'bw';

/** What stickers/make.py wrote next to the pictures: where the code goes, in the sticker's units. */
const layoutSchema = z.object({
  size: z.number().positive(),
  millimetres: z.number().positive(),
  code: z.object({ x: z.number(), y: z.number(), size: z.number().positive() }),
  ink: z.object({
    color: z.string().regex(/^#[0-9a-f]{6}$/),
    bw: z.string().regex(/^#[0-9a-f]{6}$/),
  }),
});
type Layout = z.infer<typeof layoutSchema>;

interface Template {
  pdf: Uint8Array;
  png: Uint8Array;
}

/** The pictures without their code, read once when the bot starts. */
export interface StickerTemplates {
  layout: Layout;
  pictures: Record<Name, Record<Variant, Template>>;
}

export interface StickerFile {
  filename: string;
  bytes: Uint8Array;
}

/** Files to send: for a print shop in colour, and for an ordinary printer in black and white. */
export interface Stickers {
  color: StickerFile[];
  bw: StickerFile[];
}

export async function loadStickers(directory: string): Promise<StickerTemplates> {
  const layout = layoutSchema.parse(
    JSON.parse(await readFile(join(directory, 'layout.json'), 'utf8')),
  );
  const read = async (name: Name, variant: Variant): Promise<Template> => {
    const base = join(directory, `${name}-${variant}`);
    return { pdf: await readFile(`${base}.pdf`), png: await readFile(`${base}.png`) };
  };
  const pictures = {
    here: { color: await read('here', 'color'), bw: await read('here', 'bw') },
    bye: { color: await read('bye', 'color'), bw: await read('bye', 'bw') },
  };
  return { layout, pictures };
}

/** The links on the stickers: at the door one checks in, inside by the way out one checks out. */
export function stickerLink(username: string, name: Name): string {
  return `https://t.me/${username}?start=${name}`;
}

export async function drawStickers(
  { layout, pictures }: StickerTemplates,
  username: string,
): Promise<Stickers> {
  const draw = async (name: Name): Promise<Record<Variant, Template>> => {
    const code = QRCode.create(stickerLink(username, name), { errorCorrectionLevel: 'M' }).modules;
    const withCode = async (variant: Variant): Promise<Template> => {
      const { pdf, png } = pictures[name][variant];
      const ink = layout.ink[variant];
      return { pdf: await onPdf(pdf, layout, code, ink), png: onPng(png, layout, code, ink) };
    };
    return { color: await withCode('color'), bw: await withCode('bw') };
  };
  const drawn = { here: await draw('here'), bye: await draw('bye') };
  const file = (name: Name, variant: Variant, kind: 'pdf' | 'png') => ({
    filename: `geliospace-${name}-${variant}.${kind}`,
    bytes: drawn[name][variant][kind],
  });
  return {
    color: [
      file('here', 'color', 'pdf'),
      file('bye', 'color', 'pdf'),
      file('here', 'color', 'png'),
      file('bye', 'color', 'png'),
    ],
    bw: [
      {
        filename: 'geliospace-a4-bw.pdf',
        bytes: await sheet(drawn.here.bw.pdf, drawn.bye.bw.pdf, layout),
      },
      file('here', 'bw', 'pdf'),
      file('bye', 'bw', 'pdf'),
    ],
  };
}

type Modules = QRCode.BitMatrix;

function eachDark(code: Modules, visit: (row: number, column: number) => void) {
  for (let row = 0; row < code.size; row++) {
    for (let column = 0; column < code.size; column++) {
      if (code.get(row, column) === 1) visit(row, column);
    }
  }
}

function channels(ink: string): [number, number, number] {
  const part = (start: number) => Number.parseInt(ink.slice(start, start + 2), 16);
  return [part(1), part(3), part(5)];
}

async function onPdf(template: Uint8Array, layout: Layout, code: Modules, ink: string) {
  const document = await PDFDocument.load(template);
  const [page] = document.getPages();
  if (page === undefined) throw new Error('The sticker PDF has no page');
  // PDF counts from the bottom left, the layout from the top left.
  const unit = page.getWidth() / layout.size;
  const cell = layout.code.size / code.size;
  const [red, green, blue] = channels(ink);
  const color = rgb(red / 255, green / 255, blue / 255);
  eachDark(code, (row, column) => {
    page.drawRectangle({
      x: (layout.code.x + column * cell) * unit,
      y: page.getHeight() - (layout.code.y + (row + 1) * cell) * unit,
      // A hair wider, so that neighbouring cells meet without a seam.
      width: cell * unit + 0.05,
      height: cell * unit + 0.05,
      color,
    });
  });
  return document.save();
}

function onPng(template: Uint8Array, layout: Layout, code: Modules, ink: string): Uint8Array {
  const image = PNG.sync.read(Buffer.from(template));
  const unit = image.width / layout.size;
  const cell = layout.code.size / code.size;
  const [red, green, blue] = channels(ink);
  eachDark(code, (row, column) => {
    const left = Math.round((layout.code.x + column * cell) * unit);
    const top = Math.round((layout.code.y + row * cell) * unit);
    const right = Math.round((layout.code.x + (column + 1) * cell) * unit);
    const bottom = Math.round((layout.code.y + (row + 1) * cell) * unit);
    for (let y = top; y < bottom; y++) {
      for (let x = left; x < right; x++) {
        const at = (y * image.width + x) * 4;
        image.data[at] = red;
        image.data[at + 1] = green;
        image.data[at + 2] = blue;
        image.data[at + 3] = 255;
      }
    }
  });
  // Trying every row filter, as pngjs does by default, takes five times longer for a file 20% smaller.
  return PNG.sync.write(image, { filterType: 1 });
}

const a4 = { width: 210, height: 297 };
const millimetre = 72 / 25.4;

/** Six stickers on A4, three of each, to print at 100% and cut along the frames. */
async function sheet(here: Uint8Array, bye: Uint8Array, layout: Layout): Promise<Uint8Array> {
  const document = await PDFDocument.create();
  const [herePage] = await document.embedPdf(here);
  const [byePage] = await document.embedPdf(bye);
  if (herePage === undefined || byePage === undefined) throw new Error('A sticker PDF has no page');
  const page = document.addPage([a4.width * millimetre, a4.height * millimetre]);
  const side = layout.millimetres;
  const left = (a4.width - 2 * side) / 2;
  const bottom = (a4.height - 3 * side) / 2;
  for (let row = 0; row < 3; row++) {
    for (const [column, sticker] of [herePage, byePage].entries()) {
      page.drawPage(sticker, {
        x: (left + column * side) * millimetre,
        y: (bottom + row * side) * millimetre,
        width: side * millimetre,
        height: side * millimetre,
      });
    }
  }
  return document.save();
}
