# 0016 — Payment provider registry

## Context

Stores connect their own payment account (ADR 0013). Cardcom is first; other Israeli providers
(e.g. Tranzila, Meshulam/Grow, PayPlus, Hyp) will follow.

## Decision

- `lib/payments/registry.ts` lists providers. Each definition has: id, Hebrew label, credential fields
  (label, secret?, required?, help), a Zod schema, the non-secret reference shown in the dashboard,
  whether refunds are possible, and a factory that builds the `PaymentProvider` client.
- `payment_accounts` stores `provider` (text: no migration per provider), `public_ref`, and all
  credentials as one encrypted JSON (`credentials_encrypted`). Rows from the Cardcom-only version
  (separate columns) are still read.
- Dashboard form, validation, storage, checkout, refunds and the per-store webhook route
  (`/api/webhooks/payments/<provider>/<storeId>`) are generic. Empty secret fields on update keep the saved value.
- One active account per store; switching provider replaces it (audited). Refunds of older payments made
  through a different provider are refused with a clear error (they must be refunded in that provider's portal).

## Adding a provider

1. A client in `lib/payments/<id>.ts` implementing `PaymentProvider` (hosted page only, webhook verified
   server-side, refund).
2. An entry in `PROVIDERS`.
3. A fake server in `tests/support/` with the same API shapes, and the unit + e2e tests from Cardcom's pattern.
