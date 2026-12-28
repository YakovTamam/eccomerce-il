import { randomInt } from "node:crypto";
import { eq, sql } from "drizzle-orm";
import { z } from "zod";
import { getDb, type Db } from "@/lib/db/client";
import { demoRooms } from "@/lib/db/schema";

/**
 * Phone → big screen remote for the public concept pages (ADR 0039). The screen opens a room and polls it;
 * the phone that scanned the code writes what it shows. Nothing personal is stored.
 */
const ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
const CODE_LENGTH = 8;
/** A room answers for this long after the last touch. */
const TTL = sql`now() - interval '30 minutes'`;

export const roomCode = z
  .string()
  .regex(new RegExp(`^[${ALPHABET}]{${CODE_LENGTH}}$`));

export const remoteState = z
  .object({
    /** Counts up on the phone; the screen applies only newer states. */
    n: z.number().int().min(0).max(1_000_000),
    act: z.number().int().min(-1).max(9),
    open: z.boolean(),
    spray: z.number().int().min(0).max(100_000),
    size: z.enum(["50", "100"]).nullable(),
    bag: z.number().int().min(0).max(99),
  })
  .strict();
export type RemoteState = z.infer<typeof remoteState>;

export const remotePost = z.union([
  z.object({ op: z.literal("open") }).strict(),
  z.object({ code: roomCode, state: remoteState }).strict(),
]);

export async function openRoom(db: Db = getDb()): Promise<string> {
  await db.execute(
    sql`delete from demo_rooms where updated_at < now() - interval '1 day'`,
  );
  const code = Array.from(
    { length: CODE_LENGTH },
    () => ALPHABET[randomInt(ALPHABET.length)],
  ).join("");
  await db.insert(demoRooms).values({ code });
  return code;
}

/** Returns false when the room does not exist or has expired. An older state never replaces a newer one. */
export async function writeRoom(
  code: string,
  state: RemoteState,
  db: Db = getDb(),
): Promise<boolean> {
  const rows = await db
    .update(demoRooms)
    .set({
      state: sql`case when coalesce((${demoRooms.state}->>'n')::int, -1) < ${state.n}
        then ${JSON.stringify(state)}::jsonb else ${demoRooms.state} end`,
      updatedAt: sql`now()`,
    })
    .where(sql`${eq(demoRooms.code, code)} and ${demoRooms.updatedAt} > ${TTL}`)
    .returning({ code: demoRooms.code });
  return rows.length > 0;
}

/** `null` when the room is unknown or expired; `{ state: null }` while waiting for a phone. */
export async function readRoom(
  code: string,
  db: Db = getDb(),
): Promise<{ state: RemoteState | null } | null> {
  const [row] = await db
    .select({ state: demoRooms.state })
    .from(demoRooms)
    .where(
      sql`${eq(demoRooms.code, code)} and ${demoRooms.updatedAt} > ${TTL}`,
    );
  if (!row) return null;
  const parsed = remoteState.safeParse(row.state);
  return { state: parsed.success ? parsed.data : null };
}
