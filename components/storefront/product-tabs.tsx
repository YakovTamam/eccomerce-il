"use client";

import { useId, useRef, useState } from "react";

/**
 * WAI-ARIA tabs (automatic activation): arrow keys move between tabs (RTL aware), Home/End jump.
 * Panels are rendered on the server and passed in; inactive ones are `hidden`.
 */
export function ProductTabs({
  labels,
  panels,
  heading,
}: {
  labels: string[];
  panels: React.ReactNode[];
  heading: string;
}) {
  const [i, setI] = useState(0);
  const base = useId();
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const n = labels.length;

  function select(j: number) {
    setI(j);
    refs.current[j]?.focus();
  }
  function onKey(e: React.KeyboardEvent) {
    const rtl = getComputedStyle(e.currentTarget).direction === "rtl";
    const next = rtl ? "ArrowLeft" : "ArrowRight";
    const prev = rtl ? "ArrowRight" : "ArrowLeft";
    if (e.key === next) select((i + 1) % n);
    else if (e.key === prev) select((i - 1 + n) % n);
    else if (e.key === "Home") select(0);
    else if (e.key === "End") select(n - 1);
    else return;
    e.preventDefault();
  }

  return (
    <div className="flex flex-col gap-6">
      {n > 1 && (
        <div
          role="tablist"
          aria-label={heading || "קטגוריות"}
          onKeyDown={onKey}
          className="-mx-4 flex [scrollbar-width:none] gap-1 overflow-x-auto px-4 md:justify-center"
        >
          {labels.map((l, j) => (
            <button
              key={j}
              ref={(el) => {
                refs.current[j] = el;
              }}
              type="button"
              role="tab"
              id={`${base}-t${j}`}
              aria-controls={`${base}-p${j}`}
              aria-selected={j === i}
              tabIndex={j === i ? 0 : -1}
              onClick={() => setI(j)}
              className={`shrink-0 border-b px-4 py-2 text-sm whitespace-nowrap transition ${
                j === i
                  ? "border-current font-semibold text-neutral-900"
                  : "border-transparent text-neutral-600 hover:text-neutral-900"
              }`}
            >
              {l}
            </button>
          ))}
        </div>
      )}
      {panels.map((p, j) => (
        <div
          key={j}
          role={n > 1 ? "tabpanel" : undefined}
          id={`${base}-p${j}`}
          aria-labelledby={n > 1 ? `${base}-t${j}` : undefined}
          hidden={j !== i}
        >
          {p}
        </div>
      ))}
    </div>
  );
}
