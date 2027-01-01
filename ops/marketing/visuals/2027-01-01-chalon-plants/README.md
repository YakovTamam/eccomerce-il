# חלון (Chalon, "window"): plant shop, day 5 of the 30 sites

One room with a window, over the whole screen: deep blue plaster, wooden beams, a linen curtain, a lamp on a sideboard, and a potting table near the camera. The words sit on the quiet wall. The visitor says when the sun comes in and where there is space; the site shows the sun moving over the floor through the day and which plants would like to stand there. Every plant can be moved around the room, and the page says honestly when a place has too much or too little light (or when no place in the room fits). White, terracotta or charcoal pot, quantity, delivery or pick-up.

- `src/plants.py`: our own models of eight plants. `src/room.py`: the room and the real path of the sun (latitude 32, mid-October) for windows facing east, south and west; north gets sky light only. `src/shoot.py` renders sky light and sun light apart, so the page can add them up for any hour; `src/all.sh` renders everything, `src/conv.py` turns it into the site's pictures, `src/lit.py` measures how much sun reaches each plant.
- `src/app/`: the site. `node build.mjs` writes `dist/`, `node e2e.cjs <group>` tests it (mouse, keys, phone, calm, sun, shop, back, sizes, contrast).

Demo: sample prices and times, general care advice, no order is sent and there is no card field. Payment would open the provider's own page.

Status: on `/admin/demos` (`private/demos/chalon`, built from here).
