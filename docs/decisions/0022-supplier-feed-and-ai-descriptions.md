# 0022 — Supplier feed (daily) and AI product descriptions

## Supplier feed

- The owner saves a public **https** link to the supplier's / ERP's CSV or XLSX. We download it once
  (SSRF-safe: same rules as remote images, 20MB, 30s), detect the columns (incl. Israeli ERP names such as
  "קוד פריט", "תיאור פריט", "יתרה") and require a SKU column plus price or stock.
- The cron runs each feed once a day (≤5 stores per run), creating a normal import processed by the outbox.
  By default it only updates existing SKUs (price, stock); creating products or updating details is opt-in.
- If the file's header changes, the run stops with a clear message (no silent re-mapping). Last run time and
  error are shown on the import page; "update now" runs it on demand. Automated runs are audited as `system`.

## AI descriptions

- "כתיבת תיאורים עם AI" writes descriptions for up to 20 products whose description is missing or under
  80 characters. The model gets facts only (name, category, unit, variants, SKU, current text), never prices,
  and is told not to invent specs or mention price/stock/delivery/warranty.
- Structured JSON output (Zod) with server-side refusal fallback. Output is checked: unknown ids, empty or huge
  texts and any text mentioning a price are dropped.
- The result is ONE `product_bulk_update` draft created by `ai_agent`; nothing changes until the owner approves.
  Without `ANTHROPIC_API_KEY` the button explains that AI isn't configured.
