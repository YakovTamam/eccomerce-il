# לגימה (Lgima, "a sip"): wine, day 23 of the 30 sites

A terrace over a vineyard, an hour before sunset. Choose one of five wines, tilt its bottle with the pointer (or let it pour by itself), and as the glass fills the flavours of the grape rise out of it: plum, pepper and vanilla, or lemon, green apple and mint. Let go early and there is less wine and fewer flavours. Then a pine crate with room for six bottles of any mix, or a ready one, with words burnt on its front.

- `src/vine.py`: the whole place, in centimetres, in Blender: the table, the stone wall, the rows of vines, the glass at nine levels, every bottle in twelve poses from standing to pouring, the stream, and the crate from above, full of each wine.
- `src/labels.py`: our labels. `src/fruit.py`: the fifteen flavours, 16 frames each, lit from the same side as the table.
- `src/conv.py`: cuts the bottles, their shadows, the wine and the crate out of the renders, writes the pictures and `geo.json`.
- `src/all.sh` renders everything (about three hours on four cores). `src/kit.py`, `src/jw.py` and `src/st.py` are small modelling helpers.
- `src/app/`: the site (Frank Ruhl Libre and Assistant, OFL, from `@fontsource`). Between two rendered poses the bottle is turned and moved by exactly what is missing, so twelve poses move smoothly. `node build.mjs` writes `dist/`, `node e2e.cjs <group>` tests it (mouse, build, keys, phone, calm, shop, back, sizes, contrast).

Demo: the wines are ours, no real brand, the prices are samples, no order is sent and there is no card field. Payment would open the provider's own page. A wine shop in Israel sells from the age of 18, so the form asks for it and the health warning is shown.

Status: on `/admin/demos` (`private/demos/lgima`, built from here).
