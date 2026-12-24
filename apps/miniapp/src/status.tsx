import type { State } from './contract.ts';
import type { Translator } from './messages.ts';

/** The first thing people come for: may I come in, is anyone there. */
export function Status({ t, state }: { t: Translator; state: State }) {
  const somebody = state.role === 'resident' ? state.here.length > 0 : state.somebody;
  const now = state.open ? 'open' : somebody ? 'somebody' : 'nobody';
  return (
    <header className={`status ${now}`}>
      <h1>{t(`App.status.${now}`)}</h1>
      <Hint t={t} state={state} now={now} />
    </header>
  );
}

function Hint({
  t,
  state,
  now,
}: {
  t: Translator;
  state: State;
  now: 'open' | 'somebody' | 'nobody';
}) {
  if (state.role === 'guest') return <p>{t(`App.status.${now}Hint`)}</p>;
  if (state.openedBy === null) return null;
  const { name, at: time } = state.openedBy;
  return <p>{t('App.status.openedBy', { name, time })}</p>;
}
