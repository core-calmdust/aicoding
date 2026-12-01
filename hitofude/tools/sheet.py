#!/usr/bin/env python3
"""Contact sheet of the ink-journey frames: one row per theme. python3 hitofude/tools/sheet.py dir [out.png]"""
import sys, os
from PIL import Image, ImageDraw
d = sys.argv[1]; out = sys.argv[2] if len(sys.argv) > 2 else os.path.join(d, 'sheet.png')
tags = ['p00', 'turn1', 'p25', 'p50', 'p50-half', 'p50-rewound', 'turn2', 'p75', 'turn3', 'p95', 'clear300', 'clear1300']
themes = [t for t in ['leaf', 'sakura', 'ocean', 'sumi', 'citrus', 'night'] if os.path.exists(os.path.join(d, t + '-p00.png'))]
w, h = 260, 400
S = Image.new('RGB', (w * len(tags) + 90, h * len(themes) + 30), 'white'); g = ImageDraw.Draw(S)
for j, tg in enumerate(tags): g.text((90 + j * w + 6, 8), tg, fill='black')
for i, th in enumerate(themes):
    g.text((6, 30 + i * h + h // 2), th, fill='black')
    for j, tg in enumerate(tags):
        f = os.path.join(d, f'{th}-{tg}.png')
        if os.path.exists(f): S.paste(Image.open(f).convert('RGB').resize((w, h)), (90 + j * w, 30 + i * h))
S.save(out); print(out)
