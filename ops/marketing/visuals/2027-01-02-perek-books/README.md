# פרק (Perek, "chapter"): bookshop, day 13 of the 30 sites

A walnut reading table at night, by a window, a lamp and shelves of books. Five cloth books with gold covers stand on it. The visitor picks one: the table comes closer, the cover opens, and the world of the story rises from the pages in paper: a lighthouse at sea, a forest with a deer, a rainy street, a night train on its bridge, a balloon on the way to the moon. Steps: the book and how it begins, a dedication written by hand on the blank first page, wrapping, bag.

- `src/book.py`: the five books, their covers and their paper worlds, as functions of how far the book is open. `src/room.py`: the shop, the table and the light. `src/home.py` renders the table, `src/stage.py` a book opening, frame by frame (28 frames to open, 24 of what goes on inside), the parcel and the blank page. `src/all.sh` renders everything, `src/conv.py` packs it for the site: one `.bin` holds all pictures of a book. `src/kit.py`, `src/jw.py` and `src/st.py` are small modelling helpers. The covers use Frank Ruhl Libre (OFL); `book.py` expects it as `he700.ttf` and `he900.ttf`.
- `src/app/`: the site (Frank Ruhl Libre and Gveret Levin, both OFL, from `@fontsource`). `node build.mjs` writes `dist/`, `node e2e.cjs <group>` tests it (mouse, books, keys, phone, calm, shop, back, sizes, contrast).

Demo: the books and their openings were written for it, the prices are samples, no order is sent and there is no card field. Payment would open the provider's own page.

Status: on `/admin/demos` (`private/demos/perek`, built from here).
