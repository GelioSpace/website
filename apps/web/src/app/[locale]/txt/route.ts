import { isLocale } from '@geliospace/i18n';

import { cardResponse } from '@/terminal/card';

export async function GET(
  request: Request,
  { params }: RouteContext<'/[locale]/txt'>,
): Promise<Response> {
  const { locale } = await params;
  return isLocale(locale)
    ? cardResponse(locale, request.headers)
    : new Response('404\n', { status: 404, headers: { 'Content-Type': 'text/plain' } });
}
