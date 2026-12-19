"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireStoreAccess } from "@/lib/auth/access";
import { log } from "@/lib/log";
import {
  disconnectPaymentAccount,
  PaymentAccountError,
  savePaymentAccount,
} from "@/lib/payments/store";
import { providerDef } from "@/lib/payments/registry";
import { eq } from "drizzle-orm";
import { audit } from "@/lib/audit/log";
import { stores } from "@/lib/db/schema";
import { withStore } from "@/lib/db/with-store";
import { OFFLINE_METHODS, offlinePaymentSchema } from "@/lib/payments/offline";
import { invalidateStore } from "@/lib/storefront/revalidate";

/** `values` echo the non-secret fields typed (never secrets) so a validation error doesn't wipe the form. */
export type PState = {
  error?: string;
  ok?: string;
  values?: Record<string, string>;
};

export async function savePaymentAccountAction(
  _p: PState,
  fd: FormData,
): Promise<PState> {
  const storeId = String(fd.get("storeId") ?? "");
  const { user, role } = await requireStoreAccess(storeId);
  if (role === "staff")
    return { error: "רק בעלים או מנהלים יכולים לחבר סליקה" };
  if (!user.emailVerified)
    return {
      error: "קודם צריך לאמת את כתובת האימייל (הקישור נשלח אליכם בהרשמה).",
    };
  const def = providerDef(String(fd.get("provider") ?? ""));
  if (!def) return { error: "נא לבחור ספק סליקה" };
  const input: Record<string, string> = {};
  const values: Record<string, string> = {};
  for (const f of def.fields) {
    input[f.name] = String(fd.get(f.name) ?? "");
    if (!f.secret || f.required) values[f.name] = input[f.name];
  }
  // secret but required values (like an API user name) are echoed only back to the same form on error
  try {
    await savePaymentAccount(storeId, def.id, input, user.id);
  } catch (e) {
    if (e instanceof z.ZodError) return { error: e.issues[0].message, values };
    if (e instanceof PaymentAccountError) return { error: e.message, values };
    if (e instanceof Error && /ENCRYPTION_KEY/.test(e.message))
      return {
        error: "שמירת פרטי הסליקה לא זמינה כרגע (חסר מפתח הצפנה בשרת)",
        values,
      };
    log.error("payments.save_failed", e, { storeId });
    return { error: "השמירה נכשלה. נסו שוב.", values };
  }
  revalidatePath(`/stores/${storeId}/payments`);
  return {
    ok: `${def.label} חובר. מומלץ לבצע קנייה של ₪1 ולהחזיר אותה כדי לוודא שהכול עובד.`,
  };
}

export async function disconnectPaymentAccountAction(fd: FormData) {
  const storeId = String(fd.get("storeId") ?? "");
  const { user, role } = await requireStoreAccess(storeId);
  if (role === "staff") return;
  await disconnectPaymentAccount(storeId, user.id);
  revalidatePath(`/stores/${storeId}/payments`);
}

/** Payment outside the system: cash / bank transfer / Bit, plus the text shoppers see (ADR 0038). */
export async function saveOfflinePaymentAction(
  _p: PState,
  fd: FormData,
): Promise<PState> {
  const storeId = String(fd.get("storeId") ?? "");
  const { user, role } = await requireStoreAccess(storeId);
  if (role === "staff")
    return { error: "רק בעלים או מנהלים יכולים לשנות אמצעי תשלום" };
  const instructions = String(fd.get("instructions") ?? "");
  const methods = OFFLINE_METHODS.filter((m) => fd.get(`m_${m}`) === "on");
  const parsed = offlinePaymentSchema.safeParse({ methods, instructions });
  if (!parsed.success)
    return {
      error: parsed.error.issues[0].message,
      values: { instructions, methods: methods.join(",") },
    };
  await withStore(storeId, async (tx) => {
    const [s] = await tx
      .select({ settings: stores.settings })
      .from(stores)
      .where(eq(stores.id, storeId));
    const prev = (s?.settings as Record<string, unknown>) ?? {};
    await tx
      .update(stores)
      .set({ settings: { ...prev, offlinePayment: parsed.data } })
      .where(eq(stores.id, storeId));
    await audit(
      tx,
      storeId,
      { type: "user", id: user.id },
      {
        action: "settings.offline_payment",
        entity: "store",
        entityId: storeId,
        before: prev.offlinePayment ?? null,
        after: parsed.data,
      },
    );
  });
  invalidateStore(storeId);
  revalidatePath(`/stores/${storeId}/payments`);
  return {
    ok: parsed.data.methods.length
      ? "נשמר. הלקוחות יראו את האפשרויות האלה בקופה."
      : "נשמר. תשלום מחוץ למערכת כבוי.",
  };
}
