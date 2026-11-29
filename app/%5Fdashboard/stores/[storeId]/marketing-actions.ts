"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { requireStoreAccess } from "@/lib/auth/access";
import { audit } from "@/lib/audit/log";
import { encryptSecret } from "@/lib/crypto/secrets";
import { stores } from "@/lib/db/schema";
import { withStore } from "@/lib/db/with-store";
import {
  googleTagId,
  metaPixelId,
  readMarketingRaw,
} from "@/lib/marketing/settings";
import { invalidateStore } from "@/lib/storefront/revalidate";
import {
  abandonedSettingsSchema,
  readAbandoned,
  usableCoupon,
} from "@/lib/marketing/abandoned";

export type MState = { error?: string; ok?: string };

const optional = <T extends z.ZodTypeAny>(s: T) =>
  z.preprocess(
    (v) => (typeof v === "string" && v.trim() === "" ? null : v),
    s.nullable(),
  );

export async function saveMarketingAction(
  _p: MState,
  fd: FormData,
): Promise<MState> {
  const storeId = String(fd.get("storeId") ?? "");
  const { user } = await requireStoreAccess(storeId);
  const parsed = z
    .object({
      metaPixelId: optional(metaPixelId),
      googleTagId: optional(googleTagId),
      capiToken: optional(z.string().trim().min(20, "טוקן לא תקין").max(1000)),
      clearCapi: z.boolean(),
    })
    .safeParse({
      metaPixelId: fd.get("metaPixelId") ?? "",
      googleTagId: fd.get("googleTagId") ?? "",
      capiToken: fd.get("capiToken") ?? "",
      clearCapi: fd.get("clearCapi") === "on",
    });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const p = parsed.data;
  if (p.capiToken && !p.metaPixelId)
    return { error: "טוקן Conversions API דורש גם מזהה פיקסל של מטא" };
  let enc: string | null | undefined;
  try {
    enc = p.clearCapi
      ? null
      : p.capiToken
        ? encryptSecret(p.capiToken)
        : undefined;
  } catch {
    return { error: "שמירת הטוקן לא זמינה כרגע (חסר מפתח הצפנה בשרת)" };
  }
  await withStore(storeId, async (tx) => {
    const [s] = await tx
      .select({ settings: stores.settings })
      .from(stores)
      .where(eq(stores.id, storeId));
    const cur = readMarketingRaw(s?.settings);
    const next = {
      metaPixelId: p.metaPixelId,
      googleTagId: p.googleTagId,
      metaCapiTokenEnc: enc === undefined ? cur.metaCapiTokenEnc : enc,
    };
    await tx
      .update(stores)
      .set({
        settings: {
          ...((s?.settings as Record<string, unknown>) ?? {}),
          marketing: next,
        },
      })
      .where(eq(stores.id, storeId));
    await audit(
      tx,
      storeId,
      { type: "user", id: user.id },
      {
        action: "marketing.settings_update",
        entity: "store",
        entityId: storeId,
        before: {
          metaPixelId: cur.metaPixelId,
          googleTagId: cur.googleTagId,
          capi: !!cur.metaCapiTokenEnc,
        },
        after: {
          metaPixelId: next.metaPixelId,
          googleTagId: next.googleTagId,
          capi: !!next.metaCapiTokenEnc,
        },
      },
    );
  });
  invalidateStore(storeId);
  revalidatePath(`/stores/${storeId}/marketing`);
  return { ok: "נשמר" };
}

/** `values` echo the form back after an error (React resets uncontrolled forms after an action). */
export type AState = MState & {
  values?: { enabled: boolean; delayMinutes: number; couponCode: string };
};

export async function saveAbandonedAction(
  _p: AState,
  fd: FormData,
): Promise<AState> {
  const storeId = String(fd.get("storeId") ?? "");
  const { user } = await requireStoreAccess(storeId);
  const values = {
    enabled: fd.get("enabled") === "on",
    delayMinutes: Number(fd.get("delayMinutes")),
    couponCode: String(fd.get("couponCode") ?? ""),
  };
  const parsed = abandonedSettingsSchema
    .extend({
      couponCode: optional(
        z
          .string()
          .trim()
          .toUpperCase()
          .regex(/^[A-Z0-9_-]{2,40}$/, "קוד קופון לא תקין"),
      ),
    })
    .safeParse({
      enabled: fd.get("enabled") === "on",
      delayMinutes: Number(fd.get("delayMinutes")),
      couponCode: fd.get("couponCode") ?? "",
    });
  if (!parsed.success) return { error: parsed.error.issues[0].message, values };
  const next = parsed.data;
  const err = await withStore(storeId, async (tx) => {
    if (next.couponCode && !(await usableCoupon(tx, next.couponCode)))
      return `הקופון ${next.couponCode} לא קיים או לא פעיל. צרו אותו קודם בעמוד ״קופונים״.`;
    const [s] = await tx
      .select({ settings: stores.settings })
      .from(stores)
      .where(eq(stores.id, storeId));
    const cur = readAbandoned(s?.settings);
    await tx
      .update(stores)
      .set({
        settings: {
          ...((s?.settings as Record<string, unknown>) ?? {}),
          abandonedCart: next,
        },
      })
      .where(eq(stores.id, storeId));
    await audit(
      tx,
      storeId,
      { type: "user", id: user.id },
      {
        action: "marketing.abandoned_cart_update",
        entity: "store",
        entityId: storeId,
        before: cur,
        after: next,
      },
    );
    return null;
  });
  if (err) return { error: err, values };
  revalidatePath(`/stores/${storeId}/marketing`);
  return {
    ok: next.enabled ? "נשמר. התזכורות פעילות." : "נשמר. התזכורות כבויות.",
  };
}
