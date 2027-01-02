# גבעול (Givol, "stem"): flower shop, day 15 of the 30 sites

A flower workshop in the morning: an oak worktable, buckets of flowers by the window, sun on green plaster. The visitor takes one of four ready bouquets and changes it, or builds one from nothing: seven flowers, five to thirteen stems, each with its own price. Every stem drops into the jug on its own. Then the bouquet is lifted out, set on the table, and the paper closes round it and is tied with a bow (brown, white or blush). A card is written by hand, and the bag asks for the day of delivery.

- `src/flora.py`: the seven flowers, petal by petal, and the thirteen places in a bouquet (`SLOT`, back to front). `src/pack.py`: jugs, papers, bows, the card and the four recipes. `src/room.py`: the workshop and the light. `src/home.py` renders the table with four bouquets, `src/stage.py` the layers of one bouquet: every flower in every place, nine steps of each paper (behind and before the stems), five of each bow, the jug and the shadows. `src/all.sh` renders everything, `src/conv.py` cuts the layers for the site and writes `geo.json`. `src/kit.py`, `src/jw.py` and `src/st.py` are small modelling helpers.
- `src/app/`: the site (Bellefair, Assistant and Gveret Levin, all OFL, from `@fontsource`). `node build.mjs` writes `dist/`, `node e2e.cjs <group>` tests it (mouse, build, keys, phone, calm, shop, back, sizes, contrast).

Demo: the bouquets and their names are ours, the prices are samples, no order is sent and there is no card field. Payment would open the provider's own page.

Status: on `/admin/demos` (`private/demos/givol`, built from here).
