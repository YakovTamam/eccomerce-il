"use client";

import { useActionState } from "react";
import {
  saveOfflinePaymentAction,
  type PState,
} from "@/app/%5Fdashboard/stores/[storeId]/payment-actions";
import {
  OFFLINE_METHODS,
  PAYMENT_METHOD_LABELS,
  type OfflinePayment,
} from "@/lib/payments/offline";

/** Cash / bank transfer / Bit: the store takes orders and marks them paid by hand (ADR 0038). */
export function OfflinePaymentForm({
  storeId,
  current,
}: {
  storeId: string;
  current: OfflinePayment;
}) {
  const [state, action, pending] = useActionState<PState, FormData>(
    saveOfflinePaymentAction,
    {},
  );
  // React resets a form after its action; on an error re-mount it with what was typed.
  const typed = state.values;
  const checked = typed ? (typed.methods ?? "").split(",") : current.methods;
  return (
    <form
      key={typed ? JSON.stringify(typed) : "saved"}
      action={action}
      className="flex max-w-xl flex-col gap-3"
    >
      <input type="hidden" name="storeId" value={storeId} />
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1 font-semibold">
          אילו אמצעים הלקוחות יכולים לבחור?
        </legend>
        {OFFLINE_METHODS.map((m) => (
          <label key={m} className="flex items-center gap-2">
            <input
              type="checkbox"
              name={`m_${m}`}
              defaultChecked={checked.includes(m)}
            />
            {PAYMENT_METHOD_LABELS[m]}
          </label>
        ))}
      </fieldset>
      <label className="flex flex-col gap-1">
        מה הלקוחות צריכים לדעת כדי לשלם
        <textarea
          name="instructions"
          rows={4}
          maxLength={600}
          defaultValue={typed?.instructions ?? current.instructions}
          aria-describedby="instr-hint"
          className="w-full rounded-md border border-neutral-400 px-3 py-2"
        />
        <span id="instr-hint" className="text-sm text-neutral-700">
          לדוגמה: מספר הטלפון לביט, או בנק, סניף ומספר חשבון, ועד מתי לשלם.
          הטקסט מוצג ללקוח בקופה, בעמוד ההזמנה ובאימייל.
        </span>
      </label>
      <p
        role="alert"
        aria-live="polite"
        className={`min-h-6 ${state.error ? "text-red-700" : "text-green-800"}`}
      >
        {state.error ?? state.ok}
      </p>
      <button
        disabled={pending}
        className="self-start rounded-md bg-black px-4 py-2 font-semibold text-white disabled:opacity-60"
      >
        שמירה
      </button>
    </form>
  );
}
