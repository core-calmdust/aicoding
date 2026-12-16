# GHOST TRAIN (PC Engine): the set pieces a ride passes (the browser's scenery.js, claude/bitbox-ghost-spec.md §14.1),
# laid into the world as patches of its map (like the station: tools/station.py). The browser crosses each piece at its
# own parallax; here, as all the scenery, it moves with the track: it stands where the browser shows it when the cart is
# at `at` of the run (square in the middle of the view; the camera at the bottom of the world, as world.py places the
# strips). A 'far' piece goes between the far strip and the mid one, a 'mid' one (the rooms) over both; the fog band at
# its foot (build/art/sc_*.png has it, FE px past each side) is blended over what is behind.
# Its tiles are the stage's own set beside the world's (map words with bit 11 and the bank in bits 8-10, from the
# stage's first piece bank: cells.s), in the world's palettes (world.py works its colours in with the world's).
import json, os
import numpy as np
from PIL import Image
from pcetile import q9

B = os.path.join(os.path.dirname(__file__), '../build')
XOFF = 640                                   # the world's x = the course's x + 640 (main.c XOFF)

def lin(k):
    """colour keys -> RGB 0..255 floats"""
    k = np.asarray(k)
    return np.stack([(k >> 6) & 7, (k >> 3) & 7, k & 7], -1).astype(np.float64) * 255 / 7

def keys(rgb):
    q = q9(np.clip(np.round(rgb), 0, 255).astype(np.int32))
    return q[..., 0] * 64 + q[..., 1] * 8 + q[..., 2]

BAYER = (np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) + 0.5) / 16
def keys_dither(rgb):
    """colour keys with a 4 × 4 ordered dither between the two 3-bit levels each channel falls between (the fog: the
    PC Engine's 512 colours are too coarse for its soft steps)"""
    h, w = rgb.shape[:2]
    t = np.tile(BAYER, (h // 4 + 1, w // 4 + 1))[:h, :w][..., None]
    q = np.clip(np.floor(np.clip(rgb, 0, 255) * 7 / 255 + t), 0, 7).astype(np.int32)
    return q[..., 0] * 64 + q[..., 1] * 8 + q[..., 2]

def over(top, a, base):
    a = a[..., None]
    return top * a + base * (1 - a)

def patches(n, img, back, sky_key, far, mid, c, H):
    """stage n's pieces over the world picture img (640-periodic colour keys, -1 the backdrop; back: each row's
    backdrop key; sky_key(y, x): the sky's colour there; far, mid: the strips as world-row RGBA arrays, 640 wide).
    Returns [{'c0', 'r0', 'k'}]: each patch's first world column (absolute) and row, and its colour keys."""
    J = json.load(open(f'{B}/art/scenery.json'))
    if n >= len(J['stages']): return []          # (the tutorial's tall lesson, w22: no pieces)
    st = J['stages'][n]; th = st['theme']
    if th not in J['themes']: return []
    T = J['themes'][th]; FE = J['fe']; run = st['run']; WH = img.shape[0]
    out = []
    for i, it in enumerate(T['items']):
        pic = np.array(Image.open(f'{B}/art/sc_{th}_{i}.png').convert('RGBA')).astype(np.float64)
        ph, pw = pic.shape[:2]
        # where the browser shows it with the cart at `at`: its left (with the fog's ends) and top, in world px
        X = round(it['at'] * run - 60 + 160 - it['w'] / 2 - FE) + XOFF
        Y = round(it['dy'] - it['h'] + c * (1 - it['p']))
        c0, r0 = X // 8, max(0, Y // 8)
        c1, r1 = (X + pw + 7) // 8, min(WH // 8, (Y + ph + 7) // 8)
        x0, y0 = c0 * 8, r0 * 8
        w8, h8 = (c1 - c0) * 8, (r1 - r0) * 8
        xs = (np.arange(w8) + x0) % 640
        base = img[y0:y0 + h8][:, xs]
        # the piece on the patch's grid
        P = np.zeros((h8, w8, 4))
        sy0, sx0 = max(0, y0 - Y), 0
        dy0, dx0 = max(0, Y - y0), X - x0
        hh = min(ph - sy0, h8 - dy0)
        P[dy0:dy0 + hh, dx0:dx0 + pw] = pic[sy0:sy0 + hh]
        nf = np.array(Image.open(f'{B}/art/sc_{th}_{i}_nf.png').convert('RGBA')).astype(np.float64)
        F = np.zeros((h8, w8), bool)                 # the fog's pixels (dithered)
        F[dy0:dy0 + hh, dx0:dx0 + pw] = (np.abs(pic - nf).sum(2) > 0)[sy0:sy0 + hh]
        pa = P[..., 3] / 255
        # what is behind it: the sky, the far strip; then (a 'far' piece) the mid strip over it
        rows = np.arange(y0, y0 + h8)
        sky = lin(np.array([[sky_key(y, x) for x in xs] for y in rows]))
        fa = far[y0:y0 + h8][:, xs]; ma = mid[y0:y0 + h8][:, xs]
        if T['layer'] == 'far':
            b = np.where((fa[..., 3] > 0)[..., None], fa[..., :3], sky)
            rgb = over(P[..., :3], pa, b)
            rgb = over(ma[..., :3], ma[..., 3] / 255, rgb)
            F &= ma[..., 3] == 0
        else:
            b = np.where(base[..., None] >= 0, lin(np.maximum(base, 0)), sky)
            rgb = over(P[..., :3], pa, b)
        k = np.where(pa > 0, np.where(F, keys_dither(rgb), keys(rgb)), base)
        out.append({'c0': c0, 'r0': r0, 'k': k.astype(np.int32)})
    return out
