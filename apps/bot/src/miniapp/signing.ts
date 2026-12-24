import { createHmac } from 'node:crypto';

import type { User } from 'grammy/types';

/** What Telegram would give the app for this person. For tests; written apart from the check. */
export function signInitData(user: Partial<User>, token: string, at = Date.now()): string {
  const fields = {
    auth_date: String(Math.floor(at / 1000)),
    query_id: 'AAE',
    signature: 'for+third=parties',
    user: JSON.stringify(user),
  };
  const signed = Object.entries(fields)
    .map(([name, value]) => `${name}=${value}`)
    .join('\n');
  const secret = createHmac('sha256', 'WebAppData').update(token).digest();
  const hash = createHmac('sha256', secret).update(signed).digest('hex');
  return new URLSearchParams({ ...fields, hash }).toString();
}
