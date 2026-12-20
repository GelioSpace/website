import { links } from '@geliospace/space';
import type { ReactNode } from 'react';

import { ExternalLink } from './external-link';

/** Turns <chat>...</chat> in a message into a link to the chat. */
export const chatTag = {
  chat: (chunks: ReactNode) => (
    <ExternalLink href={links.chat} className="underline">
      {chunks}
    </ExternalLink>
  ),
};
