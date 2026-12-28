# 0041: 3D car models for the "The-Cover" concept page

Date: 2026-12-28. Status: accepted.

## Context

The founder asked for a luxury car concept with Lamborghini, Ferrari, Bugatti and Pagani. Cars are too complex to model in code as we did with the watches, so the page needs ready-made models. The free models of real brands we looked at are labelled CC BY, but those we opened (Ferrari F40, Bugatti La Voiture Noire, Pagani Huayra) contain part names typical of video games, so the uploader may not have had the right to license them. A bought model would not include the right to use the brand either.

## Decision

- `/the-cover` shows four fictional concept cars under names we made up. The founder approved starting without real brands.
- Sources: "Car Concept" (Khronos sample, CC BY 4.0, credit required and shown on the page, logos removed) and "Free Concept Car" 003, 025 and 049 by Unity Fan. Their author titles them public domain (CC0); the files we got carry the Sketchfab Standard licence, which allows commercial use in derived works. We credit them too, and serve them only in our own reduced format.
- No performance numbers and no prices: the cars do not exist.
- Models are frozen, simplified and packed in our own format (16-bit positions, delta-coded, Brotli): about 0.5 MB per car instead of 7 to 36 MB, with no WebAssembly, so the site's CSP stays unchanged.
- The cloth is simulated on the visitor's device against a distance field computed at build time. The resting shape ships precomputed, so the page opens at once.

## Consequences

- Real brands need models from a clean source and a lawyer's opinion first.
- The credit in "על ההדמיה" must stay as long as the page uses "Car Concept".
