"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  connectTelegramAction,
  saveAiSettingsAction,
  sendHumanReplyAction,
  type ChatState,
} from "@/app/%5Fdashboard/stores/[storeId]/chat-actions";

const input = "w-full rounded-md border border-neutral-400 px-3 py-2";
const button =
  "self-start rounded-md bg-neutral-900 px-5 py-2 font-semibold text-white disabled:opacity-60";
const Msg = ({ s }: { s: ChatState }) => (
  <p
    role="alert"
    aria-live="polite"
    className={`min-h-6 ${s.error ? "text-red-700" : "text-green-800"}`}
  >
    {s.error ?? s.ok}
  </p>
);

/** Polls for new messages while the inbox is open (pauses when the tab is hidden). */
export function AutoRefresh({ ms = 4000 }: { ms?: number }) {
  const router = useRouter();
  useEffect(() => {
    const t = setInterval(() => {
      if (document.visibilityState === "visible") router.refresh();
    }, ms);
    return () => clearInterval(t);
  }, [router, ms]);
  return null;
}

export function HumanReplyForm({
  storeId,
  conversationId,
}: {
  storeId: string;
  conversationId: string;
}) {
  const [state, action, pending] = useActionState<ChatState, FormData>(
    sendHumanReplyAction,
    {},
  );
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.ok) ref.current?.reset();
  }, [state]);
  return (
    <form ref={ref} action={action} className="flex flex-col gap-2">
      <input type="hidden" name="storeId" value={storeId} />
      <input type="hidden" name="conversationId" value={conversationId} />
      <label className="flex flex-col gap-1">
        תשובה מהצוות
        <textarea
          name="text"
          rows={3}
          required
          maxLength={4000}
          className={input}
        />
      </label>
      <p className="text-sm text-neutral-700">
        כשאתם עונים, הסוכן מפסיק לענות בשיחה הזו עד שתחזירו אותה אליו.
      </p>
      <Msg s={state} />
      <button disabled={pending} className={button}>
        שליחה
      </button>
    </form>
  );
}

export function TelegramConnectForm({ storeId }: { storeId: string }) {
  const [state, action, pending] = useActionState<ChatState, FormData>(
    connectTelegramAction,
    {},
  );
  return (
    <form action={action} className="flex max-w-xl flex-col gap-2">
      <input type="hidden" name="storeId" value={storeId} />
      <label className="flex flex-col gap-1">
        טוקן הבוט מ-@BotFather
        <input
          name="token"
          required
          autoComplete="off"
          dir="ltr"
          className={input}
          aria-describedby="tg-help"
        />
      </label>
      <p id="tg-help" className="text-sm text-neutral-700">
        בטלגרם: פותחים את @BotFather ← /newbot ← בוחרים שם ← מעתיקים את הטוקן
        לכאן. הטוקן נשמר מוצפן.
      </p>
      <Msg s={state} />
      <button disabled={pending} className={button}>
        חיבור הבוט
      </button>
    </form>
  );
}

export function AiSettingsForm({
  storeId,
  s,
}: {
  storeId: string;
  s: { tone: string; hours: string; policies: string; voiceNotes: boolean };
}) {
  const [state, action, pending] = useActionState<ChatState, FormData>(
    saveAiSettingsAction,
    {},
  );
  return (
    <form action={action} className="flex max-w-xl flex-col gap-3">
      <input type="hidden" name="storeId" value={storeId} />
      <label className="flex flex-col gap-1">
        הטון של העסק
        <input
          name="tone"
          defaultValue={s.tone}
          maxLength={300}
          placeholder="חם ומשפחתי, פונים בגוף שני"
          className={input}
        />
      </label>
      <label className="flex flex-col gap-1">
        שעות פעילות
        <input
          name="hours"
          defaultValue={s.hours}
          maxLength={300}
          placeholder="א׳–ה׳ 7:00–19:00, ו׳ 7:00–14:00"
          className={input}
        />
      </label>
      <label className="flex flex-col gap-1">
        מדיניות משלוחים והחזרות
        <textarea
          name="policies"
          defaultValue={s.policies}
          maxLength={1500}
          rows={4}
          className={input}
        />
      </label>
      <label className="flex items-start gap-2">
        <input
          type="checkbox"
          name="voiceNotes"
          defaultChecked={s.voiceNotes}
          className="mt-1"
        />
        <span>
          לקבל הזמנות בהקלטה קולית
          <span className="block text-sm text-neutral-700">
            הקלטות של עד 2 דקות מתומללות לטקסט, והסוכן מטפל בהן כמו בהודעה
            כתובה. התמלול מופיע גם בתיבת השיחות.
          </span>
        </span>
      </label>
      <Msg s={state} />
      <button disabled={pending} className={button}>
        שמירה
      </button>
    </form>
  );
}

/** Dev-only: send a message "as a customer" through the real webhook pipeline. */
export function ChatSimulator({
  storeId,
  channels,
}: {
  storeId: string;
  channels: ("whatsapp" | "telegram")[];
}) {
  const router = useRouter();
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  if (!channels.length)
    return (
      <p className="text-sm text-neutral-700">
        חברו ערוץ כדי להשתמש בסימולטור.
      </p>
    );
  async function send(fd: FormData) {
    setBusy(true);
    setStatus("");
    const res = await fetch("/api/dev/chat-simulator", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        storeId,
        channel: fd.get("channel"),
        from: fd.get("from"),
        name: fd.get("name"),
        text: fd.get("share") === "on" ? undefined : fd.get("text"),
        sharePhone: fd.get("share") === "on" ? `+${fd.get("from")}` : undefined,
      }),
    });
    const j = (await res.json().catch(() => ({}))) as {
      delivered?: boolean;
      error?: string;
    };
    setStatus(
      j.delivered
        ? "נשלח. התשובה תופיע בתיבה בעוד רגע."
        : (j.error ?? "השליחה נכשלה"),
    );
    setBusy(false);
    router.refresh();
  }
  return (
    <form
      action={send}
      className="flex max-w-xl flex-col gap-2 rounded-md border border-dashed border-neutral-500 p-4"
    >
      <p className="font-semibold">סימולטור (סביבת פיתוח בלבד)</p>
      <div className="flex flex-wrap gap-3">
        <label className="flex flex-col gap-1">
          ערוץ
          <select name="channel" className={input}>
            {channels.map((c) => (
              <option key={c} value={c}>
                {c === "whatsapp" ? "וואטסאפ" : "טלגרם"}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1">
          מזהה לקוח (טלפון / chat id)
          <input
            name="from"
            defaultValue="972501234567"
            required
            dir="ltr"
            className={input}
          />
        </label>
        <label className="flex flex-col gap-1">
          שם
          <input name="name" defaultValue="דנה" required className={input} />
        </label>
      </div>
      <label className="flex flex-col gap-1">
        הודעת הלקוח
        <input
          name="text"
          defaultValue="אני רוצה 2 חלות לשישי, איסוף עצמי"
          className={input}
        />
      </label>
      <label className="flex items-center gap-2">
        <input type="checkbox" name="share" /> במקום טקסט: שיתוף מספר טלפון
        (טלגרם)
      </label>
      <p role="status" className="min-h-6">
        {status}
      </p>
      <button disabled={busy} className={button}>
        שליחה כלקוח
      </button>
    </form>
  );
}
