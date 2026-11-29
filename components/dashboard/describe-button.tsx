"use client";

import { useActionState } from "react";
import {
  describeProductsAction,
  type DescState,
} from "@/app/%5Fdashboard/stores/[storeId]/products/describe-actions";

export function DescribeButton({
  storeId,
  count,
}: {
  storeId: string;
  count: number;
}) {
  const [state, action, pending] = useActionState<DescState, FormData>(
    describeProductsAction,
    {},
  );
  if (count === 0 && !state.ok) return null;
  return (
    <form
      action={action}
      className="flex flex-col gap-1 rounded-md border border-neutral-300 p-3"
    >
      <input type="hidden" name="storeId" value={storeId} />
      <p>
        {count > 0
          ? `ל-${count} מוצרים אין תיאור (או שהוא קצר מאוד).`
          : "כל המוצרים עם תיאור."}{" "}
        ה-AI יכתוב תיאור מהפרטים שכבר יש (שם, קטגוריה, אפשרויות), עד 20 בכל פעם,
        ותאשרו לפני שזה עולה לחנות.
      </p>
      <button
        disabled={pending || count === 0}
        className="self-start rounded-md border border-neutral-800 px-4 py-2 disabled:opacity-60"
      >
        {pending ? "כותב תיאורים..." : "כתיבת תיאורים עם AI"}
      </button>
      <p
        role="status"
        aria-live="polite"
        className={state.error ? "text-red-700" : "text-green-800"}
      >
        {state.error ?? state.ok}{" "}
        {state.draftsHref && (
          <a href={state.draftsHref} className="underline">
            לטיוטות
          </a>
        )}
      </p>
    </form>
  );
}
