"""BORROWED TIME — effects (claude/bitbox-rungun-style.md §5): explosions drawn as a sequence of boiling, shaded
fireballs (white flash → yellow core → orange → red → black smoke rising and thinning, embers), muzzle flashes,
bullets, hit sparks, shell casings, debris per material, smoke and dust puffs, ground fire, the pocket-watch pickup.
Fireballs are a few seeded blobs; each blob is lit from the upper left so the ball reads as a volume, not a disc."""
import math
import numpy as np
from PIL import Image
from kit import Sprite, M, hx, shift

FIRE = ['#fffef0', '#fff4a8', '#ffd848', '#ffa82a', '#f06a1e', '#c03a1c', '#7a1e1c']
SMOKE = ['#9a8ea0', '#766a80', '#56495e', '#3a3044', '#241c2c']
OUT_F = '#5a1414'
OUT_S = '#140e18'


def _img(a):
    return Image.fromarray(a, 'RGBA')


def explosion(size, frames, seed=1, rise=0.22):
    out = []
    rng = np.random.default_rng(seed)
    nb = 7
    blobs = [(rng.uniform(-.55, .55), rng.uniform(-.55, .25), rng.uniform(.38, .62), rng.uniform(0, 6.28), rng.uniform(0.6, 1.3)) for _ in range(nb)]
    embers = [(rng.uniform(-1, 1), rng.uniform(-1.2, -0.2), rng.uniform(0.5, 1.0)) for _ in range(10)]
    yy, xx = np.mgrid[0:size, 0:size].astype(np.float32)
    for f in range(frames):
        t = f / max(1, frames - 1)
        a = np.zeros((size, size, 4), np.uint8)
        cx, cy = size / 2, size * 0.62
        if f == 0:   # the white flash: a hard disc and a starburst
            r = size * 0.22
            m = np.hypot(xx - cx, yy - cy) < r
            for k in range(8):
                ang = k * math.pi / 4 + 0.2
                d = np.abs((xx - cx) * math.sin(ang) - (yy - cy) * math.cos(ang))
                along = (xx - cx) * math.cos(ang) + (yy - cy) * math.sin(ang)
                m |= (d < 1.0) & (along > 0) & (along < size * (0.42 if k % 2 else 0.3))
            a[m] = hx(FIRE[0]); out.append(_img(a)); continue
        grow = min(1, t * 3.2)
        R0 = size * 0.46 * (0.3 + 0.7 * grow)
        field = np.full((size, size), 9.0, np.float32)
        lit = np.zeros((size, size), np.float32)
        for bi, (bx, by, br, ph, sp) in enumerate(blobs):
            up = t * size * rise * sp * (1 + t)
            px = cx + bx * R0 * (0.85 + t * 0.5); py = cy + by * R0 * 0.85 - up
            # each puff dies on its own clock so the cloud breaks into separate rising puffs at the end
            life = 0.62 + 0.38 * ((bi * 0.37) % 1)
            fade = max(0.0, (t - life * 0.55) / (life * 0.45))
            rr = R0 * br * (1 + 0.18 * math.sin(ph + t * 7)) * max(0.0, 1 - fade * fade)
            if rr < 1.2:
                continue
            d = np.hypot(xx - px, yy - py) / rr
            closer = d < field
            l = 1 - np.hypot(xx - (px - rr * 0.38), yy - (py - rr * 0.42)) / (rr * 1.25)
            lit = np.where(closer, l, lit)
            field = np.minimum(field, d)
        inside = field < 1.0
        # how much of the ball has turned to smoke: from the outside in and from the top down
        sm_t = min(1.0, max(0.0, (t - 0.18) / 0.5))
        smoky = inside & ((field + (cy - yy) / size * 0.6 + 0.25) > (1.25 - sm_t * 1.4))
        fire = inside & ~smoky
        heat = min(1.0, t / 0.55)
        ramp = FIRE[min(2, int(heat * 3)):]
        v = (1 - field) * 0.75 + lit * 0.45 - heat * 0.3
        idx = np.clip(((1 - v) * (len(ramp) - 0.5)).astype(int), 0, len(ramp) - 1)
        for i, c in enumerate(ramp):
            a[fire & (idx == i)] = hx(c)
        sv = lit * 0.9 + (1 - field) * 0.15 - sm_t * 0.15
        sidx = np.clip(((1 - sv) * 4.2).astype(int), 0, 4)
        for i, c in enumerate(SMOKE):
            a[smoky & (sidx == i)] = hx(c)
        # the underside of the smoke glows from the fire below it (while it still burns)
        if fire.any():
            under = smoky & shift(fire, 0, -1)
            a[under] = hx(FIRE[5])
        edge = inside & ~(shift(inside, 1, 0) & shift(inside, -1, 0) & shift(inside, 0, 1) & shift(inside, 0, -1))
        a[edge & smoky] = hx(OUT_S)
        a[edge & fire] = hx(OUT_F)
        # embers flying out
        for (ex, ey, es) in embers:
            if t > 0.1 and t < 0.85:
                px = int(cx + ex * size * 0.5 * t * es * 1.6); py = int(cy + ey * size * 0.5 * t * es * 1.4 + t * t * size * 0.3)
                if 0 <= px < size and 0 <= py < size and a[py, px, 3] == 0:
                    a[py, px] = hx(FIRE[2] if t < 0.5 else FIRE[4])
        out.append(_img(a))
    return out


def flash(size, k):
    """muzzle flash pointing right; k = 0, 1, 2 (three shapes)"""
    S = Sprite(size * 2 + 2, size)
    cy = size / 2
    L = [1.4, 1.7, 1.1][k]
    pts = [(0, cy - 2), (size * 0.5, cy - size * 0.46), (size * 0.75, cy - 1.5), (size * L, cy), (size * 0.75, cy + 1.5), (size * 0.5, cy + size * 0.46), (0, cy + 2)]
    m1 = S.poly(pts)
    m2 = S.poly([(0, cy - 1.5), (size * 0.45, cy - size * 0.3), (size * (L - 0.3), cy), (size * 0.45, cy + size * 0.3), (0, cy + 1.5)])
    m3 = S.ell(size * 0.25, cy, size * 0.3, size * 0.24)
    a = np.zeros((S.h, S.w, 4), np.uint8)
    a[m1] = hx('#ff9a2a'); a[m2] = hx('#ffe060'); a[m3] = hx('#ffffff')
    if k == 1:   # side spikes
        for s in (-1, 1):
            m = S.line1([(size * 0.3, cy), (size * 0.55, cy + s * size * 0.6)])
            a[m] = hx('#ffd040')
    return _img(a)


def bullet(kind):
    if kind == 'rook':      # his revolver round: a hot white-yellow streak
        a = np.zeros((4, 14, 4), np.uint8)
        a[1:3, 0:14] = hx('#ffb030'); a[1:3, 4:14] = hx('#ffe878'); a[1, 8:13] = hx('#ffffff'); a[0, 9:12] = hx('#ff9a2a'); a[3, 9:12] = hx('#ff9a2a')
        return _img(a)
    if kind == 'enemy':     # the gang's slug: a fat red-orange ball you can read on any background
        S = Sprite(9, 9); a = np.zeros((9, 9, 4), np.uint8)
        a[S.ell(4.5, 4.5, 4, 4)] = hx('#5a0a10'); a[S.ell(4.5, 4.5, 3, 3)] = hx('#ff3a2a'); a[S.ell(4.5, 4.5, 2, 2)] = hx('#ffb080'); a[3:5, 3:5] = hx('#ffffff')
        return _img(a)
    if kind == 'pellet':
        a = np.zeros((5, 5, 4), np.uint8); S = Sprite(5, 5)
        a[S.ell(2.5, 2.5, 2.5, 2.5)] = hx('#5a1a0a'); a[S.ell(2.5, 2.5, 1.6, 1.6)] = hx('#ff7a2a'); a[2, 2] = hx('#fff0c0')
        return _img(a)
    if kind == 'bottle':
        S = Sprite(12, 10)
        S.part(S.ell(5, 6, 3, 3), M('#3a7a3a', gloss=0.9, top=6), bulge=0.6)
        S.part(S.rect(7, 4, 3, 2), M('#3a7a3a', gloss=0.9, top=6), bulge=0.3)
        S.finish()
        im = S.img(); a = np.array(im)
        a[2, 10] = hx('#fff2a0'); a[1, 10] = hx('#ffb030'); a[0, 11] = hx('#ff6a20'); a[3, 10] = hx('#ff8a20')
        return _img(a)
    if kind == 'heavy':    # the gunship's chin-gun round
        a = np.zeros((6, 12, 4), np.uint8)
        a[1:5, 0:12] = hx('#7a1010'); a[2:4, 1:11] = hx('#ff4a2a'); a[2:4, 6:11] = hx('#ffd0a0')
        return _img(a)
    if kind == 'rocket':
        S = Sprite(18, 8)
        S.part(S.poly([(2, 2.5), (12, 2.5), (17, 4), (12, 5.5), (2, 5.5)]), M('#6a6e7a', gloss=0.7, top=6), bulge=0.4)
        S.part(S.poly([(0, 0.5), (4, 2.5), (4, 5.5), (0, 7.5)]), M('#a01a22'), bulge=0.3)
        S.finish(); return S.img()


def spark(k):
    a = np.zeros((11, 11, 4), np.uint8)
    c = 5
    if k == 0:
        a[c, :] = hx('#ffd040'); a[:, c] = hx('#ffd040'); a[c - 1:c + 2, c - 1:c + 2] = hx('#ffffff')
    elif k == 1:
        for d in range(5):
            for (sx, sy) in ((1, 1), (-1, -1), (1, -1), (-1, 1)):
                a[c + sy * d, c + sx * d] = hx('#ff9a2a' if d > 2 else '#ffe060')
        a[c, c] = hx('#ffffff')
    elif k == 2:
        for (dx, dy) in ((0, -3), (3, 0), (0, 3), (-3, 0), (2, -2), (-2, 2)):
            a[c + dy, c + dx] = hx('#f06a1e')
        a[c, c] = hx('#ffd040')
    else:
        for (dx, dy) in ((0, -4), (4, 0), (0, 4), (-4, 0)):
            a[c + dy, c + dx] = hx('#c03a1c')
    return _img(a)


def casing(k):
    """a brass casing tumbling: 4 rotations"""
    a = np.zeros((6, 6, 4), np.uint8)
    shapes = [[(1, 2), (2, 2), (3, 2), (4, 2), (1, 3), (2, 3), (3, 3), (4, 3)],
              [(1, 1), (2, 2), (3, 3), (2, 1), (3, 2), (4, 3), (4, 4)],
              [(2, 1), (2, 2), (2, 3), (2, 4), (3, 1), (3, 2), (3, 3), (3, 4)],
              [(4, 1), (3, 2), (2, 3), (3, 1), (2, 2), (1, 3), (1, 4)]][k]
    for i, (x, y) in enumerate(shapes):
        a[y, x] = hx('#ffe080' if i < 2 else '#c8902a')
    return _img(a)


DEB = {
    'glass': ['#e8faff', '#9ad8f0', '#4a8aa8'],
    'brick': ['#d8785a', '#a8483a', '#5a2420'],
    'metal': ['#c8ccd8', '#7a8094', '#3a3e4c'],
    'wood': ['#d8a060', '#9a6030', '#4a2a18'],
    'paper': ['#fff8e8', '#d8ccb0', '#8a7a68'],
    'neon': ['#ffe0f0', '#ff4ab0', '#7a1050'],
    'car': ['#5a2a3a', '#3a1a28', '#1a0a14'],
}


def debris(kind, k):
    a = np.zeros((12, 12, 4), np.uint8)
    S = Sprite(12, 12)
    ang = k * math.pi / 4
    big = kind in ('brick', 'wood', 'car', 'metal')
    L = 4.5 if big else 3.2
    w = 2.2 if big else 1.2
    c, s = math.cos(ang), math.sin(ang)
    pts = [(6 + c * L - s * w, 6 + s * L + c * w), (6 + c * L + s * w, 6 + s * L - c * w), (6 - c * L + s * w, 6 - s * L - c * w), (6 - c * L - s * w, 6 - s * L + c * w)]
    m = S.poly(pts)
    if not m.any():
        m[6, 6] = True
    col = DEB[kind]
    a[m] = hx(col[1])
    hl = m & ~shift(m, 1, 1)
    a[hl] = hx(col[0])
    e = m & ~(shift(m, 1, 0) & shift(m, -1, 0) & shift(m, 0, 1) & shift(m, 0, -1))
    a[e & ~hl] = hx(col[2])
    return _img(a)


def puff(k, cols=SMOKE, size=16):
    """a smoke/dust puff growing and thinning: k 0..3"""
    a = np.zeros((size, size, 4), np.uint8)
    S = Sprite(size, size)
    r = size * (0.22 + k * 0.08)
    m = S.ell(size / 2, size / 2 + 1, r, r * 0.85) | S.ell(size / 2 - r * 0.6, size / 2 + r * 0.3, r * 0.6, r * 0.55) | S.ell(size / 2 + r * 0.6, size / 2 + r * 0.25, r * 0.55, r * 0.5)
    if k >= 2:
        hole = S.ell(size / 2 + 1, size / 2 + 2, r * (0.3 + 0.25 * (k - 2)), r * 0.3 * (k - 1))
        m &= ~hole
    hl = m & ~shift(m, 1, 1) & ~shift(m, 2, 2)
    a[m] = hx(cols[1]); a[m & ~shift(m, -1, -1)] = hx(cols[2]); a[hl] = hx(cols[0])
    e = m & ~(shift(m, 1, 0) & shift(m, -1, 0) & shift(m, 0, 1) & shift(m, 0, -1))
    a[e] = hx(cols[3])
    return _img(a)


DUST = ['#c8b0a8', '#9a8484', '#6a5a62', '#3e3240']


def flame(k):
    """burning ground (fire bottles): 6 frames of licking flames, 20×18"""
    a = np.zeros((18, 20, 4), np.uint8)
    rng = np.random.default_rng(40 + k)
    yy, xx = np.mgrid[0:18, 0:20]
    fld = np.full((18, 20), 9.0)
    for j in range(5):
        bx = 3 + j * 3.5 + math.sin(k * 1.1 + j) * 1.2
        h = 8 + 6 * abs(math.sin(k * 0.9 + j * 1.7))
        d = np.hypot((xx - bx) / 2.6, (yy - (17 - h * 0.5)) / (h * 0.55))
        fld = np.minimum(fld, d)
    ins = fld < 1
    a[ins] = hx(FIRE[4]); a[fld < 0.75] = hx(FIRE[3]); a[fld < 0.5] = hx(FIRE[2]); a[fld < 0.25] = hx(FIRE[1])
    e = ins & ~(shift(ins, 1, 0) & shift(ins, -1, 0) & shift(ins, 0, 1) & shift(ins, 0, -1))
    a[e] = hx(FIRE[5])
    return _img(a)


def watch(k):
    """the pocket-watch pickup (+TIME): spins in 6 frames, brass case with a cyan face"""
    S = Sprite(16, 18)
    sx = abs(math.cos(k * math.pi / 6))
    rx = max(1.2, 6.5 * sx)
    br = M('#e0aa3c', gloss=1.0, top=6)
    S.part(S.ell(8, 10, rx, 6.5), br, bulge=0.8)
    S.part(S.ell(8, 2.5, 1.8, 1.8) & ~S.ell(8, 2.5, 0.9, 0.9), br, bulge=0.2)
    S.part(S.rect(7, 3, 2, 1.5), br, bulge=0.2)
    if sx > 0.4:
        face = S.ell(8, 10, rx - 1.6, 4.9)
        for (y, x) in zip(*np.nonzero(face)):
            S.px(x, y, '#d8fcff' if (x + y) % 5 else '#8ae8f8')
        S.px(8, 7, '#16303e'); S.px(8, 8, '#16303e'); S.px(9, 10, '#16303e'); S.px(8, 10, '#a01a22')
    S.finish()
    return S.img()


def laser(k):
    """the sniper's aiming beam end-dot"""
    a = np.zeros((5, 5, 4), np.uint8)
    a[2, :] = hx('#ff3a3a'); a[:, 2] = hx('#ff3a3a'); a[2, 2] = hx('#ffffff')
    return _img(a)
