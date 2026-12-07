"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { claimAdminWithEnvToken } from "@/lib/admin/claim";
import { getSession } from "@/lib/auth/session";
import { log } from "@/lib/log";
import { clientIpFromHeaders, rateLimit } from "@/lib/ratelimit";

export type ClaimState = { error?: string };

const schema = z.object({ token: z.string().min(1).max(200) });

export async function claimAdminAction(
  _prev: ClaimState,
  formData: FormData,
): Promise<ClaimState> {
  const session = await getSession();
  if (!session) redirect("/sign-in?next=%2Fclaim-admin");

  const parsed = schema.safeParse({ token: formData.get("token") });
  if (!parsed.success) return { error: "נא להזין את קוד ההקמה" };

  const ip = clientIpFromHeaders(await headers());
  if (!(await rateLimit(`claim-admin:${ip}`, 5, 3600)))
    return { error: "יותר מדי ניסיונות. נסו שוב בעוד שעה." };

  const result = await claimAdminWithEnvToken(
    session.user.id,
    parsed.data.token,
  );
  if (result === "bad_token") {
    log.warn("admin.claim_bad_token", { userId: session.user.id });
    return { error: "הקוד שגוי" };
  }
  if (result === "unavailable") return { error: "ההקמה כבר הושלמה" };
  log.info("admin.claimed", { userId: session.user.id });
  redirect("/admin");
}
