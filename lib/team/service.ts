import { createHash, randomBytes } from "node:crypto";
import { and, eq, gt, isNull, sql } from "drizzle-orm";
import { z } from "zod";
import { audit } from "@/lib/audit/log";
import { getDb, type Db } from "@/lib/db/client";
import { storeInvitations, storeMembers, stores, users } from "@/lib/db/schema";
import { withStore } from "@/lib/db/with-store";

/**
 * Store team (ADR 0017). Roles:
 * - owner: everything, incl. the team and ownership; a store always keeps at least one owner.
 * - admin: everything except changing owners or other admins; can invite/remove staff.
 * - staff: day-to-day (orders, products, chats); no payments, team or legal settings.
 */
export type Role = "owner" | "admin" | "staff";
export class TeamError extends Error {}

const INVITE_DAYS = 7;
export const hashToken = (t: string) =>
  createHash("sha256").update(t).digest("hex");

export const inviteSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("כתובת אימייל לא תקינה")
    .max(200),
  role: z.enum(["admin", "staff"]),
});

/** Who may grant/change/remove `target` role. */
export function canManage(actor: Role, target: Role) {
  if (actor === "owner") return true;
  if (actor === "admin") return target === "staff";
  return false;
}

/** Members with their name/e-mail (users are platform data; membership rows are read under RLS). */
export async function listTeam(storeId: string, db: Db = getDb()) {
  const members = await withStore(
    storeId,
    (tx) => tx.select().from(storeMembers),
    db,
  );
  const ids = members.map((m) => m.userId);
  const people = ids.length
    ? await db
        .select({ id: users.id, name: users.name, email: users.email })
        .from(users)
        .where(sql`${users.id} in ${ids}`)
    : [];
  const byId = new Map(people.map((p) => [p.id, p]));
  const invites = await withStore(
    storeId,
    (tx) =>
      tx
        .select()
        .from(storeInvitations)
        .where(
          and(
            isNull(storeInvitations.acceptedAt),
            gt(storeInvitations.expiresAt, new Date()),
          ),
        ),
    db,
  );
  const order: Record<Role, number> = { owner: 0, admin: 1, staff: 2 };
  return {
    members: members
      .map((m) => ({
        userId: m.userId,
        role: m.role as Role,
        name: byId.get(m.userId)?.name ?? "",
        email: byId.get(m.userId)?.email ?? "",
      }))
      .sort(
        (a, b) => order[a.role] - order[b.role] || a.name.localeCompare(b.name),
      ),
    invites: invites.map((i) => ({
      id: i.id,
      email: i.email,
      role: i.role,
      expiresAt: i.expiresAt,
    })),
  };
}

/** Creates (or renews) an invitation and returns the raw token for the e-mail link. */
export async function createInvitation(
  storeId: string,
  actor: { id: string; role: Role },
  input: z.input<typeof inviteSchema>,
  db: Db = getDb(),
) {
  const p = inviteSchema.parse(input);
  if (!canManage(actor.role, p.role))
    throw new TeamError(
      actor.role === "admin"
        ? "מנהלים יכולים להזמין רק עובדים. מנהל נוסף מוזמן על ידי בעל החנות."
        : "אין לך הרשאה להזמין לצוות",
    );
  const [existingUser] = await db
    .select({ id: users.id })
    .from(users)
    .where(sql`lower(${users.email}) = ${p.email}`);
  const token = randomBytes(32).toString("base64url");
  await withStore(
    storeId,
    async (tx) => {
      if (existingUser) {
        const [m] = await tx
          .select()
          .from(storeMembers)
          .where(eq(storeMembers.userId, existingUser.id));
        if (m) throw new TeamError("המשתמש כבר בצוות של החנות");
      }
      // one live invitation per address: a new one replaces the old link
      await tx
        .delete(storeInvitations)
        .where(
          and(
            eq(storeInvitations.email, p.email),
            isNull(storeInvitations.acceptedAt),
          ),
        );
      const [inv] = await tx
        .insert(storeInvitations)
        .values({
          storeId,
          email: p.email,
          role: p.role,
          tokenHash: hashToken(token),
          invitedBy: actor.id,
          expiresAt: new Date(Date.now() + INVITE_DAYS * 86_400_000),
        })
        .returning();
      await audit(
        tx,
        storeId,
        { type: "user", id: actor.id },
        {
          action: "team.invite",
          entity: "store_invitation",
          entityId: inv.id,
          after: { email: p.email, role: p.role },
        },
      );
    },
    db,
  );
  return { token, ...p };
}

/** Public view of an invitation from its link (no store context yet: looked up by token hash). */
export async function getInvitation(token: string, db: Db = getDb()) {
  if (!/^[\w-]{20,100}$/.test(token)) return null;
  const [row] = await db
    .select({
      id: storeInvitations.id,
      storeId: storeInvitations.storeId,
      email: storeInvitations.email,
      role: storeInvitations.role,
      expiresAt: storeInvitations.expiresAt,
      acceptedAt: storeInvitations.acceptedAt,
      storeName: stores.name,
      inviter: users.name,
    })
    .from(storeInvitations)
    .innerJoin(stores, eq(stores.id, storeInvitations.storeId))
    .leftJoin(users, eq(users.id, storeInvitations.invitedBy))
    .where(eq(storeInvitations.tokenHash, hashToken(token)));
  if (!row) return null;
  const state = row.acceptedAt
    ? ("used" as const)
    : row.expiresAt < new Date()
      ? ("expired" as const)
      : ("open" as const);
  return { ...row, state };
}

/**
 * Accepting proves the address (the link was mailed there), so the account must use that e-mail,
 * and it is marked verified.
 */
export async function acceptInvitation(
  token: string,
  user: { id: string; email: string },
  db: Db = getDb(),
) {
  const inv = await getInvitation(token, db);
  if (!inv || inv.state === "used")
    throw new TeamError("ההזמנה לא תקפה או שכבר השתמשו בה");
  if (inv.state === "expired")
    throw new TeamError("פג תוקף ההזמנה. בקשו מהחנות לשלוח הזמנה חדשה.");
  if (user.email.toLowerCase() !== inv.email)
    throw new TeamError(
      `ההזמנה נשלחה אל ${inv.email}. התחברו עם החשבון של הכתובת הזו.`,
    );
  await withStore(
    inv.storeId,
    async (tx) => {
      const [claimed] = await tx
        .update(storeInvitations)
        .set({ acceptedAt: new Date() })
        .where(
          and(
            eq(storeInvitations.id, inv.id),
            isNull(storeInvitations.acceptedAt),
          ),
        )
        .returning();
      if (!claimed) throw new TeamError("ההזמנה כבר נוצלה");
      await tx
        .insert(storeMembers)
        .values({ storeId: inv.storeId, userId: user.id, role: inv.role })
        .onConflictDoNothing();
      await audit(
        tx,
        inv.storeId,
        { type: "user", id: user.id },
        {
          action: "team.join",
          entity: "store_member",
          entityId: user.id,
          after: { role: inv.role, email: inv.email },
        },
      );
    },
    db,
  );
  await db
    .update(users)
    .set({ emailVerified: true })
    .where(eq(users.id, user.id));
  return { storeId: inv.storeId };
}

async function ownersCount(tx: Parameters<Parameters<typeof withStore>[1]>[0]) {
  const rows = await tx
    .select({ userId: storeMembers.userId })
    .from(storeMembers)
    .where(eq(storeMembers.role, "owner"));
  return rows.length;
}

export async function changeRole(
  storeId: string,
  actor: { id: string; role: Role },
  userId: string,
  to: Role,
  db: Db = getDb(),
) {
  await withStore(
    storeId,
    async (tx) => {
      const [m] = await tx
        .select()
        .from(storeMembers)
        .where(eq(storeMembers.userId, userId))
        .for("update");
      if (!m) throw new TeamError("החבר/ה לא נמצא/ה בצוות");
      const from = m.role as Role;
      if (from === to) return;
      if (!canManage(actor.role, from) || !canManage(actor.role, to))
        throw new TeamError("אין לך הרשאה לשנות את התפקיד הזה");
      if (from === "owner" && (await ownersCount(tx)) <= 1)
        throw new TeamError("לחנות חייב להיות לפחות בעלים אחד");
      await tx
        .update(storeMembers)
        .set({ role: to })
        .where(eq(storeMembers.userId, userId));
      await audit(
        tx,
        storeId,
        { type: "user", id: actor.id },
        {
          action: "team.role_change",
          entity: "store_member",
          entityId: userId,
          before: { role: from },
          after: { role: to },
        },
      );
    },
    db,
  );
}

/** Removes a member (or the actor leaving: anyone may leave, except the last owner). */
export async function removeMember(
  storeId: string,
  actor: { id: string; role: Role },
  userId: string,
  db: Db = getDb(),
) {
  await withStore(
    storeId,
    async (tx) => {
      const [m] = await tx
        .select()
        .from(storeMembers)
        .where(eq(storeMembers.userId, userId))
        .for("update");
      if (!m) throw new TeamError("החבר/ה לא נמצא/ה בצוות");
      const self = userId === actor.id;
      if (!self && !canManage(actor.role, m.role as Role))
        throw new TeamError("אין לך הרשאה להסיר את החבר/ה הזה/ו");
      if (m.role === "owner" && (await ownersCount(tx)) <= 1)
        throw new TeamError("לחנות חייב להיות לפחות בעלים אחד");
      await tx.delete(storeMembers).where(eq(storeMembers.userId, userId));
      await audit(
        tx,
        storeId,
        { type: "user", id: actor.id },
        {
          action: self ? "team.leave" : "team.remove",
          entity: "store_member",
          entityId: userId,
          before: { role: m.role },
        },
      );
    },
    db,
  );
}

export async function revokeInvitation(
  storeId: string,
  actor: { id: string; role: Role },
  invitationId: string,
  db: Db = getDb(),
) {
  await withStore(
    storeId,
    async (tx) => {
      const [inv] = await tx
        .select()
        .from(storeInvitations)
        .where(eq(storeInvitations.id, invitationId));
      if (!inv) return;
      if (!canManage(actor.role, inv.role))
        throw new TeamError("אין לך הרשאה לבטל את ההזמנה");
      await tx
        .delete(storeInvitations)
        .where(eq(storeInvitations.id, invitationId));
      await audit(
        tx,
        storeId,
        { type: "user", id: actor.id },
        {
          action: "team.invite_revoke",
          entity: "store_invitation",
          entityId: invitationId,
          before: { email: inv.email, role: inv.role },
        },
      );
    },
    db,
  );
}
