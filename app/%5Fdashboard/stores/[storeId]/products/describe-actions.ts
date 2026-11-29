"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { requireStoreAccess } from "@/lib/auth/access";
import {
  DescribeError,
  draftDescriptions,
  productsNeedingDescription,
} from "@/lib/catalog/ai-describe";
import { stores } from "@/lib/db/schema";
import { withStore } from "@/lib/db/with-store";
import { DraftError } from "@/lib/drafts/service";
import { log } from "@/lib/log";
import { limitAction, TOO_MANY } from "@/lib/ratelimit";

export type DescState = { error?: string; ok?: string; draftsHref?: string };

/** Writes AI descriptions for up to 20 products that have none, as ONE draft to approve. */
export async function describeProductsAction(
  _p: DescState,
  fd: FormData,
): Promise<DescState> {
  const storeId = String(fd.get("storeId") ?? "");
  const { user } = await requireStoreAccess(storeId);
  if (!(await limitAction("products:describe", 10, 3600)))
    return { error: TOO_MANY };
  try {
    const ids = await productsNeedingDescription(storeId);
    const [s] = await withStore(storeId, (tx) =>
      tx
        .select({ name: stores.name })
        .from(stores)
        .where(eq(stores.id, storeId)),
    );
    const r = await draftDescriptions(storeId, s?.name ?? "", user.id, ids);
    revalidatePath(`/stores/${storeId}/drafts`);
    return {
      ok: `נכתבו תיאורים ל-${r.count} מוצרים. הם מחכים לאישורך בטיוטות.`,
      draftsHref: `/stores/${storeId}/drafts`,
    };
  } catch (e) {
    if (e instanceof DescribeError || e instanceof DraftError)
      return { error: e.message };
    log.error("products.describe_failed", e, { storeId });
    return { error: "כתיבת התיאורים נכשלה. נסו שוב בעוד רגע." };
  }
}
