"use client";

import { useEffect, useState } from "react";
import { deadlineState, timeLeft } from "@/lib/blocks/deadline";
import { WEEKDAYS_HE } from "@/lib/blocks/schemas";

/**
 * Weekly order deadline. The weekly rule is rendered on the server (works without JS); the numbers
 * are computed on the client once a minute, hidden from screen readers (no live announcements).
 */
export function OrderDeadline({
  eyebrow,
  heading,
  body,
  day,
  time,
  closedHours,
  closedText,
  cta,
}: {
  eyebrow: string;
  heading: string;
  body: string;
  day: number;
  time: string;
  closedHours: number;
  closedText: string;
  cta: { label: string; href: string } | null;
}) {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    // first tick right after mount (the server can't know the visitor's "now")
    const first = setTimeout(() => setNow(new Date()), 0);
    const id = setInterval(() => setNow(new Date()), 30_000);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, []);
  const st = now ? deadlineState(now, day, time, closedHours) : null;
  // open: time until the deadline; closed: time until orders reopen
  const left =
    st && now
      ? timeLeft(now, st.state === "closed" ? st.reopensAt : st.deadline)
      : null;
  const rule = `בכל יום ${WEEKDAYS_HE[day]} ב-${time}`;
  const closed = st?.state === "closed";

  const unit = (n: number, one: string, many: string) => (
    <div className="flex flex-col items-center gap-1 border-current/15 px-3 not-first:border-s md:px-6">
      <span className="store-heading text-5xl leading-none tabular-nums md:text-7xl">
        {String(n).padStart(2, "0")}
      </span>
      <span className="text-sm">{n === 1 ? one : many}</span>
    </div>
  );

  return (
    <section
      aria-label={eyebrow || heading}
      className="full-bleed bg-[var(--surface)] text-[var(--on-surface)]"
    >
      <div className="mx-auto grid max-w-6xl items-center gap-8 px-4 py-12 md:grid-cols-[1fr_auto] md:gap-12 md:py-16">
        <div className="flex flex-col items-start gap-3">
          {eyebrow && <p className="eyebrow">{eyebrow}</p>}
          <h2 className="store-heading text-3xl md:text-4xl">
            {closed ? "ההזמנות לשבוע הזה נסגרו" : heading}
          </h2>
          {closed && closedText ? (
            <p className="max-w-prose leading-relaxed">{closedText}</p>
          ) : (
            body && <p className="max-w-prose leading-relaxed">{body}</p>
          )}
          <p className="text-sm font-medium">ההזמנות נסגרות {rule}.</p>
          {cta && (
            <a
              href={cta.href}
              className="mt-2 inline-block rounded-[var(--radius)] bg-[var(--brand)] px-6 py-3 font-semibold text-[var(--on-brand)] no-underline"
            >
              {cta.label}
            </a>
          )}
        </div>
        <div
          aria-hidden="true"
          className="flex min-h-24 items-start justify-center"
        >
          {left && (
            <div className="flex flex-col items-center gap-3">
              {closed && <p className="text-sm font-medium">נפתחות שוב בעוד</p>}
              <div className="flex items-start">
                {unit(left.days, "יום", "ימים")}
                {unit(left.hours, "שעה", "שעות")}
                {unit(left.minutes, "דקה", "דקות")}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
