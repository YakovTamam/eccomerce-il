import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { Pool } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { eq } from "drizzle-orm";
import * as schema from "@/lib/db/schema";
import { withStore } from "@/lib/db/with-store";
import { createStoreForUser } from "@/lib/tenancy/stores";
import { createCategory } from "@/lib/catalog/service";
import {
  approveDraft,
  createDesignDraft,
  DraftError,
} from "@/lib/drafts/service";
import { getDesign, saveLayout, DesignError } from "@/lib/theme/design-service";
import { layoutSchema } from "@/lib/theme/layout";

const url = process.env.TEST_DATABASE_URL;

describe.skipIf(!url)("store design & navigation", () => {
  const pool = new Pool({ connectionString: url, max: 4 });
  const db = drizzle(pool, { schema });
  const suffix = Math.random().toString(36).slice(2, 8);
  let A: string,
    B: string,
    userId: string,
    ringsId: string,
    otherStoreCat: string;
  const actor = { createdBy: "mcp" as const, ref: "grant-1" };

  beforeAll(async () => {
    process.env.APP_URL = "http://app.localhost:3000";
    process.env.AUTH_SECRET = "test-secret";
    await migrate(db, { migrationsFolder: "drizzle" });
    userId = (
      await db
        .insert(schema.users)
        .values({ email: `ds-${suffix}@t.test`, name: "d" })
        .returning()
    )[0].id;
    A = (
      await createStoreForUser(userId, { name: "A", slug: `dsa-${suffix}` }, db)
    ).id;
    B = (
      await createStoreForUser(userId, { name: "B", slug: `dsb-${suffix}` }, db)
    ).id;
    ringsId = (await createCategory(A, "טבעות", db)).id;
    otherStoreCat = (await createCategory(B, "זר", db)).id;
  });
  afterAll(async () => {
    for (const id of [A, B])
      await db.delete(schema.stores).where(eq(schema.stores.id, id));
    await db.delete(schema.users).where(eq(schema.users.id, userId));
    await pool.end();
  });

  it("a design draft changes nothing until approved, then applies theme + layout with audit", async () => {
    const before = await getDesign(A, db);
    const layout = layoutSchema.parse({
      bottomBar: {
        enabled: true,
        items: [
          { kind: "home" },
          { kind: "category", categoryId: ringsId },
          { kind: "whatsapp", phone: "+972501234567" },
        ],
      },
    });
    const d = await createDesignDraft(
      A,
      actor,
      { theme: { ...before.theme, primaryColor: "#2b2420" }, layout },
      db,
    );
    expect(d.kind).toBe("design");
    expect(d.summary).toContain(
      "תפריט תחתון (נייד): דף הבית · טבעות · וואטסאפ",
    );
    expect(d.summary.some((l) => l.startsWith("צבע ראשי:"))).toBe(true);
    expect((await getDesign(A, db)).layout).toEqual(before.layout);

    await approveDraft(A, d.id, "user:u1", db);
    const after = await getDesign(A, db);
    expect(after.theme.primaryColor).toBe("#2b2420");
    expect(after.layout.bottomBar.items).toHaveLength(3);
    const actions = (
      await withStore(A, (tx) => tx.select().from(schema.auditLog), db)
    ).map((a) => a.action);
    expect(actions).toEqual(
      expect.arrayContaining([
        "draft.create",
        "design.update",
        "draft.approve",
      ]),
    );
  });

  it("refuses categories of another store (no cross-tenant references)", async () => {
    const layout = layoutSchema.parse({
      header: {
        menuButton: true,
        links: [{ kind: "category", categoryId: otherStoreCat }],
      },
    });
    await expect(
      createDesignDraft(A, actor, { layout }, db),
    ).rejects.toBeInstanceOf(DraftError);
    await expect(saveLayout(A, layout, db)).rejects.toBeInstanceOf(DesignError);
  });

  it("saving the layout keeps the rest of the settings", async () => {
    await withStore(
      A,
      (tx) =>
        tx
          .update(schema.stores)
          .set({
            settings: { theme: { primaryColor: "#111111" }, ai: { tone: "x" } },
          })
          .where(eq(schema.stores.id, A)),
      db,
    );
    await saveLayout(A, layoutSchema.parse({}), db);
    const [s] = await withStore(
      A,
      (tx) => tx.select().from(schema.stores).where(eq(schema.stores.id, A)),
      db,
    );
    expect(s.settings).toMatchObject({
      ai: { tone: "x" },
      theme: { primaryColor: "#111111" },
      layout: {},
    });
  });
});
