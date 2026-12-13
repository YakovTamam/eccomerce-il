import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomBytes } from "node:crypto";
import { AwsClient } from "aws4fetch";
import { put } from "@vercel/blob";
import { processImage, SMALL_SUFFIX } from "./process";

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

type Kind = { ext: string; mime: string };

/** Detect real type from magic bytes (never trust the client MIME / filename). SVG is not allowed. */
export function sniffImage(buf: Uint8Array): Kind | null {
  const b = (i: number) => buf[i];
  if (buf.length > 3 && b(0) === 0xff && b(1) === 0xd8 && b(2) === 0xff)
    return { ext: "jpg", mime: "image/jpeg" };
  if (
    buf.length > 8 &&
    b(0) === 0x89 &&
    b(1) === 0x50 &&
    b(2) === 0x4e &&
    b(3) === 0x47
  )
    return { ext: "png", mime: "image/png" };
  if (
    buf.length > 12 &&
    b(0) === 0x52 &&
    b(1) === 0x49 &&
    b(2) === 0x46 &&
    b(3) === 0x46 &&
    b(8) === 0x57 &&
    b(9) === 0x45 &&
    b(10) === 0x42 &&
    b(11) === 0x50
  )
    return { ext: "webp", mime: "image/webp" };
  if (buf.length > 6 && b(0) === 0x47 && b(1) === 0x49 && b(2) === 0x46)
    return { ext: "gif", mime: "image/gif" };
  return null;
}

/** Cloudflare R2 (S3-compatible). All five variables are needed; the public URL is the bucket's public domain. */
export function r2Config(
  env: Record<string, string | undefined> = process.env,
) {
  // Trim: values pasted from a phone often carry a trailing space/newline, which breaks the signature.
  const t = (k: string) => env[k]?.trim() || undefined;
  // Accept the bare id or the whole S3 endpoint as pasted from Cloudflare
  // (https://<id>.r2.cloudflarestorage.com, or <id>.eu.r2... for an EU-jurisdiction bucket).
  const rawAccount = t("R2_ACCOUNT_ID");
  const R2_ACCOUNT_ID = rawAccount?.match(/[0-9a-f]{32}/i)?.[0] ?? rawAccount;
  const jurisdiction = /\.eu\.r2\./i.test(rawAccount ?? "") ? ".eu" : "";
  const R2_ACCESS_KEY_ID = t("R2_ACCESS_KEY_ID");
  const R2_SECRET_ACCESS_KEY = t("R2_SECRET_ACCESS_KEY");
  const R2_BUCKET = t("R2_BUCKET")?.replace(/^\/+|\/+$/g, "");
  const R2_PUBLIC_URL = t("R2_PUBLIC_URL");
  if (
    !R2_ACCOUNT_ID ||
    !R2_ACCESS_KEY_ID ||
    !R2_SECRET_ACCESS_KEY ||
    !R2_BUCKET ||
    !R2_PUBLIC_URL
  )
    return null;
  return {
    endpoint: `https://${R2_ACCOUNT_ID}${jurisdiction}.r2.cloudflarestorage.com/${encodeURIComponent(R2_BUCKET)}`,
    publicUrl: R2_PUBLIC_URL.replace(/\/+$/, ""),
    accessKeyId: R2_ACCESS_KEY_ID,
    secretAccessKey: R2_SECRET_ACCESS_KEY,
  };
}

export async function putR2(
  cfg: NonNullable<ReturnType<typeof r2Config>>,
  key: string,
  bytes: Uint8Array,
  mime: string,
  f: typeof fetch = fetch,
) {
  const client = new AwsClient({
    accessKeyId: cfg.accessKeyId,
    secretAccessKey: cfg.secretAccessKey,
    service: "s3",
    region: "auto",
  });
  const req = await client.sign(`${cfg.endpoint}/${key}`, {
    method: "PUT",
    body: Buffer.from(bytes),
    headers: {
      "content-type": mime,
      "cache-control": "public, max-age=31536000, immutable", // names are random: never change
    },
  });
  // Send the bytes themselves, not the signed Request: a Request body goes out as a stream
  // (chunked, no Content-Length) and R2 refuses it with 411 MissingContentLength.
  const res = await f(req.url, {
    method: "PUT",
    headers: req.headers,
    body: Buffer.from(bytes),
  });
  if (!res.ok) {
    // R2 returns an S3-style XML error: surface its <Code> (e.g. InvalidAccessKeyId) — never the keys.
    const body = await res.text().catch(() => "");
    const code = /<Code>([^<]{1,80})<\/Code>/.exec(body)?.[1];
    throw new Error(
      `R2 upload failed: HTTP ${res.status}${code ? ` (${code})` : ""}`,
    );
  }
  return `${cfg.publicUrl}/${key}`;
}

/** True when saveImage can store an image here: R2, Vercel Blob, or the local disk in dev. */
export function imageStorageConfigured(
  env: Record<string, string | undefined> = process.env,
): boolean {
  return (
    r2Config(env) !== null ||
    !!env.BLOB_READ_WRITE_TOKEN ||
    env.NODE_ENV !== "production"
  );
}

async function putOne(
  key: string,
  bytes: Uint8Array,
  mime: string,
  storeId: string,
  name: string,
) {
  const r2 = r2Config();
  if (r2) return putR2(r2, key, bytes, mime);
  if (process.env.BLOB_READ_WRITE_TOKEN) {
    const blob = await put(key, Buffer.from(bytes), {
      access: "public",
      contentType: mime,
      addRandomSuffix: false,
    });
    return blob.url;
  }
  if (process.env.NODE_ENV === "production")
    throw new Error("No image storage configured (set the R2_* variables)");
  const dir = path.join(process.cwd(), "public", "uploads", storeId);
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, name), bytes);
  return `/uploads/${storeId}/${name}`;
}

/**
 * Stores an image under the store's prefix (stores/<storeId>/<random>.webp + a -sm variant), after
 * resizing, re-encoding and stripping metadata (lib/storage/process). Returns the full-size URL.
 * Storage: Cloudflare R2 when configured, else Vercel Blob; local public/uploads in dev.
 */
export async function saveImage(
  storeId: string,
  bytes: Uint8Array,
  kind: Kind,
): Promise<string> {
  const id = randomBytes(8).toString("hex");
  const p = await processImage(bytes, kind.mime);
  if (p.kind === "passthrough") {
    const name = `${id}.${kind.ext}`;
    return putOne(`stores/${storeId}/${name}`, bytes, kind.mime, storeId, name);
  }
  const name = `${id}.webp`;
  const small = `${id}${SMALL_SUFFIX}.webp`;
  // small first: the full URL is only returned (and referenced) once both exist
  await putOne(
    `stores/${storeId}/${small}`,
    p.small,
    "image/webp",
    storeId,
    small,
  );
  return putOne(
    `stores/${storeId}/${name}`,
    p.full,
    "image/webp",
    storeId,
    name,
  );
}
