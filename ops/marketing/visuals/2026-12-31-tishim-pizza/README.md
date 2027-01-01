# תשעים (Tishim, "ninety"): pizza, day 2 of the 30 sites

A pizzeria where the order is the making: pull the dough to size, spread the sauce, tap a bowl and the topping falls on the pizza, stop the oven when the rim looks right, finish, cut, pay. Ten ready-made pizzas and the personal one go round on a leaning ellipse; each can be ordered as it is or changed. Several pizzas in one cart, delivery or pickup. Named after the 90 seconds a Neapolitan pizza spends in the oven.

- `src/pizza.py`: our own model of the pizza, the bowls and twenty-six toppings, seen from above. Dough and sauce are rendered at five stages of the oven; every topping is five separate pictures, raw and baked, so the site can put any pizza together. `src/table.py` is the walnut marble counter they all stand on. `src/conv.py` turns the renders into the site's pictures.
- `src/app/`: the site. `node build.mjs` writes `dist/`, `node e2e.cjs <group>` tests it (mouse, half, keys, phone, calm, shop, back, ring, sizes, contrast).
- `src/plan.json`, `src/snd.py`: the video and its sound. `src/make.cjs`, `plan/`: the first pictures of the design.
- The built site is in `private/demos/tishim` (platform admins only).

Demo: sample prices and times, no order is sent and there is no card field. Payment would open the provider's own page.
