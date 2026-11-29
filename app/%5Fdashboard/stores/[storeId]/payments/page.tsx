import { connection } from "next/server";
import { requireStoreAccess } from "@/lib/auth/access";
import { paymentAccountStatus } from "@/lib/payments/store";
import { PaymentAccountForm } from "@/components/dashboard/payment-form";
import { publicProviderList } from "@/lib/payments/registry";
import { disconnectPaymentAccountAction } from "../payment-actions";

export const metadata = { title: "תשלומים | איקומרס.ישראל" };

export default async function PaymentsPage({
  params,
}: {
  params: Promise<{ storeId: string }>;
}) {
  await connection();
  const { storeId } = await params;
  const { role } = await requireStoreAccess(storeId);
  const s = await paymentAccountStatus(storeId);
  const canEdit = role !== "staff";
  return (
    <main className="flex flex-col gap-6">
      <h1 className="text-2xl font-bold">תשלומים</h1>
      <p className="max-w-2xl">
        הלקוחות משלמים בדף התשלום המאובטח של חברת הסליקה, והכסף נכנס ישירות
        לחשבון של העסק דרך המסוף שלכם. פרטי כרטיס האשראי לא עוברים דרכנו.
      </p>
      {s.connected ? (
        <section
          aria-labelledby="t-h"
          className="flex max-w-2xl flex-col gap-2 rounded-md border border-green-700 bg-green-50 p-4 text-green-950"
        >
          <h2 id="t-h" className="text-lg font-semibold">
            מסוף {s.providerLabel} מחובר
          </h2>
          <p>
            {s.publicRefLabel} <span dir="ltr">{s.publicRef}</span> ·{" "}
            {s.refunds
              ? "החזרים זמינים"
              : "החזרים לא זמינים (לא הוזנה סיסמת API)"}
          </p>
        </section>
      ) : (
        <p
          role="status"
          className="max-w-2xl rounded-md border border-amber-500 bg-amber-50 p-4 text-amber-950"
        >
          עוד לא חובר מסוף. עד שיחובר, לקוחות לא יוכלו לשלם בחנות. אין לכם מסוף?
          פותחים אחד בחברת סליקה שמופיעה ברשימה (היא מעבירה את הכסף לחשבון הבנק
          של העסק).
        </p>
      )}
      {canEdit ? (
        <>
          <PaymentAccountForm
            storeId={storeId}
            providers={publicProviderList()}
            current={
              s.connected
                ? {
                    provider: s.provider,
                    publicRef: s.publicRef,
                    refunds: s.refunds,
                  }
                : null
            }
          />
          {s.connected && (
            <form action={disconnectPaymentAccountAction}>
              <input type="hidden" name="storeId" value={storeId} />
              <button className="rounded-md border border-red-700 px-4 py-2 font-semibold text-red-800">
                ניתוק המסוף
              </button>
            </form>
          )}
        </>
      ) : (
        <p>רק בעלי החנות או מנהלים יכולים לשנות את הגדרות הסליקה.</p>
      )}
    </main>
  );
}
