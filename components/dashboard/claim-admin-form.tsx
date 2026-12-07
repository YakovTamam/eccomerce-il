"use client";

import { useActionState } from "react";
import {
  claimAdminAction,
  type ClaimState,
} from "@/app/%5Fdashboard/claim-admin/actions";

const field = "w-full rounded-md border border-neutral-400 px-3 py-2";

export function ClaimAdminForm() {
  const [state, action, pending] = useActionState<ClaimState, FormData>(
    claimAdminAction,
    {},
  );
  return (
    <form
      action={action}
      className="mx-auto flex w-full max-w-sm flex-col gap-4"
    >
      <h1 className="text-2xl font-bold">הקמת מנהל הפלטפורמה</h1>
      <p>
        הזינו את קוד ההקמה (<span dir="ltr">ADMIN_SETUP_TOKEN</span>) שהגדרתם
        ב-Vercel. החשבון המחובר כעת יהפוך למנהל. הדף נסגר אוטומטית לאחר ההקמה.
      </p>
      <label className="flex flex-col gap-1">
        קוד הקמה
        <input
          name="token"
          type="password"
          autoComplete="off"
          dir="ltr"
          required
          className={field}
        />
      </label>
      {state.error && (
        <p role="alert" className="text-red-700">
          {state.error}
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="rounded-md bg-black px-4 py-2 text-white disabled:opacity-60"
      >
        {pending ? "בודק…" : "הפוך אותי למנהל"}
      </button>
    </form>
  );
}
