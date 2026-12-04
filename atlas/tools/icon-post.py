#!/usr/bin/env python3
"""Post-process for the portal's game icons (images/atlas/<id>.webp, 320×320).
Input: the 640px (or larger) PNG that atlas/tools/icons.html renders (window.SHOT).
Usage: python3 atlas/tools/icon-post.py shot.png images/atlas/<id>.webp

Position rule (fixed 2026-11-07, keep it for every new icon):
  1. crop to the content and contain-fit into 320×320
  2. the solid plinth scaled to 298 px corner to corner (2026-12-04: the size almost every icon already had), its widest row (the left / right corners) at y = 204 (with PW=0: scaled down around that row only if the top would clip)
  3. the solid plinth (alpha > 200, not the soft floor shadow) centred across: its left and right corners equally far from the edges
  4. the floor shadow's tail past the right edge fades out over the last 14 px (never a hard cut)
The plinth itself must be the true square (icons3d.js rbox(..., true)) so the board face sits in the middle of it."""
import sys
import numpy as np
from PIL import Image

def post(src, S=320, Y=204, fade=14, PW=298):
    im = Image.open(src).convert('RGBA'); a = np.array(im)[:, :, 3]
    ys, xs = np.where(a > 8); im = im.crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))
    w, h = im.size; k = S / max(w, h); im = im.resize((round(w * k), round(h * k)), Image.LANCZOS); w, h = im.size
    wr = int(np.argmax((np.array(im)[:, :, 3] > 8).sum(1)))
    # (2026-12-04) the solid plinth's corners exactly PW px apart: a tall piece or a long floor shadow made contain-fit shrink some
    # icons (golf 295, others 299–300 against the usual 298) — scale so the plinth is the same size in every icon
    # (measured again after each resize: the anti-aliased corners do not scale exactly, so up to 8 passes from the fitted picture)
    base, kk = im, 1.0
    for _ in range(8 if PW else 0):
        A0 = np.array(im)[:, :, 3] > 200; r0 = int(np.argmax(A0.sum(1))); c0 = np.where(A0[r0])[0]; pw = c0.max() - c0.min() + 1
        if pw == PW: break
        kk *= PW / pw; im = base.resize((round(base.size[0] * kk), round(base.size[1] * kk)), Image.LANCZOS)
    if PW:   # (no exact hit: step the scale finely until the corners are PW apart)
        A0 = np.array(im)[:, :, 3] > 200; r0 = int(np.argmax(A0.sum(1))); c0 = np.where(A0[r0])[0]; pw = c0.max() - c0.min() + 1
        for j in range(1, 40):
            if pw == PW: break
            k4 = kk * (1 + .0008 * j * (1 if pw < PW else -1)); t = base.resize((round(base.size[0] * k4), round(base.size[1] * k4)), Image.LANCZOS)
            A0 = np.array(t)[:, :, 3] > 200; r0 = int(np.argmax(A0.sum(1))); c0 = np.where(A0[r0])[0]
            if c0.max() - c0.min() + 1 == PW: im = t; pw = PW
    w, h = im.size; wr = int(np.argmax((np.array(im)[:, :, 3] > 8).sum(1)))
    if wr > Y and not PW: k2 = Y / wr; im = im.resize((round(w * k2), round(h * k2)), Image.LANCZOS); w, h = im.size; wr = round(wr * k2)
    # placed by the plinth's corners (not by the picture's box, which also holds the floor shadow on the right: a picture wider than S
    # placed by its box lost the plinth's left corner column)
    A1 = np.array(im)[:, :, 3] > 200; r1 = int(np.argmax(A1.sum(1))); c1 = np.where(A1[r1])[0]; x0 = int(np.floor(S / 2 - (c1.min() + c1.max() + 1) / 2 + .5))
    out = Image.new('RGBA', (S, S)); out.alpha_composite(im.crop((max(0, -x0), 0, w, h)), (max(0, x0), Y - wr))
    A = np.array(out)[:, :, 3]; rr = int(np.argmax((A > 200).sum(1))); cols = np.where(A[rr] > 200)[0]; dx = int(np.floor(S / 2 - (cols.min() + cols.max() + 1) / 2 + .5))
    big = Image.new('RGBA', (S + 2 * abs(dx) + 2, S)); big.alpha_composite(out, (abs(dx) + 1 + dx, 0))
    o = np.array(big.crop((abs(dx) + 1, 0, abs(dx) + 1 + S, S))).astype(float); solid = o[:, :, 3] > 200
    for y in range(S):
        c = np.where(solid[y])[0]; br = c.max() if len(c) else -1
        for k in range(fade):
            x = S - 1 - k
            if x > br + 1: o[y, x, 3] *= (k + .5) / fade
    return Image.fromarray(o.clip(0, 255).astype(np.uint8))

if __name__ == '__main__':
    post(sys.argv[1]).save(sys.argv[2], 'WEBP', quality=90, method=6)
