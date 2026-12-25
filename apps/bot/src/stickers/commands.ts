import { Composer, InputFile } from 'grammy';

import { translatorFor, type BotContext } from '../messages.ts';
import type { Residents } from '../residents/store.ts';
import { drawStickers, type StickerFile, type Stickers, type StickerTemplates } from './draw.ts';

/**
 * /qr gives a resident the stickers for the door, with codes made from the bot's own name. Without
 * templates (the worker has no files next to it) the bot says it cannot.
 */
export function stickerCommands(
  residents: Residents,
  templates: StickerTemplates | undefined,
): Composer<BotContext> {
  const composer = new Composer<BotContext>();
  // Drawn once: the name of the bot does not change while it runs.
  let drawn: Promise<Stickers> | undefined;

  composer.command('qr', async (ctx) => {
    const t = translatorFor(ctx);
    if (!(await residents.has(ctx.from?.id))) {
      await ctx.reply(t('Stickers.residentsOnly'));
      return;
    }
    if (ctx.chat.type !== 'private') {
      await ctx.reply(t('Residents.inPrivate'));
      return;
    }
    if (templates === undefined) {
      await ctx.reply(t('Stickers.unavailable'));
      return;
    }
    // Every bot has a username, and the codes lead to it.
    const { username } = ctx.me;
    if (username === undefined) throw new Error('Telegram did not say what the bot is called');
    drawn ??= drawStickers(templates, username);
    let stickers: Stickers;
    try {
      stickers = await drawn;
    } catch (error) {
      // A failure is not kept: the next /qr draws again.
      drawn = undefined;
      throw error;
    }
    const { color, bw } = stickers;
    await ctx.reply(t('Stickers.color'));
    await ctx.replyWithMediaGroup(documents(color));
    await ctx.reply(t('Stickers.bw'));
    await ctx.replyWithMediaGroup(documents(bw));
  });

  return composer;
}

function documents(files: StickerFile[]) {
  return files.map(({ filename, bytes }) => ({
    type: 'document' as const,
    media: new InputFile(bytes, filename),
  }));
}
