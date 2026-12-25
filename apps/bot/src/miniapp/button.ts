import { InlineKeyboard, type Bot } from 'grammy';

import type { Translator, BotContext } from '../messages.ts';

/** The button that opens the app, or an empty row where there is nothing to open. */
export class AppButton {
  readonly #bot: Bot<BotContext>;
  readonly #url: string | undefined;

  constructor(bot: Bot<BotContext>, url: string | undefined) {
    this.#bot = bot;
    this.#url = url;
  }

  inPrivate(t: Translator): InlineKeyboard {
    const row = new InlineKeyboard();
    if (this.#url === undefined) return row;
    return row.row().webApp(t('Presence.buttons.app'), this.#url);
  }

  /**
   * Telegram refuses a button of that kind outside private chats. A link does the same there, but only
   * once the app is set up as the bot's main one in @BotFather.
   */
  inGroup(t: Translator): InlineKeyboard {
    const row = new InlineKeyboard();
    if (this.#url === undefined) return row;
    const { has_main_web_app: isSetUp, username } = this.#bot.botInfo;
    if (!isSetUp) return row;
    return row.row().url(t('Presence.buttons.app'), `https://t.me/${username}?startapp`);
  }
}
