# "Hours" perfume store: sources

- `app.js` + `page.html` + `as/`: the page. `npm i @fontsource/bellefair @fontsource/assistant qrcode-generator esbuild playwright && node build.cjs` writes `shaot.html` (local) and `shaot-public.html` (copied to `public/demo/shaot/index.html`).
- `e2e.cjs`: interaction test (mouse, keyboard, touch, screen sizes). `rec.cjs`: frame-exact recording of the big screen and the phone running the same script.
- `comp.py`, `ov.cjs`, `snd.py`: the vertical video, its text and its sound (synthesized, no licensed music).
- Phone as remote: `app/api/demo-remote`, ADR 0039. It works only on the live site.

Bottle pictures: generated with Higgsfield. The store, scents and prices are a concept.
