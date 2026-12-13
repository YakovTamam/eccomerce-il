import { readFileSync } from "node:fs";
import path from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  assetInputSchema,
  calendarFileSchema,
  calendarPostSchema,
  parseVideoClips,
  postUpdateSchema,
  videoClipsToText,
} from "@/lib/marketing/calendar/schemas";
import {
  listCalendarFiles,
  loadCalendarFile,
} from "@/lib/marketing/calendar/files";
import {
  summarize,
  weekGrid,
  type MarketingPost,
} from "@/lib/marketing/calendar/queries";

const FIXTURES = path.join(process.cwd(), "tests/fixtures/marketing-calendar");
const fixture = () =>
  JSON.parse(readFileSync(path.join(FIXTURES, "2026-01-04.json"), "utf8"));

describe("calendar Zod schemas", () => {
  it("parses the fixture, normalising enum spelling and defaults", () => {
    const posts = calendarFileSchema.parse(fixture());
    expect(posts).toHaveLength(3);
    expect(posts[1].channel).toBe("facebook_groups");
    expect(posts[0].visual.videoClips).toBe(3);
    expect(posts[1].visual.overlay).toBeUndefined();
    expect(calendarFileSchema.parse({ posts: fixture() })).toHaveLength(3);
  });

  it("rejects bad posts and duplicate ids", () => {
    const ok = fixture()[0];
    for (const bad of [
      { ...ok, channel: "tiktok" },
      { ...ok, goal: "sales" },
      { ...ok, date: "4/1/2026" },
      { ...ok, date: "2026-13-40" },
      { ...ok, id: "../etc" },
      { ...ok, title: "" },
      { ...ok, week: 0 },
      { ...ok, metric: { name: "x", target: -1 } },
      { ...ok, visual: { type: "x", prompts: "not an array" } },
    ])
      expect(calendarPostSchema.safeParse(bad).success).toBe(false);
    expect(calendarFileSchema.safeParse([ok, ok]).success).toBe(false);
    expect(calendarFileSchema.safeParse({ nope: [] }).success).toBe(false);
  });

  it("validates the admin edit form", () => {
    const base = {
      date: "2026-01-04",
      week: "1",
      channel: "instagram",
      format: "reel",
      goal: "leads",
      audience: "",
      title: "כותרת",
      hook: "",
      text: "",
      cta: "",
      metricName: "לידים",
      metricTarget: "3",
      metricActual: "",
      visual: { type: "", prompts: ["a"], videoClips: null, overlay: null },
      notes: "",
      status: "approved",
      publishedUrl: "",
    };
    const r = postUpdateSchema.parse(base);
    expect(r).toMatchObject({
      week: 1,
      metricTarget: 3,
      metricActual: null,
      publishedUrl: null,
    });
    expect(
      postUpdateSchema.parse({ ...base, metricActual: "7" }).metricActual,
    ).toBe(7);
    for (const bad of [
      { status: "live" },
      { metricActual: "-2" },
      { metricTarget: "1.5" },
      { publishedUrl: "javascript:alert(1)" },
      { title: "   " },
    ])
      expect(postUpdateSchema.safeParse({ ...base, ...bad }).success).toBe(
        false,
      );
  });

  it("accepts only https asset URLs of a known kind", () => {
    expect(
      assetInputSchema.parse({
        kind: "image",
        url: "https://cdn.x/a.png",
        prompt: "",
      }),
    ).toMatchObject({ source: "manual", prompt: null, sourceRef: null });
    for (const bad of [
      { kind: "image", url: "http://cdn.x/a.png" },
      { kind: "image", url: "javascript:alert(1)" },
      { kind: "gif", url: "https://cdn.x/a.gif" },
    ])
      expect(assetInputSchema.safeParse(bad).success).toBe(false);
  });

  it("round-trips video clips between the textarea and JSON", () => {
    expect(parseVideoClips("")).toBeNull();
    expect(parseVideoClips(" 3 ")).toBe(3);
    expect(parseVideoClips("one clip")).toBe("one clip");
    expect(parseVideoClips("a\n\nb")).toEqual(["a", "b"]);
    expect(videoClipsToText(["a", "b"])).toBe("a\nb");
    expect(videoClipsToText(null)).toBe("");
  });
});

describe("calendar files", () => {
  it("lists and loads JSON files, refusing path traversal", async () => {
    expect(await listCalendarFiles(FIXTURES)).toEqual(["2026-01-04"]);
    expect(await listCalendarFiles("/nonexistent-dir")).toEqual([]);
    expect(await loadCalendarFile("2026-01-04", FIXTURES)).toHaveLength(3);
    await expect(loadCalendarFile("../../package", FIXTURES)).rejects.toThrow();
    await expect(loadCalendarFile("missing", FIXTURES)).rejects.toThrow(
      /לא נמצא/,
    );
  });
});

describe("summary and grid", () => {
  const post = (p: Partial<MarketingPost>): MarketingPost =>
    ({
      id: p.slug,
      goal: "leads",
      status: "draft",
      channel: "instagram",
      metricName: "לידים",
      metricTarget: 1,
      metricActual: null,
      ...p,
    }) as MarketingPost;
  const posts = [
    post({ slug: "a", date: "2026-01-04", goal: "exposure", metricActual: 2 }),
    post({ slug: "b", date: "2026-01-06", status: "published" }),
    post({ slug: "c", date: "2026-01-14" }),
  ];

  it("counts per goal / status and sums metric targets", () => {
    const s = summarize(posts);
    expect(s.total).toBe(3);
    expect(s.byGoal).toEqual({ exposure: 1, trust: 0, leads: 2 });
    expect(s.byStatus.published).toBe(1);
    expect(s.metrics).toEqual([
      { name: "לידים", target: 3, actual: 2, posts: 3 },
    ]);
  });

  it("builds Sunday-first weeks (at least 4)", () => {
    const g = weekGrid(posts);
    expect(g).toHaveLength(4);
    expect(g[0].days[0].date).toBe("2026-01-04"); // a Sunday
    expect(g[0].days[6].date).toBe("2026-01-10");
    expect(g[0].days[2].posts.map((p) => p.slug)).toEqual(["b"]);
    expect(g[1].days[3].posts.map((p) => p.slug)).toEqual(["c"]);
    expect(weekGrid([])).toEqual([]);
  });
});

// Every marketing server action must check the platform-admin guard before touching anything.
const guard = vi.hoisted(() => vi.fn());
const svc = vi.hoisted(() => ({
  importCalendar: vi.fn(),
  updatePost: vi.fn(),
  addAsset: vi.fn(),
  toggleAssetSelected: vi.fn(),
  removeAsset: vi.fn(),
}));
vi.mock("@/lib/admin/auth", () => ({ requirePlatformAdmin: guard }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/marketing/calendar/service", async (orig) => ({
  ...(await orig<typeof import("@/lib/marketing/calendar/service")>()),
  ...svc,
}));

describe("marketing actions require a platform admin", () => {
  beforeEach(() => {
    guard.mockReset().mockRejectedValue(new Error("NEXT_NOT_FOUND"));
    Object.values(svc).forEach((f) => f.mockReset());
  });

  it("every exported action calls requirePlatformAdmin first", async () => {
    const actions = await import("@/app/%5Fdashboard/admin/marketing/actions");
    const id = "00000000-0000-4000-8000-000000000000";
    const fd = new FormData();
    fd.set("postId", id);
    fd.set("assetId", id);
    fd.set("campaign", "2026-01-04");
    const names = Object.keys(actions);
    expect(names.sort()).toEqual([
      "addAssetAction",
      "importCalendarAction",
      "removeAssetAction",
      "toggleAssetAction",
      "updatePostAction",
    ]);
    for (const name of names) {
      const fn = (
        actions as Record<string, (...a: unknown[]) => Promise<unknown>>
      )[name];
      const call = fn.length >= 2 ? fn({}, fd) : fn(fd);
      await expect(call).rejects.toThrow("NEXT_NOT_FOUND");
    }
    expect(guard).toHaveBeenCalledTimes(names.length);
    for (const f of Object.values(svc)) expect(f).not.toHaveBeenCalled();
  });

  it("passes the admin id from the session, not from the form", async () => {
    guard.mockResolvedValue({ id: "admin-1", name: "A", email: "a@x" });
    svc.removeAsset.mockResolvedValue({ postId: "p" });
    const { removeAssetAction } =
      await import("@/app/%5Fdashboard/admin/marketing/actions");
    const fd = new FormData();
    fd.set("assetId", "00000000-0000-4000-8000-000000000000");
    fd.set("adminId", "attacker");
    await removeAssetAction(fd);
    expect(svc.removeAsset).toHaveBeenCalledWith(
      "admin-1",
      "00000000-0000-4000-8000-000000000000",
    );
  });
});
