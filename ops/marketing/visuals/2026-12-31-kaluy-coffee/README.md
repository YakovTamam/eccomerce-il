# קלוי (Kaluy): coffee, day 1 of the 30 sites (2026-12-31)

An order for one coffee, step by step: one of twelve real drinks, the roast (moving a flame changes the bean and the colour of the page), the making (grinding, tamping, pouring), the milk, the foam (in centimetres, the cup changes as you drag), the sugar, and a summary with a bag of the same roast. Questions that do not fit the drink are not asked. Concept store, sample prices.

The day 1 video shows one whole order: `../2026-12-31-30-sites/day-01-coffee.mp4`.

To open the site, build one file: `cd src/app && npm i && node build.mjs inline`, then open `dist/index.html` (36 MB, everything inside).

- `src/bean.py`, `stage.py`: the bean at any roast, and the studio. `beans.py` renders nine roasts, one picture per light.
- `src/press.py`: the portafilter, the tamper and the machine, 124 pictures. `drinks.py`: the twelve drinks being made. `props.py`: the milk jug and the sugar. `bag.py`: the bag (cloth simulation). `pack.py`, `packz.py`, `pk.py` make the small files for the site; the results are in `src/app/cup` and `src/app/img`, because rendering takes hours.
- `src/app/`: the page (WebGL 2). Without WebGL it shows still pictures. `node build.mjs`, then `node e2e.cjs <mouse|drinks|keys|contrast|phone|calm|nogl|sizes>`.
- `src/plan.json`, `src/room.json`, `src/snd.py`: what is filmed on the gamer set, the colour of the room, and the sound (made here).

Nothing bought, downloaded or generated with paid tools.

## Full shop (proposal, not built)

`shop-preview/` shows machines, tools and one cart around the coffee order. `src/shop.py` renders the products (our own
designs, demo prices) and `shop-preview/make.cjs` lays out the screens at one true scale. `src/spoon.py` renders the teaspoon.
