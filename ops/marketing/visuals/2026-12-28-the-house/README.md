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

## Working hall, first version (superseded, see the villa below)

Hall, soft zoom to the centre stage, live fabric change (WebGL tint through masks), cart, catalogue. Plain files, no build; serve the folder over HTTP.

- `src/seq.py`: renders every camera frame and the fabric masks; `src/pack.py` packs them and writes `points.js`; `src/pack1.py` does the same for the two finished pictures plus the no-WebGL stills.
- `WALK` in `data.js`: `true` since all 126 frames exist (walk 0..29, turn 0..32, desktop and phone). `false` falls back to a soft zoom between two pictures.
- Money is integer agorot. No payment: the cart is a demo.

## The villa (2026-12-29, current)

The founder found the hall not luxurious enough and asked for the most impressive display we can make. The hall and its stages are gone. The shop is now a private house by the sea at dusk: living room, dining room, library, bedroom. Dark walnut, bronze and oat cloth, with one signature material everywhere: white marble with wine-red veins. Everything is modelled and rendered here; nothing bought or generated.

"Living light": every view is rendered three times, once per light (sea and sky, the room's lamps, the fire or candles). The page adds them up live in WebGL, so the hour can change from sunset to night, the fire can be lit and put out, flames flicker on the marble and the sea moves. Cloth is rendered white and dyed in the page through masks. A depth map gives the slight lean of the camera. Without WebGL, or if it fails, the page shows finished pictures.

`src/villa/` (Blender as a Python module, Cycles on the CPU):

1. `sim.py`, `drape.py`: cushions, duvet and throw as simulated cloth, written to `sim/`.
2. `kit.py`, `house.py` (materials, shared parts) and one file per room: `salon.py`, `dining.py`, `library.py`, `bedroom.py`. Each lists its cameras, cloths and touch points at the end.
3. `run2.sh` renders everything (about two hours on four cores; finished frames are skipped, so it can be restarted).
4. `pack.py <room>` writes the web pictures and `points.js` into `site/`, which is `private/demos/the-house/`.
5. `t.mjs d|m|t|s [calm] [nogl] [0,1,2,3]` walks the site in a browser: desktop, phone, tablet, landscape phone; reduced motion; no WebGL; which rooms.

### Models (2026-12-29)

The dining room has six tables and three chairs, chosen independently: all 18 combinations are rendered, so light and shadows are always right. The bedroom has five beds. Until the visitor chooses, the models change by themselves with a cross-fade; reduced motion stops that. Five of the pieces were modelled from catalogue photos the founder sent (the photos are not in the repo).

- `VAR=<table><chair>` for `dining.py` and `VAR=<bed>` for `bedroom.py`; `run-models.sh` renders all of them and can be restarted.
- `models-test.mjs d|m|t|s [calm] [nogl] [dining|bedroom]` checks the picker.
- The folder is 59 MB; a visitor loads only the views that are looked at, plus the next models while idle.

Prices, sizes and names are examples. No payment: the cart is a demo.
