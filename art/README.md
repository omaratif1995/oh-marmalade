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
| Cut out and pack the objects | `<ComfyUI python> -s art/tools/build_sprites.py [room]` |
| Rooms, cat, keepsakes, logo, icons | `<ComfyUI python> -s art/tools/build_ui.py [rooms clock wide cat extras ui logo icons silvester]` |

The raw pictures land in `art/raw/` (about 300 MB, not in git). `art/raw/check/<room>.png` shows every finished object on a loud
background: look at it after every build.
