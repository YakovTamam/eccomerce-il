# 0021 — Sale units, product weight, shipping by weight

## Decision

- `products.unit`: what the price is "per" (unit, m², metre, kg, litre, bag, box, pallet, set, pack). Shown
  next to every price ("₪32.90 לשק") and on the quantity field. Integer quantities of that unit.
- `product_variants.weight_grams`: weight of one sale unit (integer grams), edited in the product form or
  imported (kg; Shopify "Variant Grams").
- Shipping: optional ascending weight tiers (up to 5 in the dashboard): the first tier that fits sets the price and
  replaces the flat rate. Heavier than the last tier → delivery is unavailable (cart explains, checkout refuses,
  pickup still works); free-shipping-over-amount never overrides that. Unknown weights count as 0.
- Max quantity per cart line raised from 99 to 9,999 (stock still limits it).
- The chat agent describes the tiers and its price guard allows their amounts.

## Not yet

- Quantity calculators (m² → boxes), fractional quantities, per-region freight, crane/truck surcharges.
