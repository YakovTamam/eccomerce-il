import { connection } from "next/server";
import { requireStoreAccess } from "@/lib/auth/access";
import { listCustomers } from "@/lib/customers/service";
import { EraseCustomer } from "@/components/dashboard/erase-customer";

export const metadata = { title: "לקוחות | איקומרס.ישראל" };

const date = (d: Date) =>
  d.toLocaleDateString("he-IL", { timeZone: "Asia/Jerusalem" });

export default async function CustomersPage({
  params,
  searchParams,
}: {
  params: Promise<{ storeId: string }>;
  searchParams: Promise<{ q?: string }>;
}) {
  await connection();
  const { storeId } = await params;
  const { role } = await requireStoreAccess(storeId);
  const q = String((await searchParams).q ?? "").slice(0, 100);
  const rows = await listCustomers(storeId, q);
  return (
    <main className="flex flex-col gap-6">
      <h1 className="text-2xl font-bold">לקוחות</h1>
      <p className="max-w-3xl text-neutral-700">
        לקוח שמבקש למחוק את פרטיו: מוחקים כאן. השם, הטלפון, האימייל, הכתובות
        וההתכתבויות נמחקים; ההזמנות עצמן נשמרות (חובה לפי דיני המס) בלי פרטים
        מזהים. הפעולה לא הפיכה ונרשמת ביומן השינויים.
      </p>
      <form className="flex flex-wrap items-end gap-2" role="search">
        <label className="flex flex-col gap-1">
          חיפוש לפי שם, טלפון או אימייל
          <input
            name="q"
            defaultValue={q}
            className="rounded-md border border-neutral-400 px-3 py-2"
          />
        </label>
        <button className="rounded-md bg-neutral-900 px-4 py-2 font-semibold text-white">
          חיפוש
        </button>
      </form>
      {rows.length === 0 ? (
        <p>לא נמצאו לקוחות.</p>
      ) : (
        <table className="w-full border-collapse">
          <caption className="sr-only">רשימת לקוחות</caption>
          <thead>
            <tr className="border-b border-neutral-400">
              <th scope="col" className="p-2 text-start">
                שם
              </th>
              <th scope="col" className="p-2 text-start">
                טלפון
              </th>
              <th scope="col" className="p-2 text-start">
                אימייל
              </th>
              <th scope="col" className="p-2 text-start">
                הזמנות
              </th>
              <th scope="col" className="p-2 text-start">
                דיוור
              </th>
              {role !== "staff" && (
                <th scope="col" className="p-2 text-start">
                  פרטיות
                </th>
              )}
            </tr>
          </thead>
          <tbody>
            {rows.map((c) => (
              <tr key={c.id} className="border-b border-neutral-200 align-top">
                <th scope="row" className="p-2 text-start font-normal">
                  {c.name}
                </th>
                <td className="p-2" dir="ltr">
                  {c.erased ? "—" : c.phone}
                </td>
                <td className="p-2" dir="ltr">
                  {c.email ?? "—"}
                </td>
                <td className="p-2">{c.orders}</td>
                <td className="p-2">
                  {c.marketingOptIn
                    ? `אישר/ה ב-${c.optInAt ? date(c.optInAt) : "?"}`
                    : "לא"}
                </td>
                {role !== "staff" && (
                  <td className="p-2">
                    {c.erased ? (
                      "נמחק"
                    ) : (
                      <EraseCustomer
                        storeId={storeId}
                        customerId={c.id}
                        name={c.name}
                      />
                    )}
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </main>
  );
}
