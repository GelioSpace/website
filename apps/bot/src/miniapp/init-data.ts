import { z } from 'zod';

import type { Visitor } from '../presence/actions.ts';

/** After this the app has to be opened again. A stolen signature is worthless by then too. */
const longestAgeMs = 24 * 60 * 60_000;

const userSchema = z.object({
  id: z.int().positive(),
  first_name: z.string(),
  language_code: z.string().optional(),
});

/**
 * Who opened the app, from the `initData` Telegram gave it, or nobody if Telegram did not sign that or
 * signed it too long ago. Web Crypto, since Workers have no other.
 * https://core.telegram.org/bots/webapps#validating-data-received-via-the-mini-app
 */
export async function readInitData(
  initData: string,
  token: string,
  now: number,
): Promise<Visitor | undefined> {
  const fields = new URLSearchParams(initData);
  const hash = bytesOf(fields.get('hash') ?? '');
  if (hash === undefined) return undefined;
  fields.delete('hash');
  const signed = [...fields]
    .map(([name, value]) => `${name}=${value}`)
    .sort()
    .join('\n');
  const secret = await crypto.subtle.sign(
    'HMAC',
    await hmacKey(encode('WebAppData'), 'sign'),
    encode(token),
  );
  const key = await hmacKey(secret, 'verify');
  if (!(await crypto.subtle.verify('HMAC', key, hash, encode(signed)))) return undefined;

  const signedAt = Number(fields.get('auth_date')) * 1000;
  if (!(now - signedAt < longestAgeMs)) return undefined;

  // Signed by Telegram, so from here on anything unexpected is our mistake and is said aloud.
  const user = userSchema.parse(JSON.parse(fields.get('user') ?? 'null'));
  return { id: user.id, name: user.first_name, language: user.language_code ?? null };
}

function encode(text: string): Uint8Array<ArrayBuffer> {
  return new TextEncoder().encode(text);
}

function hmacKey(raw: ArrayBuffer | Uint8Array<ArrayBuffer>, usage: 'sign' | 'verify') {
  return crypto.subtle.importKey('raw', raw, { name: 'HMAC', hash: 'SHA-256' }, false, [usage]);
}

function bytesOf(hex: string): Uint8Array<ArrayBuffer> | undefined {
  if (!/^[0-9a-f]{64}$/.test(hex)) return undefined;
  return Uint8Array.from({ length: 32 }, (_, index) =>
    Number.parseInt(hex.slice(index * 2, index * 2 + 2), 16),
  );
}
