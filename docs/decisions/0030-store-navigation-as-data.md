# 0030 — Store navigation as data (configurable by the owner or by message)

## Context

The side menu and the mobile bottom bar were hard-coded in the storefront layout. Store owners should be able to
change them themselves, including by simply asking Claude ("add a WhatsApp button to the bottom bar").

## Decision

- `stores.settings.layout` holds the navigation, validated by `layoutSchema` (`lib/theme/layout.ts`):
  header (☰ button, desktop links), side menu (enabled, items, legal links), bottom bar (enabled, 2–5 items).
- An item is one of: `home`, `category` (id), `all_categories`, `link` (label + safe href), `cart`, `menu`
  (opens the side menu), `whatsapp` (E.164 phone). Optional icon from a fixed set. No free HTML or scripts.
- `readLayout()` re-validates on every read and falls back to defaults, so a bad value never breaks a store.
  `resolveNav()` turns items into concrete links; items pointing at deleted categories disappear.
- Category ids are checked against the store (RLS) on save and on draft creation and approval.
- Dashboard: "ניווט ותפריטים" on the design page saves directly (the owner is acting).
- MCP: `get_store_design` and `update_store_design`. A change by Claude is a new draft kind `design` (theme and/or
  layout) with a readable Hebrew summary; it applies only on approval, writes `audit_log`, and invalidates the cache.
  Parts not sent keep their current value.

## Consequences

New navigation features (an announcement bar, a search button) are added as new item kinds or layout parts in the
schema. The dashboard form, MCP and storefront pick them up from there.
