"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireStoreAccess } from "@/lib/auth/access";
import { CustomerError, eraseCustomer } from "@/lib/customers/service";

export type CState = { error?: string; ok?: string };

export async function eraseCustomerAction(
  _p: CState,
  fd: FormData,
): Promise<CState> {
  const storeId = String(fd.get("storeId") ?? "");
  const { user, role } = await requireStoreAccess(storeId);
  if (role === "staff")
    return { error: "רק בעלים או מנהלים יכולים למחוק פרטי לקוח" };
  const id = z.string().uuid().safeParse(fd.get("customerId"));
  if (!id.success) return { error: "לקוח לא תקין" };
  if (fd.get("confirm") !== "on") return { error: "יש לאשר את המחיקה" };
  try {
    const r = await eraseCustomer(storeId, id.data, user.id);
    revalidatePath(`/stores/${storeId}/customers`);
    return {
      ok: `הפרטים נמחקו. ${r.orders} הזמנות נשמרו ללא פרטים מזהים, ${r.conversations} שיחות נמחקו.`,
    };
  } catch (e) {
    if (e instanceof CustomerError) return { error: e.message };
    throw e;
  }
}
