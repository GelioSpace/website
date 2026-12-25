import { Composer } from 'grammy';

import { translatorFor, type BotContext } from '../messages.ts';
import type { Residents } from '../residents/store.ts';
import { missingRights } from '../telegram.ts';
import type { Board } from './board.ts';

/** A superadmin writes /board in the chat, or the topic, where the board should be. */
export function boardCommands(board: Board, residents: Residents): Composer<BotContext> {
  const composer = new Composer<BotContext>();

  composer.command('board', async (ctx) => {
    const t = translatorFor(ctx);
    if (!residents.isSuperadmin(ctx.from?.id)) {
      await ctx.reply(t('Residents.superadminsOnly'));
      return;
    }
    if (ctx.chat.type !== 'supergroup') {
      await ctx.reply(t('Board.whereToUse'));
      return;
    }
    if ((await residents.chatId()) === ctx.chat.id) {
      await ctx.reply(t('Board.notHere'));
      return;
    }
    const missing = await missingRights(ctx.api, ctx.chat.id, ctx.me.id, ['can_pin_messages']);
    if (missing.length > 0) {
      await ctx.reply(t('Board.needsRights'));
      return;
    }
    const { is_topic_message: inTopic, message_thread_id: threadId } = ctx.msg;
    await board.post({
      chatId: ctx.chat.id,
      threadId: inTopic === true && threadId !== undefined ? threadId : null,
    });
  });

  return composer;
}
