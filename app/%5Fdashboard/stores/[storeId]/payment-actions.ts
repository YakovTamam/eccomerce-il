"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireStoreAccess } from "@/lib/auth/access";
import { log } from "@/lib/log";
import {
  disconnectPaymentAccount,
  saveCardcomAccount,
} from "@/lib/payments/store";

/** `values` echo what was typed (never the password) so a validation error doesn't wipe the form. */
export type PState = {
  error?: string;
  ok?: string;
  values?: { terminalNumber: string; apiName: string };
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
  const values = {
    terminalNumber: String(fd.get("terminalNumber") ?? ""),
    apiName: String(fd.get("apiName") ?? ""),
  };
  try {
    await saveCardcomAccount(
      storeId,
      {
        ...values,
        apiPassword: String(fd.get("apiPassword") ?? "") || undefined,
      },
      user.id,
    );
  } catch (e) {
    if (e instanceof z.ZodError) return { error: e.issues[0].message, values };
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
    ok: "המסוף חובר. מומלץ לבצע קנייה של ₪1 ולהחזיר אותה כדי לוודא שהכול עובד.",
  };
}

export async function disconnectPaymentAccountAction(fd: FormData) {
  const storeId = String(fd.get("storeId") ?? "");
  const { user, role } = await requireStoreAccess(storeId);
  if (role === "staff") return;
  await disconnectPaymentAccount(storeId, user.id);
  revalidatePath(`/stores/${storeId}/payments`);
}
