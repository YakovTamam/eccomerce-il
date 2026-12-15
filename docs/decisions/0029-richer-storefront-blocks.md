# 0029 — Richer storefront blocks (carousel, tabbed products, tiles, story, features)

## Context

Every example store looked like the same template with a colour swap: a boxed hero, one product grid,
a coloured header bar. The founder asked for a jewelry store with a hero carousel the owner controls,
"hot products" with category tabs, and a few more sections.

## Decision

- Five new block types in `lib/blocks/schemas.ts` (still no free HTML; MCP picks them up from the schema):
  `hero_carousel` (1–6 slides: image + alt, heading, text, CTA; interval 0–15 s),
  `product_tabs` (tabs = category id or null for "all"), `category_tiles`, `image_text`, `features`
  (a fixed icon set, rendered as inline SVG).
- The carousel follows the WAI-ARIA APG carousel pattern: pause button, prev/next, slide picker,
  stops on hover/focus, never auto-rotates under `prefers-reduced-motion`, inactive slides are `inert`.
  Product tabs follow the APG tabs pattern (RTL-aware arrow keys). Tab panels are rendered on the server.
- Draft reference checks cover the category ids inside `product_tabs`.
- Theme font gains `frank` (Frank Ruhl Libre headings + Heebo body), loaded with `preload: false`.
- Shared storefront polish applies to every store: a light sticky header with a cart icon and count,
  4:5 product cards, prices without `.00` (`formatPrice`), a "was" price only for single-price products
  (the old card printed "החל מ-₪12.00₪72.00"), and a cleaner FAQ.
- Example templates can declare a `home` spec; the jewelry template ("נגה תכשיטים") uses it. Photos are
  generated once and shipped in `public/demo/jewelry-*.webp` like the other templates.

## Consequences

The other templates still use the classic home page; they move to the richer layout one at a time.
