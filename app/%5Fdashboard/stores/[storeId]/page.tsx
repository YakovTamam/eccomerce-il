import Link from "next/link";
import { connection } from "next/server";
import { eq } from "drizzle-orm";
import { requireStoreAccess } from "@/lib/auth/access";
import { stores } from "@/lib/db/schema";
import { withStore } from "@/lib/db/with-store";
import { storeChecklist } from "@/lib/onboarding/checklist";
import { storeBaseUrl } from "@/lib/storefront/urls";
import { verifiedPrimaryDomain } from "@/lib/tenancy/stores";
import { storeAutomation } from "@/lib/chat/automation-stats";
import { AutomationPie } from "@/components/charts/automation";

export const metadata = { title: "ראשי | איקומרס.ישראל" };

export default async function StoreHome({
  params,
}: {
  params: Promise<{ storeId: string }>;
}) {
  await connection();
  const { storeId } = await params;
  const { user } = await requireStoreAccess(storeId);
  const [s] = await withStore(storeId, (tx) =>
    tx
      .select({ name: stores.name, slug: stores.slug })
      .from(stores)
      .where(eq(stores.id, storeId)),
  );
  const url = storeBaseUrl({
    slug: s?.slug ?? "",
    primaryDomain: await verifiedPrimaryDomain(storeId),
  });
  const c = await storeChecklist(storeId, user);
  const ready = c.done === c.required;
  const auto = await storeAutomation(storeId);

  return (
    <main className="flex flex-col gap-6">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h1 className="text-2xl font-bold">{s?.name}</h1>
        <a href={url} className="underline" dir="ltr">
          {url.replace(/^https?:\/\//, "")}
        </a>
      </div>
      <section
        aria-labelledby="setup-h"
        className="flex max-w-3xl flex-col gap-3"
      >
        <h2 id="setup-h" className="text-xl font-semibold">
          {ready ? "החנות מוכנה למכירה" : "מה נשאר כדי להתחיל למכור"}
        </h2>
        <p>
          {c.done} מתוך {c.required} שלבי חובה הושלמו
        </p>
        <div
          role="progressbar"
          aria-label="התקדמות ההקמה"
          aria-valuemin={0}
          aria-valuemax={c.required}
          aria-valuenow={c.done}
          className="h-2 w-full overflow-hidden rounded-full bg-neutral-200"
        >
          <div
            className="h-full bg-green-700"
            style={{ width: `${(c.done / c.required) * 100}%` }}
          />
        </div>
        <ol className="flex flex-col divide-y divide-neutral-200 rounded-md border border-neutral-300">
          {c.steps.map((step) => (
            <li key={step.key} className="flex items-start gap-3 p-3">
              <span
                aria-hidden="true"
                className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-sm font-bold ${
                  step.done
                    ? "bg-green-700 text-white"
                    : "border-2 border-neutral-400 text-neutral-500"
                }`}
              >
                {step.done ? "✓" : ""}
              </span>
              <div className="flex-1">
                <p className="font-semibold">
                  <Link href={step.href} className="underline">
                    {step.title}
                  </Link>
                  <span className="sr-only">
                    {step.done ? " (הושלם)" : " (לא הושלם)"}
                  </span>
                  {step.optional && (
                    <span className="ms-2 text-sm font-normal text-neutral-600">
                      רשות
                    </span>
                  )}
                </p>
                <p className="text-sm text-neutral-700">{step.hint}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>
      <section
        aria-labelledby="auto-h"
        className="flex max-w-3xl flex-col gap-3 rounded-md border border-neutral-300 p-4"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="auto-h" className="text-xl font-semibold">
            אוטומציה ב-30 יום
          </h2>
          <Link href={`/stores/${storeId}/automation`} className="underline">
            לפירוט ויעילות
          </Link>
        </div>
        <p className="text-sm text-neutral-700">
          מי ענה ללקוחות בצ׳אט: חוקים קבועים, הסוכן החכם או הצוות שלכם.
        </p>
        <AutomationPie values={auto.totals} />
      </section>
    </main>
  );
}
