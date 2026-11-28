# 0009 — Catalog power tools over MCP (Phase 5א)

## Context

Merchants want Claude to handle catalog chores at scale: add many products, change prices by a rule
("15% off the candles, round to .90"), pull images from links, and enrich product pages. The hard rules
still apply: material changes (prices, content) go through drafts and approval; all AI writes are audited;
a model must never be able to reach internal networks.

## Decisions

- **Bulk create** (`bulk_create_products`, ≤50): products are created immediately but in `draft` status
  (hidden), like `create_product`. All products are validated before anything is downloaded and are
  inserted in ONE transaction (all-or-nothing). Images are best-effort: failures are reported per image.
- **Bulk update / price rules** produce ONE draft of a new kind `product_bulk_update`
  (payload = list of per-product changes, each with its own `baseUpdatedAt`). Approval applies all items in
  one transaction; a single stale product fails the whole approval (nothing partial goes live).
- **Price rules** are pure integer functions (`lib/catalog/price-rules.ts`): percent / amount / set /
  end_sale, optional "as sale" (old price kept as compare-at, and the original price kept when a sale is
  already running), rounding none / whole / ₪X.90. The draft summary lists before → after per variant.
- **Image import by URL** (`lib/storage/remote.ts`): https only, default port, no credentials; the IP check
  runs inside the socket's own DNS lookup, so DNS rebinding cannot swap in a private address; IP literals
  checked directly; blocked ranges include private, loopback, link-local/metadata, CGNAT, multicast,
  reserved, IPv6 ULA/link-local, v4-mapped, NAT64 and 6to4; ≤3 redirects (each re-checked), 10s timeout,
  5MB cap, magic-byte sniffing (no SVG). Downloaded images are stored first; attaching them to a product is
  a draft (`addImages`). Rejected drafts can leave orphaned files in storage (acceptable; cleanup later).
- **Product page blocks**: `products.page_blocks` (jsonb) holds extra content under the product details,
  using the existing page block types (max 20), validated on write and on read, with product/category
  reference checks. Changed only through a draft (`set_product_page_blocks`). The dashboard product form
  does not touch this column.

## Consequences

- New tools: `bulk_create_products`, `bulk_update_products`, `update_prices`, `import_product_images`,
  `set_product_page_blocks`; `create_product` accepts image links; `get_product` returns `page_blocks`.
- Migration 0016 adds `products.page_blocks`.
- Open: a dashboard editor for product page blocks (today they are edited via Claude only), orphan image cleanup.
