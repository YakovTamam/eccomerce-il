import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { Pool } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import { eq, inArray, sql } from "drizzle-orm";
import * as schema from "@/lib/db/schema";
import { withStore } from "@/lib/db/with-store";
import { createStoreForUser, isMemberOfStore } from "@/lib/tenancy/stores";
import {
  acceptInvitation,
  canManage,
  changeRole,
  createInvitation,
  getInvitation,
  listTeam,
  removeMember,
  revokeInvitation,
} from "@/lib/team/service";

const url = process.env.TEST_DATABASE_URL;

describe("team permissions", () => {
  it("owners manage everyone, admins only staff, staff nobody", () => {
    expect(canManage("owner", "owner")).toBe(true);
    expect(canManage("admin", "staff")).toBe(true);
    expect(canManage("admin", "admin")).toBe(false);
    expect(canManage("admin", "owner")).toBe(false);
    expect(canManage("staff", "staff")).toBe(false);
  });
});

describe.skipIf(!url)("team invitations and roles", () => {
  const pool = new Pool({ connectionString: url, max: 4 });
  const db = drizzle(pool, { schema });
  const sfx = Math.random().toString(36).slice(2, 8);
  const ids: string[] = [];
  let S: string, other: string;
  const mk = async (name: string) => {
    const [u] = await db
      .insert(schema.users)
      .values({ email: `${name}-${sfx}@t.test`, name })
      .returning();
    ids.push(u.id);
    return u;
  };

  beforeAll(async () => {
    const owner = await mk("owner");
    S = (
      await createStoreForUser(
        owner.id,
        { name: "חנות צוות", slug: `tm-${sfx}` },
        db,
      )
    ).id;
    other = (
      await createStoreForUser(
        owner.id,
        { name: "אחרת", slug: `tm2-${sfx}` },
        db,
      )
    ).id;
  });
  afterAll(async () => {
    await db.delete(schema.stores).where(sql`id in (${S}, ${other})`);
    await db.delete(schema.users).where(inArray(schema.users.id, ids));
    await pool.end();
  });

  it("invite → accept with the invited address only, once; the e-mail becomes verified", async () => {
    const owner = { id: ids[0], role: "owner" as const };
    const anna = await mk("anna");
    const eve = await mk("eve");
    const inv = await createInvitation(
      S,
      owner,
      { email: ` ANNA-${sfx}@t.test `, role: "admin" },
      db,
    );
    expect(inv.email).toBe(`anna-${sfx}@t.test`);
    // only the hash is stored
    const rows = await withStore(
      S,
      (tx) => tx.select().from(schema.storeInvitations),
      db,
    );
    expect(JSON.stringify(rows)).not.toContain(inv.token);
    expect(
      await withStore(
        other,
        (tx) => tx.select().from(schema.storeInvitations),
        db,
      ),
    ).toEqual([]);

    expect((await getInvitation(inv.token, db))?.state).toBe("open");
    await expect(acceptInvitation(inv.token, eve, db)).rejects.toThrow(
      /ההזמנה נשלחה אל/,
    );
    await acceptInvitation(
      inv.token,
      { id: anna.id, email: anna.email.toUpperCase() },
      db,
    );
    expect(await isMemberOfStore(anna.id, S, db)).toBe("admin");
    expect(await isMemberOfStore(anna.id, other, db)).toBeNull();
    const [a] = await db
      .select()
      .from(schema.users)
      .where(eq(schema.users.id, anna.id));
    expect(a.emailVerified).toBe(true);
    await expect(acceptInvitation(inv.token, anna, db)).rejects.toThrow(
      /לא תקפה/,
    );
    expect(await getInvitation("x".repeat(43), db)).toBeNull();

    // already a member → can't be invited again
    await expect(
      createInvitation(S, owner, { email: anna.email, role: "staff" }, db),
    ).rejects.toThrow("המשתמש כבר בצוות");
    const log = await withStore(
      S,
      (tx) => tx.select().from(schema.auditLog),
      db,
    );
    expect(log.map((l) => l.action)).toEqual(
      expect.arrayContaining(["team.invite", "team.join"]),
    );
  });

  it("expired invitations can't be used; a new invite replaces the old link; revoke", async () => {
    const owner = { id: ids[0], role: "owner" as const };
    const bob = await mk("bob");
    const first = await createInvitation(
      S,
      owner,
      { email: bob.email, role: "staff" },
      db,
    );
    const second = await createInvitation(
      S,
      owner,
      { email: bob.email, role: "staff" },
      db,
    );
    expect(await getInvitation(first.token, db)).toBeNull();
    await withStore(
      S,
      (tx) =>
        tx
          .update(schema.storeInvitations)
          .set({ expiresAt: new Date(Date.now() - 1000) }),
      db,
    );
    await expect(acceptInvitation(second.token, bob, db)).rejects.toThrow(
      /פג תוקף/,
    );
    const third = await createInvitation(
      S,
      owner,
      { email: bob.email, role: "staff" },
      db,
    );
    const inv = (await listTeam(S, db)).invites.find(
      (i) => i.email === bob.email,
    )!;
    await revokeInvitation(S, owner, inv.id, db);
    expect(await getInvitation(third.token, db)).toBeNull();
  });

  it("admins can't touch owners or admins; the last owner can't leave or be demoted", async () => {
    const owner = { id: ids[0], role: "owner" as const };
    const anna = { id: ids[1], role: "admin" as const };
    await expect(
      createInvitation(
        S,
        anna,
        { email: `x-${sfx}@t.test`, role: "admin" },
        db,
      ),
    ).rejects.toThrow(/מנהלים יכולים להזמין רק עובדים/);
    await expect(removeMember(S, anna, owner.id, db)).rejects.toThrow(
      /אין לך הרשאה/,
    );
    await expect(changeRole(S, anna, owner.id, "staff", db)).rejects.toThrow(
      /אין לך הרשאה/,
    );
    await expect(removeMember(S, owner, owner.id, db)).rejects.toThrow(
      /לפחות בעלים אחד/,
    );
    await expect(changeRole(S, owner, owner.id, "admin", db)).rejects.toThrow(
      /לפחות בעלים אחד/,
    );

    // promote anna to owner → now the first owner may step down
    await changeRole(S, owner, anna.id, "owner", db);
    await changeRole(S, { id: anna.id, role: "owner" }, owner.id, "staff", db);
    expect(await isMemberOfStore(owner.id, S, db)).toBe("staff");
    // anyone may leave
    await removeMember(S, { id: owner.id, role: "staff" }, owner.id, db);
    expect(await isMemberOfStore(owner.id, S, db)).toBeNull();
    const team = await listTeam(S, db);
    expect(team.members.map((m) => m.role)).toEqual(["owner"]);
  });
});
