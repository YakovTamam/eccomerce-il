"use client";

import { useEffect, useState } from "react";
import {
  groupHours,
  openLabel,
  openState,
  type Hours,
} from "@/lib/blocks/hours";
import { wallClock } from "@/lib/blocks/deadline";
import { WEEKDAYS_HE } from "@/lib/blocks/schemas";

/**
 * Opening hours table (rendered on the server, works without JS) plus an "open now / opens at"
 * status and today's row, computed on the client in Israel time once a minute (the server can't
 * know the visitor's "now", and cached pages would go stale).
 */
export function StoreHours({ hours }: { hours: Hours }) {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    const first = setTimeout(() => setNow(new Date()), 0);
    const id = setInterval(() => setNow(new Date()), 60_000);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, []);
  const st = now ? openState(now, hours) : null;
  const today = now ? WEEKDAYS_HE[wallClock(now).weekday] : null;
  const rows = groupHours(hours);

  return (
    <div className="flex flex-col gap-4">
      <p
        className={`inline-flex min-h-7 items-center gap-2 self-start text-sm font-semibold ${st ? "" : "invisible"}`}
      >
        <span
          aria-hidden="true"
          className={`size-2 rounded-full ${st?.open ? "bg-current" : "border border-current"}`}
        />
        {st ? openLabel(st) : "\u00a0"}
      </p>
      <dl className="flex flex-col border-t border-current/20">
        {rows.map((r) => {
          // highlight the row that holds today ("ראשון–חמישי" contains "שלישי")
          const days = r.days.split("–");
          const from = WEEKDAYS_HE.indexOf(
            days[0] as (typeof WEEKDAYS_HE)[number],
          );
          const to = WEEKDAYS_HE.indexOf(
            (days[1] ?? days[0]) as (typeof WEEKDAYS_HE)[number],
          );
          const t = today ? WEEKDAYS_HE.indexOf(today) : -1;
          const isToday = t >= from && t <= to;
          return (
            <div
              key={r.days}
              className={`flex justify-between gap-4 border-b border-current/20 py-3 ${isToday ? "font-semibold" : ""}`}
            >
              <dt>
                {r.days}
                {isToday && <span className="sr-only"> (היום)</span>}
              </dt>
              <dd className="tabular-nums" dir="ltr">
                {r.hours}
              </dd>
            </div>
          );
        })}
      </dl>
    </div>
  );
}
