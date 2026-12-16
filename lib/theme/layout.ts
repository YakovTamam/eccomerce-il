import { z } from "zod";
import { linkUrl } from "@/lib/blocks/schemas";

/**
 * Store navigation as data (ADR 0030): header links, side menu and the mobile bottom bar.
 * Stored in stores.settings.layout, edited in the dashboard (design page) or by Claude over MCP
 * (as a "design" draft). Untrusted JSON: always re-validated on read with readLayout().
 */

export const NAV_ICONS = [
  "home",
  "grid",
  "cart",
  "menu",
  "tag",
  "heart",
  "chat",
  "phone",
  "info",
  "star",
] as const;
export type NavIcon = (typeof NAV_ICONS)[number];

export const NAV_ICON_LABELS: Record<NavIcon, string> = {
  home: "בית",
  grid: "קטגוריות",
  cart: "עגלה",
  menu: "תפריט",
  tag: "מבצע",
  heart: "מועדפים",
  chat: "צ׳אט",
  phone: "טלפון",
  info: "מידע",
  star: "כוכב",
};

const label = z.string().trim().min(1, "נא להזין תווית").max(40);
const icon = z.enum(NAV_ICONS).optional();

/** One navigation entry. Labels are optional where a sensible default exists. */
export const navItemSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("home"), label: label.optional(), icon }),
  z.object({
    kind: z.literal("category"),
    categoryId: z.string().uuid(),
    label: label.optional(), // default: the category name
    icon,
  }),
  /** Expands to every category, in their order. */
  z.object({ kind: z.literal("all_categories"), icon }),
  z.object({ kind: z.literal("link"), label, href: linkUrl, icon }),
  z.object({ kind: z.literal("cart"), label: label.optional(), icon }),
  /** Opens the side menu (useful in the bottom bar). */
  z.object({ kind: z.literal("menu"), label: label.optional(), icon }),
  z.object({
    kind: z.literal("whatsapp"),
    phone: z
      .string()
      .regex(/^\+[1-9]\d{7,14}$/, "מספר בפורמט בינלאומי, למשל +972501234567"),
    message: z.string().trim().max(300).optional(),
    label: label.optional(),
    icon,
  }),
]);
export type NavItem = z.infer<typeof navItemSchema>;

export const SOCIAL_NETWORKS = [
  "instagram",
  "facebook",
  "tiktok",
  "youtube",
  "whatsapp",
] as const;
export type SocialNetwork = (typeof SOCIAL_NETWORKS)[number];
export const SOCIAL_LABELS: Record<SocialNetwork, string> = {
  instagram: "אינסטגרם",
  facebook: "פייסבוק",
  tiktok: "טיקטוק",
  youtube: "יוטיוב",
  whatsapp: "וואטסאפ",
};

export const ANNOUNCEMENT_TONES = ["brand", "dark", "light"] as const;

/** Thin bar above the header ("free shipping over 300 ₪"). Off by default. */
export const announcementSchema = z
  .object({
    enabled: z.boolean().default(false),
    text: z.string().trim().max(120, "עד 120 תווים בפס ההודעה").default(""),
    /** Optional link at the end of the text. */
    link: z.object({ label, href: linkUrl }).nullable().default(null),
    tone: z.enum(ANNOUNCEMENT_TONES).default("brand"),
  })
  .refine((a) => !a.enabled || a.text.length > 0, {
    message: "נא לכתוב את טקסט ההודעה",
    path: ["text"],
  });

/** Optional free text; an empty string counts as "not set". */
const optText = (max: number) => z.string().trim().max(max).optional();

export const footerSchema = z.object({
  /** Short "about us" paragraph. */
  about: z.string().trim().max(400, "עד 400 תווים בטקסט האודות").default(""),
  /** Up to 3 link columns, each with a title. */
  columns: z
    .array(
      z.object({
        title: z.string().trim().min(1, "נא לתת כותרת לעמודה").max(40),
        items: z.array(navItemSchema).max(8),
      }),
    )
    .max(3, "עד 3 עמודות בפוטר")
    .default([]),
  contact: z
    .object({
      phone: optText(20).refine(
        (v) => !v || /^\+?[\d][\d\s-]{5,18}$/.test(v),
        "מספר טלפון לא תקין",
      ),
      email: optText(120).refine(
        (v) => !v || z.email().safeParse(v).success,
        "כתובת מייל לא תקינה",
      ),
      address: optText(200),
      hours: optText(300),
    })
    .default({}),
  social: z
    .array(
      z.object({
        network: z.enum(SOCIAL_NETWORKS),
        url: z
          .string()
          .trim()
          .max(500)
          .regex(/^https:\/\//, "קישור לרשת חברתית חייב להתחיל ב-https://"),
      }),
    )
    .max(6)
    .default([]),
});
export type StoreFooter = z.infer<typeof footerSchema>;

export const layoutSchema = z.object({
  announcement: announcementSchema.default({
    enabled: false,
    text: "",
    link: null,
    tone: "brand",
  }),
  header: z
    .object({
      /** ☰ button that opens the side menu */
      menuButton: z.boolean().default(true),
      /** Inline links on desktop. */
      links: z
        .array(navItemSchema)
        .max(8)
        .default([{ kind: "all_categories" }]),
    })
    .default({ menuButton: true, links: [{ kind: "all_categories" }] }),
  sideMenu: z
    .object({
      enabled: z.boolean().default(true),
      items: z
        .array(navItemSchema)
        .max(20)
        .default([
          { kind: "home" },
          { kind: "all_categories" },
          { kind: "cart", label: "עגלת קניות" },
        ]),
      /** Legal pages (accessibility statement, privacy, returns) at the bottom. */
      showLegal: z.boolean().default(true),
    })
    .default({
      enabled: true,
      items: [
        { kind: "home" },
        { kind: "all_categories" },
        { kind: "cart", label: "עגלת קניות" },
      ],
      showLegal: true,
    }),
  bottomBar: z
    .object({
      enabled: z.boolean().default(true),
      items: z
        .array(navItemSchema)
        .min(2, "בתפריט התחתון צריך לפחות 2 כפתורים")
        .max(5, "עד 5 כפתורים בתפריט התחתון")
        .default([
          { kind: "home" },
          { kind: "menu", label: "קטגוריות", icon: "grid" },
          { kind: "cart" },
        ]),
    })
    .default({
      enabled: true,
      items: [
        { kind: "home" },
        { kind: "menu", label: "קטגוריות", icon: "grid" },
        { kind: "cart" },
      ],
    }),
  /** Legal links (accessibility statement etc.) are always in the footer: required by law. */
  footer: footerSchema.default({
    about: "",
    columns: [],
    contact: {},
    social: [],
  }),
});
export type StoreLayout = z.infer<typeof layoutSchema>;

export const defaultLayout: StoreLayout = layoutSchema.parse({});

export function readLayout(settings: unknown): StoreLayout {
  const raw = (settings as { layout?: unknown } | null)?.layout;
  const parsed = layoutSchema.safeParse(raw ?? {});
  return parsed.success ? parsed.data : defaultLayout;
}

/** Category ids referenced anywhere in the layout (to check they exist). */
export function layoutCategoryIds(l: StoreLayout): string[] {
  return [
    ...l.header.links,
    ...l.sideMenu.items,
    ...l.bottomBar.items,
    ...l.footer.columns.flatMap((c) => c.items),
  ]
    .filter((i) => i.kind === "category")
    .map((i) => (i as { categoryId: string }).categoryId);
}

// ── resolving to concrete links ──────────────────────────────────────────────

export type ResolvedNav =
  | {
      type: "link";
      href: string;
      label: string;
      icon: NavIcon;
      external?: boolean;
    }
  | { type: "menu"; label: string; icon: NavIcon }
  | { type: "cart"; href: "/cart"; label: string; icon: NavIcon };

type Cat = { id: string; slug: string; name: string };

const DEFAULT_ICON: Record<NavItem["kind"], NavIcon> = {
  home: "home",
  category: "tag",
  all_categories: "grid",
  link: "info",
  cart: "cart",
  menu: "menu",
  whatsapp: "chat",
};

/** Turns stored items into links. Items pointing at deleted categories are dropped silently. */
export function resolveNav(items: NavItem[], cats: Cat[]): ResolvedNav[] {
  const out: ResolvedNav[] = [];
  for (const it of items) {
    const ic = it.icon ?? DEFAULT_ICON[it.kind];
    switch (it.kind) {
      case "home":
        out.push({
          type: "link",
          href: "/",
          label: it.label ?? "דף הבית",
          icon: ic,
        });
        break;
      case "category": {
        const c = cats.find((x) => x.id === it.categoryId);
        if (c)
          out.push({
            type: "link",
            href: `/category/${c.slug}`,
            label: it.label ?? c.name,
            icon: ic,
          });
        break;
      }
      case "all_categories":
        for (const c of cats)
          out.push({
            type: "link",
            href: `/category/${c.slug}`,
            label: c.name,
            icon: ic,
          });
        break;
      case "link":
        out.push({
          type: "link",
          href: it.href,
          label: it.label,
          icon: ic,
          external: it.href.startsWith("https://"),
        });
        break;
      case "cart":
        out.push({
          type: "cart",
          href: "/cart",
          label: it.label ?? "עגלה",
          icon: ic,
        });
        break;
      case "menu":
        out.push({ type: "menu", label: it.label ?? "תפריט", icon: ic });
        break;
      case "whatsapp": {
        const q = it.message ? `?text=${encodeURIComponent(it.message)}` : "";
        out.push({
          type: "link",
          href: `https://wa.me/${it.phone.replace(/\D/g, "")}${q}`,
          label: it.label ?? "וואטסאפ",
          icon: ic,
          external: true,
        });
        break;
      }
    }
  }
  return out;
}

/** Readable Hebrew lines describing a layout (draft summaries, MCP replies). */
export function describeLayout(l: StoreLayout, cats: Cat[]): string[] {
  const names = (items: NavItem[]) =>
    resolveNav(items, cats)
      .map((r) => r.label)
      .join(" · ") || "(ריק)";
  const a = l.announcement;
  const f = l.footer;
  const c = f.contact;
  const contact = [c.phone, c.email, c.address, c.hours && "שעות פתיחה"]
    .filter(Boolean)
    .join(" · ");
  const footer = [
    f.about && "טקסט אודות",
    ...f.columns.map((col) => `${col.title}: ${names(col.items)}`),
    contact && `פרטי קשר: ${contact}`,
    f.social.length > 0 &&
      `רשתות: ${f.social.map((s) => SOCIAL_LABELS[s.network]).join(", ")}`,
  ].filter(Boolean);
  return [
    a.enabled
      ? `פס הודעה עליון: ״${a.text}״${a.link ? ` (קישור: ${a.link.label})` : ""}`
      : "פס הודעה עליון: כבוי",
    `כותרת עליונה: ${names(l.header.links)}${l.header.menuButton ? " + כפתור ☰" : ""}`,
    l.sideMenu.enabled
      ? `תפריט צד: ${names(l.sideMenu.items)}${l.sideMenu.showLegal ? " + עמודי מידע משפטי" : ""}`
      : "תפריט צד: כבוי",
    l.bottomBar.enabled
      ? `תפריט תחתון (נייד): ${names(l.bottomBar.items)}`
      : "תפריט תחתון: כבוי",
    `פוטר: ${footer.length ? footer.join(" | ") : "בסיסי"} + עמודי מידע משפטי`,
  ];
}
