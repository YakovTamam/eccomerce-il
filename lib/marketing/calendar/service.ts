import { and, eq, inArray, sql } from "drizzle-orm";
import { z } from "zod";
import { getDb, type Db } from "@/lib/db/client";
import {
  marketingAssets,
  marketingPosts,
  platformAuditLog,
} from "@/lib/db/schema";
import {
  assetInputSchema,
  calendarPostSchema,
  campaignSchema,
  postUpdateSchema,
  type CalendarPost,
} from "./schemas";

/** Platform marketing-calendar mutations. Each runs in one transaction that also writes platform_audit_log (store_id null). */

export class MarketingError extends Error {}

type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];
const audit = (
  tx: Tx,
  adminId: string,
  action: string,
  details: Record<string, unknown>,
) =>
  tx
    .insert(platformAuditLog)
    .values({ actorUserId: adminId, action, storeId: null, details });

const uuid = z.string().uuid();

/** Order-insensitive JSON (jsonb reorders object keys); undefined counts as null. */
const canon = (v: unknown): string =>
  JSON.stringify(v ?? null, (_k, x: unknown) =>
    x && typeof x === "object" && !Array.isArray(x)
      ? Object.fromEntries(
          Object.entries(x)
            .map(([k, y]) => [k, y ?? null] as const)
            .sort(([a], [b]) => a.localeCompare(b)),
        )
      : x,
  );

const fromCalendar = (p: CalendarPost) => ({
  date: p.date,
  week: p.week,
  channel: p.channel,
  format: p.format,
  goal: p.goal,
  audience: p.audience,
  title: p.title,
  hook: p.hook,
  text: p.text,
  cta: p.cta,
  metricName: p.metric.name,
  metricTarget: p.metric.target,
  visual: {
    type: p.visual.type,
    prompts: p.visual.prompts,
    videoClips: p.visual.videoClips ?? null,
    overlay: p.visual.overlay ?? null,
  },
  notes: p.notes,
});

export type ImportResult = {
  created: number;
  updated: number;
  skipped: string[];
};

/**
 * Upserts a calendar by (campaign, slug). Rows already past "draft" (approved/scheduled/published) are
 * left untouched unless `force`; even then only the planned content is replaced, never status/results.
 */
export async function importCalendar(
  adminId: string,
  campaign: string,
  posts: CalendarPost[],
  opts: { force?: boolean } = {},
  db: Db = getDb(),
): Promise<ImportResult> {
  const name = campaignSchema.parse(campaign);
  const valid = z.array(calendarPostSchema).parse(posts);
  return db.transaction(async (tx) => {
    const existing = valid.length
      ? await tx
          .select({
            id: marketingPosts.id,
            slug: marketingPosts.slug,
            status: marketingPosts.status,
          })
          .from(marketingPosts)
          .where(
            and(
              eq(marketingPosts.campaign, name),
              inArray(
                marketingPosts.slug,
                valid.map((p) => p.id),
              ),
            ),
          )
          .for("update")
      : [];
    const bySlug = new Map(existing.map((r) => [r.slug, r]));
    const res: ImportResult = { created: 0, updated: 0, skipped: [] };
    for (const p of valid) {
      const row = bySlug.get(p.id);
      if (!row) {
        await tx
          .insert(marketingPosts)
          .values({ slug: p.id, campaign: name, ...fromCalendar(p) });
        res.created++;
      } else if (row.status !== "draft" && !opts.force) {
        res.skipped.push(p.id);
      } else {
        await tx
          .update(marketingPosts)
          .set({ ...fromCalendar(p), updatedAt: new Date() })
          .where(eq(marketingPosts.id, row.id));
        res.updated++;
      }
    }
    await audit(tx, adminId, "marketing.import", {
      campaign: name,
      force: !!opts.force,
      created: res.created,
      updated: res.updated,
      skipped: res.skipped.length,
    });
    return res;
  });
}

export async function updatePost(
  adminId: string,
  postId: string,
  input: unknown,
  db: Db = getDb(),
) {
  const id = uuid.parse(postId);
  const data = postUpdateSchema.parse(input);
  return db.transaction(async (tx) => {
    const [before] = await tx
      .select()
      .from(marketingPosts)
      .where(eq(marketingPosts.id, id))
      .for("update");
    if (!before) throw new MarketingError("הפוסט לא נמצא");
    const changed = (Object.keys(data) as (keyof typeof data)[]).filter(
      (k) => canon(before[k]) !== canon(data[k]),
    );
    if (changed.length === 0) return { changed };
    await tx
      .update(marketingPosts)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(marketingPosts.id, id));
    await audit(tx, adminId, "marketing.post_update", {
      postId: id,
      slug: before.slug,
      campaign: before.campaign,
      fields: changed,
      ...(changed.includes("status")
        ? { from: before.status, to: data.status }
        : {}),
    });
    return { changed };
  });
}

export async function addAsset(
  adminId: string,
  postId: string,
  input: unknown,
  db: Db = getDb(),
) {
  const id = uuid.parse(postId);
  const a = assetInputSchema.parse(input);
  return db.transaction(async (tx) => {
    const [post] = await tx
      .select({ slug: marketingPosts.slug })
      .from(marketingPosts)
      .where(eq(marketingPosts.id, id));
    if (!post) throw new MarketingError("הפוסט לא נמצא");
    const [row] = await tx
      .insert(marketingAssets)
      .values({ postId: id, ...a })
      .returning({ id: marketingAssets.id });
    await audit(tx, adminId, "marketing.asset_add", {
      postId: id,
      slug: post.slug,
      assetId: row.id,
      kind: a.kind,
      source: a.source,
    });
    return row.id;
  });
}

/** Flips "selected" on one asset. */
export async function toggleAssetSelected(
  adminId: string,
  assetId: string,
  db: Db = getDb(),
) {
  const id = uuid.parse(assetId);
  return db.transaction(async (tx) => {
    const [row] = await tx
      .update(marketingAssets)
      .set({ selected: sql`not ${marketingAssets.selected}` })
      .where(eq(marketingAssets.id, id))
      .returning({
        postId: marketingAssets.postId,
        selected: marketingAssets.selected,
      });
    if (!row) throw new MarketingError("הקובץ לא נמצא");
    await audit(tx, adminId, "marketing.asset_select", {
      assetId: id,
      postId: row.postId,
      selected: row.selected,
    });
    return row;
  });
}

export async function removeAsset(
  adminId: string,
  assetId: string,
  db: Db = getDb(),
) {
  const id = uuid.parse(assetId);
  return db.transaction(async (tx) => {
    const [row] = await tx
      .delete(marketingAssets)
      .where(eq(marketingAssets.id, id))
      .returning({
        postId: marketingAssets.postId,
        url: marketingAssets.url,
      });
    if (!row) throw new MarketingError("הקובץ לא נמצא");
    await audit(tx, adminId, "marketing.asset_remove", {
      assetId: id,
      postId: row.postId,
      url: row.url,
    });
    return row;
  });
}
