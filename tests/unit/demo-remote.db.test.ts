import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { Pool } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { sql } from "drizzle-orm";
import * as schema from "@/lib/db/schema";
import {
  openRoom,
  readRoom,
  remotePost,
  roomCode,
  writeRoom,
  type RemoteState,
} from "@/lib/demo/remote";

const url = process.env.TEST_DATABASE_URL;
const state = (n: number, act = 1): RemoteState => ({
  n,
  act,
  open: true,
  spray: 0,
  size: "50",
  bag: 0,
});

describe("demo remote input", () => {
  it("rejects unknown fields and out-of-range values", () => {
    const code = "ABCDEFGH";
    expect(remotePost.safeParse({ code, state: state(1) }).success).toBe(true);
    expect(
      remotePost.safeParse({ code, state: { ...state(1), html: "x" } }).success,
    ).toBe(false);
    expect(remotePost.safeParse({ code, state: state(1, 50) }).success).toBe(
      false,
    );
    expect(remotePost.safeParse({ code: "abc", state: state(1) }).success).toBe(
      false,
    );
  });
});

describe.skipIf(!url)("demo remote rooms (ADR 0039)", () => {
  const pool = new Pool({ connectionString: url, max: 3 });
  const db = drizzle(pool, { schema });
  beforeAll(async () => {
    await migrate(db, { migrationsFolder: "./drizzle" });
  }, 60_000);
  afterAll(() => pool.end());

  it("passes the phone's state to the screen, newest wins", async () => {
    const code = await openRoom(db);
    expect(roomCode.safeParse(code).success).toBe(true);
    expect(await readRoom(code, db)).toEqual({ state: null });
    expect(await writeRoom(code, state(2, 3), db)).toBe(true);
    expect(await writeRoom(code, state(1, 0), db)).toBe(true); // late packet
    expect((await readRoom(code, db))?.state).toMatchObject({ n: 2, act: 3 });
  });

  it("does not answer for unknown or expired rooms", async () => {
    expect(await readRoom("ZZZZZZZZ", db)).toBeNull();
    expect(await writeRoom("ZZZZZZZZ", state(1), db)).toBe(false);
    const code = await openRoom(db);
    await db.execute(
      sql`update demo_rooms set updated_at = now() - interval '31 minutes' where code = ${code}`,
    );
    expect(await readRoom(code, db)).toBeNull();
    expect(await writeRoom(code, state(1), db)).toBe(false);
  });
});
