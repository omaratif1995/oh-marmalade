"""Corrects by hand what the picture AI got wrong. Every picture was looked at closely; these were worth saving.

  <ComfyUI python> -s art/tools/fix_details.py [one_tail] [bowl] [good_intentions]          run it after drawing and before build_ui.py
"""
import os, shutil, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy import ndimage as nd

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import build_sprites as b

ROOT, RAW = b.ROOT, b.RAW


def one_tail(name, seed):
    """Two tails: takes away the one that contains the point seed (x, y), and leaves the outline of the body behind it whole."""
    rgb = np.asarray(Image.open(os.path.join(RAW, name + ".png")).convert("RGB")).astype(np.float32)
    path = os.path.join(RAW, name + ".mask.png")
    first = path.replace(".mask.png", ".first.png")
    if not os.path.exists(first):
        Image.open(path).save(first)
    a = np.array(Image.open(first).convert("L"))
    dark = (rgb @ np.array([0.3, 0.59, 0.11]) < 58)
    lab, n = nd.label(~dark & (a > 128))
    k = lab[seed[1], seed[0]]
    if not k:
        raise SystemExit("%s: the point %s lies on a line" % (name, seed))
    tail = lab == k
    size = nd.sum(np.ones_like(lab), lab, range(1, n + 1))
    body = np.isin(lab, 1 + np.nonzero(size > 1500)[0]) & ~tail
    near_body = nd.distance_transform_edt(~body)
    near_tail = nd.distance_transform_edt(~tail)
    gone = (near_tail < 16) & (near_body > 9.5)
    out = np.where(gone, 0, a).astype(np.uint8)
    Image.fromarray(out).save(path)
    print(name, "tail of", int(tail.sum()), "points removed")


def bowl():
    """The bowl on the first page: full of fish, cut out of the eating picture along its dark outline."""
    im = Image.open(os.path.join(RAW, 'cat_eat.png')).convert('RGB')
    o = (150 - 560, 560)                                                     # display place -> place in the picture
    pts = [(702, 182), (712, 153), (732, 133), (764, 117), (803, 106), (814, 98), (836, 90), (856, 96), (862, 104), (880, 88), (902, 78), (921, 73), (942, 78), (952, 90), (972, 95),
           (1003, 99), (1050, 109), (1087, 126), (1110, 147), (1125, 171), (1137, 220), (1149, 260), (1160, 293), (1162, 312), (1149, 332), (1120, 353), (1071, 373), (1010, 386), (930, 393), (860, 389), (788, 375), (727, 355), (686, 329), (670, 307), (668, 289), (677, 260), (690, 224)]
    poly = [((x + o[0]), (y + o[1])) for x, y in pts]
    m = Image.new('L', im.size, 0); ImageDraw.Draw(m).polygon(poly, fill=255)
    inside = np.asarray(m) > 0
    rgb = np.asarray(im).astype(np.float32); lum = rgb @ np.array([0.3, 0.59, 0.11])
    dark = nd.binary_dilation(lum < 96, iterations=1)
    band = inside & (nd.distance_transform_edt(inside) < 15)                 # only close to the edge anything may be taken away
    grow = ~inside
    for _ in range(16):
        grow = grow | (nd.binary_dilation(grow) & band & ~dark)
    a = nd.binary_opening(~grow, iterations=2)
    lab, n = nd.label(a); size = nd.sum(a, lab, range(1, n + 1)); a = nd.binary_fill_holes(lab == 1 + int(np.argmax(size)))
    soft = np.clip((nd.gaussian_filter(a.astype(np.float32), 2.4) - 0.46) / 0.26, 0, 1)
    near = nd.distance_transform_edt(~(soft > 0.97), return_distances=False, return_indices=True)
    clean = np.asarray(im)[near[0], near[1]]
    edge = nd.distance_transform_edt(soft > 0.5); ring = np.clip((6.4 - edge) / 1.6, 0, 1)[..., None] * (soft > 0.3)[..., None]
    clean = (clean * (1 - ring) + np.array([70, 32, 14]) * ring).round().astype(np.uint8)            # one even dark line all around
    ys, xs = np.nonzero(soft > 0.02)
    cut = np.dstack([clean, (soft * 255).round().astype(np.uint8)])[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
    k = 300 / cut.shape[1]
    bowl = Image.fromarray(b.scale(cut, 300, round(cut.shape[0] * k)))
    bowl.save(os.path.join(ROOT, 'assets', 'ui', 'bowl.webp'), quality=88, method=6, alpha_quality=92)


def good_intentions():
    """His list of good intentions, with real words instead of scribbles."""
    if not os.path.exists(os.path.join(RAW, 'keep_s_first.png')): shutil.copy2(os.path.join(RAW, 'keep_s.png'), os.path.join(RAW, 'keep_s_first.png'))
    p = Image.open(os.path.join(RAW, 'keep_s_first.png')).convert('RGB')
    q = np.asarray(p).astype(np.float32).copy()
    x0, y0, x1, y1 = 622, 196, 830, 354
    box = q[y0:y1, x0:x1]; paper = np.median(q[180:196, 640:810].reshape(-1, 3), 0)
    low = np.median(q[356:366, 640:700].reshape(-1, 3), 0)
    t = np.linspace(0, 1, y1 - y0)[:, None, None]; plain = paper * (1 - t) + low * t
    w = np.zeros((y1 - y0, x1 - x0), np.float32); w[3:-2, 3:-3] = 1; w = nd.gaussian_filter(w, 1)[..., None]
    q[y0:y1, x0:x1] = box * (1 - w) + plain * w
    p = Image.fromarray(q.clip(0, 255).round().astype(np.uint8))
    layer = Image.new('RGBA', (240 * 4, 170 * 4), (0, 0, 0, 0)); d = ImageDraw.Draw(layer)
    f = ImageFont.truetype(r'C:\Windows\Fonts\segoeprb.ttf', 27 * 4)
    for i, words in enumerate(('1. Eat more', '2. Sleep more', '3. Sorry: never')): d.text((10, i * 47 * 4), words, font=f, fill=(62, 34, 18, 255))
    layer = layer.rotate(0.8, Image.BICUBIC).resize((240, 170), Image.LANCZOS)
    p.paste(layer, (622, 192), layer)
    p.save(os.path.join(RAW, 'keep_s.png'))


if __name__ == "__main__":
    what = sys.argv[1:] or ["one_tail", "bowl", "good_intentions"]
    if "one_tail" in what:
        one_tail("cat_wave", (800, 860))
        one_tail("cat_scratch", (800, 860))
    if "bowl" in what:
        bowl()
    if "good_intentions" in what:
        good_intentions()
