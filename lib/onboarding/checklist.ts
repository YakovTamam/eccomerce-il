import { count, eq, isNotNull } from "drizzle-orm";
import type { Db } from "@/lib/db/client";
import { products, storeDomains, storeMembers, stores } from "@/lib/db/schema";
import { withStore } from "@/lib/db/with-store";
import { missingLegalFields, readLegal } from "@/lib/legal/templates";
import { paymentAccountStatus } from "@/lib/payments/store";

export type Step = {
  key: string;
  title: string;
  hint: string;
  href: string;
  done: boolean;
  optional?: boolean;
};

/** "Ready to sell" checklist for the store home (each step reads real state, nothing is ticked by hand). */
export async function storeChecklist(
  storeId: string,
  user: { emailVerified: boolean },
  db?: Db,
): Promise<{ steps: Step[]; required: number; done: number }> {
  const base = `/stores/${storeId}`;
  const s = await withStore(
    storeId,
    async (tx) => {
      const [store] = await tx
        .select({ settings: stores.settings })
        .from(stores)
        .where(eq(stores.id, storeId));
      const [p] = await tx
        .select({ n: count() })
        .from(products)
        .where(eq(products.status, "active"));
      const [drafts] = await tx
        .select({ n: count() })
        .from(products)
        .where(eq(products.status, "draft"));
      const [d] = await tx
        .select({ n: count() })
        .from(storeDomains)
        .where(isNotNull(storeDomains.verifiedAt));
      const [m] = await tx.select({ n: count() }).from(storeMembers);
      return {
        settings: (store?.settings ?? {}) as Record<string, unknown>,
        active: p.n,
        drafts: drafts.n,
        domains: d.n,
        members: m.n,
      };
    },
    db,
  );
  const pay = await paymentAccountStatus(storeId, db);
  const legalMissing = missingLegalFields(readLegal(s.settings));

  const steps: Step[] = [
    {
      key: "email",
      title: "אימות כתובת האימייל",
      hint: "הקישור נשלח אליך בהרשמה. בלי אימות אי אפשר לחבר סליקה.",
      href: "/",
      done: user.emailVerified,
    },
    {
      key: "products",
      title: "מוצרים בחנות",
      hint:
        s.active > 0
          ? `${s.active} מוצרים מוצגים בחנות.`
          : s.drafts > 0
            ? `יש ${s.drafts} מוצרים בטיוטה. ערכו מחיר ותמונה ופרסמו אותם.`
            : "מוסיפים לפחות מוצר אחד עם מחיר ותמונה.",
      href: `${base}/products`,
      done: s.active > 0,
    },
    {
      key: "legal",
      title: "פרטי העסק, מדיניות ונגישות",
      hint: legalMissing.length
        ? `חסר: ${legalMissing.join(", ")}.`
        : "עמודי הפרטיות, הביטולים והנגישות מלאים.",
      href: `${base}/legal`,
      done: legalMissing.length === 0,
    },
    {
      key: "shipping",
      title: "משלוח ואיסוף",
      hint: "קובעים אם יש איסוף עצמי, משלוח ומחיר.",
      href: `${base}/shipping`,
      done: !!s.settings.shipping,
    },
    {
      key: "payments",
      title: "חיבור מסוף סליקה",
      hint: pay.connected
        ? `${pay.providerLabel} מחובר.`
        : "בלי מסוף הלקוחות לא יכולים לשלם.",
      href: `${base}/payments`,
      done: pay.connected,
    },
    {
      key: "design",
      title: "עיצוב החנות",
      hint: "צבעים, גופן ולוגו.",
      href: `${base}/design`,
      done: !!s.settings.theme,
      optional: true,
    },
    {
      key: "domain",
      title: "דומיין משלכם",
      hint: "למשל shop.example.co.il. לא חובה: החנות כבר זמינה בכתובת שלה.",
      href: `${base}/domain`,
      done: s.domains > 0,
      optional: true,
    },
    {
      key: "team",
      title: "צירוף צוות",
      hint: "מזמינים עובדים או שותפים לנהל איתך.",
      href: `${base}/team`,
      done: s.members > 1,
      optional: true,
    },
  ];
  const req = steps.filter((x) => !x.optional);
  return {
    steps,
    required: req.length,
    done: req.filter((x) => x.done).length,
  };
}
