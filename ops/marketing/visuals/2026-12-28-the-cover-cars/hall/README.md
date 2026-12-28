# The-Cover hall with the real cars (draft, not live)

One hall, eleven cars modelled by us (`../bolide`, `../collection`): walk, read the facts, open the door and sit inside.

- `app.js`, `hall.js`, `room.js`, `walk.js`, `index.html`: the page. `cars.json`: colours, seat position, facts and their sources.
- `node lite.cjs` (run in the working folder next to `site/`) makes `lite/*.glb`, the version seen from afar and in the floor. `full/*.glb` come from `../collection/exp.sh`; at most three are in memory.
- Facts: only numbers found in the listed sources. Where the maker published none, or sources disagree, the card says so or leaves it out.
- Wall signs: makers' logos from simple-icons (SVG shapes, trademarks of their owners); Maybach and Pagani in plain letters. Legal opinion needed before this goes live or into ads.
- Review round: every car now has its own nose and tail (`SHAPE` in `../collection/kit.py`) and one of three cabins (`style`: race, gt, lux in `cabin.py`). Known limits: bodies are still from memory, without photos of each car.
