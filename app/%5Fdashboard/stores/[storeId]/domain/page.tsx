import { connection } from "next/server";
import { eq } from "drizzle-orm";
import { requireStoreAccess } from "@/lib/auth/access";
import { stores } from "@/lib/db/schema";
import { withStore } from "@/lib/db/with-store";
import { listStoreDomains } from "@/lib/domains/service";
import { storeBaseUrl } from "@/lib/storefront/urls";

export const metadata = { title: "דומיין | איקומרס.ישראל" };

/**
 * Read-only for merchants (ADR 0026): custom domains are added, checked and removed only by the
 * platform admin in /admin/stores/[id]. Kept so old links do not 404.
 */
export default async function DomainPage({
  params,
}: {
  params: Promise<{ storeId: string }>;
}) {
  await connection();
  const { storeId } = await params;
  await requireStoreAccess(storeId);
  const [s] = await withStore(storeId, (tx) =>
    tx.select({ slug: stores.slug }).from(stores).where(eq(stores.id, storeId)),
  );
  const platformUrl = storeBaseUrl({
    slug: s?.slug ?? "",
    primaryDomain: null,
  });
  const domains = await listStoreDomains(storeId);

  return (
    <main className="flex flex-col gap-6">
      <h1 className="text-2xl font-bold">דומיין</h1>
      <p className="max-w-2xl">
        החנות זמינה בכתובת{" "}
        <a href={platformUrl} className="underline" dir="ltr">
          {platformUrl.replace(/^https?:\/\//, "")}
        </a>
        .
      </p>
      {domains.length > 0 && (
        <ul className="flex max-w-2xl flex-col gap-2">
          {domains.map((d) => (
            <li
              key={d.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-neutral-300 p-3"
            >
              <span dir="ltr" className="font-semibold">
                {d.hostname}
              </span>
              <span className="text-sm">
                {d.verified
                  ? d.isPrimary
                    ? "מחובר · ראשי"
                    : "מחובר"
                  : "בהגדרה על ידי הצוות"}
              </span>
            </li>
          ))}
        </ul>
      )}
      <p className="max-w-2xl">
        רוצים דומיין משלכם (למשל shop.example.co.il)? צוות הפלטפורמה מחבר אותו
        עבורכם. פנו אלינו ונדאג לכל ההגדרות.
      </p>
    </main>
  );
}
