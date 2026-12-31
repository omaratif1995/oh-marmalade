"""Rooms, cat pictures, keepsakes, boxes, logo and icons for the game.

  <ComfyUI python> -s art/tools/build_ui.py [rooms] [wide] [cat] [extras] [ui] [logo] [icons] [silvester]      (no words = everything)
"""
import json, math, os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont
from scipy import ndimage as nd

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import build_sprites as b

ROOT, RAW = b.ROOT, b.RAW
OUT = os.path.join(ROOT, "assets")
PICK = {"kitchen": "b", "living": "a", "playroom": "a", "garden": "a", "beach": "a", "winter": "a"}


def raw(name):
    return os.path.join(RAW, name + ".png")


def save(img, name, q=84):
    path = os.path.join(OUT, name)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    img.save(path, quality=q, method=6, **({"alpha_quality": 92} if img.mode == "RGBA" else {}))
    print("%-28s %4dx%-4d %4d KB" % (name, img.width, img.height, os.path.getsize(path) // 1024))


def cutout(name, biggest_only=True, solid=False, where=None):
    """One picture without its background, cropped. solid = no holes inside. where = a list that gets the crop box."""
    rgb = np.array(Image.open(raw(name)).convert("RGB"))
    a = np.array(Image.open(os.path.join(RAW, name + ".mask.png")).convert("L")).astype(np.float32) / 255
    a = b.hole_fix(rgb, a)
    lab, n = nd.label(a > 0.5)
    if biggest_only and n > 1:
        size = nd.sum(a > 0.5, lab, range(1, n + 1))
        keep = np.isin(lab, 1 + np.nonzero(size > size.max() * 0.012)[0])
        a = np.where(nd.binary_dilation(keep, iterations=3), a, 0)
    a = drop_shadow_off(rgb, a)
    if solid:
        a = np.where(nd.binary_fill_holes(a > 0.5), np.maximum(a, 0.99), a)
    soft = np.clip((nd.gaussian_filter(a, 1.4) - 0.42) / 0.36, 0, 1)
    near = nd.distance_transform_edt(~(soft > 0.97), return_distances=False, return_indices=True)
    clean = rgb[near[0], near[1]]
    ys, xs = np.nonzero(soft > 0.02)
    if where is not None:
        where[:] = [xs.min(), ys.min(), xs.max() + 1, ys.max() + 1]
    return np.dstack([clean, (soft * 255).round().astype(np.uint8)])[ys.min():ys.max() + 1, xs.min():xs.max() + 1]


def drop_shadow_off(rgb, a):
    """The picture AI sometimes paints a grey shadow on the ground. It is grey and touches the outside: remove it."""
    p = rgb.astype(np.float32)
    mx, mn = p.max(2), p.min(2)
    grey = (mx - mn < 26) & (mx > 80) & (mx < 215) & (a > 0.3)
    lab, n = nd.label(grey)
    if not n:
        return a
    outside = nd.binary_dilation(a < 0.3, iterations=4)
    size = nd.sum(grey, lab, range(1, n + 1))
    touch = nd.sum(grey & outside, lab, range(1, n + 1))
    H = a.shape[0]
    mid = nd.center_of_mass(grey, lab, range(1, n + 1))
    for k in range(n):
        if size[k] > 500 and touch[k] > 60 and mid[k][0] > H * 0.62:
            a = np.where(nd.binary_dilation(lab == k + 1, iterations=2), 0, a)
    return a


def rooms():
    for room, v in PICK.items():
        name = "room_%s_%s" % (room, v)
        if not os.path.exists(raw(name)):
            print(name, "not drawn yet")
            continue
        im = Image.open(raw(name)).convert("RGB")
        p = np.asarray(im).astype(np.float32) / 255
        # the floor is a stage: a little lighter and calmer than the things on it
        H = p.shape[0]
        y = np.linspace(0, 1, H)[:, None, None]
        k = np.clip((y - 0.42) / 0.12, 0, 1) * 0.24
        grey = p.mean(2, keepdims=True)
        p = p * (1 - k) + (0.45 * grey + 0.55 * p) * k * 0.55 + np.array([1.0, 0.965, 0.90]) * k * 0.45
        im = Image.fromarray((p.clip(0, 1) * 255).round().astype(np.uint8)).resize((1080, round(1080 * H / im.width)), Image.LANCZOS)
        save(im, "rooms/%s.webp" % room, 78)
        w = 360
        small = im.resize((w, round(w * im.height / im.width)), Image.LANCZOS)
        save(small, "rooms/%s_small.webp" % room, 74)


# The wide rooms. The picture AI draws a long wall with a strip of floor; the game needs a short wall and a lot of floor.
# So the wall and the furniture stay as they are, and below the line where the furniture ends the floor is pulled down to the
# bottom edge. [picture, width in screens, picture points per screen point, floor line: x, y in the picture ...]
WIDE = {
    "kitchen": ["wide_kitchen", 2, 2.057, [(0, 1165), (135, 948), (415, 924), (520, 894), (1380, 893), (1405, 910), (1590, 960), (1728, 1080)]],
    "living": ["wide_living_b", 2.5, 1.875, [(0, 800), (103, 752), (375, 622), (430, 608), (560, 617), (780, 578), (1090, 580), (1285, 613), (1400, 596), (1620, 594), (1700, 604), (1862, 668), (1965, 656), (2048, 690)]],
    "playroom": ["wide_playroom", 2.5, 1.875, [(0, 738), (140, 736), (362, 722), (1700, 722), (2048, 724)]],
    "garden": ["wide_garden", 3, 1.72, [(0, 658), (2048, 658)]],
    "beach": ["wide_beach", 3, 1.70, [(0, 748), (285, 594), (770, 593), (1280, 593), (1745, 580), (2048, 750)]],
    "winter": ["wide_winter", 3, 1.72, [(0, 656), (105, 640), (1335, 640), (1720, 648), (2048, 652)]],
    "silvester": ["wide_silvester_clock", 3, 1.72, [(0, 684), (210, 684), (430, 640), (690, 640), (1010, 626), (1250, 612), (1450, 612), (1690, 646), (2048, 646)], 22],
    "newyear": ["wide_newyear_clock", 3, 1.72, [(0, 696), (210, 696), (430, 652), (690, 652), (1010, 638), (1250, 624), (1450, 624), (1690, 658), (2048, 658)], 29],
}
CLOCK = (1120, 594, 208)        # the street clock on the terrace: its foot in the picture (x, y) and how high it is


def clock():
    """Puts the old street clock on the terrace, in the night and in the morning. The game draws its hands (js/levels.js: clock)."""
    c = cutout("ui_clock")
    # a shorter pole: on a phone with a notch the boxes and the shelf hide everything that is higher
    foot = b.scale(c[700:930], c.shape[1], 130)
    c = Image.fromarray(np.vstack([c[:525], c[695:700], foot, c[930:]]))
    x, y, high = CLOCK
    c = Image.fromarray(b.scale(np.asarray(c), round(c.width * high / c.height), high))
    for name in ("wide_silvester", "wide_newyear"):
        if not os.path.exists(raw(name)):
            print(name, "not drawn yet")
            continue
        im = Image.open(raw(name)).convert("RGBA")
        shade = Image.new("RGBA", im.size, (0, 0, 0, 0))
        ImageDraw.Draw(shade).ellipse((x - 46, y - 12, x + 60, y + 12), fill=(70, 36, 10, 120))
        im.alpha_composite(shade.filter(ImageFilter.GaussianBlur(6)))
        im.alpha_composite(c, (x - c.width // 2, y - high))
        im.convert("RGB").save(raw(name + "_clock"))
    a = np.asarray(c)
    face = (a[..., 3] > 200) & (a[..., :3].min(2) > 205)                          # the empty cream face
    lab, n = nd.label(face)
    size = nd.sum(face, lab, range(1, n + 1))
    cy, cx = nd.center_of_mass(lab == 1 + int(np.argmax(size)))
    r = math.sqrt(size.max() / math.pi)
    print("clock face in the picture: x %.0f, y %.0f, radius %.0f" % (x - c.width // 2 + cx, y - high + cy, r))
    print("   for js/levels.js: [%d, %d, %d]" % (round((x - c.width // 2 + cx - 1024) / 1.72 + 589.5), round(300 + (y - high + cy - 601) / 1.72), round(r / 1.72)))
LINE = 360        # how far below the top of the picture the floor begins, in screen points (the picture is 912 high)


def wide(sharp=2.3):
    for room, (name, screens, px, line, *more) in WIDE.items():
        begin = LINE + (more[0] if more else 0)                               # a fifth number moves everything down a little
        if not os.path.exists(raw(name)):
            print(name, "not drawn yet")
            continue
        src = np.asarray(Image.open(raw(name)).convert("RGB")).astype(np.float32)
        SH, SW = src.shape[:2]
        W, H = round(393 * screens * sharp), round(912 * sharp)
        xs = SW / 2 + ((np.arange(W) + 0.5) / sharp - 393 * screens / 2) * px
        edge = np.interp(xs, *np.array(line, float).T)                       # the floor line under every column, in the picture
        edge = nd.gaussian_filter1d(edge, 8 * sharp, mode="nearest")
        mid = float(np.median(edge))
        start = begin + (edge - mid) / px                                      # ... and on the screen
        y = (np.arange(H) + 0.5)[:, None] / sharp
        wall = edge + (y - start) * px
        t = np.clip((y - start) / (912 - start), 0, 1)
        ground = edge + 2 + (SH - 3 - edge) * t
        ys = np.where(y < start, wall, ground)
        at = np.array([np.clip(ys, 0, SH - 1), np.broadcast_to(np.clip(xs, 0, SW - 1), ys.shape)])
        p = np.dstack([nd.map_coordinates(src[..., c], at, order=3, mode="nearest") for c in range(3)]).clip(0, 255) / 255
        soft = np.dstack([nd.gaussian_filter(p[..., c], 1.5) for c in range(3)])
        p = (p + (p - soft) * 0.75).clip(0, 1)                                # it was made a little larger: sharpen the lines again
        k = (np.clip((y - start - 4) / 70, 0, 1) * 0.24)[..., None]           # the floor is a stage: lighter and calmer than the things on it
        grey = p.mean(2, keepdims=True)
        p = p * (1 - k) + (0.45 * grey + 0.55 * p) * k * 0.55 + np.array([1.0, 0.965, 0.90]) * k * 0.45
        im = Image.fromarray((p.clip(0, 1) * 255).round().astype(np.uint8))
        save(im, "rooms/%s_wide.webp" % room, 78)
        save(im.resize((760, round(760 * H / W)), Image.LANCZOS), "rooms/%s_wide_small.webp" % room, 74)
        half = 393 * screens / 2
        pts = [(round((x - SW / 2) / px + half), round(begin - 60 + (v - mid) / px)) for x, v in line]
        print("   floor line in screen points:", [q for q in pts if -40 < q[0] < 2 * half + 40])


def cat():
    names = [f[:-9] for f in sorted(os.listdir(RAW)) if f.endswith(".mask.png") and (f.startswith("cat_") or f.startswith("fit_"))]
    for n in names:
        c = cutout(n, solid=n.startswith("cat_sleep") or n == "cat_turn")
        home = n[4:] in ("crouch", "pounce", "run", "turn", "yawn", "lookup", "loaf", "lounge", "wave", "scratch", "hang", "dance1")      # afterwards: build_lids.py
        h = 560 if n.startswith("fit_") or n in ("cat_sit", "cat_happy", "cat_shock") else 520 if home else 480
        k = min(1, h / c.shape[0], (560 if home else 640) / c.shape[1])
        save(Image.fromarray(b.scale(c, round(c.shape[1] * k), round(c.shape[0] * k))), "cat/%s.webp" % n.replace("cat_", "").replace("fit_", "fit-"), 86)


def extras():
    """Keepsakes, blankets and the sleeping cat go into two sheets that work like the other objects."""
    jobs = json.load(open(os.path.join(b.HERE, "keepsakes.json")))["jobs"]
    jobs += [j for j in json.load(open(os.path.join(b.HERE, "silvester.json")))["jobs"] if j["name"].startswith("keep_")]
    path = os.path.join(OUT, "sprites.json")
    data = json.load(open(path, encoding="utf-8")) if os.path.exists(path) else {"px": b.PX, "sprites": []}
    groups = {"keep": [], "extras": []}
    for j in jobs:
        if not os.path.exists(os.path.join(RAW, j["name"] + ".mask.png")):
            print(j["name"], "not drawn yet")
            continue
        four, notes = b.cut(j["name"])
        for q in notes:
            print("  look at:", q)
        for v, p in enumerate(four):
            if p is None:
                continue
            blanket = j["name"] == "blanket"
            size = 150 if blanket else 58
            kind, group = ("blanket", "extras") if blanket else (j["names"][v], "keep")
            better = None if blanket else b.fixed(kind)
            p = p if better is None else better
            groups[group] = [g for g in groups[group] if (g[0], g[1]) != (kind, v if blanket else 0)]      # a later try replaces an earlier one
            groups[group].append((kind, v if blanket else 0, p, size))
    groups["extras"].append(("cat", 0, cutout("cat_sleep_b", solid=True), 140))
    for group, items in groups.items():
        if not items:
            continue
        cells = []
        for kind, v, p, size in items:
            k = size * b.PX / max(p.shape[:2]) * (1.35 if group == "keep" else 1)          # keepsakes are also shown large
            w, h = round(p.shape[1] * k), round(p.shape[0] * k)
            img = b.scale(p, w, h)
            cells.append((kind, v, img, w, h))
        pos, height = b.pack([(c[3] + 4, c[4] + 4) for c in cells], b.SHEET_W)
        sheet = np.zeros((height, b.SHEET_W, 4), np.uint8)
        blur = 5 * b.PX / b.SH
        pad = int(blur * 2.4)
        ss = [(math.ceil(c[3] / b.SH) + 2 * pad, math.ceil(c[4] / b.SH) + 2 * pad) for c in cells]
        spos, sh = b.pack(ss, b.SHEET_W // 2)
        dark = np.zeros((sh, b.SHEET_W // 2), np.float32)
        out = []
        for (kind, v, img, w, h), (x, y), (sx, sy), (sw, shh) in zip(cells, pos, spos, ss):
            sheet[y + 2:y + 2 + h, x + 2:x + 2 + w] = img
            tile = np.zeros((shh, sw), np.float32)
            tile[pad:shh - pad, pad:sw - pad] = np.asarray(Image.fromarray(img[..., 3]).resize((sw - 2 * pad, shh - 2 * pad), Image.BOX)).astype(np.float32) / 255
            dark[sy:sy + shh, sx:sx + sw] = nd.gaussian_filter(tile, blur * 0.62)
            mw, mh, on, bits = b.outline(img, w / b.PX, h / b.PX)
            out.append({"c": kind, "v": v, "a": group, "at": [x + 2, y + 2, w, h], "s": [sx, sy, sw, shh, pad], "m": [mw, mh, bits], "col": {}})
        save(Image.fromarray(sheet), "atlas/%s.webp" % group, 85)
        s = np.zeros((sh, b.SHEET_W // 2, 4), np.uint8)
        s[..., :3] = (52, 26, 12)
        s[..., 3] = (dark.clip(0, 1) * 255).round()
        save(Image.fromarray(s), "atlas/%s_s.webp" % group, 60)
        data["sprites"] = [q for q in data["sprites"] if q["a"] != group] + out
        check = Image.new("RGB", (8 * 150, (len(cells) + 7) // 8 * 150), (255, 0, 190))
        for k, c in enumerate(cells):
            im = Image.fromarray(c[2])
            im.thumbnail((140, 140))
            check.paste(im, (k % 8 * 150 + 5, k // 8 * 150 + 5), im)
        check.save(os.path.join(RAW, "check", group + ".png"))
    b.arrange(data)
    json.dump(data, open(path, "w", encoding="utf-8"), separators=(",", ":"))


def ui():
    if os.path.exists(os.path.join(RAW, "ui_box.mask.png")):
        four, notes = b.cut("ui_box")
        print(notes)
        for name, p in zip(["", "", "basket", "crate"], four):
            if p is not None and name:
                save(Image.fromarray(b.scale(p, 360, round(p.shape[0] * 360 / p.shape[1]))), "ui/%s.webp" % name, 86)
    box = []
    c = cutout("ui_open", where=box)
    save(Image.fromarray(b.scale(c, 540, round(c.shape[0] * 540 / c.shape[1]))), "ui/box_open.webp", 86)
    # the closed box: only the front with the heart, in the same frame as the open one, so it does not jump
    front = Image.open(raw("ui_shut")).convert("RGB").crop(box)
    m = Image.new("L", (front.width * 4, front.height * 4), 0)
    x0, y0, x1, y1 = [4 * (v - o) for v, o in zip((243, 256, 787, 731), (box[0], box[1], box[0], box[1]))]
    ImageDraw.Draw(m).rounded_rectangle((x0, y0, x1, y1), 4 * 13, fill=255)
    c = np.dstack([np.asarray(front), np.asarray(m.resize(front.size, Image.LANCZOS))])
    save(Image.fromarray(b.scale(c, 540, round(c.shape[0] * 540 / c.shape[1]))), "ui/box_shut.webp", 86)
    if os.path.exists(os.path.join(RAW, "ui_shelf.mask.png")):
        c = cutout("ui_shelf")
        save(Image.fromarray(b.scale(c, 1140, round(c.shape[0] * 1140 / c.shape[1]))), "ui/shelf.webp", 86)
    four, notes = b.cut("ui_treats")
    for name, p in zip(["fish", "", "cup", "letter"], four):                          # the bowl comes from fix_details.py
        if not name:
            continue
        k = 260 / max(p.shape[:2])
        save(Image.fromarray(b.scale(p, round(p.shape[1] * k), round(p.shape[0] * k))), "ui/%s.webp" % name, 88)
    im = Image.open(raw("ending_right")).convert("RGB")                             # comes from repair.py
    save(im.resize((900, round(900 * im.height / im.width)), Image.LANCZOS), "rooms/ending.webp", 82)
    im = Image.open(raw("home_b")).convert("RGB")
    im = im.crop((6, 420, im.width, im.height))                                       # a thin line on the left, and more sky than needed
    save(im.resize((1080, round(1080 * im.height / im.width)), Image.LANCZOS), "rooms/home.webp", 82)
    save(im.resize((300, round(300 * im.height / im.width)), Image.LANCZOS), "rooms/home_small.webp", 70)


def word(text, size, font, colours, tilt, lift, gap=-0.02):
    """Fat round letters that dance a little: face, cream rim, dark brown line."""
    f = ImageFont.truetype(font, size)
    letters, x = [], 0
    for i, ch in enumerate(text):
        w = f.getlength(ch)
        letters.append((ch, x, w))
        x += w + size * gap
    pad = size
    W, H = int(x + 2 * pad), int(size * 1.5 + 2 * pad)
    face = Image.new("L", (W, H), 0)
    for i, (ch, lx, w) in enumerate(letters):
        t = Image.new("L", (int(w + size), int(size * 2)), 0)
        ImageDraw.Draw(t).text((size / 2, size * 0.35), ch, font=f, fill=255)
        t = t.rotate(tilt[i % len(tilt)], Image.BICUBIC, expand=False)
        face.paste(255, (int(pad + lx - size / 2), int(pad + lift[i % len(lift)] * size)), t)
    a = np.asarray(face).astype(np.float32) / 255
    d = nd.distance_transform_edt(a < 0.5)
    inner = nd.distance_transform_edt(a >= 0.5)
    rim, line = size * 0.055, size * 0.115
    y = np.linspace(0, 1, H)[:, None]
    ys = np.nonzero(a.max(1) > 0.5)[0]
    t = np.clip((np.arange(H)[:, None] - ys.min()) / (ys.max() - ys.min()), 0, 1)
    top, bottom = [np.array(c, np.float32) for c in colours]
    out = np.zeros((H, W, 4), np.float32)

    def lay(mask, colour):
        nonlocal out
        m = mask[..., None]
        out[..., :3] = out[..., :3] * (1 - m) + colour * m
        out[..., 3:] = out[..., 3:] * (1 - m) + m
    edge = lambda dist, r: np.clip(r - dist + 0.5, 0, 1)
    drop = np.roll(edge(d, line), int(size * 0.05), 0)
    lay(drop * 0.95, np.array([48, 24, 12], np.float32))
    lay(edge(d, line), np.array([74, 38, 18], np.float32))
    lay(edge(d, rim), np.array([255, 246, 226], np.float32))
    grad = top * (1 - t[..., None]) + bottom * t[..., None]
    m = a[..., None]
    out[..., :3] = out[..., :3] * (1 - m) + grad * m
    shine = np.clip(nd.gaussian_filter(np.roll(a, int(size * 0.045), 0) < 0.5, size * 0.008) * 1.0, 0, 1) * a * (t < 0.62)
    out[..., :3] = out[..., :3] * (1 - 0.55 * shine[..., None]) + 255 * 0.55 * shine[..., None]
    low = np.clip(1 - inner / (size * 0.05), 0, 1) * a * (t > 0.55) * 0.3
    out[..., :3] *= 1 - low[..., None] * 0.6
    im = Image.fromarray(np.dstack([out[..., :3].clip(0, 255), out[..., 3] * 255]).round().astype(np.uint8))
    return im.crop(im.getbbox())


def logo():
    font = r"C:\Windows\Fonts\COOPBL.TTF"
    oh = word("Oh,", 170, font, ((104, 200, 184), (38, 122, 112)), [6, -4, 0], [0, 0.02, 0])
    m = word("Marmalade!", 250, font, ((255, 186, 60), (232, 100, 22)), [5, -4, 4, -3, 4, -5, 3, -4, 5, 8], [0.04, 0, 0.05, 0.01, 0.04, 0, 0.05, 0.01, 0.03, -0.02])
    W = m.width + 40
    im = Image.new("RGBA", (W, oh.height + m.height - 70), (0, 0, 0, 0))
    im.alpha_composite(oh, (int(W * 0.06), 0))
    im.alpha_composite(m, ((W - m.width) // 2, oh.height - 70))
    im = im.crop(im.getbbox())
    save(im.resize((1000, round(1000 * im.height / im.width)), Image.LANCZOS), "ui/logo.webp", 90)
    return im


def icons():
    os.makedirs(os.path.join(OUT, "icons"), exist_ok=True)
    whole = Image.open(raw("icon_a")).convert("RGB")
    n = whole.width
    im = whole.crop((int(n * .13), int(n * .065), int(n * .90), int(n * .835)))               # closer, so the face is clear on a small icon
    for name, size in (("icon-180.png", 180), ("icon-192.png", 192), ("icon-512.png", 512)):
        im.resize((size, size), Image.LANCZOS).save(os.path.join(OUT, "icons", name), optimize=True)
    im = whole
    side = 640                                                                        # Android may cut a circle out of it
    ground = tuple(int(v) for v in np.asarray(im)[:24].reshape(-1, 3).mean(0))
    im.resize((512, 512), Image.LANCZOS).save(os.path.join(OUT, "icons", "maskable-512.png"), optimize=True)


def silvester():
    """Everything for New Year's Eve that is not an object or a room: the bay with the fireworks, the snowy house, the lettering, the wax."""
    for name, out, width in (("show", "rooms/show.webp", 1080), ("home_silvester", "rooms/home_silvester.webp", 1080), ("home_newyear", "rooms/home_newyear.webp", 1080)):
        if not os.path.exists(raw(name)):
            print(name, "not drawn yet")
            continue
        im = Image.open(raw(name)).convert("RGB")
        if name != "show":
            im = im.crop((6, 420, im.width, im.height))                               # the same part as the normal picture of the house
        save(im.resize((width, round(width * im.height / im.width)), Image.LANCZOS), out, 84)
    font = r"C:\Windows\Fonts\COOPBL.TTF"
    a = word("Happy", 230, font, ((255, 240, 190), (255, 178, 44)), [5, -4, 4, -3, 5], [0.04, 0, 0.05, 0.01, 0.04])
    z = word("New Year!", 230, font, ((255, 240, 190), (255, 178, 44)), [-4, 4, -3, 0, 5, -4, 3, -4, 7], [0.02, 0.05, 0, 0, 0.04, 0, 0.05, 0.01, 0])
    im = Image.new("RGBA", (max(a.width, z.width) + 20, a.height + z.height - 60), (0, 0, 0, 0))
    im.alpha_composite(a, ((im.width - a.width) // 2, 0))
    im.alpha_composite(z, ((im.width - z.width) // 2, a.height - 60))
    im = im.crop(im.getbbox())
    save(im.resize((1000, round(1000 * im.height / im.width)), Image.LANCZOS), "ui/happy.webp", 90)
    if os.path.exists(os.path.join(RAW, "ui_wax.mask.png")):
        four, notes = b.cut("ui_wax")
        print(notes)
        for name, p, size in zip(["water", "ladle", "flame"], four, (560, 400, 300)):
            if p is not None:
                k = size / max(p.shape[:2])
                save(Image.fromarray(b.scale(p, round(p.shape[1] * k), round(p.shape[0] * k))), "ui/%s.webp" % name, 88)


PHONES = [(375, 667, 2), (375, 812, 3), (390, 844, 3), (393, 852, 3), (402, 874, 3), (414, 896, 2), (414, 896, 3), (420, 912, 3), (428, 926, 3), (430, 932, 3), (440, 956, 3)]


def rounded(im, r):
    m = Image.new("L", (im.width * 2, im.height * 2), 0)
    ImageDraw.Draw(m).rounded_rectangle((0, 0, im.width * 2 - 1, im.height * 2 - 1), r * 2, fill=255)
    im = im.convert("RGBA")
    im.putalpha(m.resize(im.size, Image.LANCZOS))
    return im


def splash():
    """The picture an iPhone shows while the installed game starts. It looks like the game's own waiting screen."""
    os.makedirs(os.path.join(OUT, "splash"), exist_ok=True)
    icon = Image.open(os.path.join(OUT, "icons", "icon-512.png")).convert("RGB")
    lines = []
    for w, h, d in PHONES:
        im = Image.new("RGB", (w * d, h * d), (243, 201, 160))
        n = round(110 * w / 393 * d)
        i = rounded(icon.resize((n, n), Image.LANCZOS), round(n * .236))
        im.paste(i, ((w * d - n) // 2, round(h * d / 2 - n / 2 - 17 * d)), i)
        name = "splash/%dx%d-%d.jpg" % (w, h, d)
        im.save(os.path.join(OUT, name), quality=80, optimize=True)
        lines.append('  <link rel="apple-touch-startup-image" media="(device-width: %dpx) and (device-height: %dpx) and (-webkit-device-pixel-ratio: %d) and (orientation: portrait)" href="assets/%s">' % (w, h, d, name))
    page = os.path.join(ROOT, "index.html")
    html = open(page, encoding="utf-8").read()
    a, z = "  <!-- start pictures -->\n", "  <!-- end of start pictures -->\n"
    if a in html:
        html = html[:html.index(a)] + html[html.index(z) + len(z):]
    html = html.replace('  <link rel="stylesheet"', a + "\n".join(lines) + "\n" + z + '  <link rel="stylesheet"', 1)
    open(page, "w", encoding="utf-8", newline="\n").write(html)
    print("splash: %d sizes" % len(PHONES))


def share():
    """The card that appears when somebody sends the link."""
    home = Image.open(raw("home_b")).convert("RGB")
    k = 1200 / (home.width - 6)
    home = home.crop((6, 0, home.width, home.height)).resize((1200, round(home.height * k)), Image.LANCZOS)
    top = round(1190 * k)
    im = home.crop((0, top, 1200, top + 630)).convert("RGBA")
    logo_ = Image.open(os.path.join(OUT, "ui", "logo.webp")).convert("RGBA")
    logo_ = logo_.resize((660, round(660 * logo_.height / logo_.width)), Image.LANCZOS)
    im.alpha_composite(logo_, (510, 26))
    c = Image.open(os.path.join(OUT, "cat", "sit.webp")).convert("RGBA")
    c = c.resize((round(c.width * 440 / c.height), 440), Image.LANCZOS)
    c = c.crop((0, 0, c.width, 630 - 226))
    im.alpha_composite(c, (822, 226))
    im.convert("RGB").save(os.path.join(OUT, "icons", "share.jpg"), quality=86, optimize=True)
    print("share.jpg %d KB" % (os.path.getsize(os.path.join(OUT, "icons", "share.jpg")) // 1024))


def fireworks_share():
    """The card that appears when somebody sends fireworks. sky_a and sky_b are real moments of the show, saved from its canvas."""
    W, H = 1200, 630
    im = Image.open(os.path.join(OUT, "rooms", "silvester_wide.webp")).convert("RGB")
    k = im.width / 1179                                                              # picture points per screen point
    im = im.crop((round(190 * k), 0, round(990 * k), round(420 * k))).resize((W, H), Image.LANCZOS)
    big = im.resize((W * 3, H * 3), Image.LANCZOS)                                    # one minute to twelve
    d, (cx, cy) = ImageDraw.Draw(big), ((646 - 190) * 4.5, (208 + 60) * 4.5)
    for turn, long, thick in ((-0.5, 60, 17), (-6, 88, 12)):
        a = math.radians(turn - 90)
        d.line((cx, cy, cx + math.cos(a) * long, cy + math.sin(a) * long), fill=(74, 38, 18), width=thick)
    d.ellipse((cx - 12, cy - 12, cx + 12, cy + 12), fill=(229, 83, 61))
    im = big.resize((W, H), Image.LANCZOS)
    p = np.asarray(im).astype(np.float32) / 255
    for name, x, y, wide, flip in (("sky_a", -70, -120, 660, False), ("sky_b", 560, -140, 700, True)):
        f = Image.open(raw(name)).convert("RGBA").crop((0, 150, 786, 860))
        f = f.transpose(Image.FLIP_LEFT_RIGHT) if flip else f
        f = np.asarray(f.resize((wide, round(710 * wide / 786)), Image.LANCZOS)).astype(np.float32) / 255
        f = f[..., :3] * f[..., 3:]
        y0, x0 = max(0, y), max(0, x)
        part = f[y0 - y:, x0 - x:][:H - y0, :W - x0]
        fade = np.clip((250 - np.arange(part.shape[0]))[:, None, None] / 60, 0, 1)      # nothing in front of the terrace
        q = p[y0:y0 + part.shape[0], x0:x0 + part.shape[1]]
        q[:] = 1 - (1 - q) * (1 - (part * fade).clip(0, 1))
    im = Image.fromarray((p.clip(0, 1) * 255).round().astype(np.uint8)).convert("RGBA")
    c = Image.open(os.path.join(OUT, "cat", "toast.webp")).convert("RGBA")
    c = c.resize((round(c.width * 430 / c.height), 430), Image.LANCZOS)
    im.alpha_composite(c, (806, 180))
    h = Image.open(os.path.join(OUT, "ui", "happy.webp")).convert("RGBA")
    h = h.resize((720, round(720 * h.height / h.width)), Image.LANCZOS)
    im.alpha_composite(h, (54, 330))
    im.convert("RGB").save(os.path.join(OUT, "icons", "fireworks_share.jpg"), quality=86, optimize=True)
    print("fireworks_share.jpg %d KB" % (os.path.getsize(os.path.join(OUT, "icons", "fireworks_share.jpg")) // 1024))


if __name__ == "__main__":
    what = sys.argv[1:] or ["rooms", "clock", "wide", "cat", "extras", "ui", "logo", "icons", "splash", "share", "silvester", "fireworks_share"]
    for w in what:
        globals()[w]()
