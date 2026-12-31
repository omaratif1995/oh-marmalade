"""Single things that the picture AI got wrong and that are quicker to put right by hand than to draw again.

  <ComfyUI python> -s art/tools/repair.py [name ...]        writes art/raw/fixed/<thing><number>.png and art/raw/check/fixed.png

build_sprites.py takes a picture from art/raw/fixed before the one on the sheet. Everything here was found by looking at every
picture enlarged and counting: legs, wheels, hands of a clock, spots of a die.
"""
import math, os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont
from scipy import ndimage as nd

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import build_sprites as b

FIXED = os.path.join(b.RAW, "fixed")
FONT = r"C:\Windows\Fonts\COOPBL.TTF"
INK = (58, 32, 18)
K = 6                       # everything new is drawn six times larger and then made small: smooth edges
sheets, done = {}, []


def part(sheet, q):
    """One of the four things of a sheet, cut out, as numbers 0..255."""
    if sheet not in sheets:
        sheets[sheet] = b.cut(sheet)[0]
    return sheets[sheet][q].astype(np.float32).copy()


def save(name, v, img):
    os.makedirs(FIXED, exist_ok=True)
    im = Image.fromarray(np.asarray(img).clip(0, 255).round().astype(np.uint8), "RGBA")
    im = im.crop(im.getbbox())
    im.save(os.path.join(FIXED, "%s%d.png" % (name, v)))
    done.append((name, v, im))


def lum(p):
    return p[..., 0] * 0.3 + p[..., 1] * 0.59 + p[..., 2] * 0.11


def hsv(p):
    f = p[..., :3] / 255
    mx, mn = f.max(-1), f.min(-1)
    d = np.maximum(mx - mn, 1e-6)
    r, g, bl = f[..., 0], f[..., 1], f[..., 2]
    h = np.where(mx == r, ((g - bl) / d) % 6, np.where(mx == g, (bl - r) / d + 2, (r - g) / d + 4)) * 60
    return h, np.where(mx > 0, (mx - mn) / np.maximum(mx, 1e-6), 0), mx


def rgb(h, s, v):
    h = (h % 360) / 60
    c = v * s
    x = c * (1 - np.abs(h % 2 - 1))
    o = np.zeros_like(c)
    k = h.astype(int) % 6
    out = np.select([(k == n)[..., None] for n in range(6)], [np.dstack(t) for t in ((c, x, o), (x, c, o), (o, c, x), (o, x, c), (x, o, c), (c, o, x))])
    return (out + (v - c)[..., None]) * 255


def dye(p, lo, hi, to, s=1.0, v=1.0, least=0.42, dark=0.34, warm=0):
    """Another colour for everything whose colour lies between lo and hi (degrees, lo may be below 0). Lines and greys stay.
    warm: the shadows of yellow things go towards orange, otherwise they look green."""
    h, sat, val = hsv(p)
    a = (h - lo) % 360 <= (hi - lo)
    w = (a * np.clip((sat - least) / 0.12, 0, 1) * np.clip((val - dark) / 0.1, 0, 1))[..., None]
    light = np.clip(val * v, 0, 1)
    new = rgb(to - warm * (1 - light), np.clip(sat * s, 0, 1), light)
    q = p.copy()
    q[..., :3] = p[..., :3] * (1 - w) + new * w
    return q


def ellipse(shape, cx, cy, rx, ry, turn=0.0, soft=1.0):
    y, x = np.mgrid[0:shape[0], 0:shape[1]]
    c, s = math.cos(turn), math.sin(turn)
    u, w = (x - cx) * c + (y - cy) * s, -(x - cx) * s + (y - cy) * c
    d = np.hypot(u / rx, w / ry)
    return np.clip((1 - d) * min(rx, ry) / soft + 0.5, 0, 1)


def polygon(shape, points):
    m = Image.new("L", (shape[1] * K, shape[0] * K), 0)
    ImageDraw.Draw(m).polygon([(x * K, y * K) for x, y in points], fill=255)
    return np.asarray(m.resize((shape[1], shape[0]), Image.BOX)).astype(np.float32) / 255


def heal(p, hole, rounds=1400, wall=None):
    """Closes a hole with the colours around it, as even as a soap film. Nothing flows in from a wall (a dark line beside the hole)."""
    hole = hole & (p[..., 3] > 128)
    ys, xs = np.nonzero(hole)
    if not len(ys):
        return p
    y0, y1, x0, x1 = max(0, ys.min() - 3), ys.max() + 4, max(0, xs.min() - 3), xs.max() + 4
    q = p[y0:y1, x0:x1, :3].copy()
    m = hole[y0:y1, x0:x1]
    ok = np.ones_like(m) if wall is None else ~wall[y0:y1, x0:x1] | m
    near = nd.distance_transform_edt(m | ~ok, return_distances=False, return_indices=True)
    q[m] = q[near[0], near[1]][m]
    f = np.pad(ok.astype(np.float32), 1)[..., None]
    share = np.maximum(f[:-2, 1:-1] + f[2:, 1:-1] + f[1:-1, :-2] + f[1:-1, 2:], 1e-3)
    for _ in range(rounds):
        e = np.pad(q, ((1, 1), (1, 1), (0, 0)), "edge") * f
        q[m] = ((e[:-2, 1:-1] + e[2:, 1:-1] + e[1:-1, :-2] + e[1:-1, 2:]) / share)[m]
    p[y0:y1, x0:x1, :3] = q
    return p


def paint(p, colour, w):
    w = (w * (p[..., 3] / 255))[..., None]
    p[..., :3] = p[..., :3] * (1 - w) + np.array(colour, np.float32) * w
    return p


def layer(p, draw):
    """draw(d, k) paints on an empty sheet of the same size, k times larger. It is laid over the picture."""
    H, W = p.shape[:2]
    im = Image.new("RGBA", (W * K, H * K), (0, 0, 0, 0))
    draw(ImageDraw.Draw(im), K)
    q = b.scale(np.asarray(im), W, H).astype(np.float32)
    w = q[..., 3:] / 255
    a = p[..., 3:] / 255
    both = w + a * (1 - w)
    p[..., :3] = np.where(both > 0, (q[..., :3] * w + p[..., :3] * a * (1 - w)) / np.maximum(both, 1e-4), p[..., :3])
    p[..., 3:] = both * 255
    return p


# ---------- one thing after the other ----------
def dice():
    """On a real die the opposite sides make seven, so 4 never lies beside 4 or 3. One, two and three run against the clock."""
    spots = {1: [(0, 0)], 2: [(-1, 1), (1, -1)], 3: [(-1, 1), (0, 0), (1, -1)], 4: [(-1, -1), (1, -1), (-1, 1), (1, 1)],
             5: [(-1, -1), (1, -1), (0, 0), (-1, 1), (1, 1)], 6: [(-1, -1), (-1, 0), (-1, 1), (1, -1), (1, 0), (1, 1)]}
    # middle, one step to the right, one step down for the top, the left and the right side
    sides = [[(156, 59, 30, -14.5, 32, 14.5), (87, 192, 29, 16, 1, 38), (231, 190, 27, -15, 0, 42)], [(152, 57, 29, -13.5, 30, 14), (82, 185, 29, 16, 1, 38), (224, 184, 26, -14, 0, 40)],
             [(153, 57, 30, -14.5, 31, 14.5), (83, 189, 29, 16, 1, 38), (233, 184, 28, -15, 0, 42)], [(152, 57, 29, -14, 31, 14), (80, 189, 28, 16, 1, 38), (227, 187, 26, -15, 0, 42)]]
    shape = [(18, 10.2, 0.0), (17.6, 10.4, math.radians(73)), (17.4, 10.2, math.radians(-71))]
    extra = {1: [(205, 160, 16, 20)], 3: [(157, 78, 14, 12), (80, 140, 13, 16)]}
    for v, numbers in enumerate(((1, 2, 3), (4, 5, 6), (6, 5, 3), (2, 1, 4))):
        p = part("dice", v)
        h, s, val = hsv(p)
        m = ((val < 0.36) if v == 1 else (s < 0.3) & (val > 0.55)) & (nd.distance_transform_edt(np.pad(p[..., 3] > 128, 1))[1:-1, 1:-1] > 14)
        lab, n = nd.label(m)
        size = nd.sum(m, lab, range(1, n + 1))
        m = np.isin(lab, 1 + np.nonzero(size > 90)[0])
        for e in extra.get(v, []):
            m |= ellipse(m.shape, *e) > 0.5
        heal(p, nd.binary_dilation(m, iterations=4))
        for side, n in enumerate(numbers):
            x, y, ux, uy, wx, wy = sides[v][side]
            for i, j in spots[n]:
                i, j = i * (0.92 if n < 6 else 0.86), j * 0.94
                paint(p, (36, 32, 30) if v == 1 else (198, 190, 186) if side == 2 else (252, 246, 230), ellipse(p.shape, x + ux * i + wx * j, y + uy * i + wy * j, shape[side][0] * (0.84 if n == 6 else 1), shape[side][1] * (0.84 if n == 6 else 1), shape[side][2]))
        save("dice", v, p)


def hands(d, k, at, hour, minute, long=(0.5, 0.72), thick=(11, 7.6), cap=(9, (150, 104, 74))):
    """Two hands and the button in the middle. at(degrees, length) gives a place on the face."""
    for a, l, w in (((hour + minute / 60) * 30, long[0], thick[0]), (minute * 6, long[1], thick[1])):
        (x0, y0), (x1, y1) = at(0, 0), at(a, l)
        dx, dy = x1 - x0, y1 - y0
        f = w / 2 / math.hypot(dx, dy)
        n, m = (-dy * f, dx * f), (x0 + dx * 0.72, y0 + dy * 0.72)
        d.polygon([(k * i, k * j) for i, j in ((x0 + n[0] * 0.6, y0 + n[1] * 0.6), (m[0] + n[0], m[1] + n[1]), (x1, y1), (m[0] - n[0], m[1] - n[1]), (x0 - n[0] * 0.6, y0 - n[1] * 0.6))], fill=INK)
    (x, y), r = at(0, 0), cap[0]
    d.ellipse([k * q for q in (x - r, y - r, x + r, y + r)], fill=INK)
    d.ellipse([k * q for q in (x - r * 0.55, y - r * 0.65, x + r * 0.25, y + r * 0.15)], fill=cap[1])


def clock():
    """Two hands, twelve marks. Three of them had three hands and the fourth had one."""
    for v, (cx, cy, rx, ry, hour, minute) in enumerate(((155.1, 221.2, 91.8, 93, 7, 0), (109.7, 218.4, 85.3, 94.3, 10, 10), (155.9, 220.2, 91, 94, 8, 0), (105.6, 219.7, 85.3, 93, 1, 50))):
        p = part("clock", v)
        y, x = np.mgrid[0:p.shape[0], 0:p.shape[1]]
        light, inside = lum(p), np.hypot((x - cx) / rx, (y - cy) / ry) < 0.8
        base = np.median(p[inside & (light > np.median(light[inside]) - 10)][:, :3], 0)
        paint(p, INK, ellipse(p.shape, cx, cy, rx, ry))                                       # the rim, the shadow it throws, the face
        rx, ry = rx - 7, ry - 7
        paint(p, base * 0.84, ellipse(p.shape, cx, cy, rx, ry))
        t = np.clip(0.5 - ((x - cx) / rx * 0.5 + (y - cy) / ry * 0.6) / 1.5, 0, 1)[..., None]          # light from the upper left
        face = base * (1 - t * 0.3) + 255 * t * 0.3
        w = (ellipse(p.shape, cx, cy, rx, ry) * ellipse(p.shape, cx + 3.5, cy + 5, rx, ry, 0, 2.5))[..., None]
        p[..., :3] = p[..., :3] * (1 - w) + face * w
        at = lambda a, l: (cx + math.sin(math.radians(a)) * l * rx, cy - math.cos(math.radians(a)) * l * ry)

        def draw(d, k):
            for n in range(12):
                d.line([tuple(k * q for q in at(n * 30, 0.75 if n % 3 == 0 else 0.8)), tuple(k * q for q in at(n * 30, 0.89))], fill=INK, width=round((6.5 if n % 3 == 0 else 4.6) * k))
            hands(d, k, at, hour, minute)
        save("clock", v, layer(p, draw))


def apple():
    """The inside of an apple is cream, not brown."""
    p = part("apple", 3)
    m = polygon(p.shape, [(268, 116), (283, 118), (268, 136), (262, 150), (270, 168), (252, 176), (241, 196), (239, 222), (248, 246), (270, 262), (252, 278), (228, 281), (206, 262), (192, 226), (192, 196), (206, 158), (232, 130)])
    light = lum(p)
    w = m * np.clip((light - 58) / 14, 0, 1)
    f = np.clip(light / np.median(light[w > 0.9]), 0.7, 1.25)[..., None] ** 0.45
    p[..., :3] = p[..., :3] * (1 - w[..., None]) + np.clip(np.array([253, 238, 196], np.float32) * f, 0, 255) * w[..., None]
    save("apple", 3, p)


def eggcup():
    """The red one had lost a piece of its line. It becomes the blue one in red, with white dots."""
    p = dye(part("new_eggcup", 1), 186, 264, 2, 1.12, 1.03, 0.06, 0.1)
    H, W = p.shape[:2]

    def draw(d, k):
        for x, y, rx, ry, c in ((0.14, 0.62, 9, 12, (255, 250, 238)), (0.37, 0.6, 12, 12, (255, 250, 238)), (0.63, 0.7, 12, 12, (250, 238, 226)), (0.86, 0.6, 9, 12, (236, 214, 206)), (0.3, 0.8, 11, 11, (255, 250, 238)), (0.76, 0.82, 10, 11, (240, 220, 210))):
            d.ellipse([k * q for q in (x * W - rx, y * H - ry, x * W + rx, y * H + ry)], fill=c)
    save("eggcup", 0, layer(p, draw))


def speaker():
    """One side was a flat green disc. It gets the loudspeaker of the other side, turned over."""
    p = part("speaker", 2)
    y, x = np.mgrid[0:p.shape[0], 0:p.shape[1]].astype(np.float32)
    (cx, cy, rx, ry, s), (tx, ty, sx, sy, t) = (221.5, 225, 56.5, 58.5, -0.545), (55, 209, 38.5, 65, 0.57)
    u, w = (x - tx) / sx, (y - ty - t * (x - tx)) / sy                       # places on the round disc, -1 .. 1
    fx, fy = cx - u * rx, cy + w * ry - s * u * rx
    new = np.dstack([nd.map_coordinates(p[..., c], [fy, fx], order=1, mode="nearest") for c in range(3)])
    a = np.clip((1 - np.hypot(u, w)) * 40 + 0.5, 0, 1)
    p[..., :3] = p[..., :3] * (1 - a[..., None]) + np.clip(new * 1.12, 0, 255) * a[..., None]
    save("speaker", 2, p)


def holes():
    """What one looks through must be see-through: the eyes of a mask, the ring of a disco ball."""
    for name, v, seeds in (("partymask", 1, [(108, 205), (245, 215)]), ("discoball", 3, [(158, 36)])):
        p = part(name, v)
        lab, _ = nd.label(lum(p) > 118)
        for x, y in seeds:
            m = nd.binary_dilation(lab == lab[y, x], iterations=2)
            p[..., 3] *= 1 - np.clip(nd.gaussian_filter(m.astype(np.float32), 0.9), 0, 1)
            p[..., :3] = np.where(nd.binary_dilation(m, iterations=1)[..., None], np.array(INK, np.float32), p[..., :3])
        save(name, v, p)


def dollhouse():
    """The red one had a chimney that lay on the roof like a plank. Now it is the house with the green roof, in red and pink."""
    p = dye(part("dollhouse", 2), 68, 165, 4, 1.12, 1.06, 0.16, 0.3)
    p = dye(dye(p, 36, 67, 345, 0.42, 1.03, 0.3, 0.3), 31, 37, 345, 0.42, 1.03, 0.3, 0.63)
    h, sat, v = hsv(p)
    w = (((h > 40) & (h < 200)) * np.clip((0.5 - v) / 0.1, 0, 1))[..., None]                       # its line was dark green
    p[..., :3] = p[..., :3] * (1 - w) + rgb(np.full_like(h, 17), np.full_like(h, 0.68), v) * w
    save("dollhouse", 0, p)


def doughnuts():
    """A Berliner has no hole."""
    p = part("new_krapfen", 1)
    save("krapfen", 1, heal(p, ellipse(p.shape, 190, 86, 92, 54) > 0.5, 4000))
    p = part("new_krapfen", 2)
    h, s, v = hsv(p)
    pink = ((h > 322) | (h < 8)) & (v > 0.86) & (s < 0.62)
    around = ellipse(p.shape, 197, 104, 88, 56) > 0.5
    lab, n = nd.label(nd.binary_dilation(~pink & (p[..., 3] > 200), iterations=3) & (ellipse(p.shape, 197, 104, 120, 82) > 0.5))       # sprinkles that the circle touches go as a whole
    heal(p, around | np.isin(lab, np.unique(lab[around & (lab > 0)])), 4000)

    def draw(d, k):
        for x, y, a, c in ((150, 66, 28, (250, 214, 72)), (197, 58, -14, (96, 178, 84)), (243, 72, 40, (244, 118, 70)), (128, 104, -58, (74, 154, 226)), (172, 98, 14, (150, 112, 214)), (214, 104, -38, (250, 214, 72)),
                           (262, 108, 70, (96, 178, 84)), (148, 138, 36, (244, 118, 70)), (196, 142, -20, (74, 154, 226)), (240, 142, 16, (150, 112, 214))):
            c0, s0 = math.cos(math.radians(a)), math.sin(math.radians(a))
            for l, w, col in ((14, 15, INK), (11.4, 9.5, c)):
                for t in np.linspace(-1, 1, 40):
                    ex, ey = x + t * c0 * (l - w / 2), y + t * s0 * (l - w / 2)
                    d.ellipse([(ex - w / 2) * k, (ey - w / 2) * k, (ex + w / 2) * k, (ey + w / 2) * k], fill=col)
    save("krapfen", 2, layer(p, draw))


def pretzel():
    """One piece below the icing was pink, too."""
    p = part("new_pretzel", 3)
    heal(p, ellipse(p.shape, 234, 200, 12, 17, -0.5) > 0.4, 500)
    h, s, v = hsv(p)
    w = polygon(p.shape, [(196, 205), (238, 176), (300, 246), (284, 276), (246, 268)]) * np.clip((v - 0.5) / 0.1, 0, 1) * (((h > 318) | (h < 14)).astype(np.float32))
    w = nd.gaussian_filter(w, 1.2)[..., None]
    f = np.clip(lum(p) / 168, 0.62, 1.16)[..., None]
    p[..., :3] = p[..., :3] * (1 - w) + np.clip(np.array([216, 148, 82], np.float32) * f, 0, 255) * w
    save("pretzel", 3, p)


def ladybirds():
    """Six legs, two feelers, two eyes: the red one had a third eye, the others lacked legs or a feeler. Now all are the red one in other colours."""
    p = part("new_ladybird", 0)
    heal(p, ellipse(p.shape, 58, 123, 11, 18) > 0.4, 900)
    save("ladybird", 0, p)
    save("ladybird", 1, dye(p, -26, 34, 49, 0.93, 1.14, 0.12))
    save("ladybird", 2, dye(p, -26, 34, 28, 0.94, 1.1, 0.12))
    save("ladybird", 3, dye(p, -26, 34, 334, 0.62, 1.1, 0.12))


def other_colours():
    """The first one of a row was right, the others were not. So they become the same thing in another colour."""
    w = part("wheelbarrow", 0)
    for v, to, s, l in ((1, 211, 0.92, 1.0), (2, 112, 0.74, 0.86), (3, 46, 0.96, 1.18)):
        save("wheelbarrow", v, dye(w, -28, 44, to, s, l, 0.46, 0.36))
    save("ladder", 0, dye(part("ladder", 1), -28, 30, 35, 0.6, 1.22, 0.4, 0.3))
    save("birdhouse", 0, dye(part("new_birdhouse", 1), 196, 256, 2, 1.24, 1.0, 0.3, 0.3))
    s = part("skis", 0)
    save("skis", 1, dye(s, -28, 40, 212, 0.86, 1.0, 0.5, 0.36))
    save("skis", 2, dye(s, -28, 40, 47, 0.95, 1.2, 0.5, 0.36))


def neighbours():
    """More of the same: one of a row was wrong, its neighbour was right."""
    save("ovenglove", 3, dye(part("ovenglove", 1), 185, 250, 47, 0.98, 1.5, 0.2, 0.2, 34))                  # a hen whose tail stuck out of the glove, and no thumb
    p = part("apple", 2)                                                                              # two stems: the left one goes
    p[..., 3] *= 1 - polygon(p.shape, [(98, -4), (134, -4), (149, 40), (148, 49.5), (120, 49.5), (98, 34)])
    p[..., 3] = np.maximum(p[..., 3], 255 * polygon(p.shape, [(120, 49), (150, 49), (150, 60), (120, 60)]))
    p[..., :3] = np.where((polygon(p.shape, [(122, 48.5), (147.5, 48.5), (145, 59), (122, 58.5)]) > 0.5)[..., None], np.median(p[51:56, 88:104, :3].reshape(-1, 3), 0), p[..., :3])
    y, x = np.mgrid[0:p.shape[0], 0:p.shape[1]]
    p[..., 3] = np.where((lum(p) > 150) & (y < 57) & (x > 118) & (x < 186), 0, p[..., 3])                 # bits of the old background
    save("apple", 2, p)
    save("train", 2, dye(part("train", 1), 188, 262, 112, 0.86, 0.96, 0.2, 0.22))                        # no cab, but two chimneys
    save("rocket", 3, dye(part("rocket", 1), 188, 238, 282, 0.86, 0.9, 0.2, 0.22))                       # a purple flame
    p = dye(part("rollingpin", 1), 190, 250, 40, 0.24, 1.22, 0.2, 0.3)                                    # one handle was brown, the other one cream
    h, s, v = hsv(part("rollingpin", 1))
    w = ((h > 12) & (h < 50) & (s > 0.12) & (s < 0.62)) * np.clip((v - 0.52) / 0.12, 0, 1)
    w = nd.gaussian_filter(w.astype(np.float32), 0.7)[..., None]
    dark = rgb(np.full_like(h, 21), np.clip(0.56 + s * 0.3, 0, 1), v * 0.46)
    p[..., :3] = p[..., :3] * (1 - w) + dark * w
    save("rollingpin", 3, p)


def flipflops():
    """The yellow pair had a flower on one shoe only. The other shoe gets the one of the pink pair, in orange."""
    p, f = part("new_flipflops", 2), part("new_flipflops", 0)
    (x0, y0), (x1, y1), r = (305, 167), (320, 168), 40                          # where it is, where it goes
    f = f[y0 - r:y0 + r, x0 - r:x0 + r]
    y, x = np.mgrid[-r:r, -r:r]
    lab, n = nd.label((lum(f) > 96) & (np.hypot(x, y) < r - 1))
    edge = np.unique(lab[(np.hypot(x, y) > r - 4) & (lab > 0)])
    m = nd.binary_opening((np.hypot(x, y) < r - 1) & ~np.isin(lab, edge), iterations=5)
    lab, n = nd.label(m)
    m = nd.binary_fill_holes(lab == lab[r, r])
    w = np.clip(nd.gaussian_filter(m.astype(np.float32), 0.9) * 1.6 - 0.3, 0, 1)[..., None]
    f = dye(f, 300, 360, 24, 1.4, 1.0, 0.2, 0.42)
    q = p[y1 - r:y1 + r, x1 - r:x1 + r]
    q[..., :3] = q[..., :3] * (1 - w) + f[..., :3] * w
    save("flipflops", 2, p)


def clover():
    """Four leaves. The picture AI always draws three (or five), so one good leaf is used four times."""
    p = part("keep_fix", 0)
    leaf = p.copy()
    leaf[..., 3] *= polygon(p.shape, [(178, 172), (158, 152), (122, 121), (98, 88), (90, 55), (95, 28), (113, 8), (140, -2), (160, 3), (178, 15), (196, 5), (216, -2), (242, 6), (260, 28), (261, 60), (248, 96), (224, 127), (198, 152)])
    stem = p.copy()
    stem[..., 3] *= polygon(p.shape, [(150, 214), (164, 200), (190, 200), (198, 214), (222, 330), (222, 380), (170, 380), (146, 300)])
    N = 460
    mid = (N // 2, 190)

    def put(img, turn, flip=False, down=0):
        im = Image.fromarray(img.clip(0, 255).astype(np.uint8), "RGBA")
        big = Image.new("RGBA", (N * 2, N * 2), INK + (0,))
        big.paste(im.resize((im.width * 2, im.height * 2), Image.LANCZOS), (N - 178 * 2, N - 165 * 2))
        if flip:
            big = big.transpose(Image.FLIP_LEFT_RIGHT)
        big = big.rotate(turn, Image.BICUBIC, center=(N, N), fillcolor=INK + (0,)).resize((N, N), Image.LANCZOS)
        out = Image.new("RGBA", (N, N), INK + (0,))
        out.paste(big, (mid[0] - N // 2, mid[1] - N // 2 + down))
        return out
    im = put(stem, 0, down=6)
    for turn, flip in ((135, True), (-135, False), (45, False), (-45, False)):
        im.alpha_composite(put(leaf, turn, flip))
    q = np.asarray(im).astype(np.float32).copy()
    w = ellipse(q.shape, mid[0], mid[1], 17, 17, 0, 9)
    q = paint(q, (94, 150, 70), w)
    save("g_clover", 0, q)


def watch():
    """It stopped at ten past four."""
    p = part("keep_fix", 1)
    cx, cy, r = 149.5, 250, 110
    paint(p, (226, 206, 178), ellipse(p.shape, cx, cy, r, r))
    paint(p, (252, 245, 228), ellipse(p.shape, cx, cy, r, r) * ellipse(p.shape, cx + 3, cy + 5, r, r, 0, 2.5))
    f = ImageFont.truetype(FONT, 27 * K)
    at = lambda a, l: (cx + math.sin(math.radians(a)) * l * r, cy - math.cos(math.radians(a)) * l * r)

    def draw(c, k):
        for n in range(1, 13):
            if n % 3 == 0:
                c.text(tuple(k * q for q in at(n * 30, 0.75)), str(n), font=f, fill=INK, anchor="mm")
            else:
                c.line([tuple(k * q for q in at(n * 30, 0.75)), tuple(k * q for q in at(n * 30, 0.88))], fill=INK, width=5 * k)
        hands(c, k, at, 4, 10, (0.46, 0.68), (11, 8), (9, (214, 158, 66)))
    save("l_watch", 0, layer(p, draw))


def medal():
    """Third place in the sack race."""
    p = part("keep_fix", 2)
    f = ImageFont.truetype(FONT, 118 * K)

    def draw(c, k):
        c.text((133 * k, 246 * k), "3", font=f, fill=(74, 38, 16), anchor="mm", stroke_width=5 * k, stroke_fill=(74, 38, 16))
        c.text((130 * k, 242 * k), "3", font=f, fill=(255, 214, 142), anchor="mm")
        c.text((131.5 * k, 243.5 * k), "3", font=f, fill=(226, 164, 88), anchor="mm")
    save("p_medal", 0, layer(p, draw))


def compass():
    """North, east, south and west instead of invented letters."""
    p = part("keep_p1", 2)
    cx, cy, rx, ry = 119.5, 185, 83, 70
    w = ellipse(p.shape, cx, cy, rx + 1, ry + 1)
    y = np.mgrid[0:p.shape[0], 0:p.shape[1]][0]
    t = np.clip((y - cy + ry) / (2 * ry), 0, 1)[..., None]
    p[..., :3] = p[..., :3] * (1 - w[..., None]) + (np.array([226, 214, 190], np.float32) * (1 - t) + np.array([255, 248, 226], np.float32) * t) * w[..., None]
    f = ImageFont.truetype(FONT, 24 * K)
    at = lambda a, l: (cx + math.sin(math.radians(a)) * l * rx, cy - math.cos(math.radians(a)) * l * ry)

    def draw(c, k):
        pt = lambda a, l: tuple(k * q for q in at(a, l))
        c.ellipse([k * q for q in (cx - rx, cy - ry, cx + rx, cy + ry)], outline=(120, 92, 70), width=2 * k)
        for a in range(0, 360, 15):
            if a % 90:
                c.line([pt(a, 0.86), pt(a, 0.95)], fill=(120, 92, 70), width=round((2.6 if a % 45 == 0 else 1.6) * k))
        for a in range(45, 360, 90):
            c.polygon([pt(a, 0.5), pt(a - 40, 0.12), (cx * k, cy * k), pt(a + 40, 0.12)], fill=(178, 170, 160))
        for a, s in ((0, "N"), (90, "E"), (180, "S"), (270, "W")):
            c.text(pt(a, 0.75 if a % 180 else 0.74), s, font=f, fill=(196, 44, 36) if s == "N" else INK, anchor="mm")
        for a, col, col2 in ((38, (222, 52, 42), (168, 30, 28)), (218, (84, 92, 108), (56, 62, 76))):
            c.polygon([pt(a, 0.66), pt(a - 62, 0.15), pt(a - 90, 0.12), pt(a + 90, 0.12), pt(a + 62, 0.15)], fill=INK)
            c.polygon([pt(a, 0.58), pt(a - 90, 0.085), (cx * k, cy * k)], fill=col)
            c.polygon([pt(a, 0.58), pt(a + 90, 0.085), (cx * k, cy * k)], fill=col2)
        for r, col in ((12, INK), (9.5, (214, 158, 66))):
            c.ellipse([k * q for q in (cx - r, cy - r, cx + r, cy + r)], fill=col)
        c.ellipse([k * q for q in (cx - 6, cy - 7, cx + 1, cy)], fill=(255, 226, 150))
    save("p_compass", 0, layer(p, draw))


def stickers():
    """Sun, boat, heart and star instead of strange faces."""
    p = part("keep_b2", 2)

    def disc(c, k, x, y, rx, ry, slope, colour, what):
        q = lambda i, j: ((x + i * rx) * k, (y + j * ry + i * rx * slope) * k)
        ring = lambda r, col: c.polygon([q(math.cos(a) * r, math.sin(a) * r) for a in np.linspace(0, 2 * math.pi, 90)], fill=col)
        ring(1.12, INK)
        ring(0.97, (255, 246, 224))
        ring(0.82, colour)
        white = (255, 250, 236)
        if what == "sun":
            for n in range(8):
                a = n * math.pi / 4
                c.polygon([q(math.cos(a) * 0.7, math.sin(a) * 0.7), q(math.cos(a - 0.3) * 0.42, math.sin(a - 0.3) * 0.42), q(math.cos(a + 0.3) * 0.42, math.sin(a + 0.3) * 0.42)], fill=white)
            c.polygon([q(math.cos(a) * 0.36, math.sin(a) * 0.36) for a in np.linspace(0, 2 * math.pi, 40)], fill=white)
        if what == "boat":
            c.polygon([q(-0.56, 0.18), q(0.56, 0.18), q(0.34, 0.5), q(-0.34, 0.5)], fill=white)
            c.polygon([q(-0.06, -0.62), q(-0.06, 0.06), q(-0.46, 0.06)], fill=white)
            c.polygon([q(0.06, -0.46), q(0.06, 0.06), q(0.4, 0.06)], fill=white)
        if what == "heart":
            c.polygon([q(0.034 * 16 * math.sin(a) ** 3, -0.034 * (13 * math.cos(a) - 5 * math.cos(2 * a) - 2 * math.cos(3 * a) - math.cos(4 * a)) - 0.02) for a in np.linspace(0, 2 * math.pi, 80)], fill=white)
        if what == "star":
            c.polygon([q(math.sin(n * math.pi / 5) * (0.62 if n % 2 == 0 else 0.27), -math.cos(n * math.pi / 5) * (0.62 if n % 2 == 0 else 0.27) + 0.03) for n in range(10)], fill=white)

    def draw(c, k):
        disc(c, k, 67, 157, 24, 26, 0.13, (246, 160, 48), "sun")
        disc(c, k, 120, 224, 27, 29, 0.13, (72, 146, 214), "boat")
        disc(c, k, 208, 209, 25, 27, 0.13, (98, 172, 82), "heart")
        disc(c, k, 339, 187, 18, 28, -0.36, (212, 62, 48), "star")
    save("b_suitcase", 0, layer(p, draw))


def blower():
    """Party blowers: a white mouthpiece, a striped paper tube, and its end is still rolled up."""
    N, M = 620, 420
    wide = lambda s, long: 64 - 22 * np.clip(s / long, 0, 1)
    way, a, x, y, step = [], math.radians(157), 508.0, 104.0, 0.5
    straight, r0, r1, turn, gone = 262, 104.0, 30.0, 0.0, 0.0
    while turn < math.radians(585):
        way.append((x, y, a))
        if gone < straight:
            a += math.radians(-9) * step / straight                             # it hangs down a little
        else:
            r = r0 + (r1 - r0) * turn / math.radians(585)
            a += step / r
            turn += step / r
        x += math.cos(a) * step
        y += math.sin(a) * step
        gone += step
    way = np.array(way)
    F = 3
    hit = np.ones((M * F, N * F), bool)
    ix, iy = (way[:, 0] * F).round().astype(int).clip(0, N * F - 1), (way[:, 1] * F).round().astype(int).clip(0, M * F - 1)
    number = np.zeros_like(hit, np.int32)
    hit[iy, ix] = False
    number[iy, ix] = np.arange(len(way))
    near = nd.distance_transform_edt(hit, return_distances=False, return_indices=True)
    n = number[near[0], near[1]]
    yy, xx = np.mgrid[0:M * F, 0:N * F] / F
    best, first = np.full(n.shape, 1e9), n.copy()                                 # the pixel grid is coarse: look a little further along the line
    for k in range(-26, 27):
        t = np.clip(first + k, 0, len(way) - 1)
        q = (xx - way[t, 0]) ** 2 + (yy - way[t, 1]) ** 2
        n, best = np.where(q < best, t, n), np.minimum(q, best)
    dist = np.sqrt(best) * F
    px, py, an = way[n, 0], way[n, 1], way[n, 2]
    side = (xx - px) * -np.sin(an) + (yy - py) * np.cos(an)                     # which side of the middle line, in points
    d, s = dist / F, n * step
    half = wide(s, len(way) * step) / 2
    light = (-np.sin(an) * -0.5 + np.cos(an) * -0.86) * side / half             # light comes from the upper left
    ahead = (n < 4) & ((xx - px) * -np.cos(an) + (yy - py) * -np.sin(an) > 1)     # nothing in front of its beginning
    for v, (one, two) in enumerate((((226, 48, 40), (255, 244, 226)), ((54, 120, 214), (252, 206, 58)), ((72, 168, 74), (255, 244, 226)), ((134, 70, 184), (255, 150, 196)))):
        stripe = ((s + side * 0.35) // 34 % 2)[..., None]
        col = np.array(one, np.float32) * (1 - stripe) + np.array(two, np.float32) * stripe
        col = col * (1 + 0.2 * np.clip(light, -1, 1))[..., None]
        shine = np.clip(1 - np.abs(light - 0.5) / 0.16, 0, 1) * 0.5
        col = col * (1 - shine[..., None]) + 255 * shine[..., None]
        ink = np.clip((d - half + 0.4) * 1.4, 0, 1)[..., None]
        col = col * (1 - ink) + np.array(INK, np.float32) * ink
        alpha = np.clip((half + 7 - d) * 1.4, 0, 1) * ~ahead
        im = Image.fromarray(np.dstack([col, alpha * 255]).clip(0, 255).astype(np.uint8), "RGBA")
        c = ImageDraw.Draw(im)
        q = lambda i, j: ((508 + i * math.cos(math.radians(-23)) - j * math.sin(math.radians(-23))) * F, (104 + i * math.sin(math.radians(-23)) + j * math.cos(math.radians(-23))) * F)
        c.polygon([q(-14, -41), q(20, -39), q(74, -23), q(92, -22), q(92, 22), q(74, 23), q(20, 39), q(-14, 41)], fill=INK)
        c.polygon([q(-7, -34), q(18, -32), q(74, -16), q(85, -15), q(85, 15), q(74, 16), q(18, 32), q(-7, 34)], fill=(255, 250, 238))
        c.polygon([q(-7, 6), q(18, 6), q(74, 3), q(85, 3), q(85, 15), q(74, 16), q(18, 32), q(-7, 34)], fill=(222, 208, 196))
        c.line([q(18, -32), q(18, 32)], fill=INK, width=4 * F)
        c.line([q(74, -16), q(74, 16)], fill=INK, width=4 * F)
        save("blower", v, b.scale(np.asarray(im), N, M))


def others():
    """Whole pictures from other sheets."""
    for name, v, sheet, q in (("slippers", 3, "new_slippers2", 2), ("s_ticket", 0, "keep_photo", 1), ("w_mouse", 0, "keep_fix", 3)):
        save(name, v, part(sheet, q))


def cupboard():
    """The new kitchen cupboard: the lower edge of its opening was only half drawn."""
    p = np.asarray(Image.open(os.path.join(b.RAW, "kitchen_cup_open.png")).convert("RGBA")).astype(np.float32).copy()
    paint(p, np.median(p[784:794, 260:360, :3].reshape(-1, 3), 0), nd.gaussian_filter(polygon(p.shape, [(200, 794), (392, 793), (416, 809), (188, 812)]), 0.7))
    layer(p, lambda d, k: d.line([(184 * k, 812 * k), (412 * k, 808 * k)], fill=(74, 38, 12), width=round(4.6 * k)))
    Image.fromarray(p[..., :3].clip(0, 255).round().astype(np.uint8)).save(os.path.join(b.RAW, "piece_kitchen_cup.png"))


def ending():
    """The last picture. The picture AI drew three green boots and a tail on both sides of him. So the hall was drawn without boots,
    and the two pairs from the garden stand in it. The green ones also hide the tail that is too much."""
    p = np.asarray(Image.open(os.path.join(b.RAW, "ending_empty.png")).convert("RGBA")).astype(np.float32).copy()
    paint(p, (118, 82, 62), nd.gaussian_filter(polygon(p.shape, [(262, 1030), (293, 1030), (297, 1051), (303, 1063), (311, 1078), (319, 1090), (316, 1095), (262, 1095)]), 0.8))
    heal(p, polygon(p.shape, [(741, 1172), (752, 1168), (766, 1236), (764, 1250), (752, 1250), (743, 1206)]) > 0.5)                      # a stray fringe beside the mat
    im = Image.fromarray(p.clip(0, 255).round().astype(np.uint8), "RGBA")
    for q, flip, wide, x, foot, tint in ((2, True, 268, 96, 1206, (0.80, 0.80, 0.74)), (0, False, 178, 648, 1226, (0.97, 0.9, 0.8))):
        a = part("boots", q)
        a[..., :3] *= np.array(tint, np.float32)
        boots = Image.fromarray(a.clip(0, 255).astype(np.uint8), "RGBA")
        boots = boots.transpose(Image.FLIP_LEFT_RIGHT) if flip else boots
        high = round(boots.height * wide / boots.width)
        boots = Image.fromarray(b.scale(np.asarray(boots), wide, high))
        shade = Image.new("RGBA", im.size, (0, 0, 0, 0))
        ImageDraw.Draw(shade).ellipse((x - 6, foot - high * 0.2, x + wide + 6, foot + 14), fill=(44, 20, 8, 150))
        im.alpha_composite(shade.filter(ImageFilter.GaussianBlur(9)))
        im.alpha_composite(boots, (x, foot - high))
    im.convert("RGB").save(os.path.join(b.RAW, "ending_right.png"))


ALL = {f.__name__: f for f in (dice, clock, apple, eggcup, speaker, holes, dollhouse, doughnuts, pretzel, ladybirds, other_colours, neighbours, flipflops, clover, watch, medal, compass, stickers, blower, others, cupboard, ending)}


if __name__ == "__main__":
    for name in sys.argv[1:] or ALL:
        ALL[name]()
    T = 250
    if not done:
        sys.exit()
    c = Image.new("RGB", (8 * T, -(-len(done) // 8) * T), (112, 142, 196))
    for k, (name, v, im) in enumerate(done):
        im = im.copy()
        im.thumbnail((T - 14, T - 28), Image.LANCZOS)
        c.paste(im, (k % 8 * T + (T - im.width) // 2, k // 8 * T + 20 + (T - 24 - im.height) // 2), im)
        ImageDraw.Draw(c).text((k % 8 * T + 4, k // 8 * T + 3), name + str(v), fill=(255, 255, 0))
    os.makedirs(os.path.join(b.RAW, "check"), exist_ok=True)
    c.save(os.path.join(b.RAW, "check", "fixed.png"))
    print(len(done), "pictures put right")
