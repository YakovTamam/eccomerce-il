# 0019 — Self-serve custom domains

## Decision

- Owners/admins add a domain in the dashboard (**דומיין**). We show the exact DNS records:
  apex → `A 76.76.21.21`, subdomain → `CNAME cname.vercel-dns.com` (overridable: `DOMAIN_A_RECORD`,
  `DOMAIN_CNAME_TARGET`), plus an ownership TXT `_ecomil-verify.<domain> = ecomil-verify=<token>`.
- "Check now" verifies BOTH ownership (TXT) and pointing (DNS, or Vercel's own status when connected).
  The first verified domain becomes primary (canonical URLs use it); owners can switch primary or remove.
- With `VERCEL_TOKEN` + `VERCEL_PROJECT_ID` (+ `VERCEL_TEAM_ID`) domains are attached to/detached from the
  Vercel project automatically (Vercel issues SSL). Without them, the platform admin adds the domain in Vercel.
- A hostname is unique platform-wide. Unverified claims older than 7 days are released, so nobody can squat
  a domain they don't control. Everything is audited; staff can't manage domains.

## Not yet

- Automatic periodic re-checks (today: the button), redirect from `<slug>.<root>` to the primary domain.
