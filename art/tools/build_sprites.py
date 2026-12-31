"""Cut the object sheets apart and pack them for the game.

  <ComfyUI python> -s art/tools/build_sprites.py [room,room]      (needs Pillow, numpy, scipy)

Writes assets/atlas/<room>.webp (pictures), <room>_s.webp (soft shadows), assets/sprites.json (places, sizes, outlines,
colours) and art/raw/check/<room>.png, a picture of everything on a loud background to look at.
"""
import base64, colorsys, json, os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy import ndimage as nd

HERE = os.path.dirname(os.path.abspath(__file__))
ART = os.path.dirname(HERE)
ROOT = os.path.dirname(ART)
RAW = os.path.join(ART, "raw")
sys.path.insert(0, ART)
from objects import ROOMS, BIG

PX = 4.0          # picture points per screen point
PX_BIG = 3.0      # ... for the big things
MASK = 2.4        # screen points per outline cell
SHEET_W = 2048
SH = 4            # shadows are kept at a quarter of the size
PAD = 2


def hole_fix(rgb, a):
    """Background seen through a handle or a ring must be see-through too."""
    outside = a < 0.02
    if outside.sum() < 100:
        return a
    ground = np.median(rgb[outside], axis=0)
    near = (np.abs(rgb.astype(np.int16) - ground).max(axis=2) <= 9) & (a > 0.3)
    lab, n = nd.label(near)
    if not n:
        return a
    size = nd.sum(near, lab, range(1, n + 1))
    for k in np.nonzero(size > 120)[0]:
        m = lab == k + 1
        if a[m].mean() < 0.9 and rgb[m].astype(float).std(axis=0).max() < 3.2:   # the remover is unsure: it is a hole
            a = np.where(nd.binary_dilation(m, iterations=1), 0, a)
    return a


def cut(kind):
    """The four objects of one sheet, as RGBA pictures in full size. Also returns what looks wrong."""
    rgb = np.array(Image.open(os.path.join(RAW, kind + ".png")).convert("RGB"))
    a = np.array(Image.open(os.path.join(RAW, kind + ".mask.png")).convert("L")).astype(np.float32) / 255
    H, W = a.shape
    a = hole_fix(rgb, a)
    lab, n = nd.label(a > 0.5)
    notes, out = [], []
    quarter = np.zeros((H, W), np.int8) - 1
    if n:
        idx = range(1, n + 1)
        size = nd.sum(a > 0.5, lab, idx)
        mid = nd.center_of_mass(a > 0.5, lab, idx)
        for k, box in enumerate(nd.find_objects(lab)):
            if size[k] < 260:
                continue
            y, x = mid[k]
            q = (2 if y > H / 2 else 0) + (1 if x > W / 2 else 0)
            quarter[lab == k + 1] = q
            ys, xs = box
            if ys.start <= 1 or xs.start <= 1 or ys.stop >= H - 1 or xs.stop >= W - 1:
                notes.append("%s%d touches the edge" % (kind, q))
            if size[k] > 4000 and ((xs.start < W / 2 - 40 and xs.stop > W / 2 + 40) or (ys.start < H / 2 - 40 and ys.stop > H / 2 + 40)):
                notes.append("%s%d crosses the middle" % (kind, q))
    for q in range(4):
        core = quarter == q
        if core.sum() < 6000:
            notes.append("%s%d is missing or tiny" % (kind, q))
            out.append(None)
            continue
        soft = np.where(nd.binary_dilation(core, iterations=3), a, 0)
        soft = np.clip((nd.gaussian_filter(soft, 1.5) - 0.42) / 0.36, 0, 1)   # smooth the edge and pull it in a little: no grey rim
        solid = soft > 0.97
        near = nd.distance_transform_edt(~solid, return_distances=False, return_indices=True)
        clean = rgb[near[0], near[1]]                                   # rim pixels take the outline colour behind them
        ys, xs = np.nonzero(soft > 0.02)
        y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
        out.append(np.dstack([clean, (soft * 255).round().astype(np.uint8)])[y0:y1, x0:x1])
    return out, notes


def scale(img, w, h):
    """Resize with see-through edges done right (premultiplied)."""
    f = img.astype(np.float32) / 255
    f[..., :3] *= f[..., 3:]
    parts = [Image.fromarray(f[..., c]).resize((w, h), Image.LANCZOS) for c in range(4)]
    g = np.dstack([np.asarray(p) for p in parts]).clip(0, 1)
    al = g[..., 3:]
    g[..., :3] = np.where(al > 0.004, g[..., :3] / np.maximum(al, 0.004), 0)
    return (g.clip(0, 1) * 255).round().astype(np.uint8)


# single designs that came out wrong: an orange among the carrots, a table among the sleds, a doll among the gingerbread men, a deck
# chair with a pole too many
SKIP = {("carrot", 3), ("sled", 3), ("gingerbread", 3), ("deckchair", 3)}

# sheets that were drawn a second time, because things on the first one were wrong (art/tools/again.json)
AGAIN = {k: "new_" + k for k in ("eggcup", "cushion", "slippers", "umbrella", "suitcase", "gramophone", "robot", "flipflops", "mitten", "candycane", "birdhouse", "fondue", "krapfen", "pretzel", "ladybird", "luckypig")}


def fixed(name, v=0):
    """A single picture that was put right by hand (repair.py), or nothing."""
    path = os.path.join(RAW, "fixed", "%s%d.png" % (name, v))
    return np.array(Image.open(path).convert("RGBA")) if os.path.exists(path) else None


def things(kind):
    """The four designs of one kind, as they go into the game."""
    four, notes = cut(AGAIN.get(kind, kind))
    better = [fixed(kind, v) for v in range(4)]
    return [p if q is None else q for p, q in zip(four, better)], notes


# a rainbow has every colour: it may lie in each of these boxes, but no box ever needs it
RAINBOW = {("umbrella", 3): {"red": 1, "orange": 1, "yellow": 1, "green": 1, "blue": 1, "purple": 1, "pink": 1}}

NAMES = ["red", "orange", "yellow", "green", "blue", "purple", "pink", "brown", "white", "black"]


def colours(img):
    """Share of each colour family, without the outline."""
    p = img[img[..., 3] > 200][:, :3].astype(np.float32) / 255
    mx, mn = p.max(1), p.min(1)
    v, d = mx, mx - mn
    s = np.where(mx > 0, d / np.maximum(mx, 1e-6), 0)
    h = np.zeros(len(p))
    r, g, b = p.T
    m = d > 1e-6
    i = m & (mx == r); h[i] = ((g - b)[i] / d[i]) % 6
    i = m & (mx == g) & (mx != r); h[i] = (b - r)[i] / d[i] + 2
    i = m & (mx == b) & (mx != r) & (mx != g); h[i] = (r - g)[i] / d[i] + 4
    h *= 60
    fam = np.full(len(p), -1)
    line = (v < 0.36) & ~((s < 0.25) & (v > 0.10))                       # the dark brown outline does not count
    grey = (s < 0.17)
    fam[grey & (v > 0.72)] = 8
    fam[grey & (v <= 0.33)] = 9
    c = ~grey & ~line
    fam[c & ((h < 13) | (h >= 346))] = 0
    fam[c & (h >= 13) & (h < 38)] = 1
    fam[c & (h >= 38) & (h < 66)] = 2
    fam[c & (h >= 66) & (h < 172)] = 3
    fam[c & (h >= 172) & (h < 252)] = 4
    fam[c & (h >= 252) & (h < 300)] = 5
    fam[c & (h >= 300) & (h < 346)] = 6
    fam[c & ((h < 16) | (h >= 330)) & (v > 0.78) & (s < 0.62)] = 6       # light red reads as pink
    fam[c & (h >= 10) & (h < 48) & (v < 0.72) & (s > 0.2)] = 7            # dark orange reads as brown
    fam[c & (h >= 18) & (h < 62) & (s < 0.42) & (v > 0.8)] = 8            # cream reads as white
    ok = fam >= 0
    share = np.bincount(fam[ok], minlength=10) / max(1, ok.sum())
    return {NAMES[k]: float(share[k]) for k in range(10) if share[k] > 0.04}


def tags(share):
    out = {}
    order = sorted(share.items(), key=lambda t: -t[1])
    for k, (name, s) in enumerate(order):
        if s >= 0.5 and k == 0:
            out[name] = 2
        elif s >= 0.15:
            out[name] = 1
    return out


def outline(img, w, h):
    mw, mh = max(4, round(w / MASK)), max(4, round(h / MASK))
    a = np.asarray(Image.fromarray(img[..., 3]).resize((mw, mh), Image.BOX))
    on = a > 110
    return mw, mh, on, base64.b64encode(np.packbits(on.ravel()).tobytes()).decode()


def pack(sizes, width):
    """Shelf packing, tallest first."""
    order = sorted(range(len(sizes)), key=lambda i: -sizes[i][1])
    pos, x, y, row = [None] * len(sizes), 0, 0, 0
    for i in order:
        w, h = sizes[i]
        if x + w > width:
            x, y, row = 0, y + row, 0
        pos[i] = (x, y)
        x += w
        row = max(row, h)
    return pos, y + row


def arrange(data):
    """Saved games know a picture by its number. So the old ones keep their places, and what came with the party stands at the end."""
    order = {k[0]: i + (2000 if name == "party" else 0) for i, (name, k) in enumerate((name, k) for name, r in ROOMS.items() for k in r)}
    data["sprites"].sort(key=lambda q: (3000 if q["c"].startswith("s_") else order.get(q["c"], 1000), q["c"], q["v"]))


def main():
    only = sys.argv[1].split(",") if len(sys.argv) > 1 else list(ROOMS)
    path = os.path.join(ROOT, "assets", "sprites.json")
    data = json.load(open(path, encoding="utf-8")) if os.path.exists(path) else {"px": PX, "sprites": []}
    os.makedirs(os.path.join(ROOT, "assets", "atlas"), exist_ok=True)
    os.makedirs(os.path.join(RAW, "check"), exist_ok=True)
    for room in only:
        items, notes = [], []
        for kind, _, _, size in ROOMS[room]:
            if not os.path.exists(os.path.join(RAW, kind + ".mask.png")):
                notes.append(kind + " not drawn yet")
                continue
            four, bad = things(kind)
            notes += bad
            longest = max(max(p.shape[:2]) for p in four if p is not None) if any(p is not None for p in four) else 1
            px = PX_BIG if size >= BIG else PX
            for v, p in enumerate(four):
                if p is None or (kind, v) in SKIP:
                    continue
                own = max(p.shape[:2])
                k = size * px / (longest * 0.5 + own * 0.5)                # keep small differences inside a kind, not big ones
                w, h = max(8, round(p.shape[1] * k)), max(8, round(p.shape[0] * k))
                img = scale(p, w, h)
                share = colours(img)
                mw, mh, on, bits = outline(img, w / px, h / px)
                items.append({"img": img, "c": kind, "v": v, "w": w, "h": h, "m": [mw, mh, bits], "col": RAINBOW.get((kind, v)) or tags(share), "share": share, "px": px})
        if not items:
            print(room, "nothing to do", notes)
            continue
        pos, height = pack([(t["w"] + 2 * PAD, t["h"] + 2 * PAD) for t in items], SHEET_W)
        sheet = np.zeros((height, SHEET_W, 4), np.uint8)
        blur = 5 * PX / SH                                                 # shadow softness, 5 points
        pad = int(blur * 2.4)
        ssize = [(int(np.ceil(t["w"] / SH)) + 2 * pad, int(np.ceil(t["h"] / SH)) + 2 * pad) for t in items]
        spos, sheight = pack(ssize, SHEET_W // 2)
        dark = np.zeros((sheight, SHEET_W // 2), np.float32)
        for t, (x, y), (sx, sy), (sw, sh) in zip(items, pos, spos, ssize):
            sheet[y + PAD:y + PAD + t["h"], x + PAD:x + PAD + t["w"]] = t["img"]
            small = np.asarray(Image.fromarray(t["img"][..., 3]).resize((sw - 2 * pad, sh - 2 * pad), Image.BOX)).astype(np.float32) / 255
            tile = np.zeros((sh, sw), np.float32)
            tile[pad:sh - pad, pad:sw - pad] = small
            dark[sy:sy + sh, sx:sx + sw] = nd.gaussian_filter(tile, blur * 0.62)
            t["at"], t["sat"] = [x + PAD, y + PAD, t["w"], t["h"]], [sx, sy, sw, sh, pad]
        Image.fromarray(sheet).save(os.path.join(ROOT, "assets", "atlas", room + ".webp"), quality=84, alpha_quality=90, method=6)
        s = np.zeros((sheight, SHEET_W // 2, 4), np.uint8)
        s[..., :3] = (52, 26, 12)
        s[..., 3] = (dark.clip(0, 1) * 255).round()
        Image.fromarray(s).save(os.path.join(ROOT, "assets", "atlas", room + "_s.webp"), quality=60, alpha_quality=70, method=6)
        data["sprites"] = [q for q in data["sprites"] if q["a"] != room] + [
            {"c": t["c"], "v": t["v"], "a": room, "at": t["at"], "s": t["sat"], "m": t["m"], "col": t["col"], **({} if t["px"] == PX else {"px": t["px"]})} for t in items]
        # the check picture
        cols, cell = 8, 176
        rows = (len(items) + cols - 1) // cols
        check = Image.new("RGB", (cols * cell, rows * (cell + 16)), (255, 0, 190))
        d = ImageDraw.Draw(check)
        f = ImageFont.truetype("arial.ttf", 13)
        for k, t in enumerate(items):
            im = Image.fromarray(t["img"])
            im.thumbnail((cell - 10, cell - 10), Image.LANCZOS)
            x, y = (k % cols) * cell, (k // cols) * (cell + 16)
            check.paste(im, (x + (cell - im.width) // 2, y + (cell - im.height) // 2), im)
            d.text((x + 3, y + cell - 2), "%s%d " % (t["c"], t["v"]) + " ".join(c + ("" if q == 2 else "?") for c, q in t["col"].items()), fill="white", font=f)
        check.save(os.path.join(RAW, "check", room + ".png"))
        kb = os.path.getsize(os.path.join(ROOT, "assets", "atlas", room + ".webp")) // 1024
        print("%s: %d pictures, sheet 2048x%d, %d KB. %s" % (room, len(items), height, kb, "; ".join(notes) or "all fine"))
    arrange(data)
    json.dump(data, open(path, "w", encoding="utf-8"), separators=(",", ":"))
    print("sprites.json %d KB, %d pictures" % (os.path.getsize(path) // 1024, len(data["sprites"])))


if __name__ == "__main__":
    main()
