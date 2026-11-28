"use client";

import { useActionState } from "react";
import {
  saveLegalAction,
  type LState,
} from "@/app/%5Fdashboard/stores/[storeId]/legal-actions";
import type { LegalSettings } from "@/lib/legal/templates";

const input = "w-full rounded-md border border-neutral-400 px-3 py-2";

function Field({
  name,
  label,
  value,
  area,
  ltr,
  hint,
}: {
  name: keyof LegalSettings;
  label: string;
  value: string;
  area?: boolean;
  ltr?: boolean;
  hint?: string;
}) {
  const id = `legal-${name}`;
  return (
    <label className="flex flex-col gap-1" htmlFor={id}>
      {label}
      {area ? (
        <textarea
          id={id}
          name={name}
          defaultValue={value}
          rows={3}
          className={input}
          aria-describedby={hint ? `${id}-h` : undefined}
        />
      ) : (
        <input
          id={id}
          name={name}
          defaultValue={value}
          dir={ltr ? "ltr" : undefined}
          className={input}
          aria-describedby={hint ? `${id}-h` : undefined}
        />
      )}
      {hint && (
        <span id={`${id}-h`} className="text-sm text-neutral-700">
          {hint}
        </span>
      )}
    </label>
  );
}

export function LegalForm({
  storeId,
  l,
}: {
  storeId: string;
  l: LegalSettings;
}) {
  const [state, action, pending] = useActionState<LState, FormData>(
    saveLegalAction,
    {},
  );
  return (
    <form action={action} className="flex max-w-2xl flex-col gap-4">
      <input type="hidden" name="storeId" value={storeId} />
      <fieldset className="flex flex-col gap-3">
        <legend className="mb-2 text-lg font-semibold">פרטי העסק</legend>
        <Field
          name="businessName"
          label="שם העסק הרשמי"
          value={l.businessName}
        />
        <Field name="businessId" label="ח.פ. / ע.מ." value={l.businessId} ltr />
        <Field name="address" label="כתובת" value={l.address} />
        <Field name="phone" label="טלפון לפניות" value={l.phone} ltr />
        <Field name="email" label="אימייל לפניות" value={l.email} ltr />
      </fieldset>
      <fieldset className="flex flex-col gap-3">
        <legend className="mb-2 text-lg font-semibold">נגישות</legend>
        <Field
          name="accessibilityContactName"
          label="רכז/ת נגישות (שם)"
          value={l.accessibilityContactName}
        />
        <Field
          name="accessibilityContactPhone"
          label="טלפון של רכז/ת הנגישות"
          value={l.accessibilityContactPhone}
          ltr
        />
        <Field
          name="accessibilityContactEmail"
          label="אימייל של רכז/ת הנגישות"
          value={l.accessibilityContactEmail}
          ltr
        />
        <Field
          name="physicalAccessibility"
          label="הסדרי נגישות בחנות הפיזית (אם יש)"
          value={l.physicalAccessibility}
          area
          hint="למשל: כניסה ללא מדרגות, חניית נכים, שירותים נגישים."
        />
        <Field
          name="knownLimitations"
          label="מגבלות נגישות ידועות (אם יש)"
          value={l.knownLimitations}
          area
        />
      </fieldset>
      <fieldset className="flex flex-col gap-3">
        <legend className="mb-2 text-lg font-semibold">
          ביטול עסקה והחזרות
        </legend>
        <Field
          name="returnsNotes"
          label="הוראות נוספות של העסק"
          value={l.returnsNotes}
          area
          hint="למשל: החלפה בחנות תוך 30 יום. לא ניתן לגרוע מזכויות הצרכן לפי החוק."
        />
      </fieldset>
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
