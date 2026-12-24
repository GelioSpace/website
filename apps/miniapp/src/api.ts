import { failureSchema, stateSchema, type Failure, type State } from './contract.ts';

export type Action =
  | { name: 'coming'; body: { time: string | null; note: string } }
  | { name: 'here'; body: { until: string | null } }
  | { name: 'away' | 'open' | 'close' | 'notify' };

export type Problem = Failure | 'network';
export type Answer = { state: State } | { problem: Problem };

const patienceMs = 15_000;

/** Asks the bot how things are or, with an action, to change something. It answers with the state. */
export async function ask(initData: string, action?: Action): Promise<Answer> {
  let response: Response;
  let text: string;
  try {
    response = await fetch(`/api/${action?.name ?? 'state'}`, {
      method: action === undefined ? 'GET' : 'POST',
      headers: { authorization: `tma ${initData}`, 'content-type': 'application/json' },
      signal: AbortSignal.timeout(patienceMs),
      ...(action !== undefined && 'body' in action ? { body: JSON.stringify(action.body) } : {}),
    });
    text = await response.text();
  } catch (error) {
    if (isNetworkTrouble(error)) return { problem: 'network' };
    throw error;
  }
  if (response.ok) return { state: stateSchema.parse(JSON.parse(text)) };
  return { problem: problemIn(text) };
}

function isNetworkTrouble(error: unknown): boolean {
  return (
    error instanceof TypeError || (error instanceof DOMException && error.name === 'TimeoutError')
  );
}

/** While a new release starts, the proxy answers for the bot, and not in JSON. */
function problemIn(text: string): Problem {
  try {
    return failureSchema.parse(JSON.parse(text)).error;
  } catch (error) {
    if (error instanceof SyntaxError) return 'network';
    throw error;
  }
}
