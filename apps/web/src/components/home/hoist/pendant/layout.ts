// Where things are in the picture of the remote, in CSS pixels: its perspective moves them.
export const picture = { width: 180, height: 400 };

/** Arrows, from top to bottom as on the COB-62 in the photo. */
export const buttons = [
  { direction: 'up', x: 100.5, y: 146, radius: 23 },
  { direction: 'down', x: 101, y: 193, radius: 23 },
  { direction: 'left', x: 101.5, y: 258.5, radius: 24 },
  { direction: 'right', x: 102, y: 313, radius: 24.5 },
] as const;

/** The case itself, without the empty edges of the picture and the sleeve. */
export const body = { left: 28, top: 78, width: 126, height: 309 };

/**
 * The part of the case that answers to a finger meant for this button: as wide as the case and half
 * way to the neighbours, because on a phone the buttons are smaller than a fingertip.
 */
export function reach(index: number): { top: number; height: number } {
  const button = buttons[index];
  if (button === undefined) throw new Error(`The remote has no button ${String(index)}`);
  const [before, after] = [buttons[index - 1], buttons[index + 1]];
  const edge = button.radius + 14;
  const top = before === undefined ? button.y - edge : (before.y + button.y) / 2;
  const bottom = after === undefined ? button.y + edge : (button.y + after.y) / 2;
  return { top, height: bottom - top };
}

/** The upper end of the rubber sleeve, where the cable comes out. */
export const socket = { x: 89, y: 58 };
