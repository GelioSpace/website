/**
 * Writes down what went wrong, on our own server and on Workers alike. Only the stack: the objects
 * around an error from Telegram hold messages, links and the token.
 */
export function report(what: string, error: unknown): void {
  const cause = error instanceof Error ? (error.stack ?? error.message) : String(error);
  console.error(`${what} failed: ${cause}`);
}
