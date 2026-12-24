import { useCallback, useEffect, useRef, useState } from 'react';

import { ask, type Action, type Answer, type Problem } from './api.ts';
import type { State } from './contract.ts';
import { buzz, requestWriteAccess } from './telegram.ts';

const refreshMs = 30_000;

export interface Hangar {
  state: State | undefined;
  problem: Problem | undefined;
  busy: boolean;
  /** True once the bot has done it. */
  act: (action: Action) => Promise<boolean>;
  refresh: () => Promise<void>;
}

/** The state of the hangar as the bot tells it, asked again while the app is on the screen. */
export function useHangar(initData: string): Hangar {
  const [state, setState] = useState<State>();
  const [problem, setProblem] = useState<Problem>();
  const [busy, setBusy] = useState(false);
  // An answer to an earlier question must not cover the answer to a later one.
  const asked = useRef(0);

  const refresh = useCallback(async () => {
    const turn = ++asked.current;
    const answer = await ask(initData);
    if (turn !== asked.current) return;
    if ('state' in answer) {
      setState(answer.state);
      // What went wrong with a button stays readable until the next press.
      setProblem((before) => (before === 'network' ? undefined : before));
    } else {
      setProblem(answer.problem);
    }
  }, [initData]);

  const act = async (action: Action) => {
    setBusy(true);
    setProblem(undefined);
    try {
      const turn = ++asked.current;
      const answer = await askWithAccess(initData, action);
      buzz('state' in answer ? 'success' : 'error');
      if ('problem' in answer) {
        setProblem(answer.problem);
        return false;
      }
      if (turn === asked.current) setState(answer.state);
      return true;
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    const refreshIfSeen = () => {
      if (document.visibilityState === 'visible') void refresh();
    };
    refreshIfSeen();
    const timer = setInterval(refreshIfSeen, refreshMs);
    document.addEventListener('visibilitychange', refreshIfSeen);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', refreshIfSeen);
    };
  }, [refresh]);

  return { state, problem, busy, act, refresh };
}

/** The bot may have to be allowed to write first; then the same is asked once more. */
async function askWithAccess(initData: string, action: Action): Promise<Answer> {
  const answer = await ask(initData, action);
  if (!('problem' in answer) || answer.problem !== 'write_access') return answer;
  return (await requestWriteAccess()) ? ask(initData, action) : answer;
}
