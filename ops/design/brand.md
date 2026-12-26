# Brand book — איקומרס.ישראל (Avihu maintains; founder approves changes)

## Logo

- Mark (2026-12-25, chosen by the founder from Higgsfield/Recraft concepts): a shopping cart leaning forward like a race car,
  speed lines cut into the basket — fast, digital commerce. Wheels (2026-12-26): sport "turbine" rims
  (tire, rim lip, 7 curved spokes, hub), set into arches cut in the body; the floating top fin was removed. Single color: ivory `#f4efe6` on dark, ink `#0b0b12` on light;
  in pages it takes `currentColor`. App icon / favicon: ivory cart on an ink rounded tile. (Previous mark "2א", awning over a
  chat bubble, retired.)
- Files: `public/brand/mark.svg` (vector), `public/brand/logo-on-dark.png`, `public/brand/logo-on-light.png`,
  `public/brand/profile-1080.png` (social avatar). Source: `lib/brand/mark.ts`, component `components/brand/logo-mark.tsx`.
- Wordmark: "איקומרס" in text color + ".ישראל" in the gradient. Never the letter-א square (retired).
- Minimum size 16px (favicon). Clear space ≥ ¼ of the mark around it.

## Color (platform only — not merchant stores)

| Token      | Hex                                                    | Use                                             |
| ---------- | ------------------------------------------------------ | ----------------------------------------------- |
| bg         | #06050f                                                | dark surfaces (landing, auth, merchant console) |
| text       | #f5f3ff                                                | text on dark                                    |
| muted      | #b4aed4                                                | secondary text on dark (9:1)                    |
| violet     | #8b5cf6                                                | brand accent                                    |
| magenta    | #d946ef                                                | gradient end, badges                            |
| cyan       | #22d3ee / focus #67e8f9                                | links, focus ring, gradient start on text       |
| button     | linear-gradient(135deg, #6d28d9, #9333ea 55%, #c026d3) | primary actions                                 |
| automation | rules #0d9488 · AI #8b5cf6 · human #d97706             | charts                                          |

## Type

- Heebo (Hebrew + Latin). Headlines 800, body 400–500. Line length < 80 characters.

## Voice

Hebrew, direct, practical, numbers over adjectives, no hype. Buttons say exactly what happens ("שמירה", "חיבור המסוף").

## Don't

- Our violet theme inside merchant stores.
- AI tells: identical card grids with the same soft shadow, ALL-CAPS eyebrows over every heading,
  "A · B · C" meta strings everywhere, gradient washes as decoration, a "→" on every button.
- Invented product photos.
