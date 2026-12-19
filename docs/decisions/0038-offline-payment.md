# 0038 — Offline payment: cash, bank transfer, Bit

Date: 2026-12-19

## Context

The offer changed to paid from day one (ops/decisions.md, 2026-12-19). The first target is small food
shops (bakeries, chocolatiers, Purim gift boxes). Most of them have no online card terminal. Opening
one takes days, and many of them take pre-orders today over WhatsApp and get paid on pickup, by bank
transfer, or with Bit. Until now a store couldn't take a single order without its own Cardcom terminal.
That blocked selling the service.

## Decision

- A store can turn on payment outside the system: cash on pickup or delivery, bank transfer, Bit / PayBox.
  - Settings: `settings.offlinePayment = { methods, instructions }`, re-validated with Zod on every read.
  - Transfer and Bit need instructions, the text shoppers see (account details, Bit number).
  - Owner and admin only. Every change is audited.
  - The text is public by design: it is shown at checkout, on the order page and in the e-mail.
- `orders.payment_method`: `card` (default) | `cash` | `bank_transfer` | `bit`.
- Checkout:
  - shows the methods the store offers, card first when a terminal is connected;
  - accepts a method only if the store enabled it, checked on the server inside the order transaction.
- An offline order is **reserved when placed**, in the same transaction as the order:
  - stock goes down, the coupon use counts, and the cart converts;
  - the business gets the "new order" e-mail and Telegram message, which say "התקבלה, טרם שולמה" and the
    method;
  - the shopper gets an "order received" e-mail with the instructions.
  - Reserving at once matters for pre-orders with limited quantity. Otherwise a tray could be promised
    twice.
- Status stays `pending_payment` until the store presses "התקבל תשלום" on the order page:
  - `markOfflineOrderPaid` locks the row and moves only `pending_payment` → `paid`, so it is idempotent;
  - it records a `payments` row with provider `offline:<method>` and runs the paid jobs (invoice-receipt,
    the customer's confirmation, the chat notice, the CAPI event when consented);
  - it is audited with the user;
  - card orders can't be marked paid by hand, and the payment webhook ignores offline orders.
- Cancelling an unpaid offline order gives back the stock and the coupon use. Refunding a paid offline
  order records it and restocks without calling a provider, because the store returns the money itself.
- Card orders behave as before. The side effects were moved to `lib/orders/effects.ts` and are shared.
- Abandoned-checkout reminders only go to card orders.
- The WhatsApp / Telegram agent:
  - asks how to pay when there is more than one option, listing only what the store offers;
  - for offline methods it returns the order number, the total and the store's instructions, to be
    copied as written (never invented).
- The onboarding step "איך הלקוחות משלמים" is done with a terminal **or** offline payment.

## Consequences

- A shop can sell on day one with no terminal. Card details still never touch us, and no money passes
  through the platform: the shopper pays the business directly.
- The store must follow up on unpaid orders. The order list shows "ממתינה לתשלום (ביט)".
- Not done (next if needed):
  - a reminder to the store about orders unpaid for N days;
  - automatic cancel and restock of stale unpaid offline orders.
