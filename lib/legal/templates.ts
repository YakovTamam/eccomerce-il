import { z } from "zod";

/**
 * Default legal pages for every store (spec §11): accessibility statement (IS 5568 / accessibility
 * regulations), privacy policy (Privacy Protection Law incl. Amendment 13) and cancellation policy
 * (Consumer Protection Law, distance sales). They are TEMPLATES filled with the store's details and the
 * features it actually uses; the dashboard tells the owner to review them with a lawyer.
 */
export const legalSettingsSchema = z.object({
  businessName: z.string().trim().max(120).default(""),
  businessId: z.string().trim().max(30).default(""), // ח.פ. / ע.מ.
  address: z.string().trim().max(200).default(""),
  phone: z.string().trim().max(30).default(""),
  email: z.string().trim().max(200).default(""),
  accessibilityContactName: z.string().trim().max(100).default(""),
  accessibilityContactPhone: z.string().trim().max(30).default(""),
  accessibilityContactEmail: z.string().trim().max(200).default(""),
  physicalAccessibility: z.string().trim().max(1500).default(""),
  knownLimitations: z.string().trim().max(1500).default(""),
  returnsNotes: z.string().trim().max(2000).default(""),
  updatedAt: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
});
export type LegalSettings = z.infer<typeof legalSettingsSchema>;

export function readLegal(settings: unknown): LegalSettings {
  const raw = (settings as { legal?: unknown } | null)?.legal;
  const r = legalSettingsSchema.safeParse(raw ?? {});
  return r.success ? r.data : legalSettingsSchema.parse({});
}

/** Fields without which the pages show placeholders (the dashboard lists them). */
export function missingLegalFields(l: LegalSettings) {
  const m: string[] = [];
  if (!l.businessName) m.push("שם העסק");
  if (!l.phone && !l.email) m.push("טלפון או אימייל ליצירת קשר");
  if (!l.accessibilityContactName) m.push("רכז/ת נגישות");
  if (!l.accessibilityContactPhone && !l.accessibilityContactEmail)
    m.push("פרטי קשר לרכז/ת הנגישות");
  return m;
}

export type LegalFacts = {
  storeName: string;
  storeUrl: string;
  legal: LegalSettings;
  hasPixels: boolean;
  chatChannels: ("whatsapp" | "telegram")[];
  deliveryEnabled: boolean;
};
export type LegalDoc = {
  title: string;
  updated: string;
  sections: { heading: string; paragraphs: string[] }[];
};

const PLACEHOLDER = "[יש להשלים בהגדרות החנות]";
const name = (f: LegalFacts) => f.legal.businessName || f.storeName;
const contact = (f: LegalFacts) =>
  [
    f.legal.phone && `טלפון ${f.legal.phone}`,
    f.legal.email && `אימייל ${f.legal.email}`,
  ]
    .filter(Boolean)
    .join(", ") || PLACEHOLDER;
const updated = (f: LegalFacts) => {
  const d = f.legal.updatedAt ?? new Date().toISOString().slice(0, 10);
  const [y, m, day] = d.split("-");
  return `${day}.${m}.${y}`;
};

export const LEGAL_PAGES = {
  accessibility: "הצהרת נגישות",
  privacy: "מדיניות פרטיות",
  returns: "מדיניות ביטול עסקה והחזרות",
} as const;
export type LegalPage = keyof typeof LEGAL_PAGES;

export function accessibilityStatement(f: LegalFacts): LegalDoc {
  const l = f.legal;
  const coordinator =
    [
      l.accessibilityContactName,
      l.accessibilityContactPhone && `טלפון ${l.accessibilityContactPhone}`,
      l.accessibilityContactEmail && `אימייל ${l.accessibilityContactEmail}`,
    ]
      .filter(Boolean)
      .join(", ") || PLACEHOLDER;
  return {
    title: LEGAL_PAGES.accessibility,
    updated: updated(f),
    sections: [
      {
        heading: "מחויבות לנגישות",
        paragraphs: [
          `${name(f)} רואה חשיבות במתן שירות שוויוני לכל הלקוחות, ובכלל זה לאנשים עם מוגבלות. האתר ${f.storeUrl} הונגש בהתאם לתקנות שוויון זכויות לאנשים עם מוגבלות (התאמות נגישות לשירות), התשע״ג–2013, ולתקן הישראלי ת״י 5568 ברמה AA, המבוסס על הנחיות WCAG 2.1.`,
        ],
      },
      {
        heading: "מה הונגש באתר",
        paragraphs: [
          "האתר בנוי בעברית מלאה, מימין לשמאל, ומותאם לטלפונים ולמחשבים.",
          "אפשר לנווט בכל האתר באמצעות המקלדת, כולל קישור ״דלג לתוכן הראשי״ ומיקוד נראה לעין.",
          "לכל תמונה יש תיאור טקסטואלי (alt), וכותרות העמודים בנויות במבנה היררכי.",
          "הטפסים (עגלה, פרטים ותשלום) כוללים תוויות ברורות והודעות שגיאה שמוקראות לקוראי מסך.",
          "הניגודיות בין הטקסט לרקע עומדת בדרישות, והאתר מכבד את הגדרת ״הפחתת תנועה״ של המכשיר.",
          "התשלום מתבצע בדף מאובטח של חברת הסליקה, שאחראית לנגישות הדף שלה.",
        ],
      },
      {
        heading: "הסדרי נגישות פיזיים",
        paragraphs: [
          l.physicalAccessibility ||
            "לעסק אין קבלת קהל, או שפרטי הנגישות הפיזית לא פורסמו. לשאלות אפשר לפנות לרכז/ת הנגישות.",
        ],
      },
      {
        heading: "מגבלות ידועות",
        paragraphs: [
          l.knownLimitations ||
            "אנחנו פועלים כל הזמן לשיפור הנגישות. אם נתקלתם בחלק שאינו נגיש, נשמח שתספרו לנו ונטפל בכך בהקדם.",
        ],
      },
      {
        heading: "פנייה בנושא נגישות",
        paragraphs: [
          `רכז/ת הנגישות: ${coordinator}.`,
          "נשמח לקבל משוב, ונענה לפניות בתוך זמן סביר. אם תתקשו לבצע הזמנה באתר, אפשר להזמין גם בפנייה ישירה אלינו.",
        ],
      },
    ],
  };
}

export function privacyPolicy(f: LegalFacts): LegalDoc {
  const chat = f.chatChannels.length > 0;
  const chatNames = f.chatChannels
    .map((c) => (c === "whatsapp" ? "וואטסאפ" : "טלגרם"))
    .join(" ו");
  const collected = [
    "פרטי קשר שתמסרו בהזמנה: שם, טלפון נייד ואימייל (לא חובה).",
    f.deliveryEnabled ? "כתובת למשלוח, אם בחרתם במשלוח." : "",
    "פרטי ההזמנה: המוצרים, הסכומים, אמצעי הקבלה והערות שכתבתם.",
    chat
      ? `תוכן ההתכתבות שלכם עם העסק ב${chatNames}, ומספר הטלפון או מזהה המשתמש שלכם שם.`
      : "",
    "אנחנו לא מקבלים ולא שומרים פרטי כרטיס אשראי: התשלום מתבצע בדף המאובטח של חברת הסליקה.",
  ].filter(Boolean);
  const sharing = [
    "חברת הסליקה, לצורך ביצוע התשלום.",
    "ספק החשבוניות, לצורך הפקת חשבונית או קבלה כנדרש בחוק.",
    "פלטפורמת איקומרס.ישראל, שמפעילה את החנות ומאחסנת את המידע עבור העסק, כ״מחזיק״ במידע בלבד.",
    chat
      ? `${chatNames} (Meta / Telegram) מעבירים את ההודעות, וסוכן מבוסס בינה מלאכותית (Claude של חברת Anthropic) עוזר לענות על הזמנות. ההודעות משמשות רק לטיפול בפנייה שלכם.`
      : "",
    f.hasPixels
      ? "Meta ו-Google, לצורך מדידת פרסום, ורק אם אישרתם עוגיות שיווק בבאנר באתר. לגולשים שאישרו, נתוני רכישה עשויים להישלח גם מהשרת, כשהאימייל והטלפון מוצפנים בגיבוב (hash)."
      : "",
    "רשויות מוסמכות, כשהדבר נדרש לפי דין.",
  ].filter(Boolean);
  return {
    title: LEGAL_PAGES.privacy,
    updated: updated(f),
    sections: [
      {
        heading: "מי אנחנו",
        paragraphs: [
          `מדיניות זו מסבירה איך ${name(f)}${f.legal.businessId ? ` (${f.legal.businessId})` : ""} אוספת ומשתמשת במידע אישי באתר ${f.storeUrl} ובערוצי ההזמנה שלה, בהתאם לחוק הגנת הפרטיות, התשמ״א–1981 ותקנותיו.`,
          `ליצירת קשר בנושא פרטיות: ${contact(f)}${f.legal.address ? `, ${f.legal.address}` : ""}.`,
        ],
      },
      { heading: "איזה מידע אנחנו אוספים", paragraphs: collected },
      {
        heading: "למה אנחנו משתמשים במידע",
        paragraphs: [
          "כדי לטפל בהזמנה: תשלום, חשבונית, הכנה, משלוח או איסוף, ועדכונים על הסטטוס.",
          "כדי לענות לפניות ולתת שירות.",
          "לשליחת מבצעים ועדכונים שיווקיים רק אם הסכמתם לכך במפורש. אפשר לבטל את ההסכמה בכל עת.",
          "לעמידה בחובות לפי דין, כמו שמירת מסמכים חשבונאיים.",
        ],
      },
      {
        heading: "עוגיות (Cookies)",
        paragraphs: [
          "עוגיות חיוניות: שמירת העגלה ותפעול האתר.",
          "מדידה בסיסית: עוגייה של האתר עצמו ששומרת מאיזה מקור הגעתם (למשל קמפיין או מנוע חיפוש), בלי מזהים פרסומיים ובלי פרטים אישיים, כדי שהעסק יידע אילו ערוצים עובדים.",
          f.hasPixels
            ? "עוגיות שיווק של Meta ו-Google נטענות רק אחרי שאישרתם אותן בבאנר. אפשר לשנות את הבחירה בכל עת בקישור ״הגדרות עוגיות״ בתחתית האתר."
            : "אין באתר עוגיות שיווק של צד שלישי.",
        ],
      },
      { heading: "עם מי המידע משותף", paragraphs: sharing },
      {
        heading: "כמה זמן נשמר המידע",
        paragraphs: [
          "פרטי הזמנות ומסמכים חשבונאיים נשמרים לתקופה הנדרשת לפי דיני המס (בדרך כלל 7 שנים).",
          chat
            ? "התכתבויות נשמרות כל עוד הן נחוצות לשירות, ואפשר לבקש את מחיקתן."
            : "",
          "הסכמה לדיוור נשמרת עד שתבטלו אותה.",
        ].filter(Boolean),
      },
      {
        heading: "הזכויות שלכם",
        paragraphs: [
          "לעיין במידע שנשמר עליכם, ולבקש לתקן אותו אם אינו נכון.",
          "לבקש למחוק את פרטיכם האישיים. נמחק אותם, למעט מידע שחובה עלינו לשמור לפי דין (כמו חשבוניות), שיישמר בלי פרטי קשר.",
          "להסיר את עצמכם מדיוור בכל עת.",
          `לבקשות: ${contact(f)}.`,
        ],
      },
      {
        heading: "אבטחת מידע",
        paragraphs: [
          "המידע נשמר אצל ספקי ענן מאובטחים, שעשויים לאחסן אותו גם מחוץ לישראל, בהגנות מקובלות: הצפנה בתעבורה, הפרדה בין חנויות והרשאות גישה. סודות כמו מפתחות גישה נשמרים מוצפנים.",
        ],
      },
    ],
  };
}

export function returnsPolicy(f: LegalFacts): LegalDoc {
  return {
    title: LEGAL_PAGES.returns,
    updated: updated(f),
    sections: [
      {
        heading: "ביטול עסקה",
        paragraphs: [
          `בהתאם לחוק הגנת הצרכן, התשמ״א–1981, ניתן לבטל עסקה שבוצעה באתר ${f.storeUrl} או בהתכתבות עם העסק, מיום ביצוע העסקה ועד 14 ימים מיום קבלת המוצר או מיום קבלת מסמך פרטי העסקה, לפי המאוחר מביניהם.`,
          "אזרחים ותיקים (מגיל 65), אנשים עם מוגבלות ועולים חדשים (עד 5 שנים מהעלייה) רשאים לבטל עסקה שכללה שיחה בין העסק לצרכן (כמו התכתבות) בתוך 4 חודשים, בכפוף לחוק.",
        ],
      },
      {
        heading: "איך מבטלים",
        paragraphs: [
          `שולחים הודעת ביטול בכתב או בטלפון: ${contact(f)}. יש לציין שם, מספר טלפון ומספר הזמנה.`,
        ],
      },
      {
        heading: "החזר כספי ודמי ביטול",
        paragraphs: [
          "ההחזר יבוצע בתוך 14 ימים מקבלת הודעת הביטול, לאמצעי התשלום שבו שילמתם.",
          "בביטול שלא בשל פגם או אי-התאמה ייגבו דמי ביטול בשיעור 5% ממחיר העסקה או 100 ₪, הנמוך מביניהם.",
          "בביטול בשל פגם, אי-התאמה לתיאור או איחור באספקה, לא ייגבו דמי ביטול, והעסק יישא בעלות האיסוף.",
          "המוצר יוחזר לעסק במצבו כפי שהתקבל, ככל האפשר באריזתו.",
        ],
      },
      {
        heading: "מוצרים שאינם ניתנים לביטול לפי החוק",
        paragraphs: [
          "מוצרי מזון ומוצרים פסידים אחרים.",
          "מוצרים שיוצרו או הותאמו במיוחד לבקשתכם.",
          "מוצרים שמטבעם ניתנים להעתקה או לשכפול ושנפתחו (למשל תוכנה), ומוצרי היגיינה אישית ששימשו או שאריזתם נפתחה.",
        ],
      },
      ...(f.legal.returnsNotes
        ? [
            {
              heading: "הוראות נוספות של העסק",
              paragraphs: [f.legal.returnsNotes],
            },
          ]
        : []),
    ],
  };
}

export const LEGAL_BUILDERS: Record<LegalPage, (f: LegalFacts) => LegalDoc> = {
  accessibility: accessibilityStatement,
  privacy: privacyPolicy,
  returns: returnsPolicy,
};
