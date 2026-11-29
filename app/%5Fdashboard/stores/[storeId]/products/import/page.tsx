import { connection } from "next/server";
import Link from "next/link";
import { requireStoreAccess } from "@/lib/auth/access";
import { listImports } from "@/lib/catalog/import/service";
import { ProductImport } from "@/components/dashboard/product-import";

export const metadata = { title: "ייבוא מוצרים | איקומרס.ישראל" };

const STATUS: Record<string, string> = {
  receiving: "בהכנה",
  running: "בתהליך",
  done: "הסתיים",
  cancelled: "בוטל",
};
const when = (d: Date) =>
  d.toLocaleString("he-IL", {
    timeZone: "Asia/Jerusalem",
    dateStyle: "short",
    timeStyle: "short",
  });

export default async function ImportPage({
  params,
}: {
  params: Promise<{ storeId: string }>;
}) {
  await connection();
  const { storeId } = await params;
  await requireStoreAccess(storeId);
  const recent = await listImports(storeId);
  return (
    <main className="flex flex-col gap-8">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h1 className="text-2xl font-bold">ייבוא מוצרים מקובץ</h1>
        <Link href={`/stores/${storeId}/products`} className="underline">
          חזרה למוצרים
        </Link>
      </div>
      <p className="max-w-3xl">
        מעלים אלפי מוצרים בבת אחת, ומעדכנים מחירים ומלאי בכל פעם שמעלים את הקובץ
        מחדש. ההתאמה היא לפי מק״ט: מק״ט שכבר קיים מתעדכן, מק״ט חדש נוצר כמוצר
        חדש.
      </p>
      <ProductImport storeId={storeId} />
      {recent.length > 0 && (
        <section
          aria-labelledby="hist-h"
          className="flex max-w-3xl flex-col gap-2"
        >
          <h2 id="hist-h" className="text-xl font-semibold">
            ייבואים אחרונים
          </h2>
          <table className="w-full border-collapse text-start text-sm">
            <thead>
              <tr className="border-b border-neutral-400">
                <th scope="col" className="p-2 text-start">
                  קובץ
                </th>
                <th scope="col" className="p-2 text-start">
                  מתי
                </th>
                <th scope="col" className="p-2 text-start">
                  מצב
                </th>
                <th scope="col" className="p-2 text-start">
                  נוצרו
                </th>
                <th scope="col" className="p-2 text-start">
                  עודכנו
                </th>
                <th scope="col" className="p-2 text-start">
                  לא יובאו
                </th>
              </tr>
            </thead>
            <tbody>
              {recent.map((r) => (
                <tr key={r.id} className="border-b border-neutral-200">
                  <td className="p-2" dir="auto">
                    {r.fileName}
                  </td>
                  <td className="p-2">{when(r.createdAt)}</td>
                  <td className="p-2">
                    {STATUS[r.status]}
                    {r.status === "running" && ` (${r.processed}/${r.total})`}
                  </td>
                  <td className="p-2">{r.created}</td>
                  <td className="p-2">{r.updated}</td>
                  <td className="p-2">{r.failed}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
    </main>
  );
}
