# 0012 — Launch hardening (Phase 7)

## Decisions

- **Legal pages per store** (`/accessibility`, `/privacy`, `/returns`) generated from templates in
  `lib/legal/templates.ts`, filled with the store's legal details (dashboard "מדיניות ונגישות") and the
  features it really uses (delivery, chat channels, pixels/CAPI, AI agent). Placeholders show where details
  are missing and the dashboard lists them. Linked from every store footer and from checkout. The platform
  site has its own accessibility statement and privacy policy (`lib/legal/platform.ts`, details to fill).
  These are templates, not legal advice.
- **Erasure on request**: `eraseCustomer` removes name, phone, e-mail, opt-in, delivery addresses, order
  notes, Meta browser ids, provider payloads and chat conversations; orders and invoices stay (tax law)
  without identifying data. Owners/admins only; audited without personal data.
- **Headers**: CSP (`default-src 'self'`, pixels hosts only, `frame-ancestors 'none'`, `object-src 'none'`,
  `base-uri 'self'`), HSTS in production, Permissions-Policy. Scripts keep `'unsafe-inline'`: a nonce CSP
  would force every page to render per request and drop the cached storefront; revisit if XSS risk grows.
- **Rate limits** (Postgres fixed window, per IP): add-to-cart 60/min, coupon 10/min, checkout 10/min,
  feed 60/min, chat webhooks 600/min, simulator 30/min per user; OAuth/MCP limits from Phase 5; Better Auth's
  built-in limiter protects sign-in/up in production.
- **Observability**: every request gets `x-request-id` (proxy); `lib/log.ts` writes JSON lines with
  `store_id`/`request_id` and redacts sensitive keys; errors go to Sentry when `SENTRY_DSN` is set, with all
  personal-data collection turned off.
- **Demo store**: `pnpm demo:store <owner-email> [slug]` builds one complete store (products with images,
  categories, published home page, shipping, agent and legal settings) and is safe to run in production.
