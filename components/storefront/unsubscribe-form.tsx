"use client";

import { useActionState } from "react";
import {
  unsubscribeAction,
  type UState,
} from "@/app/%5Fstore/[tenant]/unsubscribe/actions";

export function UnsubscribeForm({
  token,
  storeName,
}: {
  token: string;
  storeName: string;
}) {
  const [state, action, pending] = useActionState<UState, FormData>(
    unsubscribeAction,
    {},
  );
  if (state.done)
    return (
      <p role="status" className="text-lg">
        הוסרת מרשימת התפוצה של {storeName}. לא נשלח לך יותר הודעות שיווקיות.
        עדכונים על הזמנות שביצעת ימשיכו להגיע.
      </p>
    );
  return (
    <form action={action} className="flex flex-col items-start gap-3">
      <input type="hidden" name="t" value={token} />
      <p>להפסיק לקבל מ-{storeName} הודעות שיווקיות ותזכורות על עגלות?</p>
      <button
        disabled={pending}
        className="rounded-md bg-neutral-900 px-5 py-2 font-semibold text-white disabled:opacity-60"
      >
        הסרה מרשימת התפוצה
      </button>
      <p role="alert" aria-live="polite" className="min-h-6 text-red-700">
        {state.error}
      </p>
    </form>
  );
}
