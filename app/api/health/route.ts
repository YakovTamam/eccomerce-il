import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

/** Liveness probe for monitoring and the dev agent: no DB, no secrets, just the deployed commit. */
export function GET() {
  return NextResponse.json(
    {
      ok: true,
      commit: process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) || null,
      env: process.env.VERCEL_ENV || "local",
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
