import { eq } from "drizzle-orm";
import { getDb, type Db } from "@/lib/db/client";
import { stores } from "@/lib/db/schema";
import { verifiedPrimaryDomain } from "@/lib/tenancy/stores";
import { storeBaseUrl } from "./urls";

/** Canonical storefront origin for a store id (platform-level lookup of public data). */
export async function storeOriginById(storeId: string, db: Db = getDb()) {
  const [s] = await db
    .select({ slug: stores.slug })
    .from(stores)
    .where(eq(stores.id, storeId));
  if (!s) return null;
  return storeBaseUrl({
    slug: s.slug,
    primaryDomain: await verifiedPrimaryDomain(storeId, db),
  });
}
