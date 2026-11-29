"use server";

import { and, eq } from "drizzle-orm";
import { customers } from "@/lib/db/schema";
import { withStore } from "@/lib/db/with-store";
import { verifyLink } from "@/lib/marketing/abandoned";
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
  const customerId = verifyLink(
    "unsubscribe",
    store.id,
    String(fd.get("t") ?? ""),
  );
  if (!customerId)
    return { error: "הקישור לא תקף. אפשר לפנות לחנות ונסיר אתכם ידנית." };
  await withStore(store.id, (tx) =>
    tx
      .update(customers)
      .set({ marketingOptIn: false, optInAt: null })
      .where(
        and(eq(customers.id, customerId), eq(customers.storeId, store.id)),
      ),
  );
  return { done: true };
}
