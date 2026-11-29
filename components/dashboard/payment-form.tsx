"use client";

import { useActionState } from "react";
import {
  savePaymentAccountAction,
  type PState,
} from "@/app/%5Fdashboard/stores/[storeId]/payment-actions";

const input = "w-full rounded-md border border-neutral-400 px-3 py-2";

export function CardcomForm({
  storeId,
  terminalNumber,
  hasPassword,
}: {
  storeId: string;
  terminalNumber?: string;
  hasPassword: boolean;
}) {
  const [state, action, pending] = useActionState<PState, FormData>(
    savePaymentAccountAction,
    {},
  );
  return (
    <form action={action} className="flex max-w-xl flex-col gap-3">
      <input type="hidden" name="storeId" value={storeId} />
      <label className="flex flex-col gap-1">
        מספר מסוף
        <input
          name="terminalNumber"
          defaultValue={state.values?.terminalNumber ?? terminalNumber}
          required
          inputMode="numeric"
          dir="ltr"
          className={input}
        />
      </label>
      <label className="flex flex-col gap-1">
        שם משתמש API
        <input
          name="apiName"
          defaultValue={state.values?.apiName ?? ""}
          required
          autoComplete="off"
          dir="ltr"
          className={input}
          aria-describedby="api-help"
        />
        <span id="api-help" className="text-sm text-neutral-700">
          מקבלים מקארדקום: בממשק הניהול של המסוף ← הגדרות ← ממשקים (API). נשמר
          מוצפן ולא מוצג שוב.
        </span>
      </label>
      <label className="flex flex-col gap-1">
        סיסמת API (לביצוע החזרים)
        <input
          name="apiPassword"
          type="password"
          autoComplete="off"
          dir="ltr"
          className={input}
          placeholder={
            hasPassword ? "שמורה. השאירו ריק כדי לא לשנות" : "לא חובה"
          }
        />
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
        className="self-start rounded-md bg-neutral-900 px-5 py-2 font-semibold text-white disabled:opacity-60"
      >
        {terminalNumber ? "עדכון המסוף" : "חיבור המסוף"}
      </button>
    </form>
  );
}
