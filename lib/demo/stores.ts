import { readFile } from "node:fs/promises";
import path from "node:path";
import { eq } from "drizzle-orm";
import { pageInputSchema } from "@/lib/blocks/schemas";
import { createCategory, createProduct } from "@/lib/catalog/service";
import { productSchema } from "@/lib/catalog/schemas";
import type { Db } from "@/lib/db/client";
import { stores } from "@/lib/db/schema";
import { withStore } from "@/lib/db/with-store";
import { legalSettingsSchema } from "@/lib/legal/templates";
import { createPage, publishVersion, savePage } from "@/lib/pages/service";
import { saveImage, sniffImage } from "@/lib/storage/images";
import { createStoreForUser, findStoreIdByKey } from "@/lib/tenancy/stores";

/**
 * Complete example stores (products with images, categories, a published home page, shipping, agent and
 * legal settings). Used by `pnpm demo:store` and by the super-admin "example stores" button. Safe in
 * production: it only creates new stores and skips slugs that already exist.
 */
type V = { title: string; price: number; compareAt?: number; stock: number };
type P = {
  title: string;
  description: string;
  category: number;
  variants: V[];
};
export type DemoTemplate = {
  key: string;
  name: string;
  slug: string;
  image: { file: string; alt: string };
  categories: string[];
  products: P[];
  hero: { heading: string; subheading: string; cta: string };
  banner: string;
  reviews: { quote: string; author: string }[];
  faq: { question: string; answer: string }[];
  tone: string;
  hours: string;
  shipping: { pickup: string; flat: number; freeOver: number | null };
};

export const DEMO_TEMPLATES: DemoTemplate[] = [
  {
    key: "bakery",
    name: "מאפיית הכפר",
    slug: "kfar-bakery-demo",
    image: {
      file: "store-bakery.webp",
      alt: "קרואסונים ולחמי מחמצת טריים על קרש עץ",
    },
    categories: ["לחמים וחלות", "מתוקים"],
    products: [
      {
        title: "חלה לשבת",
        description: "חלה קלועה רכה, נאפית כל שישי בבוקר.",
        category: 0,
        variants: [
          { title: "רגיל", price: 2000, stock: 40 },
          { title: "גדולה", price: 3200, stock: 20 },
        ],
      },
      {
        title: "לחם מחמצת",
        description: "מחמצת טבעית, 24 שעות התפחה, קרום פריך.",
        category: 0,
        variants: [{ title: "רגיל", price: 2800, stock: 25 }],
      },
      {
        title: "קרואסון חמאה",
        description: "חמאה צרפתית, 27 שכבות.",
        category: 1,
        variants: [
          { title: "יחידה", price: 1200, stock: 60 },
          { title: "מארז 6", price: 6500, compareAt: 7200, stock: 15 },
        ],
      },
      {
        title: "עוגיות שוקולד צ׳יפס",
        description: "שקית 250 גרם.",
        category: 1,
        variants: [{ title: "רגיל", price: 3500, stock: 30 }],
      },
    ],
    hero: {
      heading: "לחם טרי, כל בוקר",
      subheading: "מאפייה שכונתית עם משלוחים ואיסוף עצמי.",
      cta: "להזמנה",
    },
    banner: "חלה לשבת: מזמינים עד חמישי ב-20:00",
    reviews: [
      { quote: "החלה הכי טובה בעיר.", author: "דנה, רמת גן" },
      { quote: "הזמנתי בוואטסאפ תוך דקה.", author: "יוסי, גבעתיים" },
    ],
    faq: [
      { question: "עד מתי מזמינים לשישי?", answer: "עד יום חמישי ב-20:00." },
      { question: "יש משלוחים?", answer: "כן, ומעל 250 ₪ המשלוח בחינם." },
    ],
    tone: "חם ומשפחתי",
    hours: "א׳–ה׳ 7:00–19:00, ו׳ 7:00–14:00",
    shipping: { pickup: "רחוב הכפר 1, תל אביב", flat: 3000, freeOver: 25000 },
  },
  {
    key: "boutique",
    name: "בוטיק נועה",
    slug: "noa-boutique-demo",
    image: {
      file: "store-boutique.webp",
      alt: "דוגמנית בשמלת ערב ורודה על רקע ורוד",
    },
    categories: ["שמלות", "אביזרים"],
    products: [
      {
        title: "שמלת ערב מגנטה",
        description: "שיפון רך, אורך מקסי. כביסה עדינה.",
        category: 0,
        variants: [
          { title: "S", price: 42000, stock: 4 },
          { title: "M", price: 42000, stock: 6 },
          { title: "L", price: 42000, stock: 3 },
        ],
      },
      {
        title: "שמלת קיץ קצרה",
        description: "כותנה נושמת, כתפיות מתכווננות.",
        category: 0,
        variants: [
          { title: "S", price: 19900, compareAt: 24900, stock: 8 },
          { title: "M", price: 19900, compareAt: 24900, stock: 10 },
        ],
      },
      {
        title: "תיק צד עור",
        description: "עור אמיתי, רצועה מתכווננת.",
        category: 1,
        variants: [{ title: "בורדו", price: 34900, stock: 5 }],
      },
      {
        title: "סניקרס לבנות",
        description: "סוליה נוחה ליום שלם.",
        category: 1,
        variants: [
          { title: "37", price: 29900, stock: 3 },
          { title: "38", price: 29900, stock: 4 },
          { title: "39", price: 29900, stock: 2 },
        ],
      },
    ],
    hero: {
      heading: "הקולקציה החדשה כאן",
      subheading: "אופנה נשית, משלוח חינם מעל 400 ₪ והחלפה בקלות.",
      cta: "לקולקציה",
    },
    banner: "סוף עונה: עד 20% הנחה על שמלות קיץ",
    reviews: [
      { quote: "השמלה הגיעה תוך יומיים ונראית מדהים.", author: "מיכל, חיפה" },
      { quote: "שירות אישי ומקצועי.", author: "רוני, תל אביב" },
    ],
    faq: [
      { question: "אפשר להחליף מידה?", answer: "כן, תוך 14 יום עם תווית." },
      { question: "כמה זמן לוקח משלוח?", answer: "2–4 ימי עסקים." },
    ],
    tone: "אלגנטי ואישי",
    hours: "א׳–ה׳ 10:00–20:00, ו׳ 9:30–14:00",
    shipping: {
      pickup: "שדרות רוטשילד 50, תל אביב",
      flat: 3500,
      freeOver: 40000,
    },
  },
  {
    key: "cosmetics",
    name: "קוסמטיקה גל",
    slug: "gal-cosmetics-demo",
    image: {
      file: "store-cosmetics.webp",
      alt: "בקבוקוני סרום וצנצנת קרם על אבן ורודה",
    },
    categories: ["טיפוח פנים", "איפור"],
    products: [
      {
        title: "סרום ויטמין C",
        description: "מבהיר ומאחיד גוון. 30 מ״ל.",
        category: 0,
        variants: [{ title: "30 מ״ל", price: 18900, stock: 20 }],
      },
      {
        title: "קרם לחות ליום",
        description: "לעור רגיל עד יבש, עם SPF 30.",
        category: 0,
        variants: [{ title: "50 מ״ל", price: 14900, stock: 25 }],
      },
      {
        title: "שפתון מט",
        description: "עמיד עד 8 שעות.",
        category: 1,
        variants: [
          { title: "ורוד עתיק", price: 8900, stock: 15 },
          { title: "אדום קלאסי", price: 8900, stock: 12 },
        ],
      },
      {
        title: "מארז טיפוח מתנה",
        description: "סרום, קרם וקרם עיניים באריזת מתנה.",
        category: 0,
        variants: [
          { title: "מארז", price: 39900, compareAt: 45900, stock: 10 },
        ],
      },
    ],
    hero: {
      heading: "זוהר טבעי, כל יום",
      subheading: "טיפוח פנים ואיפור במשלוח עד הבית.",
      cta: "למוצרים",
    },
    banner: "מארז המתנה במחיר מיוחד לחגים",
    reviews: [
      { quote: "הסרום שינה לי את העור.", author: "שירן, ראשון לציון" },
      { quote: "המלצה מדויקת בצ׳אט.", author: "אורית, נתניה" },
    ],
    faq: [
      { question: "המוצרים טבעוניים?", answer: "כן, ולא נוסו על בעלי חיים." },
      {
        question: "אפשר להחזיר מוצר שנפתח?",
        answer: "מטעמי היגיינה לא, אלא אם יש פגם.",
      },
    ],
    tone: "מקצועי וחם",
    hours: "א׳–ה׳ 9:00–18:00",
    shipping: {
      pickup: "רחוב הרצל 12, ראשון לציון",
      flat: 2500,
      freeOver: 30000,
    },
  },
  {
    key: "plants",
    name: "חנות הצמחים",
    slug: "green-house-demo",
    image: {
      file: "store-plants.webp",
      alt: "מונסטרה וצמחי בית בעציצים בחדר מואר",
    },
    categories: ["צמחי בית", "עציצים"],
    products: [
      {
        title: "מונסטרה דליסיוזה",
        description: "צמח בית קל לגידול, אוהב אור עקיף.",
        category: 0,
        variants: [
          { title: "קטנה", price: 8900, stock: 12 },
          { title: "גדולה", price: 18900, stock: 5 },
        ],
      },
      {
        title: "סנסווריה",
        description: "עמידה במיוחד, מתאימה למתחילים.",
        category: 0,
        variants: [{ title: "רגיל", price: 6900, stock: 20 }],
      },
      {
        title: "סוקולנט במארז",
        description: "שלושה סוקולנטים בעציצי קרמיקה.",
        category: 0,
        variants: [{ title: "מארז 3", price: 7900, stock: 15 }],
      },
      {
        title: "עציץ קרמיקה לבן",
        description: "קוטר 20 ס״מ, עם צלחת.",
        category: 1,
        variants: [{ title: "20 ס״מ", price: 5900, stock: 18 }],
      },
    ],
    hero: {
      heading: "להביא את הטבע הביתה",
      subheading: "צמחי בית בריאים, עם הוראות טיפול לכל צמח.",
      cta: "לצמחים",
    },
    banner: "קונים צמח + עציץ ומקבלים דשן מתנה",
    reviews: [
      { quote: "הצמחים הגיעו ארוזים מושלם.", author: "עמית, רחובות" },
      { quote: "קיבלתי הסבר מעולה איך לטפל.", author: "לילך, הוד השרון" },
    ],
    faq: [
      {
        question: "איך שולחים צמחים?",
        answer: "באריזה מיוחדת, תוך יום-יומיים.",
      },
      { question: "מה אם הצמח הגיע פגום?", answer: "שולחים תמונה ונחליף." },
    ],
    tone: "רגוע וידידותי",
    hours: "א׳–ו׳ 8:00–16:00",
    shipping: { pickup: "משתלת השרון, הוד השרון", flat: 4000, freeOver: 30000 },
  },
  {
    key: "coffee",
    name: "קפה הצפון",
    slug: "north-coffee-demo",
    image: {
      file: "store-coffee.webp",
      alt: "כוס לאטה ליד פולי קפה קלויים ושקית קפה",
    },
    categories: ["פולי קפה", "ציוד"],
    products: [
      {
        title: "פולי קפה קלייה בינונית",
        description: "ברזיל וקולומביה, תווים של שוקולד ואגוזים.",
        category: 0,
        variants: [
          { title: "250 גרם", price: 4500, stock: 40 },
          { title: "1 ק״ג", price: 15900, stock: 15 },
        ],
      },
      {
        title: "פולי קפה קלייה כהה",
        description: "לאספרסו עשיר.",
        category: 0,
        variants: [{ title: "250 גרם", price: 4800, stock: 35 }],
      },
      {
        title: "קומקום פור-אובר",
        description: "פלדת אל-חלד, זרבובית צוואר ברבור.",
        category: 1,
        variants: [
          { title: "1 ליטר", price: 21900, compareAt: 25900, stock: 6 },
        ],
      },
      {
        title: "מטחנת קפה ידנית",
        description: "להבי קרמיקה, כוונון דקות טחינה.",
        category: 1,
        variants: [{ title: "רגיל", price: 18900, stock: 8 }],
      },
    ],
    hero: {
      heading: "נקלה השבוע. מגיע אליך מחר.",
      subheading: "קלייה בכמויות קטנות בגליל.",
      cta: "לפולי הקפה",
    },
    banner: "מנוי חודשי: 10% הנחה על כל משלוח",
    reviews: [
      { quote: "הקפה הכי טרי שקניתי אונליין.", author: "גיל, קריית שמונה" },
      {
        quote: "שאלתי בצ׳אט איזו קלייה מתאימה לי וקיבלתי תשובה מעולה.",
        author: "נטע, חיפה",
      },
    ],
    faq: [
      {
        question: "מתי הקפה נקלה?",
        answer: "כל יום ראשון, ונשלח עד יום רביעי.",
      },
      { question: "אפשר לקבל טחון?", answer: "כן, כתבו בהערות להזמנה." },
    ],
    tone: "חובבי קפה, קליל",
    hours: "א׳–ה׳ 8:00–17:00",
    shipping: {
      pickup: "רחוב הגליל 3, קריית שמונה",
      flat: 2500,
      freeOver: 20000,
    },
  },
];

type ImageLoader = (file: string) => Promise<Uint8Array>;

/** Reads a bundled landing image from disk, or fetches it from the site when the disk copy is absent (serverless). */
export function imageLoader(origin?: string): ImageLoader {
  return async (file) => {
    try {
      return new Uint8Array(
        await readFile(path.join(process.cwd(), "public", "landing", file)),
      );
    } catch {
      if (!origin) throw new Error(`image ${file} not found`);
      const res = await fetch(`${origin}/landing/${file}`);
      if (!res.ok) throw new Error(`image ${file}: HTTP ${res.status}`);
      return new Uint8Array(await res.arrayBuffer());
    }
  };
}

export async function createDemoStore(
  ownerId: string,
  t: DemoTemplate,
  load: ImageLoader,
  o: { slug?: string; ownerEmail?: string; db?: Db } = {},
) {
  const slug = o.slug ?? t.slug;
  const { db } = o;
  const store = await createStoreForUser(
    ownerId,
    { name: `${t.name} (דוגמה)`, slug },
    db,
  );
  const storeId = store.id;
  const bytes = await load(t.image.file);
  const kind = sniffImage(bytes);
  if (!kind) throw new Error(`not an image: ${t.image.file}`);
  const img = { url: await saveImage(storeId, bytes, kind), alt: t.image.alt };

  const cats = [];
  for (const c of t.categories) cats.push(await createCategory(storeId, c, db));
  for (const p of t.products)
    await createProduct(
      storeId,
      productSchema.parse({
        title: p.title,
        descriptionMd: p.description,
        status: "active",
        categoryId: cats[p.category].id,
        images: [img],
        variants: p.variants.map((v) => ({
          title: v.title,
          priceAgorot: v.price,
          compareAtAgorot: v.compareAt ?? null,
          stockQty: v.stock,
        })),
      }),
      db,
    );

  const home = await createPage(
    storeId,
    { slug: "home", title: "דף הבית" },
    db,
  );
  const version = await savePage(
    storeId,
    home.id,
    pageInputSchema.parse({
      title: "דף הבית",
      blocks: [
        {
          id: "hero",
          type: "hero",
          heading: t.hero.heading,
          subheading: t.hero.subheading,
          image: img,
          cta: { label: t.hero.cta, href: `/category/${cats[0].slug}` },
        },
        {
          id: "grid",
          type: "product_grid",
          heading: "המוצרים שלנו",
          source: { by: "all" },
          limit: 8,
        },
        { id: "banner", type: "banner", text: t.banner, cta: null },
        { id: "reviews", type: "testimonials", items: t.reviews },
        { id: "faq", type: "faq", items: t.faq },
      ],
    }),
    "user",
    db,
  );
  await publishVersion(storeId, home.id, version.id, db);

  await withStore(
    storeId,
    async (tx) => {
      const [s] = await tx
        .select({ settings: stores.settings })
        .from(stores)
        .where(eq(stores.id, storeId));
      await tx
        .update(stores)
        .set({
          settings: {
            ...((s?.settings as Record<string, unknown>) ?? {}),
            shipping: {
              pickupEnabled: true,
              pickupAddress: t.shipping.pickup,
              deliveryEnabled: true,
              flatRateAgorot: t.shipping.flat,
              freeOverAgorot: t.shipping.freeOver,
            },
            ai: { tone: t.tone, hours: t.hours, policies: "" },
            legal: legalSettingsSchema.parse({
              businessName: `${t.name} (חנות דוגמה)`,
              email: o.ownerEmail ?? "",
              accessibilityContactName: "צוות החנות",
              accessibilityContactEmail: o.ownerEmail ?? "",
            }),
          },
        })
        .where(eq(stores.id, storeId));
    },
    db,
  );
  return { storeId, slug, name: store.name, products: t.products.length };
}

/** Creates every example store that does not exist yet. Returns what was created and what was skipped. */
export async function createAllDemoStores(
  ownerId: string,
  load: ImageLoader,
  o: { ownerEmail?: string; db?: Db } = {},
) {
  const created = [];
  const skipped = [];
  for (const t of DEMO_TEMPLATES) {
    if (await findStoreIdByKey(t.slug, o.db)) {
      skipped.push(t.slug);
      continue;
    }
    created.push(await createDemoStore(ownerId, t, load, o));
  }
  return { created, skipped };
}
