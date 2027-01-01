# מגש (Magash, "tray"): bakery, day 3 of the 30 sites

A deck oven with three doors. Press a door and it opens, and the tray slides out to you, still steaming: breads, pastries, cookies. Take something from the tray to the table, choose whole or half, how to slice it or what goes on top, and it goes into the bag. What was taken is missing from the tray. The order ends with the baking round it should come from, so it is picked up warm.

- `src/items.py`: our own models of the nine baked things. `src/oven.py`: the oven, one shot from the closed door to the tray, and the trays with things taken. `src/board.py`: one thing on the table. `src/final2.sh` renders everything, `src/conv.py` turns it into the site's pictures.
- `src/app/`: the site. `node build.mjs` writes `dist/`, `node e2e.cjs <group>` tests it (mouse, keys, phone, calm, shop, back, sizes, contrast).

Demo: sample prices and times, no order is sent and there is no card field. Payment would open the provider's own page.

Status: the site works with stand-in pictures, the final renders are running. Not on `/admin/demos` yet.
