import { connection } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { requireStoreAccess } from "@/lib/auth/access";
import { stores } from "@/lib/db/schema";
import { withStore } from "@/lib/db/with-store";
import { formatAgorot } from "@/lib/catalog/money";
import { attributionReport } from "@/lib/marketing/report";
import { readMarketingRaw } from "@/lib/marketing/settings";
import { storeBaseUrl } from "@/lib/storefront/urls";
import { verifiedPrimaryDomain } from "@/lib/tenancy/stores";
import { MarketingForm } from "@/components/dashboard/marketing-form";

export const metadata = { title: "שיווק | איקומרס.ישראל" };

const ymd = (d: Date) =>
  d.toLocaleDateString("en-CA", { timeZone: "Asia/Jerusalem" });
/** Last 30 days (Israel time), computed per request. */
function lastDays(n: number) {
  const now = Date.now();
  return {
    to: ymd(new Date(now)),
    from: ymd(new Date(now - (n - 1) * 86_400_000)),
  };
}
const dateParam = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .optional()
  .catch(undefined);

export default async function MarketingPage({
  params,
  searchParams,
}: {
  params: Promise<{ storeId: string }>;
  searchParams: Promise<{ from?: string; to?: string; by?: string }>;
}) {
  await connection();
  const { storeId } = await params;
  await requireStoreAccess(storeId);
  const sp = await searchParams;
  const def = lastDays(30);
  const to = dateParam.parse(sp.to) ?? def.to;
  const from = dateParam.parse(sp.from) ?? def.from;
  const by = sp.by === "campaign" ? "campaign" : "source";

  const [s] = await withStore(storeId, (tx) =>
    tx
      .select({ slug: stores.slug, settings: stores.settings })
      .from(stores)
      .where(eq(stores.id, storeId)),
  );
  const m = readMarketingRaw(s?.settings);
  const base = storeBaseUrl({
    slug: s?.slug ?? "",
    primaryDomain: await verifiedPrimaryDomain(storeId),
  });
  const report = await attributionReport(storeId, { from, to, groupBy: by });

  return (
    <main className="flex flex-col gap-10">
      <h1 className="text-2xl font-bold">שיווק</h1>

      <section aria-labelledby="feed-h" className="flex flex-col gap-2">
        <h2 id="feed-h" className="text-xl font-semibold">
          פיד מוצרים ל-Google ול-Meta
        </h2>
        <p>
          מוסיפים את הכתובת הזאת פעם אחת ב-Google Merchant Center (מקור נתונים →
          קובץ מתוזמן) וב-Meta Commerce Manager (קטלוג → מקור נתונים). הפיד
          מתעדכן לבד עם המוצרים הפעילים, המחירים והמלאי.
        </p>
        <code dir="ltr" className="self-start rounded bg-neutral-100 px-3 py-2">
          {base}/feeds/products.xml
        </code>
        <p className="text-sm text-neutral-700">
          מוצרים בלי תמונה לא נכללים בפיד (גוגל ומטא דוחים אותם).
        </p>
      </section>

      <section aria-labelledby="px-h" className="flex flex-col gap-3">
        <h2 id="px-h" className="text-xl font-semibold">
          פיקסלים ומדידה
        </h2>
        <MarketingForm
          storeId={storeId}
          metaPixelId={m.metaPixelId}
          googleTagId={m.googleTagId}
          hasCapi={!!m.metaCapiTokenEnc}
        />
      </section>

      <section aria-labelledby="rep-h" className="flex flex-col gap-3">
        <h2 id="rep-h" className="text-xl font-semibold">
          מאיפה הגיעו המכירות
        </h2>
        <form className="flex flex-wrap items-end gap-3">
          <label className="flex flex-col gap-1">
            מתאריך
            <input
              type="date"
              name="from"
              defaultValue={from}
              className="rounded-md border border-neutral-400 px-3 py-2"
            />
          </label>
          <label className="flex flex-col gap-1">
            עד תאריך
            <input
              type="date"
              name="to"
              defaultValue={to}
              className="rounded-md border border-neutral-400 px-3 py-2"
            />
          </label>
          <label className="flex flex-col gap-1">
            פילוח
            <select
              name="by"
              defaultValue={by}
              className="rounded-md border border-neutral-400 px-3 py-2"
            >
              <option value="source">לפי מקור</option>
              <option value="campaign">לפי קמפיין</option>
            </select>
          </label>
          <button className="rounded-md bg-neutral-900 px-5 py-2 font-semibold text-white">
            הצגה
          </button>
        </form>
        {report.rows.length === 0 ? (
          <p>אין מכירות בטווח הזה.</p>
        ) : (
          <table className="w-full max-w-4xl border-collapse text-start">
            <caption className="sr-only">
              הכנסות לפי מקור, {from} עד {to}
            </caption>
            <thead>
              <tr className="border-b border-neutral-400">
                <th scope="col" className="p-2 text-start">
                  מקור / ערוץ
                </th>
                {by === "campaign" && (
                  <th scope="col" className="p-2 text-start">
                    קמפיין
                  </th>
                )}
                <th scope="col" className="p-2 text-start">
                  הזמנות
                </th>
                <th scope="col" className="p-2 text-start">
                  הכנסות
                </th>
                <th scope="col" className="p-2 text-start">
                  ממוצע להזמנה
                </th>
                <th scope="col" className="p-2 text-start">
                  חלק מההכנסות
                </th>
              </tr>
            </thead>
            <tbody>
              {report.rows.map((r, i) => (
                <tr key={i} className="border-b border-neutral-200">
                  <td className="p-2" dir="auto">
                    {r.source === "(direct)"
                      ? "ישיר / לא ידוע"
                      : `${r.source} / ${r.medium}`}
                  </td>
                  {by === "campaign" && (
                    <td className="p-2" dir="auto">
                      {r.campaign ?? "—"}
                    </td>
                  )}
                  <td className="p-2">{r.orders}</td>
                  <td className="p-2">{formatAgorot(r.revenue_agorot)}</td>
                  <td className="p-2">{formatAgorot(r.avg_order_agorot)}</td>
                  <td className="p-2">{Math.round(r.share * 100)}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <p className="text-sm text-neutral-700">
          המקור נקבע לפי הביקור האחרון שהגיע מקמפיין, ממנוע חיפוש או מאתר אחר
          ב-30 הימים שלפני ההזמנה (תגי UTM). לפי תאריך התשלום.
        </p>
      </section>
    </main>
  );
}
