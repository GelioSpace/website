// Points Telegram at the deployed worker. Run once, and again if the address or secret changes.
import { Api } from 'grammy';

import { publishCommands } from '../commands.ts';
import { requireEnv } from '../env.ts';

const api = new Api(requireEnv('BOT_TOKEN'));

await publishCommands(api);
await api.setWebhook(requireEnv('WEBHOOK_URL'), { secret_token: requireEnv('WEBHOOK_SECRET') });
