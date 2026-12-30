# "Hours" perfume store: sources

- `app.js` + `page.html` + `as/`: the page. `npm i @fontsource/bellefair @fontsource/assistant qrcode-generator esbuild playwright && node build.cjs` writes `shaot.html` (local) and `shaot-public.html` (copied to `public/demo/shaot/index.html`).
- `e2e.cjs`: interaction test (mouse, keyboard, touch, screen sizes). `rec.cjs`: frame-exact recording of the big screen and the phone running the same script.
- `comp.py`, `ov.cjs`, `snd.py`: the vertical video, its text and its sound (synthesized, no licensed music).
- Phone as remote: `app/api/demo-remote`, ADR 0039. It works only on the live site.

- `bottles3d/`: the five real bottles (Baccarat Rouge 540, N°5, Black Orchid, Sauvage, Aventus), modelled in Blender (bpy 5.3) and measured from product photos, which are not kept here.
  - `plate.py`: empties the stone niche by combining the five older pictures (`as/` at commit `8c185c0`); results are `plate0..4.webp`.
  - `lib.py` (shapes, glass, niche, lights), `bottles.py` (one function per bottle), `shot.py <0-4> shade|final <scale> <samples>`, `view.py ratio <k>` (shadow map), `fin.py` (final picture for `as/`), `outline.py` (outlines for `SH` in `app.js`).
  - Fonts: open `@fontsource` families converted to ttf in `f/`.

Stone niche: generated with Higgsfield. Prices are examples. The brands are real and have no connection to us: the page says so, and a video needs a lawyer's opinion before it is published. The public `/shaot` page still shows the older, invented perfumes until the founder approves.

The pictures in `as/` and `shaot-store.html` in the repo are still the older ones: the new ones show real trademarks and are held back while the repo is public. `bottles3d/` rebuilds them in about five minutes.
