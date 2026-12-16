# 0035 — Order-deadline countdown and process-timeline blocks

Date: 2026-12-16

## Context

Demo stores kept reusing the same block set (hero, product tabs, tiles, image + text). Food
businesses that bake or cook to order (bakeries, caterers, Friday challah) live by a weekly cut-off
("order by Thursday 20:00"), and their best story is the process itself. The founder picked two new
blocks out of six proposals.

## Decision

- `order_deadline`: a weekly rule (weekday 0–6 + `HH:MM`, Israel time), an optional "closed" window
  after the cut-off (`closedHours`, e.g. until the Friday bake is done) with its own text, and a CTA.
  - Time math is pure and DST-safe (`lib/blocks/deadline.ts`, Intl wall-clock with `Asia/Jerusalem`).
  - The rule ("ההזמנות נסגרות בכל יום חמישי ב-20:00.") is rendered on the server, so it works without
    JavaScript and for screen readers. The ticking numbers are client-only, `aria-hidden`, updated every
    30 s, with no live-region announcements.
  - After the cut-off the heading switches to "ההזמנות לשבוע הזה נסגרו" and the numbers count down to the
    reopening.
  - It is a display only. It does not block checkout: enforcing a cut-off in the cart is a separate
    decision (pre-orders / delivery dates are outside the MVP scope).
- `process_timeline`: 2–8 steps, each with a time or label, title, text and an optional 4:5 photo.
  Horizontal snap-scroll on phones (a focusable region, keyboard scrollable), a 3- or 4-column grid on desktop.
- Both are editable in the page editor and available to MCP / the assistant through the shared block schema.
- The bakery template gets an order-ahead home (`home.bakehouse`). Template products are created in
  reverse so the first listed product is shown first (the storefront lists newest first).

## Consequences

- One more client component on the storefront (small, no dependencies).
- Times are always Israel time; a store abroad would need a time-zone setting later.
