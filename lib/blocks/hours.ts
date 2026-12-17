import { WEEKDAYS_HE } from "./schemas";
import { wallClock } from "./deadline";

/**
 * Weekly opening hours for the store_visit block. Index 0 = Sunday … 6 = Saturday, null = closed.
 * Pure: the storefront evaluates "open now" on the client every minute (Israel time), tests pin `now`.
 */
export type Hours = ({ open: string; close: string } | null)[];

const mins = (t: string) => {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
};

/** Consecutive days with the same hours, Sunday first: "ראשון–חמישי 10:00–20:00", "שבת סגור". */
export function groupHours(hours: Hours) {
  const key = (i: number) =>
    hours[i] ? `${hours[i]!.open}–${hours[i]!.close}` : "סגור";
  const rows: { days: string; hours: string }[] = [];
  let start = 0;
  for (let i = 1; i <= 7; i++) {
    if (i < 7 && key(i) === key(start)) continue;
    const days =
      start === i - 1
        ? WEEKDAYS_HE[start]
        : `${WEEKDAYS_HE[start]}–${WEEKDAYS_HE[i - 1]}`;
    rows.push({ days, hours: key(start) });
    start = i;
  }
  return rows;
}

export type OpenState =
  | { open: true; closes: string }
  | { open: false; opens: string; inDays: number; weekday: number }
  | { open: false; opens: null };

export function openState(now: Date, hours: Hours, tz?: string): OpenState {
  const { weekday, minutes } = wallClock(now, tz);
  const today = hours[weekday];
  if (today && minutes >= mins(today.open) && minutes < mins(today.close))
    return { open: true, closes: today.close };
  if (today && minutes < mins(today.open))
    return { open: false, opens: today.open, inDays: 0, weekday };
  for (let k = 1; k <= 7; k++) {
    const d = (weekday + k) % 7;
    const h = hours[d];
    if (h) return { open: false, opens: h.open, inDays: k, weekday: d };
  }
  return { open: false, opens: null };
}

/** "פתוח עכשיו · עד 20:00", "סגור עכשיו · נפתח מחר ב-10:00" */
export function openLabel(s: OpenState) {
  if (s.open) return `פתוח עכשיו · עד ${s.closes}`;
  if (s.opens === null) return "סגור כרגע";
  const when =
    s.inDays === 0
      ? "היום"
      : s.inDays === 1
        ? "מחר"
        : `ביום ${WEEKDAYS_HE[s.weekday]}`;
  return `סגור עכשיו · נפתח ${when} ב-${s.opens}`;
}
