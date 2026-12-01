#!/usr/bin/env python3
"""Contact sheet of the ink frames (tools/inkjourney.js): one row per stage (× board theme); the line at 0 / 25 / 50 / 75 / 100 %
with a chip of the line's colour read from the board, then a turn, the glide, Undo, the reload and the clear.
python3 hitofude/tools/sheet.py dir [out.png]  (default dir/overview.png)"""
import sys, os, json
from PIL import Image, ImageDraw
d = sys.argv[1]; out = sys.argv[2] if len(sys.argv) > 2 else os.path.join(d, 'overview.png')
res = json.load(open(os.path.join(d, 'result.json'))) if os.path.exists(os.path.join(d, 'result.json')) else {}
tags = [('p000', '0%', 0), ('p025', '25%', 25), ('p050', '50%', 50), ('p075', '75%', 75), ('p100', '100%', 100),
        ('turn1', 'turn 1', None), ('glide', 'glide', None), ('p050-undo2', 'undo x2', None), ('p050-restored', 'reload', None), ('clear450', 'clear', None)]
ids = sorted({f.rsplit('-', 1)[0] for f in os.listdir(d) if f.endswith('-p000.png')}, key=lambda s: [int(x) if x.isdigit() else x for x in s.replace('-', ' ').split()])
w, h, chip = 195, 300, 26
S = Image.new('RGB', (w * len(tags) + 110, (h + chip) * len(ids) + 30), 'white'); g = ImageDraw.Draw(S)
for j, (_, label, _) in enumerate(tags): g.text((110 + j * w + 6, 8), label, fill='black')
for i, id_ in enumerate(ids):
    y0 = 30 + i * (h + chip); g.text((6, y0 + h // 2), id_, fill='black')
    r = res.get(id_, {})
    if r: g.text((6, y0 + h // 2 + 16), f"{r.get('n', '?')} lines", fill='gray')
    for j, (tg, _, mk) in enumerate(tags):
        f = os.path.join(d, f'{id_}-{tg}.png')
        if os.path.exists(f): S.paste(Image.open(f).convert('RGB').resize((w, h)), (110 + j * w, y0))
        c = (r.get('marks') or {}).get(str(mk)) if mk is not None else None
        if c:
            g.rectangle([110 + j * w + 4, y0 + h + 3, 110 + j * w + w - 4, y0 + h + chip - 3], fill=tuple(int(v) for v in c))
            g.text((110 + j * w + 8, y0 + h + 7), 'rgb(%d,%d,%d)' % tuple(c), fill='white' if sum(c) < 420 else 'black')
S.save(out); print(out)
