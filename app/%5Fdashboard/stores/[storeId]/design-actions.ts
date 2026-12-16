"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { requireStoreAccess } from "@/lib/auth/access";
import { stores } from "@/lib/db/schema";
import { withStore } from "@/lib/db/with-store";
import { invalidateStore } from "@/lib/storefront/revalidate";
import { themeSchema } from "@/lib/theme/theme";
import { layoutSchema } from "@/lib/theme/layout";
import { DesignError, saveLayout } from "@/lib/theme/design-service";

export type DesignState = { error?: string; ok?: string };

export async function saveThemeAction(
  _p: DesignState,
  fd: FormData,
): Promise<DesignState> {
  const storeId = String(fd.get("storeId") ?? "");
  await requireStoreAccess(storeId);
  const parsed = themeSchema.safeParse({
    primaryColor: fd.get("primaryColor"),
    secondaryColor: fd.get("secondaryColor"),
    backgroundColor: fd.get("backgroundColor") ?? undefined,
    motion: fd.get("motion") ?? undefined,
    font: fd.get("font"),
    radius: fd.get("radius"),
    logoUrl: fd.get("logoUrl") ? fd.get("logoUrl") : null,
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  await withStore(storeId, async (tx) => {
    const [s] = await tx
      .select({ settings: stores.settings })
      .from(stores)
      .where(eq(stores.id, storeId));
    const settings = {
      ...((s?.settings as Record<string, unknown>) ?? {}),
      theme: parsed.data,
    };
    await tx.update(stores).set({ settings }).where(eq(stores.id, storeId));
  });
  invalidateStore(storeId);
  revalidatePath(`/stores/${storeId}/design`);
  return { ok: "העיצוב נשמר" };
}

const PART: Record<string, string> = {
  header: "כותרת עליונה",
  sideMenu: "תפריט צד",
  bottomBar: "תפריט תחתון",
  announcement: "פס הודעה",
  footer: "פוטר",
};

export async function saveLayoutAction(
  _p: DesignState,
  fd: FormData,
): Promise<DesignState> {
  const storeId = String(fd.get("storeId") ?? "");
  await requireStoreAccess(storeId);
  let raw: unknown;
  try {
    raw = JSON.parse(String(fd.get("layout") ?? ""));
  } catch {
    return { error: "נתונים לא תקינים" };
  }
  const parsed = layoutSchema.safeParse(raw);
  if (!parsed.success) {
    const i = parsed.error.issues[0];
    const where = PART[String(i.path[0])] ?? "";
    const [, sub, a, , b] = i.path;
    const n =
      sub === "columns" && typeof a === "number"
        ? ` עמודה ${a + 1}${typeof b === "number" ? ` פריט ${b + 1}` : ""}`
        : sub === "social" && typeof a === "number"
          ? ` רשת ${a + 1}`
          : typeof a === "number"
            ? ` פריט ${a + 1}`
            : "";
    return { error: `${where}${n}: ${i.message}`.trim() };
  }
  try {
    await saveLayout(storeId, parsed.data);
  } catch (e) {
    if (e instanceof DesignError) return { error: e.message };
    throw e;
  }
  invalidateStore(storeId);
  revalidatePath(`/stores/${storeId}/design`);
  return { ok: "הניווט נשמר" };
}
