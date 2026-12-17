# 0037 — Store-visit block and the evening boutique

Date: 2026-12-17

## Context

The founder chose an evening and events direction for the "בוטיק נועה" example store, and one new
block, "בואי לבוטיק". Evening wear is still bought in person: women want to try the dress, and the shop
wants them to come in. A footer line with an address is not enough: the home page should say where the
shop is, when it is open, and whether it is open right now.

## Decision

- `store_visit`: a photo of the shop, eyebrow, heading and body, an address with a navigation link,
  weekly opening hours, a note, and an optional WhatsApp booking button.
  - Hours are 7 entries (index 0 = Sunday), each `{ open, close }` (`HH:MM`, Israel time) or `null` for
    closed. Closing must be after opening (no overnight hours, which shops don't need).
  - The hours table is grouped on the server ("ראשון–חמישי 10:00–20:00", "שבת סגור"), so it works without
    JavaScript and for screen readers. The "open now · until 20:00" / "closed · opens tomorrow at 10:00"
    status and today's row are computed on the client every minute in Israel time (pure functions in
    `lib/blocks/hours.ts`, DST-safe through the same wall-clock helper as the countdowns). The server
    can't know the visitor's "now", and cached pages would go stale.
  - Without a map link the button opens a Google Maps search for the address. The link opens in a new
    tab and says so to screen readers.
  - The WhatsApp button appears only when a phone number is set. Demo and template stores ship without
    one: we never put a made-up number on a store.
- New heading font Bellefair (thin, high-contrast evening serif, a single weight, so headings are never
  faked bold), available to every store.
- The boutique template is rebuilt as an evening boutique: wine, champagne and ivory; 15 products in
  4 categories (evening gowns, cocktail, suits and sets, evening accessories), each with a photo on a
  tailor's dress form and a worn studio photo; a home of hero → statement → products → tiles →
  alterations story → reviews (demo only) → visit the boutique → FAQ.

## Consequences

- One more small client component on the storefront (status and today's row), with no dependencies.
- Holidays and one-off closures are not modelled. The owner can say so in the note for now.
- The demo slug is unchanged, so an existing "בוטיק נועה" demo must be deleted before it is recreated.
