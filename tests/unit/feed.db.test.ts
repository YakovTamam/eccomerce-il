import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { Pool } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import { eq, inArray, sql } from "drizzle-orm";
import * as schema from "@/lib/db/schema";
import { withStore } from "@/lib/db/with-store";
import { createStoreForUser } from "@/lib/tenancy/stores";
import { parseSpreadsheetBytes } from "@/lib/catalog/import/server-parse";
import {
  readFeed,
  runFeed,
  saveFeed,
  sweepFeeds,
} from "@/lib/catalog/import/feed";
import { runOutbox } from "@/lib/outbox/worker";
import { RemoteFetchError } from "@/lib/storage/remote";
import { makeXlsx } from "../support/make-xlsx";

const url = process.env.TEST_DATABASE_URL;

describe("server-side spreadsheet parsing", () => {
  it("reads XLSX and Windows-1255 CSV", async () => {
    const x = await parseSpreadsheetBytes(
      makeXlsx([
        ["מק״ט", "מחיר"],
        ["A-1", 12.5],
      ]),
    );
    expect(x).toEqual([
      ["מק״ט", "מחיר"],
      ["A-1", 12.5],
    ]);
    const win = Buffer.from([0xee, 0xe7, 0xe9, 0xf8, 0x0a, 0x31, 0x30]); // "מחיר\n10" in 1255
    expect(await parseSpreadsheetBytes(win)).toEqual([["מחיר"], ["10"]]);
    await expect(
      parseSpreadsheetBytes(Buffer.from("<html>login</html>")),
    ).rejects.toThrow("דף אינטרנט");
  });
});

describe.skipIf(!url)("supplier feed", () => {
  const pool = new Pool({ connectionString: url, max: 4 });
  const db = drizzle(pool, { schema });
  const sfx = Math.random().toString(36).slice(2, 8);
  let S: string, uid: string;
  let file = makeXlsx([
    ["קוד פריט", "תיאור פריט", "מחיר לצרכן", "יתרה"],
    ["F-1", "בלוק 20", 6.9, 1000],
    ["F-2", "בלוק 10", 4.5, 800],
  ]);
  const fetcher = vi.fn(async (u: string) => {
    if (u.includes("down"))
      throw new RemoteFetchError("http_error", "השרת החזיר שגיאה 404");
    return { bytes: file, url: u };
  });

  beforeAll(async () => {
    const [u] = await db
      .insert(schema.users)
      .values({ email: `fd-${sfx}@t.test`, name: "f" })
      .returning();
    uid = u.id;
    S = (await createStoreForUser(uid, { name: "ספק", slug: `fd-${sfx}` }, db))
      .id;
    // existing products with these SKUs
    const [p] = await withStore(
      S,
      (tx) =>
        tx
          .insert(schema.products)
          .values({
            storeId: S,
            title: "בלוק",
            slug: "block",
            status: "active",
          })
          .returning(),
      db,
    );
    await withStore(
      S,
      (tx) =>
        tx.insert(schema.productVariants).values([
          {
            storeId: S,
            productId: p.id,
            sku: "F-1",
            title: "20",
            priceAgorot: 600,
            stockQty: 5,
          },
          {
            storeId: S,
            productId: p.id,
            sku: "F-2",
            title: "10",
            priceAgorot: 400,
            stockQty: 5,
          },
        ]),
      db,
    );
  });
  afterAll(async () => {
    await db.delete(schema.stores).where(sql`id = ${S}`);
    await db.delete(schema.users).where(inArray(schema.users.id, [uid]));
    await pool.end();
  });

  it("detects the supplier's columns, then updates prices and stock daily by SKU", async () => {
    const d = await saveFeed(
      S,
      uid,
      {
        url: "https://supplier.example.com/list.xlsx",
        createNew: false,
        updateDetails: false,
      },
      { db, fetcher },
    );
    expect(d.products).toBe(2);
    expect(d.columns).toEqual(
      expect.arrayContaining([
        'מק"ט ← קוד פריט',
        "מחיר ← מחיר לצרכן",
        "מלאי ← יתרה",
      ]),
    );
    await expect(
      saveFeed(
        S,
        uid,
        { url: "http://x.com/a.csv", createNew: false, updateDetails: false },
        { db, fetcher },
      ),
    ).rejects.toThrow("https");

    // the cron picks it up (never ran) and the outbox applies it
    const swept = await sweepFeeds(db, 50, fetcher);
    expect(swept.ran).toBeGreaterThanOrEqual(1);
    await runOutbox({ db, limit: 50, storeId: S });
    const vs = await withStore(
      S,
      (tx) => tx.select().from(schema.productVariants),
      db,
    );
    expect(vs.find((v) => v.sku === "F-1")).toMatchObject({
      priceAgorot: 690,
      stockQty: 1000,
    });
    expect(vs.find((v) => v.sku === "F-2")).toMatchObject({
      priceAgorot: 450,
      stockQty: 800,
    });
    const [st] = await db
      .select({ settings: schema.stores.settings })
      .from(schema.stores)
      .where(eq(schema.stores.id, S));
    expect(readFeed(st.settings)).toMatchObject({ lastError: null });
    // not due again today
    const again = await db.execute(
      sql`select 1 from stores where id = ${S} and coalesce((settings -> 'catalogFeed' ->> 'lastRunAt')::timestamptz, 'epoch') < now() - interval '23 hours'`,
    );
    expect(again.rows).toHaveLength(0);
  });

  it("refuses a changed file layout and records download errors", async () => {
    file = makeXlsx([
      ["SKU", "Price"],
      ["F-1", 1],
    ]);
    await expect(runFeed(S, uid, { db, fetcher })).rejects.toThrow(
      "מבנה העמודות בקובץ של הספק השתנה",
    );
    const [st] = await db
      .select({ settings: schema.stores.settings })
      .from(schema.stores)
      .where(eq(schema.stores.id, S));
    expect(readFeed(st.settings)?.lastError).toMatch(/השתנה/);
    const vs = await withStore(
      S,
      (tx) => tx.select().from(schema.productVariants),
      db,
    );
    expect(vs.find((v) => v.sku === "F-1")?.priceAgorot).toBe(690); // untouched
  });
});
