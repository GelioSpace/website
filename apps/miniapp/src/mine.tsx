import { useState } from 'react';

import type { Acting } from './app.tsx';
import type { State } from './contract.ts';

type Mark = NonNullable<State['mine']>;

/** What the person has said about themselves, and how to take it back. */
export function Mine({ t, busy, act, mine }: Acting & { mine: Mark }) {
  const { arrivesAt, until, note } = mine;
  const text =
    mine.state === 'here'
      ? t('App.mine.here', { time: until })
      : arrivesAt === null
        ? t('App.mine.today')
        : t('App.mine.at', { time: arrivesAt });
  return (
    <section>
      <p className="mine">{text}</p>
      {note !== null && <p className="hint">{note}</p>}
      {mine.state === 'here' && <UntilForm key={until} t={t} busy={busy} act={act} until={until} />}
      <button
        type="button"
        className="plain destructive"
        disabled={busy}
        onClick={() => void act({ name: 'away' })}
      >
        {t('App.mine.leave')}
      </button>
    </section>
  );
}

function UntilForm({ t, busy, act, until: before }: Acting & { until: string }) {
  const [until, setUntil] = useState(before);
  return (
    <form
      className="line"
      onSubmit={(event) => {
        event.preventDefault();
        void act({ name: 'here', body: { until } });
      }}
    >
      <label>
        {t('App.mine.until')}
        <input
          type="time"
          required
          value={until}
          onChange={(event) => {
            setUntil(event.target.value);
          }}
        />
      </label>
      {until !== before && (
        <button type="submit" disabled={busy}>
          {t('App.mine.save')}
        </button>
      )}
    </form>
  );
}
