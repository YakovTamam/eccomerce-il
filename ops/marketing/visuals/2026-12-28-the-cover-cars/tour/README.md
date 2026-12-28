# The walkable showroom (draft, not live)

A tour of one hall instead of one car at a time. Waiting for the founder's go-ahead and for models of real cars.

These files sit next to the ones in `../src` (same folder when building); `room.js`, `pack.cjs` and `build.cjs` here replace the ones there.

1. `node pack.cjs <car> lite` makes the light version of a car, for the far side of the hall and for reflections.
2. `python3 mk.py` joins `tour.tpl.js` with the shared parts of `app.js` into `tour.js`.
3. `node build.cjs tour` writes the page.

`walk.test.mjs` (copy `walk.js` to `walk.mjs` first) walks thousands of routes and fails on any that gets stuck or enters a car. `walk.cjs` checks the page by hand gestures, `film.cjs` films it.

The sign on the wall behind each car is its maker's emblem (`EMBLEMS` in `tour.tpl.js`, one path per car). The concept cars have emblems we drew. A real maker's logo goes in only together with that maker's car, and after the legal check.
