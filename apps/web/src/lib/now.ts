// By name, because the whole `z` is bigger. Pages load this only when there is an answer to check.
import { boolean, number, object, optional, type infer as Infer } from 'zod/mini';

/** What `/now.json` says. The page checks it too: a tab may be older than the server it asks. */
export const nowSchema = object({
  open: boolean(),
  /** Degrees Celsius. */
  temperature: object({
    office: optional(number()),
    downstairs: optional(number()),
  }),
});

export type Now = Infer<typeof nowSchema>;
