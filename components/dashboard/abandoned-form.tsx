"use client";

import { useActionState } from "react";
import {
  saveAbandonedAction,
  type AState,
} from "@/app/%5Fdashboard/stores/[storeId]/marketing-actions";

const DELAYS: [number, string][] = [
  [60, "שעה אחרי"],
  [180, "3 שעות אחרי"],
  [1440, "יום אחרי"],
];

export function AbandonedForm({
  storeId,
  enabled,
  delayMinutes,
  couponCode,
}: {
  storeId: string;
  enabled: boolean;
  delayMinutes: number;
  couponCode: string | null;
}) {
  const [state, action, pending] = useActionState<AState, FormData>(
    saveAbandonedAction,
    {},
  );
  return (
    <form
      key={state.values ? JSON.stringify(state.values) : "saved"}
      action={action}
      className="flex max-w-xl flex-col gap-3"
    >
      <input type="hidden" name="storeId" value={storeId} />
      <label className="flex items-center gap-2">
        <input
          type="checkbox"
          name="enabled"
          defaultChecked={state.values?.enabled ?? enabled}
        />
        לשלוח תזכורת במייל ללקוחות שלא השלימו תשלום
      </label>
      <label className="flex flex-col gap-1">
        מתי לשלוח
        <select
          name="delayMinutes"
          defaultValue={state.values?.delayMinutes ?? delayMinutes}
          className="rounded-md border border-neutral-400 px-3 py-2"
        >
          {DELAYS.map(([v, l]) => (
            <option key={v} value={v}>
              {l}
            </option>
          ))}
        </select>
      </label>
      <label className="flex flex-col gap-1">
        קופון לצרף לתזכורת (לא חובה)
        <input
          name="couponCode"
          defaultValue={state.values?.couponCode ?? couponCode ?? ""}
          dir="ltr"
          autoComplete="off"
          className="rounded-md border border-neutral-400 px-3 py-2"
          aria-describedby="ab-coupon-help"
        />
        <span id="ab-coupon-help" className="text-sm text-neutral-700">
          קוד קיים מעמוד ״קופונים״. הוא מוזכר במייל ומופעל אוטומטית בעגלה.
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
        className="self-start rounded-md bg-neutral-900 px-5 py-2 font-semibold text-white disabled:opacity-60"
      >
        שמירת התזכורות
      </button>
    </form>
  );
}
