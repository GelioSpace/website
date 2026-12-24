import type { PersonThere, State } from '@geliospace/miniapp/contract';

import type { Mark, PresenceStore, Status } from '../presence/store.ts';
import { formatTime } from '../presence/time.ts';
import { summarizeInPublic } from '../presence/view.ts';
import type { Residents } from '../residents/store.ts';

/** What the app shows to this person. Names go only to residents. */
export async function stateFor(
  id: number,
  store: PresenceStore,
  residents: Residents,
): Promise<State> {
  const now = Date.now();
  const status = await store.status(now);
  const residentIds = await residents.ids();
  const mine = [...status.here, ...status.coming].find((mark) => mark.id === id);
  const common = {
    open: status.open,
    mine: mine === undefined ? null : { state: mine.state, ...timesOf(mine) },
    waiting: await store.isWaiting(id, now),
  };
  return residentIds.has(id)
    ? { ...common, ...forResident(status, residentIds) }
    : { ...common, ...forGuest(status, residentIds) };
}

function forGuest(status: Status, residentIds: ReadonlySet<number>) {
  const { somebody, count, firstAt, notes } = summarizeInPublic(status, residentIds);
  return { role: 'guest' as const, somebody, coming: { count, firstAt: clockOf(firstAt), notes } };
}

function forResident({ here, coming, openedBy }: Status, residentIds: ReadonlySet<number>) {
  const describe = (mark: Mark): PersonThere => ({
    name: mark.name,
    guest: !residentIds.has(mark.id),
    ...timesOf(mark),
  });
  return {
    role: 'resident' as const,
    openedBy: openedBy === undefined ? null : { name: openedBy.name, at: formatTime(openedBy.at) },
    here: here.map(describe),
    coming: coming.map(describe),
  };
}

function timesOf({ arrivesAt, until, note }: Mark) {
  return { arrivesAt: clockOf(arrivesAt), until: formatTime(until), note };
}

function clockOf(time: number | null): string | null {
  return time === null ? null : formatTime(time);
}
