# קלוי (Kaluy): coffee, day 1 of the 30 sites (2026-12-31)

A shop for coffee machines, tools and coffee (see below). The coffee itself is an order for one coffee, step by step: one of twelve real drinks, the roast (moving a flame changes the bean and the colour of the page), the making (grinding, tamping, pouring), the milk, the foam (in centimetres, the cup changes as you drag), the sugar, and a summary with a bag of the same roast. Questions that do not fit the drink are not asked. Concept store, sample prices.

The day 1 video: `../2026-12-31-30-sites/day-01-coffee.mp4`.

To open the site, build one file: `cd src/app && npm i && node build.mjs inline`, then open `dist/index.html` (36 MB, everything inside).

- `src/bean.py`, `stage.py`: the bean at any roast, and the studio. `beans.py` renders nine roasts, one picture per light.
- `src/press.py`: the portafilter, the tamper and the machine, 124 pictures. `drinks.py`: the twelve drinks being made. `props.py`: the milk jug and the sugar. `bag.py`: the bag (cloth simulation). `pack.py`, `packz.py`, `pk.py` make the small files for the site; the results are in `src/app/cup` and `src/app/img`, because rendering takes hours.
- `src/app/`: the page (WebGL 2). Without WebGL it shows still pictures. `node build.mjs`, then `node e2e.cjs <mouse|drinks|keys|contrast|phone|calm|nogl|sizes>`.
- `src/plan.json`, `src/room.json`, `src/snd.py`: what is filmed on the gamer set, the colour of the room, and the sound (made here).

Nothing bought, downloaded or generated with paid tools.

## The shop around the coffee

The site opens on a counter where everything stands at one true scale: machines, tools and coffee. Products glide from view to view (`src/app/src/shop.js`), and the address follows, so Back and links work.

- Machine page: drag (or arrow keys) to turn it, three colours, and a slider that lowers the cupboard to answer "does it fit in my kitchen".
- Tools: each one answers the thing people are not sure about (how much counter it takes, how many cups, which machine it fits).
- The coffee order opens only when the customer asks for coffee. Everything goes into one cart; the counter shows what was bought. Demo prices, no order is sent and there is no payment.

`src/shop.py` renders the products (our own designs); `python shop.py .77 20 <pro|home|auto> <part> <parts>` renders a machine from 36 sides in cream and in black, and `src/turn.py` turns those into cream, red and black files (`src/app/turn`). `src/spoon.py` renders the teaspoon. `shop-preview/` is the first design. More tests: `node e2e.cjs <shop|shopkeys|shopphone|shopsizes>`.
