import {
  accessibilityStatement,
  legalSettingsSchema,
  type LegalDoc,
} from "./templates";

/**
 * The platform's own legal pages (the marketing site). Fill these details before launch; until then the
 * pages show "[יש להשלים בהגדרות החנות]" placeholders. See PROGRESS.md (founder decisions).
 */
export const PLATFORM_LEGAL = legalSettingsSchema.parse({
  businessName: "איקומרס.ישראל",
  businessId: "",
  email: "",
  phone: "",
  accessibilityContactName: "",
  accessibilityContactEmail: "",
  updatedAt: "2026-11-29",
});

export function platformAccessibility(url: string): LegalDoc {
  return accessibilityStatement({
    storeName: "איקומרס.ישראל",
    storeUrl: url,
    legal: PLATFORM_LEGAL,
    hasPixels: false,
    chatChannels: [],
    deliveryEnabled: false,
  });
}

export function platformPrivacy(url: string): LegalDoc {
  const contact =
    [
      PLATFORM_LEGAL.email && `אימייל ${PLATFORM_LEGAL.email}`,
      PLATFORM_LEGAL.phone && `טלפון ${PLATFORM_LEGAL.phone}`,
    ]
      .filter(Boolean)
      .join(", ") || "[יש להשלים]";
  return {
    title: "מדיניות פרטיות",
    updated: "29.11.2026",
    sections: [
      {
        heading: "על המדיניות",
        paragraphs: [
          `מדיניות זו חלה על האתר ${url} ועל השימוש בפלטפורמת איקומרס.ישראל על ידי בעלי עסקים. חנויות שנבנו בפלטפורמה מפרסמות מדיניות פרטיות משלהן לגבי הלקוחות שלהן; לגבי מידע זה, העסק הוא בעל המאגר והפלטפורמה משמשת כ״מחזיק״ בלבד.`,
        ],
      },
      {
        heading: "מידע שאנחנו אוספים על בעלי עסקים",
        paragraphs: [
          "פרטי חשבון: שם, אימייל וסיסמה (נשמרת מוצפנת בגיבוב).",
          "פרטי העסק והחנות שהזנתם, ותוכן החנות.",
          "רישום פעולות (יומן שינויים) לצורכי אבטחה ובקרה, כולל פעולות שבוצעו דרך Claude.",
          "מידע טכני בסיסי ללוגים ולאבטחה, בלי פרטים אישיים בשורות הלוג.",
        ],
      },
      {
        heading: "שימוש ושיתוף",
        paragraphs: [
          "המידע משמש להפעלת השירות, לאבטחה, לתמיכה ולחיוב.",
          "ספקי תשתית (אחסון ענן, מסד נתונים, דואר, ניטור שגיאות) מעבדים מידע בשמנו. ניטור השגיאות מוגדר לא לשלוח פרטים אישיים.",
          "כשמחברים את Claude לחנות, Claude ניגש לנתוני החנות לפי ההרשאות שאישרתם, ואפשר לנתק את החיבור בכל רגע.",
          "לא נמכור מידע ולא נשתמש בנתוני הלקוחות של העסקים לצרכים שלנו.",
        ],
      },
      {
        heading: "זכויות",
        paragraphs: [
          "אפשר לעיין במידע, לתקן אותו ולבקש את מחיקת החשבון.",
          `פניות: ${contact}.`,
        ],
      },
    ],
  };
}
