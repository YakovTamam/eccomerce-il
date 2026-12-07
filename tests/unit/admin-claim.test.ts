import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { Pool } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import { eq } from "drizzle-orm";
import * as schema from "@/lib/db/schema";
import {
  adminClaimOpen,
  claimFirstPlatformAdmin,
  setupTokenMatches,
} from "@/lib/admin/claim";

const TOKEN = "a-long-random-setup-token-123";

describe("setupTokenMatches", () => {
  it("matches only the exact token", () => {
    expect(setupTokenMatches(TOKEN, TOKEN)).toBe(true);
    expect(setupTokenMatches(TOKEN + "x", TOKEN)).toBe(false);
    expect(setupTokenMatches("", TOKEN)).toBe(false);
  });
  it("never matches when the expected token is unset or too short", () => {
    expect(setupTokenMatches("", undefined)).toBe(false);
    expect(setupTokenMatches("short", "short")).toBe(false);
  });
});

const url = process.env.TEST_DATABASE_URL;
describe.skipIf(!url)("claimFirstPlatformAdmin", () => {
  const pool = new Pool({ connectionString: url, max: 3 });
  const db = drizzle(pool, { schema });
  const s = Math.random().toString(36).slice(2, 8);
  let u1: string, u2: string;

  beforeAll(async () => {
    // Other test files may have created admins; this suite needs a clean slate.
    await db
      .update(schema.users)
      .set({ platformRole: null })
      .where(eq(schema.users.platformRole, "admin"));
    const mk = async (n: string) =>
      (
        await db
          .insert(schema.users)
          .values({ name: n, email: `${n}-${s}@example.com` })
          .returning({ id: schema.users.id })
      )[0].id;
    u1 = await mk("claim1");
    u2 = await mk("claim2");
  });
  afterAll(async () => {
    await db
      .update(schema.users)
      .set({ platformRole: null })
      .where(eq(schema.users.platformRole, "admin"));
    await pool.end();
  });

  it("refuses a wrong token and when no token is configured", async () => {
    expect(
      await claimFirstPlatformAdmin(db, {
        userId: u1,
        token: "nope",
        expected: TOKEN,
      }),
    ).toBe("bad_token");
    expect(
      await claimFirstPlatformAdmin(db, {
        userId: u1,
        token: TOKEN,
        expected: undefined,
      }),
    ).toBe("unavailable");
    expect(await adminClaimOpen(db, undefined)).toBe(false);
    expect(await adminClaimOpen(db, TOKEN)).toBe(true);
  });

  it("grants the first admin, then closes for everyone", async () => {
    expect(
      await claimFirstPlatformAdmin(db, {
        userId: u1,
        token: TOKEN,
        expected: TOKEN,
      }),
    ).toBe("ok");
    const [row] = await db
      .select({ r: schema.users.platformRole })
      .from(schema.users)
      .where(eq(schema.users.id, u1));
    expect(row.r).toBe("admin");
    expect(await adminClaimOpen(db, TOKEN)).toBe(false);
    expect(
      await claimFirstPlatformAdmin(db, {
        userId: u2,
        token: TOKEN,
        expected: TOKEN,
      }),
    ).toBe("unavailable");
  });
});
