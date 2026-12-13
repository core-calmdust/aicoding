"""ZERO LINE (from HANDS UP!'s fx.py) — effects: muzzle flashes, bullets, explosions (fireball → smoke), sparks, debris, pickups.
Explosions are painted from a few seeded blobs per frame with a hot core cooling outward to soot (a fixed ramp),
so they boil rather than just grow."""
import math
import numpy as np
from PIL import Image
from pix import Layer, R, hx

FIRE = ['#fffbe6', '#fff0a0', '#ffd23f', '#ff9a1d', '#e8501c', '#a8261c', '#5a1a20']
SMOKE = ['#d8d0d8', '#a89aa8', '#786a80', '#4e4258', '#2e2638']


def _ramp_paint(L, field, ramp, cuts):
    for i, c in enumerate(ramp):
        lo = cuts[i + 1] if i + 1 < len(cuts) else -1e9
        m = (field <= cuts[i]) & (field > lo)
        L.put(m, c)


def explosion(size, frames, seed=1):
    out = []
    rng = np.random.default_rng(seed)
    blobs = [(rng.uniform(-.5, .5), rng.uniform(-.6, .2), rng.uniform(.35, .65), rng.uniform(0, 6.28)) for _ in range(7)]
    for f in range(frames):
        t = f / (frames - 1)
        L = Layer(size, size)
        yy, xx = np.mgrid[0:size, 0:size].astype(np.float32)
        cx, cy = size / 2, size * 0.58
        R0 = size * 0.48 * (0.35 + 0.65 * min(1, t * 2.2))
        field = np.full((size, size), 9.0, np.float32)
        for (bx, by, br, ph) in blobs:
            rise = t * size * 0.18
            px = cx + bx * R0 * 0.9; py = cy + by * R0 * 0.9 - rise
            rr = R0 * br * (1 + 0.15 * math.sin(ph + t * 6))
            d = np.hypot(xx - px, yy - py) / max(1, rr)
            field = np.minimum(field, d)
        noise = rng.random((size, size)).astype(np.float32) * 0.18
        field = field + noise
        if t < 0.55:
            heat = t / 0.55
            cuts = [0.15 + heat * 0.0, 0.32, 0.5, 0.66, 0.8, 0.9, 1.0]
            ramp = FIRE[int(heat * 2):] + []
            ramp = FIRE[min(2, int(heat * 3)):]
            cuts = [1.0 - k * (1.0 / len(ramp)) for k in range(len(ramp))][::-1]
            # paint from the outside in
            order = list(zip(cuts[::-1], ramp[::-1]))
            for c, col in order:
                L.put(field <= c, col)
        else:
            k = (t - 0.55) / 0.45
            ramp = SMOKE[int(k * 2):]
            hole = field < k * 0.9   # smoke thins from the middle
            for i, col in enumerate(ramp[::-1]):
                c = 1.0 - i * (1.0 / len(ramp)) * 0.9
                L.put((field <= c) & ~hole, col)
            emb = (field < 0.5) & (rng.random((size, size)) < 0.06 * (1 - k)) & ~hole
            L.put(emb, FIRE[3])
        out.append(L.img())
    return out


def flash(size, k):
    """muzzle flash pointing right; k = 0, 1 (two shapes)"""
    L = Layer(size * 2, size)
    cy = size / 2
    pts = [(0, cy - 2), (size * 0.6, cy - size * 0.42), (size * (0.9 if k else 0.7), cy - 1), (size * 1.6 if k else size * 1.3, cy),
           (size * (0.9 if k else 0.7), cy + 1), (size * 0.6, cy + size * 0.42), (0, cy + 2)]
    L.put(L.poly(pts), '#ff9a1d')
    L.put(L.poly([(0, cy - 1.5), (size * 0.5, cy - size * 0.28), (size * (1.1 if k else 0.9), cy), (size * 0.5, cy + size * 0.28), (0, cy + 1.5)]), '#ffd23f')
    L.put(L.ell(size * 0.25, cy, size * 0.28, size * 0.22), '#fffbe6')
    return L.img()


def flash_c(size, k):
    """the blaster's muzzle flash: cyan-white"""
    L = Layer(size * 2, size)
    cy = size / 2
    L.put(L.poly([(0, cy - 2), (size * 0.6, cy - size * 0.4), (size * (1.4 if k else 1.1), cy), (size * 0.6, cy + size * 0.4), (0, cy + 2)]), '#2a9ad8')
    L.put(L.poly([(0, cy - 1.5), (size * 0.5, cy - size * 0.26), (size * (1.0 if k else 0.8), cy), (size * 0.5, cy + size * 0.26), (0, cy + 1.5)]), '#7ae8ff')
    L.put(L.ell(size * 0.25, cy, size * 0.28, size * 0.22), '#ffffff')
    return L.img()


def bullet(kind):
    if kind == 'bolt':      # the BLASTER: a short cyan bolt
        L = Layer(12, 5); L.put(L.ell(6, 2.5, 5.6, 2.2), '#1a7ad8'); L.put(L.ell(7, 2.5, 4.4, 1.3), '#7ae8ff'); L.put(L.rect(6, 2, 5, 1), '#ffffff'); return L.img()
    if kind == 'rail':      # H: a long white-hot rail slug
        L = Layer(18, 3); L.put(L.rect(0, 1, 18, 1), '#3ac0ff'); L.put(L.rect(5, 0, 12, 3), '#9af0ff'); L.put(L.rect(8, 1, 10, 1), '#ffffff'); return L.img()
    if kind == 'pellet':    # S
        L = Layer(6, 6); L.put(L.ell(3, 3, 2.6, 2.6), '#ff9a2a'); L.put(L.ell(3, 3, 1.4, 1.4), '#fff0a0'); L.outline_all('#5a2a10'); return L.img()
    if kind == 'beam':      # L: a beam segment (the game strings them)
        L = Layer(16, 7); L.put(L.rect(0, 0, 16, 7), '#5a2ab8'); L.put(L.rect(0, 1, 16, 5), '#a86aff'); L.put(L.rect(0, 2, 16, 3), '#e8d0ff'); L.put(L.rect(0, 3, 16, 1), '#ffffff'); return L.img()
    if kind == 'ebolt':     # the gang's shot: a fat orange-magenta ball you can read against anything
        L = Layer(8, 8); L.put(L.ell(4, 4, 3.6, 3.6), '#ff4a2a'); L.put(L.ell(4, 4, 2.4, 2.4), '#ffb070'); L.put(L.ell(3.5, 3.5, 1.1, 1.1), '#ffffff'); L.outline_all('#5a0a10'); return L.img()
    if kind == 'nade':      # the grenade (Naira's and the goons')
        L = Layer(8, 8)
        L.part(L.ell(4, 4.5, 3.2, 3.2), R('#5a6a3a'), s1=0, s2=1)
        L.part(L.rect(3, 0, 3, 2), R('#9aa2ba'), s1=0, s2=0)
        L.finish(); L.dot(5, 3, '#c8d890')
        return L.img()
    if kind == 'rivet':     # the boss's rivet gun
        L = Layer(10, 6)
        L.part(L.poly([(0, 1), (6, 1), (9, 3), (6, 5), (0, 5)]), R('#c8a040'), s1=0, s2=1)
        L.finish()
        return L.img()
    if kind == 'mine':      # the boss's drifting mine
        L = Layer(11, 11)
        L.part(L.ell(5.5, 5.5, 4.4, 4.4), R('#4a4a58'), s1=1, s2=2)
        L.finish()
        L.put(L.ell(5.5, 5.5, 1.6, 1.6), '#ff3a3a')
        for dx, dy in ((0, -5), (0, 5), (-5, 0), (5, 0)):
            L.dot(5 + dx, 5 + dy, '#9aa2ba')
        return L.img()


def pickup(kind):
    """supply pods' letter crates: H (HEAVY RAIL) S (SCATTER) L (LANCE) B (bombs) + a ration (points)"""
    L = Layer(18, 16)
    col = {'H': '#3a8ad8', 'S': '#e8703a', 'L': '#8a5ae0', 'B': '#6a8a3a', 'F': '#e8c040'}[kind]
    L.part(L.rect(1, 1, 16, 14), R(col), s1=1, s2=2)
    L.paint(L.rect(3, 3, 12, 10), R(col).cols[1])
    L.finish()
    return L.img()


def spark(k):
    L = Layer(9, 9)
    if k == 0:
        L.put(L.rect(4, 0, 1, 9), '#ffd23f'); L.put(L.rect(0, 4, 9, 1), '#ffd23f'); L.put(L.rect(3, 3, 3, 3), '#fffbe6')
    elif k == 1:
        for d in range(4):
            L.dot(4 + d, 4 + d, '#ff9a1d'); L.dot(4 - d, 4 - d, '#ff9a1d'); L.dot(4 + d, 4 - d, '#ffd23f'); L.dot(4 - d, 4 + d, '#ffd23f')
        L.dot(4, 4, '#ffffff')
    else:
        L.dot(4, 4, '#ffd23f'); L.dot(2, 4, '#e8501c'); L.dot(6, 4, '#e8501c'); L.dot(4, 2, '#e8501c'); L.dot(4, 6, '#e8501c')
    return L.img()


def debris(kind, k):
    """small bits that tumble: wood, fish, ice, metal, crab, brick; k = rotation frame 0..3"""
    L = Layer(12, 12)
    a = k * math.pi / 4
    def rot(pts):
        return [(6 + (x - 6) * math.cos(a) - (y - 6) * math.sin(a), 6 + (x - 6) * math.sin(a) + (y - 6) * math.cos(a)) for x, y in pts]
    if kind == 'wood':
        L.part(L.poly(rot([(2, 5), (10, 4), (10, 7), (2, 8)])), R('#b07038'), s1=0, s2=1)
    elif kind == 'fish':
        L.part(L.poly(rot([(1, 6), (4, 4), (8, 4), (10, 6), (8, 8), (4, 8)])), R('#8ab0c8'), s1=0, s2=1)
        L.part(L.poly(rot([(10, 6), (12, 3), (12, 9)])), R('#6a8aa8'), s1=0, s2=1)
        x, y = rot([(3.5, 5.5)])[0]; L.dot(x, y, '#1e1236')
    elif kind == 'ice':
        L.part(L.poly(rot([(3, 3), (9, 3), (9, 9), (3, 9)])), R('#bfe8ff'), s1=0, s2=1)
    elif kind == 'metal':
        L.part(L.poly(rot([(2, 4), (9, 3), (10, 8), (4, 9)])), R('#8a92aa'), s1=0, s2=1)
    elif kind == 'crab':
        L.part(L.ell(6, 7, 4, 2.6), R('#e8503a'), s1=0, s2=1)
        for dx in (-4, 4):
            L.part(L.ell(6 + dx, 4, 1.6, 1.6), R('#e8503a'), s1=0, s2=1)
    elif kind == 'brick':
        L.part(L.poly(rot([(2, 4), (10, 4), (10, 8), (2, 8)])), R('#b0503a'), s1=0, s2=1)
    elif kind == 'cloth':
        L.part(L.poly(rot([(1, 4), (6, 3), (11, 5), (7, 8), (2, 7)])), R('#e2343e'), s1=0, s2=1)
    elif kind == 'shellc':  # spent casing
        L.part(L.poly(rot([(5, 3), (7, 3), (7, 8), (5, 8)])), R('#e6b23a'), s1=0, s2=1)
    L.finish()
    return L.img()


def smoke_puff(k, n=4):
    L = Layer(16, 16)
    r = 3 + k * 1.6
    L.put(L.ell(8, 8, r, r * 0.9), SMOKE[min(4, 1 + k)])
    L.put(L.ell(7, 7, r * 0.7, r * 0.6), SMOKE[min(4, k)])
    return L.img()


def dust(k):
    L = Layer(14, 8)
    r = 2 + k * 1.3
    L.put(L.ell(7, 5, r * 1.4, r * 0.7), ['#e8dcc8', '#c8b8a0', '#a89880', '#887868'][k])
    return L.img()


def cuffs():
    L = Layer(13, 7)
    for cx in (3, 9):
        L.put(L.ell(cx, 3.5, 3, 3), '#c8ccd8')
        L.put(L.ell(cx, 3.5, 1.6, 1.6), '#00000000')
    L.a[L.ell(3, 3.5, 1.6, 1.6)] = (0, 0, 0, 0); L.a[L.ell(9, 3.5, 1.6, 1.6)] = (0, 0, 0, 0)
    L.put(L.rect(5, 3, 3, 1), '#8a8ea0')
    L.outline_all('#2a2438')
    return L.img()
