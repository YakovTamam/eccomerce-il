import { readDemoFile } from "@/lib/admin/demos";

/** The answer of the demo routes. Call requirePlatformAdmin() first. */
export async function demoResponse(segments: string[]) {
  const file = await readDemoFile(segments);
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
