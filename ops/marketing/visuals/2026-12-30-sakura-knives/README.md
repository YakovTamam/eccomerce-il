# סקורה (Sakura): Japanese kitchen knives, concept store

Brief: `ops/design/brief-sakura.md`. The bright version is ready (2026-12-31): the journey, and five knives on one long table in daylight. Waiting for the founder.

- `sakura.html`: the bright store, one file with no outside requests (14 MB; the flight itself is about 4 MB per format when served as separate files). It opens with "one petal": a petal falls from the tree, we fly with it along the stream and into the workshop, it lands on the edge of a knife and is cut in two, and the shop opens. About 26 seconds by itself; scrolling hurries it or takes it back, a button or Escape skips it, calm mode and links to a knife never show it.
- The flight (`src/bright/src/journey.js`): the world is rendered at 61 places for wide screens and 61 for phones; between two of them every point is moved by its real depth, so it is smooth at any speed.
- `light-tree.webp`, `light-table.webp`: look frames for the bright version (2026-12-31), waiting for the founder. From `src/`, with a new folder per picture: `python world/world.py tree 56 1`, `python world/look.py tree tree.png 1.07`; `python day.py mankai table 80 1`, `python world/lookd.py table table.png 1.08`.
- `src/app/` holds the earlier dark version; `src/bright/` is the current one.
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

Rebuild of the bright version, after step 1 above:

1. The world: `python world/film.py W 11 .66667 all`, and `python world/film.py P 11 .66667 all tall` (hours on 4 cores; places that are done are skipped). The last picture again, larger: `python world/film.py W60 40 1.0 1.0`, and the same for `P60` with `tall`
2. `python world/filmpack.py W W bright/film`, `python world/hero.py W60 W bright/film`, and the same for P
3. The table: `python daytable.py <knife> fd/<knife> 80 1.0 wide`, then `python packday.py fd bright/imgf` and `python shade.py bright/imgf/shade.webp`
4. In `bright/`: `node build.mjs imgf` (or `node build.mjs imgf inline`), then `node e2e.cjs <case>` for opening, mouse, keys, phone, sizes, calm, nogl
5. The video: `node vid.cjs <folder> 1280 720 1.5 0 1`, and the sound with `python sound.py journey.wav 35.233`
