"""Writes sw.js, the part that keeps the game on the phone. Run it before every push:  python tools_make_sw.py"""
import glob, hashlib, json, os

ROOT = os.path.dirname(os.path.abspath(__file__))
os.chdir(ROOT)
code = ['index.html', 'manifest.webmanifest', 'assets/sprites.json'] + sorted(glob.glob('css/*.css') + glob.glob('js/**/*.js', recursive=True))
media = sorted(p for p in glob.glob('assets/**/*.*', recursive=True) if not p.endswith('.json') and 'share.' not in p and 'splash' not in p)
code, media = ([p.replace(os.sep, '/') for p in x] for x in (code, media))


def data(p):
    raw = open(p, 'rb').read()
    return raw if p in media else raw.replace(b'\r\n', b'\n')        # Windows line ends must not change the version


prints = {'./' + p: hashlib.sha256(data(p)).hexdigest()[:8] for p in media}
h = hashlib.sha256()
for p in code + ['sw.template.js']:
    h.update(p.encode() + data(p))
h.update(json.dumps(prints).encode())
version = h.hexdigest()[:10]
out = open('sw.template.js', encoding='utf-8').read()
out = out.replace('__CODE_VERSION__', version)
out = out.replace('__CODE__', json.dumps(['./' + p for p in code], indent=1)).replace('__MEDIA__', json.dumps(prints, indent=1))
open('sw.js', 'w', encoding='utf-8', newline='\n').write(out)
size = sum(os.path.getsize(p) for p in media + code)
print(f'sw.js {version}: {len(code)} code files, {len(media)} pictures, {size / 1e6:.1f} MB for the phone')
