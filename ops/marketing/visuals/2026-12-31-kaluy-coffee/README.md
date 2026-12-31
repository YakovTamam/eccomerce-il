# קלוי (Kaluy): coffee, day 1 of the 30 sites (2026-12-31)

One screen: a giant coffee bean and a flame. Moving the flame roasts the bean, and the colour of the whole page follows. Then the bean is ground into grains and an espresso is poured. Concept store, sample prices.

- `kaluy.html`: the store as one file, no outside requests. The video is `../2026-12-31-30-sites/day-01-coffee.mp4`. Not on the live site.
- `src/bean.py`, `stage.py`: the bean at any roast, and the studio. `beans.py` renders nine roasts, one picture per light. `cup.py` renders the glass filling, 48 pictures. `pack.py`, `packz.py`, `packcup.py` make the small files for the site.
- `src/app/`: the page (WebGL 2). Without WebGL it shows still pictures. `node build.mjs`, then `node e2e.cjs <mouse|keys|phone|calm|nogl|sizes>`.
- `src/plan.json`, `src/room.json`, `src/snd.py`: what is filmed on the gamer set, and the sound (made here).

Nothing bought, downloaded or generated with paid tools.
