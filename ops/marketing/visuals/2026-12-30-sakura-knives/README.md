# סקורה (Sakura): Japanese kitchen knives, concept store

Brief: `ops/design/brief-sakura.md`. Stage 1: one knife on the table, waiting for the founder.

- `mankai.webp`: "Mankai" (満開, full bloom), a 240 mm gyuto. Folded steel, hammered back, cherry-wood handle, horn ferrule, copper ring.
- Everything is modelled here: steel, wood, petals and blossoms are calculated, nothing bought, downloaded or generated. The engraving uses Yuji Syuku (OFL, npm `@expo-google-fonts/yuji-syuku`), saved next to the scripts as `yuji.ttf`.

Rebuild (Blender's `bpy`, about 5 minutes on 4 cores):

1. `python tex.py blade` and `python tex.py table`
2. `python scene.py out/final 128 1.25`: one file per light. `g0`..`g4` are the same light at five places along the blade.
3. `python grade.py out/final final.png 1.12 sky=.12 sun=1.7 fill=1 g0=.35 g3=1.25`
4. `python sweep.py out/final frames 0 1`: the light runs along the blade. The store will do the same live while scrolling.
