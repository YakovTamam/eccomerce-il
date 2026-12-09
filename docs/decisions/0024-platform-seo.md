# 0024 — Platform (marketing) site SEO

Date: 2026-12-09 · Status: accepted

## Context

The marketing site (apex + `www`) had a relative canonical, no `metadataBase`, no sitemap, no share image,
no structured data and only `favicon.ico`. Store hosts and `app.` are rewritten by `proxy.ts` and keep their own robots/sitemap.

## Decision

- `lib/seo/platform.ts` is the single source: `platformOrigin()` = `https://<ROOT_DOMAIN>` (Punycode) in production,
  `http://localhost:3000` otherwise. `app/(marketing)/layout.tsx` sets it as `metadataBase`, so the existing relative
  canonicals become absolute on the apex. `www` keeps serving the same pages; canonical points to the apex. No redirect
  (founder hasn't decided).
- `app/sitemap.ts` + `app/robots.ts` (with `Sitemap:` and `Host:`) for the platform only. On store hosts `/sitemap.xml`
  is still rewritten to the store sitemap; on `app.` it 404s.
- Share image, apple icon and SVG icon live inside `app/(marketing)/`, so their `<link>`/`<meta>` tags are only emitted on
  marketing pages, never on storefronts (which would otherwise point at paths the proxy rewrites into the store tree).
- `next/og` (Satori) has no bidi: Hebrew lines are reversed with `rtlLine()` (Hebrew needs no shaping). Heebo TTFs (OFL)
  are bundled in `assets/fonts/` (no build-time network), and traced via `outputFileTracingIncludes`.
- JSON-LD: Organization, WebSite, FAQPage (FAQ moved to `components/landing/faq.ts`), serialized with `<` escaped.
  `public/logo.svg` is the stable logo URL for structured data.

## Consequences

Search Console can take `https://xn--4dbklvp7aj.xn--4dbrk0ce/sitemap.xml`. New marketing pages must be added to
`PLATFORM_PATHS`.
