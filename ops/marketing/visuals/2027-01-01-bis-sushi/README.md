# ביס (Bis, "bite"): sushi counter, day 11 of the 30 sites

An evening at a sushi counter: pale hinoki wood, a lit paper lantern, a tub of rice, a cup of tea. Ten kinds stand on two glazed plates, each with its name. The visitor picks one, and a pair of chopsticks lifts it from its plate and lays it in the lacquer tray. A ready-made tray fills itself piece by piece; a click on a piece takes it out. Steps: size, filling, what comes with it, summary, bag.

- `src/sushi.py`: every piece, modelled grain by grain. `src/world.py`: the counter. `src/parts.py` renders each piece in each row of the tray, and its shadow on the lacquer, in the light of the counter. `src/all.sh` and `src/wide.sh` render everything, `src/conv.py` turns it into the site's pictures. `src/jw.py` and `src/st.py` are small modelling helpers. The font for the name signs is Frank Ruhl Libre (OFL); `world.py` expects it as `he.ttf`.
- `src/app/`: the site (David Libre, OFL, from `@fontsource/david-libre`). `node build.mjs` writes `dist/`, `node e2e.cjs <group>` tests it (mouse, sets, keys, phone, calm, shop, back, sizes, contrast).
- The page moves pieces and chopsticks through the same camera the pictures were made with (`P` in `main.js`), so a piece that is lifted also comes closer.

Demo: sample prices and times, no real brand, no order is sent and there is no card field. Payment would open the provider's own page.

Status: on `/admin/demos` (`private/demos/bis`, built from here).
