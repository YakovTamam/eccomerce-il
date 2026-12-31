# סקורה (Sakura): Japanese kitchen knives, concept store

Brief: `ops/design/brief-sakura.md`. Stage 3 is ready: the opening, and five knives on one long table. Waiting for the founder.

- `sakura.html`: the store so far, one file with no outside requests. Drag, swipe, wheel, arrows or keyboard; the light runs along each blade as it arrives. On a phone the table turns and the knife stands.
- The opening (`src/app/src/opening.js`): petals hang in the dark while the pictures load, the knife crosses, time slows, the petals in its way are really cut in two (each half keeps its own side of the cut line), and the table opens behind them. 4.8 seconds, drawn live. A touch, a key or the wheel skips it; calm mode and links to a knife never show it. A few petals keep falling over the table.
- `light-tree.webp`, `light-table.webp`: look frames for the bright version (2026-12-31), waiting for the founder. From `src/`, with a new folder per picture: `python world/world.py tree 56 1`, `python world/look.py tree tree.png 1.07`; `python day.py mankai table 80 1`, `python world/lookd.py table table.png 1.08`.
- In progress (2026-12-31, look approved by the founder): the bright version, "one petal". Source in `src/bright/` (page), `src/world/film.py` (the flight, 61 places for wide screens and 61 for phones), `src/daytable.py` (the shop in daylight). `sakura.html` is still the dark one.
- `mankai.webp`: the first knife (stage 1).
- Knives, in the order of the blossom's life: Tsubomi (petty 140), Hanami (santoku 170), Mankai (gyuto 240), Yozakura (nakiri 165), Hanafubuki (yanagiba 270).
- Prices and stories are invented, and the page says so. No cart or story pages yet.
- Everything is modelled here, nothing bought or generated. Fonts: Frank Ruhl Libre, Assistant, Yuji Syuku (all OFL).

Rebuild (Python with Blender's `bpy`, numpy, scipy, Pillow; needs `libegl1`), from `src/` with `yuji.ttf` (npm `@expo-google-fonts/yuji-syuku`) next to the scripts:

1. `python tex.py <knife>` for every knife in `knives.py`, and `python tex.py table`
2. `python scene.py <knife> f/<knife> 96 1.1 wide` (5 to 7 minutes each on 4 cores): one file per light
3. `python pack.py f app/img` and `python stills.py f app/img`
4. The knife of the opening: `python scene.py mankai cut 110 1.5 cut`, then `python packcut.py cut app/img`
5. In `app/`: `npm i esbuild @fontsource/frank-ruhl-libre @fontsource/assistant`, then `node build.mjs img` (or `node build.mjs img inline` for one file)
6. `node e2e.cjs`: the opening, mouse, touch, keyboard, calm mode, no WebGL, seven screen sizes
