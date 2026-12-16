"use client";

import { useState } from "react";

const TONES = {
  brand: "bg-[var(--brand)] text-[var(--on-brand)]",
  light: "bg-[var(--surface)] text-[var(--on-surface)]",
  dark: "bg-neutral-950 text-white",
} as const;

/**
 * A line of short phrases sliding sideways. Screen readers get the text once, as plain text; the
 * moving copy is hidden from them. A pause button stops it (WCAG 2.2.2), and under
 * prefers-reduced-motion it does not move at all (global rule in globals.css), so the button is hidden.
 */
export function Marquee({
  items,
  tone,
}: {
  items: string[];
  tone: keyof typeof TONES;
}) {
  const [paused, setPaused] = useState(false);
  // Repeat the phrases so one copy is wider than any screen, then show two copies for a seamless loop.
  const copy = Array.from({ length: Math.max(2, Math.ceil(8 / items.length)) })
    .flatMap(() => items)
    .map((t, i) => (
      <span key={i} className="flex items-center gap-6 pe-6">
        <span>{t}</span>
        <span aria-hidden="true" className="opacity-60">
          ✦
        </span>
      </span>
    ));
  return (
    <section
      aria-label="הודעות"
      className={`full-bleed relative overflow-hidden ${TONES[tone]}`}
    >
      <p className="sr-only">{items.join(" · ")}</p>
      <div aria-hidden="true" className="py-3 md:py-4">
        <div
          className="marquee-track store-heading flex w-max text-2xl whitespace-nowrap md:text-3xl"
          style={{ animationPlayState: paused ? "paused" : "running" }}
        >
          <div className="flex">{copy}</div>
          <div className="flex">{copy}</div>
        </div>
      </div>
      <button
        type="button"
        onClick={() => setPaused((p) => !p)}
        className={`absolute end-2 top-1/2 -translate-y-1/2 rounded-full px-3 py-1 text-xs font-semibold motion-reduce:hidden ${TONES[tone]} border border-current/40`}
      >
        {paused ? "הפעלה" : "עצירה"}
        <span className="sr-only"> של הטקסט הרץ</span>
      </button>
    </section>
  );
}
