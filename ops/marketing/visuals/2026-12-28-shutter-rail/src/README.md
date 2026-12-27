# Shutter & rail store: sources

- `app.js` + `page.html` + `as/`: the page. `npm i && node build.cjs` writes one self-contained `darom.html`.
- `e2e.cjs`: interaction test (mouse, keyboard, touch, offline). `rec.cjs`: frame-exact recording of the demo.
- `snd.py`, `amb.py`, `ov.cjs`: soundtrack, ambient loop, on-screen text.
- `plates.py`, `cutb.py`, `comp.py`, `hook.py`, `pack.py`: how the textures in `as/` were made.

Garment photos: `public/demo/street-*.webp`. Store front and interior: generated with Higgsfield.
