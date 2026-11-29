import { describe, expect, it } from "vitest";
import sharp from "sharp";
import { readdir, rm } from "node:fs/promises";
import path from "node:path";
import { processImage } from "@/lib/storage/process";
import { responsiveImg, smallVariant } from "@/lib/storage/variants";
import { saveImage } from "@/lib/storage/images";

const jpeg = (
  w: number,
  h: number,
  meta?: Parameters<ReturnType<typeof sharp>["withMetadata"]>[0],
) => {
  const img = sharp({
    create: {
      width: w,
      height: h,
      channels: 3,
      background: { r: 200, g: 120, b: 40 },
    },
  }).jpeg();
  return (meta ? img.withMetadata(meta) : img)
    .toBuffer()
    .then((b) => new Uint8Array(b));
};

describe("image processing on upload", () => {
  it("large photos become 1600px WebP plus a 600px variant, with no metadata left", async () => {
    const input = await jpeg(4000, 3000, {
      exif: { IFD0: { Make: "PhoneCo", Copyright: "owner" } },
    });
    expect((await sharp(Buffer.from(input)).metadata()).exif).toBeDefined();
    const p = await processImage(input, "image/jpeg");
    if (p.kind !== "webp") throw new Error("expected webp");
    const full = await sharp(Buffer.from(p.full)).metadata();
    const small = await sharp(Buffer.from(p.small)).metadata();
    expect([full.format, full.width, full.height]).toEqual([
      "webp",
      1600,
      1200,
    ]);
    expect([small.format, small.width, small.height]).toEqual([
      "webp",
      600,
      450,
    ]);
    expect(full.exif).toBeUndefined();
    expect(small.exif).toBeUndefined();
    expect(p.full.length).toBeLessThan(input.length);
  });

  it("applies the phone's rotation and never upscales small images", async () => {
    const rotated = await jpeg(400, 200, { orientation: 6 }); // stored landscape, meant portrait
    const p = await processImage(rotated, "image/jpeg");
    if (p.kind !== "webp") throw new Error("expected webp");
    expect([p.width, p.height]).toEqual([200, 400]);
    const small = await sharp(Buffer.from(p.small)).metadata();
    expect(small.width).toBe(200); // smaller than 600: kept as is
  });

  it("keeps GIFs as they are and rejects broken files", async () => {
    expect(
      await processImage(new Uint8Array([0x47, 0x49, 0x46]), "image/gif"),
    ).toEqual({ kind: "passthrough" });
    await expect(
      processImage(new Uint8Array([0xff, 0xd8, 0xff, 0, 1, 2]), "image/jpeg"),
    ).rejects.toThrow();
  });

  it("stores both sizes and the storefront picks the small one where it is enough", async () => {
    const storeId = "00000000-0000-4000-8000-00000000beef";
    const url = await saveImage(storeId, await jpeg(2000, 2000), {
      ext: "jpg",
      mime: "image/jpeg",
    });
    expect(url).toMatch(
      new RegExp(`^/uploads/${storeId}/[0-9a-f]{16}\\.webp$`),
    );
    const files = await readdir(
      path.join(process.cwd(), "public", "uploads", storeId),
    );
    expect(files.sort()).toEqual(
      [
        path.basename(url),
        path.basename(url).replace(".webp", "-sm.webp"),
      ].sort(),
    );
    expect(responsiveImg(url, "50vw")).toEqual({
      src: url,
      srcSet: `${url.replace(".webp", "-sm.webp")} 600w, ${url} 1600w`,
      sizes: "50vw",
    });
    expect(smallVariant("https://cdn.example/old-photo.jpg")).toBeNull(); // older uploads: unchanged
    expect(responsiveImg("https://cdn.example/old-photo.jpg", "50vw")).toEqual({
      src: "https://cdn.example/old-photo.jpg",
    });
    await rm(path.join(process.cwd(), "public", "uploads", storeId), {
      recursive: true,
      force: true,
    });
  });
});
