import { requirePlatformAdmin } from "@/lib/admin/auth";
import { demoResponse } from "@/lib/admin/demo-response";

/** A heavy site has a function of its own: one function may hold 250 MB (ADR 0042, next.config.ts). */
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ path: string[] }> },
) {
  await requirePlatformAdmin();
  return demoResponse(["the-house", ...(await params).path]);
}
