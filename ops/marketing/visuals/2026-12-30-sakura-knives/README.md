# סקורה (Sakura): Japanese kitchen knives, concept store

Brief: `ops/design/brief-sakura.md`. Stage 2 is ready: five knives on one long table. Waiting for the founder.

- `sakura.html`: the store so far, one file with no outside requests. Drag, swipe, wheel, arrows or keyboard; the light runs along each blade as it arrives. On a phone the table turns and the knife stands.
- `mankai.webp`: the first knife (stage 1).
- Knives, in the order of the blossom's life: Tsubomi (petty 140), Hanami (santoku 170), Mankai (gyuto 240), Yozakura (nakiri 165), Hanafubuki (yanagiba 270).
- Prices and stories are invented, and the page says so. No cart or story pages yet.
- Everything is modelled here, nothing bought or generated. Fonts: Frank Ruhl Libre, Assistant, Yuji Syuku (all OFL).

Rebuild (Python with Blender's `bpy`, numpy, scipy, Pillow; needs `libegl1`), from `src/` with `yuji.ttf` (npm `@expo-google-fonts/yuji-syuku`) next to the scripts:

1. `python tex.py <knife>` for every knife in `knives.py`, and `python tex.py table`
2. `python scene.py <knife> f/<knife> 96 1.1 wide` (5 to 7 minutes each on 4 cores): one file per light
3. `python pack.py f app/img` and `python stills.py f app/img`
4. In `app/`: `npm i esbuild @fontsource/frank-ruhl-libre @fontsource/assistant`, then `node build.mjs img` (or `node build.mjs img inline` for one file)
5. `node e2e.cjs`: mouse, touch, keyboard, calm mode, no WebGL, seven screen sizes
