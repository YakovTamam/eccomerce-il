"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { Check, Copy, Pause, Play, Save } from "lucide-react";
import {
  activateStoreAction,
  addDomainAction,
  attachSubdomainsAction,
  checkDomainAction,
  createExampleStoresAction,
  planAction,
  monthlyFuelAction,
  adjustFuelAction,
  fuelConfigAction,
  suspendStoreAction,
  testEmailAction,
  whatsappAction,
  type AState,
} from "@/app/%5Fdashboard/admin/actions";

const Msg = ({ s }: { s: AState }) => (
  <p
    className="a-msg"
    role="status"
    aria-live="polite"
    data-tone={s.error ? "error" : "ok"}
  >
    {s.error ?? s.ok}
  </p>
);

export function SuspendControl({
  storeId,
  status,
  name,
}: {
  storeId: string;
  status: "active" | "suspended";
  name: string;
}) {
  const [state, action, pending] = useActionState<AState, FormData>(
    suspendStoreAction,
    {},
  );
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (state.ok) dialog.current?.close();
  }, [state.ok]);

  if (status === "suspended") {
    return (
      <form action={activateStoreAction}>
        <input type="hidden" name="storeId" value={storeId} />
        <button className="a-btn a-btn-primary">
          <Play size={16} aria-hidden="true" />
          הפעלה מחדש
        </button>
      </form>
    );
  }
  return (
    <>
      <button
        type="button"
        className="a-btn a-btn-danger"
        onClick={() => dialog.current?.showModal()}
      >
        <Pause size={16} aria-hidden="true" />
        השעיית חנות
      </button>
      <dialog ref={dialog} className="a-dialog" aria-labelledby="suspend-title">
        <form action={action}>
          <input type="hidden" name="storeId" value={storeId} />
          <h2 id="suspend-title" style={{ margin: 0, fontSize: 20 }}>
            להשעות את ״{name}״?
          </h2>
          <p className="a-muted" style={{ margin: 0 }}>
            החנות תפסיק להיות זמינה ללקוחות, בעלי העסק לא יוכלו לנהל אותה,
            וחיבורי Claude יתנתקו. הנתונים נשמרים, וההשעיה ניתנת לביטול בכל עת.
          </p>
          <label className="a-field">
            סיבת ההשעיה (נשמרת ביומן)
            <textarea
              name="reason"
              className="a-textarea"
              required
              minLength={3}
              maxLength={300}
            />
          </label>
          <Msg s={state} />
          <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
            <button
              type="button"
              className="a-btn"
              onClick={() => dialog.current?.close()}
            >
              ביטול
            </button>
            <button disabled={pending} className="a-btn a-btn-danger">
              {pending ? "משעה..." : "השעיה"}
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}

export function PlanForm({
  storeId,
  plan,
}: {
  storeId: string;
  plan: "basic" | "pro" | "growth";
}) {
  const [state, action, pending] = useActionState<AState, FormData>(
    planAction,
    {},
  );
  return (
    <form
      action={action}
      style={{
        display: "flex",
        gap: 8,
        alignItems: "flex-end",
        flexWrap: "wrap",
      }}
    >
      <input type="hidden" name="storeId" value={storeId} />
      <label className="a-field" style={{ minWidth: 150 }}>
        שינוי תוכנית
        <select name="plan" defaultValue={plan} className="a-select">
          <option value="basic">בסיס</option>
          <option value="pro">פרו</option>
          <option value="growth">צמיחה</option>
        </select>
      </label>
      <button disabled={pending} className="a-btn">
        <Save size={16} aria-hidden="true" />
        שמירה
      </button>
      <Msg s={state} />
    </form>
  );
}

const ils = (agorot: number | null | undefined) =>
  agorot === null || agorot === undefined ? "" : String(agorot / 100);
const row = {
  display: "flex",
  gap: 8,
  alignItems: "flex-end",
  flexWrap: "wrap",
} as const;

export function MonthlyFuelForm({
  storeId,
  monthly,
  planDefault,
}: {
  storeId: string;
  /** Override in agorot, or null for the plan's default. */
  monthly: number | null;
  planDefault: number;
}) {
  const [state, action, pending] = useActionState<AState, FormData>(
    monthlyFuelAction,
    {},
  );
  return (
    <form action={action} style={row}>
      <input type="hidden" name="storeId" value={storeId} />
      <label className="a-field" style={{ minWidth: 170 }}>
        דלק כלול בחודש (₪)
        <input
          name="monthly"
          type="number"
          min={0}
          step="0.01"
          defaultValue={ils(monthly)}
          placeholder={`ברירת מחדל: ${ils(planDefault)}`}
          className="a-input"
        />
      </label>
      <button disabled={pending} className="a-btn">
        <Save size={16} aria-hidden="true" />
        שמירה
      </button>
      <Msg s={state} />
    </form>
  );
}

export function AdjustFuelForm({ storeId }: { storeId: string }) {
  const [state, action, pending] = useActionState<AState, FormData>(
    adjustFuelAction,
    {},
  );
  return (
    <form action={action} style={row}>
      <input type="hidden" name="storeId" value={storeId} />
      <label className="a-field" style={{ minWidth: 120 }}>
        הוספת דלק (₪)
        <input
          name="amount"
          type="number"
          step="0.01"
          required
          placeholder="למשל 20 (או ‎-5)"
          className="a-input"
        />
      </label>
      <label className="a-field" style={{ minWidth: 160, flex: 1 }}>
        סיבה
        <input
          name="note"
          maxLength={200}
          placeholder="מתנת היכרות"
          className="a-input"
        />
      </label>
      <button disabled={pending} className="a-btn">
        <Save size={16} aria-hidden="true" />
        עדכון
      </button>
      <Msg s={state} />
    </form>
  );
}

export function FuelConfigForm({
  config,
}: {
  config: {
    rates: {
      inputPerM: number;
      cacheWritePerM: number;
      cacheReadPerM: number;
      outputPerM: number;
    };
    monthly: { basic: number; pro: number; growth: number };
    packages: number[];
    minToStart: number;
  };
}) {
  const [state, action, pending] = useActionState<AState, FormData>(
    fuelConfigAction,
    {},
  );
  const num = (name: string, label: string, v: number) => (
    <label className="a-field" style={{ minWidth: 150 }}>
      {label}
      <input
        name={name}
        type="number"
        min={0}
        step="0.01"
        required
        defaultValue={ils(v)}
        className="a-input"
      />
    </label>
  );
  return (
    <form
      action={action}
      style={{ display: "flex", flexDirection: "column", gap: 12 }}
    >
      <fieldset style={{ ...row, border: 0, padding: 0, margin: 0 }}>
        <legend className="a-muted">
          מחיר ללקוח, ₪ למיליון טוקנים (כולל מע״מ)
        </legend>
        {num("inputPerM", "קלט", config.rates.inputPerM)}
        {num("cacheWritePerM", "כתיבה למטמון", config.rates.cacheWritePerM)}
        {num("cacheReadPerM", "קריאה מהמטמון", config.rates.cacheReadPerM)}
        {num("outputPerM", "פלט", config.rates.outputPerM)}
      </fieldset>
      <fieldset style={{ ...row, border: 0, padding: 0, margin: 0 }}>
        <legend className="a-muted">דלק כלול בכל חודש (₪)</legend>
        {num("basic", "בסיס", config.monthly.basic)}
        {num("pro", "פרו", config.monthly.pro)}
        {num("growth", "צמיחה", config.monthly.growth)}
      </fieldset>
      <div style={row}>
        <label className="a-field" style={{ minWidth: 220 }}>
          חבילות טעינה (₪, מופרד בפסיקים)
          <input
            name="packages"
            required
            defaultValue={config.packages.map((p) => p / 100).join(", ")}
            className="a-input"
          />
        </label>
        {num("minToStart", "מינימום לתחילת תשובה (₪)", config.minToStart)}
      </div>
      <div style={row}>
        <button disabled={pending} className="a-btn">
          <Save size={16} aria-hidden="true" />
          שמירת תמחור
        </button>
        <Msg s={state} />
      </div>
    </form>
  );
}

export function DomainAddForm({ storeId }: { storeId: string }) {
  const [state, action, pending] = useActionState<AState, FormData>(
    addDomainAction,
    {},
  );
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.ok) ref.current?.reset();
  }, [state.ok]);
  return (
    <form
      ref={ref}
      action={action}
      style={{ display: "flex", flexDirection: "column", gap: 4 }}
    >
      <input type="hidden" name="storeId" value={storeId} />
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <label className="a-field" style={{ flex: 1, minWidth: 220 }}>
          הוספת דומיין פרטי
          <input
            name="hostname"
            dir="ltr"
            className="a-input"
            placeholder="shop.example.co.il"
            required
          />
        </label>
        <button
          disabled={pending}
          className="a-btn a-btn-primary"
          style={{ alignSelf: "flex-end" }}
        >
          הוספה
        </button>
      </div>
      <Msg s={state} />
    </form>
  );
}

export function WhatsappForm({
  storeId,
  account,
}: {
  storeId: string;
  account: {
    phoneNumberId: string;
    wabaId: string;
    displayPhone: string;
    status: "pending" | "active" | "disabled";
  } | null;
}) {
  const [state, action, pending] = useActionState<AState, FormData>(
    whatsappAction,
    {},
  );
  return (
    <form
      action={action}
      style={{
        display: "grid",
        gap: 14,
        gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
      }}
    >
      <input type="hidden" name="storeId" value={storeId} />
      <label className="a-field">
        Phone Number ID
        <input
          name="phoneNumberId"
          dir="ltr"
          className="a-input"
          defaultValue={account?.phoneNumberId}
          required
          inputMode="numeric"
        />
      </label>
      <label className="a-field">
        WhatsApp Business Account ID
        <input
          name="wabaId"
          dir="ltr"
          className="a-input"
          defaultValue={account?.wabaId}
          required
          inputMode="numeric"
        />
      </label>
      <label className="a-field">
        מספר תצוגה
        <input
          name="displayPhone"
          dir="ltr"
          className="a-input"
          defaultValue={account?.displayPhone}
          required
          placeholder="050-1234567"
        />
      </label>
      <label className="a-field">
        סטטוס
        <select
          name="status"
          className="a-select"
          defaultValue={account?.status ?? "pending"}
        >
          <option value="pending">ממתין להפעלה</option>
          <option value="active">פעיל</option>
          <option value="disabled">מושבת</option>
        </select>
      </label>
      <label className="a-field" style={{ gridColumn: "1 / -1" }}>
        טוקן גישה (System User)
        <input
          name="accessToken"
          type="password"
          dir="ltr"
          autoComplete="off"
          className="a-input"
          placeholder={
            account ? "•••••••• — השאירו ריק כדי לשמור את הקיים" : "הדביקו טוקן"
          }
          required={!account}
        />
        <small>נשמר מוצפן (AES-256-GCM) ולא מוצג שוב לאחר השמירה.</small>
      </label>
      <div
        style={{
          gridColumn: "1 / -1",
          display: "flex",
          gap: 12,
          alignItems: "center",
          flexWrap: "wrap",
        }}
      >
        <button disabled={pending} className="a-btn a-btn-primary">
          <Save size={16} aria-hidden="true" />
          {account ? "עדכון חיבור" : "חיבור חשבון"}
        </button>
        <Msg s={state} />
      </div>
    </form>
  );
}

export function CopyButton({ text, label }: { text: string; label: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className="a-btn a-btn-sm a-btn-ghost"
      aria-label={label}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setDone(true);
          setTimeout(() => setDone(false), 1600);
        } catch {}
      }}
    >
      {done ? (
        <Check size={16} aria-hidden="true" />
      ) : (
        <Copy size={16} aria-hidden="true" />
      )}
      <span role="status">{done ? "הועתק" : ""}</span>
    </button>
  );
}

export function AttachSubdomainsButton() {
  const [state, action, pending] = useActionState<AState, FormData>(
    attachSubdomainsAction,
    {},
  );
  return (
    <form
      action={action}
      style={{ display: "flex", flexDirection: "column", gap: 4 }}
    >
      <button
        disabled={pending}
        className="a-btn a-btn-primary"
        style={{ alignSelf: "flex-start" }}
      >
        {pending ? "מחבר..." : "חיבור כל החנויות ל-Vercel"}
      </button>
      <Msg s={state} />
    </form>
  );
}

export function ExampleStoresButton() {
  const [state, action, pending] = useActionState<AState, FormData>(
    createExampleStoresAction,
    {},
  );
  return (
    <form
      action={action}
      style={{ display: "flex", flexDirection: "column", gap: 4 }}
    >
      <button
        disabled={pending}
        className="a-btn a-btn-primary"
        style={{ alignSelf: "flex-start" }}
      >
        {pending ? "יוצר חנויות..." : "יצירת חנויות הדוגמה"}
      </button>
      <Msg s={state} />
    </form>
  );
}

export function TestEmailForm({ defaultTo }: { defaultTo: string }) {
  const [state, action, pending] = useActionState<AState, FormData>(
    testEmailAction,
    {},
  );
  return (
    <form
      action={action}
      style={{
        display: "flex",
        flexDirection: "column",
        gap: 8,
        maxWidth: 420,
      }}
    >
      <label className="a-field">
        לשלוח מייל בדיקה אל
        <input
          name="to"
          type="email"
          dir="ltr"
          defaultValue={defaultTo}
          className="a-input"
          required
        />
      </label>
      <button
        disabled={pending}
        className="a-btn a-btn-primary"
        style={{ alignSelf: "flex-start" }}
      >
        שליחת מייל בדיקה
      </button>
      <Msg s={state} />
    </form>
  );
}

export function DomainCheckButton({
  storeId,
  domainId,
  hostname,
}: {
  storeId: string;
  domainId: string;
  hostname: string;
}) {
  const [state, action, pending] = useActionState<AState, FormData>(
    checkDomainAction,
    {},
  );
  return (
    <form action={action} style={{ display: "inline-flex", gap: 6 }}>
      <input type="hidden" name="storeId" value={storeId} />
      <input type="hidden" name="domainId" value={domainId} />
      <button
        disabled={pending}
        className="a-btn a-btn-sm a-btn-primary"
        aria-label={`בדיקת DNS: ${hostname}`}
      >
        {pending ? "בודק..." : "בדיקת DNS"}
      </button>
      {(state.ok || state.error) && <Msg s={state} />}
    </form>
  );
}

type StorageResult = {
  provider?: string;
  url?: string;
  publicStatus?: number | null;
  publicError?: string | null;
  error?: string;
};

export function StorageTestForm() {
  const [res, setRes] = useState<StorageResult | null>(null);
  const [pending, setPending] = useState(false);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setPending(true);
    setRes(null);
    try {
      const r = await fetch("/api/admin/storage-test", {
        method: "POST",
        body: new FormData(e.currentTarget),
      });
      setRes(
        (await r.json().catch(() => ({
          error: `שגיאת שרת (HTTP ${r.status})`,
        }))) as StorageResult,
      );
    } catch (err) {
      setRes({ error: err instanceof Error ? err.message : String(err) });
    } finally {
      setPending(false);
    }
  }
  const publicOk = !!res?.publicStatus && res.publicStatus < 400;
  return (
    <form
      onSubmit={submit}
      style={{
        display: "flex",
        flexDirection: "column",
        gap: 8,
        maxWidth: 520,
      }}
    >
      <label className="a-field">
        תמונה לבדיקה (JPG, PNG, WebP, עד 5MB)
        <input
          name="file"
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif"
          className="a-input"
          required
        />
      </label>
      <button
        disabled={pending}
        className="a-btn a-btn-primary"
        style={{ alignSelf: "flex-start" }}
      >
        {pending ? "מעלה..." : "העלאת תמונת בדיקה"}
      </button>
      <div role="status" aria-live="polite">
        {res?.error && (
          <p className="a-msg" data-tone="error">
            {res.provider ? `ספק: ${res.provider} · ` : ""}
            {res.error}
          </p>
        )}
        {res?.url && (
          <>
            <p className="a-msg" data-tone="ok">
              ✓ ההעלאה הצליחה ({res.provider}).
            </p>
            <p className="a-msg" data-tone={publicOk ? "ok" : "error"}>
              {publicOk
                ? `✓ הכתובת הציבורית מחזירה את התמונה (HTTP ${res.publicStatus}).`
                : res.publicStatus
                  ? `✗ הקובץ נשמר, אבל הכתובת הציבורית מחזירה HTTP ${res.publicStatus}. בדקו את R2_PUBLIC_URL / חיבור הדומיין לדלי.`
                  : `✗ הקובץ נשמר, אבל הכתובת הציבורית לא נגישה (${res.publicError ?? "שגיאה"}). כנראה הדומיין של התמונות עוד לא מחובר.`}
            </p>
            <p dir="ltr" style={{ wordBreak: "break-all", fontSize: 13 }}>
              <a href={res.url} target="_blank" rel="noreferrer">
                {res.url}
              </a>
            </p>
            {publicOk && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={res.url}
                alt="תמונת הבדיקה שהועלתה"
                style={{ maxWidth: 240, borderRadius: 8 }}
              />
            )}
          </>
        )}
      </div>
    </form>
  );
}
