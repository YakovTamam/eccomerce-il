import { requirePlatformAdmin } from "@/lib/admin/auth";
import { demoResponse } from "@/lib/admin/demo-response";

/** Files of the private demo sites. The admin layout does not run for route handlers, so the guard is here. */
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ path: string[] }> },
) {
  await requirePlatformAdmin();
  return demoResponse((await params).path);
}
