# 0010 — Marketing foundations (Phase 5ב)

## Context

Merchants advertise on Meta and Google and need to know what works. Requirements: product catalogs on
both platforms, honest attribution, pixels that respect Israeli privacy law (Amendment 13) and consent,
and help from Claude with ad copy — without Claude ever spending money or launching ads.

## Decisions

- **Product feed** at `<store>/feeds/products.xml`: Google Merchant RSS 2.0 (accepted by Meta Commerce
  Manager too). Active products only, one item per variant (`item_group_id` = product), VAT-inclusive ILS
  prices from integer agorot, `sale_price` from compare-at, availability from stock. Products without an
  image are skipped (both platforms reject them) and counted in a response header. Cached per store tag.
- **Attribution**: the proxy stores the last non-direct touch (UTM tags, or gclid/fbclid → platform, or
  the referring site classified as organic/social/referral) in a first-party, httpOnly cookie for 30 days.
  It holds campaign data and the referrer host only — no click ids, no personal data — so it does not
  depend on marketing consent. Checkout copies it to `orders.attribution` (migration 0017).
  Decision for the founder/legal to confirm: we treat this as necessary first-party analytics.
- **Consent + pixels**: a basic banner (accept / decline, equally easy; changeable from the footer) shows
  only when the store configured a pixel. Before consent nothing from Meta/Google loads and no event is
  sent. After consent: PageView, ViewContent, AddToCart, InitiateCheckout, Purchase (eventID = order id).
- **Meta Conversions API**: queued through the outbox when a consenting shopper's order is paid; the
  worker sends a server-side Purchase with the same event_id (de-duplication), email/phone normalized and
  SHA-256 hashed, `_fbp`/`_fbc` only if consent. Skipped quietly when the store has no pixel/token.
  The CAPI token is stored AES-256-GCM encrypted (ENCRYPTION_KEY) and never rendered or returned.
- **Report**: paid revenue by source/medium or by campaign (Israel time, by payment date), dashboard
  page "שיווק" + MCP `get_attribution_report`.
- **Claude**: read-only marketing tools — `get_marketing_setup`, `create_campaign_link` (UTM links that
  must stay on the store), `get_attribution_report`, `get_ad_specs` (platform limits + honest-ad rules).
  Claude prepares copy and links; it never launches, pauses or pays for ads. With another connector for an
  ad platform it prepares there for the merchant to review.

## Consequences / open

- Google consent mode v2 signals and Google Ads enhanced conversions are not sent yet.
- The privacy policy page (Phase 7) must describe the attribution cookie, pixels and CAPI.
- Feed language/category mapping (google_product_category) is left to the platforms' auto-categorization.
