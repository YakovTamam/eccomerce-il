"use client";

import { useActionState } from "react";
import {
  saveMarketingAction,
  type MState,
} from "@/app/%5Fdashboard/stores/[storeId]/marketing-actions";

const input = "w-full rounded-md border border-neutral-400 px-3 py-2";

export function MarketingForm({
  storeId,
  metaPixelId,
  googleTagId,
  hasCapi,
}: {
  storeId: string;
  metaPixelId: string | null;
  googleTagId: string | null;
  hasCapi: boolean;
}) {
  const [state, action, pending] = useActionState<MState, FormData>(
    saveMarketingAction,
    {},
  );
  return (
    <form action={action} className="flex max-w-xl flex-col gap-4">
      <input type="hidden" name="storeId" value={storeId} />
      <label className="flex flex-col gap-1">
        מזהה פיקסל של Meta
        <input
          name="metaPixelId"
          defaultValue={metaPixelId ?? ""}
          inputMode="numeric"
          dir="ltr"
          className={input}
          aria-describedby="meta-help"
        />
        <span id="meta-help" className="text-sm text-neutral-700">
          ב-Meta Events Manager → מקורות נתונים → המספר של הפיקסל.
        </span>
      </label>
      <label className="flex flex-col gap-1">
        מזהה תג של Google (G-… או AW-…)
        <input
          name="googleTagId"
          defaultValue={googleTagId ?? ""}
          dir="ltr"
          className={input}
        />
      </label>
      <label className="flex flex-col gap-1">
        טוקן Meta Conversions API (לא חובה)
        <input
          name="capiToken"
          type="password"
          autoComplete="off"
          dir="ltr"
          placeholder={hasCapi ? "שמור. השאירו ריק כדי לא לשנות" : ""}
          className={input}
          aria-describedby="capi-help"
        />
        <span id="capi-help" className="text-sm text-neutral-700">
          שולח רכישות גם מהשרת, כדי שלא ילכו לאיבוד בגלל חוסמי פרסומות. נשמר
          מוצפן ולא מוצג שוב.
        </span>
      </label>
      {hasCapi && (
        <label className="flex items-center gap-2">
          <input type="checkbox" name="clearCapi" />
          הסרת הטוקן השמור
        </label>
      )}
      <p className="text-sm text-neutral-700">
        הפיקסלים נטענים בחנות רק אחרי שהגולש מאשר בבאנר העוגיות.
      </p>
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
        שמירה
      </button>
    </form>
  );
}
