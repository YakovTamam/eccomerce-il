# רגע (Rega, "moment"): watch shop, day 10 of the 30 sites

A watch of our own design, on a watchmaker's bench: walnut, a green leather mat, glass domes, brass and tweezers, with window light falling across. A drop falls at six o'clock and its ripples fill the dial; the balance wheel beats in the window there. The visitor takes the watch apart down to the movement, or puts one together: dial, metal, strap, and a word on the back. Each part that is chosen changes in mid-air and lands. The hands show the real time.

- `src/watch.py`: the watch, every part modelled by us. `src/world.py`: the bench. `src/parts.py` renders each part alone in the light of the bench, `src/all.sh` renders everything, `src/conv.py` turns it into the site's pictures, `src/comp.py` lays a flat test of the stack. `src/jw.py` and `src/st.py` are small modelling helpers. The font for the word on the dial is Frank Ruhl Libre (OFL); `watch.py` expects it as `he.ttf`.
- `src/app/`: the site. `node build.mjs` writes `dist/`, `node e2e.cjs <group>` tests it (mouse, inside, keys, phone, calm, shop, back, sizes, contrast).
- The page lays the parts as pictures and lifts them with the same camera the pictures were made with (`P` and `flat` in `main.js`), so a part that rises also comes closer.

Demo: sample prices and times, no real brand or anyone else's design, no order is sent and there is no card field. Payment would open the provider's own page.

Status: on `/admin/demos` (`private/demos/rega`, built from here).
