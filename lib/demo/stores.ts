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
    font: "heebo" | "assistant" | "frank";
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
      icon: "truck" | "gift" | "shield" | "refresh" | "chat" | "sparkle";
      title: string;
      text: string;
    }[];
    /** When set, the home uses the editorial layout instead of the carousel one. */
    editorial?: Editorial;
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
      alt: "דלפק מאפייה עם חלות, לחמים וקרואסונים",
    },
    theme: {
      primaryColor: "#7c4a1e",
      secondaryColor: "#fbf3e6",
      font: "heebo",
      radius: "lg",
    },
    categories: ["לחמים וחלות", "מתוקים"],
    products: [
      {
        title: "חלה לשבת",
        image: "bakery-challah",
        alt: "חלה קלועה עם שומשום",
        description: "חלה קלועה רכה, נאפית כל שישי בבוקר.",
        category: 0,
        variants: [
          { title: "רגיל", price: 2000, stock: 40 },
          { title: "גדולה", price: 3200, stock: 20 },
        ],
      },
      {
        title: "לחם מחמצת",
        image: "bakery-sourdough",
        alt: "כיכר לחם מחמצת עגולה עם קרום פריך",
        description: "מחמצת טבעית, 24 שעות התפחה, קרום פריך.",
        category: 0,
        variants: [{ title: "רגיל", price: 2800, stock: 25 }],
      },
      {
        title: "קרואסון חמאה",
        image: "bakery-croissant",
        alt: "שני קרואסונים זהובים",
        description: "חמאה צרפתית, 27 שכבות.",
        category: 1,
        variants: [
          { title: "יחידה", price: 1200, stock: 60 },
          { title: "מארז 6", price: 6500, compareAt: 7200, stock: 15 },
        ],
      },
      {
        title: "עוגיות שוקולד צ׳יפס",
        image: "bakery-cookies",
        alt: "ערימת עוגיות שוקולד צ׳יפס",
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
      file: "boutique-hero",
      alt: "דוגמנית בשמלה ורודה זורמת בסטודיו ורוד",
    },
    theme: {
      primaryColor: "#9d174d",
      secondaryColor: "#fdf2f8",
      font: "assistant",
      radius: "none",
    },
    categories: ["שמלות", "אביזרים"],
    products: [
      {
        title: "שמלת ערב מגנטה",
        image: "boutique-evening-dress",
        alt: "שמלת ערב ארוכה בצבע מגנטה",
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
        image: "boutique-summer-dress",
        alt: "שמלת קיץ קצרה בוורוד עם כתפיות",
        description: "כותנה נושמת, כתפיות מתכווננות.",
        category: 0,
        variants: [
          { title: "S", price: 19900, compareAt: 24900, stock: 8 },
          { title: "M", price: 19900, compareAt: 24900, stock: 10 },
        ],
      },
      {
        title: "תיק צד עור",
        image: "boutique-bag",
        alt: "תיק צד מעור בצבע בורדו",
        description: "עור אמיתי, רצועה מתכווננת.",
        category: 1,
        variants: [{ title: "בורדו", price: 34900, stock: 5 }],
      },
      {
        title: "סניקרס לבנות",
        image: "boutique-sneakers",
        alt: "זוג סניקרס לבנות עם פסים במגנטה",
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
) {
  const href = (c: number | null) =>
    c === null ? "/" : `/category/${cats[c].slug}`;
  if (h.editorial)
    return editorialHome(t, h, h.editorial, cats, upload, productIds);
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
  const productIds: string[] = [];
  for (const p of t.products) {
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
    productIds.push(created.id);
  }

  const home = await createPage(
    storeId,
    { slug: "home", title: "דף הבית" },
    db,
  );
  const blocks = t.home
    ? await richHome(t, t.home, cats, upload, productIds)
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
