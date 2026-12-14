# 0028 — Store subdomains are attached to Vercel one by one

- Status: accepted
- Date: 2026-12-14

## Context

Stores live at `<slug>.איקומרס.ישראל` (`<slug>.xn--4dbklvp7aj.xn--4dbrk0ce`). The root domain's DNS is on
Cloudflare: a `*` CNAME routes every subdomain to Vercel, and the image domain `img.` must be on Cloudflare
DNS to serve the R2 bucket. Vercel only issues a wildcard certificate when it runs the domain's DNS, so
store subdomains answered with `ERR_SSL_PROTOCOL_ERROR` while `app.` (attached on its own) worked.

## Decision

Every store's subdomain is attached to the Vercel project as its own domain. Vercel then issues a
certificate for that one hostname by HTTP validation, which works with DNS on Cloudflare.

- `createStoreForUser` attaches `<slug>.<ROOT_DOMAIN>` after the store is committed (best effort: a hosting
  API failure is logged and never blocks opening a store).
- The platform admin's system page has "חיבור כל החנויות ל-Vercel" for existing stores; it is idempotent and
  is written to `platform_audit_log` as `subdomains.attach`.
- Uses the same `VERCEL_TOKEN` / `VERCEL_PROJECT_ID` as custom domains (ADR 0019). Without them nothing is
  attached and the card says so.

## Consequences

- DNS stays on Cloudflare (no risk to mail records, R2 image domain keeps working).
- One Vercel project domain per store. If the plan's per-project domain limit becomes a constraint, revisit:
  move DNS to Vercel (and the image domain off Cloudflare) or put a Cloudflare-for-SaaS layer in front.
- Slugs never change today; if renaming is added, it must detach the old hostname and attach the new one.
