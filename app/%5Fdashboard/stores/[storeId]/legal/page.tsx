import { eq } from "drizzle-orm";
import { connection } from "next/server";
import { requireStoreAccess } from "@/lib/auth/access";
import { stores } from "@/lib/db/schema";
import { withStore } from "@/lib/db/with-store";
import {
  LEGAL_PAGES,
  missingLegalFields,
  readLegal,
} from "@/lib/legal/templates";
import { storeBaseUrl } from "@/lib/storefront/urls";
import { verifiedPrimaryDomain } from "@/lib/tenancy/stores";
import { LegalForm } from "@/components/dashboard/legal-form";

export const metadata = { title: "מדיניות ונגישות | איקומרס.ישראל" };

export default async function LegalSettingsPage({
  params,
}: {
  params: Promise<{ storeId: string }>;
}) {
  await connection();
  const { storeId } = await params;
  await requireStoreAccess(storeId);
  const [s] = await withStore(storeId, (tx) =>
    tx
      .select({ slug: stores.slug, settings: stores.settings })
      .from(stores)
      .where(eq(stores.id, storeId)),
  );
  const l = readLegal(s?.settings);
  const missing = missingLegalFields(l);
  const base = storeBaseUrl({
    slug: s?.slug ?? "",
    primaryDomain: await verifiedPrimaryDomain(storeId),
  });
  return (
    <main className="flex flex-col gap-6">
      <h1 className="text-2xl font-bold">מדיניות ונגישות</h1>
      <p className="max-w-2xl">
        לכל חנות יש הצהרת נגישות, מדיניות פרטיות ומדיניות ביטול עסקה, שנבנות
        אוטומטית מהפרטים שלכם ומהאפשרויות שהחנות משתמשת בהן (משלוחים, ערוצי
        צ׳אט, פיקסלים). הקישורים מופיעים בתחתית כל עמוד בחנות ובדף התשלום.
      </p>
      <p className="max-w-2xl rounded-md border border-amber-400 bg-amber-50 p-3 text-amber-950">
        אלה תבניות כלליות ולא ייעוץ משפטי. מומלץ לעבור עליהן עם עורך/ת דין לפני
        ההשקה.
      </p>
      {missing.length > 0 && (
        <p
          role="status"
          className="max-w-2xl rounded-md border border-red-400 bg-red-50 p-3 text-red-900"
        >
          חסרים פרטים שמופיעים בעמודים: {missing.join(", ")}.
        </p>
      )}
      <ul className="flex flex-wrap gap-4">
        {(Object.keys(LEGAL_PAGES) as (keyof typeof LEGAL_PAGES)[]).map((k) => (
          <li key={k}>
            <a href={`${base}/${k}`} target="_blank" className="underline">
              {LEGAL_PAGES[k]}
              <span className="sr-only"> (נפתח בחלון חדש)</span>
            </a>
          </li>
        ))}
      </ul>
      <LegalForm storeId={storeId} l={l} />
    </main>
  );
}
