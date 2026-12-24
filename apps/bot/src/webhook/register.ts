// Points Telegram at the deployed worker. Run once, and again if the address or secret changes.
import { requireEnv } from '@geliospace/service/env';
import { requireSecret } from '@geliospace/service/secret';
import { Api } from 'grammy';

import { publishProfile } from '../commands.ts';

const api = new Api(requireSecret('BOT_TOKEN'));

await publishProfile(api);
await api.setWebhook(requireEnv('WEBHOOK_URL'), { secret_token: requireSecret('WEBHOOK_SECRET') });
