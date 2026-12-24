import { useState } from 'react';

import type { Acting } from './app.tsx';
import { longestNote, type State } from './contract.ts';

interface PlanFormProps extends Acting {
  /** What was said before, to be changed. */
  plan: State['mine'];
  /** A guest has to know that a plan is not an agreement, unless it is open now. */
  isArranged: boolean;
}

export function PlanForm({ t, busy, act, plan, isArranged }: PlanFormProps) {
  const [time, setTime] = useState(plan?.arrivesAt ?? '');
  const [note, setNote] = useState(plan?.note ?? '');
  return (
    <section>
      <h2>{t(plan === null ? 'App.plan.title' : 'App.plan.change')}</h2>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          void act({ name: 'coming', body: { time: time === '' ? null : time, note } });
        }}
      >
        <label>
          {t('App.plan.time')}
          <input
            type="time"
            value={time}
            aria-describedby="time-hint"
            onChange={(event) => {
              setTime(event.target.value);
            }}
          />
        </label>
        <p className="hint" id="time-hint">
          {t('App.plan.timeHint')}
        </p>
        <label>
          {t('App.plan.note')}
          <input
            type="text"
            value={note}
            maxLength={longestNote}
            placeholder={t('App.plan.noteExample')}
            enterKeyHint="done"
            onChange={(event) => {
              setNote(event.target.value);
            }}
          />
        </label>
        <button type="submit" className={plan === null ? '' : 'secondary'} disabled={busy}>
          {t(plan === null ? 'App.plan.submit' : 'App.plan.save')}
        </button>
      </form>
      {!isArranged && <p className="hint">{t('App.plan.notArranged')}</p>}
    </section>
  );
}
