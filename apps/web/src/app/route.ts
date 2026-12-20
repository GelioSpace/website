import { isLocale, matchLocale } from '@geliospace/i18n';
import Negotiator from 'negotiator';
import { cookies, headers } from 'next/headers';

import { cardResponse, isTerminal } from '@/terminal/card';

// Language choice happens here rather than in proxy.ts, whose Node.js runtime
// the Cloudflare adapter supports only experimentally.
export async function GET(): Promise<Response> {
  // Set by next-intl when someone uses the language switch.
  const chosen = (await cookies()).get('NEXT_LOCALE')?.value;
  const requestHeaders = await headers();
  const acceptLanguage = requestHeaders.get('accept-language') ?? '';
  const locale = isLocale(chosen)
    ? chosen
    : matchLocale(new Negotiator({ headers: { 'accept-language': acceptLanguage } }).languages());

  if (isTerminal(requestHeaders)) return cardResponse(locale, requestHeaders);

  return new Response(null, {
    status: 307,
    headers: {
      // Relative, so it stays correct behind a reverse proxy.
      Location: `/${locale}`,
      'Cache-Control': 'private, no-store',
    },
  });
}
