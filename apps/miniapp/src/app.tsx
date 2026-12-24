import { links, openDay } from '@geliospace/space';

import type { Action } from './api.ts';
import type { State } from './contract.ts';
import { useHangar } from './hangar.ts';
import type { Translator } from './messages.ts';
import { Mine } from './mine.tsx';
import { People, Public } from './people.tsx';
import { PlanForm } from './plan-form.tsx';
import { Status } from './status.tsx';
import { openChat } from './telegram.ts';

export interface Acting {
  t: Translator;
  busy: boolean;
  act: (action: Action) => Promise<boolean>;
}

export function App({ t, initData }: { t: Translator; initData: string }) {
  const { state, problem, busy, act, refresh } = useHangar(initData);
  // Nothing on the screen would work any more, so it does not pretend to.
  const isOver = problem === 'unauthorized';

  return (
    <main aria-busy={busy}>
      {state !== undefined && !isOver && <Status t={t} state={state} />}
      {problem !== undefined && (
        <div className="problem" role="alert">
          <p>{t(`App.failure.${problem}`)}</p>
          {(problem === 'network' || state === undefined) && !isOver && (
            <button type="button" className="plain" onClick={() => void refresh()}>
              {t('App.retry')}
            </button>
          )}
        </div>
      )}
      {state === undefined && problem === undefined && <p className="hint">{t('App.loading')}</p>}
      {state !== undefined && !isOver && <Hangar t={t} state={state} busy={busy} act={act} />}
    </main>
  );
}

function Hangar({ state, ...acting }: Acting & { state: State }) {
  const { t, busy, act } = acting;
  const { mine, open } = state;
  return (
    <>
      {mine !== null && <Mine {...acting} mine={mine} />}
      {state.role === 'resident' && (
        <section className="buttons">
          {mine?.state !== 'here' && (
            <button
              type="button"
              disabled={busy}
              onClick={() => void act({ name: 'here', body: { until: null } })}
            >
              {t('App.resident.here')}
            </button>
          )}
          <button
            type="button"
            className="secondary"
            disabled={busy}
            onClick={() => void act({ name: open ? 'close' : 'open' })}
          >
            {t(open ? 'App.resident.close' : 'App.resident.open')}
          </button>
        </section>
      )}
      {mine?.state !== 'here' && (
        // A new plan, said here or in the chat, starts the form afresh.
        <PlanForm
          key={`${mine?.arrivesAt ?? ''} ${mine?.note ?? ''}`}
          {...acting}
          plan={mine}
          isArranged={state.role === 'resident' || open}
        />
      )}
      {state.role === 'resident' ? (
        <>
          <People
            t={t}
            title={t('App.people.here')}
            people={state.here}
            when={({ until: time }) => t('App.people.until', { time })}
          />
          <People
            t={t}
            title={t('App.people.coming')}
            people={state.coming}
            when={({ arrivesAt: time }) =>
              time === null ? undefined : t('App.people.at', { time })
            }
          />
        </>
      ) : (
        <Public t={t} coming={state.coming} />
      )}
      {!open && state.role === 'guest' && (
        <section>
          {state.waiting ? (
            <p>{t('App.notify.waiting')}</p>
          ) : (
            <button
              type="button"
              className="secondary"
              disabled={busy}
              onClick={() => void act({ name: 'notify' })}
            >
              {t('App.notify.ask')}
            </button>
          )}
        </section>
      )}
      <section>
        <h2>{t('App.visit.title')}</h2>
        <p>{t('Space.schedule', openDay)}.</p>
        <p className="hint">{t('Space.otherDays')}</p>
        <button
          type="button"
          className="plain"
          onClick={() => {
            openChat(links.chat);
          }}
        >
          {t('App.visit.chat')}
        </button>
      </section>
    </>
  );
}

export function Outside({ t }: { t: Translator }) {
  return (
    <main>
      <h1>{t('App.outside.title')}</h1>
      <p>{t('App.outside.text')}</p>
    </main>
  );
}
