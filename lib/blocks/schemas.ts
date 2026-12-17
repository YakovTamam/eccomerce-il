import { z } from "zod";

/**
 * Single source of truth for page blocks (MVP_SPEC §6). Used for validation (dashboard,
 * MCP), rendering, and the MCP tool descriptions. There is NO free HTML anywhere.
 */

const id = z.string().min(1).max(64);

/** Only our own uploads or https images. */
export const imageUrl = z
  .string()
  .min(1)
  .max(2048)
  .refine(
    (u) => u.startsWith("/uploads/") || u.startsWith("https://"),
    "כתובת תמונה לא תקינה",
  );

/** Links: internal paths, https, tel:, mailto:. Never javascript:/data:. */
export const linkUrl = z
  .string()
  .trim()
  .max(2048)
  .refine(
    (u) => /^(\/(?!\/)|https:\/\/|tel:|mailto:)/.test(u),
    "קישור חייב להתחיל ב-/ או https:// או tel: או mailto:",
  );

const text = (max: number) => z.string().trim().max(max);
const altText = z
  .string()
  .trim()
  .min(1, "חובה להזין תיאור (alt) לתמונה")
  .max(200);

export const heroBlock = z.object({
  id,
  type: z.literal("hero"),
  heading: text(120).min(1, "נא להזין כותרת"),
  subheading: text(300).default(""),
  image: z.object({ url: imageUrl, alt: altText }).nullable().default(null),
  cta: z
    .object({ label: text(40).min(1), href: linkUrl })
    .nullable()
    .default(null),
});

export const richTextBlock = z.object({
  id,
  type: z.literal("rich_text"),
  markdown: z.string().max(20_000), // restricted markdown, rendered without HTML (see markdown.tsx)
});

export const imageBlock = z.object({
  id,
  type: z.literal("image"),
  url: imageUrl,
  alt: altText,
  caption: text(200).default(""),
});

export const galleryBlock = z.object({
  id,
  type: z.literal("gallery"),
  images: z
    .array(z.object({ url: imageUrl, alt: altText }))
    .min(1)
    .max(24),
});

export const productGridBlock = z.object({
  id,
  type: z.literal("product_grid"),
  heading: text(120).default(""),
  source: z.discriminatedUnion("by", [
    z.object({ by: z.literal("category"), categoryId: z.string().uuid() }),
    z.object({
      by: z.literal("products"),
      productIds: z.array(z.string().uuid()).min(1).max(24),
    }),
    z.object({ by: z.literal("all") }),
  ]),
  limit: z.number().int().min(1).max(24).default(8),
});

export const featuredProductBlock = z.object({
  id,
  type: z.literal("featured_product"),
  productId: z.string().uuid(),
});

export const bannerBlock = z.object({
  id,
  type: z.literal("banner"),
  text: text(200).min(1, "נא להזין טקסט"),
  cta: z
    .object({ label: text(40).min(1), href: linkUrl })
    .nullable()
    .default(null),
  endsAt: z.string().datetime().nullable().default(null), // optional countdown
});

export const testimonialsBlock = z.object({
  id,
  type: z.literal("testimonials"),
  items: z
    .array(z.object({ quote: text(500).min(1), author: text(80).min(1) }))
    .min(1)
    .max(12),
});

export const faqBlock = z.object({
  id,
  type: z.literal("faq"),
  items: z
    .array(z.object({ question: text(200).min(1), answer: text(2000).min(1) }))
    .min(1)
    .max(30),
});

export const ctaWhatsappBlock = z.object({
  id,
  type: z.literal("cta_whatsapp"),
  label: text(60).default("להזמנה בוואטסאפ"),
  phone: z
    .string()
    .regex(/^\+[1-9]\d{7,14}$/, "מספר בפורמט בינלאומי, למשל +972501234567"),
  message: text(300).default(""),
});

export const contactBlock = z.object({
  id,
  type: z.literal("contact"),
  heading: text(120).default("יצירת קשר"),
  phone: z
    .string()
    .regex(/^\+?[0-9\-\s]{6,20}$/)
    .nullable()
    .default(null),
  email: z.string().email().nullable().default(null),
  address: text(200).default(""),
  hours: text(300).default(""),
});

export const spacerBlock = z.object({
  id,
  type: z.literal("spacer"),
  size: z.enum(["sm", "md", "lg"]).default("md"),
});

const ctaSchema = z
  .object({ label: text(40).min(1), href: linkUrl })
  .nullable()
  .default(null);

/** Full-width rotating hero: 1–6 slides, each a background image with optional text + button. */
export const heroCarouselBlock = z.object({
  id,
  type: z.literal("hero_carousel"),
  slides: z
    .array(
      z.object({
        image: z.object({ url: imageUrl, alt: altText }),
        heading: text(120).default(""),
        subheading: text(300).default(""),
        cta: ctaSchema,
      }),
    )
    .min(1, "נא להוסיף לפחות שקופית אחת")
    .max(6, "עד 6 שקופיות"),
  /** Seconds per slide when auto-playing; 0 = no auto-play. */
  interval: z.number().int().min(0).max(15).default(6),
});

/** Products with tabs by category (categoryId null = all products). */
export const productTabsBlock = z.object({
  id,
  type: z.literal("product_tabs"),
  heading: text(120).default(""),
  tabs: z
    .array(
      z.object({
        label: text(40).min(1, "נא להזין שם ללשונית"),
        categoryId: z.string().uuid().nullable().default(null),
      }),
    )
    .min(1)
    .max(8, "עד 8 לשוניות"),
  limit: z.number().int().min(1).max(24).default(8),
});

/** Image tiles linking to categories or any page ("shop by category"). */
export const categoryTilesBlock = z.object({
  id,
  type: z.literal("category_tiles"),
  heading: text(120).default(""),
  items: z
    .array(
      z.object({
        label: text(40).min(1, "נא להזין כותרת"),
        href: linkUrl,
        image: z.object({ url: imageUrl, alt: altText }),
      }),
    )
    .min(1)
    .max(8),
});

/** Image beside text (brand story, about, process). */
export const imageTextBlock = z.object({
  id,
  type: z.literal("image_text"),
  eyebrow: text(60).default(""),
  heading: text(120).min(1, "נא להזין כותרת"),
  body: text(1500).default(""),
  image: z.object({ url: imageUrl, alt: altText }),
  imageSide: z.enum(["start", "end"]).default("start"),
  cta: ctaSchema,
});

export const FEATURE_ICONS = [
  "truck",
  "gift",
  "shield",
  "refresh",
  "chat",
  "sparkle",
  "card",
  "leaf",
] as const;
export const FEATURE_ICON_LABELS: Record<
  (typeof FEATURE_ICONS)[number],
  string
> = {
  truck: "משלוח",
  gift: "מתנה",
  shield: "אחריות",
  refresh: "החלפה",
  chat: "שירות",
  sparkle: "איכות",
  card: "תשלום",
  leaf: "טבע",
};

/** A short strip of selling points (shipping, warranty, returns...). */
export const featuresBlock = z.object({
  id,
  type: z.literal("features"),
  items: z
    .array(
      z.object({
        icon: z.enum(FEATURE_ICONS).default("sparkle"),
        title: text(60).min(1, "נא להזין כותרת"),
        text: text(160).default(""),
      }),
    )
    .min(1)
    .max(6),
});

const pictured = z.object({ url: imageUrl, alt: altText });

/**
 * Magazine-style opening: one large photo with a big headline over its quiet side (desktop) or
 * below it (phones). focalX keeps the subject in frame when the photo is cropped.
 */
export const editorialHeroBlock = z.object({
  id,
  type: z.literal("editorial_hero"),
  eyebrow: text(80).default(""),
  heading: text(80).min(1, "נא להזין כותרת"),
  subheading: text(240).default(""),
  image: pictured,
  /** Horizontal position of the subject in the photo, 0 (left) to 100 (right). */
  focalX: z.number().int().min(0).max(100).default(50),
  /** Text color over the photo on desktop: dark text for light photos, light text for dark ones. */
  textTone: z.enum(["dark", "light"]).default("light"),
  cta: ctaSchema,
  secondaryCta: ctaSchema,
});

/** One large typographic sentence (brand promise, values). */
export const statementBlock = z.object({
  id,
  type: z.literal("statement"),
  eyebrow: text(60).default(""),
  text: text(280).min(1, "נא להזין טקסט"),
  cta: ctaSchema,
});

/** A styled photo with numbered points on the products in it ("shop the look"). */
export const lookbookBlock = z.object({
  id,
  type: z.literal("lookbook"),
  eyebrow: text(60).default(""),
  heading: text(120).default(""),
  image: pictured,
  hotspots: z
    .array(
      z.object({
        productId: z.string().uuid(),
        /** position in the photo, % from the left / top edge */
        x: z.number().min(0).max(100),
        y: z.number().min(0).max(100),
      }),
    )
    .min(1, "נא לסמן לפחות מוצר אחד בתמונה")
    .max(8, "עד 8 מוצרים בתמונה"),
});

/** Asymmetric arrangement of 2–3 photos around a short text (brand story, process). */
export const mosaicBlock = z.object({
  id,
  type: z.literal("mosaic"),
  eyebrow: text(60).default(""),
  heading: text(120).min(1, "נא להזין כותרת"),
  body: text(1200).default(""),
  /** The first image is the large (portrait) one. */
  images: z.array(pictured).min(2, "נא להעלות 2–3 תמונות").max(3),
  cta: ctaSchema,
});

export const WEEKDAYS_HE = [
  "ראשון",
  "שני",
  "שלישי",
  "רביעי",
  "חמישי",
  "שישי",
  "שבת",
] as const;

/**
 * A weekly order deadline with a live countdown ("Friday challah orders close in 1 day 4 hours").
 * Repeats every week, Israel time; after the deadline it can show a "closed" note for a while.
 */
export const orderDeadlineBlock = z.object({
  id,
  type: z.literal("order_deadline"),
  eyebrow: text(60).default(""),
  heading: text(120).min(1, "נא להזין כותרת"),
  body: text(400).default(""),
  /** 0 = Sunday … 6 = Saturday */
  day: z.number().int().min(0).max(6),
  time: z
    .string()
    .trim()
    .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "שעה בפורמט 20:00"),
  /** Hours after the deadline to show `closedText` (e.g. until the bake is done); 0 = straight to next week. */
  closedHours: z.number().int().min(0).max(144).default(0),
  closedText: text(200).default(""),
  cta: ctaSchema,
});

/** How it's made, step by step: a time or number, a title, a line of text and an optional photo. */
export const processTimelineBlock = z.object({
  id,
  type: z.literal("process_timeline"),
  eyebrow: text(60).default(""),
  heading: text(120).min(1, "נא להזין כותרת"),
  intro: text(400).default(""),
  steps: z
    .array(
      z.object({
        /** "04:00", "שלב 1", "יום 2" */
        time: text(20).default(""),
        title: text(60).min(1, "נא להזין כותרת לשלב"),
        text: text(240).default(""),
        image: pictured.nullable().default(null),
      }),
    )
    .min(2, "לפחות 2 שלבים")
    .max(8, "עד 8 שלבים"),
});

/** One-time launch ("drop") countdown; after `at` it switches to the live state. */
export const dropCountdownBlock = z.object({
  id,
  type: z.literal("drop_countdown"),
  eyebrow: text(60).default(""),
  heading: text(120).min(1, "נא להזין כותרת"),
  body: text(400).default(""),
  /** Israel wall-clock time, as a datetime-local input gives it: 2027-01-12T20:00 */
  at: z
    .string()
    .trim()
    .regex(
      /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])T([01]\d|2[0-3]):[0-5]\d$/,
      "נא לבחור תאריך ושעה",
    ),
  liveHeading: text(120).default(""),
  liveBody: text(400).default(""),
  cta: ctaSchema,
});

/** A line of short phrases that slides across the screen (pausable; static under reduced motion). */
export const marqueeBlock = z.object({
  id,
  type: z.literal("marquee"),
  items: z
    .array(text(60).min(1, "נא להזין טקסט"))
    .min(1, "לפחות משפט אחד")
    .max(8, "עד 8 משפטים"),
  tone: z.enum(["brand", "dark", "light"]).default("brand"),
});

/** Big typographic list of past and coming collections; the photo shows on hover/focus. */
export const dropArchiveBlock = z.object({
  id,
  type: z.literal("drop_archive"),
  eyebrow: text(60).default(""),
  heading: text(120).default(""),
  items: z
    .array(
      z.object({
        number: text(12).default(""),
        title: text(60).min(1, "נא להזין שם"),
        date: text(30).default(""),
        /** e.g. SOLD OUT, באוויר, בקרוב */
        note: text(30).default(""),
        href: linkUrl.nullable().default(null),
        image: pictured.nullable().default(null),
      }),
    )
    .min(1)
    .max(12, "עד 12 שורות"),
});

/** "How it fits": real people with their height and the size they wear. */
export const fitGuideBlock = z.object({
  id,
  type: z.literal("fit_guide"),
  eyebrow: text(60).default(""),
  heading: text(120).min(1, "נא להזין כותרת"),
  intro: text(400).default(""),
  items: z
    .array(
      z.object({
        image: pictured,
        name: text(40).min(1, "נא להזין שם"),
        /** "1.82 מ׳" */
        height: text(20).default(""),
        size: text(20).min(1, "נא להזין מידה"),
        note: text(160).default(""),
        href: linkUrl.nullable().default(null),
      }),
    )
    .min(1)
    .max(6, "עד 6 אנשים"),
});

const hhmm = z
  .string()
  .trim()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "שעה בפורמט 10:00");

/** Visit the shop: photo, address, weekly opening hours (Israel time), and a WhatsApp booking button. */
export const storeVisitBlock = z.object({
  id,
  type: z.literal("store_visit"),
  eyebrow: text(60).default(""),
  heading: text(120).min(1, "נא להזין כותרת"),
  body: text(400).default(""),
  image: pictured,
  address: text(120).min(1, "נא להזין כתובת"),
  /** navigation link (Waze / Google Maps); empty = a Google Maps search for the address */
  mapUrl: linkUrl.nullable().default(null),
  /** index 0 = Sunday … 6 = Saturday; null = closed that day */
  hours: z
    .array(
      z
        .object({ open: hhmm, close: hhmm })
        .refine((h) => h.close > h.open, "שעת הסגירה חייבת להיות אחרי הפתיחה")
        .nullable(),
    )
    .length(7),
  note: text(160).default(""),
  whatsapp: z
    .object({
      label: text(60).min(1),
      phone: z
        .string()
        .regex(/^\+[1-9]\d{7,14}$/, "מספר בפורמט בינלאומי, למשל +972501234567"),
      message: text(300).default(""),
    })
    .nullable()
    .default(null),
});

export const blockSchema = z.discriminatedUnion("type", [
  storeVisitBlock,
  dropCountdownBlock,
  marqueeBlock,
  dropArchiveBlock,
  fitGuideBlock,
  orderDeadlineBlock,
  processTimelineBlock,
  heroBlock,
  editorialHeroBlock,
  statementBlock,
  lookbookBlock,
  mosaicBlock,
  heroCarouselBlock,
  productTabsBlock,
  categoryTilesBlock,
  imageTextBlock,
  featuresBlock,
  richTextBlock,
  imageBlock,
  galleryBlock,
  productGridBlock,
  featuredProductBlock,
  bannerBlock,
  testimonialsBlock,
  faqBlock,
  ctaWhatsappBlock,
  contactBlock,
  spacerBlock,
]);

export const blocksSchema = z.array(blockSchema).max(60, "עד 60 בלוקים בעמוד");

export type Block = z.infer<typeof blockSchema>;
export type BlockType = Block["type"];
export const BLOCK_TYPES = blockSchema.options.map(
  (o) => o.shape.type.value,
) as BlockType[];

export const BLOCK_LABELS: Record<BlockType, string> = {
  hero: "כותרת ראשית (Hero)",
  order_deadline: "ספירה לאחור להזמנות (כל שבוע)",
  process_timeline: "ציר זמן של התהליך",
  drop_countdown: "ספירה לאחור לדרופ / השקה (חד-פעמי)",
  marquee: "פס טקסט רץ",
  drop_archive: "ארכיון קולקציות (רשימה גדולה)",
  fit_guide: "איך זה יושב (גובה ומידה)",
  store_visit: "בואו לחנות (כתובת ושעות פתיחה)",
  editorial_hero: "פתיחה מגזינית (תמונה גדולה + כותרת ענקית)",
  statement: "משפט גדול (הצהרה / ערכים)",
  lookbook: "לוקבוק (תמונה עם מוצרים מסומנים)",
  mosaic: "מוזאיקת תמונות + טקסט",
  hero_carousel: "קרוסלה ראשית (תמונות מתחלפות)",
  product_tabs: "מוצרים עם לשוניות קטגוריה",
  category_tiles: "אריחי קטגוריות",
  image_text: "תמונה + טקסט (הסיפור שלנו)",
  features: "יתרונות (משלוח, אחריות...)",
  rich_text: "טקסט",
  image: "תמונה",
  gallery: "גלריה",
  product_grid: "רשת מוצרים",
  featured_product: "מוצר מומלץ",
  banner: "באנר / מבצע",
  testimonials: "המלצות",
  faq: "שאלות נפוצות",
  cta_whatsapp: "כפתור וואטסאפ",
  contact: "יצירת קשר",
  spacer: "רווח",
};

export const pageInputSchema = z.object({
  title: z.string().trim().min(1, "נא להזין שם עמוד").max(120),
  seo: z
    .object({
      title: z.string().trim().max(70).optional(),
      description: z.string().trim().max(200).optional(),
    })
    .default({}),
  blocks: blocksSchema,
});
export type PageInput = z.infer<typeof pageInputSchema>;

export const pageSlugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(
    /^[a-z0-9](?:[a-z0-9-]{0,58}[a-z0-9])?$/,
    "אותיות לטיניות קטנות, ספרות ומקף בלבד",
  );
