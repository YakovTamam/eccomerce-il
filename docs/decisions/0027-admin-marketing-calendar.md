# 0027 — Platform marketing calendar in the super-admin panel

Date: 2026-12-13 · Status: accepted

## Context

The marketing agent (David) plans the platform's own content as JSON files in
`ops/marketing/calendar/<campaign>.json`. The founder needs to see the plan on a phone, edit posts,
track status/results and pick the generated visuals, without editing files.

## Decision

- Two **platform** tables (not tenant data: no `store_id`, no RLS, no `app_rls` grants, like
  `platform_audit_log`): `marketing_posts` and `marketing_assets` (migration `0031_cynical_red_ghost`).
  Assets keep `post_id` nullable (`on delete set null`) so generated media is never lost.
- A post is identified by `(campaign, slug)`; campaign = file name. The spec asked for a globally unique
  `slug`, but calendar ids like `p01` repeat across campaigns, so uniqueness is per campaign.
- `/admin/marketing` → "ייבוא תוכנית" reads the chosen file from disk at request time (shipped via
  `outputFileTracingIncludes`), validates it with Zod and upserts. Rows past `draft` are skipped unless
  "force"; even forced imports replace only planned content, never status / `metric_actual` / `published_url`.
- Views: a Sun–Sat week grid (table, RTL) on wide screens and a list grouped by week on phones; goal is
  shown by color + icon + screen-reader text; filters by channel/goal are links (`searchParams`).
- `/admin/marketing/[postId]`: full edit form and an asset gallery (attach by https URL, select, remove).
- Every server action calls `requirePlatformAdmin()` first; every write logs to `platform_audit_log` with
  `store_id = null` (`marketing.import|post_update|asset_add|asset_select|asset_remove`).

## Consequences

The JSON file stays the planning source; the DB holds execution state (status, results, chosen assets).
Videos are linked, not embedded (CSP has no `media-src` for external hosts). No auto-publishing to
social networks (out of MVP scope).
