import { describe, expect, it } from "vitest";
import { blocksSchema, BLOCK_TYPES } from "@/lib/blocks/schemas";
import { parseMarkdown } from "@/lib/blocks/markdown";
import {
  contrastRatio,
  readableOn,
  readTheme,
  themeCssVars,
} from "@/lib/theme/theme";
import { signPreviewToken, verifyPreviewToken } from "@/lib/preview/token";

const uuid = "00000000-0000-4000-8000-000000000001";
const sample = [
  {
    id: "1",
    type: "hero",
    heading: "ברוכים הבאים",
    image: { url: "/uploads/x/a.png", alt: "מאפייה" },
    cta: { label: "לחנות", href: "/" },
  },
  { id: "2", type: "rich_text", markdown: "# כותרת\n\nטקסט **מודגש**" },
  {
    id: "3",
    type: "image",
    url: "https://cdn.example.com/a.jpg",
    alt: "תמונה",
  },
  { id: "4", type: "gallery", images: [{ url: "/uploads/x/a.png", alt: "א" }] },
  { id: "5", type: "product_grid", source: { by: "all" } },
  { id: "6", type: "featured_product", productId: uuid },
  {
    id: "eh",
    type: "editorial_hero",
    heading: "זהב שקט",
    image: { url: "/uploads/x/h.webp", alt: "אישה ליד חלון" },
    focalX: 15,
    textTone: "dark",
  },
  { id: "st", type: "statement", text: "עבודת יד, בסטודיו אחד." },
  {
    id: "od",
    type: "order_deadline",
    heading: "ההזמנות לשישי נסגרות בעוד",
    day: 4,
    time: "20:00",
  },
  {
    id: "dc",
    type: "drop_countdown",
    heading: "הדרופ הבא עולה בעוד",
    at: "2027-01-12T20:00",
  },
  { id: "mq", type: "marquee", items: ["DROP 05", "כמות מוגבלת"] },
  {
    id: "da",
    type: "drop_archive",
    items: [
      { number: "04", title: "גגות", note: "SOLD OUT" },
      {
        title: "מדרגות",
        href: "/category/x",
        image: { url: "/uploads/x/d.webp", alt: "חדר מדרגות" },
      },
    ],
  },
  {
    id: "sv",
    type: "store_visit",
    heading: "בואי למדוד",
    image: { url: "/uploads/x/v.webp", alt: "הבוטיק מבפנים" },
    address: "רוטשילד 50, תל אביב",
    hours: [
      { open: "10:00", close: "20:00" },
      null,
      null,
      null,
      null,
      { open: "09:30", close: "14:00" },
      null,
    ],
    whatsapp: { label: "לתיאום", phone: "+972501234567" },
  },
  {
    id: "fg",
    type: "fit_guide",
    heading: "איך זה יושב",
    items: [
      {
        name: "דניאל",
        height: "1.82 מ׳",
        size: "L",
        image: { url: "/uploads/x/f.webp", alt: "דניאל בהודי אפור" },
      },
    ],
  },
  {
    id: "pt",
    type: "process_timeline",
    heading: "ככה נאפה הלחם",
    steps: [
      { time: "04:00", title: "לישה" },
      {
        time: "06:00",
        title: "תנור",
        image: { url: "/uploads/x/o.webp", alt: "תנור" },
      },
    ],
  },
  {
    id: "lb",
    type: "lookbook",
    image: { url: "/uploads/x/l.webp", alt: "שולחן עם תכשיטים" },
    hotspots: [{ productId: uuid, x: 40, y: 60 }],
  },
  {
    id: "mo",
    type: "mosaic",
    heading: "כל תכשיט עובר בידיים שלנו",
    images: [
      { url: "/uploads/x/a.webp", alt: "א" },
      { url: "/uploads/x/b.webp", alt: "ב" },
    ],
  },
  {
    id: "7",
    type: "banner",
    text: "מבצע!",
    endsAt: "2030-01-01T00:00:00.000Z",
  },
  { id: "8", type: "testimonials", items: [{ quote: "מעולה", author: "דנה" }] },
  { id: "9", type: "faq", items: [{ question: "?", answer: "!" }] },
  { id: "10", type: "cta_whatsapp", phone: "+972501234567" },
  { id: "11", type: "contact", email: "a@b.co" },
  { id: "12", type: "spacer" },
  {
    id: "13",
    type: "hero_carousel",
    slides: [
      {
        image: { url: "/uploads/x/a.png", alt: "שרשרת" },
        heading: "תכשיטים",
        cta: { label: "לקולקציה", href: "/category/rings" },
      },
      { image: { url: "/uploads/x/b.png", alt: "טבעת" } },
    ],
  },
  {
    id: "14",
    type: "product_tabs",
    heading: "המוצרים החמים",
    tabs: [
      { label: "הכל", categoryId: null },
      { label: "טבעות", categoryId: uuid },
    ],
  },
  {
    id: "15",
    type: "category_tiles",
    items: [
      {
        label: "טבעות",
        href: "/category/rings",
        image: { url: "/uploads/x/a.png", alt: "טבעות" },
      },
    ],
  },
  {
    id: "16",
    type: "image_text",
    heading: "הסטודיו",
    image: { url: "/uploads/x/a.png", alt: "סטודיו" },
  },
  {
    id: "17",
    type: "features",
    items: [{ icon: "truck", title: "משלוח חינם" }],
  },
];

describe("block schemas", () => {
  it("defines every block type", () => {
    expect([...BLOCK_TYPES].sort()).toEqual(sample.map((b) => b.type).sort());
  });
  it("accepts a valid page with every block type", () => {
    expect(blocksSchema.safeParse(sample).success).toBe(true);
  });
  it("editorial blocks: alt is required, focal point and hotspots stay inside the photo", () => {
    const one = (b: object) => blocksSchema.safeParse([b]).success;
    const hero = sample.find((b) => b.type === "editorial_hero")!;
    expect(one({ ...hero, image: { url: "/uploads/x/h.webp", alt: "" } })).toBe(
      false,
    );
    expect(one({ ...hero, focalX: 120 })).toBe(false);
    expect(one({ ...hero, heading: "" })).toBe(false);
    const lb = sample.find((b) => b.type === "lookbook")!;
    expect(one({ ...lb, hotspots: [] })).toBe(false);
    expect(one({ ...lb, hotspots: [{ productId: uuid, x: 101, y: 10 }] })).toBe(
      false,
    );
    expect(
      one({ ...lb, hotspots: [{ productId: "ring", x: 10, y: 10 }] }),
    ).toBe(false);
    const mo = sample.find((b) => b.type === "mosaic")!;
    expect(
      one({ ...mo, images: [{ url: "/uploads/x/a.webp", alt: "א" }] }),
    ).toBe(false);
    expect(one({ type: "statement", id: "s", text: "x".repeat(281) })).toBe(
      false,
    );
  });
  it("store visit: 7 days of hours, closing after opening, safe links and phone", () => {
    const one = (b: object) => blocksSchema.safeParse([b]).success;
    const sv = sample.find((b) => b.type === "store_visit")! as Record<
      string,
      unknown
    > & { hours: unknown[] };
    expect(one({ ...sv, hours: sv.hours.slice(0, 6) })).toBe(false);
    expect(
      one({
        ...sv,
        hours: [{ open: "20:00", close: "10:00" }, ...sv.hours.slice(1)],
      }),
    ).toBe(false);
    expect(
      one({
        ...sv,
        hours: [{ open: "9:00", close: "14:00" }, ...sv.hours.slice(1)],
      }),
    ).toBe(false);
    expect(one({ ...sv, mapUrl: "javascript:alert(1)" })).toBe(false);
    expect(one({ ...sv, whatsapp: { label: "x", phone: "0501234567" } })).toBe(
      false,
    );
    expect(one({ ...sv, address: "" })).toBe(false);
  });
  it("carousel: 1–6 slides, each with an image with alt; interval 0–15", () => {
    const slide = { image: { url: "/uploads/x/a.png", alt: "א" } };
    const c = (slides: unknown[], interval?: number) =>
      blocksSchema.safeParse([
        { id: "c", type: "hero_carousel", slides, interval },
      ]).success;
    expect(c([slide])).toBe(true);
    expect(c([])).toBe(false);
    expect(c(Array(7).fill(slide))).toBe(false);
    expect(c([{ image: { url: "/uploads/x/a.png", alt: "" } }])).toBe(false);
    expect(c([{ image: { url: "javascript:alert(1)", alt: "א" } }])).toBe(
      false,
    );
    expect(
      c([{ ...slide, cta: { label: "x", href: "javascript:alert(1)" } }]),
    ).toBe(false);
    expect(c([slide], 16)).toBe(false);
  });
  it("product tabs need a real category id or null (= all)", () => {
    const t = (categoryId: unknown) =>
      blocksSchema.safeParse([
        {
          id: "t",
          type: "product_tabs",
          tabs: [{ label: "x", categoryId }],
        },
      ]).success;
    expect(t(null)).toBe(true);
    expect(t(uuid)).toBe(true);
    expect(t("rings")).toBe(false);
  });
  it("requires alt on images", () => {
    expect(
      blocksSchema.safeParse([
        { id: "x", type: "image", url: "/uploads/a.png", alt: " " },
      ]).success,
    ).toBe(false);
    expect(
      blocksSchema.safeParse([
        {
          id: "x",
          type: "gallery",
          images: [{ url: "/uploads/a.png", alt: "" }],
        },
      ]).success,
    ).toBe(false);
  });
  it("rejects javascript:/data: links and http images; unknown block types; extra html types", () => {
    const hero = (href: string) => [
      { id: "x", type: "hero", heading: "h", cta: { label: "l", href } },
    ];
    expect(blocksSchema.safeParse(hero("javascript:alert(1)")).success).toBe(
      false,
    );
    expect(blocksSchema.safeParse(hero("data:text/html,x")).success).toBe(
      false,
    );
    expect(blocksSchema.safeParse(hero("//evil.com")).success).toBe(false);
    expect(blocksSchema.safeParse(hero("https://ok.example")).success).toBe(
      true,
    );
    expect(
      blocksSchema.safeParse([
        { id: "x", type: "image", url: "http://x/a.png", alt: "a" },
      ]).success,
    ).toBe(false);
    expect(
      blocksSchema.safeParse([{ id: "x", type: "html", html: "<script>" }])
        .success,
    ).toBe(false);
  });
  it("validates whatsapp phone format", () => {
    expect(
      blocksSchema.safeParse([
        { id: "x", type: "cta_whatsapp", phone: "0501234567" },
      ]).success,
    ).toBe(false);
  });
});

describe("markdown", () => {
  it("parses headings (shifted to h2+), lists, bold, italic, links", () => {
    const ast = parseMarkdown(
      "# א\n\n- ב\n- **ג**\n\nשלום *עולם* [קישור](https://x.co)",
    );
    expect(ast[0]).toMatchObject({ t: "h", level: 2 });
    expect(ast[1]).toMatchObject({ t: "ul" });
    expect(ast[2]).toMatchObject({ t: "p" });
  });
  it("never emits raw HTML and drops unsafe link schemes", () => {
    const ast = parseMarkdown(
      "<script>alert(1)</script> [x](javascript:alert(1))",
    );
    const flat = JSON.stringify(ast);
    expect(flat).not.toContain('"t":"link"');
    expect(flat).toContain("<script>"); // kept only as literal text, rendered escaped by React
  });
});

describe("theme", () => {
  it("picks readable text on any background (>= 4.5:1)", () => {
    for (const bg of [
      "#777777",
      "#767676",
      "#ff0000",
      "#00ff00",
      "#0000ff",
      "#ffcc00",
      "#123456",
      "#ffffff",
      "#000000",
      "#808080",
    ]) {
      expect(contrastRatio(bg, readableOn(bg))).toBeGreaterThanOrEqual(4.5);
    }
  });
  it("falls back to defaults on invalid stored settings and exposes css vars", () => {
    const t = readTheme({ theme: { primaryColor: "red", font: "comic" } });
    expect(t.primaryColor).toBe("#1f2937");
    expect(themeCssVars(t)["--on-brand"]).toBe("#ffffff");
  });
  it("page background must stay light; motion defaults to off", () => {
    expect(readTheme({}).motion).toBe("none");
    expect(readTheme({}).backgroundColor).toBe("#ffffff");
    const cream = readTheme({
      theme: { backgroundColor: "#faf7f2", motion: "subtle" },
    });
    expect(cream.backgroundColor).toBe("#faf7f2");
    expect(themeCssVars(cream)["--page-bg"]).toBe("#faf7f2");
    // a dark background would make the body text unreadable: the whole theme falls back
    expect(readTheme({ theme: { backgroundColor: "#222222" } })).toEqual(
      readTheme({}),
    );
  });
});

describe("preview tokens", () => {
  const prev = process.env.AUTH_SECRET;
  process.env.AUTH_SECRET = "test-secret";
  const p = {
    storeId: uuid,
    kind: "page" as const,
    id: "00000000-0000-4000-8000-000000000002",
  };
  it("round-trips, expires, and rejects tampering", () => {
    const t = signPreviewToken(p, 60, 1_000_000);
    expect(verifyPreviewToken(t, 1_000_000)).toEqual(p);
    expect(verifyPreviewToken(t, 1_000_000 + 61_000)).toBeNull();
    expect(verifyPreviewToken(t.replace(/.$/, "x"), 1_000_000)).toBeNull();
    const [body] = t.split(".");
    expect(verifyPreviewToken(`${body}.AAAA`, 1_000_000)).toBeNull();
    expect(verifyPreviewToken("garbage", 1_000_000)).toBeNull();
  });
  process.env.AUTH_SECRET = prev;
});
