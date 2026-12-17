import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { Pool } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { eq, inArray } from "drizzle-orm";
import { rm } from "node:fs/promises";
import path from "node:path";
import * as schema from "@/lib/db/schema";
import { withStore } from "@/lib/db/with-store";
import {
  createAllDemoStores,
  DEMO_TEMPLATES,
  imageLoader,
} from "@/lib/demo/stores";
import { getPublishedPage } from "@/lib/pages/service";

const url = process.env.TEST_DATABASE_URL;

describe.skipIf(!url)("example stores", () => {
  const pool = new Pool({ connectionString: url, max: 6 });
  const db = drizzle(pool, { schema });
  const suffix = Math.random().toString(36).slice(2, 8);
  let userId: string;
  const slugs = DEMO_TEMPLATES.map((t) => t.slug);

  beforeAll(async () => {
    process.env.AUTH_SECRET = "test-secret";
    await migrate(db, { migrationsFolder: "drizzle" });
    await db.delete(schema.stores).where(inArray(schema.stores.slug, slugs)); // leftovers from earlier runs
    userId = (
      await db
        .insert(schema.users)
        .values({ email: `demo-${suffix}@t.test`, name: "d" })
        .returning()
    )[0].id;
  });
  afterAll(async () => {
    const ids = (
      await db
        .select({ id: schema.stores.id })
        .from(schema.stores)
        .where(inArray(schema.stores.slug, slugs))
    ).map((s) => s.id);
    for (const id of ids)
      await rm(path.join(process.cwd(), "public", "uploads", id), {
        recursive: true,
        force: true,
      });
    await db.delete(schema.stores).where(inArray(schema.stores.slug, slugs));
    await db.delete(schema.users).where(eq(schema.users.id, userId));
    await pool.end();
  });

  it(
    "creates every example store owned by the user, and is idempotent",
    {
      timeout: 180_000, // seven stores, ~200 photos; slow under a parallel suite
    },
    async () => {
      const r = await createAllDemoStores(userId, imageLoader(), {
        ownerEmail: `demo-${suffix}@t.test`,
        db,
      });
      expect(r.created.map((s) => s.slug)).toEqual(slugs);
      expect(r.skipped).toEqual([]);

      for (const s of r.created) {
        const products = await withStore(
          s.storeId,
          (tx) => tx.select().from(schema.products),
          db,
        );
        const t = DEMO_TEMPLATES.find((x) => x.slug === s.slug)!;
        expect(products.length).toBe(t.products.length);
        expect(
          products.every(
            (p) =>
              p.status === "active" &&
              // products with a second (worn / in-use) photo show it on hover and in the gallery
              p.images.length === (t.products[0].worn ? 2 : 1) &&
              p.images.every((i) => i.alt.length > 0),
          ),
        ).toBe(true);
        const home = await getPublishedPage(s.storeId, "home", db);
        expect(home?.blocks.map((b) => b.type)).toEqual(
          t.home?.editorial
            ? [
                "editorial_hero",
                "statement",
                "product_tabs",
                "lookbook",
                "category_tiles",
                "mosaic",
                "features",
                "faq",
              ]
            : t.home?.evening
              ? [
                  "editorial_hero",
                  "statement",
                  "product_tabs",
                  "category_tiles",
                  "image_text",
                  "testimonials",
                  "store_visit",
                  "faq",
                ]
              : t.home?.street
                ? [
                    "editorial_hero",
                    "marquee",
                    "drop_countdown",
                    "product_tabs",
                    "fit_guide",
                    "category_tiles",
                    "drop_archive",
                    "features",
                    "faq",
                  ]
                : t.home?.bakehouse
                  ? [
                      "editorial_hero",
                      "order_deadline",
                      "product_tabs",
                      "process_timeline",
                      "category_tiles",
                      "image_text",
                      "testimonials",
                      "features",
                      "faq",
                    ]
                  : t.home
                    ? [
                        "hero_carousel",
                        "product_tabs",
                        "category_tiles",
                        "image_text",
                        "features",
                        "faq",
                      ]
                    : ["hero", "product_grid", "banner", "testimonials", "faq"],
        );
        const [store] = await withStore(
          s.storeId,
          (tx) => tx.select().from(schema.stores),
          db,
        );
        expect(store.settings).toMatchObject({
          legal: { accessibilityContactName: "צוות החנות" },
          shipping: { deliveryEnabled: true },
        });
        const [member] = await db
          .select()
          .from(schema.storeMembers)
          .where(eq(schema.storeMembers.storeId, s.storeId));
        expect(member).toMatchObject({ userId, role: "owner" });
      }

      const again = await createAllDemoStores(userId, imageLoader(), { db });
      expect(again.created).toEqual([]);
      expect(again.skipped).toEqual(slugs);
    },
  );
});
