# פתיל (Ptil, "wick"): candles, day 22 of the 30 sites

A stone house at dusk. Seven kinds of candles stand on a wooden table, in the window and in a niche, and nothing burns. The pointer is a burning match: touch a candle and it lights, and its light falls on the walls, the table and the other candles. What is burning is what is in the order, so the room is the cart. Ready evenings light a few together. Then a scent for every candle (the wax takes its colour) and the gift box, with words on a card that stands in front of it.

- `src/room.py`: the whole place, in centimetres, in Blender. The dusk and every candle are rendered apart, each as if it were the only light (`room.py light <name> out.exr`), and `room.py mask` says where the wax is.
- `src/conv.py`: turns them into pictures for the browser and writes `geo.json` (where the flames stand, how bright each picture is).
- `src/app/src/light.js`: adds the lights up in linear light on the graphics card, colours the wax, brings the sum to the screen the way Blender does (AgX), and draws the flames. Light really adds up, so any mix of candles looks as if it was rendered together. A browser without WebGL 2 gets one picture of the lit room, and the shop still works.
- `src/all.sh` renders everything. `src/kit.py`, `src/jw.py` and `src/st.py` are small modelling helpers.
- `src/app/`: the site (Bona Nova and Assistant, OFL, from `@fontsource`). `node build.mjs` writes `dist/`, `node e2e.cjs <group>` tests it (mouse, build, keys, phone, calm, shop, back, sizes, contrast).

Demo: the candles are ours, no real brand, the prices and the burning hours are samples, no order is sent and there is no card field. Payment would open the provider's own page.

Status: on `/admin/demos` (`private/demos/ptil`, built from here).
