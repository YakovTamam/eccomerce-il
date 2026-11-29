"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { requireStoreAccess } from "@/lib/auth/access";
import { audit } from "@/lib/audit/log";
import { stores } from "@/lib/db/schema";
import { withStore } from "@/lib/db/with-store";
import { legalSettingsSchema } from "@/lib/legal/templates";
import { invalidateStore } from "@/lib/storefront/revalidate";

export type LState = { error?: string; ok?: string };

const FIELDS = [
  "businessName",
  "businessId",
  "address",
  "phone",
  "email",
  "accessibilityContactName",
  "accessibilityContactPhone",
  "accessibilityContactEmail",
  "physicalAccessibility",
  "knownLimitations",
  "returnsNotes",
] as const;

export async function saveLegalAction(
  _p: LState,
  fd: FormData,
): Promise<LState> {
  const storeId = String(fd.get("storeId") ?? "");
  const { user, role } = await requireStoreAccess(storeId);
  if (role === "staff")
    return { error: "רק בעלים או מנהלים יכולים לשנות את הפרטים המשפטיים" };
  const raw = Object.fromEntries(
    FIELDS.map((f) => [f, String(fd.get(f) ?? "")]),
  );
  const p = legalSettingsSchema.safeParse({
    ...raw,
    updatedAt: new Date().toLocaleDateString("en-CA", {
      timeZone: "Asia/Jerusalem",
    }),
  });
  if (!p.success) return { error: p.error.issues[0].message };
  await withStore(storeId, async (tx) => {
    const [s] = await tx
      .select({ settings: stores.settings })
      .from(stores)
      .where(eq(stores.id, storeId));
    await tx
      .update(stores)
      .set({
        settings: {
          ...((s?.settings as Record<string, unknown>) ?? {}),
          legal: p.data,
        },
      })
      .where(eq(stores.id, storeId));
    await audit(
      tx,
      storeId,
      { type: "user", id: user.id },
      {
        action: "legal.update",
        entity: "store",
        entityId: storeId,
        after: {
          businessName: p.data.businessName,
          updatedAt: p.data.updatedAt,
        },
      },
    );
  });
  invalidateStore(storeId);
  revalidatePath(`/stores/${storeId}/legal`); // the form re-renders with the saved values
  return { ok: "נשמר. העמודים בחנות עודכנו." };
}
