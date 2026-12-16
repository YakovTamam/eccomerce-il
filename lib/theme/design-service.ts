import { asc, eq, inArray } from "drizzle-orm";
import { categories, stores } from "@/lib/db/schema";
import { withStore, type StoreTx } from "@/lib/db/with-store";
import type { Db } from "@/lib/db/client";
import { readTheme, type Theme } from "@/lib/theme/theme";
import {
  layoutCategoryIds,
  readLayout,
  type StoreLayout,
} from "@/lib/theme/layout";

export class DesignError extends Error {}

export async function readDesignTx(tx: StoreTx, storeId: string) {
  const [s] = await tx
    .select({ settings: stores.settings })
    .from(stores)
    .where(eq(stores.id, storeId));
  const cats = await tx
    .select({ id: categories.id, slug: categories.slug, name: categories.name })
    .from(categories)
    .orderBy(asc(categories.position), asc(categories.name));
  return {
    settings: (s?.settings as Record<string, unknown>) ?? {},
    theme: readTheme(s?.settings),
    layout: readLayout(s?.settings),
    categories: cats,
  };
}

export const getDesign = (storeId: string, db?: Db) =>
  withStore(storeId, (tx) => readDesignTx(tx, storeId), db);

/** Models and people mistype ids: every category the layout points at must exist in this store. */
export async function assertLayoutReferences(tx: StoreTx, l: StoreLayout) {
  const ids = [...new Set(layoutCategoryIds(l))];
  if (!ids.length) return;
  const found = new Set(
    (
      await tx
        .select({ id: categories.id })
        .from(categories)
        .where(inArray(categories.id, ids))
    ).map((r) => r.id),
  );
  const missing = ids.filter((i) => !found.has(i));
  if (missing.length)
    throw new DesignError(`קטגוריות לא קיימות בחנות: ${missing.join(", ")}`);
}

/** Writes theme and/or layout into stores.settings (other settings untouched). */
export async function applyDesignTx(
  tx: StoreTx,
  storeId: string,
  d: { theme?: Theme; layout?: StoreLayout },
) {
  if (d.layout) await assertLayoutReferences(tx, d.layout);
  const cur = await readDesignTx(tx, storeId);
  await tx
    .update(stores)
    .set({
      settings: {
        ...cur.settings,
        ...(d.theme ? { theme: d.theme } : {}),
        ...(d.layout ? { layout: d.layout } : {}),
      },
    })
    .where(eq(stores.id, storeId));
  return { before: { theme: cur.theme, layout: cur.layout } };
}

export const saveLayout = (storeId: string, layout: StoreLayout, db?: Db) =>
  withStore(storeId, (tx) => applyDesignTx(tx, storeId, { layout }), db);
