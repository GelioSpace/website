import { readNow } from '@/lib/site-data';

export const dynamic = 'force-dynamic';

/** Asked by the prerendered pages, which cannot know it themselves. */
export async function GET(): Promise<Response> {
  const now = await readNow();
  const headers = { 'Cache-Control': 'no-store' };
  return now ? Response.json(now, { headers }) : new Response(null, { status: 204, headers });
}
