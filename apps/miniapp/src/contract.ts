import * as z from 'zod/mini';

// What the app and the bot say to each other. Both sides import this file, and the app checks every
// answer against it. All times are what clocks in Yerevan show, as 21:30.

const clock = z.nullable(z.string());

const mark = z.object({
  state: z.enum(['here', 'coming']),
  /** Empty for somebody who is there or did not say when. */
  arrivesAt: clock,
  until: z.string(),
  note: z.nullable(z.string()),
});

const person = z.object({
  name: z.string(),
  guest: z.boolean(),
  arrivesAt: clock,
  until: z.string(),
  note: z.nullable(z.string()),
});

const common = {
  open: z.boolean(),
  /** What the person using the app has said about themselves. */
  mine: z.nullable(mark),
  /** They asked to be told when it opens. */
  waiting: z.boolean(),
};

/** Guests get no names, the same as in the bot. */
const guestState = z.object({
  ...common,
  role: z.literal('guest'),
  somebody: z.boolean(),
  coming: z.object({ count: z.number(), firstAt: clock, notes: z.array(z.string()) }),
});

const residentState = z.object({
  ...common,
  role: z.literal('resident'),
  openedBy: z.nullable(z.object({ name: z.string(), at: z.string() })),
  here: z.array(person),
  coming: z.array(person),
});

export const stateSchema = z.discriminatedUnion('role', [guestState, residentState]);
export type State = z.infer<typeof stateSchema>;
export type GuestState = z.infer<typeof guestState>;
export type ResidentState = z.infer<typeof residentState>;
export type PersonThere = z.infer<typeof person>;

export const longestNote = 60;

/** An empty time means "today, I do not know when". */
export const comingSchema = z.object({ time: clock, note: z.string().check(z.maxLength(1000)) });
/** An empty time means the usual few hours. */
export const hereSchema = z.object({ until: clock });

export const failureSchema = z.object({
  error: z.enum([
    /** Telegram's signature is wrong or too old: the app has to be opened again. */
    'unauthorized',
    'residents_only',
    /** The time has just passed or is too far ahead. */
    'time',
    /** The bot may not write to this person until they allow it. */
    'write_access',
    'bad_request',
    'internal',
  ]),
});
export type Failure = z.infer<typeof failureSchema>['error'];
