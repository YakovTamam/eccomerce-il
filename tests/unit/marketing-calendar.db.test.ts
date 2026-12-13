import { readFileSync } from "node:fs";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { Pool } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { and, eq } from "drizzle-orm";
import * as schema from "@/lib/db/schema";
import { calendarFileSchema } from "@/lib/marketing/calendar/schemas";
import {
  addAsset,
  importCalendar,
  MarketingError,
  removeAsset,
  toggleAssetSelected,
  updatePost,
} from "@/lib/marketing/calendar/service";
import {
  getPost,
  listCampaigns,
  listPosts,
} from "@/lib/marketing/calendar/queries";

const url = process.env.TEST_DATABASE_URL;

describe.skipIf(!url)("marketing calendar importer & edits", () => {
  const pool = new Pool({ connectionString: url, max: 4 });
  const db = drizzle(pool, { schema });
  const suffix = Math.random().toString(36).slice(2, 8);
  const campaign = `t-${suffix}`;
  const posts = calendarFileSchema.parse(
    JSON.parse(
      readFileSync(
        path.join(
          process.cwd(),
          "tests/fixtures/marketing-calendar/2026-01-04.json",
        ),
        "utf8",
      ),
    ),
  );
  let admin: string;

  const audit = async (action: string) =>
    db
      .select()
      .from(schema.platformAuditLog)
      .where(
        and(
          eq(schema.platformAuditLog.actorUserId, admin),
          eq(schema.platformAuditLog.action, action),
        ),
      );
  const bySlug = async (slug: string) =>
    (await listPosts({ campaign }, db)).find((p) => p.slug === slug)!;

  beforeAll(async () => {
    await migrate(db, { migrationsFolder: "drizzle" });
    admin = (
      await db
        .insert(schema.users)
        .values({ email: `mkt-${suffix}@t.test`, name: "מנהל שיווק" })
        .returning()
    )[0].id;
  });
  afterAll(async () => {
    await db
      .delete(schema.marketingPosts)
      .where(eq(schema.marketingPosts.campaign, campaign));
    await db
      .delete(schema.platformAuditLog)
      .where(eq(schema.platformAuditLog.actorUserId, admin));
    await db.delete(schema.users).where(eq(schema.users.id, admin));
    await pool.end();
  });

  it("creates on first import and is idempotent (draft rows are updated in place)", async () => {
    expect(await importCalendar(admin, campaign, posts, {}, db)).toEqual({
      created: 3,
      updated: 0,
      skipped: [],
    });
    const again = await importCalendar(admin, campaign, posts, {}, db);
    expect(again).toEqual({ created: 0, updated: 3, skipped: [] });
    const rows = await listPosts({ campaign }, db);
    expect(rows.map((r) => r.slug)).toEqual(["p01", "p02", "p03"]);
    expect(rows[0]).toMatchObject({
      status: "draft",
      channel: "instagram",
      metricName: "צפיות",
      metricTarget: 2000,
      visual: { type: "ai-video", videoClips: 3, overlay: "5 דקות" },
    });
    expect(rows[1].channel).toBe("facebook_groups");
    expect(await listCampaigns(db)).toContain(campaign);
    const logs = await audit("marketing.import");
    expect(logs).toHaveLength(2);
    expect(logs[0].storeId).toBeNull(); // platform-level action
  });

  it("does not overwrite approved posts unless forced, and never touches status/results", async () => {
    const p01 = await bySlug("p01");
    await updatePost(
      admin,
      p01.id,
      {
        ...p01,
        week: String(p01.week),
        metricTarget: String(p01.metricTarget),
        metricActual: "1234",
        title: "כותרת ידנית",
        status: "published",
        publishedUrl: "https://instagram.com/p/abc",
      },
      db,
    );
    const changed = posts.map((p) => ({ ...p, title: `${p.title} v2` }));
    const r = await importCalendar(admin, campaign, changed, {}, db);
    expect(r).toEqual({ created: 0, updated: 2, skipped: ["p01"] });
    expect((await bySlug("p01")).title).toBe("כותרת ידנית");
    expect((await bySlug("p02")).title).toMatch(/v2$/);

    const forced = await importCalendar(
      admin,
      campaign,
      changed,
      { force: true },
      db,
    );
    expect(forced).toMatchObject({ updated: 3, skipped: [] });
    expect(await bySlug("p01")).toMatchObject({
      title: "חנות בוואטסאפ ב-5 דקות v2",
      status: "published",
      metricActual: 1234,
      publishedUrl: "https://instagram.com/p/abc",
    });
  });

  it("audits post edits with the changed fields and skips no-op saves", async () => {
    const p02 = await bySlug("p02");
    const form = {
      ...p02,
      week: String(p02.week),
      metricTarget: String(p02.metricTarget),
      metricActual: "",
      publishedUrl: "",
    };
    expect((await updatePost(admin, p02.id, form, db)).changed).toEqual([]);
    const { changed } = await updatePost(
      admin,
      p02.id,
      {
        ...form,
        status: "approved",
        visual: { ...p02.visual, prompts: ["x", "y"] },
      },
      db,
    );
    expect(changed.sort()).toEqual(["status", "visual"]);
    const last = (await audit("marketing.post_update")).find(
      (l) => (l.details as { postId: string }).postId === p02.id,
    );
    expect(last?.details).toMatchObject({
      from: "draft",
      to: "approved",
      slug: "p02",
    });
    await expect(
      updatePost(admin, "00000000-0000-4000-8000-000000000000", form, db),
    ).rejects.toThrow(MarketingError);
  });

  it("attaches, selects and removes assets (all audited)", async () => {
    const p03 = await bySlug("p03");
    const assetId = await addAsset(
      admin,
      p03.id,
      {
        kind: "image",
        url: "https://cdn.test/a.png",
        source: "higgsfield",
        sourceRef: "job-1",
      },
      db,
    );
    await expect(
      addAsset(
        admin,
        p03.id,
        { kind: "image", url: "http://insecure.test/a.png" },
        db,
      ),
    ).rejects.toThrow();
    expect((await toggleAssetSelected(admin, assetId, db)).selected).toBe(true);
    const got = await getPost(p03.id, db);
    expect(got?.assets).toHaveLength(1);
    expect(got?.assets[0]).toMatchObject({
      selected: true,
      source: "higgsfield",
      sourceRef: "job-1",
    });
    await removeAsset(admin, assetId, db);
    expect((await getPost(p03.id, db))?.assets).toHaveLength(0);
    for (const a of [
      "marketing.asset_add",
      "marketing.asset_select",
      "marketing.asset_remove",
    ])
      expect(await audit(a)).toHaveLength(1);
    expect(await getPost("not-a-uuid", db)).toBeNull();
  });
});
