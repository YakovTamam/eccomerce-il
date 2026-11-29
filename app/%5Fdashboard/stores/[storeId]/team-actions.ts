"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireStoreAccess } from "@/lib/auth/access";
import { sendAuthEmail } from "@/lib/auth/emails";
import { teamInviteEmail } from "@/lib/email/templates";
import { appOrigin } from "@/lib/payments";
import { limitAction, TOO_MANY } from "@/lib/ratelimit";
import {
  changeRole,
  createInvitation,
  removeMember,
  revokeInvitation,
  TeamError,
  type Role,
} from "@/lib/team/service";
import { withStore } from "@/lib/db/with-store";
import { stores } from "@/lib/db/schema";
import { eq } from "drizzle-orm";

export type TState = {
  error?: string;
  ok?: string;
  values?: { email: string; role: string };
};

const uuid = z.string().uuid();

async function guard<T>(fn: () => Promise<T>): Promise<{ error?: string }> {
  try {
    await fn();
    return {};
  } catch (e) {
    if (e instanceof TeamError) return { error: e.message };
    if (e instanceof z.ZodError) return { error: e.issues[0].message };
    throw e;
  }
}

export async function inviteAction(_p: TState, fd: FormData): Promise<TState> {
  const storeId = String(fd.get("storeId") ?? "");
  const { user, role } = await requireStoreAccess(storeId);
  const values = {
    email: String(fd.get("email") ?? ""),
    role: String(fd.get("role") ?? "staff"),
  };
  if (!(await limitAction("team:invite", 20, 3600)))
    return { error: TOO_MANY, values };
  let invite: Awaited<ReturnType<typeof createInvitation>> | undefined;
  const r = await guard(async () => {
    invite = await createInvitation(
      storeId,
      { id: user.id, role: role as Role },
      { email: values.email, role: values.role as "admin" | "staff" },
    );
  });
  if (r.error || !invite) return { error: r.error, values };
  const [s] = await withStore(storeId, (tx) =>
    tx.select({ name: stores.name }).from(stores).where(eq(stores.id, storeId)),
  );
  await sendAuthEmail(
    "team_invite",
    teamInviteEmail(invite.email, {
      storeName: s?.name ?? "",
      inviter: user.name,
      role: invite.role,
      url: `${appOrigin()}/invite/${invite.token}`,
    }),
  );
  revalidatePath(`/stores/${storeId}/team`);
  return { ok: `נשלחה הזמנה אל ${invite.email}` };
}

export async function changeRoleAction(
  _p: TState,
  fd: FormData,
): Promise<TState> {
  const storeId = String(fd.get("storeId") ?? "");
  const { user, role } = await requireStoreAccess(storeId);
  const userId = uuid.parse(fd.get("userId"));
  const to = z.enum(["owner", "admin", "staff"]).parse(fd.get("role"));
  const r = await guard(() =>
    changeRole(storeId, { id: user.id, role: role as Role }, userId, to),
  );
  if (r.error) return r;
  revalidatePath(`/stores/${storeId}/team`);
  return { ok: "התפקיד עודכן" };
}

export async function removeMemberAction(
  _p: TState,
  fd: FormData,
): Promise<TState> {
  const storeId = String(fd.get("storeId") ?? "");
  const { user, role } = await requireStoreAccess(storeId);
  const userId = uuid.parse(fd.get("userId"));
  const r = await guard(() =>
    removeMember(storeId, { id: user.id, role: role as Role }, userId),
  );
  if (r.error) return r;
  if (userId === user.id) redirect("/");
  revalidatePath(`/stores/${storeId}/team`);
  return { ok: "הוסר/ה מהצוות" };
}

export async function revokeInviteAction(fd: FormData) {
  const storeId = String(fd.get("storeId") ?? "");
  const { user, role } = await requireStoreAccess(storeId);
  await guard(() =>
    revokeInvitation(
      storeId,
      { id: user.id, role: role as Role },
      uuid.parse(fd.get("invitationId")),
    ),
  );
  revalidatePath(`/stores/${storeId}/team`);
}
