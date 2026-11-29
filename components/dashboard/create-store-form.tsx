"use client";

import { useActionState } from "react";
import {
  createStoreAction,
  type CreateStoreState,
} from "@/app/%5Fdashboard/actions";
import { TEMPLATE_CHOICES } from "@/lib/demo/catalog";

export function CreateStoreForm({ rootHost }: { rootHost: string }) {
  const [state, action, pending] = useActionState<CreateStoreState, FormData>(
    createStoreAction,
    {},
  );
  const field = "w-full rounded-md border border-neutral-400 px-3 py-2";
  const card =
    "flex cursor-pointer flex-col overflow-hidden rounded-md border border-neutral-300 has-[:checked]:border-neutral-900 has-[:checked]:ring-2 has-[:checked]:ring-neutral-900 has-[:focus-visible]:outline has-[:focus-visible]:outline-2";
  return (
    <form action={action} className="flex flex-col gap-5">
      <div className="flex max-w-sm flex-col gap-4">
        <label className="flex flex-col gap-1">
          שם העסק
          <input name="name" required className={field} />
        </label>
        <label className="flex flex-col gap-1">
          כתובת החנות
          <span className="flex items-center gap-2" dir="ltr">
            <input
              name="slug"
              required
              dir="ltr"
              className={field}
              aria-describedby="slug-hint"
            />
            <span>.{rootHost}</span>
          </span>
          <span id="slug-hint" className="text-sm text-neutral-600">
            אותיות לטיניות קטנות, ספרות ומקף
          </span>
        </label>
      </div>
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1 font-semibold">להתחיל מתבנית</legend>
        <p className="text-sm text-neutral-700">
          תבנית מוסיפה עיצוב, דף בית, קטגוריות ומוצרי דוגמה (כטיוטות, שלא יוצגו
          ללקוחות עד שתערכו ותפרסמו אותם). אפשר לשנות הכול אחר כך.
        </p>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <label className={card}>
            <input
              type="radio"
              name="template"
              value="blank"
              defaultChecked
              className="sr-only"
            />
            <span
              className="flex aspect-[4/3] items-center justify-center bg-neutral-100 text-3xl text-neutral-500"
              aria-hidden="true"
            >
              +
            </span>
            <span className="p-2">
              <span className="block font-semibold">חנות ריקה</span>
              <span className="block text-sm text-neutral-700">
                בונים הכול מאפס
              </span>
            </span>
          </label>
          {TEMPLATE_CHOICES.map((t) => (
            <label key={t.key} className={card}>
              <input
                type="radio"
                name="template"
                value={t.key}
                className="sr-only"
              />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={t.image}
                alt="" /* decorative: the card's text names the template */
                className="aspect-[4/3] w-full object-cover"
                loading="lazy"
              />
              <span className="p-2">
                <span className="block font-semibold">{t.label}</span>
                <span className="block text-sm text-neutral-700">
                  {t.blurb}
                </span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      <p role="alert" aria-live="polite" className="min-h-6 text-red-700">
        {state.error}
      </p>
      <button
        disabled={pending}
        className="self-start rounded-md bg-black px-4 py-2 text-white disabled:opacity-60"
      >
        {pending ? "יוצר את החנות..." : "יצירת חנות"}
      </button>
    </form>
  );
}
