"use client";

import { useActionState } from "react";
import {
  resendVerificationAction,
  type VState,
} from "@/app/%5Fdashboard/account-actions";

/** Shown to signed-in users whose e-mail isn't verified yet. */
export function VerifyEmailBanner({
  email,
  verified,
}: {
  email: string;
  verified: boolean;
}) {
  const [state, action, pending] = useActionState<VState>(
    resendVerificationAction,
    {},
  );
  if (verified) return null;
  return (
    <section
      aria-label="אימות אימייל"
      className="flex flex-wrap items-center gap-3 rounded-md border border-amber-600 bg-amber-50 p-3 text-amber-950"
    >
      <p className="flex-1">
        עוד לא אימתת את כתובת האימייל <span dir="ltr">{email}</span>. בלי אימות
        אי אפשר לחבר מסוף סליקה.
      </p>
      <form action={action}>
        <button
          disabled={pending}
          className="rounded-md bg-amber-900 px-3 py-1.5 font-semibold text-white disabled:opacity-60"
        >
          שליחת קישור אימות
        </button>
      </form>
      <p role="status" aria-live="polite" className="w-full empty:hidden">
        {state.error ?? state.ok}
      </p>
    </section>
  );
}
