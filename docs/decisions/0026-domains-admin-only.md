# 0026 — Custom domains are managed by the platform admin only

Date: 2026-12-11 · Status: accepted · Amends: 0019

## Context

ADR 0019 made custom domains self-serve for store owners/admins. The founder wants full control:
merchants must not add, check, set primary or remove domains.

## Decision

- The merchant server actions (`stores/[storeId]/domain-actions.ts`) and their client forms were deleted,
  so no merchant-callable endpoint exists. The merchant nav item and the onboarding step "דומיין משלכם" were removed.
- `/stores/[id]/domain` stays as a read-only status page (no forms) so old links don't 404.
- `/admin/stores/[id]` → "דומיינים" card is the single place to manage domains. Every action calls
  `requirePlatformAdmin()`:
  - add → `addStoreDomain` (ownership token + automatic hosting attach, ADR 0019 flow), audited;
  - "בדיקת DNS" → `checkStoreDomain` (TXT + A/CNAME / hosting check);
  - "אימות ידני" → admin override (when the admin controls the DNS directly);
  - primary / unverify / remove (remove also detaches from the hosting provider).
- The DNS records the customer (or the admin) must add are shown on the admin card with copy buttons.

## Consequences

Domain setup becomes a managed service (can be part of the setup fee). The `lib/domains/service.ts`
functions are unchanged and still tested.
