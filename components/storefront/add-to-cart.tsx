"use client";

import { useActionState, useId, useState } from "react";
import {
  addToCartAction,
  type CartState,
} from "@/app/%5Fstore/[tenant]/cart/actions";
import { formatPrice } from "@/lib/catalog/money";
import { unitPer, UNITS, type UnitKey } from "@/lib/catalog/units";
import { track } from "@/components/storefront/marketing";

type V = {
  id: string;
  title: string;
  priceAgorot: number;
  compareAtAgorot?: number | null;
  inStock: boolean;
};

export function AddToCart({
  variants,
  unit = "unit",
}: {
  variants: V[];
  unit?: string;
}) {
  const [state, action, pending] = useActionState<CartState, FormData>(
    addToCartAction,
    {},
  );
  const firstAvailable = variants.find((v) => v.inStock)?.id;
  const [selected, setSelected] = useState(firstAvailable);
  const [qty, setQty] = useState(1);
  const qtyId = useId();
  const v = variants.find((x) => x.id === selected) ?? variants[0];
  const per = unitPer(unit);
  const onSale = v.compareAtAgorot != null && v.compareAtAgorot > v.priceAgorot;

  const price = (
    <p className="flex items-baseline gap-3 text-2xl" aria-live="polite">
      <span>
        {formatPrice(v.priceAgorot)}
        {per && <span className="text-base text-neutral-700"> {per}</span>}
      </span>
      {onSale && (
        <s className="text-lg text-neutral-600">
          <span className="sr-only">במקום </span>
          {formatPrice(v.compareAtAgorot!)}
        </s>
      )}
    </p>
  );

  if (!firstAvailable)
    return (
      <div className="flex flex-col gap-4">
        {price}
        <p role="status" className="font-semibold">
          המוצר אזל מהמלאי
        </p>
      </div>
    );
  return (
    <form
      action={action}
      onSubmit={() => {
        track({
          name: "AddToCart",
          id: v.id,
          qty,
          value: (v.priceAgorot * qty) / 100,
        });
      }}
      className="flex flex-col gap-6"
    >
      {price}
      {variants.length === 1 ? (
        <input type="hidden" name="variantId" value={v.id} />
      ) : (
        <fieldset className="flex flex-col gap-3">
          <legend className="mb-3 text-sm">
            <span className="text-neutral-700">אפשרות: </span>
            {v.title}
          </legend>
          <div className="flex flex-wrap gap-2">
            {variants.map((o) => (
              <label
                key={o.id}
                className={`relative cursor-pointer rounded-[var(--radius)] border px-4 py-2.5 text-sm transition-colors has-[:checked]:border-neutral-900 has-[:checked]:bg-neutral-900 has-[:checked]:text-white has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-current ${o.inStock ? "border-neutral-900/25 hover:border-neutral-900" : "cursor-not-allowed border-dashed border-neutral-900/25 text-neutral-600 line-through"}`}
              >
                <input
                  type="radio"
                  name="variantId"
                  value={o.id}
                  checked={selected === o.id}
                  onChange={() => setSelected(o.id)}
                  disabled={!o.inStock}
                  required
                  className="sr-only"
                />
                {o.title}
                {!o.inStock && <span className="sr-only"> (אזל)</span>}
              </label>
            ))}
          </div>
        </fieldset>
      )}
      <div className="flex flex-wrap items-end gap-3">
        <div className="flex flex-col gap-1 text-sm">
          <label htmlFor={qtyId}>
            כמות
            {unit !== "unit" && UNITS[unit as UnitKey] && (
              <span> ({UNITS[unit as UnitKey].label})</span>
            )}
          </label>
          <span className="flex h-12 items-center rounded-[var(--radius)] border border-neutral-900/25">
            <button
              type="button"
              onClick={() => setQty((q) => Math.max(1, q - 1))}
              className="grid h-full w-11 place-items-center text-lg"
              aria-label="יחידה אחת פחות"
            >
              −
            </button>
            <input
              id={qtyId}
              type="number"
              name="qty"
              min={1}
              max={9999}
              value={qty}
              onChange={(e) =>
                setQty(Math.min(9999, Math.max(1, Number(e.target.value) || 1)))
              }
              required
              className="h-full w-14 [appearance:textfield] bg-transparent text-center [&::-webkit-inner-spin-button]:appearance-none"
            />
            <button
              type="button"
              onClick={() => setQty((q) => Math.min(9999, q + 1))}
              className="grid h-full w-11 place-items-center text-lg"
              aria-label="יחידה אחת יותר"
            >
              +
            </button>
          </span>
        </div>
        <button
          disabled={pending}
          className="h-12 min-w-48 flex-1 rounded-[var(--radius)] bg-[var(--brand)] px-8 text-sm font-medium tracking-wide text-[var(--on-brand)] transition-opacity hover:opacity-90 disabled:opacity-60"
        >
          {pending ? "מוסיף..." : "הוספה לעגלה"}
        </button>
      </div>
      <p role="alert" aria-live="polite" className="min-h-6 text-red-700">
        {state.error}
      </p>
    </form>
  );
}
