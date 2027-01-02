# סינוור (Sinvur, "glare"): sunglasses, day 18 of the 30 sites

A wooden kiosk on the beach under a striped awning, with umbrellas, a lifeguard's hut and sails behind it. Four pairs stand on two shelves, and through their lenses the soft beach is sharp and coloured. The visitor takes one and changes it, or starts from scratch: shape, colour, width, lens, case and the words on it. The pair can be dragged over the beach (or moved with the arrows) and the beach stays where it is behind the lenses; one button puts the pair on the eyes. With a polarised lens the glare really leaves the water, because the beach was rendered twice.

- `src/far.py`: the beach, in metres, with and without the glare. `src/specs.py`: the glasses, in centimetres: a plate cut from four outlines and bent, two temples, four acetates. `src/near.py`: the kiosk, whose horizon is the beach's horizon. `src/home.py` and `src/compose.py`: the stand with four pairs, and each of them nearer. `src/stage.py`: one pair in layers, its shadow and the cases. `src/all.sh` renders everything, `src/conv.py` cuts the layers for the site and writes `geo.json`. `src/kit.py`, `src/jw.py` and `src/st.py` are small modelling helpers.
- `src/app/`: the site (Secular One and Assistant, OFL, from `@fontsource`). `node build.mjs` writes `dist/`, `node e2e.cjs <group>` tests it (mouse, build, keys, phone, calm, shop, back, sizes, contrast).

Demo: the glasses and their names are ours, no real brand, the prices are samples, no order is sent and there is no card field. A real shop must state the protection of its lenses. Payment would open the provider's own page.

Status: on `/admin/demos` (`private/demos/sinvur`, built from here).
