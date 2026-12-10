#!/usr/bin/env python3
"""Phone copies of the 3D boards' top pictures: 3d-<look>-{c,n,r}.webp (2048) -> 3d-<look>-{c,n,r}-h.webp (1024).
Phones lay the field out on 1024 canvases, so they load these (models/tafl.js picsOf). Run after gen_tafl3d.py.
  python3 tafl/tools/half_tafl3d.py [look ...]"""
import os, sys
import numpy as np
from PIL import Image
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'img')
LOOKS = sys.argv[1:] or ['royal', 'mono', 'sami', 'oseberg', 'amber']
for look in LOOKS:
    for k, q in (('c', 90), ('n', 82), ('r', 90)):
        im = Image.open(os.path.join(D, f'3d-{look}-{k}.webp')).convert('RGB')
        h = im.resize((im.width // 2, im.height // 2), Image.LANCZOS)
        if k == 'n':   # (averaged normals come out short: put them back to unit length)
            a = np.asarray(h, np.float32) / 127.5 - 1
            a /= np.maximum(np.linalg.norm(a, axis=2, keepdims=True), 1e-6)
            h = Image.fromarray(np.clip((a + 1) * 127.5 + .5, 0, 255).astype(np.uint8))
        h.save(os.path.join(D, f'3d-{look}-{k}-h.webp'), quality=q, method=6)
        print(look, k, os.path.getsize(os.path.join(D, f'3d-{look}-{k}-h.webp')))
