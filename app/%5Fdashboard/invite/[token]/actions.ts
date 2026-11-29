"use server";

import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/session";
import { acceptInvitation, TeamError } from "@/lib/team/service";

export async function acceptInviteAction(
  _p: { error?: string },
  fd: FormData,
): Promise<{ error?: string }> {
  const token = String(fd.get("token") ?? "");
  const session = await getSession();
  if (!session)
    redirect(`/sign-in?next=${encodeURIComponent(`/invite/${token}`)}`);
  let storeId: string;
  try {
    ({ storeId } = await acceptInvitation(token, session.user));
  } catch (e) {
    if (e instanceof TeamError) return { error: e.message };
    throw e;
  }
  redirect(`/stores/${storeId}/orders`);
}
