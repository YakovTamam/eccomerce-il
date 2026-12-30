# The gamer set: one filmed-looking location for every store video (2026-12-30)

The founder asked for a location like the "future of ticketing" reels: big curved screen, room flooded with one colour, neon, gamer desk. This is our own set: our cart mark in neon, our mat, keyboard, mouse and headphones, all modelled here. Nothing bought, downloaded or generated.

- `house.mp4`: The-House on the set, 19 s. `perfume.mp4`: the perfume store, 16 s; the whole room changes colour with the bottle on the screen. `build.sh` also makes `*-clean.mp4` without the caption, for writing the text inside Instagram (not kept here, for size).
- Sound is synthesized (`src/snd.py`), free to use. A trending sound can be laid over it in the app.
- Drafts: nothing is posted without the founder's approval.

## How a new store gets a video

1. `node rec.mjs <site folder> <plan.json> <frames>`: records the site at an exact 30 fps on its own clock. The plan lists what is clicked and when (`house.json`).
2. Pick or add room colours in `PAL` (`comp.py`): tubes, flood, LED strip, keyboard.
3. `make.py` puts the recording on the curved screen; `build.sh` runs it, adds the caption (`cap.mjs`) and sound.

The room is rendered once (`room.py`, about five minutes on four cores), one picture per light, so colours change without rendering again and the light of the screen really falls on the desk. The layers (about 300 MB) are not in the repo; `room.py 72 1` makes them again.

`dev.sh` renders one corner quickly for checks; `crop.py` shows it.

## Mind

- The-Safe and The-Cover show real watch and car brands. Our rule: no other brand's logos in marketing, so they are not used here without a decision.
- The-House is not public yet; prices on screen are samples.
