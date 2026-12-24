import { defaultLocale, locales } from '@geliospace/i18n';
import { GrammyError, type Api } from 'grammy';
import type { BotCommandScope } from 'grammy/types';

import { translator } from './messages.ts';
import { isUnreachable } from './telegram.ts';

// Everyone sees this menu, so it holds what everyone can use.
const everyone = ['who', 'coming', 'bye', 'when', 'where', 'help'] as const;
const residents = [
  'here',
  'coming',
  'bye',
  'open',
  'close',
  'who',
  'when',
  'where',
  'qr',
  'help',
] as const;
const superadmins = [...residents, 'residents'] as const;

export type Role = 'guest' | 'resident' | 'superadmin';

/**
 * What a person sees before they first write to the bot: the command menu and the two descriptions.
 * The default locale also covers every other language.
 */
export async function publishProfile(api: Api): Promise<void> {
  for (const locale of locales) {
    const t = translator(locale);
    const language = locale === defaultLocale ? {} : { language_code: locale };
    await api.setMyCommands(
      everyone.map((command) => ({ command, description: t(`Bot.commands.${command}`) })),
      language,
    );
    await api.setMyDescription(t('Bot.description'), language);
    await api.setMyShortDescription(t('Bot.shortDescription'), language);
  }
}

/**
 * The menu in one person's private chat with the bot: residents get their own commands, a guest the
 * common menu. False if Telegram does not know the chat, because the person has never opened the bot;
 * then they get it the first time they do.
 */
export async function publishMenu(api: Api, userId: number, role: Role): Promise<boolean> {
  const scope: BotCommandScope = { type: 'chat', chat_id: userId };
  const commands = role === 'superadmin' ? superadmins : role === 'resident' ? residents : [];
  try {
    for (const locale of locales) {
      const language = locale === defaultLocale ? {} : { language_code: locale };
      if (commands.length === 0) {
        await api.deleteMyCommands({ scope, ...language });
      } else {
        const t = translator(locale);
        await api.setMyCommands(
          commands.map((command) => ({ command, description: t(`Bot.commands.${command}`) })),
          { scope, ...language },
        );
      }
    }
    return true;
  } catch (error) {
    if (error instanceof GrammyError && isUnreachable(error)) return false;
    throw error;
  }
}
