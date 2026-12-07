import { createHash, timingSafeEqual } from "node:crypto";
import { sql } from "drizzle-orm";
import { getDb, type Db } from "@/lib/db/client";

export const MIN_SETUP_TOKEN_LENGTH = 16;

const digest = (s: string) => createHash("sha256").update(s).digest();

/** Constant-time comparison; an unset or too-short expected token never matches. */
export function setupTokenMatches(
  given: string,
  expected: string | undefined,
): boolean {
  if (!expected || expected.length < MIN_SETUP_TOKEN_LENGTH) return false;
  return timingSafeEqual(digest(given), digest(expected));
}

export type ClaimResult = "ok" | "bad_token" | "unavailable";

/**
 * One-time bootstrap of the first platform admin: the signed-in user proves they control the
 * deployment by presenting ADMIN_SETUP_TOKEN (a secret only the founder has in Vercel).
 * Works only while NO admin exists, so it closes itself after the first claim; the single
 * UPDATE ... WHERE NOT EXISTS makes two simultaneous claims race-safe.
 */
export async function claimFirstPlatformAdmin(
  db: Db,
  input: { userId: string; token: string; expected: string | undefined },
): Promise<ClaimResult> {
  if (!input.expected || input.expected.length < MIN_SETUP_TOKEN_LENGTH)
    return "unavailable";
  if (!setupTokenMatches(input.token, input.expected)) return "bad_token";
  const res = await db.execute(sql`
    update users set platform_role = 'admin'
    where id = ${input.userId}
      and not exists (select 1 from users where platform_role = 'admin')
    returning id`);
  return res.rows.length ? "ok" : "unavailable";
}

/** True while the claim page should be offered (token configured and no admin yet). */
export async function adminClaimOpen(
  db: Db,
  expected: string | undefined,
): Promise<boolean> {
  if (!expected || expected.length < MIN_SETUP_TOKEN_LENGTH) return false;
  const res = await db.execute<{ n: number }>(
    sql`select count(*)::int as n from users where platform_role = 'admin'`,
  );
  return Number(res.rows[0].n) === 0;
}

/** App-facing wrappers (the app layer never touches the DB client directly, ADR 0002). */
export const claimAdminWithEnvToken = (userId: string, token: string) =>
  claimFirstPlatformAdmin(getDb(), {
    userId,
    token,
    expected: process.env.ADMIN_SETUP_TOKEN,
  });

export const isAdminClaimOpen = () =>
  adminClaimOpen(getDb(), process.env.ADMIN_SETUP_TOKEN);
