# The-Cover: sources

The page lives in `public/demo/the-cover/` and is served at `/the-cover`. ADR 0041 covers the models and licences.

1. Put the source models in `m/<src>/` (see `cars.cjs`; origins are listed in the page's "על ההדמיה" sheet).
2. `node bake.cjs` freezes them into plain triangles (`raw/`).
3. `node pack.cjs [car]` simplifies and packs them (`out/<car>.bin` and `.br`).
4. `node drape.cjs <car>` computes the solid shape and the resting cover (`out/<car>-cover.bin` and `.br`).
5. `node build.cjs` writes `the-cover.html`; copy it to `index.html`, and `out/*.bin*` to `cars/`.

`node hands.cjs` checks pulling, starting, re-covering, retry and focus. Needs three, esbuild and playwright in `node_modules`, and meshoptimizer, sharp and `@fontsource/miriam-libre` in `tools/node_modules`.
