# 0020 — Bulk product import (Excel / CSV + images)

## Context

Large stores (e.g. building materials: thousands of SKUs) can't add products one by one.

## Decision

- **The browser reads the file** (XLSX via read-excel-file, CSV via PapaParse with UTF-8 → Windows-1255
  fallback for Excel's Hebrew CSVs) and the owner confirms an automatically guessed column mapping
  (Hebrew, Shopify, WooCommerce and common ERP headers). A preview shows products, variants and row errors
  before anything is saved. Rows sharing a "product group" become one product with variants.
- **Images**: links in the file (downloaded by the server, SSRF-safe) and/or a ZIP whose file names are SKUs
  (`CEM-25.jpg`, `CEM-25_2.jpg`); the browser unzips and uploads each image through the normal upload route,
  so no request exceeds serverless body limits.
- **The server re-validates every product group** (Zod), stores them in `product_import_items` (RLS) and
  processes small leased batches: the open page drives it, and an outbox job continues if the page is closed.
- **Matching by SKU** (case-insensitive): existing variants get price / compare-at / stock; name, description,
  category and images only when the owner ticks "update details". New SKUs create products, as drafts unless
  "publish" is ticked AND the product has an image. A file can be "update only".
- Limits: 20,000 rows per import, 100 variants and 10 images per product. Every import is audited
  (start + summary); per-row problems are downloadable as CSV.
