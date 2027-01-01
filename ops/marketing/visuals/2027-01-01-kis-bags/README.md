# כיס (Kis, "pocket"): bag shop, day 8 of the 30 sites

The visitor marks what they carry. The bag opens, the things drop in at their real sizes, the front wall turns see-through, and the shop finds the smallest bag that holds everything. Too much for it, and a bigger bag slides in; try a bag that is too small, and the page names what does not fit. Four bags, four leathers, quantity, delivery or pick-up.

- `src/bags.py`, `src/items.py`: our own models of four bags and eleven things. `src/shoot.py` renders them with a camera without perspective, so a thing can be put at its true place by moving its picture. The opened bag is two layers, back and front. `src/conv.py` mixes the leather colours from one white and one black render.
- `src/room.py`: the entrance hall the bags stand in. `src/shadows.sh` renders the sun's shadow of each bag on the bench, `src/shconv.py` turns them into pictures the site multiplies over the room.
- `src/app/src/menu.js`: sizes in centimetres and the packing. A phone may stand, keys may lie.
- `src/app/`: the site. `node build.mjs` writes `dist/`, `node e2e.cjs <group>` tests it (mouse, keys, phone, calm, pack, shop, back, sizes, contrast).

Demo: sample prices and times, no order is sent and there is no card field. Payment would open the provider's own page.

Status: on `/admin/demos` (`private/demos/kis`, built from here).
