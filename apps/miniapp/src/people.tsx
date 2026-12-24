import type { GuestState, PersonThere } from './contract.ts';
import type { Translator } from './messages.ts';

export function People({
  t,
  title,
  people,
  when,
}: {
  t: Translator;
  title: string;
  people: PersonThere[];
  when: (person: PersonThere) => string | undefined;
}) {
  if (people.length === 0) return null;
  return (
    <section>
      <h2>{title}</h2>
      <ul>
        {/* Two people may share a name; the order is the bot's and nothing in a row has a state. */}
        {people.map((person, index) => (
          <li key={index}>
            <span>
              {person.name}
              {person.guest && <span className="hint"> ({t('App.people.guest')})</span>}
              {person.note !== null && <span className="note">{person.note}</span>}
            </span>
            {when(person) !== undefined && <span className="hint">{when(person)}</span>}
          </li>
        ))}
      </ul>
    </section>
  );
}

/** What everyone may know: how many, from when, and what for. */
export function Public({ t, coming }: { t: Translator; coming: GuestState['coming'] }) {
  const { count, firstAt, notes } = coming;
  if (count === 0) return null;
  return (
    <section>
      <p>
        {firstAt === null
          ? t('App.people.count', { count })
          : t('App.people.countFrom', { count, time: firstAt })}
      </p>
      {notes.length > 0 && (
        <p className="hint">{t('App.people.plans', { notes: notes.join('; ') })}</p>
      )}
    </section>
  );
}
