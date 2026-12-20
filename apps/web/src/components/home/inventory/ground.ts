import { createLucideIcon } from 'lucide-react';

/** The symbol of earthing, the same as at both ends of the logo. */
export const Ground = createLucideIcon('ground', [
  ['path', { d: 'M12 3v10', key: 'wire' }],
  ['path', { d: 'M4 13h16', key: 'long' }],
  ['path', { d: 'M7.5 17h9', key: 'middle' }],
  ['path', { d: 'M11 21h2', key: 'short' }],
]);
