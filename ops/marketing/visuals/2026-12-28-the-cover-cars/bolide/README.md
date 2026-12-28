# Bugatti Bolide, our own model (draft, not live)

Built from code after a four-view drawing the founder supplied (the drawing itself is not in the repo).

- `core.py` holds the tools (curves, clean cuts, lofts), `car.py` the car, `shot.py` renders one view with Blender's `bpy`.
- `RES=.5 python export.py` writes `bolide.glb`; pack it with `gltf-transform optimize --compress meshopt --simplify false` (simplifying creases the reflections), then `app.js` and `mk.cjs` make one page that spins it.
- Upper body heights are lower than drawn: the drawing's side view is taller than its own front view allows.
- The maker's name and shape belong to the maker: legal check before any paid promotion.
