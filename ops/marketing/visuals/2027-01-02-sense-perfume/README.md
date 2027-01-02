# Sense: perfume, day 20 of the 30 sites

A round walnut table with one perfume bottle on it, and four rooms around the table: a bedroom in the morning, an orange grove at noon, a library with a fire in the evening and a roof above the city at night. Every face of the bottle looks at one of them and carries the name of one scent. The visitor turns the bottle with the mouse, a finger or the arrows, and the room, the light, the colour of the liquid and the colours of the page turn with it. In the scent step the cap comes off and the bottle sprays, and the notes are told by time: at once, after an hour, in the evening. Then the size, the cap and words cut into the glass.

- `src/rooms.py <0..3>`: the four rooms, in metres, each a quarter of the circle seen from the middle of the table. `src/pano.py`: joins them into the light around the bottle (what it reflects and refracts) and into the four wide backgrounds.
- `src/bottle.py`: the table, the things on it, the bottle and the three caps, in centimetres. One picture for every 5 degrees, the caps apart. It also writes `geo.json`. `src/names.py` draws the names on the glass.
- `src/all.sh` renders everything, `src/conv.py` makes the pictures of the site, `src/comp.py` puts a frame on its room for a look. `src/kit.py`, `src/jw.py` and `src/st.py` are small modelling helpers.
- `src/app/`: the site (Bellefair and Assistant, OFL, from `@fontsource`). `node build.mjs` writes `dist/`, `node e2e.cjs <group>` tests it (mouse, build, keys, phone, calm, shop, back, sizes, contrast).

Demo: the bottle, the scents and their names are ours, no real brand, the prices are samples, no order is sent and there is no card field. A real shop must list the ingredients and allergens. Payment would open the provider's own page.

Status: on `/admin/demos` (`private/demos/sense`, built from here).
