/**
 * Weekly order deadlines in Israel time (order_deadline block). Pure: the storefront computes it on
 * the client every minute, tests pin `now`.
 */
const TZ = "Asia/Jerusalem";
const DAY_MS = 86_400_000;
const WEEKDAY: Record<string, number> = {
  Sun: 0,
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
};

function wall(d: Date, tz: string) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", {
      timeZone: tz,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      weekday: "short",
      hourCycle: "h23",
    })
      .formatToParts(d)
      .map((p) => [p.type, p.value]),
  );
  return {
    y: Number(parts.year),
    mo: Number(parts.month),
    d: Number(parts.day),
    h: Number(parts.hour),
    mi: Number(parts.minute),
    s: Number(parts.second),
    wd: WEEKDAY[parts.weekday],
  };
}

/** ms to add to UTC to get the wall clock in `tz` at instant `d`. */
function offset(d: Date, tz: string) {
  const w = wall(d, tz);
  return Date.UTC(w.y, w.mo - 1, w.d, w.h, w.mi, w.s) - d.getTime();
}

/** The instant a wall-clock time in `tz` happens (DST-safe for whole minutes). */
function fromWall(
  y: number,
  mo: number,
  d: number,
  h: number,
  mi: number,
  tz: string,
) {
  const asUtc = Date.UTC(y, mo - 1, d, h, mi);
  const guess = new Date(asUtc - offset(new Date(asUtc), tz));
  return new Date(asUtc - offset(guess, tz));
}

export type DeadlineState =
  | { state: "open"; deadline: Date }
  | { state: "closed"; deadline: Date; reopensAt: Date };

export function deadlineState(
  now: Date,
  day: number,
  time: string,
  closedHours = 0,
  tz = TZ,
): DeadlineState {
  const [hh, mm] = time.split(":").map(Number);
  const w = wall(now, tz);
  const at = (daysAhead: number) => {
    // calendar arithmetic on the wall date (UTC math only for the date part)
    const base = new Date(Date.UTC(w.y, w.mo - 1, w.d) + daysAhead * DAY_MS);
    return fromWall(
      base.getUTCFullYear(),
      base.getUTCMonth() + 1,
      base.getUTCDate(),
      hh,
      mm,
      tz,
    );
  };
  let ahead = (day - w.wd + 7) % 7;
  let next = at(ahead);
  if (next.getTime() <= now.getTime()) next = at((ahead += 7));
  const last = at(ahead - 7);
  const reopensAt = new Date(last.getTime() + closedHours * 3_600_000);
  if (closedHours > 0 && now < reopensAt)
    return { state: "closed", deadline: next, reopensAt };
  return { state: "open", deadline: next };
}

/** Whole days / hours / minutes left (rounded up to the minute, so "0 0 0" never shows while open). */
export function timeLeft(now: Date, until: Date) {
  const mins = Math.max(
    0,
    Math.ceil((until.getTime() - now.getTime()) / 60_000),
  );
  return {
    days: Math.floor(mins / 1440),
    hours: Math.floor((mins % 1440) / 60),
    minutes: mins % 60,
  };
}

/** "2027-01-12T20:00" in Israel time → the instant. */
export function israelInstant(local: string, tz = TZ) {
  const [d, t] = local.split("T");
  const [y, mo, day] = d.split("-").map(Number);
  const [h, mi] = t.split(":").map(Number);
  return fromWall(y, mo, day, h, mi, tz);
}

/** Days / hours / minutes / seconds until `until` (never negative). */
export function timeLeftSeconds(now: Date, until: Date) {
  const secs = Math.max(0, Math.ceil((until.getTime() - now.getTime()) / 1000));
  return {
    days: Math.floor(secs / 86_400),
    hours: Math.floor((secs % 86_400) / 3600),
    minutes: Math.floor((secs % 3600) / 60),
    seconds: secs % 60,
  };
}

/** Weekday (0 = Sunday) and minutes since midnight on the wall clock in `tz`. */
export function wallClock(now: Date, tz = TZ) {
  const w = wall(now, tz);
  return { weekday: w.wd, minutes: w.h * 60 + w.mi };
}
