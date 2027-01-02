# גוון (Gavan, "shade"): lipstick, day 19 of the 30 sites

A dressing table behind the stage: a mirror with bulbs around it, four open lipsticks in front of it, and in the mirror the room behind you, with costumes on a rail and hats on a green wall. The mirror is a map of shades, cool to warm from side to side and light to deep from top to bottom. The visitor pulls the lipstick over the glass with the mouse, a finger or the arrows, and the shade changes on the way, in the line and in the lipstick itself. Where the hand stops is the shade. Then the finish, which changes the line that is already on the mirror, and the case, with words cut into the cap.

- `src/app/src/smear.js`: the lipstick on the glass. For every point it keeps the thickness and the colour, and works out the light from the thickness, so the ridges are real. Also the map of shades (OKLCH).
- `src/far.py`: the room behind the camera, in metres. `src/near.py`: the table, the mirror (a real one), the bulbs and the lipstick, in centimetres. `src/home.py`: the table with four lipsticks, and each of them lifted. `src/stage.py`: one lipstick in layers, standing and in the hand, the caps and the shadows. The colour is rendered white, and the site paints it. `src/all.sh` renders everything, `src/conv.py` cuts the layers and writes `geo.json`. `src/kit.py`, `src/jw.py` and `src/st.py` are small modelling helpers.
- `src/app/`: the site (Secular One and Assistant, OFL, from `@fontsource`). `node decal.cjs` draws the lines of the first page, `node build.mjs` writes `dist/`, `node e2e.cjs <group>` tests it (mouse, build, keys, phone, calm, shop, back, sizes, contrast).

Demo: the lipsticks and their names are ours, no real brand, the prices are samples, no order is sent and there is no card field. Colours differ between screens, and a real shop must list the ingredients. Payment would open the provider's own page.

Status: on `/admin/demos` (`private/demos/gavan`, built from here).
