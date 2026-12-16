"use client";

import { useEffect, useState } from "react";
import { israelInstant, timeLeftSeconds } from "@/lib/blocks/deadline";

/**
 * One-time launch countdown. The launch time is stated in plain text on the server (works without JS
 * and for screen readers); the ticking numbers are client-only and hidden from assistive tech.
 */
export function DropCountdown({
  eyebrow,
  heading,
  body,
  at,
  liveHeading,
  liveBody,
  cta,
}: {
  eyebrow: string;
  heading: string;
  body: string;
  at: string;
  liveHeading: string;
  liveBody: string;
  cta: { label: string; href: string } | null;
}) {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    const first = setTimeout(() => setNow(new Date()), 0);
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, []);
  const launch = israelInstant(at);
  const live = now !== null && now >= launch;
  const left = now && !live ? timeLeftSeconds(now, launch) : null;
  const [date, time] = at.split("T");
  const [, mo, d] = date.split("-");
  const when = `${d}.${mo} בשעה ${time}`;

  const units: [number | null, string][] = [
    [left?.days ?? null, "ימים"],
    [left?.hours ?? null, "שעות"],
    [left?.minutes ?? null, "דקות"],
    [left?.seconds ?? null, "שניות"],
  ];

  return (
    <section
      aria-label={eyebrow || heading}
      className="full-bleed bg-[var(--brand)] text-[var(--on-brand)]"
    >
      <div className="mx-auto flex max-w-6xl flex-col gap-10 px-4 py-14 md:py-20">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex flex-col gap-2">
            {eyebrow && <p className="eyebrow">{eyebrow}</p>}
            <h2 className="store-heading text-4xl leading-none md:text-6xl">
              {live && liveHeading ? liveHeading : heading}
            </h2>
          </div>
          {live ? (
            <p className="flex items-center gap-2 text-sm font-semibold">
              <span
                aria-hidden="true"
                className="size-2.5 rounded-full bg-[var(--surface)]"
              />
              באוויר עכשיו
            </p>
          ) : (
            <p className="text-sm font-medium">עולה ב-{when} (שעון ישראל)</p>
          )}
        </div>
        {!live && (
          <div
            aria-hidden="true"
            className={`grid grid-cols-4 border-y border-current/20 ${left ? "" : "invisible"}`}
          >
            {units.map(([n, label], i) => (
              <div
                key={label}
                className={`flex flex-col items-center gap-1 py-4 ${i ? "border-s border-current/20" : ""}`}
              >
                <span className="store-heading text-[15vw] leading-[0.9] tabular-nums md:text-[9rem]">
                  {String(n ?? 0).padStart(2, "0")}
                </span>
                <span className="text-xs md:text-sm">{label}</span>
              </div>
            ))}
          </div>
        )}
        <div className="flex flex-wrap items-center justify-between gap-6">
          {(live ? liveBody || body : body) && (
            <p className="max-w-xl leading-relaxed opacity-90">
              {live ? liveBody || body : body}
            </p>
          )}
          {cta && (
            <a
              href={cta.href}
              className="inline-block rounded-[var(--radius)] bg-[var(--surface)] px-7 py-3.5 font-semibold text-[var(--on-surface)] no-underline"
            >
              {cta.label}
            </a>
          )}
        </div>
      </div>
    </section>
  );
}
