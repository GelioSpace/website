import { layers } from './layers';

/** One piece of the photo, in its place. */
export function Layer({ name }: { name: keyof typeof layers }) {
  const { image, x, y, detail } = layers[name];
  return (
    <image
      href={image.src}
      x={x}
      y={y}
      width={image.width / detail}
      height={image.height / detail}
    />
  );
}
