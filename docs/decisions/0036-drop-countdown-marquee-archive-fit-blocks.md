# 0036 — Drop countdown, marquee, drop archive and fit-guide blocks

Date: 2026-12-16

## Context

The founder asked for a streetwear concept store that does not reuse the jewelry or bakery block set.
Drop-based streetwear brands sell in short limited releases. Their home page is about "when is the
next drop", "what came before" and "how does it fit". The founder picked four blocks for the new
example store "דרום" (a seventh demo store; the boutique stays).

## Decision

- `drop_countdown`: a one-time launch moment (`at`, `YYYY-MM-DDTHH:MM`, Israel time, DST-safe via
  `israelInstant` in `lib/blocks/deadline.ts`), with heading, body and CTA, and a separate live heading
  and body after the launch.
  - The launch time ("עולה ב-25.12 בשעה 20:00 (שעון ישראל)") is server text. The giant ticking numbers are
    client-only, `aria-hidden`, and hidden until mounted (no hydration flash).
  - Display only: it does not hide or unlock products. Scheduling product visibility is a separate decision.
- `marquee`: 1–8 short phrases on a running band (brand, light or dark tone).
  - The full text is rendered once for screen readers (`sr-only`); the moving copies are `aria-hidden`.
  - A visible pause button (WCAG 2.2.2), whose label switches between "עצירה" and "הפעלה". Under
    prefers-reduced-motion the band is static and the button is hidden.
  - A marquee next to a full-bleed band sits flush against it (no section gap).
- `drop_archive`: 1–12 rows of number, title, date, a status pill ("SOLD OUT", "באוויר", "בקרוב"), an
  optional link and an optional photo. On desktop the photo appears on hover / keyboard focus; it is
  decorative (`alt=""`) because the row text already says everything.
- `fit_guide`: 1–6 people, each with photo, name, height, the size they wear and a note, plus an optional
  product link. The size badge on the photo is decorative; the same size is in the text.
- New heading font Karantina (condensed, poster style), available to every store in the design settings.
- The "street" template ("דרום"): 15 products in 5 categories, each with a product photo and a worn photo,
  plus a hero and drop photos (34 images, gpt_image_2_6 through Higgsfield).
- All four blocks are editable in the page editor and available to MCP / the assistant through the shared
  block schema.

## Consequences

- Two more small client components on the storefront (countdown, marquee), with no dependencies.
- The demo countdown target is set when the store is created (9 days ahead). An old demo store will
  eventually show the live state; recreating the demo resets it.
- e2e axe checks now reveal every scroll-reveal section before scanning. axe scrolls while it checks,
  and fades that start mid-scan gave false contrast failures.
