import { promises as fs } from "node:fs";
import path from "node:path";
import { z } from "zod";

/**
 * Demo sites shown on /admin/demos (ADR 0042).
 * `private`: files live in private/demos/<id>, outside public/, and only the guarded admin route serves them.
 * `public`: already on the marketing site for everyone (rewrites in next.config.ts).
 */
export type DemoSite = {
  id: string;
  name: string;
  field: string;
  line: string;
  alt: string;
  stage: "works" | "sketch";
  /** Private sites with more than one page. */
  extra?: { label: string; file: string };
};

export const PRIVATE_DEMOS: DemoSite[] = [
  {
    id: "the-house",
    name: "The-House",
    field: "רהיטים",
    line: "בית ליד הים לרהיטי יוקרה. ארבעה חדרים, אח בוערת, אור שמשתנה משקיעה ללילה ובדים להחלפה.",
    alt: "סלון בערב: ספה בהירה, אח בקיר שיש ובריכה מול הים",
    stage: "works",
  },
  {
    id: "the-cover-hall",
    name: "The-Cover, האולם החדש",
    field: "רכבים",
    line: "אחד עשר רכבי יוקרה באולם שהולכים בו, עם כניסה לתוך הרכב.",
    alt: "רכב כחול ושחור באולם תצוגה עם קירות עץ",
    stage: "works",
  },
  {
    id: "kaluy",
    name: "קלוי",
    field: "קפה",
    line: "מכונות, ציוד וכוס קפה שמכינים צעד אחר צעד, והכול בסל אחד. יום 1 בסדרה.",
    alt: "מכונות קפה, מטחנה, משקל ושקית קפה על רקע חול",
    stage: "works",
  },
  {
    id: "tishim",
    name: "תשעים",
    field: "פיצרייה",
    line: "קרוסלה של פיצות על שולחן שיש: סביח, מדורה, רוזה ועוד. או הרכבה אישית, מהבצק ועד החיתוך. יום 2 בסדרה.",
    alt: "פיצה סביח מלמעלה על שולחן שיש חום, וסביבה פיצות נוספות במעגל",
    stage: "works",
  },
  {
    id: "magash",
    name: "מגש",
    field: "מאפייה",
    line: "פותחים דלת בתנור והמגש יוצא, בוחרים ממנו לחם או עוגיות ואיך לפרוס, וקובעים סבב אפייה. יום 3 בסדרה.",
    alt: "מגש לחמים יוצא מתנור בצבע שמנת, על קיר אריחים ירוקים",
    stage: "works",
  },
  {
    id: "names",
    name: "נמס",
    field: "גלידרייה",
    line: "בונים גביע או כוס כדור אחרי כדור, הצבע של החדר מתחלף לפי הטעם, ומי שמחכה רואה את הגלידה נוזלת. יש גם מארז הביתה. יום 4 בסדרה.",
    alt: "גביע ופל עם כדור תות וכדור פיסטוק על דלפק של גלידרייה, ולידו שמונה טעמים בערמות עם שלטים",
    stage: "works",
  },
  {
    id: "chalon",
    name: "חלון",
    field: "חנות צמחים",
    line: "אומרים מתי נכנסת שמש ואיפה יש מקום, רואים אותה זזה על הרצפה לאורך היום, והחנות מראה איזה צמח יאהב לעמוד שם. יום 5 בסדרה.",
    alt: "חדר כחול עמוק עם חלון גדול וקורות עץ, כורסה צהובה, מונסטרה בעציץ לבן ואור שמש על הרצפה, ובחזית שולחן עם עציצי חרס ומזלף",
    stage: "works",
  },
  {
    id: "kis",
    name: "כיס",
    field: "חנות תיקים",
    line: "מסמנים מה לוקחים מהבית, הכול נופל לתוך התיק במידות אמיתיות, והחנות מוצאת את התיק הכי קטן שמתאים. יום 8 בסדרה.",
    alt: "תיק צד חום פתוח על ספסל עץ בכניסה לבית, ובתוכו ארנק, טלפון ומפתחות, ליד עציץ וכובע תלוי",
    stage: "works",
  },
  {
    id: "the-velvet",
    name: "The-Velvet",
    field: "תכשיטים",
    line: "קופסת קטיפה נפתחת על שולחן איפור, נוגעים בתכשיט והוא יוצא ומתקרב. בוחרים זהב, מידה וחריטה. יום 9 בסדרה.",
    alt: "קופסת קטיפה בורדו פתוחה על שולחן עץ ליד מנורה ומראה, ובתוכה שרשרת, טבעת, צמיד ועגילים עם רובינים",
    stage: "works",
  },
  {
    id: "rega",
    name: "רגע",
    field: "שעונים",
    line: "שעון בעיצוב שלנו על שולחן של שען. מתפרק עד המנגנון, וכל חלק שבוחרים מתחלף באוויר ונוחת. לוח, מתכת, רצועה וחריטה על הגב. יום 10 בסדרה.",
    alt: "שעון פלדה עם לוח טורקיז ורצועת עור חומה על משטח עור ירוק, ומסביבו כלים של שען",
    stage: "works",
  },
  {
    id: "bis",
    name: "ביס",
    field: "סושי",
    line: "בוחרים חתיכה, והמקלות מרימים אותה מהצלחת ומניחים במגש.",
    alt: "מגש לכה שחור מלא סושי על דלפק עץ, ומאחוריו כל הסוגים",
    stage: "works",
  },
  {
    id: "lgima",
    name: "לגימה",
    field: "יין",
    line: "מטים את הבקבוק אל הכוס, והטעמים של היין עולים ממנה. אחר כך ממלאים ארגז.",
    alt: "כוס יין ובקבוק על שולחן עץ במרפסת מעל כרם, ומעליהם שזיף, פלפל ווניל",
    stage: "works",
  },
  {
    id: "ptil",
    name: "פתיל",
    field: "נרות",
    line: "נוגעים בנר עם הגפרור, והחדר מתחמם. מה שדולק על השולחן, זה מה שמזמינים.",
    alt: "חדר אבן בערב: נרות דולקים על שולחן עץ מול חלון קשת",
    stage: "works",
  },
  {
    id: "sense",
    name: "Sense",
    field: "בשמים",
    line: "מסובבים את הבקבוק, והחדר משתנה איתו: בוקר, צהריים, ערב ולילה. כל צד הוא ניחוח.",
    alt: "בקבוק בושם מזכוכית על שולחן אגוז עגול, ומאחוריו חדר שינה באור בוקר",
    stage: "works",
  },
  {
    id: "gavan",
    name: "גוון",
    field: "קוסמטיקה",
    line: "מורחים שפתון על הראי, והגוון משתנה תוך כדי. איפה שעוצרים, זה הגוון שלכם.",
    alt: "שולחן איפור מאחורי הקלעים: ראי עם נורות מסביב וארבעה שפתונים פתוחים לפניו",
    stage: "works",
  },
  {
    id: "sinvur",
    name: "סינוור",
    field: "משקפי שמש",
    line: "מסתכלים דרך העדשה על החוף: גוררים את המשקפיים או שמים על העיניים, והסנוור יורד מהמים.",
    alt: "דוכן עץ על חוף הים מתחת לגגון פסים: ארבעה זוגות משקפי שמש על שני מדפים, ומאחוריהם שמשיות וים",
    stage: "works",
  },
  {
    id: "kubia",
    name: "קוביה",
    field: "שוקולד",
    line: "שוברים ריבוע ורואים מה בפנים. ארבע טבלאות מוכנות או אחת שממלאים לבד, טור אחר טור.",
    alt: "מטבח שוקולד עם אריחים ירוקים וכלי נחושת: ארבע טבלאות בעטיפות צבעוניות על מדרגות עץ, וריבוע שבור לפני כל אחת",
    stage: "works",
  },
  {
    id: "davsha",
    name: "דוושה",
    field: "אופניים",
    line: "כל חלק עף למקום שלו, והגלגלים נכנסים בגלגול. ארבעה זוגות מוכנים או זוג שמרכיבים לבד.",
    alt: "סדנת אופניים אחר הצהריים: שני זוגות על מדף עץ ושניים על רצפת הבטון, מול קיר לבנים מואר בשמש",
    stage: "works",
  },
  {
    id: "givol",
    name: "גבעול",
    field: "פרחים",
    line: "גבעול אחרי גבעול נכנס לכד, והזר נעטף ונקשר. ארבעה זרים מוכנים או זר שבונים לבד.",
    alt: "סדנת פרחים בבוקר: ארבעה זרים בכדים על שולחן עץ, דליי פרחים ליד החלון ושמש על הקיר",
    stage: "works",
  },
  {
    id: "perek",
    name: "פרק",
    field: "ספרים",
    line: "פותחים ספר, והעולם שלו קם מהדפים. ההקדשה נכתבת בכתב יד על הדף הראשון.",
    alt: "שולחן קריאה בלילה: חמישה ספרים בכריכות בד עם ציור זהב לאור מנורה",
    stage: "works",
  },
  {
    id: "tzatz",
    name: "צץ",
    field: "צעצועים",
    line: "פותחים קופסה, והצעצוע שבפנים מתעורר. השם של הילד נכתב על הקופסה.",
    alt: "חדר ילדים לעת ערב: חמש קופסאות, ומכל אחת מציץ צעצוע עץ",
    stage: "works",
  },
  {
    id: "tickets",
    name: "מרכז הבמה",
    field: "כרטיסים להופעות",
    line: "עפים בתוך ההיכל, בוחרים מקום ורואים את ההופעה בדיוק משם.",
    alt: "היכל הופעות מלא קהל, במה מוארת במרכז",
    stage: "works",
  },
  {
    id: "sakura",
    name: "סקורה",
    field: "סכינים יפניים",
    line: "עלה סקורה נוחת על הלהב ונחצה. חמישה סכינים על שולחן אחד, עוד בלי סל.",
    alt: "סכין יפני על שולחן עץ בהיר ועלי סקורה סביבו",
    stage: "sketch",
  },
];

export const PUBLIC_DEMOS: DemoSite[] = [
  {
    id: "the-cover",
    name: "The-Cover",
    field: "רכבים",
    line: "רכבי קונספט. מושכים את הבד והרכב נחשף.",
    alt: "רכב אדום נחשף מתחת לכיסוי בד באולם תצוגה",
    stage: "works",
  },
  {
    id: "the-safe",
    name: "The-Safe",
    field: "שעונים",
    line: "שעוני יוקרה בתלת ממד, עם מדידה על היד במצלמה.",
    alt: "חמישה שעוני יוקרה עומדים בשורה על רקע וילון כחול",
    stage: "works",
  },
  {
    id: "shaot",
    name: "שעות",
    field: "בשמים",
    line: "חמישה בשמים לחמש שעות ביממה. נוגעים בבקבוק והאור נדלק.",
    alt: "חמישה בקבוקי בושם בגומחות אבן, אחד מהם מואר בכחול",
    stage: "works",
  },
  {
    id: "darom",
    name: "דרום",
    field: "אופנת רחוב",
    line: "מרימים את התריס ובוחרים מהמתלה.",
    alt: "חנות בגדים עם תריס פתוח ושבעה פריטים על מתלה",
    stage: "works",
  },
];

/** Next strips a trailing slash, so links name the file: relative paths inside the site keep working. */
export const demoHref = (id: string, file = "index.html") =>
  `/admin/demos/view/${id}/${file}`;

const TYPES: Record<string, string> = {
  html: "text/html; charset=utf-8",
  css: "text/css; charset=utf-8",
  js: "text/javascript; charset=utf-8",
  json: "application/json; charset=utf-8",
  jpg: "image/jpeg",
  webp: "image/webp",
  avif: "image/avif",
  woff2: "font/woff2",
  glb: "model/gltf-binary",
  bin: "application/octet-stream",
};

// Plain names only: no dot files, no "..", no encoded slashes.
const demoPath = z
  .array(z.string().regex(/^[a-z0-9_-]+(?:\.[a-z0-9]+)?$/i))
  .min(2)
  .max(4);

/** One file of a private demo site, or null when it is not ours to serve. */
export async function readDemoFile(segments: unknown) {
  const parsed = demoPath.safeParse(segments);
  if (!parsed.success) return null;
  const [id, ...rest] = parsed.data;
  if (!PRIVATE_DEMOS.some((d) => d.id === id)) return null;
  const type = TYPES[rest.at(-1)!.split(".")[1]?.toLowerCase() ?? ""];
  if (!type) return null;
  try {
    const body = await fs.readFile(
      // next.config.ts ships private/demos with the one route that needs it
      path.join(
        /* turbopackIgnore: true */ process.cwd(),
        "private",
        "demos",
        id,
        ...rest,
      ),
    );
    return { body, type };
  } catch {
    return null;
  }
}
