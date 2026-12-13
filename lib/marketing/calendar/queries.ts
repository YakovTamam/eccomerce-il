import { and, asc, desc, eq, type SQL } from "drizzle-orm";
import { z } from "zod";
import { getDb, type Db } from "@/lib/db/client";
import { marketingAssets, marketingPosts } from "@/lib/db/schema";
import {
  CHANNELS,
  GOALS,
  STATUSES,
  type Channel,
  type Goal,
  type PostStatus,
} from "./schemas";

export type MarketingPost = typeof marketingPosts.$inferSelect;
export type MarketingAsset = typeof marketingAssets.$inferSelect;

export const filterSchema = z.object({
  campaign: z
    .string()
    .regex(/^[\w-]{1,60}$/)
    .optional()
    .catch(undefined),
  channel: z.enum(CHANNELS).optional().catch(undefined),
  goal: z.enum(GOALS).optional().catch(undefined),
});
export type PostFilter = z.infer<typeof filterSchema>;

export async function listCampaigns(db: Db = getDb()): Promise<string[]> {
  const rows = await db
    .selectDistinct({ c: marketingPosts.campaign })
    .from(marketingPosts)
    .orderBy(desc(marketingPosts.campaign));
  return rows.map((r) => r.c);
}

export async function listPosts(
  f: PostFilter,
  db: Db = getDb(),
): Promise<MarketingPost[]> {
  const where: SQL[] = [];
  if (f.campaign) where.push(eq(marketingPosts.campaign, f.campaign));
  if (f.channel) where.push(eq(marketingPosts.channel, f.channel));
  if (f.goal) where.push(eq(marketingPosts.goal, f.goal));
  return db
    .select()
    .from(marketingPosts)
    .where(where.length ? and(...where) : undefined)
    .orderBy(asc(marketingPosts.date), asc(marketingPosts.slug));
}

export async function getPost(id: string, db: Db = getDb()) {
  if (!z.string().uuid().safeParse(id).success) return null;
  const [post] = await db
    .select()
    .from(marketingPosts)
    .where(eq(marketingPosts.id, id));
  if (!post) return null;
  const assets = await db
    .select()
    .from(marketingAssets)
    .where(eq(marketingAssets.postId, id))
    .orderBy(desc(marketingAssets.selected), desc(marketingAssets.createdAt));
  return { post, assets };
}

export type PlanSummary = {
  total: number;
  byGoal: Record<Goal, number>;
  byStatus: Record<PostStatus, number>;
  byChannel: Record<Channel, number>;
  /** Sum of target/actual per metric name. */
  metrics: { name: string; target: number; actual: number; posts: number }[];
};

export function summarize(posts: MarketingPost[]): PlanSummary {
  const zero = <K extends string>(ks: readonly K[]) =>
    Object.fromEntries(ks.map((k) => [k, 0])) as Record<K, number>;
  const s: PlanSummary = {
    total: posts.length,
    byGoal: zero(GOALS),
    byStatus: zero(STATUSES),
    byChannel: zero(CHANNELS),
    metrics: [],
  };
  const m = new Map<string, PlanSummary["metrics"][number]>();
  for (const p of posts) {
    s.byGoal[p.goal]++;
    s.byStatus[p.status]++;
    s.byChannel[p.channel]++;
    const name = p.metricName || "ללא מדד";
    const e = m.get(name) ?? { name, target: 0, actual: 0, posts: 0 };
    e.target += p.metricTarget;
    e.actual += p.metricActual ?? 0;
    e.posts++;
    m.set(name, e);
  }
  s.metrics = [...m.values()].sort((a, b) => b.posts - a.posts);
  return s;
}

/** Calendar grid: weeks (Sun–Sat) covering the posts' dates. Dates are plain "YYYY-MM-DD" (no TZ math). */
export function weekGrid(posts: MarketingPost[], minWeeks = 4) {
  const day = 86_400_000;
  const toMs = (d: string) => Date.parse(`${d}T00:00:00Z`);
  const iso = (ms: number) => new Date(ms).toISOString().slice(0, 10);
  if (posts.length === 0) return [];
  const first = Math.min(...posts.map((p) => toMs(p.date)));
  const last = Math.max(...posts.map((p) => toMs(p.date)));
  const start = first - new Date(first).getUTCDay() * day; // back to Sunday
  const weeks = Math.max(minWeeks, Math.floor((last - start) / (7 * day)) + 1);
  const byDate = new Map<string, MarketingPost[]>();
  for (const p of posts) byDate.set(p.date, [...(byDate.get(p.date) ?? []), p]);
  return Array.from({ length: weeks }, (_, w) => ({
    index: w + 1,
    days: Array.from({ length: 7 }, (_, d) => {
      const date = iso(start + (w * 7 + d) * day);
      return { date, posts: byDate.get(date) ?? [] };
    }),
  }));
}
