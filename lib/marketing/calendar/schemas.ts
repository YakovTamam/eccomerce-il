import { z } from "zod";

/** Platform content calendar (ADR 0027): enums, labels and Zod schemas for every input path. */

export const CHANNELS = [
  "brand",
  "instagram",
  "facebook_groups",
  "linkedin",
] as const;
export const FORMATS = ["reel", "carousel", "image", "text"] as const;
export const GOALS = ["exposure", "trust", "leads"] as const;
export const STATUSES = [
  "draft",
  "approved",
  "scheduled",
  "published",
] as const;
export const ASSET_KINDS = ["image", "video"] as const;

export type Channel = (typeof CHANNELS)[number];
export type Format = (typeof FORMATS)[number];
export type Goal = (typeof GOALS)[number];
export type PostStatus = (typeof STATUSES)[number];

export const CHANNEL_LABELS: Record<Channel, string> = {
  brand: "עמוד המותג (אינסטגרם + פייסבוק)",
  instagram: "אינסטגרם (היזם)",
  facebook_groups: "קבוצות פייסבוק",
  linkedin: "לינקדאין",
};
export const FORMAT_LABELS: Record<Format, string> = {
  reel: "ריל",
  carousel: "קרוסלה",
  image: "תמונה",
  text: "טקסט",
};
export const GOAL_LABELS: Record<Goal, string> = {
  exposure: "חשיפה",
  trust: "אמון",
  leads: "לידים",
};
export const STATUS_LABELS: Record<PostStatus, string> = {
  draft: "טיוטה",
  approved: "מאושר",
  scheduled: "מתוזמן",
  published: "פורסם",
};

/** "Facebook-Groups" / "facebook groups" → "facebook_groups" (calendar files are hand-written). */
const norm = (v: unknown) =>
  typeof v === "string"
    ? v
        .trim()
        .toLowerCase()
        .replace(/[\s-]+/g, "_")
    : v;
const enumOf = <T extends readonly [string, ...string[]]>(values: T) =>
  z.preprocess(norm, z.enum(values));

const text = (max: number) => z.string().trim().max(max);
const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "תאריך בפורמט YYYY-MM-DD")
  .refine((d) => !Number.isNaN(Date.parse(`${d}T00:00:00Z`)), "תאריך לא תקין");
const count = z.coerce.number().int().min(0).max(100_000_000);

export const videoClipsSchema = z
  .union([
    z.number().int().min(0).max(1000),
    text(2000),
    z.array(text(2000)).max(50),
  ])
  .nullish();

export const visualSchema = z.object({
  type: text(100).default(""),
  prompts: z.array(text(4000)).max(30).default([]),
  videoClips: videoClipsSchema,
  overlay: text(1000).nullish(),
});

/** One post as written in `ops/marketing/calendar/<campaign>.json`. */
export const calendarPostSchema = z.object({
  id: z
    .string()
    .trim()
    .regex(/^[\w-]{1,40}$/, "מזהה פוסט: אותיות לטיניות, ספרות, _ או -"),
  date: isoDate,
  week: z.coerce.number().int().min(1).max(53),
  channel: enumOf(CHANNELS),
  format: enumOf(FORMATS),
  goal: enumOf(GOALS),
  audience: text(500).default(""),
  title: text(300).min(1, "חסרה כותרת"),
  hook: text(1000).default(""),
  text: text(10_000).default(""),
  cta: text(500).default(""),
  metric: z
    .object({ name: text(200).default(""), target: count.default(0) })
    .default({ name: "", target: 0 }),
  visual: visualSchema.default({ type: "", prompts: [] }),
  notes: text(5000).default(""),
});
export type CalendarPost = z.infer<typeof calendarPostSchema>;

/** A calendar file: a bare array, or `{ posts: [...] }`. Slugs must be unique within the file. */
export const calendarFileSchema = z.preprocess(
  (v) =>
    v && typeof v === "object" && !Array.isArray(v) && "posts" in v
      ? (v as { posts: unknown }).posts
      : v,
  z
    .array(calendarPostSchema)
    .max(500)
    .refine(
      (ps) => new Set(ps.map((p) => p.id)).size === ps.length,
      "מזהה פוסט מופיע יותר מפעם אחת בקובץ",
    ),
);

/** Calendar file name → campaign. Only plain names inside the calendar dir (no path traversal). */
export const campaignSchema = z
  .string()
  .trim()
  .regex(/^[\w-]{1,60}$/, "שם קובץ לא תקין");

const optionalUrl = z
  .string()
  .trim()
  .max(2000)
  .transform((s) => s || null)
  .pipe(
    z
      .string()
      .url("כתובת לא תקינה")
      .refine((u) => /^https?:\/\//i.test(u), "כתובת חייבת להתחיל ב-https://")
      .nullable(),
  );

/** Admin edit form (all fields; prompts arrive one per line). */
export const postUpdateSchema = z.object({
  date: isoDate,
  week: z.coerce.number().int().min(1).max(53),
  channel: z.enum(CHANNELS),
  format: z.enum(FORMATS),
  goal: z.enum(GOALS),
  audience: text(500),
  title: text(300).min(1, "חסרה כותרת"),
  hook: text(1000),
  text: text(10_000),
  cta: text(500),
  metricName: text(200),
  metricTarget: count,
  metricActual: z.preprocess(
    (v) => (typeof v === "string" ? v.trim() || null : v),
    count.nullable(),
  ),
  visual: visualSchema,
  notes: text(5000),
  status: z.enum(STATUSES),
  publishedUrl: optionalUrl,
});
export type PostUpdate = z.infer<typeof postUpdateSchema>;

export const assetInputSchema = z.object({
  kind: z.enum(ASSET_KINDS),
  url: z
    .string()
    .trim()
    .max(2000)
    .url("כתובת לא תקינה")
    .refine((u) => u.toLowerCase().startsWith("https://"), "נדרשת כתובת https"),
  source: text(60).default("manual"),
  sourceRef: text(200)
    .nullish()
    .transform((s) => s || null),
  prompt: text(4000)
    .nullish()
    .transform((s) => s || null),
});
export type AssetInput = z.input<typeof assetInputSchema>;

/** Textarea → list: one item per non-empty line. */
export const lines = (s: string) =>
  s
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

/** Video clips textarea: a single number stays a number, several lines become a list. */
export function parseVideoClips(s: string): number | string | string[] | null {
  const ls = lines(s);
  if (ls.length === 0) return null;
  if (ls.length > 1) return ls;
  return /^\d+$/.test(ls[0]) ? Number(ls[0]) : ls[0];
}
export const videoClipsToText = (v: unknown) =>
  Array.isArray(v)
    ? v.join("\n")
    : v === null || v === undefined
      ? ""
      : String(v);
