# "The-Safe" (first called "כספת") luxury watch boutique: sources

3D studies of six real models, built in code (three.js). No logo files, photos or stock models. Names are set in plain type.
Keep the "no link to the brands" line on the page and in the video, never write "authorised dealer", and never add made-up prices.
The movement shown when a watch opens is generic, not the brand's calibre.

- `watch.js` the watches, `app.js` the store, `page.html` the markup. `node build.cjs` writes `kasefet.html` (backup file) and `kasefet-public.html` (served at `/the-safe` from `public/demo/the-safe/index.html`).
- `gen/land.js` holds the coastlines of the globe (Natural Earth, public domain).
- `node zoom.cjs` checks pinch, pan, limits, double tap, wheel and keyboard zoom with real touch events.
- Video: `bash run.sh` records the store, `node lap.cjs 0 480` films it on a 3D laptop (`lap.js`), `node ov.cjs` draws the titles, `python3 snd.py` makes the sound, `bash enc.sh out.mp4` joins them.
- `node e2e.cjs ui` checks keyboard, mouse and touch; `node e2e.cjs 844 390` checks one screen size.

Needs `three`, `esbuild`, `playwright`, `@fontsource/frank-ruhl-libre` and `@fontsource/miriam-libre` in `node_modules`, plus ffmpeg.
Facts checked on 2026-12-28: size, reference and calibre on rolex.com, patek.com and audemarspiguet.com; Astronomia size and material on watchonista.com; Daytona calibre from dealers. "Pepsi" size, reference, calibre and its 2026 removal from the catalogue: from dealers, not from Rolex.
