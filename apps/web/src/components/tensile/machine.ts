// The tensile machine of the hangar, an R-50, in metres: x to the right of the axis of the specimen, y up
// from the floor, z towards the viewer. The overall size, the gap to the columns and the stroke are from
// its papers, the rest is measured on our photos and videos of it and on pictures of a newer one.

const yaw = (18 * Math.PI) / 180;
const pitch = (6 * Math.PI) / 180;

/** The camera is infinitely far away, so a part that moves up looks the same all the way. */
export const camera = {
  right: [Math.cos(yaw), 0, -Math.sin(yaw)],
  up: [-Math.sin(yaw) * Math.sin(pitch), Math.cos(pitch), -Math.cos(yaw) * Math.sin(pitch)],
  towards: [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)],
} as const;

/** The part of the picture plane that is drawn, in metres. */
export const view = { left: -0.6, top: 3.82, width: 1.84, height: 3.82 } as const;

/** Picture units are millimetres. */
export const unit = 1000;

export interface Point {
  x: number;
  y: number;
}

/** Where a point of the machine is in the picture. */
export function project(x: number, y: number, z = 0): Point {
  const along = ([ax, ay, az]: readonly [number, number, number]) => x * ax + y * ay + z * az;
  return {
    x: (along(camera.right) - view.left) * unit,
    y: (view.top - along(camera.up)) * unit,
  };
}

/** Where the specimen is held: the top of the lower grip and the bottom of the upper one at rest. */
export const jaws = { lower: 1.48, upper: 1.86 } as const;

/** How far the upper grip goes. The real one has 20 mm more. */
export const stroke = 0.3;

export const column = { x: 0.3, radius: 0.055, bottom: 0.78 } as const;
export const crosshead = { x: 0.375, z: 0.2, bottom: 2.7, top: 3.02 } as const;
export const cylinder = { radius: 0.118, top: 3.25 } as const;
export const dial = { x: 0.81, y: 1.58, z: 0.3, radius: 0.2 } as const;
