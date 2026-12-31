"""Draw the object sheets listed in art/objects.py: python make_objects.py [room,room] [--only mug,pan] [--force]

Another try for a bad sheet: give the kind a new seed in RETRY below, then run it with --only <kind> --force.
"""
import json, os, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.dirname(HERE))
from objects import ROOMS, prompt

GROUND = "on a plain flat uniform light grey background, no ground shadow, no text"
RETRY = {"mug": 31, "glasses": 12, "frame": 12, "robot": 21, "train": 22, "yoyo": 21, "sunscreen": 21, "bottle": 22, "gramophone": 23, "clover": 31, "horseshoe": 31, "krapfen": 17}

if __name__ == "__main__":
    args = sys.argv[1:]
    rooms = args[0].split(",") if args and not args[0].startswith("--") else list(ROOMS)
    jobs = []
    for room in rooms:
        for kind, what, designs, _ in ROOMS[room]:
            jobs.append({"name": kind, "seed": RETRY.get(kind, 7), "cut": True, "prompt": prompt(what, designs, GROUND)})
    path = os.path.join(HERE, "_objects_%s.json" % "_".join(rooms))
    json.dump({"jobs": jobs}, open(path, "w", encoding="utf-8"), indent=1)
    rest = [a for a in args if a.startswith("--") or (args.index(a) > 0 and args[args.index(a) - 1] == "--only")]
    sys.exit(subprocess.call([sys.executable, os.path.join(HERE, "flux.py"), path] + rest))
