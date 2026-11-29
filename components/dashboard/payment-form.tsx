"use client";

import { useActionState, useState } from "react";
import {
  savePaymentAccountAction,
  type PState,
} from "@/app/%5Fdashboard/stores/[storeId]/payment-actions";
import type { PublicProvider } from "@/lib/payments/registry";

const input = "w-full rounded-md border border-neutral-400 px-3 py-2";

/** One form for every provider in the registry: fields come from the provider definition. */
export function PaymentAccountForm({
  storeId,
  providers,
  current,
}: {
  storeId: string;
  providers: PublicProvider[];
  current: { provider: string; publicRef: string; refunds: boolean } | null;
}) {
  const [state, action, pending] = useActionState<PState, FormData>(
    savePaymentAccountAction,
    {},
  );
  const [providerId, setProviderId] = useState(
    current?.provider ?? providers[0].id,
  );
  const def = providers.find((p) => p.id === providerId) ?? providers[0];
  const sameAsSaved = current?.provider === def.id;

  return (
    <form
      key={state.values ? JSON.stringify(state.values) : "saved"}
      action={action}
      className="flex max-w-xl flex-col gap-3"
    >
      <input type="hidden" name="storeId" value={storeId} />
      {providers.length > 1 ? (
        <label className="flex flex-col gap-1">
          ספק סליקה
          <select
            name="provider"
            value={providerId}
            onChange={(e) => setProviderId(e.target.value)}
            className={input}
          >
            {providers.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </select>
        </label>
      ) : (
        <input type="hidden" name="provider" value={def.id} />
      )}
      {def.fields.map((f) => {
        const saved =
          sameAsSaved && f.secret
            ? "שמור. השאירו ריק כדי לא לשנות"
            : f.required
              ? undefined
              : "לא חובה";
        return (
          <label key={f.name} className="flex flex-col gap-1">
            {f.label}
            <input
              name={f.name}
              type={f.secret && !f.required ? "password" : "text"}
              defaultValue={
                state.values?.[f.name] ??
                (!f.secret && sameAsSaved && f.name === def.fields[0].name
                  ? current?.publicRef
                  : "")
              }
              required={f.required && !(sameAsSaved && f.secret)}
              autoComplete="off"
              inputMode={f.inputMode}
              dir="ltr"
              className={input}
              placeholder={saved}
              aria-describedby={f.help ? `${f.name}-help` : undefined}
            />
            {f.help && (
              <span id={`${f.name}-help`} className="text-sm text-neutral-700">
                {f.help}
              </span>
            )}
          </label>
        );
      })}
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
        {sameAsSaved ? "עדכון המסוף" : "חיבור המסוף"}
      </button>
    </form>
  );
}
