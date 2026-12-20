import type { Locale } from '@geliospace/i18n';

export type Localized = Readonly<Record<Locale, string>>;

type Url = `https://${string}`;

export interface Sourced {
  /** Where the text comes from, so that it can be checked. Not shown on the page. */
  sources: readonly [Url, ...Url[]];
}
