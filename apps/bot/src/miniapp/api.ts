import { comingSchema, hereSchema, type Failure } from '@geliospace/miniapp/contract';
import { report } from '@geliospace/service/report';
import type { Bot } from 'grammy';
import { Hono, type Context } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { defineMiddleware } from 'hono/handler';
import type { ContentfulStatusCode } from 'hono/utils/http-status';

import type { Board } from '../board/board.ts';
import { translatorForLanguage, type BotContext } from '../messages.ts';
import type { PresenceActions, Visitor } from '../presence/actions.ts';
import { noteOf } from '../presence/plan/read.ts';
import type { PresenceStore } from '../presence/store.ts';
import { latestArrival, nextTime } from '../presence/time.ts';
import type { Residents } from '../residents/store.ts';
import { tell } from '../telegram.ts';
import { readInitData } from './init-data.ts';
import { stateFor } from './state.ts';

export interface MiniappOptions {
  bot: Bot<BotContext>;
  token: string;
  residents: Residents;
  store: PresenceStore;
  actions: PresenceActions;
  board: Board;
}

interface Signed {
  Variables: { visitor: Visitor };
}

/**
 * The app does through these requests what people do with commands, by the same rules. Every request
 * carries what Telegram signed, and there are no cookies, so another site cannot act for anybody.
 */
export function miniappApi(options: MiniappOptions): Hono {
  const { bot, token, residents, store, actions, board } = options;

  const signedIn = defineMiddleware<Signed>(async (c, next) => {
    const [scheme, initData] = (c.req.header('authorization') ?? '').split(' ', 2);
    const visitor =
      scheme === 'tma' && initData !== undefined
        ? await readInitData(initData, token, Date.now())
        : undefined;
    if (visitor === undefined) return refuse(c, 'unauthorized', 401);
    c.set('visitor', visitor);
    return next();
  });

  // Asked every time: somebody may have been taken off the list with the app open.
  const residentsOnly = defineMiddleware<Signed>(async (c, next) => {
    if (!(await residents.has(c.get('visitor').id))) return refuse(c, 'residents_only', 403);
    return next();
  });

  const answer = async (c: Context<Signed>) =>
    c.json(await stateFor(c.get('visitor').id, store, residents));

  /** The mark is made already. If Telegram is in trouble the board catches up within a minute. */
  const syncBoard = async () => {
    try {
      await bot.init();
      await board.sync();
    } catch (error) {
      report('Updating the board after the app', error);
    }
  };

  const signed = new Hono<Signed>()
    .use(bodyLimit({ maxSize: 8 * 1024, onError: (c) => refuse(c, 'bad_request', 413) }))
    .use(signedIn)
    .get('/state', answer)
    .post('/coming', async (c) => {
      const said = comingSchema.safeParse(await bodyOf(c));
      if (!said.success) return refuse(c, 'bad_request', 400);
      const { time, note } = said.data;
      const now = Date.now();
      const arrivesAt = time === null ? null : nextTime(time, now, latestArrival(now));
      if (arrivesAt === undefined) return refuse(c, 'time', 422);
      await actions.plan(c.get('visitor'), { arrivesAt, note: noteOf(note) ?? null });
      await syncBoard();
      return answer(c);
    })
    .post('/away', async (c) => {
      await actions.leave(c.get('visitor'));
      await syncBoard();
      return answer(c);
    })
    .post('/notify', async (c) => {
      const visitor = c.get('visitor');
      if ((await store.status(Date.now())).open) return answer(c);
      const t = translatorForLanguage(visitor.language ?? undefined);
      // Somebody who came by a link may never have let the bot write to them.
      if (!(await tell(bot.api, visitor.id, t('Presence.notify.waiting')))) {
        return refuse(c, 'write_access', 409);
      }
      await actions.wait(visitor);
      return answer(c);
    })
    .post('/here', residentsOnly, async (c) => {
      const said = hereSchema.safeParse(await bodyOf(c));
      if (!said.success) return refuse(c, 'bad_request', 400);
      if (said.data.until === null) {
        await actions.arrive(c.get('visitor'));
      } else {
        const until = nextTime(said.data.until, Date.now());
        if (until === undefined) return refuse(c, 'time', 422);
        await actions.arriveUntil(c.get('visitor'), until);
      }
      await syncBoard();
      return answer(c);
    })
    .post('/open', residentsOnly, async (c) => {
      await actions.open(c.get('visitor'));
      await syncBoard();
      try {
        await actions.tellWaiting();
      } catch (error) {
        report('Telling those who waited', error);
      }
      return answer(c);
    })
    .post('/close', residentsOnly, async (c) => {
      await actions.close();
      await syncBoard();
      return answer(c);
    });

  const api = new Hono();
  api.route('/api', signed);
  api.onError((error, c) => {
    report(`${c.req.method} ${c.req.path}`, error);
    return refuse(c, 'internal', 500);
  });
  return api;
}

function refuse(c: Context, error: Failure, status: ContentfulStatusCode) {
  return c.json({ error }, status);
}

/** Nothing for what is not JSON; the schema then turns it down. */
async function bodyOf(c: Context): Promise<unknown> {
  try {
    return await c.req.json();
  } catch (error) {
    if (error instanceof SyntaxError) return undefined;
    throw error;
  }
}
