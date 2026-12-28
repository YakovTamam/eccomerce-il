# The-House: furniture concept store

Working name, availability not checked. Fictional brand. Prices and sizes are examples.

Idea: the site is a home and everything in it is for sale. You enter a finished living room at dusk, touch a piece to see its price, change the whole room's style in one touch, or buy the room. A full catalogue sits behind it and also works with ordinary photos.

Plan: 5 rooms, 4 styles, about 20 pieces to start.

Stages, each needs the founder's approval: 1 look (this folder), 2 one complete living room, 3 the site around it, 4 the other rooms and styles, 5 see it at home and video.

- `src/`: Blender kit (`hw.py` furniture, `room.py` the living room, `cat.py` one piece; `jw.py` and `st.py` are shared helpers). All modelled here, nothing bought or generated. Scripts expect the scratch folder layout they were run in.
- `web/`: still page mock-ups. `build.py` writes `home.html` and `cat.html` and reads the touch points from `../out/dots_*.json` (kept in `src/`). Buttons do nothing yet.
