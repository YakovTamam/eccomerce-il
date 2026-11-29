# 0013 — Each store takes payments on its own terminal

## Context

Until now every payment went through one platform-level terminal (env `CARDCOM_*`): all stores' money
would land in the platform's account. In Israel each business is the merchant of record for its sales,
issues its own invoices and needs the money in its own bank account.

## Decision

- `payment_accounts` (RLS, one per store): provider `cardcom`, terminal number (plain), API name and API
  password encrypted with `ENCRYPTION_KEY`. The password is optional and only needed for refunds.
- `getStorePaymentProvider(storeId)` picks the store's own terminal; checkout, refunds and webhook
  verification all go through it. Webhooks for own terminals go to
  `/api/webhooks/payments/cardcom/<storeId>`: the result is fetched from Cardcom with THAT store's
  credentials (another terminal cannot read it) and the order reference must belong to the same store.
- Without its own terminal a store falls back to the platform provider: the mock (dev/demo), or a shared
  platform Cardcom terminal only with `ALLOW_PLATFORM_TERMINAL=1` in production. Otherwise checkout shows
  "the store has not connected payments" (and the chat agent offers a person instead).
- Dashboard "תשלומים": connect / update / disconnect (owners and admins only), audited, credentials never
  shown again. A ₪1 test purchase + refund is recommended after connecting.
- Tests run against a fake Cardcom (tests/support/fake-cardcom.ts) with the same API shapes, including an
  end-to-end browser test of connect → pay on the hosted page → webhook → confirmation.

## Open

- Confirm with Cardcom: field names of API v11 against a real sandbox terminal, whether a marketplace /
  sub-merchant model is preferred for platforms, and the ReturnValue length limit.
