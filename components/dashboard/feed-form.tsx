"use client";

import { useActionState } from "react";
import {
  runFeedNowAction,
  saveFeedAction,
  type FeedState,
} from "@/app/%5Fdashboard/stores/[storeId]/products/import-actions";

const Msg = ({ s }: { s: FeedState }) => (
  <p
    role="status"
    aria-live="polite"
    className={`min-h-6 ${s.error ? "text-red-700" : "text-green-800"}`}
  >
    {s.error ?? s.ok}
  </p>
);

export function FeedForm({
  storeId,
  current,
}: {
  storeId: string;
  current: { url: string; createNew: boolean; updateDetails: boolean } | null;
}) {
  const [state, action, pending] = useActionState<FeedState, FormData>(
    saveFeedAction,
    {},
  );
  return (
    <form
      key={state.values?.url ?? state.ok ?? "f"}
      action={action}
      className="flex max-w-2xl flex-col gap-3"
    >
      <input type="hidden" name="storeId" value={storeId} />
      <label className="flex flex-col gap-1">
        קישור לקובץ המחירון של הספק (CSV או XLSX)
        <input
          name="url"
          type="url"
          dir="ltr"
          required
          placeholder="https://supplier.example.co.il/pricelist.csv"
          defaultValue={state.values?.url ?? current?.url}
          className="rounded-md border border-neutral-400 px-3 py-2"
        />
      </label>
      <label className="flex items-center gap-2">
        <input
          type="checkbox"
          name="createNew"
          defaultChecked={current?.createNew ?? false}
        />
        ליצור גם מוצרים חדשים (כטיוטות) כשמופיע מק״ט חדש
      </label>
      <label className="flex items-center gap-2">
        <input
          type="checkbox"
          name="updateDetails"
          defaultChecked={current?.updateDetails ?? false}
        />
        לעדכן גם שם, תיאור, קטגוריה ותמונות (מחיר ומלאי מתעדכנים תמיד)
      </label>
      <button
        disabled={pending}
        className="self-start rounded-md bg-neutral-900 px-5 py-2 font-semibold text-white disabled:opacity-60"
      >
        {pending ? "בודק את הקובץ..." : "שמירה ובדיקת הקובץ"}
      </button>
      <Msg s={state} />
      {state.detected && (
        <div className="rounded-md border border-neutral-300 p-3 text-sm">
          <p>
            זוהו {state.detected.products.toLocaleString("he-IL")} מוצרים
            {state.detected.errors > 0 &&
              ` · ${state.detected.errors} שורות עם בעיה`}
            . עמודות:
          </p>
          <ul className="list-disc ps-6">
            {state.detected.columns.map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ul>
        </div>
      )}
    </form>
  );
}

export function RunFeedNow({ storeId }: { storeId: string }) {
  const [state, action, pending] = useActionState<FeedState, FormData>(
    runFeedNowAction,
    {},
  );
  return (
    <form action={action} className="flex flex-col gap-1">
      <input type="hidden" name="storeId" value={storeId} />
      <button
        disabled={pending}
        className="self-start rounded-md border border-neutral-800 px-4 py-2 disabled:opacity-60"
      >
        {pending ? "מוריד את הקובץ..." : "לעדכן עכשיו"}
      </button>
      <Msg s={state} />
    </form>
  );
}
