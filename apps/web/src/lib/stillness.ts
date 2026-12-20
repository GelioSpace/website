/** Whether the reader asked the system for less motion. */
export const stillness = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
