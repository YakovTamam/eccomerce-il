import { NextResponse } from "next/server";
import { requirePlatformAdmin } from "@/lib/admin/auth";
import { log } from "@/lib/log";
import {
  MAX_IMAGE_BYTES,
  r2Config,
  saveImage,
  sniffImage,
} from "@/lib/storage/images";

/** Prefix for admin test uploads (never a real store id). */
const TEST_PREFIX = "platform-test";

function provider() {
  if (r2Config()) return "R2";
  if (process.env.BLOB_READ_WRITE_TOKEN) return "Vercel Blob";
  return process.env.NODE_ENV === "production" ? "none" : "local";
}

/**
 * Platform-admin storage check: uploads one image through the real pipeline (saveImage) and then
 * checks that the returned public URL actually serves it. Separates "upload works" from "public URL works".
 */
export async function POST(req: Request) {
  await requirePlatformAdmin();
  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File))
    return NextResponse.json({ error: "לא נבחר קובץ" }, { status: 400 });
  if (file.size > MAX_IMAGE_BYTES)
    return NextResponse.json({ error: "הקובץ גדול מ-5MB" }, { status: 413 });
  const bytes = new Uint8Array(await file.arrayBuffer());
  const kind = sniffImage(bytes);
  if (!kind)
    return NextResponse.json(
      { error: "סוג קובץ לא נתמך (JPG, PNG, WebP, GIF)" },
      { status: 415 },
    );

  const p = provider();
  let url: string;
  try {
    url = await saveImage(TEST_PREFIX, bytes, kind);
  } catch (e) {
    log.error("admin.storage_test_failed", e);
    return NextResponse.json(
      {
        provider: p,
        error: `ההעלאה נכשלה: ${e instanceof Error ? e.message : String(e)}`,
      },
      { status: 502 },
    );
  }

  let publicStatus: number | null = null;
  let publicError: string | null = null;
  try {
    const abs = new URL(url, req.url).toString();
    const r = await fetch(abs, {
      method: "HEAD",
      signal: AbortSignal.timeout(8000),
      cache: "no-store",
    });
    publicStatus = r.status;
  } catch (e) {
    publicError = e instanceof Error ? e.message : String(e);
  }
  return NextResponse.json({ provider: p, url, publicStatus, publicError });
}
