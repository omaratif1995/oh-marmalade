"""Puts several test pictures side by side: python sheet.py out.png name name ... (from art/raw/shots)"""
import sys
from PIL import Image
out, names = sys.argv[1], sys.argv[2:]
o = Image.new("RGB", (len(names) * 400, 852), "white")
for i, n in enumerate(names):
    o.paste(Image.open("art/raw/shots/%s.png" % n).convert("RGB").resize((393, 852), Image.LANCZOS), (i * 400, 0))
o.save(out)
