/** Client-safe list of store templates for the "new store" picker (content lives in lib/demo/stores.ts). */
export const TEMPLATE_CHOICES = [
  {
    key: "jewelry",
    label: "תכשיטים",
    blurb: "טבעות, שרשראות, עגילים וצמידים, עם קרוסלה ולשוניות",
    image: "/demo/jewelry-hero-1.webp",
    alt: "צוואר עם שרשראות זהב עדינות",
  },
  {
    key: "bakery",
    label: "מאפייה ואוכל",
    blurb: "לחמים, חלות ומתוקים, עם משלוח ואיסוף עצמי",
    image: "/demo/bakery-hero.webp",
    alt: "אופה מוציא חלות קלועות מתנור אבן",
  },
  {
    key: "street",
    label: "סטריט ואופנת רחוב",
    blurb: "הודיז, טישרטים וקרגו, עם דרופים, ספירה לאחור ומדריך מידות",
    image: "/demo/street-hero.webp",
    alt: "שלושה חברים בהודיז על גג בתל אביב בלילה",
  },
  {
    key: "boutique",
    label: "בוטיק ערב ואירועים",
    blurb: "שמלות ערב, חליפות ואביזרים, עם שעות פתיחה ומדידה בבוטיק",
    image: "/demo/boutique-hero.webp",
    alt: "אישה בשמלת סאטן בורדו ליד וילון קטיפה שחור",
  },
  {
    key: "cosmetics",
    label: "קוסמטיקה וטיפוח",
    blurb: "טיפוח פנים, איפור ומארזי מתנה",
    image: "/demo/cosmetics-hero.webp",
    alt: "מוצרי טיפוח על מדף",
  },
  {
    key: "plants",
    label: "צמחים ובית",
    blurb: "צמחי בית, עציצים וכלי גינון",
    image: "/demo/plants-hero.webp",
    alt: "סלון מואר עם צמחי בית",
  },
  {
    key: "coffee",
    label: "קפה ומשקאות",
    blurb: "פולי קפה, ציוד חליטה ומנויים",
    image: "/demo/coffee-hero.webp",
    alt: "שקיות פולי קפה ליד מכונת אספרסו",
  },
] as const;

export type TemplateKey = (typeof TEMPLATE_CHOICES)[number]["key"];
export const TEMPLATE_KEYS = TEMPLATE_CHOICES.map((t) => t.key) as [
  TemplateKey,
  ...TemplateKey[],
];
