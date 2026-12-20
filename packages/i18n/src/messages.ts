import en from '../messages/en.json' with { type: 'json' };
import hy from '../messages/hy.json' with { type: 'json' };
import ru from '../messages/ru.json' with { type: 'json' };

import type { Locale } from './locale.ts';

export type SharedMessages = typeof en;

/** Wording used by more than one app. Each app keeps the rest of its messages to itself. */
export const sharedMessages: Record<Locale, SharedMessages> = { en, ru, hy };
