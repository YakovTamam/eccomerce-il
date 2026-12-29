# The-House: furniture concept store

Working name, availability not checked. Fictional brand. Prices and sizes are examples.

Idea: the site is a home and everything in it is for sale. You enter a finished living room at dusk, touch a piece to see its price, change the whole room's style in one touch, or buy the room. A full catalogue sits behind it and also works with ordinary photos.

Plan: 5 rooms, 4 styles, about 20 pieces to start.

Stages, each needs the founder's approval: 1 look (this folder), 2 one complete living room, 3 the site around it, 4 the other rooms and styles, 5 see it at home and video.

- `src/`: Blender kit (`hw.py` furniture, `room.py` the living room, `cat.py` one piece; `jw.py` and `st.py` are shared helpers). All modelled here, nothing bought or generated. Scripts expect the scratch folder layout they were run in.
- `web/`: still page mock-ups. `build.py` writes `home.html` and `cat.html` and reads the touch points from `../out/dots_*.json` (kept in `src/`). Buttons do nothing yet.

## New direction: the showroom (2026-12-29)

The founder found the first look too ordinary and asked for a luxury furniture showroom. The hall is now the opening page and the menu: stone hall, round centre stage, coloured side stages. Touching a stage dims the hall and moves in close. The catalogue mock-up (`cat.html`) stays behind "all furniture"; the first home page is superseded.

- `src/hall.py`: the hall, four views (`wide`, `tall`, `focus`, `focustall`).
- `web/hall.py`: writes `hall.html` and `focus.html`; still mock-ups.

## Working hall, first version (`private/demos/the-house/`)

Hall, soft zoom to the centre stage, live fabric change (WebGL tint through masks), cart, catalogue. Plain files, no build; serve the folder over HTTP.

- `src/seq.py`: renders every camera frame and the fabric masks; `src/pack.py` packs them and writes `points.js`; `src/pack1.py` does the same for the two finished pictures plus the no-WebGL stills.
- `WALK` in `data.js`: `true` since all 126 frames exist (walk 0..29, turn 0..32, desktop and phone). `false` falls back to a soft zoom between two pictures.
- Money is integer agorot. No payment: the cart is a demo.
