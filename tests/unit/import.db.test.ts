import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { Pool } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import { eq, inArray, sql } from "drizzle-orm";
import sharp from "sharp";
import * as schema from "@/lib/db/schema";
import { withStore } from "@/lib/db/with-store";
import { createStoreForUser } from "@/lib/tenancy/stores";
import { normalizeRows } from "@/lib/catalog/import/normalize";
import {
  appendImportItems,
  createImport,
  getImport,
  processImportStep,
  startImport,
} from "@/lib/catalog/import/service";
import { runOutbox } from "@/lib/outbox/worker";

const url = process.env.TEST_DATABASE_URL;

describe.skipIf(!url)("bulk product import", () => {
  const pool = new Pool({ connectionString: url, max: 6 });
  const db = drizzle(pool, { schema });
  const sfx = Math.random().toString(36).slice(2, 8);
  let S: string, other: string, uid: string;
  let png: Uint8Array;
  const fetcher = vi.fn(async (u: string) => {
    if (u.includes("broken")) throw new Error("404");
    return { bytes: png, kind: { ext: "png", mime: "image/png" } };
  });
  const m = {
    sku: 0,
    title: 1,
    price: 2,
    stock: 3,
    category: 4,
    images: 5,
    group: 6,
    variant: 7,
  };
  const H = [
    "sku",
    "title",
    "price",
    "stock",
    "category",
    "images",
    "group",
    "variant",
  ];

  const run = async (rows: unknown[][], options: Record<string, boolean>) => {
    const n = normalizeRows([H, ...rows] as never, m);
    const id = await createImport(S, uid, "test.xlsx", options, db);
    await appendImportItems(S, id, n.groups, db);
    await startImport(S, id, uid, db);
    for (let i = 0; i < 20; i++)
      if (!(await processImportStep(S, id, { db, fetcher, limit: 3 })).more)
        break;
    return (await getImport(S, id, db))!;
  };
  const variants = () =>
    withStore(S, (tx) => tx.select().from(schema.productVariants), db);
  const prods = () =>
    withStore(S, (tx) => tx.select().from(schema.products), db);

  beforeAll(async () => {
    process.env.AUTH_SECRET ??= "test-secret";
    png = new Uint8Array(
      await sharp({
        create: { width: 32, height: 32, channels: 3, background: "#c00" },
      })
        .png()
        .toBuffer(),
    );
    const [u] = await db
      .insert(schema.users)
      .values({ email: `im-${sfx}@t.test`, name: "i" })
      .returning();
    uid = u.id;
    S = (
      await createStoreForUser(
        uid,
        { name: "חומרי בניין", slug: `im-${sfx}` },
        db,
      )
    ).id;
    other = (
      await createStoreForUser(uid, { name: "אחרת", slug: `im2-${sfx}` }, db)
    ).id;
  });
  afterAll(async () => {
    await db.delete(schema.stores).where(sql`id in (${S}, ${other})`);
    await db.delete(schema.users).where(inArray(schema.users.id, [uid]));
    await pool.end();
  });

  it("creates products with variants, categories and images; publishes only those with an image", async () => {
    const r = await run(
      [
        [
          "CEM-25",
          "מלט אפור",
          "32.90",
          100,
          "מלט וטיח",
          "https://cdn.example.com/c.png",
          "CEM",
          "25 ק״ג",
        ],
        ["CEM-40", "מלט אפור", "49.90", 40, "מלט וטיח", "", "CEM", "40 ק״ג"],
        [
          "SCR-1",
          "ברגים לעץ 4x40",
          "12",
          "",
          "ברגים",
          "https://cdn.example.com/broken.png",
          "",
          "",
        ],
        ["NOP", "בלי מחיר", "", 5, "", "", "", ""],
      ],
      { createNew: true, publish: true },
    );
    expect(r).toMatchObject({
      status: "done",
      total: 3,
      processed: 3,
      created: 2,
      updated: 0,
      failed: 1,
    });
    expect(r.problems.map((p) => [p.sku, p.error])).toEqual([
      ["SCR-1", "1 תמונות לא ירדו · נשמר כטיוטה: אין תמונה"],
      ["NOP", "חסר מחיר"],
    ]);
    const ps = await prods();
    const cem = ps.find((p) => p.title === "מלט אפור")!;
    expect(cem.status).toBe("active");
    expect(cem.images).toHaveLength(1);
    expect(ps.find((p) => p.title.startsWith("ברגים"))!.status).toBe("draft");
    const vs = await variants();
    expect(
      vs
        .filter((v) => v.productId === cem.id)
        .map((v) => [v.sku, v.title, v.priceAgorot, v.stockQty]),
    ).toEqual([
      ["CEM-25", "25 ק״ג", 3290, 100],
      ["CEM-40", "40 ק״ג", 4990, 40],
    ]);
    expect(vs.find((v) => v.sku === "SCR-1")).toMatchObject({
      trackStock: false,
    });
    const cats = await withStore(
      S,
      (tx) => tx.select().from(schema.categories),
      db,
    );
    expect(cats.map((c) => c.name).sort()).toEqual(["ברגים", "מלט וטיח"]);
    expect(
      await withStore(other, (tx) => tx.select().from(schema.products), db),
    ).toEqual([]);
  });

  it("re-import updates prices and stock by SKU without duplicates; details only when asked", async () => {
    const r = await run(
      [
        ["cem-25", "שם חדש", "34.90", 80, "", "", "", ""],
        ["SCR-1", "", "13.50", 500, "", "", "", ""],
        ["NEW-1", "מוצר חדש", "5", 1, "", "", "", ""],
      ],
      { createNew: false },
    );
    expect(r).toMatchObject({ created: 0, updated: 2, failed: 1 });
    expect(r.problems[0].error).toMatch(/מק"ט לא קיים בחנות/);
    const vs = await variants();
    expect(vs.find((v) => v.sku === "CEM-25")).toMatchObject({
      priceAgorot: 3490,
      stockQty: 80,
    });
    expect(vs.find((v) => v.sku === "SCR-1")).toMatchObject({
      priceAgorot: 1350,
      stockQty: 500,
    });
    expect(vs.find((v) => v.sku === "CEM-40")).toMatchObject({
      priceAgorot: 4990,
    }); // untouched
    expect((await prods()).some((p) => p.title === "שם חדש")).toBe(false);
    expect((await prods()).length).toBe(2);

    await run([["CEM-25", "מלט אפור פרימיום", "", "", "", "", "", ""]], {
      updateDetails: true,
    });
    expect((await prods()).some((p) => p.title === "מלט אפור פרימיום")).toBe(
      true,
    );
  });

  it("validates server-side, scopes to the store, and the outbox finishes an import nobody watches", async () => {
    const id = await createImport(S, uid, "x.csv", {}, db);
    await expect(
      appendImportItems(S, id, [{ key: "x", title: "y", variants: [] }], db),
    ).rejects.toThrow("נתוני הייבוא לא תקינים");
    await expect(
      appendImportItems(
        other,
        id,
        normalizeRows([H, ["A", "aa", "1", 1, "", "", "", ""]] as never, m)
          .groups,
        db,
      ),
    ).rejects.toThrow("לא קיים");
    const n = normalizeRows(
      [
        H,
        ...Array.from({ length: 7 }, (_, i) => [
          `BG-${i}`,
          `מוצר ${i}`,
          "10",
          1,
          "",
          "",
          "",
          "",
        ]),
      ] as never,
      m,
    );
    await appendImportItems(S, id, n.groups, db);
    await startImport(S, id, uid, db);
    await runOutbox({ db, limit: 50, storeId: S });
    const r = (await getImport(S, id, db))!;
    expect(r).toMatchObject({ status: "done", created: 7 });
    const log = await withStore(
      S,
      (tx) =>
        tx
          .select()
          .from(schema.auditLog)
          .where(eq(schema.auditLog.entityId, id)),
      db,
    );
    expect(log.map((l) => l.action).sort()).toEqual([
      "products.import_done",
      "products.import_start",
    ]);
  });
});
