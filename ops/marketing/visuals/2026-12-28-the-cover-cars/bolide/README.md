# Bugatti Bolide, our own model (draft, not live)

Built from code after a four-view drawing the founder supplied (the drawing itself is not in the repo).

- `core.py` holds the tools (curves, clean cuts, lofts), `car.py` the car, `shot.py` renders one view with Blender's `bpy`.
- `RES=.7 python export.py` writes `bolide.glb`; pack it with `gltf-transform optimize --compress meshopt --simplify false --palette false` (simplifying creases the reflections), then `app.js` and `mk.cjs` make one page that spins it.
- Upper body heights are lower than drawn: the drawing's side view is taller than its own front view allows.
- The maker's name and shape belong to the maker: legal check before any paid promotion.
- Second round follows real photos: blue hood over bare carbon, closed wheel covers, four gills, finned tail with the light bars and four pipes.
- Third round: lower and flatter roof (under a metre, like the real car), swept nose with a smaller leaning horseshoe, longer hood vents, fuller cowl.
- Getting in: the doors are separate moving panels (`DL`/`DR` materials), the cabin is modelled in `cabin.py`, and the viewer has a "כניסה לרכב" button that opens the door, moves to the driver seat and lets you look around. Test drive comes later.
