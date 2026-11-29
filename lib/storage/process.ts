import sharp from "sharp";

/**
 * Normalises an uploaded image before storage:
 * - applies the EXIF orientation, then drops ALL metadata (phone photos carry GPS location),
 * - re-encodes as WebP, at most 1600px wide (full) plus a 600px variant for grids and carts,
 * - never upscales. Animated GIFs are kept as they are (re-encoding would drop the animation).
 */
import { FULL_WIDTH, SMALL_WIDTH } from "./variants";
export { FULL_WIDTH, SMALL_SUFFIX, SMALL_WIDTH } from "./variants";

export type Processed =
  | {
      kind: "webp";
      full: Uint8Array;
      small: Uint8Array;
      width: number;
      height: number;
    }
  | { kind: "passthrough" };

export async function processImage(
  bytes: Uint8Array,
  mime: string,
): Promise<Processed> {
  if (mime === "image/gif") return { kind: "passthrough" };
  const input = sharp(Buffer.from(bytes), {
    failOn: "error",
    limitInputPixels: 40_000_000,
  }).rotate();
  const encode = (w: number) =>
    input
      .clone()
      .resize({ width: w, withoutEnlargement: true })
      .webp({ quality: 80, effort: 4 })
      .toBuffer({ resolveWithObject: true });
  const [full, small] = await Promise.all([
    encode(FULL_WIDTH),
    encode(SMALL_WIDTH),
  ]);
  return {
    kind: "webp",
    full: new Uint8Array(full.data),
    small: new Uint8Array(small.data),
    width: full.info.width,
    height: full.info.height,
  };
}
