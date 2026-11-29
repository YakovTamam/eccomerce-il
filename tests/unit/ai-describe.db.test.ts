import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { Pool } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import { eq, inArray, sql } from "drizzle-orm";
import * as schema from "@/lib/db/schema";
import { withStore } from "@/lib/db/with-store";
import { createStoreForUser } from "@/lib/tenancy/stores";
import {
  draftDescriptions,
  productsNeedingDescription,
  type Writer,
} from "@/lib/catalog/ai-describe";
import { approveDraft } from "@/lib/drafts/service";

const url = process.env.TEST_DATABASE_URL;

describe.skipIf(!url)("AI product descriptions", () => {
  const pool = new Pool({ connectionString: url, max: 4 });
  const db = drizzle(pool, { schema });
  const sfx = Math.random().toString(36).slice(2, 8);
  let S: string, uid: string;
  const ids: string[] = [];

  beforeAll(async () => {
    const [u] = await db
      .insert(schema.users)
      .values({ email: `ai-${sfx}@t.test`, name: "a" })
      .returning();
    uid = u.id;
    S = (
      await createStoreForUser(
        uid,
        { name: "חומרי בניין", slug: `ai-${sfx}` },
        db,
      )
    ).id;
    for (const [t, d, unit] of [
      ["מלט אפור", "", "bag"],
      ["ברגים לעץ", "קצר", "pack"],
      ["דבק אריחים", "x".repeat(200), "bag"],
      ["צבע לבן", "", "liter"],
    ]) {
      const [p] = await withStore(
        S,
        (tx) =>
          tx
            .insert(schema.products)
            .values({
              storeId: S,
              title: t,
              slug: `p-${ids.length}`,
              descriptionMd: d,
              unit,
            })
            .returning(),
        db,
      );
      await withStore(
        S,
        (tx) =>
          tx.insert(schema.productVariants).values({
            storeId: S,
            productId: p.id,
            sku: `SKU-${ids.length}`,
            title: "שק 25 ק״ג",
            priceAgorot: 3290,
          }),
        db,
      );
      ids.push(p.id);
    }
  });
  afterAll(async () => {
    await db.delete(schema.stores).where(sql`id = ${S}`);
    await db.delete(schema.users).where(inArray(schema.users.id, [uid]));
    await pool.end();
  });

  it("only products without a real description; facts without prices go to the model; output is checked; one draft", async () => {
    const need = await productsNeedingDescription(S, 20, db);
    expect(need.sort()).toEqual([ids[0], ids[1], ids[3]].sort());
    const writer = vi.fn<Writer>(async (facts) => ({
      items: [
        {
          id: ids[0],
          description:
            "מלט אפור לעבודות בנייה כלליות.\n\n- יחידת מכירה: שק\n- שק 25 ק״ג",
        },
        { id: ids[1], description: "ברגים לעץ, עכשיו רק ₪12.90 לאריזה!" }, // mentions a price → dropped
        {
          id: "00000000-0000-4000-8000-000000000000",
          description: "מוצר שלא ביקשנו בכלל, תיאור ארוך מספיק",
        }, // unknown id
        { id: ids[3], description: "צבע לבן לקירות פנים, נמכר לפי ליטר." },
      ],
    }));
    const r = await draftDescriptions(S, "חומרי בניין", uid, need, {
      db,
      writer,
    });
    expect(r).toMatchObject({ count: 2, dropped: 2 });
    const sent = writer.mock.calls[0][0];
    expect(sent.find((f) => f.id === ids[0])).toMatchObject({
      title: "מלט אפור",
      unit: "שק",
      variants: ['שק 25 ק״ג (מק"ט SKU-0)'],
    });
    expect(JSON.stringify(sent)).not.toMatch(/3290|32\.90/);

    // nothing changed until the owner approves
    const before = await withStore(
      S,
      (tx) =>
        tx.select().from(schema.products).where(eq(schema.products.id, ids[0])),
      db,
    );
    expect(before[0].descriptionMd).toBe("");
    const [d] = await withStore(
      S,
      (tx) =>
        tx.select().from(schema.drafts).where(eq(schema.drafts.id, r.draftId)),
      db,
    );
    expect(d).toMatchObject({
      kind: "product_bulk_update",
      createdBy: "ai_agent",
      status: "pending",
    });
    await approveDraft(S, r.draftId, `user:${uid}`, db);
    const after = await withStore(
      S,
      (tx) =>
        tx
          .select()
          .from(schema.products)
          .where(inArray(schema.products.id, [ids[0], ids[1], ids[3]])),
      db,
    );
    expect(after.find((p) => p.id === ids[0])!.descriptionMd).toContain(
      "מלט אפור לעבודות בנייה",
    );
    expect(after.find((p) => p.id === ids[1])!.descriptionMd).toBe("קצר");
    expect(after.find((p) => p.id === ids[0])!.unit).toBe("bag"); // unit kept through the draft
  });

  it("explains when AI isn't configured", async () => {
    await expect(
      draftDescriptions(S, "x", uid, [ids[0]], { db, writer: null }),
    ).rejects.toThrow("ANTHROPIC_API_KEY");
  });
});
