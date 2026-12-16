"use client";

import { useActionState, useEffect, useRef } from "react";
import {
  askAssistantAction,
  createLinkCodeAction,
  type AssistantState,
} from "@/app/%5Fdashboard/stores/[storeId]/assistant-actions";

const SUGGESTIONS = [
  "כמה הזמנות ומכירות היו השבוע?",
  "אילו מוצרים כמעט אזלו מהמלאי?",
  "תוריד 10% מהמחיר של כל המוצרים בקטגוריה אחת",
  "תכין קופון של 15% לסוף השבוע",
];

export function AssistantComposer({ storeId }: { storeId: string }) {
  const [state, action, pending] = useActionState<AssistantState, FormData>(
    askAssistantAction,
    {},
  );
  const form = useRef<HTMLFormElement>(null);
  const box = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    if (state.ok) {
      form.current?.reset();
      box.current?.focus();
    }
  }, [state]);
  return (
    <form ref={form} action={action} className="flex flex-col gap-2">
      <input type="hidden" name="storeId" value={storeId} />
      <label htmlFor="assistant-text" className="font-semibold">
        מה לעשות בחנות?
      </label>
      <textarea
        ref={box}
        id="assistant-text"
        name="text"
        rows={3}
        required
        maxLength={4000}
        placeholder="למשל: תעלה את המחיר של החלה ב-2 ₪"
        className="w-full rounded-md border border-neutral-400 px-3 py-2"
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
            e.preventDefault();
            form.current?.requestSubmit();
          }
        }}
      />
      <div className="flex flex-wrap items-center gap-3">
        <button
          disabled={pending}
          className="rounded-md bg-neutral-900 px-5 py-2 font-semibold text-white disabled:opacity-60"
        >
          {pending ? "העוזר עובד על זה..." : "שליחה"}
        </button>
        <span className="text-sm text-neutral-600">
          Enter לשליחה · Shift+Enter לשורה חדשה
        </span>
      </div>
      <p role="alert" aria-live="polite" className="min-h-6 text-red-700">
        {state.error}
      </p>
      <div className="flex flex-col gap-2">
        <p id="assistant-ideas" className="text-sm text-neutral-700">
          רעיונות להתחלה:
        </p>
        <ul aria-labelledby="assistant-ideas" className="flex flex-wrap gap-2">
          {SUGGESTIONS.map((s) => (
            <li key={s}>
              <button
                type="button"
                onClick={() => {
                  if (box.current) {
                    box.current.value = s;
                    box.current.focus();
                  }
                }}
                className="rounded-full border border-neutral-300 px-3 py-1 text-sm hover:bg-neutral-100"
              >
                {s}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </form>
  );
}

const CHANNEL_NAME = { whatsapp: "וואטסאפ", telegram: "טלגרם" } as const;

export function LinkCodeForm({
  storeId,
  channel,
  target,
}: {
  storeId: string;
  channel: "whatsapp" | "telegram";
  /** Where to send the code: the store's WhatsApp number / Telegram bot username. */
  target: string;
}) {
  const [state, action, pending] = useActionState<AssistantState, FormData>(
    createLinkCodeAction,
    {},
  );
  return (
    <form action={action} className="flex flex-col gap-2">
      <input type="hidden" name="storeId" value={storeId} />
      <input type="hidden" name="channel" value={channel} />
      <button
        disabled={pending}
        className="self-start rounded-md border border-neutral-900 px-4 py-2 font-semibold disabled:opacity-60"
      >
        {state.code ? "קוד חדש" : `חיבור ה${CHANNEL_NAME[channel]} שלי`}
      </button>
      <div aria-live="polite">
        {state.code && (
          <div className="flex flex-col gap-1 rounded-md bg-neutral-100 p-3">
            <p>
              שלחו מה{CHANNEL_NAME[channel]} שלכם אל{" "}
              <bdi dir="ltr" className="font-semibold">
                {target}
              </bdi>{" "}
              את ההודעה:
            </p>
            <code className="self-start px-3 py-1 text-lg font-bold select-all">
              קישור {state.code.value}
            </code>
            <p className="text-sm text-neutral-700">
              הקוד בתוקף עד {state.code.until}. מי שישלח אותו יקבל גישה לעוזר
              בשמכם, אז אל תשתפו אותו.
            </p>
          </div>
        )}
        {state.error && <p className="text-red-700">{state.error}</p>}
      </div>
    </form>
  );
}
