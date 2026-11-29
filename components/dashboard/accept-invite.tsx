"use client";

import { useActionState } from "react";
import { acceptInviteAction } from "@/app/%5Fdashboard/invite/[token]/actions";

export function AcceptInvite({ token }: { token: string }) {
  const [state, action, pending] = useActionState(acceptInviteAction, {});
  return (
    <form action={action} className="flex flex-col items-start gap-3">
      <input type="hidden" name="token" value={token} />
      <button
        disabled={pending}
        className="rounded-md bg-neutral-900 px-5 py-2 font-semibold text-white disabled:opacity-60"
      >
        הצטרפות לצוות
      </button>
      <p role="alert" aria-live="polite" className="min-h-6 text-red-700">
        {state.error}
      </p>
    </form>
  );
}
