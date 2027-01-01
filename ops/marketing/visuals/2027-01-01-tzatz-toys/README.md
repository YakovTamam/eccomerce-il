# צץ (Tzatz, "popped up"): toy shop, day 12 of the 30 sites

A playroom in late afternoon sun: a braided rug, a bookshelf, five open boxes, and in each one a wooden toy asleep. The visitor picks a box. It shakes, the lid flies off, the toy jumps out, opens its eyes and does its trick: the bear drums, the robot marches, the rabbit hops, the elephant lifts its trunk, the whale rolls. Steps: colour (three each), the child's name on the box, wrapping, bag.

- `src/toys.py`: five toys of our own design, as functions of a pose. `src/world.py`: the room and the boxes. `src/home.py` renders the room, `src/stage.py` a toy waking up, frame by frame (28 frames out of the box, 20 of the trick). `src/tint.py` paints the three colours from one render. `src/all.sh` renders everything, `src/conv.py` packs it for the site: one `.bin` holds all frames of a toy in a colour. `src/jw.py` and `src/st.py` are small modelling helpers. The names on the boxes are Playpen Sans Hebrew (OFL); `world.py` expects it as `he.ttf`.
- `src/app/`: the site (Karantina, Varela Round and Playpen Sans Hebrew, all OFL, from `@fontsource`). `node build.mjs` writes `dist/`, `node e2e.cjs <group>` tests it (mouse, toys, keys, phone, calm, shop, back, sizes, contrast).

Demo: sample prices, no real brand, no order is sent and there is no card field. Payment would open the provider's own page.

Status: on `/admin/demos` (`private/demos/tzatz`, built from here).
