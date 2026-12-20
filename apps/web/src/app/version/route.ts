export const dynamic = 'force-dynamic';

/** Which commit is running: the release job waits for it to appear. Only the container image knows. */
export function GET(): Response {
  return new Response(`${process.env['COMMIT'] ?? 'unknown'}\n`, {
    headers: { 'Content-Type': 'text/plain', 'Cache-Control': 'no-store' },
  });
}
