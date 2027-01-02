# דוושה (Davsha, "pedal"): bicycle shop, day 16 of the 30 sites

A bicycle workshop in the afternoon: a brick wall with the sun of a tall window on it, polished concrete, two bicycles on an oak shelf and two on the floor. The visitor takes one of the four and changes it, or starts from a bare frame. Every part flies to its place: the frame comes down, the wheels roll in and really turn, then the chain, the saddle, the handlebar and the extras. Changing a part sends the old one away and brings the new one.

- `src/bike.py`: the bicycle, part by part in centimetres: two frames in four colours, three pairs of wheels, three handlebars, two saddles, mudguards, rack, basket and lamp. `src/room.py`: the workshop and the light. `src/home.py` renders the room with four bicycles and each of them turned a little, `src/stage.py` every part on its own, the floor's shadow and the axles. `src/all.sh` renders everything, `src/conv.py` cuts the layers for the site and writes `geo.json`. `src/kit.py`, `src/jw.py` and `src/st.py` are small modelling helpers.
- `src/app/`: the site (Karantina and Assistant, OFL, from `@fontsource`). `node build.mjs` writes `dist/`, `node e2e.cjs <group>` tests it (mouse, build, keys, phone, calm, shop, back, sizes, contrast).

Demo: the bicycles and their names are ours, no real brand, the prices are samples, no order is sent and there is no card field. Payment would open the provider's own page.

Status: on `/admin/demos` (`private/demos/davsha`, built from here).
