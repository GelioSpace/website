import type { ReactNode } from 'react';

interface Row {
  id: string;
  term: ReactNode;
  text: ReactNode;
}

/** Ruled rows: a bold term on the left, what we say about it on the right. */
export function Rows({ rows }: { rows: readonly Row[] }) {
  return (
    <dl className="mt-10 max-w-6xl text-xl">
      {rows.map(({ id, term, text }) => (
        <div
          key={id}
          className="grid gap-x-10 gap-y-1 border-t border-foreground py-4 md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]"
        >
          <dt className="font-bold">{term}</dt>
          <dd>{text}</dd>
        </div>
      ))}
    </dl>
  );
}
