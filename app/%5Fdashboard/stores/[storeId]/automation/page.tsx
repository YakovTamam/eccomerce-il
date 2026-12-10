import Link from "next/link";
import { connection } from "next/server";
import { requireStoreAccess } from "@/lib/auth/access";
import { storeAutomation } from "@/lib/chat/automation-stats";
import {
  AutomationBars,
  AutomationPie,
  SPLIT_LABEL,
  SPLIT_ORDER,
  splitPercents,
} from "@/components/charts/automation";

export const metadata = { title: "אוטומציה | איקומרס.ישראל" };

const DEPT_LABEL: Record<string, string> = {
  orders: "הזמנות",
  info: "מידע (שעות, כתובת, משלוח, החזרות)",
  catalog: "מוצרים ומלאי",
  human: "העברה לצוות",
  ai: "הסוכן החכם (כללי)",
  other: "אחר",
};

function duration(sec: number): string {
  if (sec < 60) return `${sec} שניות`;
  if (sec < 3600) return `${Math.round(sec / 60)} דקות`;
  return `${Math.round(sec / 360) / 10} שעות`;
}

export default async function AutomationPage({
  params,
}: {
  params: Promise<{ storeId: string }>;
}) {
  await connection();
  const { storeId } = await params;
  await requireStoreAccess(storeId);
  const a = await storeAutomation(storeId);
  const orderPct = a.conversations
    ? Math.round((a.conversationsWithOrder / a.conversations) * 100)
    : 0;

  return (
    <main className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold">אוטומציה</h1>
        <p className="text-neutral-700">
          מי סגר את הפניות של הלקוחות בצ׳אט ב-30 הימים האחרונים: חוקים קבועים
          (מהירים ומדויקים), הסוכן החכם, או הצוות שלכם.
        </p>
      </div>

      <section
        aria-labelledby="split-h"
        className="flex flex-col gap-3 rounded-md border border-neutral-300 p-4"
      >
        <h2 id="split-h" className="text-xl font-semibold">
          חלוקה כוללת
        </h2>
        <AutomationPie values={a.totals} size={180} />
        <p className="text-sm text-neutral-700">
          סה״כ {a.total} תשובות · {a.automatedPct}% נסגרו בלי מגע אדם.
        </p>
      </section>

      <section
        aria-labelledby="eff-h"
        className="flex flex-col gap-3 rounded-md border border-neutral-300 p-4"
      >
        <h2 id="eff-h" className="text-xl font-semibold">
          יעילות
        </h2>
        <dl className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <dt className="text-sm text-neutral-700">
              זמן תגובה ראשונה (חציון)
            </dt>
            <dd className="text-2xl font-bold">
              {a.medianFirstReplySec === null
                ? "—"
                : duration(a.medianFirstReplySec)}
            </dd>
          </div>
          <div>
            <dt className="text-sm text-neutral-700">שיחות שהסתיימו בהזמנה</dt>
            <dd className="text-2xl font-bold">
              {a.conversations ? `${orderPct}%` : "—"}
            </dd>
            <dd className="text-sm text-neutral-700">
              {a.conversationsWithOrder} מתוך {a.conversations} שיחות
            </dd>
          </div>
          <div>
            <dt className="text-sm text-neutral-700">הועברו לצוות</dt>
            <dd className="text-2xl font-bold">{a.totals.human}</dd>
            <dd className="text-sm text-neutral-700">
              כולל תשובות שלכם מתיבת השיחות
            </dd>
          </div>
        </dl>
      </section>

      <section
        aria-labelledby="daily-h"
        className="flex flex-col gap-3 rounded-md border border-neutral-300 p-4"
      >
        <h2 id="daily-h" className="text-xl font-semibold">
          לפי יום
        </h2>
        <AutomationBars days={a.days} />
      </section>

      <section
        aria-labelledby="dept-h"
        className="flex flex-col gap-3 rounded-md border border-neutral-300 p-4"
      >
        <h2 id="dept-h" className="text-xl font-semibold">
          לפי נושא
        </h2>
        {a.departments.length === 0 ? (
          <p className="text-neutral-700">עדיין אין נתונים.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-start text-sm">
              <thead>
                <tr className="border-b border-neutral-300">
                  <th scope="col" className="p-2 text-start">
                    נושא
                  </th>
                  {SPLIT_ORDER.map((k) => (
                    <th key={k} scope="col" className="p-2 text-start">
                      {SPLIT_LABEL[k]}
                    </th>
                  ))}
                  <th scope="col" className="p-2 text-start">
                    סה״כ
                  </th>
                </tr>
              </thead>
              <tbody>
                {a.departments.map((d) => {
                  const p = splitPercents(d.split);
                  return (
                    <tr
                      key={d.department}
                      className="border-b border-neutral-200"
                    >
                      <th scope="row" className="p-2 text-start font-medium">
                        {DEPT_LABEL[d.department] ?? d.department}
                      </th>
                      {SPLIT_ORDER.map((k) => (
                        <td key={k} className="p-2 tabular-nums">
                          {d.split[k]}{" "}
                          <span className="text-neutral-600">({p[k]}%)</span>
                        </td>
                      ))}
                      <td className="p-2 font-semibold tabular-nums">
                        {d.total}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section
        aria-labelledby="unrec-h"
        className="flex flex-col gap-3 rounded-md border border-neutral-300 p-4"
      >
        <h2 id="unrec-h" className="text-xl font-semibold">
          שאלות שעוד אין להן חוק
        </h2>
        <p className="text-sm text-neutral-700">
          הודעות שהסוכן החכם ענה עליהן כי אף חוק לא התאים. מספרים וכתובות
          הוסתרו. כדאי להשלים מידע חסר ב
          <Link href={`/stores/${storeId}/channels`} className="underline">
            הגדרות הצ׳אט
          </Link>{" "}
          (שעות פעילות, מדיניות) כדי שיותר שאלות ייענו מיד.
        </p>
        {a.unrecognized.length === 0 ? (
          <p className="text-neutral-700">אין עדיין.</p>
        ) : (
          <ol className="flex flex-col divide-y divide-neutral-200">
            {a.unrecognized.map((u) => (
              <li
                key={u.snippet}
                className="flex items-baseline justify-between gap-3 py-2"
              >
                <span>&quot;{u.snippet}&quot;</span>
                <span className="shrink-0 text-sm text-neutral-600 tabular-nums">
                  ×{u.n}
                </span>
              </li>
            ))}
          </ol>
        )}
      </section>
    </main>
  );
}
