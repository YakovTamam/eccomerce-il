# 0015 — Abandoned-checkout reminders

## Decision

- "Abandoned" = a web checkout where the customer entered details (a `pending_payment` order exists) and didn't pay.
  Carts without contact details can't be reached and are not tracked.
- One e-mail per order (`orders.recovery_sent_at`), sent 1h / 3h / 24h after checkout (store setting), only for
  checkouts from the last 72 hours, and only to customers who ticked the marketing consent box at checkout
  (Israeli Communications Law §30A treats it as advertising). Every mail has an unsubscribe link.
- The cron (`/api/cron/outbox`) sweeps stores that turned reminders on and queues jobs in the outbox; the worker
  re-checks at send time (paid meanwhile, opted out, store turned it off → nothing is sent).
- Links are HMAC-signed with `AUTH_SECRET`, bound to store + purpose, with an expiry (cart 7 days, unsubscribe 1 year).
  The cart link restores the cart on any device and applies the store's reminder coupon if it's still usable;
  prices are recomputed as always. It carries UTM tags, so recovered sales show in the marketing report.
- Unsubscribe needs a click on the page (POST): mail scanners that open links must not opt people out.
- Dashboard (Marketing → עגלות נטושות): on/off, timing, optional coupon (must exist), 30-day numbers:
  unpaid carts, reminders sent, orders and revenue recovered.

## Not yet

- WhatsApp/Telegram reminders (WhatsApp needs approved templates outside the 24h window).
- `List-Unsubscribe` one-click header (needs header support in the e-mail provider wrapper).
