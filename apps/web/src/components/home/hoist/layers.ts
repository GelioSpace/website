import crane0 from '@/images/crane/0.webp';
import crane1 from '@/images/crane/1.webp';
import crane2 from '@/images/crane/2.webp';
import crane3 from '@/images/crane/3.webp';
import crane4 from '@/images/crane/4.webp';
import crane5 from '@/images/crane/5.webp';
import background from '@/images/hoist/background.webp';
import block from '@/images/hoist/block.webp';
import hook from '@/images/hoist/hook.webp';
import lamp from '@/images/hoist/lamp.webp';
import pressed from '@/images/hoist/remote-pressed.webp';
import remote from '@/images/hoist/remote.webp';
import room from '@/images/hoist/room.webp';

/**
 * The photo cut into layers, and where each one was in it. `detail` is the number of pixels a layer
 * has per pixel of the photo: the block and the hook come close to the camera, so they have more.
 * The glare of the light bulbs has been taken off the block, or it would travel along with it.
 */
export const layers = {
  /** The wall and the ceiling painted in where the hoist used to be. */
  background: { image: background, x: 428, y: 0, detail: 1 },
  /**
   * What the arm with the remote and its cable used to hide, painted in as well. The string of
   * lights the cable was tied to is drawn anew.
   */
  room: { image: room, x: 0, y: 331, detail: 1 },
  block: { image: block, x: 442.6, y: 878.1, detail: 2.56 },
  hook: { image: hook, x: 441.8, y: 1059.4, detail: 2.56 },
  /** Hangs nearer than the hoist. */
  lamp: { image: lamp, x: 420, y: 0, detail: 1 },
};

/** Rendered by render/remote/render.ts. On the second one there are only the buttons, all held down. */
export const remotePictures = { remote, pressed };

/** Rendered by render/crane/render.ts, from the far end of the beam to the near one. */
export const craneViews = [crane0, crane1, crane2, crane3, crane4, crane5];

/** Ready for the graphics card: unpacking them there would hold up the whole page. */
const unpacked = new Map<string, ImageBitmap>();
/** Kept, or the browser may throw the unpacked pictures away before the game shows them. */
const loaded: HTMLImageElement[] = [];

export async function loadLayers(): Promise<void> {
  const images = Object.values(layers).map(({ image }) => image);
  await Promise.all(
    [...images, ...craneViews, remote, pressed].map(async (image) => {
      const picture = new Image();
      picture.src = image.src;
      await picture.decode();
      if (craneViews.includes(image)) {
        const options = { premultiplyAlpha: 'premultiply' } as const;
        unpacked.set(image.src, await createImageBitmap(picture, options));
      } else loaded.push(picture);
    }),
  );
}

export function craneView(src: string): ImageBitmap {
  const picture = unpacked.get(src);
  if (picture === undefined) throw new Error(`${src} has not been loaded`);
  return picture;
}
