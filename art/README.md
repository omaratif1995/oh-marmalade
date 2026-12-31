# The pictures

All pictures were made for this game on a normal PC, without any online service, with a local picture AI
([FLUX.2 klein 4B](https://huggingface.co/black-forest-labs/FLUX.2-klein-4B), Apache 2.0) and cut out with
[BiRefNet](https://github.com/ZhengPeng7/BiRefNet) (MIT), both run by ComfyUI. No picture shows a real person, a brand or a character
from somewhere else.

One look for everything: *cosy storybook mobile game art, chunky rounded shapes, thick dark brown outline, soft painted cel shading,
warm light from the upper left*. The cat is always drawn from the same first picture (`cat_ref.png`), so he stays the same cat.

| Step | Command |
|---|---|
| Start the picture AI (only this PC can reach it). It stops by itself when the PC runs low on memory | `python art/tools/start_ai.py` |
| Objects: 136 kinds, four designs each, listed in `objects.py` | `python art/tools/make_objects.py [room]` |
| One bad sheet again | new seed in `RETRY` in `make_objects.py`, then `--only <kind> --force` |
| Cat, outfits, keepsakes, rooms, wide rooms, boxes | `python art/tools/flux.py art/tools/<cat, outfits, keepsakes, rooms2, wide, ui, ui2>.json` |
| Silvester: terrace, bay, snowy house, party cat, clock, silver | `python art/tools/flux.py art/tools/silvester.json` |
| New poses for the first page | `python art/tools/flux.py art/tools/home_cat.json` |
| Mistakes on the cat corrected by hand: a second tail, a missing paw, a shadow, scribbles instead of words | `<ComfyUI python> -s art/tools/fix_details.py` |
| Sheets drawn a second time because something on them was wrong | `python art/tools/flux.py art/tools/again.json` |
| Single things put right by hand: hands of a clock, spots of a die, a fourth leaf, party blowers, the last scene | `<ComfyUI python> -s art/tools/repair.py [name]` |
| Pieces of the rooms drawn again (a log across a chimney, a shelf across a window) and put back | `python art/tools/flux.py art/tools/pieces.json`, then `build_ui.py pieces wide` |
| Closed eyes for every pose, so he can blink | `<ComfyUI python> -s art/tools/build_lids.py` |
| Cut out and pack the objects | `<ComfyUI python> -s art/tools/build_sprites.py [room]` |
| Rooms, cat, keepsakes, logo, icons | `<ComfyUI python> -s art/tools/build_ui.py [rooms clock pieces wide cat extras ui logo icons silvester]` |

Look at every picture enlarged before it is used, and count: legs, tails, eyes, handles, the hands of a clock, the leaves of a clover. The
picture AI likes a second tail, a fifth leg when a paw holds something, and three leaves. Draw it again, or correct it.

The floors of the wide rooms are not from the picture AI: `floor()` in `build_ui.py` finds the floor by its colour, keeps light and
shadow, and lays straight boards or slabs towards one vanishing point.

The raw pictures land in `art/raw/` (about 300 MB, not in git). `art/raw/check/<room>.png` shows every finished object on a loud
background: look at it after every build.
