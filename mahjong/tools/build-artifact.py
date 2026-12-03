#!/usr/bin/env python3
"""Build a claude.ai Artifact bundle of 雀華 from mahjong/index.html.

  python3 mahjong/tools/build-artifact.py OUT_DIR

Writes OUT_DIR/index.html (the whole page; janka.html is the same without the document skeleton) plus the scripts, three.js, the tile sheets,
stylesheet and character images it references. Images are served from img/ instead of ../images/mahjong/.
Prints the {published path: source path} map for the Artifact `files` parameter as JSON.
"""
import json, os, re, shutil, sys, hashlib

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))   # mahjong/
ROOT = os.path.dirname(HERE)
out = os.path.abspath(sys.argv[1])
os.makedirs(out, exist_ok=True)

src = open(os.path.join(HERE, 'index.html'), encoding='utf-8').read()
head = re.search(r'<head>(.*?)</head>', src, re.S).group(1)
body = re.search(r'<body>(.*?)</body>', src, re.S).group(1)

title = re.search(r'<title>.*?</title>', head).group(0)
links = '\n'.join(re.findall(r'<link [^>]*(?:fonts\.googleapis|fonts\.gstatic|stylesheet)[^>]*>', head))
links = re.sub(r'href="app\.css\?v=\d+"', 'href="app.css"', links)

files = {}
# local scripts -> published next to the page
def local_script(m):
    name = m.group(1)
    files[name] = os.path.join(HERE, name)
    return f'<script src="{name}"></script>'
body = re.sub(r'<script src="([a-z0-9-]+\.js)\?v=\d+"></script>', local_script, body)
# three.js (r186 + the compatibility layer, 2026-11-14): the page loads it from ../atlas/vendor/ — in the bundle it sits next to the page
body = re.sub(r'<script>/\* three\.js.*?</script>', '<script src="three-r186.min.js"></script><script src="three-compat.js"></script>', body, flags=re.S)
for f in ('three-r186.min.js', 'three-compat.js'):
    files[f] = os.path.join(ROOT, 'atlas', 'vendor', f)
# ../shared/*.js -> shared-*.js next to the page; scripts that are not in the repository are dropped
def shared_script(m):
    name = 'shared-' + m.group(1)
    files[name] = os.path.join(ROOT, 'shared', m.group(1))
    return f'<script src="{name}"{m.group(2) or ""}></script>'
body = re.sub(r'<script src="\.\./shared/([a-z0-9]+\.js)\?v=\w+"( defer)?></script>', shared_script, body)
body = re.sub(r'<script src="img/tex/[^"]+"></script>\n?', '', body)
body = body.replace('href="../"', 'href="https://core-calmdust.github.io/aicoding/" target="_blank" rel="noopener"')
body = body.replace('<script src="app.js"></script>', '<script>window.JANKA_ASSETS = "img/";</script>\n<script src="atlas-index.js"></script>\n<script src="app.js"></script>')
files['app.css'] = os.path.join(HERE, 'app.css')

# character images (2026-12-04, ユーザー「キャラクター数はもっとはるかに増やす」): the Artifact holds at most 512 files, so the pictures go
# in as sheets — several characters per WebP, in the order of the roster (sisters side by side) — and app.js cuts out the one it needs
# (charImg). The sheets: full 3×2 (3240×3840), bust 4×4 (2400²), face 8×8 (2048²), outline 6×2 (2880×1706). index: atlas-index.js
from PIL import Image
import subprocess
chara = os.path.join(ROOT, 'images', 'mahjong', 'chara')
order = json.loads(subprocess.check_output(['node', '-e', "global.window=global; require('./chars.js'); process.stdout.write(JSON.stringify(MJChars.list.filter(c => c.art).map(c => c.id)))"], cwd=HERE))
SHEETS = {'full': ('', 1080, 1920, 3, 2, 88), 'bust': ('-bust', 600, 600, 4, 4, 86), 'face': ('-face', 256, 256, 8, 8, 88), 'sil': ('-sil', 480, 853, 6, 2, 90)}
adir = os.path.join(out, 'img', 'atlas'); os.makedirs(adir, exist_ok=True)
for f in os.listdir(adir): os.remove(os.path.join(adir, f))
idx = {'f': [], 'k': {}}
for kind, (suf, w, h, cols, rows, q) in SHEETS.items():
    ids = [i for i in order if os.path.isfile(os.path.join(chara, i + suf + '.webp'))]
    per = cols * rows
    for n in range(0, len(ids), per):
        grp = ids[n:n + per]; nr = (len(grp) + cols - 1) // cols
        hin = hashlib.sha256((kind + repr(SHEETS[kind])).encode() + b''.join(hashlib.sha256(open(os.path.join(chara, i + suf + '.webp'), 'rb').read()).digest() + i.encode() for i in grp)).hexdigest()[:16]
        cache = os.path.join(os.path.expanduser('~'), '.cache', 'janka-atlas', hin + '.webp')
        for j, i in enumerate(grp): idx['k'][i + '.' + kind] = [len(idx['f']), (j % cols) * w, (j // cols) * h, w, h]
        if os.path.isfile(cache):   # (the same pictures as last time: the sheet made then)
            hh = hashlib.sha256(open(cache, 'rb').read()).hexdigest()[:8]; final = f'{kind}-{n // per}-{hh}.webp'
            shutil.copyfile(cache, os.path.join(adir, final)); idx['f'].append(final); files[f'img/atlas/{final}'] = os.path.join(adir, final); continue
        sheet = Image.new('RGBA', (w * min(cols, len(grp)), h * nr), (0, 0, 0, 0))
        for j, i in enumerate(grp):
            im = Image.open(os.path.join(chara, i + suf + '.webp')).convert('RGBA')
            if im.size != (w, h): im = im.resize((w, h), Image.LANCZOS)
            sheet.paste(im, ((j % cols) * w, (j // cols) * h))
        name = f'{kind}-{n // per}.webp'
        if kind != 'sil': sheet = sheet.convert('RGB')
        # (named by content: a changed sheet gets a new name, so a browser never keeps an old one)
        sheet.save(os.path.join(adir, name), quality=q, method=6)
        hh = hashlib.sha256(open(os.path.join(adir, name), 'rb').read()).hexdigest()[:8]
        final = f'{kind}-{n // per}-{hh}.webp'; os.replace(os.path.join(adir, name), os.path.join(adir, final))
        os.makedirs(os.path.dirname(cache), exist_ok=True); shutil.copyfile(os.path.join(adir, final), cache)
        idx['f'].append(final); files[f'img/atlas/{final}'] = os.path.join(adir, final)
open(os.path.join(out, 'atlas-index.js'), 'w').write('window.JANKA_ATLAS = ' + json.dumps(idx, separators=(',', ':')) + ';\n')
files['atlas-index.js'] = os.path.join(out, 'atlas-index.js')

# the baked table textures (table3d.js reads them from JANKA_ASSETS + 'tex/')
tex = os.path.join(ROOT, 'images', 'mahjong', 'tex')
for f in sorted(os.listdir(tex)):
    if f.endswith('.webp'):
        files[f'img/tex/{f}'] = os.path.join(tex, f)
# the recorded sounds (app.js reads them from JANKA_ASSETS + 'snd/')
snd = os.path.join(ROOT, 'images', 'mahjong', 'snd')
for f in sorted(os.listdir(snd)):
    if f.endswith('.mp3'):
        files[f'img/snd/{f}'] = os.path.join(snd, f)

# the touch lines (touch.js loads touch/<family>.js next to the page; 2026-12-03: they were missing from the bundle)
for f in sorted(os.listdir(os.path.join(HERE, 'touch'))):
    if f.endswith('.js'):
        files[f'touch/{f}'] = os.path.join(HERE, 'touch', f)

# the tile sheets (tiles.js reads them from JANKA_ASSETS + 'tiles/' in the bundle)
for f in ('shanghai-glyphs.png', 'shanghai-art.png'):
    files[f'img/tiles/{f}'] = os.path.join(ROOT, 'atlas', 'img', f)

page = f"""{title}
<meta name="theme-color" content="#120d22">
{links}
<style>:root{{color-scheme:dark}} html,body{{background:#120d22;height:100%}}</style>
{body.strip()}
"""
# cache busting (2026-11-14: an update did not show — the bundle's scripts had no version, so the browser kept the old ones):
# every local script / stylesheet gets ?h=<the first 8 hex digits of its content's hash>
def _h(m):
    f = files.get(m.group(2))
    if not f or not os.path.isfile(f): return m.group(0)
    return m.group(1) + m.group(2) + '?h=' + hashlib.sha256(open(f, 'rb').read()).hexdigest()[:8] + m.group(3)
page = re.sub(r'((?:src|href)=")([A-Za-z0-9_.-]+\.(?:js|css))(")', _h, page)
open(os.path.join(out, 'janka.html'), 'w', encoding='utf-8').write(page)
# index.html: the same page as a whole document (what the Artifact serves)
open(os.path.join(out, 'index.html'), 'w', encoding='utf-8').write('<!DOCTYPE html>\n<html lang="ja">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1">\n'
    + page.split('<div', 1)[0] + '</head>\n<body>\n<div' + page.split('<div', 1)[1] + '\n</body>\n</html>\n')

# copy everything into OUT_DIR so the publish sources sit under one root
fmap = {}
for pub, srcp in files.items():
    dst = os.path.join(out, pub)
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    if os.path.abspath(srcp) != os.path.abspath(dst): shutil.copyfile(srcp, dst)
    fmap[pub] = pub
print(json.dumps(fmap, ensure_ascii=False))
