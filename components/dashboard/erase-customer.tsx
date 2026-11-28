"use client";

import { useActionState, useId } from "react";
import {
  eraseCustomerAction,
  type CState,
} from "@/app/%5Fdashboard/stores/[storeId]/customer-actions";

export function EraseCustomer({
  storeId,
  customerId,
  name,
}: {
  storeId: string;
  customerId: string;
  name: string;
}) {
  const [state, action, pending] = useActionState<CState, FormData>(
    eraseCustomerAction,
    {},
  );
  const id = useId();
  if (state.ok)
    return (
      <p role="status" className="text-green-800">
        {state.ok}
      </p>
    );
  return (
    <form action={action} className="flex flex-col gap-1">
      <input type="hidden" name="storeId" value={storeId} />
      <input type="hidden" name="customerId" value={customerId} />
      <label htmlFor={id} className="flex items-center gap-2 text-sm">
        <input id={id} type="checkbox" name="confirm" required />
        מאשר/ת מחיקה של {name}
      </label>
      <button
        disabled={pending}
        className="self-start rounded-md border border-red-700 px-3 py-1 text-sm font-semibold text-red-800"
      >
        מחיקת פרטים אישיים
      </button>
      {state.error && (
        <p role="alert" className="text-sm text-red-700">
          {state.error}
        </p>
      )}
    </form>
  );
}
