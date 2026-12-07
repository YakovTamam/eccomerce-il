import { connection, NextResponse } from "next/server";

/** Liveness probe for monitoring and the dev agent: no DB, no secrets, just the deployed commit. */
export async function GET() {
  await connection(); // per-request, never prerendered
  return NextResponse.json(
    {
      ok: true,
      commit: process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) || null,
      env: process.env.VERCEL_ENV || "local",
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
