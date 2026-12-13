import { describe, expect, it, vi } from "vitest";
import { putR2, r2Config } from "@/lib/storage/images";

const env = {
  R2_ACCOUNT_ID: "acc123",
  R2_ACCESS_KEY_ID: "AKIAEXAMPLE",
  R2_SECRET_ACCESS_KEY: "secret",
  R2_BUCKET: "shop-images",
  R2_PUBLIC_URL: "https://img.example.co.il/",
};

describe("Cloudflare R2 image storage", () => {
  it("is used only when fully configured", () => {
    expect(r2Config({})).toBeNull();
    expect(r2Config({ ...env, R2_PUBLIC_URL: "" })).toBeNull();
    expect(r2Config(env)).toMatchObject({
      endpoint: "https://acc123.r2.cloudflarestorage.com/shop-images",
      publicUrl: "https://img.example.co.il",
    });
  });

  it("accepts the account id pasted as a whole endpoint, and EU buckets", () => {
    const id = "4ed70cba2031648e91e504a8a11726e8";
    expect(
      r2Config({
        ...env,
        R2_ACCOUNT_ID: `https://${id}.r2.cloudflarestorage.com`,
      })!.endpoint,
    ).toBe(`https://${id}.r2.cloudflarestorage.com/shop-images`);
    expect(r2Config({ ...env, R2_ACCOUNT_ID: `https://${id}` })!.endpoint).toBe(
      `https://${id}.r2.cloudflarestorage.com/shop-images`,
    );
    expect(
      r2Config({ ...env, R2_ACCOUNT_ID: `${id}.eu.r2.cloudflarestorage.com` })!
        .endpoint,
    ).toBe(`https://${id}.eu.r2.cloudflarestorage.com/shop-images`);
    expect(r2Config({ ...env, R2_BUCKET: " /shop-images/ " })!.endpoint).toBe(
      "https://acc123.r2.cloudflarestorage.com/shop-images",
    );
  });

  it("uploads with a signed S3 PUT and returns the public URL", async () => {
    const seen: Request[] = [];
    const bodies: unknown[] = [];
    const f = vi.fn(async (url: string, init: RequestInit) => {
      seen.push(new Request(url, init));
      bodies.push(init.body);
      return new Response(null, { status: 200 });
    });
    const url = await putR2(
      r2Config(env)!,
      "stores/s1/abc.webp",
      new Uint8Array([1, 2, 3]),
      "image/webp",
      f as unknown as typeof fetch,
    );
    expect(url).toBe("https://img.example.co.il/stores/s1/abc.webp");
    const req = seen[0];
    expect(req.method).toBe("PUT");
    expect(req.url).toBe(
      "https://acc123.r2.cloudflarestorage.com/shop-images/stores/s1/abc.webp",
    );
    expect(req.headers.get("authorization")).toMatch(
      /^AWS4-HMAC-SHA256 Credential=AKIAEXAMPLE\/\d{8}\/auto\/s3\/aws4_request/,
    );
    expect(req.headers.get("content-type")).toBe("image/webp");
    expect(req.headers.get("authorization")).not.toContain("secret");
    // a byte body (not a stream) so fetch sends Content-Length; R2 rejects chunked PUTs (411)
    expect(Buffer.isBuffer(bodies[0])).toBe(true);
    expect([...(bodies[0] as Buffer)]).toEqual([1, 2, 3]);
  });

  it("fails loudly when R2 rejects the upload", async () => {
    const f = vi.fn(async () => new Response("denied", { status: 403 }));
    await expect(
      putR2(
        r2Config(env)!,
        "k",
        new Uint8Array([1]),
        "image/png",
        f as unknown as typeof fetch,
      ),
    ).rejects.toThrow("HTTP 403");
  });
});

describe("imageStorageConfigured", () => {
  const r2 = {
    R2_ACCOUNT_ID: "a",
    R2_ACCESS_KEY_ID: "b",
    R2_SECRET_ACCESS_KEY: "c",
    R2_BUCKET: "d",
    R2_PUBLIC_URL: "https://img.example.com",
  };
  it("is false in production without R2 or Blob", async () => {
    const { imageStorageConfigured } = await import("@/lib/storage/images");
    expect(imageStorageConfigured({ NODE_ENV: "production" })).toBe(false);
  });
  it("is true with R2, with a Blob token, or outside production", async () => {
    const { imageStorageConfigured } = await import("@/lib/storage/images");
    expect(imageStorageConfigured({ NODE_ENV: "production", ...r2 })).toBe(
      true,
    );
    expect(
      imageStorageConfigured({
        NODE_ENV: "production",
        BLOB_READ_WRITE_TOKEN: "t",
      }),
    ).toBe(true);
    expect(imageStorageConfigured({ NODE_ENV: "development" })).toBe(true);
  });
});
