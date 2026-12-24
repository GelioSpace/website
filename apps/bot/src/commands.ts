import { defaultLocale, locales } from '@geliospace/i18n';
import type { Api } from 'grammy';

import { translator } from './messages.ts';

// Residents have buttons and the help text. Everyone sees this menu, so it holds what everyone can use.
const commands = ['who', 'coming', 'bye', 'when', 'where', 'help'] as const;

/** Publishes the command menu. The default locale also covers every other language. */
export async function publishCommands(api: Api): Promise<void> {
  for (const locale of locales) {
    const t = translator(locale);
    await api.setMyCommands(
      commands.map((command) => ({ command, description: t(`Bot.commands.${command}`) })),
      locale === defaultLocale ? {} : { language_code: locale },
    );
  }
}
