# The-Velvet: jewellery shop, day 9 of the 30 sites

A closed velvet box stands on a dressing table. It opens, four pieces lie inside, and the one you touch rises out and comes close. Turn it, choose the gold, the size or length, an engraving, and it goes to the cart as a gift with a greeting. Four boxes (diamonds, rubies, gold, pearls), each in a room of its own colour, sixteen pieces.

- `src/gems.py`, `src/turn.py`: our own models. Every piece is rendered once in white metal, from 21 sides; the site tints the metal through a mask. `src/trace.py` is a small ray tracer of ours for the stones.
- `src/box.py`: the box and its 18 lid pictures. `src/world.py`: the room (table, curtain, lamp, mirror, bottles), rendered by the same camera 2.1 times wider, so the box stands on the table with a true shadow and reflection.
- `src/cloth.py`: the draped velvet under the cards of the list. `src/conv.py` writes the site's pictures and `data.json`.
- `src/app/`: the site. `node build.mjs` writes `dist/`, `node e2e.cjs <group>` tests it (mouse, box, keys, phone, calm, shop, back, sizes, contrast).

Demo: sample prices and times, no order is sent and there is no card field. Payment would open the provider's own page.

Status: on `/admin/demos` (`private/demos/the-velvet`, built from here). It replaces the first sketch of 28.12.
