# PROGRESS

## Phase 0 — Infrastructure (in progress)

### Done

- Next.js (App Router) + TypeScript strict + Tailwind 4, Hebrew RTL layout (Heebo), `lang="he" dir="rtl"`.
- Drizzle + Neon client; first migration generated (`drizzle/0000_*.sql`: users, stores, store_members, store_domains).
- Zod, Vitest (unit), Playwright (e2e smoke), ESLint + Prettier. `pnpm lint`, `pnpm test`, `pnpm build` pass; e2e smoke passes.
- `.env.example` (spec §14 + Cardcom vars).
- Payments abstraction ahead of Phase 4: `PaymentProvider` interface, `MockPaymentProvider`, `CardcomPaymentProvider` (LowProfile hosted page, webhook verified via server-side GetLpResult), factory by `PAYMENT_PROVIDER`. Unit-tested with mocked fetch. See `docs/decisions/0001-payment-provider-cardcom.md`.

### Remaining for Phase 0

- Migration runs on Vercel deploy via the `vercel-build` script (`drizzle-kit migrate && next build`), since DATABASE_URL* live in Vercel, not in the Claude session. Founder confirmed the env vars are set in Vercel; not verified from here. Check the first deploy log.
- shadcn/ui init (`components.json` + first components) — not done yet.
- In sandboxed environments run e2e with `PW_CHROMIUM_PATH=/opt/pw-browsers/chromium`.

### Open questions for the founder

1. Cardcom: terminal number, API name/password (sandbox first). Confirm endpoint/field names in the Cardcom sandbox before go-live.
2. Will each merchant use their own Cardcom terminal, or a platform terminal for MVP? (ADR 0001 assumes platform terminal.)
3. Invoice provider (Morning / iCount), parallel Latin domain, beta niche, email provider, plan pricing.

## Phase 1 — Auth & multi-tenancy (code complete, pending deploy checks)

### Done

- Better Auth (email+password): sign-up / sign-in pages (Hebrew RTL, accessible), session helper.
- Dashboard at `app.<root>` (`app.localhost:3000` in dev): list my stores, create store (Zod + slug rules + reserved slugs). Creating a store also creates the owner `store_members` row.
- `proxy.ts` + `resolve-host` (punycode, `<slug>.localhost`, custom domains, `app.`), internal route trees blocked from direct access.
- RLS: `app_rls` role + policies (migration 0002), `withStore()`; ESLint rule blocks raw DB client in UI code. ADR 0002.
- Tests: 27 unit + RLS integration tests (real Postgres 16), 4 e2e. Acceptance met: store A cannot read/write store B (incl. direct query with B's store_id); `a.localhost` / `b.localhost` show different stores.

### Remaining / known issues

- Missing store returns 404 _content_ with HTTP 200 (notFound() after streaming starts). Fix in Phase 3 with cached store resolution.
- Magic link deferred (needs email provider).
- Vercel preview URLs (`*.vercel.app`) can't exercise subdomain routing; needs the real domain.
- Vercel env needed: `AUTH_SECRET` (random 32 bytes base64), `APP_URL` (e.g. `https://app.<domain>`), plus `DATABASE_URL*`.
- Integration tests need `TEST_DATABASE_URL` (a local/test Postgres); skipped otherwise. e2e needs `DATABASE_URL`, `AUTH_SECRET`, `APP_URL=http://app.localhost:3000`.

### Open questions for the founder

- Same as Phase 0, plus: confirm the first deploy's migration log (0002 creates role `app_rls`; needs a DB owner that can CREATE ROLE — Neon's default owner can).

## Phase 2 — Catalog & dashboard (code complete)

### Done

- Schema + RLS: `categories`, `products`, `product_variants` (migrations 0003–0005): composite FK per store, CHECK constraints, variant `position`. ADR 0003.
- Service layer (`lib/catalog`): all via `withStore`; Zod schemas; integer-agorot money helpers.
- Dashboard: per-store area (`/stores/[storeId]/…`) guarded by session + membership; products list (variants, min price, stock), create/edit product with dynamic variants, categories CRUD, image upload with required alt text (Vercel Blob; local fallback in dev).
- Tests: 55 unit/integration (real Postgres) + 5 e2e. Acceptance met: product with 2 variants + image saved with the correct `store_id` (checked in DB), editable, invisible/unwritable from another store (service, DB FK, upload route 403).

### Remaining / notes

- Vercel env: `BLOB_READ_WRITE_TOKEN` (create a Blob store in the Vercel project) — uploads fail in production without it.
- Not in this phase: product deletion (archive status only), category parent/ordering UI, bulk stock tools, `audit_log` (Phase 5).
- Missing/foreign store pages still return HTTP 200 with 404 content (streaming), to be fixed in Phase 3.
- Dev: clear `.next` if `tsc` complains about stale route types.

## Phase 3 — Blocks & storefront (code complete)

### Done

- DB: `pages`, `page_versions` (RLS, composite FK; migrations 0006–0007). ADR 0004.
- Blocks: 12 Zod-validated types (hero, rich_text, image, gallery, product_grid, featured_product, banner (+countdown), testimonials, faq, cta_whatsapp, contact, spacer); safe markdown; renderer as server components.
- Dashboard: pages list/create, block editor (a form per block type, up/down reorder, image upload with required alt), save-as-draft / save+publish, version history (publish any version = rollback, restore into editor), signed expiring preview, theme editor (colours with automatic accessible text colour, font, radius, logo).
- Storefront (per store host, RTL, mobile-first): home (published `home` page or default product grid), product, category, custom pages; header/nav/footer, skip link, focus styles, reduced motion; SEO: titles, descriptions, canonical, Open Graph, Product JSON-LD, per-store `sitemap.xml` and `robots.txt`.
- Caching: `'use cache'` + tags, invalidated by dashboard actions.
- Tests: 68 unit/integration + 6 e2e. Acceptance met: page with 7 block types publishes and renders correctly at 375px in RTL; axe (wcag2a/aa, 2.1 a/aa) reports **no critical/serious violations** on home and product pages; rollback, preview (and tampered token), theme propagation, XSS-in-markdown all covered.
- Also fixed: `/uploads` was not passed through by the proxy (images from local-dev uploads 404'd); production build no longer prerenders tenant route handlers.

### Remaining / notes

- HTTP status for unknown store/page is still 200 with 404 content (see ADR 0004).
- Footer lacks accessibility statement / privacy / returns links (Phase 7).
- No cart / "add to cart" yet (Phase 4): product page lists variants and prices read-only.
- Drag & drop reordering not built; up/down buttons used (keyboard accessible). Can add DnD later if wanted.
- Category pages show only direct products (no nesting UI yet).
- Dev-only Next warnings about runtime data in `generateMetadata`/"instant" validation; `next build` is clean.

## Phase 4 — Cart, checkout & payment (code complete, mock provider)

### Done

- DB (RLS, migrations 0008–0009): `customers`, `carts`, `store_counters`, `orders`, `order_items`, `payments`, `invoices`, `discounts`, `outbox_jobs`. ADR 0005.
- Cart (cookie-bound, server-priced), coupons (percent / fixed / free shipping, window, usage limit), shipping (pickup / flat rate / free over threshold, configurable per store), checkout form with phone normalisation (E.164), marketing opt-in unchecked by default and timestamped.
- Payment: `MockPaymentProvider` (signed hosted page + signed webhook) and the Cardcom adapter behind the same interface; webhook `/api/webhooks/payments/[provider]`; idempotent processing; amount check; stock decrement; coupon usage; invoice (mock) and confirmation email through the outbox; refund (restocks).
- Dashboard: orders (filter, detail, status changes, full refund), coupons, shipping settings. Storefront: add to cart, cart, checkout, success pages, cart count in the header.
- Tests: 103 unit/integration (incl. concurrent webhooks, wrong amount, oversell, cross-store isolation) + 7 e2e. Acceptance met: product → cart → coupon → mock payment → order `paid` → stock down → invoice created; duplicate/forged webhooks change nothing; axe: no critical/serious violations on cart and checkout.

### Needed on Vercel before this works in production

- `AUTH_SECRET`, `APP_URL`, `CRON_SECRET` (random), `DATABASE_URL*`, `BLOB_READ_WRITE_TOKEN`.
- Payments: either `PAYMENT_PROVIDER=cardcom` + `CARDCOM_*`, or for a demo store `ALLOW_MOCK_PAYMENTS=1` (the mock is refused in production otherwise, checkout will show an error).
- A cron/pinger for `/api/cron/outbox` (Bearer `CRON_SECRET`); invoices/emails are also attempted right after payment.
- Optional: `RESEND_API_KEY` + `EMAIL_FROM` for real order e-mails.

### Remaining / notes

- Cardcom adapter still unverified against the real sandbox (field names/endpoints); invoice provider (Morning / iCount) not chosen, mock only.
- Cardcom `ReturnValue` carries `"<storeId>:<orderId>"` (73 chars): confirm Cardcom accepts that length.
- Terms/privacy/returns pages (Phase 7) are not linked from checkout yet.
- Partial refunds, abandoned-cart cleanup job, per-store payment terminals, order history/audit trail (Phase 5 `audit_log`) are out of scope for now.
- No rate limiting on public endpoints yet (Phase 7).

## Phase 5 — MCP server core (code complete)

### Done

- OAuth 2.1 authorization server (DCR, PKCE S256, consent screen in Hebrew, refresh rotation + reuse detection, revocation, metadata documents) and the MCP endpoint `/api/mcp` (stateless Streamable HTTP via the official SDK). ADR 0006.
- 12 read tools, 8 write tools (see ADR). Token ⇒ exactly one store; `store_id` is never tool input; membership/store status re-checked on every request; per-grant rate limits.
- Drafts (`drafts` table + service): page / discount / product update / campaign; readable diffs, expiry, stale detection, atomic approval, hallucinated-id protection. Dashboard: drafts list + detail (approve/reject), signed preview for page drafts, "חיבור ל-Claude" page (server URL, instructions, active connections, revoke), audit log page, pending-drafts badge.
- `audit_log` written in the same transaction as every change; `withStore` now composes nested calls into one transaction.
- Baseline security headers (X-Frame-Options DENY etc.).
- Tests: 124 unit/integration (OAuth flow, PKCE vector, reuse detection, atomic campaign rollback, stale drafts, concurrency) + 9 e2e. Acceptance met with the official MCP SDK client: full OAuth login → `get_store_overview` → `create_page` → draft (not live) → `approve_draft` → page published on the store; store A's token cannot read/modify store B (and cannot reference B's products in blocks); read-only token cannot write; revocation and refresh reuse kill access.

### To try it for real (needs the deployed HTTPS URL)

Claude → Settings → Connectors → add custom connector → `https://app.<domain>/api/mcp`. Locally you can use MCP Inspector against the same endpoints (loopback redirect URIs are allowed).
Vercel needs `APP_URL` (public https origin of app.<domain>), `AUTH_SECRET`; migrations 0010–0012 run at deploy.

### Remaining / notes

- `get_whatsapp_stats` is deferred to Phase 6. Order status via MCP excludes paid/refunded by design (confirm if you want it to go through a draft instead).
- Draft expiry is lazy (computed on read; no sweeper job). Preview links from MCP last 24h, dashboard ones 1h.
- Next: beta launch (domain, env, demo store, first merchants).
- Rate-limit table is cleaned opportunistically; if traffic grows move it to a proper store (Redis/Upstash).

## Phase 5א — Catalog power tools over MCP (code complete)

### Done

- `bulk_create_products` (≤50, hidden drafts, one transaction, all-or-nothing), `bulk_update_products` (≤50, ONE draft), `update_prices` (percent / amount / set / end_sale, "as sale", rounding to whole or ₪X.90; ONE draft with before → after per variant), `import_product_images` (draft), `set_product_page_blocks` (draft); `create_product` accepts image links; `get_product` returns `page_blocks`. ADR 0009.
- New draft kind `product_bulk_update`: approval applies every product together; one stale product blocks the whole approval.
- SSRF-safe image download (`lib/storage/remote.ts`): https only, private/metadata/IPv6-mapped ranges blocked inside the socket's DNS lookup (rebinding-safe), redirects re-checked, 10s / 5MB caps, real image bytes only.
- Product pages render extra blocks under the product details (`products.page_blocks`, migration 0016).
- Tests: 151 unit/integration (price rules, SSRF cases, bulk drafts incl. stale all-or-nothing, images + page blocks) + 16 e2e (full MCP flow: bulk create → bulk activate → 15% sale rounded to .90 → FAQ block visible on the product page; private image links refused).

### Open

- Dashboard editor for product page blocks (today: via Claude only); cleanup of images from rejected drafts.

## Phase 5ב — Marketing foundations (code complete)

### Done

- Product feed `<store>/feeds/products.xml` for Google Merchant Center and Meta Commerce Manager (per-variant items, sale price, availability; products without an image are skipped).
- Attribution: last non-direct touch (UTM / click-id platform / referrer) in a first-party cookie → `orders.attribution` at checkout (migration 0017).
- Cookie consent banner (accept/decline, changeable from the footer) shown only when a pixel is configured; Meta pixel + Google tag load only after consent; standard e-commerce events with order-id de-duplication.
- Meta Conversions API via the outbox, only for consenting shoppers, hashed email/phone, encrypted token.
- Dashboard "שיווק": feed URL, pixel/tag/CAPI settings (audited), sales-by-source/campaign report.
- MCP (read-only): `get_marketing_setup`, `create_campaign_link`, `get_attribution_report`, `get_ad_specs`. Claude never launches or pays for ads. ADR 0010.
- Tests: 164 unit/integration + 18 e2e (no third-party request before consent, declined choice remembered, newsletter-attributed purchase shows in the report, feed contents, marketing MCP tools).

### Open / decisions for the founder

- Confirm with legal: attribution cookie treated as necessary first-party analytics (no click ids, no personal data).
- Not yet: Google consent mode v2 and enhanced conversions; google_product_category mapping.
- Real verification needs a live domain + a Meta Business / Google Merchant Center account.

## Phase 6 — Chat ordering: WhatsApp + Telegram (code complete)

### Done

- Webhooks: WhatsApp (`/api/webhooks/whatsapp`, GET verify + signed POST) and Telegram (`/api/webhooks/telegram/<bot>`, secret header); idempotent storage; replies through the outbox. ADR 0011.
- One conversation model and one dashboard inbox for both channels ("שיחות"), conversation view with staff replies and bot/human switch, unread/waiting badge in the nav, e-mail to staff on hand-off.
- "ערוצי צ׳אט": WhatsApp status (set up by a platform admin), Telegram bot connection by the owner (BotFather token, encrypted, webhook registered automatically), agent tone/hours/policies, monthly usage.
- AI ordering agent (Claude, manual tool loop with limits): search → cart → fulfillment → payment link → confirmation after payment → status updates in chat; hand-off on request or any failure; price guard; Telegram phone sharing.
- Dev simulator (provider-format, signed) in the inbox; outbound messages are not sent outside production.
- MCP `get_chat_stats`.
- Tests: 176 unit/integration (incl. the spec scenario "2 חלות לשישי, איסוף עצמי" end-to-end with mock payment and confirmation, "never invents a product/price", Telegram phone flow, idempotency, human mode, 24h window, tenant isolation) + 20 e2e (connect Telegram, simulator → inbox → staff reply, webhook signature checks).

### Open / decisions for the founder

- Real verification needs: a Meta app (App Secret, verify token, webhook URL) + a WhatsApp Business number configured in /admin, an `ANTHROPIC_API_KEY`, and a live domain for Telegram's webhook.
- Not yet: WhatsApp templates (updates after 24h, marketing to opted-in customers), media messages, delivery receipts, an eval set for the agent's replies.
- Telegram is an addition beyond the MVP spec (requested).

## Phase 7 — Launch polish (code complete)

### Done

- Legal pages per store (accessibility statement per IS 5568, privacy per Amendment 13, cancellation per the Consumer Protection Law) built from the store's details and real features; footer + checkout links; dashboard "מדיניות ונגישות" with missing-details warning. Platform accessibility + privacy pages.
- Customers page with erasure on request (orders kept anonymised; chats, addresses, notes, ad ids removed; audited without PII).
- CSP / HSTS / Permissions-Policy; rate limits on public endpoints; request ids; structured JSON logs with redaction; Sentry (opt-in, no PII).
- `pnpm demo:store` creates a complete demo store (safe for production). ADR 0012.
- Tests: 185 unit/integration + 24 e2e (headers, legal pages filled from the dashboard + axe, erasure, demo store with all images loading). Caught and fixed a real bug: the customers' order count subquery bound to the wrong table.

### Open / decisions for the founder

- Fill the platform's legal details (`lib/legal/platform.ts`) and have a lawyer review the templates.
- Run `pnpm demo:store` against production after the domain is live (spec acceptance: demo store in production).
- CSP keeps `'unsafe-inline'` for scripts (trade-off documented in ADR 0012).

## Payments per store (ADR 0013)

- Each store connects its own Cardcom terminal (dashboard "תשלומים"; encrypted credentials; owners/admins only; audited). Checkout, refunds and webhook verification use the store's terminal; per-store webhook URL; another store's terminal can't claim a payment.
- No terminal → mock in dev/demo; a shared platform terminal only with `ALLOW_PLATFORM_TERMINAL=1`.
- Fake Cardcom for tests (unit + e2e: connect → hosted page → webhook → confirmation).
- Fixed along the way: forms lost typed values after a validation error and settings forms showed old values after saving (now re-rendered with saved values); CI type check needed `next typegen`.

## Accounts: password reset and e-mail verification (ADR 0014)

- "שכחתי סיסמה" on sign-in → mail with a 1-hour, single-use link → new password (with confirmation) → all sessions signed out.
- Verification mail on sign-up; banner with "resend" across the dashboard; verify page with clear errors (expired / invalid). Unverified accounts can't connect a payment terminal.
- Dev mailbox at `/api/dev/mail` (not in production); e2e follows the real links.

## Abandoned checkouts (ADR 0015)

- Store setting under Marketing: one reminder e-mail 1h/3h/24h after an unpaid checkout, only to customers who opted in, with an unsubscribe link; optional coupon applied automatically.
- Signed link restores the cart on any device; recovered sales are attributed in the marketing report (UTM).
- Dashboard numbers: unpaid carts, reminders sent, orders and revenue recovered (30 days).
- Not yet: WhatsApp/Telegram reminders, List-Unsubscribe header.

## E-mail, payments registry, team (ADRs 0016–0017)

- Resend: customer mails under the store's name with Reply-To to the store; List-Unsubscribe one-click; test mail in /admin/system; setup steps in DEPLOY.md.
- Payment provider registry: Cardcom defined once (fields, validation, client); the form, storage (encrypted JSON), checkout, refunds and webhooks are generic, so the next provider is one client + one registry entry.
- Team page: invite by e-mail (7-day single-use link), roles owner/admin/staff, change role, remove, leave; last owner protected; all audited. Staff can't change payments, team or legal settings.

## Onboarding (ADR 0018)

- New store: empty or one of 5 templates (theme, categories, home page, shipping, agent tone); sample products as drafts, no invented reviews.
- Store home (ראשי) with a live setup checklist: e-mail, products, legal, shipping, payments (+ optional design, domain, team).

## Custom domains (ADR 0019)

- Dashboard "דומיין": add a domain, exact DNS records (A/CNAME + ownership TXT), "check now", primary, remove; optional automatic Vercel attach (VERCEL_TOKEN, VERCEL_PROJECT_ID); stale claims expire after 7 days.

## Bulk product import (ADR 0020)

- Products → "ייבוא מקובץ": XLSX/CSV (Hebrew Windows-1255 CSVs too), auto column mapping, preview with row errors, variants by product group, images from links or a ZIP named by SKU, background processing with progress, update by SKU (price/stock always, details optional), draft/publish, problems CSV, import history. Template at /templates/products-template.csv.

## Heavy goods (ADR 0021)

- Sale unit per product (יחידה, מ״ר, מטר, שק, משטח…) shown with every price; weight per variant; shipping tiers by weight with "too heavy → pickup/coordinate"; cart line max 9,999; import columns for unit and weight.

## Supplier feed and AI descriptions (ADR 0022)

- Import page → "עדכון אוטומטי מהספק": a CSV/XLSX link checked daily by the cron; updates price and stock by SKU (creating/details opt-in); stops if the file layout changes.
- Products → "כתיבת תיאורים עם AI": descriptions for up to 20 products without one, from facts only, as one draft to approve.

## Quality and operations

- CI (`.github/workflows/ci.yml`): lint, types, unit + DB tests, production build, then the full Playwright suite against a throwaway Postgres, on every push and PR.
- New paid order → e-mail to the store's owners/admins (outbox, once per order, no customer contact details in the mail); can be turned off on the orders page.
- Uploaded images are re-encoded on upload (sharp): EXIF rotation applied then all metadata removed (no GPS), WebP ≤1600px + a 600px variant; the storefront serves the small one via srcset.

## Images on R2 + example stores

- Images go to Cloudflare R2 (S3 API, signed with aws4fetch) when the `R2_*` variables are set; Vercel Blob remains a fallback; local `public/uploads` in dev.
- Five complete example stores (bakery, boutique, cosmetics, plants, coffee) from `lib/demo/stores.ts`: one button in /admin (audited) or `pnpm demo:store <email> [template] [slug]`. Idempotent.
- First platform admin: sign up, then one SQL line in Neon (docs/DEPLOY.md).

## Super-admin panel v1 (code complete)

### Done

- `app.<root>/admin`: overview (KPIs with sparklines and period deltas, interactive daily-revenue chart with table view, "needs attention" list, new stores, recent admin actions), stores (search by name/slug/owner/email, status + plan filters, sort, pagination), store page (stats, domains, WhatsApp setup, plan, members, MCP connections, activity, suspend/reactivate), domains queue, system health (outbox, failed jobs with retry, failed payments), admin audit log.
- Platform role via `pnpm admin:grant <email>`; `platform_audit_log`; `whatsapp_accounts` table (RLS, for Phase 6) with encrypted token (`lib/crypto/secrets.ts`, needs `ENCRYPTION_KEY`).
- Suspension is enforced everywhere (storefront, owner dashboard → /suspended page, MCP). ADR 0007.
- Design: modern card UI, dark mode (applied before paint), RTL, mobile drawer, keyboard shortcuts; axe-clean in light and dark.
- Dev tooling: `ALLOW_DEMO_SEED=1 pnpm seed:demo [admin-email]` fills a LOCAL DB with 13 demo stores, orders, domains, WhatsApp accounts, failed jobs/payments, MCP connections (refuses to run in production).
- Tests: 135 unit/integration + 11 e2e. Bugs caught on the way: IDN/hostname validation gaps, default root domain when `ROOT_DOMAIN` unset, Prettier's Tailwind plugin trimming spaces in template class names (use `cx()`), contrast of link-buttons, drawer not closing on navigation, admin pages prerendering at build.

### To use

1. Sign up normally, then run `pnpm admin:grant you@example.com` against the production database (Neon console SQL works too: `update users set platform_role='admin' where email='...'`).
2. Vercel env: `ENCRYPTION_KEY` (`openssl rand -base64 32`) is now required to save WhatsApp tokens.

### Remaining / notes

- No customer-level support tooling or "view as owner" (deliberately postponed; would need an explicit, audited, read-only impersonation design).
- Usage/billing views (message usage) arrive with Phase 6 data. 2FA for admins pending an email provider.
- The inline theme script will need a CSP nonce when CSP headers are added (Phase 7).

## Landing page v1 (code complete)

### Done

- `/` on the platform host: dark/glow hero with two 35°-tilted auto-scrolling store sliders (pause button, reduced-motion aware), "how it works" (3 steps), Claude section (real flow: draft → approve, price change, low stock) with a cost calculator (visitor's own numbers), FAQ, final CTA. Static, no images. ADR 0008.
- Tests: 5 new e2e (content/CTAs, slider tilt/motion/pause/reduced motion, calculator/FAQ, mobile, axe). Suite: 135 unit/integration + 15 e2e.

### Open / decisions for the founder

- Copy still to confirm: pricing section (when plans are decided), real beta merchants to replace the illustrative store cards, whether to add a waitlist/contact form (needs an email provider).
- Using the "Claude" name in marketing should be checked against Anthropic's brand guidelines before launch.
- Hero text differs slightly from the reference image on purpose: "חנות, הזמנות ושיווק" (WhatsApp ordering isn't live yet) and trust items limited to what exists today.

## Deployment

- Vercel: Production Branch must be `main` (see docs/DEPLOY.md). Every push to `main` deploys to Production and runs migrations when `DATABASE_URL`/`DATABASE_URL_UNPOOLED` are set.
- Still to do: real domain (root + `app.` + wildcard) and `APP_URL`, Blob store, first platform admin.

## First platform admin without SQL (ADR 0023)

- `/claim-admin` on the app host: sign up, open it, paste `ADMIN_SETUP_TOKEN` (Vercel env, 16+ chars) → you become platform admin. Offered only while the token is set and no admin exists; closes itself afterwards. `pnpm admin:grant` remains for later admins.
- Founder step: add `ADMIN_SETUP_TOKEN` in Vercel (Sensitive), redeploy.

- Admin "צוות AI" page (`/admin/team`): read-only view of agents' latest reports (`ops/reports/*`) and open founder tasks (`ops/founder-tasks.md`). `outputFileTracingIncludes` ships `ops/**/*.md` with the build. Agents still run from Claude Code.

- Platform SEO (ADR 0024): metadataBase + absolute canonical on the apex, `sitemap.xml`/`robots.txt` with sitemap+host, Hebrew OG image (Heebo bundled), Organization/WebSite/FAQPage JSON-LD, SVG + apple icons scoped to marketing pages.

- Rule-first chat router + automation tracking (ADR 0025): replies tagged rule/ai/human with AI tokens; rules for human-request and store info; `/stores/[id]/automation` and `/admin/automation` with pie charts; migration 0030 (auto on deploy).

## 2026-12-11 — Custom domains: admin-only (ADR 0026)

- Merchants can no longer add/check/set-primary/remove domains: merchant actions + forms deleted, nav item and onboarding step removed; `/stores/[id]/domain` is a read-only status page.
- `/admin/stores/[id]` → "דומיינים": add (token + Vercel attach), DNS records with copy buttons, "בדיקת DNS", manual verify, primary, unverify, remove (also detaches from Vercel).
- Tests: 270 passing; e2e `domain.spec.ts` (merchant flow) removed — an admin e2e for domains is still open.

## 2026-12-13 — Admin marketing calendar (ADR 0027)

- `/admin/marketing`: content calendar (week grid, mobile list), filters, import from `ops/marketing/calendar/*.json`, post editor with assets. Tables `marketing_posts`, `marketing_assets` (migration 0031).
- First campaign: `ops/marketing/calendar/2026-12-20.json` (16 posts, David). Open: Playwright test, video player (CSP media-src).

## 2026-12-15 — Jewelry example store + richer blocks (ADR 0029)

- New page blocks: hero carousel (owner edits slides: background image, heading, text, button; auto-rotate interval),
  products with category tabs, category tiles, image + text, features strip. Editable in the page editor and via MCP.
- Storefront polish for every store: light sticky header with cart icon/count, 4:5 product cards, prices without
  ".00", no more "החל מ-₪12.00₪72.00", cleaner FAQ. New theme font option "Frank Ruhl" (serif headings).
- New example store "נגה תכשיטים" (`noga-jewelry-demo`, 16 products, 4 categories) + "תכשיטים" in the new-store picker.
- Founder: in production, admin → "יצירת חנויות הדוגמה" creates only the new jewelry store (existing ones are skipped).
- Next: move the other example stores to the richer layout one by one.

## 2026-12-16 — Storefront side menu + mobile bottom bar

- Side menu (native `<dialog>`: focus trap, Esc, focus returns): opens from the hamburger in the header (all sizes)
  and from "קטגוריות" in the bottom bar. Lists home, categories, cart, and the legal pages.
- Mobile bottom bar (fixed, safe-area aware): בית · קטגוריות · עגלה (with count). Replaces the scrolling category strip.
- Applies to every store. `pnpm demo:store <email> jewelry` now documented.

## 2026-12-16 — Navigation as data: owners (or Claude, by message) configure the menus (ADR 0030)

- `settings.layout`: header links + ☰ button, side menu (items, legal links on/off), mobile bottom bar (2–5 buttons,
  icons). Item kinds: home, category, all categories, link, cart, open menu, WhatsApp.
- Dashboard → עיצוב → "ניווט ותפריטים". MCP: get_store_design / update_store_design → draft "עיצוב וניווט" → approve.
- Tests: unit (schema/resolve/describe), DB (draft apply, cross-store category refused, other settings kept),
  e2e (dashboard → storefront; MCP draft → approve).

### Announcement bar + dynamic footer (2026-12-16)

- Done: `layout.announcement` (one line + optional link, brand/dark/light) and `layout.footer` (about, up to 3 link columns, contact, social). Legal links are always in the footer.
- Editable in Dashboard → עיצוב → "ניווט, פס הודעה ופוטר", or by message to Claude (`update_store_design` → draft → approve).
- The jewelry demo ships with an announcement and a full footer. Existing prod demo stores won't get it automatically (creation skips existing slugs).
- Tests: 300 unit, 34/34 e2e (navigation.spec covers announcement + footer + axe; mcp.spec covers the draft path).

## 2026-12-16 — Jewelry store art direction (ADR 0031)

- Done:
  - 22 generated photos (worn shots, editorial, macro);
  - blocks: editorial hero, statement, lookbook with product hotspots, mosaic;
  - theme page background and subtle motion (reduced-motion safe);
  - new product page (gallery, variant chips, qty stepper, accordions, related);
  - category header; hover image on cards;
  - jewelry demo home rebuilt with the new blocks.
- Checks: lint, tsc, 302 unit, 34/34 e2e (incl. axe on the new home + product page).
- To see it in prod: delete the jewelry demo store and re-create it from the admin "יצירת חנויות הדוגמה" button.
- Next: the other demo stores, one at a time (founder picks order).

## 2026-12-16 — In-house store assistant (ADR 0032)

- Done:
  - "העוזר החכם" for owners/admins on pro/growth: dashboard chat, WhatsApp and Telegram (link by one-time code);
  - same tools as MCP (shared `buildStoreTools`); drafts approved only by a person (button or "אישור");
  - monthly quota per plan (500 / 2,000, admin override per store); usage + tokens tracked;
  - migrations 0032 + 0033 (RLS).
- Checks: lint, tsc, unit (incl. assistant.db), e2e assistant + mcp.
- Open questions for the founder:
  - quota numbers and price of pro/growth;
  - whether basic gets a small trial quota.

## 2026-12-16 — Assistant fuel: token-based pay-as-you-go (ADR 0033)

- Done:
  - the assistant is charged by tokens ("fuel") instead of message count;
  - monthly fuel per plan (basic ₪0 / pro ₪20 / growth ₪80), plus a wallet the owner tops up
    (₪50 / ₪100 / ₪250) on the platform payment page;
  - failed answers are not charged; prompt caching is on;
  - admin: platform pricing card (system page), per-store monthly override and manual adjustments;
  - migrations 0034 + 0035 (RLS).
- Checks: lint, tsc, 315 unit tests, e2e 35/35 (navigation flaked once in the full run and passed on its own).
- Open questions for the founder:
  - confirm the prices;
  - the platform payment terminal for real top-ups;
  - a tax invoice for fuel purchases.

## 2026-12-16 — New-order message to the owner on Telegram

- Done:
  - when an order is paid, every owner/admin who linked their Telegram (assistant page) gets a message
    from the store's bot: items, pickup/delivery, notes, customer name, and a link to the order;
  - separate outbox job (`assistant_order_notify`), so an e-mail retry never duplicates it; role
    re-checked, staff never get it; toggle on the orders page (on by default);
  - WhatsApp is not used for this, because a message outside the 24-hour window needs an approved template.
- Checks: lint, tsc, 317 unit tests.

## 2026-12-16 — Voice-note orders, WhatsApp + Telegram (ADR 0034)

- Done:
  - customer voice notes (up to 2 minutes) are transcribed to Hebrew and handled like typed messages;
  - the agent restates what it understood before the payment link;
  - catalog names are sent as transcription hints;
  - a setting under "ערוצי צ׳אט" turns it off;
  - failures leave a clear marker, and the agent asks the customer to write instead;
  - migration 0036 (`chat_messages.media`).
- Checks: lint, tsc, 319 unit tests, e2e 35/35.
- Needs for production: `OPENAI_API_KEY` in Vercel.
- Open for the founder:
  - transcription cost in the fuel model;
  - a privacy-policy line about transcription;
  - live check with real voice notes.

## 2026-12-16 — Bakery redesign + two new blocks (ADR 0035)

- Done:
  - new block "ספירה לאחור להזמנות" (`order_deadline`): a weekly cut-off in Israel time, a closed
    window after it, and a CTA; the rule is plain server text, the numbers tick on the client;
  - new block "ציר זמן של התהליך" (`process_timeline`): 2–8 steps with time, title, text and photo;
  - both are in the page editor;
  - the "מאפיית הכפר" demo is rebuilt:
    - 15 products in 4 categories, each with a product photo and an in-use photo (36 new photos);
    - flour and crust palette, serif headings;
    - home: editorial hero → Friday countdown → products → "a night in the bakery" timeline → tiles →
      story → reviews → features → FAQ;
    - announcement bar and footer.
- Checks: lint, tsc, 326 unit tests, e2e 35/35 (including axe on the bakery home).
- For the founder: delete the old bakery demo, then press "יצירת חנויות הדוגמה" again.
- Open:
  - the countdown is display-only: checkout does not block orders after the cut-off;
  - next demo store to redesign.

## 2026-12-16 — Streetwear concept store "דרום" + four new blocks (ADR 0036)

- Done:
  - new block "ספירה לאחור לדרופ" (`drop_countdown`): a one-time launch in Israel time, giant numbers,
    and a live state after the launch;
  - new block "פס טקסט רץ" (`marquee`): with a pause button, static under reduced motion, readable once
    by screen readers;
  - new block "ארכיון קולקציות" (`drop_archive`): big numbered rows, status pills, a photo on hover;
  - new block "איך זה יושב" (`fit_guide`): people with height, the size they wear and a note;
  - all four are in the page editor;
  - new heading font Karantina (poster style);
  - a seventh example store, "דרום" (`street` template, `darom-street-demo`):
    - Florentin drop brand, concrete / black / safety orange;
    - 15 products in 5 categories, each with a product photo and a worn photo;
    - home: hero → marquee → next-drop countdown → products → fit guide → tiles → drop archive →
      features → FAQ;
    - it is also in the onboarding template picker ("סטריט ואופנת רחוב").
- Checks: lint, tsc, 329 unit tests, e2e 35/35 (axe on the street home; flaky axe fade fix).
- For the founder: press "יצירת חנויות הדוגמה" in /admin; only "דרום" is new, the existing stores are skipped.
- Open:
  - the countdown is display-only: it does not hide or unlock products;
  - next demo store to redesign (boutique, cosmetics, coffee, plants).

## 2026-12-17 — Evening boutique "בוטיק נועה" + "visit the shop" block (ADR 0037)

- Done:
  - new block "בואו לחנות" (`store_visit`): shop photo, address with a navigation link, weekly hours
    (Israel time), a live "open now / opens at" status, a note, and an optional WhatsApp booking button;
  - it is in the page editor (a row per weekday with open and close times);
  - new heading font Bellefair (thin evening serif);
  - "בוטיק נועה" rebuilt as an evening and events boutique:
    - wine, champagne and ivory;
    - 15 products in 4 categories, each with a dress-form photo and a worn studio photo (33 new photos);
    - home: hero → statement → products → "what's your evening" tiles → free alterations →
      reviews → visit the boutique → FAQ;
    - announcement bar and footer;
    - the onboarding picker now offers it as "בוטיק ערב ואירועים".
- Checks: lint, tsc, 333 unit tests, e2e 35/35 (axe on the boutique home).
- For the founder: delete the old "בוטיק נועה (דוגמה)" store, then press "יצירת חנויות הדוגמה" again.
- Open:
  - holidays and one-off closures are not modelled (the note covers it for now);
  - next demo store to redesign (cosmetics, coffee, plants).

## 2026-12-19 — Offline payment: cash / bank transfer / Bit (ADR 0038)

- Why: the offer is now paid from day one (990 ₪ setup + 350 ₪/month). Small food shops usually have no
  card terminal, so a store must be able to sell without one.
- Dashboard → תשלומים: "תשלום בלי סליקה" (cash, transfer, Bit + instructions text).
- Checkout: "איך משלמים?"; the order page shows the method, the amount and the instructions.
- The order is reserved at once: stock and coupon are taken, the business gets an e-mail / Telegram
  saying "טרם שולמה", and the shopper gets an e-mail with the instructions.
- Order page: "התקבל תשלום · סימון כשולמה" (audited; invoice + confirmation go out).
- Cancel gives the stock back. A refund is recorded only.
- The WhatsApp / Telegram bot offers the store's methods and sends its instructions as written.
- Checks:
  - new tests: `tests/unit/offline-payment.db.test.ts`, `tests/unit/offline-settings.test.ts`,
    `tests/e2e/offline-payment.spec.ts`;
  - lint and tsc clean; 341 unit tests and 36 e2e tests pass.
- Migration `0037_brainy_whistler.sql` (column `orders.payment_method`) runs on deploy.

## 2026-12-20 — Landing page motion

- Hero: headline words land one by one, then the lead line, CTAs and trust line; the store sliders zoom in; sliders and chat drift with the pointer; the hero copy lifts away on scroll (scroll timelines, where supported).
- Hero chat is live: types a request, Claude "thinks", replies, the owner approves ("פורסם ✓"), and it loops through three demo conversations.
- Scroll reveals for every section (staggered), the steps get a connecting line and icons that land in turn, the demo conversation plays message by message, the calculator total counts up, the nav turns solid and compact on scroll.
- Content is fully visible without JS; all motion is off under prefers-reduced-motion. The landing e2e waits for animations to settle before the axe scan.

## 2026-12-20 — Landing page fixes

- FAQ now matches the product: WhatsApp/Telegram ordering (incl. voice notes) is live, payment includes offline methods (cash / transfer / Bit), price is 990 ₪ setup + 350 ₪/month (ops/decisions.md 2026-12-19). Calculator fine print updated the same way.
- Slider cards are real screenshots of the four example stores (נגה תכשיטים, מאפיית הכפר, דרום, בוטיק נועה): home page + product grid each. Old illustrative images removed.
- No more ≈800px of white under the footer on desktop (.lp-root clips both axes; page background is dark).
- Tablet: the slider band is clipped and fades in, so it no longer runs over the trust line; small laptops (981–1200px): the floating chat no longer covers the headline.

## 2026-12-28 — "Shutter & rail" store concept for filming (marketing)

- One self-contained page (`ops/marketing/visuals/2026-12-28-shutter-rail/darom-store.html`): a night shutter rises on scroll, the camera enters the shop, garments swing on a rail, product with size and bag. Works offline, on phone and desktop.
- Also: demo recordings (wide and vertical), ambient loop, filming guide and captions in `ops/marketing/drafts/2026-12-28-reel-shutter-rail.md`.
- It is a concept, not a storefront block. Open for the founder: a public link before posting, and whether to build it as a real block.
- Public copy at `/darom` (platform host only): `public/demo/darom/index.html`, built by `src/build.cjs`; it says it is our concept and links home. Test: `tests/e2e/darom-concept.spec.ts`.

### "Hours" perfume store concept (same day)

- `/shaot` (platform host only): five stone niches, one scent per hour of the day; a tap lights a niche, zooms in, sprays. Built from `ops/marketing/visuals/2026-12-28-shaot-perfume/src`.
- A phone that scans the on-screen code controls the big screen: `app/api/demo-remote`, `lib/demo/remote.ts`, table `demo_rooms` (migration 0038), ADR 0039. Tests: `tests/unit/demo-remote.db.test.ts`, `tests/e2e/shaot-concept.spec.ts`.
- Ready vertical video, wide recording, filming guide and captions in `ops/marketing/drafts/2026-12-28-reel-shaot-perfume.md`. A concept, not a storefront block.

### "Kasefet" luxury watch dealer concept (same day)

- `/kasefet` (platform host only): a concept boutique for independent luxury watch dealers. 3D studies of six real models (GMT-Master II "Pepsi", Submariner Date, Nautilus, Royal Oak, Daytona, Astronomia) that open up to the movement; "price on request" instead of prices. No logos, no claim to be an authorised dealer, and a line on every screen that we have no link to the brands. The movement shown is generic. Built from `ops/marketing/visuals/2026-12-28-kasefet-watches/src`. Test: `tests/e2e/the-safe-concept.spec.ts`.
- Second pass on the founder's request: every watch rebuilt in much finer detail (real links, applied markers, engraved bezels, geared movement), with finishes computed per pixel so they stay sharp. Zoom by pinch, wheel, double tap, buttons or keyboard, up to a fixed limit. The open watch gets sharper textures; slow devices get fewer pixels.
- Third pass: the Rolex "Pepsi" opens the collection and leads the video. Two-colour 24-hour bezel with metal-filled engraved numerals, live red second-time-zone hand (London), five-piece Jubilee bracelet, engraved inner ring.
- Renamed "The-Safe" on the founder's request and moved to `/the-safe` (`/kasefet` redirects); our own link is off the page, and an open watch has next/previous arrows. Approved in stages, each needs a go-ahead: 1 done; 2 a Patek "ombré" (model to be confirmed by the founder); 3 try-on through the camera; 4 a new video (the current one shows the old name, do not publish).
- Stage 3 done: "לראות על היד" shows the open watch on the visitor's wrist, through the camera or on a photo, all on the device (ADR 0040). The founder tested it on a phone; version 2 fixes what the recording showed (strap closes round the wrist with a clasp, follows the forearm and not the fist, stays on when the hand turns over or leaves the picture, softer shadow, light from the picture). Version 2 was checked on that recording, waiting for a second phone test. Loading made faster: the first watch shows while the others are built behind it, and the tracker files are packed, fetched when a watch opens and kept in the browser (ADR 0040). "פירוק השעון" is now a text link next to "חזרה לאוסף".
- Vertical video, wide recording, cover, filming guide and captions in `ops/marketing/drafts/2026-12-28-reel-kasefet-watches.md`.
- Open for the founder: a legal opinion before paid ads that show other companies' trademarks.

### "The-Cover" concept car showroom (same day)

- `/the-cover` (platform host only): four fictional concept cars, each under a simulated cloth cover. Pull the cloth off by hand (or by button), turn the car, change the paint, open the doors (two of the cars), long-press to start. Dragging, keyboard and reduced motion are covered.
- Real brands are left out on purpose, with the founder's approval: model licences and trademarks (ADR 0041).
- About 0.7 MB for the page (before the server's compression) and 0.5 MB per car. Sources in `ops/marketing/visuals/2026-12-28-the-cover-cars/src`, tests in `tests/e2e/the-cover-concept.spec.ts`, filming draft in `ops/marketing/drafts/2026-12-28-reel-the-cover-cars.md`.
- Second pass on the founder's request ("more like a luxury showroom"): a real room round the cars (stone wall washed with light, walnut fins, floating light frames, polished floor, turntable, lounge corner, back-lit names) and a short walk-in past the other covered cars. The room's light is painted into textures, so it stays light on phones. Source: `room.js`.
- Draft, not live: one walkable hall with all the cars (`ops/marketing/visuals/2026-12-28-the-cover-cars/tour`). The founder wants real cars in it; prices and licence limits are in `real-car-models.md` next to it. Waiting for a decision on written permission from the model seller and on the purchase.
- The founder turned down the walkable draft with invented cars ("not fun, not pretty"): only real cars from real makers, led by the Bugatti Bolide. Proposed: pre-rendered photo-quality pictures instead of live 3D. Waiting for approval of the line-up, the seller's answer and the purchase.
- The founder wants the real cars modelled by us, not bought. First draft of the Bugatti Bolide is in `ops/marketing/visuals/2026-12-28-the-cover-cars/bolide`; second round now follows real photos (two-tone, carbon weave, tail); third round refined the nose and roof, and the car can now be entered (door opens, full cabin, look around). Test drive is planned for later. Ten more real cars approved and modelled (`../collection`), each with opening doors and a cabin; first drafts without reference photos, shown on a private page, not on the live site. The founder asked to see them in the hall with real details: a new hall draft (`../hall`) has all eleven, with sourced facts, a stand by each car, makers' logos and entry from the hall. Private page, live site unchanged; logos wait for the legal check. Self-review round before the founder looks: distinct tails and noses, three cabin types, calmer floor reflections, wheel shadows, larger stand text, better framing on phones. Per-car accuracy still needs reference photos.
- Not tried on a real phone yet. Next in the concept line, liked by the founder: jewellery, then handmade rugs ("קשר").
- Jewellery concept, working name The-Velvet (`ops/marketing/visuals/2026-12-28-the-velvet`): plan approved ("קראט" was dropped, the customer should not have to work). Stage 1, the look, is done as still mock-ups and waits for the founder. Stage 2 is the four diamond pieces. Nothing is on the live site.
- Demo sites in the admin panel (ADR 0042): `/admin/demos` lists all concept sites; The-House, the new The-Cover hall and The-Velvet mock-ups are served to platform admins only. Same change closed a leak: admin pages sent store names and owner e-mails in the HTML to signed-out visitors; every admin page now guards itself.
- Furniture concept, working name The-House (`ops/marketing/visuals/2026-12-28-the-house`): direction approved. Stage 1, the look, is done as still mock-ups (living room in two styles, home page, catalogue of nine pieces) and waits for the founder. The founder found it too ordinary and asked for a luxury showroom: new mock-ups of a stone hall with a stage per setting (`hall.html`, `focus.html`). Approved; the working hall with the centre stage is in `private/demos/the-house` (admin only). The founder then found the hall not luxurious enough: replaced by a private house by the sea at dusk (living room, dining room, library, bedroom) with live light: hour of day, fire, cloth colours, all in `private/demos/the-house` (admin only). The founder liked it and asked for models: six dining tables and three chairs in every combination, and five beds, with a cross-fade (names, prices and sizes are samples). Nothing is on the public site.

## Search promotion, stage 1, and guides (2026-12-29)

### Done

- Landing title and H1 carry the words people search ("הקמת חנות אינטרנטית"). Concept pages answer with `noindex`.
- Stores: description fallbacks, category descriptions, `Offer` data per variant, breadcrumbs (ADR 0043).
- Guides: two drafts at `/admin/articles`, full preview at `/article-preview/<slug>`. Public `/guides` answers 404 until one is approved.

### Remaining

- After the founder approves a text: set `status: "published"` in `lib/articles/<file>.ts`, commit, push.
- Not verified: how Google shows the pages (needs Search Console, founder task 17).
- Backlog D6: pages for price, WhatsApp orders and suppliers.

## Gamer set for store videos (2026-12-30)

- Done: one reusable 3D location (curved screen, neon cart mark, detailed keyboard and headphones) that any site recording can be placed on, with room colours per store. Two draft videos: The-House and the perfume store. See `ops/marketing/visuals/2026-12-30-gamer-set/README.md`.
- Founder approved the look and asked for: no mouse on the desk, a visible pointer and presses on screen (done).
- Real perfumes in the perfume store (founder approved the list): Baccarat Rouge 540, Chanel N°5, Black Orchid, Sauvage, Aventus, modelled in Blender inside the same stone niche, with real notes and sizes and example prices. Video re-recorded. Sources: `ops/marketing/visuals/2026-12-28-shaot-perfume/src/bottles3d/`.
- The repo is public, so the finished pictures, page and video of the real perfumes are held back (sent to the founder); the committed `as/` still has the older pictures. Push them once the repo is private or the founder approves.
- Gamer set: new all-black gaming keyboard (`src/kb2.py`), used in the Sense video.
- Next concept store: "סקורה" (Sakura), luxury Japanese kitchen knives. Brief in `ops/design/brief-sakura.md`. Stage 1 (first knife) done. Stage 2 (all five knives and the scrolling table, `ops/marketing/visuals/2026-12-30-sakura-knives/`) and stage 3 (opening: the knife cuts the petals) were shown; on 2026-12-31 the founder asked for a bright world and a story before the knives ("one petal", see the brief). The look is approved; the journey and the bright shop are built and wait for the founder. Next: knife story pages and a demo cart.
- The perfume store is now called "Sense" (founder). The live `/shaot` page and its address keep the old name until the founder approves replacing it.
- Open: the public `/shaot` page still shows the invented perfumes; replacing it needs the founder's approval. Real trademarks: ask a lawyer before publishing the page or the video. Nothing was posted.

## Concert tickets concept site (2026-12-30, awaiting founder)

- `ops/marketing/visuals/2026-12-30-arena-tickets/`: live 3D hall after the real Tel Aviv arena (founder's photos were for measuring only, not stored). Seat types as the founder listed: golden ring, VIP lounges, standing floor, lower and upper tier. Pick an area, fly in, see the stage from the place, sample ticket.
- Two angles for every area: "choose places" faces the seats (free ones lit, with a count), "the show" is the view from the place. The video shows both in four areas.
- Demo only: no artist or venue name, no sale, no payment, no personal details. Not on the public site.
- Open: founder approval to publish; written permission before any artist or venue name.

## Kaluy coffee shop and the series "30 sites in 30 days" (2026-12-31)

- `ops/marketing/visuals/2026-12-31-kaluy-coffee/`: machines, tools and a coffee made step by step, one cart. Day 1; site and video approved by the founder.
- `/admin/demos` now also serves Kaluy, the concert tickets and Sakura (admins only). A unit test fails when a new concept folder is neither listed nor explained.
- Day 2, pizzeria "Tishim" (`ops/marketing/visuals/2026-12-31-tishim-pizza/`): built and tested (mouse, touch, keyboard, reduced motion, eight screen sizes, contrast), on `/admin/demos`. Dough, sauce, falling toppings, oven, cutting, cart with several pizzas, delivery or pickup; demo only, no card field. Not tried on a real phone yet.
- Day 2, second version (2027-01-01, founder's notes): a walnut marble counter in place of the flat blue, fifteen more toppings, five special pizzas (sabich, campfire potato, sweet potato, pistachio, gorgonzola), an elliptical carousel that also holds the personal pizza, the cart on the same counter.
- Day 3, bakery "Magash" (`ops/marketing/visuals/2027-01-01-magash-bakery/`): built and tested (same groups as Tishim), on `/admin/demos`. Three oven decks, nine things to buy, whole or half, slicing, toppings, what was taken is missing from the tray, pickup or delivery by baking round; demo only, no card field. Not tried on a real phone yet.
- Day 4, gelato "Names" (`ops/marketing/visuals/2027-01-01-names-gelato/`): built and tested (mouse, keyboard, phone, reduced motion, melting, cart, back, nine screen sizes, contrast), on `/admin/demos`. Cone or cup, up to three scoops, toppings, melting with a freeze button, boxes by rows of flavour; demo only, no card field. Not tried on a real phone yet.
- Day 4, second version: a real gelato counter (terrazzo, tiled wall, glowing lamps) in place of the flat pink, with all eight flavours open on it and named. On a phone the first page also lists the flavours; a tap starts a cone.
- Day 5, plants "Chalon" (`ops/marketing/visuals/2027-01-01-chalon-plants/`): built and tested (mouse, keyboard, phone, reduced motion, sun and light fit, cart, back, nine screen sizes, contrast), on `/admin/demos`. The sun moves through one room, and each of eight plants says where it would like to stand; demo only, no card field. Not tried on a real phone yet.
- Day 5, second version: the room fills the whole screen (deep blue plaster, beams, curtain, lamp, a potting table near the camera) in place of half a room and a white panel. All plants, places and hours were rendered again.
- The-Safe's long browser test is now two tests, because together they ran out of time on the CI machine.
- Stores: the side menu now opens even when it is tapped before the page's scripts are ready (native dialog command in `components/storefront/side-nav.tsx`).
- CI: the 3D concept sites run in a job of their own; two of them side by side ran out of time.
- How the work runs and the queue: `ops/loop.md`.
- Day 6 video (דרום, streetwear) made at the founder's request: `ops/marketing/visuals/2026-12-31-30-sites/day-06-darom.mp4`, sources in `src/day-06/`. The recorder can now glide, drag and scroll. On wide short screens the garment name no longer covers the logo on `/darom`.
- Day 23, wine "Lgima" (`ops/marketing/visuals/2027-01-02-lgima-wine/`): a terrace over a vineyard before sunset. Five wines of our own; tilt the bottle and the glass fills, and the flavours of the grape rise out of it. Then a pine crate for six bottles, any mix or a ready one, with words burnt on it. Age 18 check and the health warning in the form. Built and tested (mouse, building, keyboard, phone, reduced motion, cart, back, screen sizes, contrast), on `/admin/demos`. Demo only, no card field. Not tried on a real phone yet. Next: day 24, guest cabin.
- Day 22, candles "Ptil" (`ops/marketing/visuals/2027-01-02-ptil-candles/`): a stone house at dusk with seven kinds of candles. The pointer is a match: a touched candle lights, its own light falls on the room, and what burns is the order. Every light was rendered apart and the browser adds them up in linear light, so any mix looks real. Ready evenings, a scent and colour for every candle, a gift box with words on a card. Built and tested (mouse, building, keyboard, phone, reduced motion, cart, back, screen sizes, contrast), on `/admin/demos`. Demo only, no card field. Not tried on a real phone yet. Next: day 23, wine.
- Day 20, perfume "Sense" (`ops/marketing/visuals/2027-01-02-sense-perfume/`): one bottle of our own design on a round table with four rooms around it (morning bedroom, orange grove, library, night roof). Turning the bottle (mouse, finger or arrows) turns the room, the light, the liquid and the page colours. Each side is a scent: the cap comes off, it sprays, and the notes are told by time. Then size, three caps and words cut into the glass. Built and tested (mouse, building, keyboard, phone, reduced motion, cart, back, screen sizes, contrast), on `/admin/demos`. Demo only, no real brand, no card field. Not tried on a real phone yet. Next: day 22, candles.
- Day 19, cosmetics "Gavan" (`ops/marketing/visuals/2027-01-02-gavan-lipstick/`): a dressing table behind the stage, with a real mirror and bulbs around it. The mirror is a map of shades: the lipstick is pulled over the glass (mouse, finger or arrows), the shade changes on the way, and where the hand stops is the shade. Three finishes that change the line already on the mirror, three cases, words cut into the cap. Built and tested (mouse, building, keyboard, phone, reduced motion, cart, back, screen sizes, contrast), on `/admin/demos`. Demo only, no card field. Not tried on a real phone yet. Next: day 20, perfumes.
- Day 18, sunglasses "Sinvur" (`ops/marketing/visuals/2027-01-02-sinvur-sunglasses/`): a wooden kiosk on the beach. Four ready pairs that can be changed, or one from scratch (four shapes, four colours, five lenses, polarised or not, three widths, three cases with a name). The pair is dragged over the beach or put on the eyes, the beach is sharp and coloured through the lenses, and the polarised lens takes the glare off the water. Built and tested (mouse, building, keyboard, phone, reduced motion, cart, back, screen sizes, contrast), on `/admin/demos`. Demo only, no card field. Not tried on a real phone yet. Next: day 19, cosmetics.
- Day 17, chocolate "Kubia" (`ops/marketing/visuals/2027-01-02-kubia-chocolate/`): a chocolate maker's kitchen with teal tiles and copper pans. Four ready bars that can be changed, or one filled column by column (three chocolates, six fillings, four toppings, four papers, words on the label); every choice breaks a square and shows the inside, and the paper slides over the bar at the end. What the bar contains is computed from the choices. Built and tested (mouse, building, keyboard, phone, reduced motion, cart, back, screen sizes, contrast), on `/admin/demos`. Demo only, no card field. Not tried on a real phone yet. Next: day 18, sunglasses.
- Day 16, bicycles "Davsha" (`ops/marketing/visuals/2027-01-02-davsha-bikes/`): a bicycle workshop with a sunlit brick wall. Four ready bicycles that can be changed, or one built from a bare frame (two frames, four colours, wheels, handlebars, saddles, four extras, three rider heights); every part flies to its place and the wheels roll in. Built and tested (mouse, building, keyboard, phone, reduced motion, cart, back, screen sizes, contrast), on `/admin/demos`. Demo only, no card field. Not tried on a real phone yet. Next: day 17, chocolate.
- Day 15, flowers "Givol" (`ops/marketing/visuals/2027-01-02-givol-flowers/`): a flower workshop in the morning. Four ready bouquets that can be changed, or one built stem by stem from seven flowers; each stem drops into the jug, then the bouquet is lifted, wrapped and tied with a bow, and gets a handwritten card. Built and tested (mouse, building, keyboard, phone, reduced motion, cart, back, nine screen sizes, contrast), on `/admin/demos`. Demo only, no card field. Not tried on a real phone yet. Next: day 16, bicycles.
- Day 13, books "Perek" (`ops/marketing/visuals/2027-01-02-perek-books/`): a walnut reading table at night with five books of our own; the chosen book opens and its paper world rises from the pages. How the story begins, a handwritten dedication on the first page, wrapping. Built and tested (mouse, all books, keyboard, phone, reduced motion, cart, back, nine screen sizes, contrast), on `/admin/demos`. Demo only, no card field. Not tried on a real phone yet. Next: day 15, flowers.
- Day 12, toys "Tzatz" (`ops/marketing/visuals/2027-01-01-tzatz-toys/`): five wooden toys of our own design asleep in boxes in a sunny playroom; the chosen box opens, the toy jumps out, wakes up and does its trick. Three colours, the child's name on the box, ribbon and greeting. Built and tested (mouse, all toys, keyboard, phone, reduced motion, cart, back, nine screen sizes, contrast), on `/admin/demos`. Demo only, no card field. Not tried on a real phone yet. Next: day 13, books.
- Day 11, sushi "Bis" (`ops/marketing/visuals/2027-01-01-bis-sushi/`): chopsticks lift each chosen piece from its plate on the counter and lay it in the lacquer tray; ready-made trays, a vegetarian filter, what the tray contains. Built and tested (mouse, sets, keyboard, phone, reduced motion, cart, back, nine screen sizes, contrast), on `/admin/demos`. Demo only, no card field. Not tried on a real phone yet. Next: day 12, toys.
- Day 10, watches "Rega" (`ops/marketing/visuals/2027-01-01-rega-watch/`): a watch of our own design on a watchmaker's bench, built and tested (mouse, taken apart, keyboard, phone, reduced motion, cart, back, nine screen sizes, contrast), on `/admin/demos`. It comes apart down to the movement, and every part that is chosen changes in mid-air; the hands show the real time. Demo only, no card field. Not tried on a real phone yet. Next: day 11, sushi.
- Day 8, bags "Kis" (`ops/marketing/visuals/2027-01-01-kis-bags/`): built and tested (mouse, keyboard, phone, reduced motion, packing by real sizes, cart, back, nine screen sizes, contrast). On `/admin/demos` only. Next: day 9, jewellery. Also queued: a cart and checkout for דרום (its page is public, so it waits for the founder's review).
- Day 8, second version: the bags stand on a bench in a sunny entrance hall, with their own shadows, in place of the flat green.
- Day 9, The-Velvet (jewellery) is on `/admin/demos` in place of its sketch: a velvet box opens on a dressing table, a touched piece comes close and turns, gold/size/length/engraving, cart with gift greeting. The founder judged the plain-colour backgrounds of the last sites generic: every site now needs a real place (`ops/design/models.md`, "המקום"); days 2, 4, 5 and 8 are queued for it in `ops/loop.md`.
