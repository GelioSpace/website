// Self-hosted entry point: long polling, so no public address is needed.
import { join } from 'node:path';

import { currentSqliteDatabase } from '@geliospace/database/sqlite';
import { requireEnv } from '@geliospace/service/env';
import { report } from '@geliospace/service/report';
import { requireSecret } from '@geliospace/service/secret';

import { createBot } from './bot.ts';
import { publishProfile } from './commands.ts';
import { parseAppUrl, parseSuperadmins } from './env.ts';
import { serveMiniapp } from './miniapp/server.ts';
import { loadStickers } from './stickers/draw.ts';

// The same place seen from src/ and from dist/, in the repository and in the container.
const migrations = join(import.meta.dirname, '../../../packages/database/migrations');
/** compose.yaml says which port of the server this is. */
const appPort = 3010;
const token = requireSecret('BOT_TOKEN');
const superadmins = parseSuperadmins(requireEnv('SUPERADMIN_IDS'));
// The keeper migrates the file. The bot starts once it has every table this version knows.
const database = await currentSqliteDatabase(requireEnv('DATABASE_PATH'), migrations);
// Also the same place from src/ and from dist/.
const stickers = await loadStickers(join(import.meta.dirname, '../stickers'));
const appUrl = parseAppUrl(process.env['APP_URL']);
const { bot, everyMinute, publishMenus, miniappApi } = createBot({
  token,
  superadmins,
  database,
  stickers,
  ...(appUrl === undefined ? {} : { appUrl }),
});

// Without this, one failed reply, say to someone who has blocked the bot, stops it for everybody.
// Only the cause is written down: the context around it holds the token and the message.
bot.errorHandler = ({ error, ctx }) => {
  report(`Update ${ctx.update.update_id}`, error);
};

// Marks expire by themselves, and the pinned message has to follow.
async function tick() {
  try {
    await everyMinute();
  } catch (error) {
    report('Updating the board', error);
  }
}
const clock = setInterval(() => void tick(), 60_000);

// Without an address nobody could open the app, so it is not served either.
const appServer =
  appUrl === undefined
    ? undefined
    : await serveMiniapp(miniappApi, join(import.meta.dirname, '../../miniapp/dist'), appPort);

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, () => {
    clearInterval(clock);
    appServer?.close();
    void bot.stop();
  });
}

// Telegram refuses polling while a webhook is set, and start() removes the webhook.
await publishProfile(bot.api);
await publishMenus();
await bot.start();
