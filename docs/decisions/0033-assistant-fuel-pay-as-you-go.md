# 0033 — Assistant "fuel": token-based, pay-as-you-go

Date: 2026-12-16. Status: accepted. Replaces the message quota of ADR 0032.

## Context

The founder wants the in-house assistant billed by what it actually costs (tokens), not by message
count, and wants owners to be able to top up whenever they run low, "like fuel".

## Decision

- **Ledger.** `assistant_fuel` is an append-only ledger per store (RLS):
  - `topup`: a paid package;
  - `adjust`: an admin gift or correction;
  - `usage`: one answer.
    The wallet balance is `sum(amount_agorot)`. A usage row stores the wallet part as a negative
    amount, the monthly-allowance part in `included_agorot`, and the token breakdown. Usage rows are
    unique per message, so a retry never charges twice.
- **Price.** The cost is `ceil(Σ tokens × rate / 1M)` in agorot. There are separate rates for input,
  cache writes, cache reads and output. The default is about 2× the model cost, VAT included.
  The platform admin edits rates, monthly fuel per plan, packages, and the minimum balance needed to
  start an answer (`platform_settings` key `assistant_fuel`, Zod-validated, with a fallback to the
  defaults).
- **Order of use.** The plan's monthly fuel is used first and renews each month. The wallet is used
  after it, and the wallet never expires.
  - Defaults: basic ₪0, pro ₪20, growth ₪80 a month. Any plan, basic included, can buy fuel.
  - Admins can override the monthly fuel per store.
- **Charging.** The fuel check runs before the model is called. The answer is charged after it
  finishes, under a per-store advisory lock. A failed answer is not charged.
  - One answer may go slightly negative. That is accepted, and the next answer is blocked.
- **Top-up.** The top-up is paid on the platform's own payment provider: a hosted page, no card
  data. The order ref is `fuel:<storeId>:<topupId>`.
  - `processPaymentEvent` routes these refs to `processFuelPayment`, so the existing webhook and
    mock-pay routes work unchanged.
  - The amount must match exactly. The handler is idempotent.
- **Prompt caching.** Prompt caching is turned on for the agent loop, which lowers the cost on long
  threads.

## Consequences

- Production needs:
  - migrations 0034 and 0035;
  - a platform payment terminal (`PAYMENT_PROVIDER=cardcom` with `CARDCOM_*`) before owners can
    buy fuel. Until then the button shows a clear "not available yet" message.
- **Open:** fuel purchases need a tax invoice from the platform. Not implemented.
