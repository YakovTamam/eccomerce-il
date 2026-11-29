import { and, asc, count, eq, inArray, sql } from "drizzle-orm";
import { z } from "zod";
import { audit } from "@/lib/audit/log";
import { createCategory, createProduct } from "@/lib/catalog/service";
import { productSchema } from "@/lib/catalog/schemas";
import { importRemoteImages } from "@/lib/catalog/import-images";
import type { Db } from "@/lib/db/client";
import {
  categories,
  productImportItems,
  productImports,
  products,
  productVariants,
} from "@/lib/db/schema";
import { withStore } from "@/lib/db/with-store";
import { enqueue } from "@/lib/outbox/enqueue";
import type { fetchRemoteImage } from "@/lib/storage/remote";
import { importGroupSchema, type ImportGroup } from "./normalize";

/**
 * Bulk product import (ADR 0020). The browser parses the file and sends product groups in chunks;
 * the server re-validates every group, then processes them in small batches (the open page drives it,
 * and an outbox job keeps going if the page is closed). Matching is by SKU: existing variants are
 * updated, new products are created (as drafts unless "publish" is on and they have an image).
 */
export class ImportError extends Error {}
export const MAX_ITEMS = 20_000;
const CHUNK = 500;

export const importOptionsSchema = z.object({
  createNew: z.boolean().default(true),
  updateDetails: z.boolean().default(false),
  publish: z.boolean().default(false),
});
export type ImportOptions = z.infer<typeof importOptionsSchema>;

export async function createImport(
  storeId: string,
  userId: string | null,
  fileName: string,
  options: z.input<typeof importOptionsSchema>,
  db?: Db,
) {
  const [row] = await withStore(
    storeId,
    (tx) =>
      tx
        .insert(productImports)
        .values({
          storeId,
          fileName: fileName.slice(0, 200) || "products",
          options: importOptionsSchema.parse(options),
          createdBy: userId,
        })
        .returning(),
    db,
  );
  return row.id;
}

export async function appendImportItems(
  storeId: string,
  importId: string,
  groups: unknown[],
  db?: Db,
) {
  if (!Array.isArray(groups) || groups.length === 0 || groups.length > CHUNK)
    throw new ImportError(`שולחים בין 1 ל-${CHUNK} מוצרים בכל פעם`);
  const parsed = z.array(importGroupSchema).safeParse(groups);
  if (!parsed.success) throw new ImportError("נתוני הייבוא לא תקינים");
  await withStore(
    storeId,
    async (tx) => {
      const [imp] = await tx
        .select()
        .from(productImports)
        .where(eq(productImports.id, importId))
        .for("update");
      if (!imp || imp.status !== "receiving")
        throw new ImportError("הייבוא כבר התחיל או לא קיים");
      const [{ n }] = await tx
        .select({ n: count() })
        .from(productImportItems)
        .where(eq(productImportItems.importId, importId));
      if (n + parsed.data.length > MAX_ITEMS)
        throw new ImportError(
          `עד ${MAX_ITEMS.toLocaleString("he-IL")} מוצרים בכל ייבוא`,
        );
      await tx.insert(productImportItems).values(
        parsed.data.map((g, i) => ({
          storeId,
          importId,
          position: n + i,
          payload: g,
        })),
      );
    },
    db,
  );
}

export async function startImport(
  storeId: string,
  importId: string,
  actorId: string | null,
  db?: Db,
) {
  await withStore(
    storeId,
    async (tx) => {
      const [imp] = await tx
        .select()
        .from(productImports)
        .where(eq(productImports.id, importId))
        .for("update");
      if (!imp) throw new ImportError("הייבוא לא נמצא");
      if (imp.status !== "receiving") return;
      const [{ n }] = await tx
        .select({ n: count() })
        .from(productImportItems)
        .where(eq(productImportItems.importId, importId));
      if (n === 0) throw new ImportError("אין מוצרים לייבוא");
      await tx
        .update(productImports)
        .set({ status: "running", total: n })
        .where(eq(productImports.id, importId));
      await audit(
        tx,
        storeId,
        actorId ? { type: "user", id: actorId } : { type: "system" },
        {
          action: "products.import_start",
          entity: "product_import",
          entityId: importId,
          after: { file: imp.fileName, products: n, options: imp.options },
        },
      );
      await enqueue(
        tx,
        storeId,
        "product_import",
        { importId },
        `import:${importId}:0`,
      );
    },
    db,
  );
}

export async function cancelImport(storeId: string, importId: string, db?: Db) {
  await withStore(
    storeId,
    (tx) =>
      tx
        .update(productImports)
        .set({ status: "cancelled", finishedAt: new Date() })
        .where(
          and(
            eq(productImports.id, importId),
            inArray(productImports.status, ["receiving", "running"]),
          ),
        ),
    db,
  );
}

export async function getImport(storeId: string, importId: string, db?: Db) {
  return withStore(
    storeId,
    async (tx) => {
      const [imp] = await tx
        .select()
        .from(productImports)
        .where(eq(productImports.id, importId));
      if (!imp) return null;
      const errors = await tx
        .select({
          payload: productImportItems.payload,
          error: productImportItems.error,
          result: productImportItems.result,
        })
        .from(productImportItems)
        .where(
          and(
            eq(productImportItems.importId, importId),
            sql`${productImportItems.error} is not null`,
          ),
        )
        .orderBy(asc(productImportItems.position))
        .limit(500);
      return {
        ...imp,
        problems: errors.map((e) => {
          const g = e.payload as ImportGroup;
          return {
            rows: g.variants.map((v) => v.row),
            sku: g.variants
              .map((v) => v.sku)
              .filter(Boolean)
              .join(", "),
            title: g.title,
            error: e.error ?? "",
            result: e.result,
          };
        }),
      };
    },
    db,
  );
}

export async function listImports(storeId: string, db?: Db) {
  return withStore(
    storeId,
    (tx) =>
      tx
        .select()
        .from(productImports)
        .orderBy(sql`${productImports.createdAt} desc`)
        .limit(10),
    db,
  );
}

type Outcome = {
  result: "created" | "updated" | "skipped" | null;
  error: string | null;
};

const isOwnImage = (u: string) => {
  if (u.startsWith("/uploads/")) return true;
  const pub = process.env.R2_PUBLIC_URL?.replace(/\/+$/, "");
  return (
    (!!pub && u.startsWith(`${pub}/`)) ||
    /^https:\/\/[\w-]+\.public\.blob\.vercel-storage\.com\//.test(u)
  );
};

async function images(
  storeId: string,
  g: ImportGroup,
  fetcher?: typeof fetchRemoteImage,
) {
  const alt = g.title.slice(0, 200) || "תמונת מוצר";
  const own = g.imageUrls.filter(isOwnImage).map((url) => ({ url, alt }));
  const remote = g.imageUrls.filter((u) => !isOwnImage(u));
  if (!remote.length) return { list: own, failed: 0 };
  const r = await importRemoteImages(
    storeId,
    remote.map((url) => ({ url, alt })),
    fetcher,
  );
  return {
    list: [...own, ...r.imported.map(({ url, alt }) => ({ url, alt }))],
    failed: r.failed.length,
  };
}

async function categoryId(storeId: string, name: string | null, db?: Db) {
  if (!name) return null;
  const [hit] = await withStore(
    storeId,
    (tx) =>
      tx
        .select({ id: categories.id })
        .from(categories)
        .where(sql`lower(${categories.name}) = lower(${name})`)
        .limit(1),
    db,
  );
  return hit?.id ?? (await createCategory(storeId, name, db)).id;
}

async function processGroup(
  storeId: string,
  g: ImportGroup,
  opts: ImportOptions,
  db?: Db,
  fetcher?: typeof fetchRemoteImage,
): Promise<Outcome> {
  const skus = g.variants.map((v) => v.sku).filter((s): s is string => !!s);
  const existing = skus.length
    ? await withStore(
        storeId,
        (tx) =>
          tx
            .select({
              id: productVariants.id,
              sku: productVariants.sku,
              productId: productVariants.productId,
            })
            .from(productVariants)
            .where(
              sql`lower(${productVariants.sku}) in ${skus.map((s) => s.toLowerCase())}`,
            ),
        db,
      )
    : [];

  if (existing.length) {
    const productId = existing[0].productId;
    const bySku = new Map(existing.map((e) => [e.sku!.toLowerCase(), e]));
    const pics =
      opts.updateDetails && g.imageUrls.length
        ? await images(storeId, g, fetcher)
        : null;
    const cat = opts.updateDetails
      ? await categoryId(storeId, g.category, db)
      : null;
    const notes: string[] = [];
    await withStore(
      storeId,
      async (tx) => {
        const [{ n: pos }] = await tx
          .select({ n: count() })
          .from(productVariants)
          .where(eq(productVariants.productId, productId));
        let next = pos;
        for (const v of g.variants) {
          const hit = v.sku ? bySku.get(v.sku.toLowerCase()) : undefined;
          if (hit && hit.productId === productId) {
            const set: Partial<typeof productVariants.$inferInsert> = {};
            if (v.priceAgorot !== null) set.priceAgorot = v.priceAgorot;
            if (v.compareAtAgorot !== null)
              set.compareAtAgorot = v.compareAtAgorot;
            else if (v.priceAgorot !== null)
              set.compareAtAgorot =
                sql`case when ${productVariants.compareAtAgorot} > ${v.priceAgorot} then ${productVariants.compareAtAgorot} else null end` as unknown as number;
            if (v.stockQty !== null) set.stockQty = v.stockQty;
            if (v.weightGrams !== null) set.weightGrams = v.weightGrams;
            if (Object.keys(set).length)
              await tx
                .update(productVariants)
                .set(set)
                .where(eq(productVariants.id, hit.id));
          } else if (hit) {
            notes.push(`מק"ט ${v.sku} שייך למוצר אחר`);
          } else if (opts.createNew && v.priceAgorot !== null) {
            await tx.insert(productVariants).values({
              storeId,
              productId,
              sku: v.sku,
              title: v.title,
              priceAgorot: v.priceAgorot,
              compareAtAgorot: v.compareAtAgorot,
              stockQty: v.stockQty ?? 0,
              trackStock: v.stockQty !== null,
              weightGrams: v.weightGrams,
              position: next++,
            });
          }
        }
        if (opts.updateDetails) {
          const set: Partial<typeof products.$inferInsert> = {
            updatedAt: new Date(),
          };
          if (g.title.length >= 2) set.title = g.title;
          if (g.description !== null) set.descriptionMd = g.description;
          if (g.category) set.categoryId = cat;
          if (g.unit) set.unit = g.unit;
          if (pics?.list.length) set.images = pics.list;
          await tx.update(products).set(set).where(eq(products.id, productId));
        }
      },
      db,
    );
    if (pics?.failed) notes.push(`${pics.failed} תמונות לא ירדו`);
    return {
      result: "updated",
      error: notes.length ? notes.join(" · ") : null,
    };
  }

  if (!opts.createNew)
    return {
      result: "skipped",
      error: `מק"ט לא קיים בחנות (${skus.join(", ") || 'ללא מק"ט'})`,
    };
  if (g.title.length < 2) return { result: null, error: "חסר שם מוצר" };
  if (g.variants.some((v) => v.priceAgorot === null))
    return { result: null, error: "חסר מחיר" };

  const pics = await images(storeId, g, fetcher);
  const parsed = productSchema.safeParse({
    title: g.title,
    descriptionMd: g.description ?? "",
    status: opts.publish && pics.list.length ? "active" : "draft",
    unit: g.unit ?? "unit",
    categoryId: await categoryId(storeId, g.category, db),
    images: pics.list,
    variants: g.variants.map((v) => ({
      sku: v.sku,
      title: v.title,
      priceAgorot: v.priceAgorot,
      compareAtAgorot: v.compareAtAgorot,
      stockQty: v.stockQty ?? 0,
      trackStock: v.stockQty !== null,
      weightGrams: v.weightGrams,
    })),
  });
  if (!parsed.success)
    return { result: null, error: parsed.error.issues[0].message };
  try {
    await createProduct(storeId, parsed.data, db);
  } catch (e) {
    const pg = e as { code?: string; cause?: { code?: string } };
    if (pg.code === "23505" || pg.cause?.code === "23505")
      return { result: null, error: 'מק"ט כבר קיים בחנות' };
    throw e;
  }
  const notes = [];
  if (pics.failed) notes.push(`${pics.failed} תמונות לא ירדו`);
  if (opts.publish && !pics.list.length) notes.push("נשמר כטיוטה: אין תמונה");
  return { result: "created", error: notes.length ? notes.join(" · ") : null };
}

/**
 * Processes up to `limit` pending groups (leased, so parallel workers never double-process).
 * Returns whether work remains.
 */
export async function processImportStep(
  storeId: string,
  importId: string,
  o: {
    limit?: number;
    deadline?: number;
    db?: Db;
    fetcher?: typeof fetchRemoteImage;
  } = {},
) {
  const { db } = o;
  const deadline = o.deadline ?? Date.now() + 20_000;
  const [imp] = await withStore(
    storeId,
    (tx) =>
      tx.select().from(productImports).where(eq(productImports.id, importId)),
    db,
  );
  if (!imp || imp.status !== "running") return { more: false };
  const opts = importOptionsSchema.parse(imp.options);

  const claimed = await withStore(
    storeId,
    async (tx) =>
      (
        await tx.execute<{ id: string; payload: ImportGroup }>(sql`
          update product_import_items set claimed_until = now() + interval '3 minutes'
          where id in (
            select id from product_import_items
            where import_id = ${importId} and status = 'pending'
              and (claimed_until is null or claimed_until < now())
            order by position limit ${o.limit ?? 10} for update skip locked)
          returning id, payload`)
      ).rows,
    db,
  );

  for (const item of claimed) {
    let out: Outcome;
    if (Date.now() > deadline) {
      // out of time: release the lease for the next run
      await withStore(
        storeId,
        (tx) =>
          tx
            .update(productImportItems)
            .set({ claimedUntil: null })
            .where(eq(productImportItems.id, item.id)),
        db,
      );
      continue;
    }
    try {
      out = await processGroup(
        storeId,
        importGroupSchema.parse(item.payload),
        opts,
        db,
        o.fetcher,
      );
    } catch (e) {
      out = { result: null, error: "שגיאה בשמירה" };
      console.error("[import] item failed", e instanceof Error ? e.message : e);
    }
    await withStore(
      storeId,
      async (tx) => {
        await tx
          .update(productImportItems)
          .set({
            status: out.result ? "done" : "failed",
            result: out.result,
            error: out.error,
            claimedUntil: null,
          })
          .where(eq(productImportItems.id, item.id));
        await tx
          .update(productImports)
          .set({
            processed: sql`${productImports.processed} + 1`,
            created: sql`${productImports.created} + ${out.result === "created" ? 1 : 0}`,
            updated: sql`${productImports.updated} + ${out.result === "updated" ? 1 : 0}`,
            // "failed" = not imported (error or skipped); the reason is on the item
            failed: sql`${productImports.failed} + ${out.result === "created" || out.result === "updated" ? 0 : 1}`,
          })
          .where(eq(productImports.id, importId));
      },
      db,
    );
  }

  // finished?
  return withStore(
    storeId,
    async (tx) => {
      const [{ n }] = await tx
        .select({ n: count() })
        .from(productImportItems)
        .where(
          and(
            eq(productImportItems.importId, importId),
            eq(productImportItems.status, "pending"),
          ),
        );
      if (n > 0) return { more: true };
      const [done] = await tx
        .update(productImports)
        .set({ status: "done", finishedAt: new Date() })
        .where(
          and(
            eq(productImports.id, importId),
            eq(productImports.status, "running"),
          ),
        )
        .returning();
      if (done)
        await audit(
          tx,
          storeId,
          done.createdBy
            ? { type: "user", id: done.createdBy }
            : { type: "system" },
          {
            action: "products.import_done",
            entity: "product_import",
            entityId: importId,
            after: {
              created: done.created,
              updated: done.updated,
              failed: done.failed,
            },
          },
        );
      return { more: false };
    },
    db,
  );
}

/** Outbox job: keeps an import going without the page (≈40s per run, then queues the next run). */
export async function runImportJob(storeId: string, importId: string, db?: Db) {
  const deadline = Date.now() + 40_000;
  let more = true;
  while (more && Date.now() < deadline) {
    more = (
      await processImportStep(storeId, importId, { deadline, db, limit: 10 })
    ).more;
  }
  if (more)
    await withStore(
      storeId,
      async (tx) => {
        const [imp] = await tx
          .select({ processed: productImports.processed })
          .from(productImports)
          .where(eq(productImports.id, importId));
        await enqueue(
          tx,
          storeId,
          "product_import",
          { importId },
          `import:${importId}:${imp?.processed ?? 0}-${Date.now()}`,
        );
      },
      db,
    );
}
