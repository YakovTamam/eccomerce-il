"use client";

import { useActionState } from "react";
import {
  addDomainAction,
  checkDomainAction,
  type DState,
} from "@/app/%5Fdashboard/stores/[storeId]/domain-actions";

const Msg = ({ s }: { s: DState }) => (
  <p
    role="status"
    aria-live="polite"
    className={`min-h-6 ${s.error ? "text-red-700" : "text-green-800"}`}
  >
    {s.error ?? s.ok}
  </p>
);

export function AddDomainForm({ storeId }: { storeId: string }) {
  const [state, action, pending] = useActionState<DState, FormData>(
    addDomainAction,
    {},
  );
  return (
    <form
      key={state.ok ?? state.value ?? "new"}
      action={action}
      className="flex max-w-xl flex-wrap items-end gap-3"
    >
      <input type="hidden" name="storeId" value={storeId} />
      <label className="flex min-w-64 flex-1 flex-col gap-1">
        הדומיין שלכם
        <input
          name="hostname"
          dir="ltr"
          required
          autoComplete="off"
          placeholder="shop.example.co.il"
          defaultValue={state.value}
          className="rounded-md border border-neutral-400 px-3 py-2"
        />
      </label>
      <button
        disabled={pending}
        className="rounded-md bg-neutral-900 px-5 py-2 font-semibold text-white disabled:opacity-60"
      >
        הוספת דומיין
      </button>
      <div className="w-full">
        <Msg s={state} />
      </div>
    </form>
  );
}

export function CheckDomainButton({
  storeId,
  domainId,
  hostname,
}: {
  storeId: string;
  domainId: string;
  hostname: string;
}) {
  const [state, action, pending] = useActionState<DState, FormData>(
    checkDomainAction,
    {},
  );
  return (
    <form action={action} className="flex flex-col gap-1">
      <input type="hidden" name="storeId" value={storeId} />
      <input type="hidden" name="domainId" value={domainId} />
      <button
        disabled={pending}
        className="self-start rounded-md bg-neutral-900 px-4 py-2 font-semibold text-white disabled:opacity-60"
        aria-label={`בדיקת הדומיין ${hostname}`}
      >
        {pending ? "בודק..." : "בדיקה עכשיו"}
      </button>
      <Msg s={state} />
    </form>
  );
}
