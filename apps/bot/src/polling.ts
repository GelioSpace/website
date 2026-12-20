// Self-hosted entry point: long polling, so no public address is needed.
import { join } from 'node:path';

import { createBot } from './bot.ts';
import { publishCommands } from './commands.ts';
import { Backups } from '@geliospace/database/backup';
import { sqliteDatabase } from '@geliospace/database/sqlite';
import { parseSuperadmins, requireEnv } from './env.ts';
import { report } from './report.ts';
import { parseHomeAssistant } from './temperature/home-assistant.ts';
import { syncTemperature } from './temperature/sync.ts';

// The same place seen from src/ and from dist/, in the repository and in the container.
const migrations = join(import.meta.dirname, '../../../packages/database/migrations');
const path = requireEnv('DATABASE_PATH');
const backups = new Backups(path);
const database = backups.aroundMigration(() => sqliteDatabase(path, migrations));
const home = parseHomeAssistant(process.env);
const { bot, syncBoard } = createBot({
  token: requireEnv('BOT_TOKEN'),
  superadmins: parseSuperadmins(requireEnv('SUPERADMIN_IDS')),
  database,
});

// Without this, one failed reply, say to someone who has blocked the bot, stops it for everybody.
// Only the cause is written down: the context around it holds the token and the message.
bot.catch(({ error, ctx }) => {
  report(`Update ${ctx.update.update_id}`, error);
});

const clock = setInterval(() => {
  try {
    backups.daily(Date.now());
  } catch (error) {
    report('Copying the database', error);
  }
  syncBoard().catch((error: unknown) => {
    report('Updating the board', error);
  });
  if (home) {
    syncTemperature(database, home).catch((error: unknown) => {
      report('Copying the temperature', error);
    });
  }
}, 60_000);

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, () => {
    clearInterval(clock);
    void bot.stop();
  });
}

// Telegram refuses polling while a webhook is set, and start() removes the webhook.
await publishCommands(bot.api);
await bot.start();
