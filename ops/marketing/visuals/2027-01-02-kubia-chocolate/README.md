# קוביה (Kubia, "cube"): chocolate shop, day 17 of the 30 sites

A chocolate maker's kitchen in the afternoon: teal glazed tiles, copper pans, jars of nuts, and four bars on a walnut stand, each with a broken square in front of it. The visitor takes one of the four and changes it, or fills a bar of their own: the chocolate, a filling for each of the four columns, something on top, the paper and the words on the label. Every filling breaks a square of its column, so one sees what is inside before buying.

- `src/bar.py`: the bar, square by square in centimetres, six fillings, four toppings, and a square broken in two. `src/room.py`: the kitchen, the paper sleeve and the light. `src/home.py` renders the counter with the four bars and each of them pulled out a little, `src/stage.py` the layers of one bar, the sleeves and the frames of a square that breaks. `src/all.sh` renders everything, `src/conv.py` cuts the layers for the site and writes `geo.json`. `src/kit.py`, `src/jw.py` and `src/st.py` are small modelling helpers.
- `src/app/`: the site (Suez One and Assistant, OFL, from `@fontsource`). `node build.mjs` writes `dist/`, `node e2e.cjs <group>` tests it (mouse, build, keys, phone, calm, shop, back, sizes, contrast).

Demo: the bars and their names are ours, no real brand, the prices are samples, no order is sent and there is no card field. What a bar contains (milk, nuts) is computed from the choices and is a sample too: a real shop must check it, with soy, gluten and its own kitchen. Payment would open the provider's own page.

Status: on `/admin/demos` (`private/demos/kubia`, built from here).
