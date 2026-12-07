# Production deploy checklist (Yosef maintains; founder does the steps in Vercel)

Status: `[x]` verified · `[ ]` open · `[?]` done by founder but not verifiable from here.

## Vercel (founder — project is in another account)

- [x] Env `APP_URL=https://app.xn--4dbklvp7aj.xn--4dbrk0ce` (Production)
- [?] Env `DATABASE_URL`, `DATABASE_URL_UNPOOLED` (Neon) — founder reports set
- [?] Env `AUTH_SECRET`, `ENCRYPTION_KEY`, `CRON_SECRET` — set; mark as Sensitive (don't change `ENCRYPTION_KEY`'s value)
- [x] Env `ROOT_DOMAIN=xn--4dbklvp7aj.xn--4dbrk0ce` — verify value
- [ ] Env R2 storage vars (needed for uploads / demo stores)
- [x] Domains: apex, `www`, `app.` verified (DNS at Cloudflare)
- [ ] Domain `*.` (stores): CNAME added in Cloudflare; waiting for the `_acme-challenge` NS records / green status in Vercel
- [x] Redeploy from `main`; build log shows migrations ran (`vercel-build`)

## After deploy (Yosef verifies)

Note 2026-12-07: this cloud environment's network blocks our domain (proxy 403; adding it was rejected),
so the founder opens the health URL and pastes the JSON.

- [ ] `https://app.xn--4dbklvp7aj.xn--4dbrk0ce/api/health` → `ok: true`, commit = `origin/main`
- [ ] Root domain loads the landing page
- [x] Env `ADMIN_SETUP_TOKEN` (random, 16+ chars, Sensitive) → redeploy → founder signs up → opens `/claim-admin` and enters it (no SQL; ADR 0023) — founder is platform admin (2026-12-07)
- [x] Super admin dashboard opens
- [ ] Create a test store on a subdomain; a product; checkout with mock payments
- [ ] Our own store "איקומרס.ישראל" with the WhatsApp agent (inbound leads destination for David's CTAs)
