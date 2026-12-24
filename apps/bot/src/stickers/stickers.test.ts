import { join } from 'node:path';

import jsQR from 'jsqr';
import { PDFDocument } from 'pdf-lib';
import { PNG } from 'pngjs';
import { beforeAll, describe, expect, it } from 'vitest';
import { z } from 'zod';

import { anya, guest, publicChat, telegram, type Telegram } from '../testing.ts';
import { loadStickers, type StickerTemplates } from './draw.ts';

let templates: StickerTemplates;

beforeAll(async () => {
  templates = await loadStickers(join(import.meta.dirname, '../../stickers'));
});

const mediaSchema = z.array(z.object({ type: z.literal('document'), media: z.string() }));

/** The files of each album the bot sent, as Telegram received them. */
async function sent(tg: Telegram) {
  const albums = tg.calls.filter(({ method }) => method === 'sendMediaGroup');
  return Promise.all(
    albums.map(({ payload }) =>
      Promise.all(
        mediaSchema.parse(JSON.parse(z.string().parse(payload['media']))).map(async ({ media }) => {
          const file = z.instanceof(File).parse(payload[media.replace('attach://', '')]);
          return { filename: file.name, bytes: new Uint8Array(await file.arrayBuffer()) };
        }),
      ),
    ),
  );
}

function readCode(png: Uint8Array): string | undefined {
  const image = PNG.sync.read(Buffer.from(png));
  return jsQR(new Uint8ClampedArray(image.data), image.width, image.height)?.data;
}

describe('/qr', () => {
  it('is for residents', async () => {
    const tg = await telegram({ stickers: templates });
    expect(await tg.say(guest, '/qr')).toBe('Это для резидентов.');
  });

  it('is sent in private only', async () => {
    const tg = await telegram({ stickers: templates });
    await tg.addResident(anya);
    expect(await tg.say(anya, '/qr', publicChat)).toMatch(/в личку/);
  });

  it('says so where there are no templates', async () => {
    const tg = await telegram();
    await tg.addResident(anya);
    expect(await tg.say(anya, '/qr')).toMatch(/^Здесь я не умею рисовать стикеры/);
  });

  // Drawing six pictures and reading their codes back takes about a second here, and a slow CI
  // runner is three times slower than that.
  it(
    'gives colour stickers and a black and white sheet, with codes that lead to this bot',
    {
      timeout: 20_000,
    },
    async () => {
      const tg = await telegram({ stickers: templates });
      await tg.addResident(anya);
      await tg.say(anya, '/qr');
      const [color, bw] = await sent(tg);
      expect(color?.map(({ filename }) => filename)).toEqual([
        'geliospace-here-color.pdf',
        'geliospace-bye-color.pdf',
        'geliospace-here-color.png',
        'geliospace-bye-color.png',
      ]);
      const png = (name: string) => color?.find(({ filename }) => filename === name)?.bytes;
      expect(readCode(png('geliospace-here-color.png') ?? new Uint8Array())).toBe(
        'https://t.me/geliospace_test_bot?start=here',
      );
      expect(readCode(png('geliospace-bye-color.png') ?? new Uint8Array())).toBe(
        'https://t.me/geliospace_test_bot?start=bye',
      );
      expect(bw?.map(({ filename }) => filename)).toEqual([
        'geliospace-a4-bw.pdf',
        'geliospace-here-bw.pdf',
        'geliospace-bye-bw.pdf',
      ]);
      const sheet = await PDFDocument.load(bw?.[0]?.bytes ?? new Uint8Array());
      const [page] = sheet.getPages();
      expect([Math.round(page?.getWidth() ?? 0), Math.round(page?.getHeight() ?? 0)]).toEqual([
        595, 842,
      ]);
    },
  );
});
