# 0031 — Editorial blocks, page background and subtle motion

Date: 2026-12-16

## Context

The founder wants every store to look like a hand-art-directed site, not a template.
The jewelry demo is the first store to get the treatment. Every new capability must
stay an owner-configurable option (dashboard editor + MCP), never one-off code.

## Decision

- Four new page blocks in the Zod `blockSchema` (no free HTML):
  - `editorial_hero`: full-bleed image with focal point and text tone.
  - `statement`: one large sentence.
  - `lookbook`: one image with numbered hotspots linked to real products. The product ids
    are validated like other block references, and missing products are dropped at render.
  - `mosaic`: an asymmetric image + text section.
- Theme gains:
  - `backgroundColor`: light only; contrast with body text must be ≥ 7:1.
  - `motion`: `none` | `subtle`.
- `subtle` motion:
  - a CSS hero settle and scroll reveals driven by a small client observer;
  - fully disabled under `prefers-reduced-motion`;
  - content stays visible without JS.
- Product page rebuilt:
  - large gallery and sticky buy box;
  - variant chips and a quantity stepper;
  - shipping/returns accordions from real store settings;
  - related products from the same category.
- Product cards cross-fade to the second image on hover. The second image is decorative
  (`alt=""`); its information is already on the page.

## Consequences

- Better-looking stores without new free-form surfaces; MCP picks the blocks up from the schema.
- Product photos now matter more (two per product recommended). Demo stores ship with both.
