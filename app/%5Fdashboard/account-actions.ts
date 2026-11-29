"use server";

import { headers } from "next/headers";
import { getAuth } from "@/lib/auth/auth";
import { getSession } from "@/lib/auth/session";
import { rateLimit } from "@/lib/ratelimit";

export type VState = { ok?: string; error?: string };

export async function resendVerificationAction(): Promise<VState> {
  const session = await getSession();
  if (!session) return { error: "צריך להתחבר מחדש" };
  if (session.user.emailVerified) return { ok: "האימייל כבר מאומת" };
  if (!(await rateLimit(`verify-mail:${session.user.id}`, 3, 3600)))
    return { error: "כבר שלחנו כמה הודעות. נסו שוב בעוד שעה." };
  await getAuth().api.sendVerificationEmail({
    body: { email: session.user.email, callbackURL: "/email-verified" },
    headers: await headers(),
  });
  return { ok: `שלחנו קישור אימות אל ${session.user.email}` };
}
