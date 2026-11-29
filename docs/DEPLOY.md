# Deploying to Vercel

## Project settings

- **Production Branch:** `main`. Preview deployments are built from every other branch.
  Check it explicitly (Settings → Environments → Production → Branch Tracking, or Settings → Git): a project imported from another template can have a different branch configured (we hit this: it pointed at `law-firm`), in which case pushes to `main` only create Previews and the old Production deployment keeps being served.
- **Redeploy** rebuilds the _same commit_ of the deployment you click. To ship new code, push to the Production Branch (or use a Deploy Hook).
- **Install/Build:** detected automatically (`pnpm`, `vercel-build` script).
- **Deployment Protection (SSO):** turn it off for Production if the landing page must be public.

## What the build does (`scripts/vercel-build.mjs`)

1. If `DATABASE_URL_UNPOOLED` or `DATABASE_URL` is set for that build environment: run `pnpm db:migrate`. A failed migration **fails the build**.
2. If neither is set (e.g. Preview): print a warning, skip migrations, and continue.
3. `next build`.

Recommended: give the database variables to **Production only**, so branch/preview builds never migrate the production database.

## Environment variables

| Variable                                                                                  | Value                                                                                              | Scope                |
| ----------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- | -------------------- |
| `DATABASE_URL`                                                                            | Neon pooled connection string                                                                      | Production           |
| `DATABASE_URL_UNPOOLED`                                                                   | Neon direct connection string (no `-pooler`)                                                       | Production           |
| `AUTH_SECRET`                                                                             | `openssl rand -base64 32`                                                                          | Production + Preview |
| `ENCRYPTION_KEY`                                                                          | `openssl rand -base64 32` (32 bytes). Never rotate once WhatsApp tokens are stored                 | Production + Preview |
| `CRON_SECRET`                                                                             | `openssl rand -hex 32`                                                                             | Production + Preview |
| `ROOT_DOMAIN`                                                                             | `xn--4dbklvp7aj.xn--4dbrk0ce`                                                                      | Production + Preview |
| `APP_URL`                                                                                 | `https://app.<root domain>` (needs a real domain, see below)                                       | Production           |
| `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET`, `R2_PUBLIC_URL` | Cloudflare R2 for images (see below)                                                               | Production           |
| `PAYMENT_PROVIDER`                                                                        | `mock` or `cardcom`                                                                                | Production           |
| `ALLOW_MOCK_PAYMENTS`                                                                     | `1` only for a demo without Cardcom                                                                | Production           |
| `CARDCOM_TERMINAL_NUMBER`, `CARDCOM_API_NAME`, `CARDCOM_API_PASSWORD`                     | from the Cardcom terminal                                                                          | Production           |
| `RESEND_API_KEY`, `EMAIL_FROM`                                                            | required: account e-mails (reset, verification) and order e-mails                                  | Production           |
| `ANTHROPIC_API_KEY`                                                                       | Claude API key for the WhatsApp/Telegram ordering agent (without it every chat is handed to staff) | Production           |
| `ANTHROPIC_MODEL`                                                                         | optional, default `claude-opus-5-5`                                                                | Production           |
| `WHATSAPP_APP_SECRET`                                                                     | Meta app → Settings → Basic → App secret (verifies `X-Hub-Signature-256`)                          | Production           |
| `WHATSAPP_VERIFY_TOKEN`                                                                   | any random string; the same value goes in Meta's webhook setup                                     | Production           |
| `SENTRY_DSN`                                                                              | optional, error tracking (no personal data is sent)                                                | Production           |

## What works where

- `https://<project>.vercel.app` serves the **landing page** (the platform site). Sign-up, the dashboard and storefronts need real hostnames.
- For the full product add the root domain and `app.<root>` plus a wildcard (`*.<root>`) to the Vercel project, then set `APP_URL`.
- The outbox needs a periodic call to `/api/cron/outbox` (`Authorization: Bearer $CRON_SECRET`): Vercel Pro cron or an external pinger. Invoices/e-mails are also attempted right after each payment.

## First admin

Sign up in the app, then run against the production database:

```sql
update users set platform_role = 'admin' where email = 'you@example.com';
```

## Chat channels (Phase 6)

- **WhatsApp**: in the Meta app, set the webhook URL to `https://app.<root domain>/api/webhooks/whatsapp` with the
  `WHATSAPP_VERIFY_TOKEN`, and subscribe to `messages`. A platform admin adds each store's number in `/admin`
  (phone number id, WABA id, access token). Free-form replies only work within 24h of the customer's last message.
- **Telegram**: the store owner connects a bot in the dashboard (Channels → paste the @BotFather token); the
  webhook is registered automatically and needs the public `APP_URL`.
- Outside production nothing is sent to WhatsApp/Telegram (`CHAT_TRANSPORT=log`); the dashboard inbox has a
  simulator. In production you can enable the simulator with `ALLOW_CHAT_SIMULATOR=1` (not recommended).

## Launch checklist (Phase 7)

1. Each store fills **מדיניות ונגישות** in the dashboard (business details + accessibility coordinator); the
   accessibility statement, privacy policy and cancellation policy are then complete. Review them with a lawyer.
2. Fill the platform's own details in `lib/legal/platform.ts` (business id, contact, accessibility coordinator).
3. Demo store: sign up with the owner account on the live site, then run against production
   `pnpm demo:store owner@example.com demo` (with `DATABASE_URL_UNPOOLED` and the `R2_*` variables set), or use the button in /admin.
4. Optional: `SENTRY_DSN` for error tracking.

## Images: Cloudflare R2

1. Cloudflare → R2 → **Create bucket** (e.g. `ecomm-il-images`).
2. Bucket → Settings → **Public access**: connect a custom domain (e.g. `img.<your domain>`) or enable the
   `r2.dev` URL. That address is `R2_PUBLIC_URL`.
3. R2 → **Manage API tokens** → Create token with _Object Read & Write_ on that bucket. It gives the
   Access Key ID and Secret Access Key. The Account ID is shown on the R2 overview page.
4. Put the five `R2_*` variables in Vercel (Production). Images are stored as `stores/<storeId>/<random>.<ext>`
   with a one-year cache. (Vercel Blob still works as a fallback if R2 is not configured.)

## Your platform admin and the example stores

1. Sign up on the live site (`https://app.<domain>/sign-up`) with your own e-mail.
2. Neon → your project → **SQL Editor**, run (with your e-mail):
   `update users set platform_role = 'admin' where email = 'you@example.com';`
   (or locally: `pnpm admin:grant you@example.com` with `DATABASE_URL_UNPOOLED`). There is deliberately no
   way to become admin from the app itself.
3. Open `https://app.<domain>/admin` → **יצירת 5 חנויות דוגמה**. Five complete stores (bakery, boutique,
   cosmetics, plants, coffee) are created under your account; running it again skips existing ones.

## Payments: each store's own terminal

Stores connect their own Cardcom terminal in the dashboard (**תשלומים**). The platform-level `CARDCOM_*`
variables are only a fallback and, in production, are used only with `ALLOW_PLATFORM_TERMINAL=1`
(money would go to the platform's account). Leave `PAYMENT_PROVIDER=mock` + `ALLOW_MOCK_PAYMENTS=1` only for a demo.

## E-mail is required for accounts

Password reset and e-mail verification send mail. Without `RESEND_API_KEY` and a verified `EMAIL_FROM`
domain, mails only go to the server log, and owners can't reset passwords or connect payments.

## Abandoned-checkout reminders

They are found by the same cron as the outbox (`/api/cron/outbox`). Run it at least every 15 minutes,
otherwise reminders go out late. Needs `AUTH_SECRET` (signs the links) and a real e-mail provider.

## Setting up Resend (all e-mail)

1. Create a Resend account and add a sending domain, preferably a subdomain such as `mail.<your-domain>`.
2. Add the DNS records Resend shows (SPF, DKIM, and a DMARC record) at your DNS provider and wait for "Verified".
3. Create an API key with "Sending access" only.
4. In Vercel (Production): `RESEND_API_KEY=<key>` and `EMAIL_FROM="איקומרס.ישראל <noreply@mail.<your-domain>>"`.
5. Redeploy, then open **/admin/system → שליחת מיילים** and send a test mail.

Customer mails (order confirmation, status, cart reminders) are sent under the store's name from that address,
with `Reply-To` set to the store's contact e-mail (legal settings) or an owner. Reminder mails carry
`List-Unsubscribe` + one-click POST (`/api/unsubscribe`), as Gmail and Yahoo require for marketing mail.

## Custom domains (self-serve)

Optional but recommended: a Vercel access token scoped to the project, plus `VERCEL_PROJECT_ID`
(and `VERCEL_TEAM_ID` for a team) in Production. Then domains that stores add are attached to the project
automatically and get SSL. Without them, add each domain in Vercel → Project → Domains yourself
(the store's "check" still verifies DNS and ownership).
