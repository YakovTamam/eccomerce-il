"use client";

import { useActionState } from "react";
import {
  changeRoleAction,
  inviteAction,
  removeMemberAction,
  type TState,
} from "@/app/%5Fdashboard/stores/[storeId]/team-actions";

const input = "rounded-md border border-neutral-400 px-3 py-2";
const LABELS = { owner: "בעלים", admin: "מנהל/ת", staff: "עובד/ת" } as const;
type Role = keyof typeof LABELS;

const Msg = ({ s }: { s: TState }) => (
  <p
    role="status"
    aria-live="polite"
    className={`min-h-6 ${s.error ? "text-red-700" : "text-green-800"}`}
  >
    {s.error ?? s.ok}
  </p>
);

export function InviteForm({
  storeId,
  roles,
}: {
  storeId: string;
  roles: ("admin" | "staff")[];
}) {
  const [state, action, pending] = useActionState<TState, FormData>(
    inviteAction,
    {},
  );
  return (
    <form
      key={state.values ? JSON.stringify(state.values) : (state.ok ?? "new")}
      action={action}
      className="flex flex-wrap items-end gap-3"
    >
      <input type="hidden" name="storeId" value={storeId} />
      <label className="flex min-w-64 flex-1 flex-col gap-1">
        אימייל
        <input
          name="email"
          type="email"
          dir="ltr"
          required
          autoComplete="off"
          defaultValue={state.values?.email}
          className={input}
        />
      </label>
      <div className="flex flex-col gap-1">
        <label htmlFor="invite-role">תפקיד</label>
        <select
          id="invite-role"
          name="role"
          defaultValue={state.values?.role ?? "staff"}
          className={input}
        >
          {roles.map((r) => (
            <option key={r} value={r}>
              {LABELS[r]}
            </option>
          ))}
        </select>
      </div>
      <button
        disabled={pending}
        className="rounded-md bg-neutral-900 px-5 py-2 font-semibold text-white disabled:opacity-60"
      >
        שליחת הזמנה
      </button>
      <div className="w-full">
        <Msg s={state} />
      </div>
    </form>
  );
}

export function MemberControls({
  storeId,
  userId,
  name,
  role,
  assignable,
  canRemove,
  isSelf,
}: {
  storeId: string;
  userId: string;
  name: string;
  role: Role;
  assignable: Role[];
  canRemove: boolean;
  isSelf: boolean;
}) {
  const [rs, roleAct, rPending] = useActionState<TState, FormData>(
    changeRoleAction,
    {},
  );
  const [ds, delAct, dPending] = useActionState<TState, FormData>(
    removeMemberAction,
    {},
  );
  return (
    <div className="flex flex-wrap items-center gap-2">
      {assignable.length > 1 && (
        <form action={roleAct} className="flex items-center gap-2">
          <input type="hidden" name="storeId" value={storeId} />
          <input type="hidden" name="userId" value={userId} />
          <label className="sr-only" htmlFor={`role-${userId}`}>
            תפקיד של {name}
          </label>
          <select
            id={`role-${userId}`}
            name="role"
            defaultValue={role}
            className={input}
          >
            {assignable.map((r) => (
              <option key={r} value={r}>
                {LABELS[r]}
              </option>
            ))}
          </select>
          <button
            disabled={rPending}
            className="rounded-md border border-neutral-500 px-3 py-2"
          >
            עדכון
          </button>
        </form>
      )}
      {canRemove && (
        <form
          action={delAct}
          onSubmit={(e) => {
            if (
              !confirm(
                isSelf
                  ? "לעזוב את החנות? לא תהיה לך גישה אליה."
                  : `להסיר את ${name} מהצוות?`,
              )
            )
              e.preventDefault();
          }}
        >
          <input type="hidden" name="storeId" value={storeId} />
          <input type="hidden" name="userId" value={userId} />
          <button
            disabled={dPending}
            className="rounded-md border border-red-700 px-3 py-2 text-red-800"
            aria-label={isSelf ? "עזיבת החנות" : `הסרת ${name}`}
          >
            {isSelf ? "עזיבה" : "הסרה"}
          </button>
        </form>
      )}
      <Msg s={rs.error || rs.ok ? rs : ds} />
    </div>
  );
}
