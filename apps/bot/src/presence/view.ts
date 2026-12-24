import { links, openDay } from '@geliospace/space';
import { InlineKeyboard } from 'grammy';

import type { Translator } from '../messages.ts';
import type { Mark, Status } from './store.ts';
import { formatTime } from './time.ts';

export const buttons = {
  today: 'presence:today',
  here: 'presence:here',
  away: 'presence:away',
  open: 'presence:open',
  close: 'presence:close',
  who: 'presence:who',
  notify: 'presence:notify',
  stay: 'presence:stay',
} as const;

export interface PublicSummary {
  somebody: boolean;
  count: number;
  firstAt: number | null;
  notes: string[];
}

/**
 * What anyone may read: no names. The earliest time a resident named is shown, so a guest knows
 * when to set off; the members decided that an empty hangar showing through it does not matter.
 * A guest's own time is left out: a guest at the gate lets nobody in.
 */
export function summarizeInPublic(
  { here, coming }: Status,
  residentIds: ReadonlySet<number>,
): PublicSummary {
  // Marks come sorted by the time named, the ones without a time last.
  const first = coming.find(({ id, arrivesAt }) => arrivesAt !== null && residentIds.has(id));
  // Guests' notes stay off the pinned message: anyone could write anything onto it.
  const notes = coming
    .filter(({ id }) => residentIds.has(id))
    .flatMap(({ note }) => note ?? [])
    .slice(0, shownNotes);
  return {
    somebody: here.length > 0,
    count: coming.length,
    firstAt: first?.arrivesAt ?? null,
    notes,
  };
}

export function describeInPublic(
  t: Translator,
  status: Status,
  residentIds: ReadonlySet<number>,
): string {
  const { somebody, count, firstAt, notes } = summarizeInPublic(status, residentIds);
  // Nobody inside yet somebody coming: the line about coming answers the question, so no need to ask.
  const nobody = count > 0 ? 'nobodyYet' : 'nobody';
  const now = status.open ? 'open' : somebody ? 'somebody' : nobody;
  return [
    t(`Presence.public.${now}`),
    ...describeComing(t, count, firstAt),
    ...(notes.length > 0 ? [t('Presence.public.plans', { notes: notes.join('; ') })] : []),
  ].join('\n');
}

/** More than this and the pinned message stops being a glance. */
const shownNotes = 3;

function describeComing(t: Translator, count: number, firstAt: number | null) {
  if (count === 0) return [];
  if (firstAt === null) return [t('Presence.public.coming', { count })];
  return [t('Presence.public.comingFrom', { count, time: formatTime(firstAt) })];
}

export function describeToGuest(
  t: Translator,
  status: Status,
  residentIds: ReadonlySet<number>,
): string {
  return [
    describeInPublic(t, status, residentIds),
    t('Space.schedule', openDay),
    `${t('Space.otherDays')}\n${links.chat}`,
  ].join('\n\n');
}

export function describeToResident(
  t: Translator,
  { here, coming, open, openedBy }: Status,
  residentIds: ReadonlySet<number>,
): string {
  const nameOf = ({ id, name }: Mark) =>
    residentIds.has(id) ? name : t('Presence.guest', { name });
  const sections = [
    ...(open
      ? [
          [
            openedBy === undefined
              ? t('Presence.open')
              : t('Presence.openedBy', { name: openedBy.name, time: formatTime(openedBy.at) }),
          ],
        ]
      : []),
    ...(here.length > 0
      ? [
          [
            t('Presence.listHere'),
            ...here.map((mark) =>
              t('Presence.personHere', { name: nameOf(mark), time: formatTime(mark.until) }),
            ),
          ],
        ]
      : []),
    ...(coming.length > 0
      ? [
          [
            t('Presence.listComing'),
            ...coming.map((mark) => {
              const person =
                mark.arrivesAt === null
                  ? nameOf(mark)
                  : t('Presence.personComing', {
                      name: nameOf(mark),
                      time: formatTime(mark.arrivesAt),
                    });
              return mark.note === null
                ? person
                : t('Presence.withNote', { person, note: mark.note });
            }),
          ],
        ]
      : []),
  ];
  if (sections.length === 0) return t('Presence.nobody');
  return sections.map((lines) => lines.join('\n')).join('\n\n');
}

/** The pinned message is the same for everyone who sees it, so it carries every button. */
export function boardKeyboard(
  t: Translator,
  open: boolean,
  appRow: InlineKeyboard,
): InlineKeyboard {
  return new InlineKeyboard()
    .text(t('Presence.buttons.today'), buttons.today)
    .text(t('Presence.buttons.who'), buttons.who)
    .row()
    .append(notifyRow(t, open))
    .append(residentRow(t, open))
    .append(appRow);
}

export function guestKeyboard(
  t: Translator,
  open: boolean,
  appRow: InlineKeyboard,
): InlineKeyboard {
  return new InlineKeyboard()
    .text(t('Presence.buttons.today'), buttons.today)
    .text(t('Presence.buttons.away'), buttons.away)
    .row()
    .append(notifyRow(t, open))
    .append(appRow);
}

/** Waiting for an opening makes sense only while it is closed. */
function notifyRow(t: Translator, open: boolean): InlineKeyboard {
  const row = new InlineKeyboard();
  return open ? row : row.text(t('Presence.buttons.notify'), buttons.notify).row();
}

export function residentKeyboard(
  t: Translator,
  open: boolean,
  appRow: InlineKeyboard,
): InlineKeyboard {
  return new InlineKeyboard()
    .text(t('Presence.buttons.today'), buttons.today)
    .row()
    .append(residentRow(t, open))
    .append(appRow);
}

function residentRow(t: Translator, open: boolean): InlineKeyboard {
  return new InlineKeyboard()
    .text(t('Presence.buttons.here'), buttons.here)
    .text(t('Presence.buttons.away'), buttons.away)
    .row()
    .text(
      t(open ? 'Presence.buttons.close' : 'Presence.buttons.open'),
      open ? buttons.close : buttons.open,
    );
}

export function stillHereKeyboard(t: Translator): InlineKeyboard {
  return new InlineKeyboard()
    .text(t('Presence.buttons.stay'), buttons.stay)
    .text(t('Presence.buttons.away'), buttons.away);
}
