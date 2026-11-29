/** Image size variants: pure helpers, safe anywhere (no image library imported). */
export const FULL_WIDTH = 1600;
export const SMALL_WIDTH = 600;
export const SMALL_SUFFIX = "-sm";

/** Our processed uploads end in "<16 hex>.webp"; their small variant is "<16 hex>-sm.webp". */
const OURS = /\/[0-9a-f]{16}\.webp$/;
export function smallVariant(url: string): string | null {
  return OURS.test(url) ? url.replace(/\.webp$/, `${SMALL_SUFFIX}.webp`) : null;
}

/** <img> props with a responsive srcset when the image has our small variant. */
export function responsiveImg(url: string, sizes: string) {
  const sm = smallVariant(url);
  return sm
    ? {
        src: url,
        srcSet: `${sm} ${SMALL_WIDTH}w, ${url} ${FULL_WIDTH}w`,
        sizes,
      }
    : { src: url };
}
