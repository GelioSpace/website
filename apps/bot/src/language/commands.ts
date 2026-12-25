import { isLocale, locales } from '@geliospace/i18n';
import { Composer, InlineKeyboard } from 'grammy';

import type { Board } from '../board/board.ts';
import { publishChatMenu } from '../commands.ts';
import { translator, translatorFor, translatorForChat, type BotContext } from '../messages.ts';
import type { Residents } from '../residents/store.ts';
import type { ChatLanguages } from './store.ts';

/** A superadmin writes /language in a chat and picks what the bot speaks there. */
export function languageCommands(
  languages: ChatLanguages,
  residents: Residents,
  board: Board,
): Composer<BotContext> {
  const composer = new Composer<BotContext>();

  composer.command('language', async (ctx) => {
    const t = translatorFor(ctx);
    if (ctx.chat.type === 'private') {
      await ctx.reply(t('Language.whereToUse'));
      return;
    }
    if (!residents.isSuperadmin(ctx.from?.id)) {
      await ctx.reply(t('Residents.superadminsOnly'));
      return;
    }
    const current = ctx.chatLanguage;
    const label = (text: string, isCurrent: boolean) => (isCurrent ? `✓ ${text}` : text);
    const keyboard = new InlineKeyboard();
    // Each language by its own name, for whoever does not read the current one.
    for (const locale of locales) {
      keyboard.text(
        label(translator(locale)('Language.name'), locale === current),
        `language:${locale}`,
      );
    }
    keyboard.row().text(label(t('Language.everyone'), current === undefined), 'language:everyone');
    await ctx.reply(t('Language.choose'), { reply_markup: keyboard });
  });

  composer.callbackQuery(/^language:(\w+)$/, async (ctx) => {
    if (!residents.isSuperadmin(ctx.from.id)) {
      const text = translatorFor(ctx)('Residents.superadminsOnly');
      await ctx.answerCallbackQuery({ text, show_alert: true });
      return;
    }
    if (ctx.chat === undefined) throw new Error('A language button outside a chat');
    const choice = ctx.match[1];
    const language = isLocale(choice) ? choice : undefined;
    await languages.set(ctx.chat.id, language);
    ctx.chatLanguage = language;
    await ctx.answerCallbackQuery();
    await ctx.editMessageText(
      translatorForChat(ctx)(language === undefined ? 'Language.follows' : 'Language.set'),
    );
    await publishChatMenu(ctx.api, ctx.chat.id, language);
    await board.sync();
  });

  return composer;
}
