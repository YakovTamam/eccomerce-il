import { requirePlatformAdmin } from "@/lib/admin/auth";
import { readDemoFile } from "@/lib/admin/demos";

/** Files of the private demo sites. The admin layout does not run for route handlers, so the guard is here. */
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ path: string[] }> },
) {
  await requirePlatformAdmin();
  const file = await readDemoFile((await params).path);
  if (!file) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(file.body), {
    headers: {
      "Content-Type": file.type,
      // the admin's own browser only, never a shared cache
      "Cache-Control": file.type.startsWith("text/html")
        ? "private, no-store"
        : "private, max-age=3600",
      "X-Robots-Tag": "noindex, nofollow",
    },
  });
}
