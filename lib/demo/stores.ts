import { readFile } from "node:fs/promises";
import path from "node:path";
import { eq } from "drizzle-orm";
import type { Hours } from "@/lib/blocks/hours";
import { FEATURE_ICONS, pageInputSchema } from "@/lib/blocks/schemas";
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
  /** public/demo/<image>.webp and its alt text */
  image: string;
  alt: string;
  variants: V[];
  /** optional second photo (worn / in use), shown on hover and in the gallery */
  worn?: { file: string; alt: string };
};
export type DemoTemplate = {
  key: string;
  name: string;
  slug: string;
  image: { file: string; alt: string };
  theme: {
    primaryColor: string;
    secondaryColor: string;
    font: "heebo" | "assistant" | "frank" | "karantina" | "bellefair";
    radius: "none" | "sm" | "md" | "lg";
    backgroundColor?: string;
    motion?: "none" | "subtle";
  };
  categories: string[];
  products: P[];
  hero: { heading: string; subheading: string; cta: string };
  banner: string;
  reviews: { quote: string; author: string }[];
  faq: { question: string; answer: string }[];
  tone: string;
  hours: string;
  shipping: { pickup: string; flat: number; freeOver: number | null };
  /** Richer home page (carousel, tabbed products, tiles, story, features) instead of the classic one. */
  /** Optional navigation / announcement / footer (stores.settings.layout). */
  layout?: Record<string, unknown>;
  home?: {
    slides: {
      file: string;
      alt: string;
      heading: string;
      subheading: string;
      cta: string;
      /** index into categories; null = all products (home) */
      category: number | null;
    }[];
    productsHeading: string;
    /** one tile per category, same order as `categories` */
    tiles: { heading: string; images: { file: string; alt: string }[] };
    story: {
      file: string;
      alt: string;
      eyebrow: string;
      heading: string;
      body: string;
    };
    features: {
      icon: (typeof FEATURE_ICONS)[number];
      title: string;
      text: string;
    }[];
    /** When set, the home uses the editorial layout instead of the carousel one. */
    editorial?: Editorial;
    /** Order-ahead home (bakery): hero → order countdown → products → night timeline → … */
    bakehouse?: Bakehouse;
    /** Drop-based home (streetwear): hero → marquee → next-drop countdown → products → fit → … */
    street?: Street;
    /** Evening boutique: hero → statement → products → tiles → alterations → reviews → visit the shop → FAQ */
    evening?: Evening;
  };
};

/** Worn photos for the jewelry products: public/demo/jewelry-worn-<name>.webp */
const WORN: Record<string, string> = {
  "ring-solitaire": "יד על צווארון חולצת פשתן, טבעת סוליטר דקה על הקמיצה",
  "ring-stack": "יד מחזיקה ספל קפה, שלוש טבעות זהב דקות על אצבע אחת",
  "ring-signet": "יד על הברך, טבעת חותם כסף רחבה על הזרת",
  "ring-green": "יד נוגעת בענף זית, טבעת זהב עם אבן ירוקה על האצבע",
  "necklace-disc": "צוואר בחולצת פשתן פתוחה עם שרשרת תליון מטבע זהב",
  "necklace-pearl": "צוואר בגופייה לבנה עם שרשרת זהב ופנינה אחת",
  "necklace-paperclip": "צווארון חולצה לבנה עם שרשרת חוליות כסף",
  "necklace-heart": "יד נוגעת בתליון לב זהב קטן על הצוואר",
  "earrings-huggie": "אוזן עם עגיל חישוק זהב עבה, שיער אסוף",
  "earrings-pearl": "אוזן עם עגיל פנינה צמוד, שיער קצר מאחורי האוזן",
  "earrings-drop": "אוזן עם עגיל טיפה מכסף מרוקע, שיער ארוך",
  "earrings-cuff": "אוזן עם עגיל קאף זהב כפול ועגיל נעץ קטן",
  "bracelet-chain": "יד על ספר פתוח, צמיד שרשרת זהב דק על פרק היד",
  "bracelet-cuff": "זרוע על משענת ספה, צמיד קשיח מכסף מוברש",
  "bracelet-tennis": "יד מחזיקה כוס יין לבן, צמיד טניס זהב נוצץ",
  "bracelet-pearl": "יד על קערת משמשים, צמיד פנינים על פרק היד",
};

const J = (
  title: string,
  image: string,
  alt: string,
  description: string,
  category: number,
  variants: V[],
): P => {
  const key = image.replace(/^jewelry-/, "");
  return {
    title,
    image,
    alt,
    description,
    category,
    variants,
    worn: WORN[key]
      ? { file: `jewelry-worn-${key}`, alt: WORN[key] }
      : undefined,
  };
};

/** Streetwear product: public/demo/street-<key>.webp plus a worn photo street-<key>-2.webp, sizes S–XXL. */
const S = (
  title: string,
  key: string,
  alt: string,
  wornAlt: string,
  description: string,
  category: number,
  price: number,
  sizes = ["S", "M", "L", "XL", "XXL"],
): P => ({
  title,
  image: `street-${key}`,
  alt,
  description,
  category,
  variants: sizes.map((t, i) => ({
    title: t,
    price,
    // a drop: middle sizes are the scarce ones
    stock: sizes.length === 1 ? 25 : [6, 3, 2, 4, 7][i % 5],
  })),
  worn: { file: `street-${key}-2`, alt: wornAlt },
});

/** Evening boutique product: public/demo/boutique-<key>.webp plus a worn photo boutique-<key>-2.webp. */
const E = (
  title: string,
  key: string,
  alt: string,
  wornAlt: string,
  description: string,
  category: number,
  price: number,
  sizes = ["XS", "S", "M", "L", "XL"],
): P => ({
  title,
  image: `boutique-${key}`,
  alt,
  description,
  category,
  variants: sizes.map((t, i) => ({
    title: t,
    price,
    // a boutique: a few pieces per size
    stock: sizes.length === 1 ? 12 : [2, 4, 5, 3, 1][i % 5],
  })),
  worn: { file: `boutique-${key}-2`, alt: wornAlt },
});

/** Bakery product: public/demo/bakery-<key>.webp plus an in-use photo bakery-<key>-2.webp. */
const B = (
  title: string,
  key: string,
  alt: string,
  inUseAlt: string,
  description: string,
  category: number,
  variants: V[],
): P => ({
  title,
  image: `bakery-${key}`,
  alt,
  description,
  category,
  variants,
  worn: { file: `bakery-${key}-2`, alt: inUseAlt },
});

export const DEMO_TEMPLATES: DemoTemplate[] = [
  {
    key: "jewelry",
    name: "נגה תכשיטים",
    slug: "noga-jewelry-demo",
    image: {
      file: "jewelry-hero-1",
      alt: "צוואר עם שלוש שרשראות זהב עדינות בשכבות, חולצת פשתן פתוחה",
    },
    theme: {
      primaryColor: "#2b2420",
      secondaryColor: "#ece3d7",
      backgroundColor: "#faf7f2",
      motion: "subtle",
      font: "frank",
      radius: "none",
    },
    categories: ["טבעות", "שרשראות", "עגילים", "צמידים"],
    layout: {
      announcement: {
        enabled: true,
        text: "משלוח חינם מעל 300 ₪ · אריזת מתנה על חשבוננו",
        link: null,
        tone: "brand",
      },
      footer: {
        about:
          "תכשיטים עדינים בעבודת יד, מסטודיו קטן בירושלים. כסף 925, זהב 14K וציפוי זהב עבה, בעיצובים שנשארים על הגוף כל יום.",
        columns: [
          { title: "קטגוריות", items: [{ kind: "all_categories" }] },
          {
            title: "שירות",
            items: [
              { kind: "link", label: "משלוחים והחזרות", href: "/returns" },
              { kind: "link", label: "הצהרת נגישות", href: "/accessibility" },
              { kind: "cart", label: "עגלת קניות" },
            ],
          },
        ],
        contact: {
          address: "רחוב שמאי 8, ירושלים (איסוף בתיאום מראש)",
          hours: "א׳–ה׳ 10:00–18:00",
        },
        social: [
          { network: "instagram", url: "https://instagram.com/" },
          { network: "facebook", url: "https://facebook.com/" },
        ],
      },
    },
    products: [
      J(
        "טבעת סוליטר עדינה",
        "jewelry-ring-solitaire",
        "טבעת זהב דקה עם יהלום קטן אחד",
        "זהב 14K ויהלום טבעי 0.05 קראט. נשלחת בקופסת מתנה עם תעודה.",
        0,
        [
          { title: "מידה 50", price: 189000, stock: 2 },
          { title: "מידה 52", price: 189000, stock: 3 },
          { title: "מידה 54", price: 189000, stock: 2 },
        ],
      ),
      J(
        "סט 3 טבעות שכבות",
        "jewelry-ring-stack",
        "שלוש טבעות זהב דקות זו על זו: חלקה, מנוקדת ושזורה",
        "שלוש טבעות דקות בציפוי זהב 14K על כסף 925. ללבוש יחד או כל אחת לחוד.",
        0,
        [
          { title: "מידה 50", price: 24900, compareAt: 31900, stock: 8 },
          { title: "מידה 52", price: 24900, compareAt: 31900, stock: 10 },
          { title: "מידה 54", price: 24900, compareAt: 31900, stock: 6 },
        ],
      ),
      J(
        "טבעת חותם כסף",
        "jewelry-ring-signet",
        "טבעת חותם רחבה מכסף בגימור מוברש",
        "כסף 925 בגימור מט. אפשר להוסיף חריטה של אות או תאריך.",
        0,
        [
          { title: "מידה 52", price: 34900, stock: 4 },
          { title: "מידה 56", price: 34900, stock: 5 },
          { title: "מידה 60", price: 34900, stock: 3 },
        ],
      ),
      J(
        "טבעת אבן ירוקה",
        "jewelry-ring-green",
        "טבעת זהב דקה עם אבן ירוקה אובלית קטנה",
        "אמרלד טבעי בשיבוץ פשוט על טבעת זהב 14K דקה.",
        0,
        [
          { title: "מידה 52", price: 129000, stock: 2 },
          { title: "מידה 54", price: 129000, stock: 1 },
        ],
      ),
      J(
        "שרשרת מטבע זהב",
        "jewelry-necklace-disc",
        "שרשרת זהב דקה עם תליון עיגול שטוח קטן",
        "ציפוי זהב 14K עבה. אורך 42 ס״מ עם הארכה ל-45. אפשר לחרוט אות על המטבע.",
        1,
        [{ title: "42–45 ס״מ", price: 22900, stock: 14 }],
      ),
      J(
        "שרשרת פנינה",
        "jewelry-necklace-pearl",
        "שרשרת זהב דקה עם פנינת מים מתוקים אחת",
        "פנינת מים מתוקים טבעית, כל אחת קצת שונה. ציפוי זהב 14K.",
        1,
        [{ title: "42 ס״מ", price: 26900, stock: 9 }],
      ),
      J(
        "שרשרת חוליות כסף",
        "jewelry-necklace-paperclip",
        "שרשרת כסף עם חוליות מלבניות מוארכות",
        "כסף 925, חוליות 'אטב'. נראית טוב לבד או עם שרשרת דקה.",
        1,
        [{ title: "45 ס״מ", price: 31900, stock: 7 }],
      ),
      J(
        "שרשרת לב קטן",
        "jewelry-necklace-heart",
        "שרשרת זהב דקה עם תליון לב זהב קטן",
        "זהב 14K מלא. מתנה קלאסית, נשלחת עטופה.",
        1,
        [{ title: "42 ס״מ", price: 98000, stock: 4 }],
      ),
      J(
        "עגילי חישוק עבים",
        "jewelry-earrings-huggie",
        "זוג עגילי חישוק זהב קטנים ועבים",
        "חישוק צמוד לאוזן, ציפוי זהב 14K על כסף 925. נוחים גם לשינה.",
        2,
        [{ title: "זוג", price: 19900, stock: 18 }],
      ),
      J(
        "עגילי פנינה צמודים",
        "jewelry-earrings-pearl",
        "זוג עגילי פנינה לבנים עגולים עם נעץ זהב",
        "פנינות מים מתוקים 7 מ״מ, נעץ זהב 14K.",
        2,
        [{ title: "זוג", price: 17900, stock: 12 }],
      ),
      J(
        "עגילי טיפה מרוקעים",
        "jewelry-earrings-drop",
        "זוג עגילי כסף תלויים בצורת טיפה עם מרקם מרוקע",
        "כסף 925 מרוקע ביד, כל זוג קצת שונה.",
        2,
        [{ title: "זוג", price: 23900, compareAt: 27900, stock: 6 }],
      ),
      J(
        "עגיל קאף כפול",
        "jewelry-earrings-cuff",
        "עגיל קאף זהב עם שתי טבעות דקות",
        "לא צריך חור. נלבש על הסחוס ונלחץ בעדינות.",
        2,
        [{ title: "יחידה", price: 12900, stock: 20 }],
      ),
      J(
        "צמיד שרשרת דק",
        "jewelry-bracelet-chain",
        "צמיד שרשרת זהב דק מאוד עם סוגר קטן",
        "ציפוי זהב 14K. אורך 16 ס״מ עם הארכה ל-19.",
        3,
        [{ title: "16–19 ס״מ", price: 15900, stock: 16 }],
      ),
      J(
        "צמיד קשיח כסף",
        "jewelry-bracelet-cuff",
        "צמיד כסף פתוח וקשיח בגימור מוברש",
        "כסף 925, מתכוונן מעט לפי היד.",
        3,
        [{ title: "רגיל", price: 39900, stock: 5 }],
      ),
      J(
        "צמיד טניס",
        "jewelry-bracelet-tennis",
        "צמיד זהב עדין עם שורת אבנים שקופות קטנות",
        "זירקונים בשיבוץ זהב 14K על כסף. סוגר בטיחות כפול.",
        3,
        [{ title: "17 ס״מ", price: 44900, stock: 4 }],
      ),
      J(
        "צמיד פנינים",
        "jewelry-bracelet-pearl",
        "צמיד פנינים לא אחידות עם כמה חרוזי זהב קטנים",
        "פנינות מים מתוקים על גומי עמיד, עם חרוזי ציפוי זהב.",
        3,
        [{ title: "רגיל", price: 18900, stock: 11 }],
      ),
    ],
    hero: {
      heading: "תכשיטים ליום־יום",
      subheading: "זהב וכסף בעבודת יד, בסטודיו קטן בירושלים.",
      cta: "לקולקציה",
    },
    banner: "משלוח חינם מעל 300 ₪",
    reviews: [],
    faq: [
      {
        question: "איך יודעים מה מידת הטבעת?",
        answer:
          "מודדים טבעת שכבר יושבת לכם טוב: הקוטר הפנימי במ״מ כפול 3.14 הוא המידה. אפשר גם לשאול אותנו בוואטסאפ.",
      },
      {
        question: "מה ההבדל בין זהב לציפוי זהב?",
        answer:
          "זהב 14K הוא זהב לאורך כל התכשיט. ציפוי הוא שכבת זהב עבה על כסף 925: מחיר נמוך יותר ועדיין לא משחיר.",
      },
      {
        question: "אפשר להחליף?",
        answer:
          "כן, תוך 14 יום מהקבלה, כשהתכשיט לא נלבש. עגילים לא מוחלפים מטעמי היגיינה.",
      },
    ],
    tone: "אישי, רגוע ומדויק",
    hours: "א׳–ה׳ 10:00–18:00",
    shipping: {
      pickup: "הסטודיו, רחוב שמאי 8, ירושלים",
      flat: 2900,
      freeOver: 30000,
    },
    home: {
      slides: [
        {
          file: "jewelry-hero-1",
          alt: "צוואר עם שלוש שרשראות זהב עדינות בשכבות, חולצת פשתן פתוחה",
          heading: "תכשיטים ליום־יום",
          subheading: "זהב וכסף בעבודת יד, בסטודיו קטן בירושלים.",
          cta: "לכל השרשראות",
          category: 1,
        },
        {
          file: "jewelry-hero-2",
          alt: "יד על מפת פשתן עם כמה טבעות זהב דקות, ספל קפה בצד",
          heading: "טבעות שלא מורידים",
          subheading: "שכבות דקות של זהב, למידות 48 עד 60.",
          cta: "לטבעות",
          category: 0,
        },
        {
          file: "jewelry-hero-3",
          alt: "אוזן עם עגיל חישוק זהב קטן ועגיל קאף, באור שמש",
          heading: "קטנים, ובדיוק במקום",
          subheading: "חישוקים, פנינים וקאפים בלי חור.",
          cta: "לעגילים",
          category: 2,
        },
      ],
      productsHeading: "המוצרים החמים",
      tiles: {
        heading: "לפי קטגוריה",
        images: [
          { file: "jewelry-tile-rings", alt: "יד עם טבעות זהב וטבעת חותם כסף" },
          { file: "jewelry-tile-necklaces", alt: "צוואר עם שרשרת פנינה עדינה" },
          {
            file: "jewelry-tile-earrings",
            alt: "אוזן עם עגיל פנינה וחישוק זהב",
          },
          {
            file: "jewelry-tile-bracelets",
            alt: "פרק יד עם צמיד שרשרת זהב וצמיד כסף",
          },
        ],
      },
      story: {
        file: "jewelry-story",
        alt: "ידיים של צורף משייפות טבעת זהב על שולחן עבודה מעץ",
        eyebrow: "הסטודיו",
        heading: "כל תכשיט עובר בידיים שלנו",
        body: "אנחנו סטודיו קטן בירושלים. מעצבים, יוצקים ומלטשים כל תכשיט כאן, ושולחים אותו אליכם ארוז ומוכן למתנה.\n\nבלי מחסנים ובלי מתווכים, ולכן גם המחיר הוגן.",
      },
      features: [
        {
          icon: "truck",
          title: "משלוח חינם מעל 300 ₪",
          text: "עד 3 ימי עסקים, או איסוף מהסטודיו",
        },
        {
          icon: "gift",
          title: "אריזת מתנה",
          text: "כל הזמנה מגיעה בקופסה עם כרטיס",
        },
        {
          icon: "shield",
          title: "שנה אחריות",
          text: "על הסוגרים, השיבוצים והציפוי",
        },
        {
          icon: "refresh",
          title: "החלפה תוך 14 יום",
          text: "פשוט כותבים לנו בוואטסאפ",
        },
      ],
      editorial: {
        hero: {
          file: "jewelry-ed-hero",
          alt: "אישה בחולצת פשתן ליד חלון, שרשראות זהב דקות בשכבות וטבעות על האצבעות",
          eyebrow: "סטודיו נגה · ירושלים",
          heading: "זהב שקט, ליום־יום",
          subheading:
            "תכשיטים עדינים בעבודת יד, שנשארים עלייך מהבוקר עד הלילה.",
          focalX: 15,
          tone: "dark",
          cta: { label: "לשרשראות", category: 1 },
          secondary: { label: "לטבעות", category: 0 },
        },
        statement: {
          eyebrow: "הסטודיו",
          text: "אנחנו מעצבים, יוצקים ומלטשים כל תכשיט בעצמנו, כדי שיחזיק שנים ולא עונה אחת.",
        },
        lookbook: {
          file: "jewelry-ed-stilllife",
          alt: "שולחן טרוורטין באור בוקר: קערית עם עגילי פנינה וחישוקים, שרשרת פנינה, צמיד פנינים ושלוש טבעות זהב",
          eyebrow: "לוקבוק",
          heading: "בוקר אחד, ארבעה תכשיטים",
          spots: [
            { product: 5, x: 53, y: 63 },
            { product: 9, x: 59, y: 21 },
            { product: 15, x: 82, y: 50 },
            { product: 1, x: 62, y: 78 },
          ],
        },
        mosaic: {
          eyebrow: "עבודת יד",
          heading: "כל תכשיט עובר בידיים שלנו",
          body: "אנחנו סטודיו קטן בירושלים. מעצבים, יוצקים ומלטשים כל תכשיט כאן, ושולחים אותו אליכם ארוז ומוכן למתנה.\n\nבלי מחסנים ובלי מתווכים, ולכן גם המחיר הוגן.",
          images: [
            {
              file: "jewelry-ed-back",
              alt: "גב וצוואר של אישה עם שיער אסוף, שרשרת זהב דקה ועגילי חישוק",
            },
            {
              file: "jewelry-macro-gold",
              alt: "תקריב של משטח זהב מרוקע ביד",
            },
            {
              file: "jewelry-macro-bench",
              alt: "אצבעות של צורף מחזיקות טבעת זהב מול שולחן העבודה",
            },
          ],
        },
      },
    },
  },
  {
    key: "bakery",
    name: "מאפיית הכפר",
    slug: "kfar-bakery-demo",
    image: {
      file: "bakery-hero",
      alt: "אופה מוציא מגש חלות קלועות מתנור אבן בשעת לילה",
    },
    theme: {
      primaryColor: "#3d2617",
      secondaryColor: "#efe2cc",
      backgroundColor: "#f7f1e6",
      motion: "subtle",
      font: "frank",
      radius: "sm",
    },
    categories: ["חלות", "לחמים", "מאפים", "עוגות ועוגיות"],
    layout: {
      announcement: {
        enabled: true,
        text: "חלות לשישי: מזמינים עד חמישי ב-20:00",
        link: null,
        tone: "dark",
      },
      footer: {
        about:
          "מאפייה שכונתית קטנה. לשים בלילה, אופים לפני הזריחה ופותחים את הדלת בשבע. בשישי אופים רק לפי הזמנה, כדי שלא יישאר לחם בסוף היום.",
        columns: [
          { title: "מה יש בתנור", items: [{ kind: "all_categories" }] },
          {
            title: "שירות",
            items: [
              { kind: "link", label: "משלוחים והחזרות", href: "/returns" },
              { kind: "link", label: "הצהרת נגישות", href: "/accessibility" },
              { kind: "cart", label: "עגלת קניות" },
            ],
          },
        ],
        contact: {
          address: "רחוב הכפר 1, תל אביב",
          hours: "א׳–ה׳ 7:00–19:00 · ו׳ 7:00–14:00",
        },
        social: [{ network: "instagram", url: "https://instagram.com/" }],
      },
    },
    products: [
      B(
        "חלה לשבת",
        "challah",
        "חלה קלועה בשש רצועות עם שומשום על קרש עץ מקומח",
        "ידיים קורעות חלה עם שומשום ליד שולחן שבת עם נרות דולקים",
        "חלה רכה בקליעת שש, עם ביצה ומעט דבש. נאפית בשישי לפנות בוקר.",
        0,
        [
          { title: "רגילה", price: 2200, stock: 60 },
          { title: "גדולה", price: 3400, stock: 30 },
        ],
      ),
      B(
        "חלה מתוקה עם צימוקים",
        "raisin-challah",
        "חלה עגולה בקליעה ספירלית עם צימוקים כהים",
        "פרוסת חלת צימוקים עבה עם חמאה ליד כוס תה",
        "חלה עגולה עם צימוקים ונגיעת קינמון. של ראש השנה, אבל אופים אותה כל שבוע.",
        0,
        [{ title: "יחידה", price: 2900, stock: 25 }],
      ),
      B(
        "חלת כוסמין מלאה",
        "spelt-challah",
        "חלה קלועה מקמח כוסמין מלא עם פתיתי שיבולת שועל",
        "חלת כוסמין פרוסה על מפת פשתן עם סכין לחם",
        "100% קמח כוסמין מלא, בלי סוכר לבן. קצת יותר דחוסה, הרבה יותר טעם.",
        0,
        [{ title: "יחידה", price: 2800, stock: 20 }],
      ),
      B(
        "כפרי מחמצת",
        "sourdough",
        "כיכר מחמצת עגולה עם קרום כהה ופס חיתוך מורם",
        "כיכר מחמצת חצויה על קרש עם פרוסות ובועות אוויר גדולות",
        "מחמצת טבעית, 36 שעות מהערבוב ועד התנור. קרום פריך ופנים לח.",
        1,
        [
          { title: "750 גרם", price: 3200, stock: 30 },
          { title: "1.2 ק״ג", price: 4600, stock: 12 },
        ],
      ),
      B(
        "באגט",
        "baguette",
        "שני באגטים ארוכים עם קרום זהוב סדוק על קרש עץ",
        "שני באגטים בולטים משקית נייר חומה ברחוב בבוקר",
        "קמח, מים, מלח ושמרים, והרבה סבלנות. הכי טוב באותו בוקר.",
        1,
        [
          { title: "יחידה", price: 1200, stock: 50 },
          { title: "זוג", price: 2200, stock: 25 },
        ],
      ),
      B(
        "שיפון כהה",
        "rye",
        "כיכר שיפון מלבנית כהה עם קימל, ופרוסה אחת נשענת עליה",
        "פרוסות שיפון עם חמאה וצנוניות על צלחת קרמיקה",
        "70% קמח שיפון מלא, מחמצת וקימל. נשמר טרי חמישה ימים.",
        1,
        [{ title: "יחידה", price: 3400, stock: 15 }],
      ),
      B(
        "לחם זיתים ורוזמרין",
        "olive-bread",
        "כיכר אובלית עם זיתים שחורים ורוזמרין בקרום",
        "חתיכות לחם זיתים קרועות ליד קערית שמן זית עם זעתר",
        "זיתי קלמטה שלמים ורוזמרין טרי מהגינה של השכנה.",
        1,
        [{ title: "יחידה", price: 3600, stock: 18 }],
      ),
      B(
        "קרואסון חמאה",
        "croissant",
        "שלושה קרואסונים זהובים ופריכים על נייר אפייה",
        "יד מחזיקה קרואסון קרוע לשניים ליד כוס קפה",
        "חמאה 82% ושלושה ימים של קיפולים. יוצא מהתנור בשבע.",
        2,
        [
          { title: "יחידה", price: 1400, stock: 60 },
          { title: "מארז 6", price: 7500, compareAt: 8400, stock: 15 },
        ],
      ),
      B(
        "בורקס גבינה",
        "burekas",
        "שורת בורקס משולשים עם שומשום על נייר אפייה",
        "בורקס גבינה פתוח בצלחת עם ביצה קשה, מלפפון חמוץ ועגבנייה מגוררת",
        "בצק עלים חמאה, גבינה בולגרית וקצת צפתית. במארז של 4.",
        2,
        [{ title: "מארז 4", price: 3200, stock: 30 }],
      ),
      B(
        "רוגלך שוקולד",
        "rugelach",
        "ערימת רוגלך שוקולד מבריקים מסירופ",
        "כמה רוגלך על צלחת קטנה ליד כוס קפה שחור",
        "בצק שמרים, שוקולד מריר וסירופ סוכר. קופסה של חצי קילו.",
        2,
        [{ title: "500 גרם", price: 4200, stock: 20 }],
      ),
      B(
        "שושנים קינמון",
        "cinnamon-rolls",
        "שישה שושני קינמון עם זיגוג במגש אמייל לבן",
        "ידיים מפרידות שושן קינמון חם עם זיגוג",
        "מגש של 6 שושנים עם קינמון, סוכר חום וזיגוג גבינה דק.",
        2,
        [{ title: "מגש 6", price: 6800, stock: 10 }],
      ),
      B(
        "עוגת שמרים שוקולד",
        "babka",
        "עוגת שמרים שוקולד קלועה עם פסים כהים",
        "פרוסה עבה של עוגת שמרים שוקולד על צלחת עם מזלג",
        "בבקה קלועה עם הרבה שוקולד, כמו שסבתא הייתה רוצה שתהיה.",
        3,
        [{ title: "יחידה", price: 5400, stock: 14 }],
      ),
      B(
        "עוגת תפוזים בשמן זית",
        "orange-cake",
        "עוגת בונדט תפוזים עם זיגוג סדוק על מעמד קרמיקה",
        "פרוסת עוגת תפוזים על צלחת ליד כוס קפה וקליפת תפוז",
        "תפוזים שלמים, שמן זית ושקדים. בלי חלב, נשארת לחה שבוע.",
        3,
        [{ title: "יחידה", price: 6200, stock: 8 }],
      ),
      B(
        "עוגיות שוקולד צ׳יפס",
        "cookies",
        "ערימה קטנה של עוגיות שוקולד צ׳יפס עם שוקולד נמס",
        "ידיים שוברות עוגיית שוקולד חמה מעל רשת צינון",
        "חמאה חומה, שוקולד מריר 70% ופתיתי מלח. שקית של 6.",
        3,
        [{ title: "שקית 6", price: 3600, stock: 30 }],
      ),
      B(
        "עוגיות טחינה",
        "tahini-cookies",
        "עוגיות טחינה עגולות עם סימני מזלג על נייר אפייה",
        "עוגיות טחינה על צלחת ליד כוס תה עם נענע",
        "טחינה גולמית, סוכר וקמח. מתפוררות בפה. קופסה של 300 גרם.",
        3,
        [{ title: "300 גרם", price: 2800, stock: 25 }],
      ),
    ],
    hero: {
      heading: "לחם טרי, כל בוקר",
      subheading: "מאפייה שכונתית עם משלוחים ואיסוף עצמי.",
      cta: "להזמנה",
    },
    banner: "חלה לשבת: מזמינים עד חמישי ב-20:00",
    reviews: [
      {
        quote:
          "כבר שנה שאני מזמינה חלות בהקלטה קולית מהאוטו, ובשישי הן מחכות לי בשקית עם השם שלי.",
        author: "מיכל, פלורנטין",
      },
      {
        quote:
          "המחמצת הכי טובה שאכלתי מחוץ לפריז. והבורקס של שישי? לא מגיע לצהריים.",
        author: "אורי, נווה צדק",
      },
      {
        quote:
          "הזמנתי עוגת תפוזים ליום הולדת דרך הוואטסאפ, קיבלתי אישור עם מחיר תוך דקה.",
        author: "רינת, יפו",
      },
    ],
    faq: [
      {
        question: "עד מתי מזמינים לשישי?",
        answer:
          "עד יום חמישי ב-20:00. אחרי זה אנחנו כבר לשים, ואת מה שנשאר אפשר לקנות בחנות עד שנגמר.",
      },
      {
        question: "אפשר להזמין בוואטסאפ?",
        answer:
          "כן, גם בכתב וגם בהקלטה קולית. העוזר שלנו חוזר אליכם עם סיכום ההזמנה והמחיר, ושולח קישור לתשלום.",
      },
      {
        question: "מתי מגיע המשלוח?",
        answer:
          "בשישי בין 7:00 ל-11:00, בתל אביב ויפו. מעל 250 ₪ המשלוח עלינו.",
      },
      {
        question: "יש לכם מוצרים בלי חלב?",
        answer:
          "החלות, הלחמים ועוגת התפוזים בלי חלב. הקרואסונים, הבורקס והעוגיות עם חמאה.",
      },
    ],
    tone: "חם, משפחתי ושכונתי",
    hours: "א׳–ה׳ 7:00–19:00, ו׳ 7:00–14:00",
    shipping: { pickup: "רחוב הכפר 1, תל אביב", flat: 3000, freeOver: 25000 },
    home: {
      slides: [],
      productsHeading: "מה יוצא מהתנור השבוע",
      tiles: {
        heading: "מה בא לכם?",
        images: [
          { file: "bakery-challah-2", alt: "ידיים קורעות חלה ליד שולחן שבת" },
          {
            file: "bakery-sourdough-2",
            alt: "כיכר מחמצת חצויה עם בועות אוויר גדולות",
          },
          {
            file: "bakery-croissant-2",
            alt: "קרואסון קרוע לשניים ליד כוס קפה",
          },
          { file: "bakery-cookies-2", alt: "עוגיית שוקולד חמה נשברת לשניים" },
        ],
      },
      story: {
        file: "bakery-story",
        alt: "דלפק עץ של מאפייה שכונתית עם סלי חלות ולחמים, ודלת פתוחה לרחוב",
        eyebrow: "השכונה",
        heading: "מאפייה של רחוב אחד",
        body: "אנחנו לא רשת ולא מפעל. תנור אבן אחד, שלושה אופים, ודלת שנפתחת לרחוב בשבע בבוקר.\n\nבשישי אנחנו אופים רק לפי הזמנה. ככה כל חלה מגיעה למישהו, ולא נזרק לחם בסוף היום.",
      },
      features: [
        {
          icon: "chat",
          title: "מזמינים בוואטסאפ",
          text: "בכתב או בהקלטה קולית, ומקבלים סיכום ומחיר תוך דקה",
        },
        {
          icon: "truck",
          title: "משלוח בשישי בבוקר",
          text: "בין 7:00 ל-11:00, חינם מעל 250 ₪",
        },
        {
          icon: "gift",
          title: "איסוף מהמאפייה",
          text: "השקית מחכה עם השם שלכם על הדלפק",
        },
        {
          icon: "leaf",
          title: "אופים לפי הזמנה",
          text: "בלי שאריות ובלי לחם של אתמול",
        },
      ],
      bakehouse: {
        hero: {
          file: "bakery-hero",
          alt: "אופה מוציא מגש חלות קלועות מתנור אבן בשעת לילה, אדים עולים מהתנור",
          eyebrow: "מאפיית הכפר · תל אביב",
          heading: "נאפה הלילה. אצלכם בבוקר.",
          subheading:
            "חלות, מחמצת ומאפים מתנור אבן אחד. מזמינים עד חמישי בערב, ובשישי זה מחכה לכם.",
          focalX: 25,
          tone: "light",
          cta: { label: "להזמנת חלות", category: 0 },
          secondary: { label: "ללחמים", category: 1 },
        },
        deadline: {
          eyebrow: "הזמנות לשישי",
          heading: "ההזמנות לשישי נסגרות בעוד",
          body: "בשישי אנחנו אופים רק לפי הזמנה. מזמינים עד חמישי בערב, ואוספים מהמאפייה או מקבלים עד הבית בשישי בבוקר.",
          day: 4,
          time: "20:00",
          closedHours: 16,
          closedText:
            "החלות של השבוע כבר בתנור. אפשר להזמין עכשיו לשישי הבא, או לקפוץ לחנות ולקחת ממה שנשאר.",
          cta: { label: "להזמין לשישי", category: 0 },
        },
        timeline: {
          eyebrow: "לילה אחד במאפייה",
          heading: "מהקמח ועד המדף, לפני שהעיר מתעוררת",
          intro:
            "כשאתם מזמינים חלה לשישי, זה מה שקורה לה בלילה שבין חמישי לשישי.",
          steps: [
            {
              time: "04:00",
              title: "לשים",
              text: "קמח, מים, ביצים ושמרים. עשרים דקות של לישה ביד, ואז הבצק נח.",
              file: "bakery-step-knead",
              alt: "ידיים מקומחות לשות גוש בצק גדול על שולחן עץ",
            },
            {
              time: "05:00",
              title: "קולעים",
              text: "כל חלה נקלעת ביד בשש רצועות. אף אחת לא יוצאת בדיוק כמו השנייה.",
              file: "bakery-step-braid",
              alt: "ידיים קולעות שש רצועות בצק על שולחן מקומח",
            },
            {
              time: "06:00",
              title: "לתנור",
              text: "תנור אבן, 25 דקות. הבית מתמלא בריח, והשכנים כבר יודעים.",
              file: "bakery-step-oven",
              alt: "כיכרות לחם נאפות בתוך תנור אבן בוער",
            },
            {
              time: "07:00",
              title: "על המדף",
              text: "הדלת נפתחת. ההזמנות שלכם כבר בשקיות, עם השם עליהן.",
              file: "bakery-step-shelf",
              alt: "מדפי עץ וסלים מלאים חלות ולחמים טריים בבוקר",
            },
          ],
        },
      },
    },
  },
  {
    key: "street",
    name: "דרום",
    slug: "darom-street-demo",
    image: {
      file: "street-hero",
      alt: "שלושה חברים בהודיז על גג בתל אביב בלילה, דודי שמש ברקע",
    },
    theme: {
      primaryColor: "#111111",
      secondaryColor: "#ff5b14",
      backgroundColor: "#e3e1dc",
      motion: "subtle",
      font: "karantina",
      radius: "none",
    },
    categories: ["הודיז", "טישרטים", "מכנסיים", "ג׳קטים", "אביזרים"],
    layout: {
      footer: {
        about:
          "מותג רחוב קטן מפלורנטין. מדפיסים מעט, מוכרים בדרופים, ולא מדפיסים שוב. כשנגמר, נגמר.",
        columns: [
          { title: "חנות", items: [{ kind: "all_categories" }] },
          {
            title: "עזרה",
            items: [
              { kind: "link", label: "משלוחים והחלפות", href: "/returns" },
              { kind: "link", label: "הצהרת נגישות", href: "/accessibility" },
              { kind: "cart", label: "עגלה" },
            ],
          },
        ],
        contact: {
          address: "פלורנטין, תל אביב (איסוף בתיאום)",
          hours: "א׳–ה׳ 12:00–20:00",
        },
        social: [
          { network: "instagram", url: "https://instagram.com/" },
          { network: "tiktok", url: "https://tiktok.com/" },
        ],
      },
    },
    products: [
      S(
        "הודי בטון",
        "hoodie-grey",
        "הודי אוברסייז אפור בטון בכביסת סטון תלוי על קיר בטון",
        "בחור עם תספורת קצרה בהודי אפור נשען על מעקה בחדר מדרגות של שיכון",
        "כותנה 480 גרם, גזרה רחבה וכתף נמוכה. כביסת סטון, כך שכל אחד יוצא קצת אחר.",
        0,
        29900,
      ),
      S(
        "הודי כתום זוהר",
        "hoodie-orange",
        "הודי אוברסייז כתום זוהר תלוי על קיר בטון",
        "בחורה עם שיער מתולתל בהודי כתום יושבת על ארגז מול תריס סגור",
        "אותה גזרה כבדה, בכתום של אפוד זוהר. רואים אותך מהצד השני של הרחוב.",
        0,
        29900,
      ),
      S(
        "זיפר הודי שחור",
        "hoodie-zip",
        "הודי רוכסן שחור עם רוכסן מתכת תלוי על קיר בטון",
        "בחור עם זקן בזיפר שחור פתוח קונה בפיצוציה בלילה",
        "רוכסן מתכת כפול, כיסים עמוקים. הדבר הראשון שלוקחים כשיוצאים בלילה.",
        0,
        34900,
      ),
      S(
        "טי עיגול",
        "tee-white",
        "טישרט אוברסייז בצבע שמנת עם עיגול כתום קטן על החזה",
        "בחורה עם שיער קצר בהיר בטישרט שמנת על גג עם דודי שמש",
        "כותנה 260 גרם, גזרה מרובעת. הדפס משי של עיגול כתום אחד, וזהו.",
        1,
        14900,
      ),
      S(
        "טי שחור כבד",
        "tee-black",
        "טישרט אוברסייז שחור כבד וחלק תלוי על קיר בטון",
        "בחור גבוה בטישרט שחור ומכנסי טרנינג יושב על מדרגות בכניסה לבניין",
        "הטישרט השחור שחיפשת: עבה, לא נמתח בכביסה ולא דוהה אחרי חודש.",
        1,
        12900,
      ),
      S(
        "לונג סליב פס",
        "longsleeve",
        "חולצה ארוכה אפורה עם פס כתום דק לאורך השרוולים",
        "בחור עם סקייטבורד בחולצה ארוכה אפורה ליד קיר בטון בלילה",
        "שרוול ארוך עם פס כתום דק. ללבוש לבד או מתחת לג׳קט.",
        1,
        17900,
      ),
      S(
        "קרגו זית",
        "cargo",
        "מכנסי קרגו רחבים בצבע זית עם כיסי צד גדולים",
        "בחורה במכנסי קרגו זית חוצה מעבר חצייה ריק בלילה",
        "גזרה רחבה, כיסי צד עמוקים ושרוך בקרסול. אפשר להדק ואפשר לתת להם ליפול.",
        2,
        32900,
      ),
      S(
        "מכנס עבודה שחור",
        "work-pants",
        "מכנסי עבודה שחורים רחבים עם טלאי כפול בברכיים",
        "בחור במכנסי עבודה שחורים יושב על קטנוע ברחוב צר בפלורנטין",
        "קנבס עבה עם ברך כפולה. נראים טוב יותר אחרי שנה מאשר ביום הראשון.",
        2,
        34900,
      ),
      S(
        "טרנינג בטון",
        "sweatpants",
        "מכנסי טרנינג אפורים רחבים עם גומי בקרסול",
        "בחורה בטרנינג אפור יושבת במרפסת ואוכלת גרעינים",
        "פליס כבד מבפנים, גזרה רחבה. לבית, לרחוב, ולטיסה של ארבע לפנות בוקר.",
        2,
        22900,
      ),
      S(
        "ג׳קט עבודה",
        "work-jacket",
        "ג׳קט עבודה מקנבס חום עם צווארון קורדרוי",
        "בחור עם שיער אסוף בג׳קט עבודה חום ליד גדר רשת",
        "קנבס דאק חום עם צווארון קורדרוי ובטנה משובצת. מתרכך איתך עם הזמן.",
        3,
        54900,
      ),
      S(
        "ווסט פוך",
        "vest",
        "ווסט פוך שחור מט תלוי על קיר בטון",
        "בחורה עם צמות בווסט פוך שחור מעל הודי כתום בחניון",
        "חם בלי שרוולים. מעל הודי בחורף, מעל טישרט בלילות של אביב.",
        3,
        39900,
      ),
      S(
        "ג׳קט רוח",
        "windbreaker",
        "ג׳קט רוח שחור עם כתפיים כתומות",
        "בחור בג׳קט רוח שחור וכתום בטיילת ליד הים בלילה",
        "ניילון קל, עומד ברוח של הטיילת. מתקפל לתוך הכיס של עצמו.",
        3,
        37900,
      ),
      S(
        "כובע שחור",
        "cap",
        "כובע מצחייה שחור מבד, צילום מלמעלה על רצפת בטון",
        "בחור בכובע מצחייה שחור והודי אפור בסמטה",
        "שש פאנלים, כותנה שטופה, רצועה מתכווננת. בלי לוגו, בכוונה.",
        4,
        11900,
        ["מידה אחת"],
      ),
      S(
        "כובע גרב כתום",
        "beanie",
        "כובע גרב סרוג בכתום זוהר על רצפת בטון",
        "בחורה עם נמשים בכובע גרב כתום צוחקת בתחנת אוטובוס",
        "סריגה עבה עם קיפול. הדבר הכי כתום בארון שלך.",
        4,
        8900,
        ["מידה אחת"],
      ),
      S(
        "תיק צד",
        "bag",
        "תיק צד קטן מניילון ריפסטופ שחור על רצפת בטון",
        "אדם עם תיק צד שחור קטן על החזה מעל הודי אפור",
        "ניילון ריפסטופ, רצועה עם אבזם. נכנסים טלפון, ארנק, מפתחות ומצית.",
        4,
        15900,
        ["מידה אחת"],
      ),
    ],
    hero: {
      heading: "בגדים לשעות הקטנות",
      subheading: "מותג רחוב מפלורנטין, בדרופים.",
      cta: "לדרופ",
    },
    banner: "DROP 05 באוויר. כשנגמר, נגמר.",
    reviews: [],
    faq: [
      {
        question: "איזו מידה לקחת?",
        answer:
          "כל הגזרות שלנו רחבות. אם אתם בין שתי מידות, קחו את הקטנה. יש גם 'איך זה יושב' בדף הבית, ואפשר לשאול אותנו בוואטסאפ.",
      },
      {
        question: "יהיה עוד מהפריט שנגמר?",
        answer:
          "לא. כל דרופ מודפס פעם אחת. מה שנגמר עובר לארכיון, ומה שיבוא הוא כבר משהו אחר.",
      },
      {
        question: "אפשר להחליף מידה?",
        answer:
          "כן, תוך 14 יום, כשהפריט לא נלבש ועם התווית. ההחלפה הראשונה עלינו.",
      },
      {
        question: "מתי מגיע המשלוח?",
        answer: "2–4 ימי עסקים. בתל אביב אפשר לאסוף מפלורנטין בתיאום.",
      },
    ],
    tone: "ישיר, קליל, בגובה העיניים",
    hours: "א׳–ה׳ 12:00–20:00",
    shipping: {
      pickup: "פלורנטין, תל אביב (בתיאום)",
      flat: 2900,
      freeOver: 30000,
    },
    home: {
      slides: [],
      productsHeading: "DROP 05: מה בפנים",
      tiles: {
        heading: "לפי פריט",
        images: [
          { file: "street-hoodie-grey-2", alt: "בחור בהודי אפור בחדר מדרגות" },
          { file: "street-tee-white-2", alt: "בחורה בטישרט שמנת על גג" },
          { file: "street-cargo-2", alt: "בחורה במכנסי קרגו חוצה כביש" },
          { file: "street-work-jacket-2", alt: "בחור בג׳קט עבודה חום ליד גדר" },
        ],
      },
      story: {
        file: "street-hero",
        alt: "שלושה חברים על גג בלילה",
        eyebrow: "",
        heading: "",
        body: "",
      },
      features: [
        {
          icon: "truck",
          title: "משלוח חינם מעל 300 ₪",
          text: "2–4 ימי עסקים, או איסוף מפלורנטין",
        },
        {
          icon: "refresh",
          title: "החלפת מידה עלינו",
          text: "תוך 14 יום, ההחלפה הראשונה בחינם",
        },
        {
          icon: "chat",
          title: "לא בטוחים במידה?",
          text: "שולחים גובה בוואטסאפ ומקבלים תשובה",
        },
        {
          icon: "sparkle",
          title: "כמות מוגבלת",
          text: "כל דרופ מודפס פעם אחת",
        },
      ],
      street: {
        hero: {
          file: "street-hero",
          alt: "שלושה חברים בהודי אפור, הודי כתום וג׳קט שחור על גג בתל אביב בלילה, דודי שמש ואנטנות מאחוריהם",
          eyebrow: "DROP 05 · פלורנטין",
          heading: "בגדים לשעות הקטנות",
          subheading:
            "הודיז כבדים, קרגו וג׳קטים של עבודה. מדפיסים מעט, מוכרים בדרופים, ולא מדפיסים שוב.",
          focalX: 20,
          tone: "light",
          cta: { label: "לדרופ הנוכחי", category: 0 },
          secondary: { label: "ג׳קטים", category: 3 },
        },
        marquee: [
          "DROP 05 באוויר",
          "כמות מוגבלת",
          "כשנגמר, נגמר",
          "משלוח חינם מעל 300 ₪",
          "מודפס בתל אביב",
        ],
        drop: {
          eyebrow: "DROP 06",
          heading: "הדרופ הבא עולה בעוד",
          body: "שנים עשר פריטים, כמות קטנה מכל אחד. מי שכותב לנו בוואטסאפ 'דרופ' מקבל קישור עשר דקות לפני כולם.",
          liveHeading: "DROP 06 באוויר",
          liveBody: "מהר, לפני שנגמרות המידות.",
          daysAhead: 9,
          cta: { label: "בינתיים, DROP 05", category: 0 },
        },
        fit: {
          eyebrow: "מידות",
          heading: "איך זה יושב",
          intro:
            "כל הגזרות שלנו רחבות. אם אתם בין שתי מידות, קחו את הקטנה. ככה זה נראה על אנשים, לא על קולב.",
          items: [
            {
              file: "street-hoodie-grey-2",
              alt: "עומר בהודי בטון אפור, נשען על מעקה",
              name: "עומר",
              height: "1.80 מ׳",
              size: "L",
              note: "המידה הרגילה שלו. רחב בכתפיים, כמו שצריך.",
            },
            {
              file: "street-hoodie-orange-2",
              alt: "נועה בהודי כתום יושבת על ארגז",
              name: "נועה",
              height: "1.64 מ׳",
              size: "M",
              note: "לוקחת M בשביל אוברסייז אמיתי.",
            },
            {
              file: "street-tee-black-2",
              alt: "איתי בטישרט שחור כבד יושב על מדרגות",
              name: "איתי",
              height: "1.88 מ׳",
              size: "XXL",
              note: "גבוה ורחב, ה-XXL יושב ישר ולא מתארך.",
            },
            {
              file: "street-cargo-2",
              alt: "מאיה במכנסי קרגו זית חוצה כביש",
              name: "מאיה",
              height: "1.70 מ׳",
              size: "S",
              note: "S בקרגו, עם השרוך מהודק בקרסול.",
            },
          ],
        },
        archive: {
          eyebrow: "ארכיון",
          heading: "כל הדרופים",
          items: [
            { number: "06", title: "עוד לא אומרים", date: "", note: "בקרוב" },
            {
              number: "05",
              title: "שעות קטנות",
              date: "12.2026",
              note: "באוויר",
              category: 0,
              file: "street-hoodie-orange-2",
              alt: "הודי כתום מהדרופ הנוכחי",
            },
            {
              number: "04",
              title: "פלורנטין",
              date: "09.2026",
              note: "SOLD OUT",
              file: "street-drop-04",
              alt: "בחור בג׳קט עבודה חום על סקייטבורד ברחוב בפלורנטין",
            },
            {
              number: "03",
              title: "חדר מדרגות",
              date: "06.2026",
              note: "SOLD OUT",
              file: "street-drop-01",
              alt: "שתי חברות בהודיז יושבות בחדר מדרגות עם אור פלורסנט",
            },
            {
              number: "02",
              title: "תריסים",
              date: "03.2026",
              note: "SOLD OUT",
              file: "street-drop-02",
              alt: "בחורה בווסט שחור נשענת על תריס סגור",
            },
            { number: "01", title: "המחסן", date: "12.2025", note: "SOLD OUT" },
          ],
        },
      },
    },
  },
  {
    key: "boutique",
    name: "בוטיק נועה",
    slug: "noa-boutique-demo",
    image: {
      file: "boutique-hero",
      alt: "אישה בשמלת סאטן בורדו ארוכה ליד וילון קטיפה שחור, באור צד חם",
    },
    theme: {
      primaryColor: "#4a1020",
      secondaryColor: "#e8d8bc",
      backgroundColor: "#f6f1ec",
      motion: "subtle",
      font: "bellefair",
      radius: "none",
    },
    categories: ["שמלות ערב", "קוקטייל", "חליפות וסטים", "אביזרי ערב"],
    layout: {
      announcement: {
        enabled: true,
        text: "מדידה בבוטיק או החלפה חינם בבית · התאמות תפירה עלינו",
        link: null,
        tone: "brand",
      },
      footer: {
        about:
          "בוטיק ערב קטן בשדרות רוטשילד. שמלות, חליפות וסטים לאירועים, בכמה יחידות מכל דגם, והתאמה אחרונה אצל התופרת שלנו.",
        columns: [
          { title: "הבוטיק", items: [{ kind: "all_categories" }] },
          {
            title: "עזרה",
            items: [
              { kind: "link", label: "משלוחים והחלפות", href: "/returns" },
              { kind: "link", label: "הצהרת נגישות", href: "/accessibility" },
              { kind: "cart", label: "עגלה" },
            ],
          },
        ],
        contact: {
          address: "שדרות רוטשילד 50, תל אביב",
          hours: "א׳–ה׳ 10:00–20:00, ו׳ 9:30–14:00",
        },
        social: [{ network: "instagram", url: "https://instagram.com/" }],
      },
    },
    products: [
      E(
        "שמלת ערב לילה",
        "gown-wine",
        "שמלת ערב ארוכה מסאטן משי בורדו בגזרה אלכסונית, על בובת תופרת",
        "אישה עם שיער כהה אסוף בשמלת סאטן בורדו ארוכה, יד על המותן, ליד וילון קטיפה",
        "סאטן משי בגזרה אלכסונית שנופלת על הגוף, צווארון מפל וכתפיות דקות. אורך עד הרצפה.",
        0,
        129000,
      ),
      E(
        "שמלת פאייטים חצות",
        "gown-sequin",
        "שמלת ערב ארוכה שחורה מפאייטים עם שרוולים ארוכים וצווארון גבוה, על בובת תופרת",
        "אישה עם שיער קצר טבעי ועגילי חישוק בשמלת פאייטים שחורה ארוכה, הולכת לעבר המצלמה",
        "פאייטים שחורים על בטנה רכה, שרוול ארוך וצווארון גבוה. מנצנצת בכל צעד, בלי לנסות יותר מדי.",
        0,
        149000,
      ),
      E(
        "שמלת שיפון יערה",
        "gown-emerald",
        "שמלת ערב ארוכה משיפון ירוק אמרלד עם כתף אחת, על בובת תופרת",
        "אישה ג׳ינג׳ית עם נמשים בשמלת שיפון ירוקה עם כתף אחת, החצאית זזה",
        "שיפון אמרלד עם כתף אחת וקפלים רכים במותן. קלה, זורמת, ונושמת גם בחתונת קיץ.",
        0,
        119000,
      ),
      E(
        "שמלת קורסט אור",
        "gown-champagne",
        "שמלת ערב סטרפלס בצבע שמפניה עם מחוך סאטן וחצאית טול מלאה, על בובת תופרת",
        "אישה עם שיער כהה ארוך בשמלת קורסט שמפניה, יושבת על משענת כורסת קטיפה",
        "מחוך סאטן עם עצמות וחצאית טול מלאה עד הרצפה. לערב שבו את מרכז התמונה.",
        0,
        169000,
      ),
      E(
        "שמלת קטיפה טל",
        "midi-velvet",
        "שמלת מידי מקטיפה שחורה עם צווארון מרובע ושרוולים נפוחים קצרים, על בובת תופרת",
        "אישה עם שיער כסוף קצר ושפתון אדום בשמלת קטיפה שחורה, מחזיקה כוס יין מבעבע",
        "קטיפה שחורה, צווארון מרובע ושרוול נפוח קצר. מתאימה לבר מצווה כמו לארוחה חגיגית.",
        1,
        79000,
      ),
      E(
        "שמלת סאטן נוגה",
        "mini-pink",
        "שמלת מיני מסאטן ורוד פודרה עם פפיון גדול בגב, על בובת תופרת",
        "צעירה עם שיער מתולתל בשמלת מיני ורודה, מסתכלת מעבר לכתף, פפיון סאטן בגב",
        "סאטן ורוד פודרה עם פפיון גדול בגב וכתפיות דקות. קצרה, חגיגית, ונוחה לרקוד בה.",
        1,
        69000,
      ),
      E(
        "שמלת פליסה ים",
        "midi-navy",
        "שמלת מידי משיפון פליסה כחול כהה עם שרוולי שכמייה וחגורה דקה, על בובת תופרת",
        "אישה עם שיער ערמוני בשמלת פליסה כחולה, השרוולים מתרוממים כשהיא מסתובבת",
        "שיפון פליסה בכחול לילה עם שרוולי שכמייה וחגורה דקה. מחמיאה, ולא צריך לחשוב מה ללבוש איתה.",
        1,
        74000,
      ),
      E(
        "שמלת זהב שקיעה",
        "midi-gold",
        "שמלת מידי מבד מתכתי בצבע זהב עתיק עם פליסה דקה, צווארון וי ושרוולים ארוכים, על בובת תופרת",
        "אישה עם שיער שחור מתולתל ארוך בשמלת פליסה זהב, נשענת על קיר כהה",
        "למה מתכתי בפליסה דקה, צווארון וי ושרוול ארוך. זהב רך, לא נוצץ מדי.",
        1,
        89000,
      ),
      E(
        "חליפת טוקסידו",
        "tuxedo",
        "חליפת טוקסידו נשית שחורה עם דשי סאטן ומכנסיים רחבים עם פס סאטן, על בובת תופרת",
        "אישה עם קוקו נמוך וחלק בחליפת טוקסידו שחורה, ידיים בכיסים",
        "ז׳קט בכפתור אחד עם דשי סאטן, ומכנס רחב וגבוה עם פס סאטן בצד. נמכרים יחד.",
        2,
        99000,
      ),
      E(
        "סט קורסט לבנה",
        "corset-set",
        "סט ערב בצבע שמנת: טופ קורסט מסאטן ומכנסיים רחבים זורמים, על בובת תופרת",
        "אישה בלונדינית עם פקעת רכה בסט קורסט ומכנסיים רחבים בשמנת, באמצע צעד",
        "טופ קורסט מסאטן ומכנס רחב וזורם באותו גוון. לחינה, לחתונה בגן, או לכל מי שלא בא לה שמלה.",
        2,
        84000,
      ),
      E(
        "אוברול שכמייה יין",
        "jumpsuit",
        "אוברול ערב מקרפ בורדו עם מכנסיים רחבים ושכמיית שיפון שקופה, על בובת תופרת",
        "אישה גבוהה עם תספורת קצרה כהה באוברול בורדו, השכמייה עפה מאחוריה",
        "קרפ בורדו עם מכנס רחב ושכמיית שיפון שיורדת מהכתפיים. דרמה, עם כיסים.",
        2,
        89000,
      ),
      E(
        "קלאץ׳ פנינים",
        "clutch",
        "תיק קלאץ׳ קטן מסאטן שחור עם ידית מעוגלת מפנינים, על במה עגולה",
        "יד עם לק אדום מחזיקה קלאץ׳ סאטן שחור עם ידית פנינים, על רקע שמלת קטיפה",
        "סאטן שחור וידית פנינים. נכנסים טלפון, שפתון ומפתח, וזה כל מה שצריך בערב.",
        3,
        32000,
        ["מידה אחת"],
      ),
      E(
        "סנדלי עקב זהב",
        "sandals",
        "זוג סנדלי עקב דק בעור זהב עתיק עם רצועות דקות, על במה עגולה",
        "רגליים בסנדלי עקב זהב יורדות במדרגת שיש כהה, שולי שמלת שיפון ירוקה מורמים",
        "עור בצבע זהב עתיק, רצועות דקות ועקב 8 ס״מ עם ריפוד בכף הרגל.",
        3,
        49000,
        ["36", "37", "38", "39", "40"],
      ),
      E(
        "עגילי שנדליר",
        "earrings",
        "זוג עגילי שנדליר ארוכים מקריסטלים שקופים על קטיפה בורדו",
        "פרופיל של אישה עם שיער אסוף ועגילי שנדליר מקריסטל שתופסים את האור",
        "קריסטלים שקופים במדרגות על מתכת בציפוי זהב. קלים יותר ממה שהם נראים.",
        3,
        24000,
        ["מידה אחת"],
      ),
      E(
        "סטולה קטיפה",
        "stole",
        "סטולה ארוכה מקטיפת משי שחורה על כתפי בובת תופרת",
        "אישה עם שיער כהה ארוך עטופה בסטולת קטיפה שחורה מעל שמלת שמפניה, במרפסת בלילה",
        "קטיפת משי שחורה, ארוכה מספיק לעטוף פעמיים. לאולמות הממוזגים ולדרך הביתה.",
        3,
        29000,
        ["מידה אחת"],
      ),
    ],
    hero: {
      heading: "לערב שזוכרים אחר כך",
      subheading: "שמלות ערב, חליפות וסטים לאירועים.",
      cta: "לשמלות הערב",
    },
    banner: "מדידה בבוטיק או החלפה חינם בבית",
    reviews: [
      {
        quote:
          "הגעתי שבוע לפני החתונה של אחי בלי שום רעיון. יצאתי עם השמלה הירוקה, והתופרת קיצרה אותה עד יום חמישי.",
        author: "שירה, רמת גן",
      },
      {
        quote:
          "הזמנתי שתי מידות הביתה, החזרתי אחת בלי שאלות. הטוקסידו יושב כאילו נתפר עליי.",
        author: "דנה, חיפה",
      },
      {
        quote:
          "סוף סוף מקום שאומר לך את האמת מול המראה. כבר השמלה השלישית שאני קונה אצלן.",
        author: "מירי, תל אביב",
      },
    ],
    faq: [
      {
        question: "אפשר להגיע למדוד בלי לתאם?",
        answer:
          "כן, בשעות הפתיחה. לשמלות ערב עדיף לתאם, כדי שנכין לך כמה מידות ונפנה זמן רק בשבילך.",
      },
      {
        question: "מה כולל שירות ההתאמה?",
        answer:
          "קיצור, הצרה ותיקון כתפיות על שמלה שנקנתה אצלנו, בלי תוספת תשלום. בדרך כלל זה מוכן תוך 3–5 ימי עסקים.",
      },
      {
        question: "אפשר להחליף או להחזיר?",
        answer:
          "כן, תוך 14 יום, כשהפריט לא נלבש ועם התווית. שמלה שעברה התאמת תפירה אי אפשר להחזיר.",
      },
      {
        question: "כמה זמן לוקח משלוח?",
        answer:
          "2–4 ימי עסקים, עם שליח עד הבית. בתל אביב אפשר גם לאסוף מהבוטיק.",
      },
    ],
    tone: "חם, אלגנטי ואישי, כמו מוכרת שמכירה אותך",
    hours: "א׳–ה׳ 10:00–20:00, ו׳ 9:30–14:00",
    shipping: {
      pickup: "שדרות רוטשילד 50, תל אביב",
      flat: 3500,
      freeOver: 50000,
    },
    home: {
      slides: [],
      productsHeading: "לעונת האירועים",
      tiles: {
        heading: "מה הערב שלך",
        images: [
          {
            file: "boutique-gown-emerald-2",
            alt: "אישה בשמלת שיפון ירוקה ארוכה",
          },
          { file: "boutique-midi-velvet-2", alt: "אישה בשמלת קטיפה שחורה" },
          { file: "boutique-tuxedo-2", alt: "אישה בחליפת טוקסידו שחורה" },
          {
            file: "boutique-earrings-2",
            alt: "אישה עם עגילי שנדליר מקריסטל",
          },
        ],
      },
      story: {
        file: "boutique-alterations",
        alt: "ידיים של תופרת מסמנות בסיכות את שולי שמלת טול בצבע שמפניה",
        eyebrow: "ההתאמה עלינו",
        heading: "קיצור, הצרה ותיקון, בלי תוספת תשלום",
        body: "כל שמלה שנקנית אצלנו עוברת אצל רחל, התופרת של הבוטיק כבר עשרים שנה. מודדים, מסמנים בסיכות, ותוך כמה ימים השמלה יושבת עלייך כאילו נתפרה בשבילך.\n\nקונות אונליין? אפשר לקבוע התאמה בבוטיק אחרי שהשמלה מגיעה.",
      },
      features: [],
      evening: {
        hero: {
          file: "boutique-hero",
          alt: "אישה עם שיער כהה אסוף בשמלת סאטן בורדו ארוכה ליד וילון קטיפה שחור, באור צד חם",
          eyebrow: "ערב · אירועים · חתונות",
          heading: "לערב שזוכרים אחר כך",
          subheading:
            "שמלות ערב, חליפות וסטים לאירועים. מודדות אצלנו ברוטשילד, או מזמינות הביתה עם החלפה חינם.",
          focalX: 25,
          tone: "light",
          cta: { label: "לשמלות הערב", category: 0 },
          secondary: { label: "קוקטייל", category: 1 },
        },
        statement: {
          eyebrow: "הבוטיק",
          text: "מכל דגם יש אצלנו רק כמה יחידות, ואת ההתאמה האחרונה עושה התופרת שלנו, במקום.",
        },
        visit: {
          file: "boutique-visit",
          alt: "הבוטיק בערב: מתלה שמלות ערב בבורדו, שחור, ירוק ושמפניה, מראה גבוהה במסגרת פליז וכורסת קטיפה, וחלון אל השדרה",
          eyebrow: "הבוטיק ברוטשילד",
          heading: "בואי למדוד אצלנו",
          body: "חדר מדידה גדול, מראה באורך מלא, ומישהי שתגיד לך את האמת. אפשר לקפוץ בשעות הפתיחה, ולשמלות ערב עדיף לתאם, כדי שנכין לך מידות.",
          address: "שדרות רוטשילד 50, תל אביב",
          hours: [
            { open: "10:00", close: "20:00" },
            { open: "10:00", close: "20:00" },
            { open: "10:00", close: "20:00" },
            { open: "10:00", close: "20:00" },
            { open: "10:00", close: "20:00" },
            { open: "09:30", close: "14:00" },
            null,
          ],
          note: "מדידות ערב בתיאום, גם אחרי שעות הפתיחה.",
        },
      },
    },
  },
  {
    key: "cosmetics",
    name: "קוסמטיקה גל",
    slug: "gal-cosmetics-demo",
    image: {
      file: "cosmetics-hero",
      alt: "בקבוקי טיפוח וצנצנות קרם על אבן ורודה",
    },
    theme: {
      primaryColor: "#9f3a5f",
      secondaryColor: "#fdf1f4",
      font: "assistant",
      radius: "lg",
    },
    categories: ["טיפוח פנים", "איפור"],
    products: [
      {
        title: "סרום ויטמין C",
        image: "cosmetics-serum",
        alt: "בקבוקון סרום ויטמין C עם טפטפת",
        description: "מבהיר ומאחיד גוון. 30 מ״ל.",
        category: 0,
        variants: [{ title: "30 מ״ל", price: 18900, stock: 20 }],
      },
      {
        title: "קרם לחות ליום",
        image: "cosmetics-cream",
        alt: "צנצנת קרם לחות פתוחה",
        description: "לעור רגיל עד יבש, עם SPF 30.",
        category: 0,
        variants: [{ title: "50 מ״ל", price: 14900, stock: 25 }],
      },
      {
        title: "שפתון מט",
        image: "cosmetics-lipstick",
        alt: "שני שפתונים, ורוד עתיק ואדום",
        description: "עמיד עד 8 שעות.",
        category: 1,
        variants: [
          { title: "ורוד עתיק", price: 8900, stock: 15 },
          { title: "אדום קלאסי", price: 8900, stock: 12 },
        ],
      },
      {
        title: "מארז טיפוח מתנה",
        image: "cosmetics-gift-set",
        alt: "מארז מתנה עם סרום, קרם וקרם עיניים",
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
    image: { file: "plants-hero", alt: "סלון מואר מלא בצמחי בית" },
    theme: {
      primaryColor: "#2f6b3a",
      secondaryColor: "#eff6ee",
      font: "heebo",
      radius: "md",
    },
    categories: ["צמחי בית", "עציצים"],
    products: [
      {
        title: "מונסטרה דליסיוזה",
        image: "plants-monstera",
        alt: "צמח מונסטרה בעציץ לבן",
        description: "צמח בית קל לגידול, אוהב אור עקיף.",
        category: 0,
        variants: [
          { title: "קטנה", price: 8900, stock: 12 },
          { title: "גדולה", price: 18900, stock: 5 },
        ],
      },
      {
        title: "סנסווריה",
        image: "plants-snake-plant",
        alt: "סנסווריה בעציץ קרמיקה בז׳",
        description: "עמידה במיוחד, מתאימה למתחילים.",
        category: 0,
        variants: [{ title: "רגיל", price: 6900, stock: 20 }],
      },
      {
        title: "סוקולנט במארז",
        image: "plants-succulents",
        alt: "שלושה סוקולנטים בעציצי קרמיקה",
        description: "שלושה סוקולנטים בעציצי קרמיקה.",
        category: 0,
        variants: [{ title: "מארז 3", price: 7900, stock: 15 }],
      },
      {
        title: "עציץ קרמיקה לבן",
        image: "plants-pot",
        alt: "עציץ קרמיקה לבן עם צלחת",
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
      file: "coffee-hero",
      alt: "כוס לאטה, פולי קפה ופור-אובר על עץ כהה",
    },
    theme: {
      primaryColor: "#3b2416",
      secondaryColor: "#f5efe8",
      font: "heebo",
      radius: "sm",
    },
    categories: ["פולי קפה", "ציוד"],
    products: [
      {
        title: "פולי קפה קלייה בינונית",
        image: "coffee-medium-roast",
        alt: "שקית קפה ופולי קפה קלויים",
        description: "ברזיל וקולומביה, תווים של שוקולד ואגוזים.",
        category: 0,
        variants: [
          { title: "250 גרם", price: 4500, stock: 40 },
          { title: "1 ק״ג", price: 15900, stock: 15 },
        ],
      },
      {
        title: "פולי קפה קלייה כהה",
        image: "coffee-dark-roast",
        alt: "קערה עם פולי קפה בקלייה כהה",
        description: "לאספרסו עשיר.",
        category: 0,
        variants: [{ title: "250 גרם", price: 4800, stock: 35 }],
      },
      {
        title: "קומקום פור-אובר",
        image: "coffee-kettle",
        alt: "קומקום פור-אובר מנירוסטה",
        description: "פלדת אל-חלד, זרבובית צוואר ברבור.",
        category: 1,
        variants: [
          { title: "1 ליטר", price: 21900, compareAt: 25900, stock: 6 },
        ],
      },
      {
        title: "מטחנת קפה ידנית",
        image: "coffee-grinder",
        alt: "מטחנת קפה ידנית עם ידית עץ",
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

/** Carousel → tabbed products → category tiles → story → features → FAQ. */
async function richHome(
  t: DemoTemplate,
  h: NonNullable<DemoTemplate["home"]>,
  cats: { id: string; slug: string; name: string }[],
  upload: (file: string, alt: string) => Promise<{ url: string; alt: string }>,
  productIds: string[],
  demo: boolean,
) {
  const href = (c: number | null) =>
    c === null ? "/" : `/category/${cats[c].slug}`;
  if (h.editorial)
    return editorialHome(t, h, h.editorial, cats, upload, productIds);
  if (h.bakehouse) return bakehouseHome(t, h, h.bakehouse, cats, upload, demo);
  if (h.street) return streetHome(t, h, h.street, cats, upload);
  if (h.evening) return eveningHome(t, h, h.evening, cats, upload, demo);
  const slides = [];
  for (const s of h.slides)
    slides.push({
      image: await upload(s.file, s.alt),
      heading: s.heading,
      subheading: s.subheading,
      cta: { label: s.cta, href: href(s.category) },
    });
  const tiles = [];
  for (const [i, im] of h.tiles.images.entries())
    tiles.push({
      label: cats[i].name,
      href: href(i),
      image: await upload(im.file, im.alt),
    });
  return [
    { id: "carousel", type: "hero_carousel", interval: 6, slides },
    {
      id: "hot",
      type: "product_tabs",
      heading: h.productsHeading,
      limit: 8,
      tabs: [
        { label: "הכל", categoryId: null },
        ...cats.map((c) => ({ label: c.name, categoryId: c.id })),
      ],
    },
    {
      id: "tiles",
      type: "category_tiles",
      heading: h.tiles.heading,
      items: tiles,
    },
    {
      id: "story",
      type: "image_text",
      eyebrow: h.story.eyebrow,
      heading: h.story.heading,
      body: h.story.body,
      image: await upload(h.story.file, h.story.alt),
      imageSide: "start",
      cta: null,
    },
    { id: "features", type: "features", items: h.features },
    { id: "faq", type: "faq", items: t.faq },
  ];
}

type Pic = { file: string; alt: string };
type Editorial = {
  hero: Pic & {
    eyebrow: string;
    heading: string;
    subheading: string;
    focalX: number;
    tone: "dark" | "light";
    cta: { label: string; category: number };
    secondary: { label: string; category: number };
  };
  statement: { eyebrow: string; text: string };
  lookbook: Pic & {
    eyebrow: string;
    heading: string;
    /** product = index into the template's products */
    spots: { product: number; x: number; y: number }[];
  };
  mosaic: { eyebrow: string; heading: string; body: string; images: Pic[] };
};

/** Magazine-style home: editorial hero → statement → tabs → lookbook → tiles → mosaic → features → FAQ. */
async function editorialHome(
  t: DemoTemplate,
  h: NonNullable<DemoTemplate["home"]>,
  e: Editorial,
  cats: { id: string; slug: string; name: string }[],
  upload: (file: string, alt: string) => Promise<{ url: string; alt: string }>,
  productIds: string[],
) {
  const href = (c: number) => `/category/${cats[c].slug}`;
  const tiles = [];
  for (const [i, im] of h.tiles.images.entries())
    tiles.push({
      label: cats[i].name,
      href: href(i),
      image: await upload(im.file, im.alt),
    });
  const mosaicImages = [];
  for (const im of e.mosaic.images)
    mosaicImages.push(await upload(im.file, im.alt));
  return [
    {
      id: "hero",
      type: "editorial_hero",
      eyebrow: e.hero.eyebrow,
      heading: e.hero.heading,
      subheading: e.hero.subheading,
      image: await upload(e.hero.file, e.hero.alt),
      focalX: e.hero.focalX,
      textTone: e.hero.tone,
      cta: { label: e.hero.cta.label, href: href(e.hero.cta.category) },
      secondaryCta: {
        label: e.hero.secondary.label,
        href: href(e.hero.secondary.category),
      },
    },
    {
      id: "statement",
      type: "statement",
      eyebrow: e.statement.eyebrow,
      text: e.statement.text,
      cta: null,
    },
    {
      id: "hot",
      type: "product_tabs",
      heading: h.productsHeading,
      limit: 8,
      tabs: [
        { label: "הכל", categoryId: null },
        ...cats.map((c) => ({ label: c.name, categoryId: c.id })),
      ],
    },
    {
      id: "lookbook",
      type: "lookbook",
      eyebrow: e.lookbook.eyebrow,
      heading: e.lookbook.heading,
      image: await upload(e.lookbook.file, e.lookbook.alt),
      hotspots: e.lookbook.spots.map((s) => ({
        productId: productIds[s.product],
        x: s.x,
        y: s.y,
      })),
    },
    {
      id: "tiles",
      type: "category_tiles",
      heading: h.tiles.heading,
      items: tiles,
    },
    {
      id: "story",
      type: "mosaic",
      eyebrow: e.mosaic.eyebrow,
      heading: e.mosaic.heading,
      body: e.mosaic.body,
      images: mosaicImages,
      cta: null,
    },
    { id: "features", type: "features", items: h.features },
    { id: "faq", type: "faq", items: t.faq },
  ];
}

type Bakehouse = {
  hero: Editorial["hero"];
  deadline: {
    eyebrow: string;
    heading: string;
    body: string;
    /** 0 = Sunday … 6 = Saturday */
    day: number;
    time: string;
    closedHours: number;
    closedText: string;
    cta: { label: string; category: number };
  };
  timeline: {
    eyebrow: string;
    heading: string;
    intro: string;
    steps: (Pic & { time: string; title: string; text: string })[];
  };
};

/**
 * Order-ahead home for food made to order: editorial hero → weekly order countdown → products →
 * the night's timeline → category tiles → neighborhood story → reviews → features → FAQ.
 */
async function bakehouseHome(
  t: DemoTemplate,
  h: NonNullable<DemoTemplate["home"]>,
  b: Bakehouse,
  cats: { id: string; slug: string; name: string }[],
  upload: (file: string, alt: string) => Promise<{ url: string; alt: string }>,
  demo: boolean,
) {
  const href = (c: number) => `/category/${cats[c].slug}`;
  const tiles = [];
  for (const [i, im] of h.tiles.images.entries())
    tiles.push({
      label: cats[i].name,
      href: href(i),
      image: await upload(im.file, im.alt),
    });
  const steps = [];
  for (const s of b.timeline.steps)
    steps.push({
      time: s.time,
      title: s.title,
      text: s.text,
      image: await upload(s.file, s.alt),
    });
  return [
    {
      id: "hero",
      type: "editorial_hero",
      eyebrow: b.hero.eyebrow,
      heading: b.hero.heading,
      subheading: b.hero.subheading,
      image: await upload(b.hero.file, b.hero.alt),
      focalX: b.hero.focalX,
      textTone: b.hero.tone,
      cta: { label: b.hero.cta.label, href: href(b.hero.cta.category) },
      secondaryCta: {
        label: b.hero.secondary.label,
        href: href(b.hero.secondary.category),
      },
    },
    {
      id: "deadline",
      type: "order_deadline",
      eyebrow: b.deadline.eyebrow,
      heading: b.deadline.heading,
      body: b.deadline.body,
      day: b.deadline.day,
      time: b.deadline.time,
      closedHours: b.deadline.closedHours,
      closedText: b.deadline.closedText,
      cta: {
        label: b.deadline.cta.label,
        href: href(b.deadline.cta.category),
      },
    },
    {
      id: "hot",
      type: "product_tabs",
      heading: h.productsHeading,
      limit: 8,
      tabs: [
        { label: "הכל", categoryId: null },
        ...cats.map((c) => ({ label: c.name, categoryId: c.id })),
      ],
    },
    {
      id: "night",
      type: "process_timeline",
      eyebrow: b.timeline.eyebrow,
      heading: b.timeline.heading,
      intro: b.timeline.intro,
      steps,
    },
    {
      id: "tiles",
      type: "category_tiles",
      heading: h.tiles.heading,
      items: tiles,
    },
    {
      id: "story",
      type: "image_text",
      eyebrow: h.story.eyebrow,
      heading: h.story.heading,
      body: h.story.body,
      image: await upload(h.story.file, h.story.alt),
      imageSide: "end",
      cta: null,
    },
    ...(demo && t.reviews.length
      ? [{ id: "reviews", type: "testimonials", items: t.reviews }]
      : []),
    { id: "features", type: "features", items: h.features },
    { id: "faq", type: "faq", items: t.faq },
  ];
}

type Street = {
  hero: Editorial["hero"];
  marquee: string[];
  drop: {
    eyebrow: string;
    heading: string;
    body: string;
    liveHeading: string;
    liveBody: string;
    /** the demo's next drop is this many days after the store is created, at 20:00 */
    daysAhead: number;
    cta: { label: string; category: number };
  };
  fit: {
    eyebrow: string;
    heading: string;
    intro: string;
    items: (Pic & {
      name: string;
      height: string;
      size: string;
      note: string;
    })[];
  };
  archive: {
    eyebrow: string;
    heading: string;
    items: {
      number: string;
      title: string;
      date: string;
      note: string;
      category?: number;
      file?: string;
      alt?: string;
    }[];
  };
};

/** "YYYY-MM-DDT20:00" for `days` from now, as an Israel calendar date. */
export function israelDateAhead(days: number, now = new Date()) {
  const d = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jerusalem",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(now.getTime() + days * 86_400_000));
  return `${d}T20:00`;
}

/**
 * Drop-based home for streetwear: editorial hero → marquee → next-drop countdown → current drop →
 * how it fits → category tiles → drop archive → features → FAQ.
 */
async function streetHome(
  t: DemoTemplate,
  h: NonNullable<DemoTemplate["home"]>,
  st: Street,
  cats: { id: string; slug: string; name: string }[],
  upload: (file: string, alt: string) => Promise<{ url: string; alt: string }>,
) {
  const href = (c: number) => `/category/${cats[c].slug}`;
  const tiles = [];
  for (const [i, im] of h.tiles.images.entries())
    tiles.push({
      label: cats[i].name,
      href: href(i),
      image: await upload(im.file, im.alt),
    });
  const fit = [];
  for (const it of st.fit.items)
    fit.push({
      image: await upload(it.file, it.alt),
      name: it.name,
      height: it.height,
      size: it.size,
      note: it.note,
      href: null,
    });
  const archive = [];
  for (const it of st.archive.items)
    archive.push({
      number: it.number,
      title: it.title,
      date: it.date,
      note: it.note,
      href: it.category === undefined ? null : href(it.category),
      image: it.file ? await upload(it.file, it.alt ?? it.title) : null,
    });
  return [
    {
      id: "hero",
      type: "editorial_hero",
      eyebrow: st.hero.eyebrow,
      heading: st.hero.heading,
      subheading: st.hero.subheading,
      image: await upload(st.hero.file, st.hero.alt),
      focalX: st.hero.focalX,
      textTone: st.hero.tone,
      cta: { label: st.hero.cta.label, href: href(st.hero.cta.category) },
      secondaryCta: {
        label: st.hero.secondary.label,
        href: href(st.hero.secondary.category),
      },
    },
    { id: "tape", type: "marquee", items: st.marquee, tone: "light" },
    {
      id: "next-drop",
      type: "drop_countdown",
      eyebrow: st.drop.eyebrow,
      heading: st.drop.heading,
      body: st.drop.body,
      at: israelDateAhead(st.drop.daysAhead),
      liveHeading: st.drop.liveHeading,
      liveBody: st.drop.liveBody,
      cta: { label: st.drop.cta.label, href: href(st.drop.cta.category) },
    },
    {
      id: "drop",
      type: "product_tabs",
      heading: h.productsHeading,
      limit: 8,
      tabs: [
        { label: "הכל", categoryId: null },
        ...cats.map((c) => ({ label: c.name, categoryId: c.id })),
      ],
    },
    {
      id: "fit",
      type: "fit_guide",
      eyebrow: st.fit.eyebrow,
      heading: st.fit.heading,
      intro: st.fit.intro,
      items: fit,
    },
    {
      id: "tiles",
      type: "category_tiles",
      heading: h.tiles.heading,
      items: tiles,
    },
    {
      id: "archive",
      type: "drop_archive",
      eyebrow: st.archive.eyebrow,
      heading: st.archive.heading,
      items: archive,
    },
    { id: "features", type: "features", items: h.features },
    { id: "faq", type: "faq", items: t.faq },
  ];
}

type Evening = {
  hero: Editorial["hero"];
  statement: { eyebrow: string; text: string };
  visit: Pic & {
    eyebrow: string;
    heading: string;
    body: string;
    address: string;
    hours: Hours;
    note: string;
  };
};

/**
 * Evening boutique: editorial hero → statement → products → tiles by occasion → alterations story →
 * reviews (demo only) → visit the boutique (address, live opening hours) → FAQ.
 */
async function eveningHome(
  t: DemoTemplate,
  h: NonNullable<DemoTemplate["home"]>,
  ev: Evening,
  cats: { id: string; slug: string; name: string }[],
  upload: (file: string, alt: string) => Promise<{ url: string; alt: string }>,
  demo: boolean,
) {
  const href = (c: number) => `/category/${cats[c].slug}`;
  const tiles = [];
  for (const [i, im] of h.tiles.images.entries())
    tiles.push({
      label: cats[i].name,
      href: href(i),
      image: await upload(im.file, im.alt),
    });
  return [
    {
      id: "hero",
      type: "editorial_hero",
      eyebrow: ev.hero.eyebrow,
      heading: ev.hero.heading,
      subheading: ev.hero.subheading,
      image: await upload(ev.hero.file, ev.hero.alt),
      focalX: ev.hero.focalX,
      textTone: ev.hero.tone,
      cta: { label: ev.hero.cta.label, href: href(ev.hero.cta.category) },
      secondaryCta: {
        label: ev.hero.secondary.label,
        href: href(ev.hero.secondary.category),
      },
    },
    {
      id: "statement",
      type: "statement",
      eyebrow: ev.statement.eyebrow,
      text: ev.statement.text,
      cta: null,
    },
    {
      id: "season",
      type: "product_tabs",
      heading: h.productsHeading,
      limit: 8,
      tabs: [
        { label: "הכל", categoryId: null },
        ...cats.map((c) => ({ label: c.name, categoryId: c.id })),
      ],
    },
    {
      id: "tiles",
      type: "category_tiles",
      heading: h.tiles.heading,
      items: tiles,
    },
    {
      id: "alterations",
      type: "image_text",
      eyebrow: h.story.eyebrow,
      heading: h.story.heading,
      body: h.story.body,
      image: await upload(h.story.file, h.story.alt),
      imageSide: "end",
      cta: null,
    },
    ...(demo && t.reviews.length
      ? [{ id: "reviews", type: "testimonials", items: t.reviews }]
      : []),
    {
      id: "visit",
      type: "store_visit",
      eyebrow: ev.visit.eyebrow,
      heading: ev.visit.heading,
      body: ev.visit.body,
      image: await upload(ev.visit.file, ev.visit.alt),
      address: ev.visit.address,
      mapUrl: null,
      hours: ev.visit.hours,
      note: ev.visit.note,
      whatsapp: null,
    },
    { id: "faq", type: "faq", items: t.faq },
  ];
}

/** Reads a bundled landing image from disk, or fetches it from the site when the disk copy is absent (serverless). */
export function imageLoader(origin?: string): ImageLoader {
  return async (file) => {
    try {
      return new Uint8Array(
        await readFile(
          path.join(process.cwd(), "public", "demo", `${file}.webp`),
        ),
      );
    } catch {
      if (!origin) throw new Error(`image ${file} not found`);
      const res = await fetch(`${origin}/demo/${file}.webp`);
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
  const store = await createStoreForUser(
    ownerId,
    { name: `${t.name} (דוגמה)`, slug },
    o.db,
  );
  await applyTemplate(store.id, t, load, {
    demo: true,
    storeName: t.name,
    ownerEmail: o.ownerEmail,
    db: o.db,
  });
  return {
    storeId: store.id,
    slug,
    name: store.name,
    products: t.products.length,
  };
}

/**
 * Fills a store from a template. For a real (non-demo) store the sample products are created as
 * DRAFTS (nothing fake is for sale until the owner edits and publishes), no invented customer reviews
 * are added, and the legal details are left for the owner to fill in.
 */
export async function applyTemplate(
  storeId: string,
  t: DemoTemplate,
  load: ImageLoader,
  o: { demo: boolean; storeName: string; ownerEmail?: string; db?: Db },
) {
  const { db } = o;
  const upload = async (file: string, alt: string) => {
    const bytes = await load(file);
    const kind = sniffImage(bytes);
    if (!kind) throw new Error(`not an image: ${file}`);
    return { url: await saveImage(storeId, bytes, kind), alt };
  };
  const img = t.home ? null : await upload(t.image.file, t.image.alt);

  const cats = [];
  for (const c of t.categories) cats.push(await createCategory(storeId, c, db));
  // The storefront lists newest first: create in reverse so the template's first product leads.
  const productIds: string[] = new Array(t.products.length);
  for (const [i, p] of [...t.products.entries()].reverse()) {
    const photo = await upload(p.image, p.alt);
    const worn = p.worn ? await upload(p.worn.file, p.worn.alt) : null;
    const created = await createProduct(
      storeId,
      productSchema.parse({
        title: p.title,
        descriptionMd: p.description,
        status: o.demo ? "active" : "draft",
        categoryId: cats[p.category].id,
        images: worn ? [photo, worn] : [photo],
        variants: p.variants.map((v) => ({
          title: v.title,
          priceAgorot: v.price,
          compareAtAgorot: v.compareAt ?? null,
          stockQty: v.stock,
        })),
      }),
      db,
    );
    productIds[i] = created.id;
  }

  const home = await createPage(
    storeId,
    { slug: "home", title: "דף הבית" },
    db,
  );
  const blocks = t.home
    ? await richHome(t, t.home, cats, upload, productIds, o.demo)
    : [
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
        ...(o.demo && t.reviews.length
          ? [{ id: "reviews", type: "testimonials", items: t.reviews }]
          : []),
        { id: "faq", type: "faq", items: t.faq },
      ];
  const version = await savePage(
    storeId,
    home.id,
    pageInputSchema.parse({ title: "דף הבית", blocks }),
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
            theme: { ...t.theme, logoUrl: null },
            ...(t.layout ? { layout: t.layout } : {}),
            legal: legalSettingsSchema.parse(
              o.demo
                ? {
                    businessName: `${t.name} (חנות דוגמה)`,
                    email: o.ownerEmail ?? "",
                    accessibilityContactName: "צוות החנות",
                    accessibilityContactEmail: o.ownerEmail ?? "",
                  }
                : { email: o.ownerEmail ?? "" },
            ),
          },
        })
        .where(eq(stores.id, storeId));
    },
    db,
  );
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
