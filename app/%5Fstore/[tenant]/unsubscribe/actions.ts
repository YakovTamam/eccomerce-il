"use server";

import { optOutByLink } from "@/lib/marketing/abandoned";
import { limitAction, TOO_MANY } from "@/lib/ratelimit";
import { currentStore } from "@/lib/storefront/tenant";

export type UState = { done?: boolean; error?: string };

/** Opt-out happens on an explicit click (POST): mail scanners that open links must not unsubscribe people. */
export async function unsubscribeAction(
  _p: UState,
  fd: FormData,
): Promise<UState> {
  const store = await currentStore();
  if (!(await limitAction("unsubscribe", 20, 60))) return { error: TOO_MANY };
  if (!(await optOutByLink(store.id, String(fd.get("t") ?? ""))))
    return { error: "הקישור לא תקף. אפשר לפנות לחנות ונסיר אתכם ידנית." };
  return { done: true };
}
