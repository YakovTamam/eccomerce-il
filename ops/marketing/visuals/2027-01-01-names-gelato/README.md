# נמס (Names, "melted"): gelato shop, day 4 of the 30 sites

One studio with an ice cream in the middle. Cone or cup, up to three scoops that drop on one by one, and something on top. The colour of the room follows the last flavour. Wait a little and the gelato starts to melt: it turns glossy, runs down, and drops land on the counter. A button freezes it again (and it starts frozen for people who asked for less motion). There is also a box to take home, one flavour in every row. Cones are picked up, boxes can be delivered.

- `src/gelato.py`: our own models of the scoop (eight flavours, any amount of melting), the drips, the cone. `src/parts.py`: cup and toppings. `src/tub.py`: the boxes and their rows. `src/room.py`: the white studio that the site tints, drops and pools. `src/balls.sh` and `src/parts.sh` render everything, `src/conv.py` turns it into the site's pictures, `src/comp.py` tries a whole picture.
- `src/app/`: the site. `node build.mjs` writes `dist/`, `node e2e.cjs <group>` tests it (mouse, keys, phone, calm, melt, shop, back, sizes, contrast).

Demo: sample prices and times, no order is sent and there is no card field. Payment would open the provider's own page.

Status: on `/admin/demos` (`private/demos/names`, built from here).
