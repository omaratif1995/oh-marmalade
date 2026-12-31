"""Closed eyes for every picture of Marmalade in which they are open. The first page blinks with them (js/puppet.js).

  <ComfyUI python> -s art/tools/build_lids.py          writes assets/cat/lids.webp and js/lids.js, and art/raw/check/lids.png to look at

The open eye is found by its colours, the fur around it is spread over it, and one calm line is drawn where the lid closes.
"""
import json, math, os, sys
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
CAT = os.path.join(ROOT, "assets", "cat")
# picture -> [middle of the eye x, y (in widths, y from the floor), half its width, half its height] ... , how the line lies: 0 = level
FIT = [(0.300, 0.933, 0.082, 0.062), (0.575, 0.935, 0.082, 0.062)]
EYES = {
    "sit": [(0.270, 0.858, 0.078, 0.052), (0.532, 0.858, 0.078, 0.052)],
    **{"fit-" + n: FIT for n in ("bow", "chef", "crown", "flowers", "lucky", "party", "sailor", "scarf")}, "fit-reader": [(0.300, 0.934, 0.068, 0.046), (0.576, 0.936, 0.068, 0.046)],
    "fit-king": [(0.382, 0.774, 0.068, 0.052), (0.606, 0.775, 0.068, 0.052)], "fit-straw": [(0.336, 0.888, 0.078, 0.058), (0.595, 0.889, 0.078, 0.058)],
    "fit-wizard": [(0.312, 0.918, 0.080, 0.058), (0.569, 0.922, 0.080, 0.058)],
    "lookup": [(0.302, 0.958, 0.078, 0.076), (0.566, 0.955, 0.078, 0.076)], "shock": [(0.295, 0.952, 0.078, 0.074), (0.563, 0.952, 0.078, 0.074)],
    "peek": [(0.345, 0.874, 0.088, 0.078), (0.638, 0.873, 0.088, 0.078)], "box": [(0.383, 0.797, 0.068, 0.046), (0.614, 0.799, 0.068, 0.046)],
    "wave": [(0.355, 0.790, 0.070, 0.050), (0.595, 0.792, 0.070, 0.050)], "point": [(0.421, 0.772, 0.064, 0.060), (0.637, 0.771, 0.064, 0.060)],
    "toast": [(0.352, 0.868, 0.074, 0.052), (0.606, 0.870, 0.074, 0.052)], "hang": [(0.304, 1.385, 0.098, 0.094), (0.618, 1.385, 0.098, 0.094)],
    "back": [(0.345, 0.325, 0.092, 0.080), (0.655, 0.325, 0.092, 0.080)],
    "walk": [(0.062, 0.905, 0.034, 0.052), (0.212, 0.873, 0.068, 0.050)], "run": [(0.141, 0.634, 0.030, 0.040), (0.262, 0.615, 0.056, 0.038)],
    "pounce": [(0.163, 0.640, 0.029, 0.045), (0.275, 0.645, 0.050, 0.048)], "crouch": [(0.070, 0.842, 0.033, 0.058), (0.214, 0.822, 0.070, 0.058)],
    "thief": [(0.090, 0.852, 0.040, 0.052), (0.268, 0.838, 0.068, 0.048)], "push": [(0.530, 0.664, 0.032, 0.036), (0.648, 0.656, 0.044, 0.036)],
    "loaf": [(0.095, 0.435, 0.045, 0.030), (0.237, 0.426, 0.060, 0.030)], "lounge": [(0.184, 0.304, 0.060, 0.042), (0.340, 0.366, 0.056, 0.044)],
}
TILT = {"lounge": [-0.12, 0.42]}                    # the head lies on one side there


def shut(name):
    im = Image.open(os.path.join(CAT, name + ".webp")).convert("RGBA")
    W, H = im.size
    px = np.asarray(im).astype(np.float32).copy()
    out = []
    for q, (ex, ey, rx, ry) in enumerate(EYES[name]):
        cx, cy, a, b = ex * W, H - ey * W, rx * W, ry * W
        x0, x1, y0, y1 = int(cx - a * 1.45), int(cx + a * 1.45) + 1, int(cy - b * 1.5), int(cy + b * 1.5) + 1
        x0, y0 = max(0, x0), max(0, y0)
        part = px[y0:y1, x0:x1]
        yy, xx = np.mgrid[y0:y1, x0:x1]
        near = ((xx - cx) / a) ** 2 + ((yy - cy) / b) ** 2 < 1.16
        rim = nd.distance_transform_edt(np.pad(px[..., 3] > 128, 1))[1:-1, 1:-1][y0:y1, x0:x1] < W * 0.02        # the outline of the head stays
        r, g, bl = part[..., 0], part[..., 1], part[..., 2]
        lum = 0.3 * r + 0.59 * g + 0.11 * bl
        fur = (r > g * 1.28) & (g > bl * 1.12) & (lum > 92)                       # orange. Everything else inside is eye: white, green, black, lines
        if name == "fit-reader":
            fur = (r > g * 1.04) & (g > bl * 1.12) & (lum > 140)                   # behind his glasses the fur is paler
        eye = near & ~fur & ~rim & (part[..., 3] > 200)
        eye = nd.binary_fill_holes(nd.binary_closing(eye, iterations=3))
        lab, n = nd.label(eye)
        if n > 1:
            size = nd.sum(eye, lab, range(1, n + 1)); eye = np.isin(lab, 1 + np.nonzero(size > size.max() * 0.12)[0])
        hole = nd.binary_dilation(eye, iterations=max(2, round(W / 190))) & (part[..., 3] > 200) & ~rim
        # spread the fur over the hole: every point becomes the mean of its neighbours, until nothing changes any more.
        # Only fur may spread, no lines and no white
        good = fur & ~hole & ~nd.binary_dilation(lum < 75, iterations=2)
        fill = part[..., :3].copy()
        back = nd.distance_transform_edt(~good, return_distances=False, return_indices=True)
        fill[hole] = fill[back[0], back[1]][hole]
        weight = (good | hole).astype(np.float32)[..., None]
        for _ in range(420):
            top, under = fill * weight, weight
            mean = sum(np.roll(top, *q) for q in ((1, 0), (-1, 0), (1, 1), (-1, 1))) / np.maximum(1e-3, sum(np.roll(under, *q) for q in ((1, 0), (-1, 0), (1, 1), (-1, 1))))
            fill[hole] = mean[hole]
        soft = nd.gaussian_filter(hole.astype(np.float32), 0.9)[..., None]
        part[..., :3] = part[..., :3] * (1 - soft) + fill * soft
        # the line: along the lower half of the eye, thick in the middle, thin at both ends
        ys, xs = np.nonzero(eye); left, right = xs.min() + x0, xs.max() + x0; low = ys.max() + y0; high = ys.min() + y0
        k = 6
        lay = Image.new("L", ((x1 - x0) * k, (y1 - y0) * k), 0); d = ImageDraw.Draw(lay)
        lean = TILT.get(name, [0, 0])[q]; mid = (left + right) / 2; half = (right - left) / 2 * 0.94; deep = min(half * 0.34, (low - high) * 0.4); yl = high + (low - high) * 0.56
        if name == "back":
            deep, yl = -deep, high + (low - high) * 0.44
        thick = max(2.2, W * 0.0155) * (0.75 if a < W * 0.05 else 1)
        for t in np.linspace(-1, 1, 160):
            x = t * half; y = yl + deep * (1 - t * t) - deep * 0.35
            X = mid + x * math.cos(lean) + (y - yl) * math.sin(lean); Y = yl - x * math.sin(lean) + (y - yl) * math.cos(lean)
            w = thick / 2 * (0.42 + 0.58 * (1 - abs(t) ** 2.4))
            d.ellipse(((X - x0 - w) * k, (Y - y0 - w) * k, (X - x0 + w) * k, (Y - y0 + w) * k), fill=255)
        ink = np.asarray(lay.resize((x1 - x0, y1 - y0), Image.LANCZOS)).astype(np.float32)[..., None] / 255
        part[..., :3] = part[..., :3] * (1 - ink) + np.array([66, 30, 13], np.float32) * ink
        out.append((x0, y0, x1 - x0, y1 - y0))
    return Image.fromarray(px.clip(0, 255).round().astype(np.uint8)), out


def main():
    cuts, x, y, row, WIDE = [], 0, 0, 0, 512
    pics = {}
    for name in EYES:
        im, boxes = shut(name)
        pics[name] = im
        for b in boxes:
            if x + b[2] + 2 > WIDE:
                x, y, row = 0, y + row, 0
            cuts.append((name, b, (x, y))); x += b[2] + 2; row = max(row, b[3] + 2)
    sheet = Image.new("RGBA", (WIDE, y + row), (0, 0, 0, 0)); lids = {}
    for name, (bx, by, w, h), (sx, sy) in cuts:
        sheet.paste(pics[name].crop((bx, by, bx + w, by + h)), (sx, sy))
        lids.setdefault(name, []).append([sx, sy, w, h, bx, by])
    sheet.save(os.path.join(CAT, "lids.webp"), quality=92, method=6, alpha_quality=100, exact=True)
    with open(os.path.join(ROOT, "js", "lids.js"), "w", encoding="utf-8", newline="\n") as f:
        f.write("// Made by art/tools/build_lids.py: closed eyes. picture -> [x, y, width, height in lids.webp, x, y in the picture] for every eye\nexport const LIDS = {\n")
        f.write("".join("  '%s': %s,\n" % (n, json.dumps(v)) for n, v in lids.items()) + "};\n")
    print("lids.webp %dx%d, %d KB, %d pictures" % (sheet.width, sheet.height, os.path.getsize(os.path.join(CAT, "lids.webp")) // 1024, len(lids)))
    # to look at: every face, open and shut
    tiles = []
    for name in EYES:
        o = Image.open(os.path.join(CAT, name + ".webp")).convert("RGBA"); W, H = o.size
        xs = [e[0] for e in EYES[name]]; ys = [e[1] for e in EYES[name]]
        cx, cy, s = sum(xs) / 2 * W, H - sum(ys) / 2 * W, 0.34 * W
        box = [round(v) for v in (cx - s, cy - s * 0.62, cx + s, cy + s * 0.62)]
        t = Image.new("RGB", (400, 130), (120, 150, 200))
        for q, p in enumerate((o, pics[name])):
            c = p.crop(box).resize((198, 123), Image.LANCZOS); t.paste(c, (q * 200, 4), c)
        ImageDraw.Draw(t).text((4, 4), name, fill=(255, 255, 0)); tiles.append(t)
    c = Image.new("RGB", (4 * 404, (len(tiles) + 3) // 4 * 134), (60, 60, 60))
    for k, t in enumerate(tiles):
        c.paste(t, ((k % 4) * 404, k // 4 * 134))
    os.makedirs(os.path.join(ROOT, "art", "raw", "check"), exist_ok=True); c.save(os.path.join(ROOT, "art", "raw", "check", "lids.png"))


if __name__ == "__main__":
    main()
