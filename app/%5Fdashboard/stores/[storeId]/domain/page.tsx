import { connection } from "next/server";
import { eq } from "drizzle-orm";
import { requireStoreAccess } from "@/lib/auth/access";
import { stores } from "@/lib/db/schema";
import { withStore } from "@/lib/db/with-store";
import { listStoreDomains } from "@/lib/domains/service";
import { storeBaseUrl } from "@/lib/storefront/urls";
import {
  AddDomainForm,
  CheckDomainButton,
} from "@/components/dashboard/domain-forms";
import { primaryDomainAction, removeDomainAction } from "../domain-actions";

export const metadata = { title: "דומיין | איקומרס.ישראל" };

export default async function DomainPage({
  params,
}: {
  params: Promise<{ storeId: string }>;
}) {
  await connection();
  const { storeId } = await params;
  const { role } = await requireStoreAccess(storeId);
  const [s] = await withStore(storeId, (tx) =>
    tx.select({ slug: stores.slug }).from(stores).where(eq(stores.id, storeId)),
  );
  const platformUrl = storeBaseUrl({
    slug: s?.slug ?? "",
    primaryDomain: null,
  });
  const domains = await listStoreDomains(storeId);
  const canEdit = role !== "staff";

  return (
    <main className="flex flex-col gap-6">
      <h1 className="text-2xl font-bold">דומיין</h1>
      <p className="max-w-2xl">
        החנות כבר זמינה בכתובת{" "}
        <a href={platformUrl} className="underline" dir="ltr">
          {platformUrl.replace(/^https?:\/\//, "")}
        </a>
        . אפשר לחבר גם דומיין משלכם (למשל shop.example.co.il). הדומיין נקנה אצל
        רשם דומיינים, ואת רשומות ה-DNS מוסיפים בממשק שלו.
      </p>

      {domains.map((d) => (
        <section
          key={d.id}
          aria-label={`דומיין ${d.hostname}`}
          className="flex max-w-3xl flex-col gap-3 rounded-md border border-neutral-300 p-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-semibold" dir="ltr">
              {d.hostname}
            </h2>
            <span
              className={`rounded-full px-3 py-1 text-sm font-semibold ${
                d.verified
                  ? "bg-green-100 text-green-900"
                  : "bg-amber-100 text-amber-950"
              }`}
            >
              {d.verified
                ? d.isPrimary
                  ? "מחובר · ראשי"
                  : "מחובר"
                : "ממתין להגדרת DNS"}
            </span>
          </div>
          {!d.verified && (
            <>
              <p>
                מוסיפים אצל רשם הדומיין את הרשומות האלה, ואז לוחצים ״בדיקה
                עכשיו״:
              </p>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-start text-sm">
                  <caption className="sr-only">
                    רשומות DNS עבור {d.hostname}
                  </caption>
                  <thead>
                    <tr className="border-b border-neutral-400">
                      <th scope="col" className="p-2 text-start">
                        סוג
                      </th>
                      <th scope="col" className="p-2 text-start">
                        שם (Host)
                      </th>
                      <th scope="col" className="p-2 text-start">
                        ערך
                      </th>
                      <th scope="col" className="p-2 text-start">
                        למה
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {d.records.map((r) => (
                      <tr
                        key={r.type + r.name}
                        className="border-b border-neutral-200"
                      >
                        <td className="p-2 font-mono">{r.type}</td>
                        <td className="p-2 font-mono" dir="ltr">
                          {r.name}
                        </td>
                        <td className="p-2 font-mono break-all" dir="ltr">
                          {r.value}
                        </td>
                        <td className="p-2">{r.purpose}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {d.lastError && (
                <p className="text-sm text-neutral-700">
                  בדיקה אחרונה: {d.lastError}
                </p>
              )}
              {canEdit && (
                <CheckDomainButton
                  storeId={storeId}
                  domainId={d.id}
                  hostname={d.hostname}
                />
              )}
            </>
          )}
          {canEdit && (
            <div className="flex flex-wrap gap-3">
              {d.verified && !d.isPrimary && (
                <form action={primaryDomainAction}>
                  <input type="hidden" name="storeId" value={storeId} />
                  <input type="hidden" name="domainId" value={d.id} />
                  <button className="rounded-md border border-neutral-500 px-4 py-2">
                    הגדרה כדומיין ראשי
                  </button>
                </form>
              )}
              <form action={removeDomainAction}>
                <input type="hidden" name="storeId" value={storeId} />
                <input type="hidden" name="domainId" value={d.id} />
                <button
                  className="rounded-md border border-red-700 px-4 py-2 text-red-800"
                  aria-label={`הסרת הדומיין ${d.hostname}`}
                >
                  הסרה
                </button>
              </form>
            </div>
          )}
        </section>
      ))}

      {canEdit ? (
        <AddDomainForm storeId={storeId} />
      ) : (
        <p>רק בעלי החנות או מנהלים יכולים לחבר דומיין.</p>
      )}
    </main>
  );
}
