#!/usr/bin/env python3
"""The 3D boards of Hnefatafl beside the oak one (atlas/models/tafl.js, 2026-12-10). Every board is baked in two parts:
  img/3d-<look>-c|n|r.webp      2048 px top of the board (frame and margin, the field's ground): unlit albedo, normal map of the
                                height field (OpenGL), G roughness / B metalness
  img/3d-<look>-a-c|n|r.webp    1024 px RGBA atlas: the cell swatches and the marks the page lays out for the rule set at run time
                                (corner and throne squares, the attackers' start squares, a grid segment H / V and its crossing)
  img/3d-<look>-s|sn|sr.webp    the slab's sides (u along the edge, v up)
  boards:
    royal    a collector's board: Macassar ebony frame (mitred, piano lacquer), amboyna burl band in double gold stringing, the field in
             quartered bird's-eye maple (the grain turned square by square), the attackers' squares in amboyna, corner and throne
             squares of ebony with a mother-of-pearl and gold sun-cross; ebony-and-gold stringing for the grid
    mono     modern / abstract: honed warm-white mineral and a brass hairline in the frame (the nested squares of four stones are
             laid per rule set in atlas/models/tafl.js), black squares on the refuges, a black disc in a brass ring on the throne
    sami     the Sámi tablut Linnaeus saw in 1732: reindeer hide stitched with pewter thread (tenntråd) and red / blue wool,
             laid in a masur-birch frame engraved with the knife-handle patterns of Sámi duodji
    oseberg  (retired 2026-12-11: ユーザー「木材系が続いているので大きくイメージが違うものに」→ steel) Viking: an oiled oak slab, two ribbons carved weaving over and under round the margin with whirl discs at the corners
             and mid-sides, the grid cut and inlaid with silver wire as on the Mammen axe, gilt-bronze bosses on the refuges
    steel    the Viking swordsmith: pattern-welded steel cells (twisted-rod herringbone / folded billet waves) with brass wire in the
             grid, a forged iron frame inlaid with a silver zigzag over copper hatching, heat-blued start squares, a gilt sun-wheel throne
    amber    (retired 2026-12-11: ユーザー「琥珀の盤駒がちょっといまいち」→ teak) Baltic amber and silver
    teak     Danish modern: oiled teak and sterling silver — the cells teak with the grain turned in turn (a quiet parquet), the start
             squares fumed oak, sterling stringing, a beaded silver band on a fumed-oak strip round the frame (the silversmith's bead),
             repoussé blossom bosses at the corners, the refuges sterling plaques
python3 tafl/tools/gen_tafl3d.py [royal] [mono] [sami] [steel] [teak] [preview]"""
import os, sys, math
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter, distance_transform_edt, map_coordinates, zoom

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.environ.get('TF_OUT') or os.path.join(HERE, '..', 'img')
os.makedirs(OUT, exist_ok=True)
rng = np.random.default_rng(1732)
TOP, AT = 2048, 1024
S = 8.6   # the field (world units), as atlas/table3d.js MODELS.tafl
FW = {'royal': 10.4, 'mono': 10.2, 'sami': 10.6, 'oseberg': 10.8, 'amber': 10.4, 'teak': 10.4, 'steel': 10.6}


def seed(s):
    global rng
    rng = np.random.default_rng(s)


def C(h):
    h = h.lstrip('#'); return np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)], float)


def mix(a, b, t):
    t = np.clip(t, 0, 1)
    if np.ndim(t) == 2: t = t[..., None]
    return a * (1 - t) + b * t


def sm(e0, e1, x):
    t = np.clip((x - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t)


def noise(shape, s, amp=1.0, wrap=False, aniso=None):
    x = rng.standard_normal(shape)
    x = gaussian_filter(x, aniso if aniso else s, mode='wrap' if wrap else 'reflect')
    return x / (x.std() + 1e-9) * amp


def fbm(shape, scales, wrap=False):
    t = 0
    for s, a in scales: t = t + noise(shape, s, a, wrap)
    return t


def grid_xy(shape):
    h, w = shape; return np.mgrid[0:h, 0:w].astype(float)


def warp(img, dx, dy):
    """sample img (2D or 3D) at (y + dy, x + dx)"""
    h, w = img.shape[:2]; y, x = grid_xy((h, w))
    co = [np.clip(y + dy, 0, h - 1), np.clip(x + dx, 0, w - 1)]
    if img.ndim == 2: return map_coordinates(img, co, order=1, mode='nearest')
    return np.dstack([map_coordinates(img[..., k], co, order=1, mode='nearest') for k in range(img.shape[2])])


class Mask:
    """a supersampled PIL drawing → float mask"""
    def __init__(self, shape, ss=3):
        self.h, self.w = shape; self.ss = ss
        self.im = Image.new('L', (self.w * ss, self.h * ss), 0); self.d = ImageDraw.Draw(self.im)

    def P(self, pts): return [(x * self.ss, y * self.ss) for x, y in pts]

    def poly(self, pts, fill=255): self.d.polygon(self.P(pts), fill=fill); return self

    def line(self, pts, w, fill=255):
        self.d.line(self.P(pts), fill=fill, width=max(1, int(round(w * self.ss))), joint='curve')
        r = w * self.ss / 2
        for x, y in (pts[0], pts[-1]): self.d.ellipse([x * self.ss - r, y * self.ss - r, x * self.ss + r, y * self.ss + r], fill=fill)
        return self

    def circle(self, x, y, r, fill=255): self.d.ellipse([(x - r) * self.ss, (y - r) * self.ss, (x + r) * self.ss, (y + r) * self.ss], fill=fill); return self

    def ring(self, x, y, r, w, fill=255):
        self.d.ellipse([(x - r) * self.ss, (y - r) * self.ss, (x + r) * self.ss, (y + r) * self.ss], outline=fill, width=max(1, int(round(w * self.ss)))); return self

    def rect(self, x0, y0, x1, y1, fill=255): self.d.rectangle([x0 * self.ss, y0 * self.ss, x1 * self.ss - 1, y1 * self.ss - 1], fill=fill); return self

    def get(self):
        a = np.asarray(self.im.resize((self.w, self.h), Image.LANCZOS), float) / 255
        return np.clip(a, 0, 1)


def sdf(mask):
    """signed distance (px) of a 0/1 mask: + inside"""
    m = mask > .5
    return distance_transform_edt(m) - distance_transform_edt(~m)


def bez(p0, p1, p2, n=24):
    t = np.linspace(0, 1, n)[:, None]; p0, p1, p2 = map(np.array, (p0, p1, p2))
    return [tuple(v) for v in (1 - t) ** 2 * p0 + 2 * (1 - t) * t * p1 + t ** 2 * p2]


def cubic(p0, p1, p2, p3, n=32):
    t = np.linspace(0, 1, n)[:, None]; p0, p1, p2, p3 = map(np.array, (p0, p1, p2, p3))
    return [tuple(v) for v in (1 - t) ** 3 * p0 + 3 * (1 - t) ** 2 * t * p1 + 3 * (1 - t) * t ** 2 * p2 + t ** 3 * p3]


# ------------------------------------------------------------------ export
def _save(arr, name, q=90, alpha=None, lossless=False):
    p = os.path.join(OUT, name)
    a = np.clip(arr, 0, 255).astype(np.uint8)
    if alpha is not None:
        im = Image.fromarray(np.dstack([a, (np.clip(alpha, 0, 1) * 255).astype(np.uint8)]), 'RGBA')
    else: im = Image.fromarray(a, 'RGB')
    if lossless: im.save(p, lossless=True, method=6)
    else: im.save(p, quality=q, method=6, alpha_quality=100)
    print(name, os.path.getsize(p) // 1024, 'KB')


def normals(h, k=1.0):
    gy, gx = np.gradient(gaussian_filter(h, .6))
    n = np.dstack([-gx * k, gy * k, np.ones_like(h)]); n /= np.linalg.norm(n, axis=2, keepdims=True)
    return n


def exp_maps(name, alb, h, rough, metal=None, k=1.0, q=90, alpha=None, qn=94):
    """unlit albedo, normal map (OpenGL: +y up the picture), roughness (G) / metalness (B)"""
    _save(alb, f'{name}-c.webp', q, alpha)
    _save((normals(h, k) * .5 + .5) * 255, f'{name}-n.webp', qn, alpha)
    m = np.zeros_like(h) if metal is None else metal
    _save(np.dstack([np.full_like(h, 255.), np.clip(rough, 0, 1) * 255, np.clip(m, 0, 1) * 255]), f'{name}-r.webp', 90, alpha)


# a quick lit preview (checking only)
LV = np.array([-0.45, 0.55, 0.7]); LV /= np.linalg.norm(LV)
HV = LV + np.array([0, 0, 1.0]); HV /= np.linalg.norm(HV)


def preview(alb, h, rough, metal, k=1.0, name='pv.png'):
    n = normals(h, k)
    d = np.clip(n @ LV, 0, 1)
    gl = 2 / np.maximum(rough, .04) ** 2
    sp = np.clip(n @ HV, 0, 1) ** gl * (1 - rough) * 1.4
    m = metal[..., None]
    env = (.55 + .45 * n[..., 1:2])
    col = alb * (1 - m) * (.45 + .6 * d[..., None]) + alb * m * env * 1.1 + sp[..., None] * (alb * m + (1 - m) * 255 * .5)
    Image.fromarray(np.clip(col, 0, 255).astype(np.uint8)).save(os.path.join('/tmp', name))
    print('preview', name)


# ------------------------------------------------------------------ materials
def wood(shape, period, c_light, c_dark, c_late, warpk=14, pore=.35, axis=0, fig=0.0):
    """plain-sawn wood, grain along x (axis=0) or y (axis=1). returns albedo, height"""
    if axis == 1:
        a, h = wood(shape[::-1], period, c_light, c_dark, c_late, warpk, pore, 0, fig)
        return a.transpose(1, 0, 2), h.T
    hN, wN = shape
    y, x = grid_xy(shape)
    w = noise(shape, 0, 1, aniso=(30, 160)) * warpk + noise(shape, 0, 1, aniso=(8, 40)) * warpk * .15
    arch = 0
    if fig:
        x0 = wN * rng.uniform(.35, .65); arch = fig * np.sqrt(np.abs(x - x0) * 6 + 400) * 3
    t = (y + w + arch) / period + .35 * noise(shape, 0, 1, aniso=(60, 200))
    f = t - np.floor(t); ri = np.floor(t).astype(int); ri -= ri.min()
    inten = rng.uniform(.15, 1.0, ri.max() + 2) ** 1.5; wid = rng.uniform(.55, .85, ri.max() + 2)
    late = sm(wid[ri], .93, f) * (1 - sm(.93, 1, f)) * inten[ri]
    late = late * (.6 + .4 * np.clip(.5 + noise(shape, 0, 1, aniso=(1, 50)) * .5, 0, 1))
    fib = noise(shape, 0, 1, aniso=(.7, 40)); fib2 = noise(shape, 0, 1, aniso=(3, 120))
    base = mix(c_light, c_dark, .45 + .2 * noise(shape, 0, 1, aniso=(40, 120)) + .12 * fib2 + .06 * fib)
    base = mix(base, c_late, late * (.55 + .2 * noise(shape, 0, 1, aniso=(20, 90))))
    pores = np.clip(noise(shape, 0, 1, aniso=(.5, 14)) - 1.3, 0, 2)
    base = base * (1 - pore * pores * .4)[..., None]
    h = -late * .25 - pores * .3 + fib * .04 + noise(shape, 1, .04)
    return base, h


def macassar(shape, axis=0):
    """Macassar ebony: near-black with streaks of honey-brown along the grain"""
    if axis == 1:
        a, h = macassar(shape[::-1]); return a.transpose(1, 0, 2), h.T
    y, x = grid_xy(shape)
    w = noise(shape, 0, 1, aniso=(20, 260)) * 30 + noise(shape, 0, 1, aniso=(4, 60)) * 4
    t = (y + w) / 23.0
    st = .5 + .5 * np.sin(t * 2 * np.pi + noise(shape, 0, 1.2, aniso=(10, 200)))
    band = sm(.55, .95, st) * np.clip(.6 + .5 * noise(shape, 0, 1, aniso=(30, 300)), 0, 1)
    fine = noise(shape, 0, 1, aniso=(.6, 30))
    dark, mid, lite = C('#0d0806'), C('#2a160c'), C('#7a4a26')
    a = mix(dark, mid, .35 + .25 * fine)
    a = mix(a, lite, band * .85)
    a = mix(a, C('#a26a3a'), np.clip(band - .75, 0, 1) * 1.2)
    h = band * .05 + fine * .02 - np.clip(noise(shape, 0, 1, aniso=(.4, 10)) - 1.5, 0, 1) * .2
    return a, h


def burl(shape, c0, c1, c2, eyes=900, swirl=18.0, sc=1.0):
    """amboyna / walnut burl: swirling figure round clustered eyes"""
    h_, w_ = shape
    y, x = grid_xy(shape)
    dx = fbm(shape, [(40 * sc, swirl), (12 * sc, swirl * .45), (4 * sc, swirl * .15)])
    dy = fbm(shape, [(40 * sc, swirl), (12 * sc, swirl * .45), (4 * sc, swirl * .15)])
    f = fbm(shape, [(22 * sc, 1), (7 * sc, .55), (2.2 * sc, .25)])
    f = warp(f, dx, dy)
    rings = .5 + .5 * np.sin(f * 7.5)
    curl = .5 + .5 * np.sin(warp(fbm(shape, [(9 * sc, 1), (3 * sc, .4)]), dx * .6, dy * .6) * 11)
    a = mix(c0, c1, sm(.25, .9, rings) * .9)
    a = mix(a, c2, sm(.72, 1, curl) * .55)
    # the eyes: small dark knots with a bright halo
    em = np.zeros(shape)
    n = int(eyes * h_ * w_ / 1024 ** 2)
    cx = rng.uniform(0, w_, n); cy = rng.uniform(0, h_, n)
    clus = rng.uniform(0, 1, n) < .6
    for i in range(n):
        if clus[i] and i > 0:
            j = rng.integers(0, i); cx[i] = cx[j] + rng.normal(0, 14 * sc); cy[i] = cy[j] + rng.normal(0, 14 * sc)
    ix = np.clip(cx.astype(int), 0, w_ - 1); iy = np.clip(cy.astype(int), 0, h_ - 1)
    em[iy, ix] = rng.uniform(.5, 1.4, n)
    e1 = gaussian_filter(em, 1.1 * sc) * 18; e2 = gaussian_filter(em, 3.5 * sc) * 50
    a = mix(a, c2 * .55, np.clip(e1, 0, 1))
    a = mix(a, c1 * 1.12, np.clip(e2 - e1 * 2, 0, 1) * .35)
    h = rings * .03 + curl * .02 - np.clip(e1, 0, 1) * .15
    return np.clip(a, 0, 255), h


def fiddleback(shape, axis=0):
    """fiddleback sycamore: pale creamy straight grain crossed by close, shimmering ripple bands (the violin-back figure)"""
    if axis == 1:
        a, h = fiddleback(shape[::-1]); return a.transpose(1, 0, 2), h.T
    a, h = wood(shape, 26, C('#efe0bd'), C('#dcc69b'), C('#c7a979'), warpk=6, pore=.05)
    y, x = grid_xy(shape)
    # the ripple: bands across the grain, their spacing and phase drifting along the board, strongest in broad patches
    ph = x / 6.2 + noise(shape, 0, 3.2, aniso=(60, 14)) + noise(shape, 0, .8, aniso=(6, 3))
    rip = np.sin(ph * 2 * np.pi / 2.2)
    amp = np.clip(.55 + .45 * noise(shape, 0, 1, aniso=(50, 90)), .15, 1)
    a = a * (1 + .085 * rip * amp)[..., None]
    a = mix(a, C('#f7ecd2'), np.clip(rip, 0, 1) * amp * .18)
    return np.clip(a, 0, 255), h * .3 + rip * amp * .004


def mop(shape, sc=1.0):
    """mother-of-pearl: pearly white with iridescent pastel bands and a fibrous shimmer"""
    f = fbm(shape, [(30 * sc, 1), (9 * sc, .5), (3 * sc, .25)])
    g = fbm(shape, [(14 * sc, 1), (4 * sc, .35)])
    hue = (f * .55 + g * .25) % 1.0
    # pastel spectrum
    pal = np.array([C('#f4eef0'), C('#e6f0f4'), C('#efe6f5'), C('#f5efe2'), C('#e2f2ec'), C('#f6e8ea')])
    i0 = (hue * len(pal)).astype(int) % len(pal); i1 = (i0 + 1) % len(pal); t = (hue * len(pal)) % 1
    a = pal[i0] * (1 - t[..., None]) + pal[i1] * t[..., None]
    sh = noise(shape, 0, 1, aniso=(.8 * sc, 18 * sc))
    a = a * (.9 + .08 * sh + .05 * g)[..., None]
    a = mix(a, C('#c8d2e8'), np.clip(f - 1.2, 0, 1) * .5)
    return np.clip(a, 0, 255), sh * .01


def gold_alb(shape, c=C('#e3b85c')):
    n = noise(shape, 2, 1)
    return np.clip(c * (.92 + .08 * n)[..., None], 0, 255)


# ------------------------------------------------------------------ geometry of the top (px)
class Top:
    def __init__(self, look, size=TOP):
        self.look = look; self.N = size; self.fw = FW[look]
        self.k = size / self.fw   # px per world unit
        self.f0 = (self.fw - S) / 2 * self.k; self.f1 = size - self.f0   # the field
        self.shape = (size, size)

    def px(self, u): return u * self.k


# ------------------------------------------------------------------ atlas (1024 RGBA): fixed slots, read by atlas/models/tafl.js
#   tiles 256 px: (0,0) corner, (256,0) throne, (512,0) home, (768,0) spare
#   swatches 512 px: A (0,512), B (512,512)   (the cells' wood / stone, sampled at an offset per cell)
#   lines: H (0,256) 256 × LW, V (256,256) LW × 256, the crossing (320,256) LW × LW  — LW = 48
LW = 48


class Atlas:
    def __init__(self):
        s = (AT, AT)
        self.c = np.zeros(s + (3,)); self.h = np.zeros(s); self.r = np.ones(s); self.m = np.zeros(s); self.a = np.zeros(s)

    def put(self, x, y, c, h, r, m, a):
        hh, ww = h.shape
        self.c[y:y + hh, x:x + ww] = c; self.h[y:y + hh, x:x + ww] = h; self.r[y:y + hh, x:x + ww] = r
        self.m[y:y + hh, x:x + ww] = m; self.a[y:y + hh, x:x + ww] = a

    def save(self, look, k=1.0):
        # the height of each slot was made apart: no gradient across the slot borders (the normals come per pixel)
        exp_maps(f'3d-{look}-a', self.c, self.h, self.r, self.m, k=k, alpha=self.a, q=92)


def line_tiles(prof):
    """prof(t) for t in −1..1 across the line → (rgb, height, rough, metal, alpha) arrays of shape (LW,);
       returns the H tile (LW × 256), the V tile (256 × LW, transposed) and the crossing (LW × LW)"""
    t = (np.arange(LW) + .5) / LW * 2 - 1
    c, h, r, m, a = prof(t)
    H = [np.repeat(v[:, None], 256, 1) if v.ndim == 1 else np.repeat(v[:, None, :], 256, 1) for v in (c, h, r, m, a)]
    V = [v.T if v.ndim == 2 else v.transpose(1, 0, 2) for v in H]
    # the crossing: the larger of the two heights; colour from the one on top (H over V where both)
    ty, tx = np.meshgrid(t, t, indexing='ij')
    cy = prof(ty.ravel()); cx = prof(tx.ravel())
    hy, hx = cy[1].reshape(LW, LW), cx[1].reshape(LW, LW)
    top = hy >= hx
    X = []
    for i in range(5):
        a_, b_ = cy[i], cx[i]
        if a_.ndim == 2: a_, b_ = a_.reshape(LW, LW, 3), b_.reshape(LW, LW, 3); X.append(np.where(top[..., None], a_, b_))
        else: X.append(np.where(top, a_.reshape(LW, LW), b_.reshape(LW, LW)))
    X[4] = np.maximum(cy[4].reshape(LW, LW), cx[4].reshape(LW, LW))
    return H, V, X


def put_lines(at, prof):
    H, V, X = line_tiles(prof)
    at.put(0, 256, *H); at.put(256, 256, *V); at.put(320, 256, *X)


def sides_of(top):
    """per pixel: the distance (px) to the nearest outer edge and which edge (0 top, 1 right, 2 bottom, 3 left)"""
    N = top.N; y, x = grid_xy((N, N))
    d = np.stack([y, N - 1 - x, N - 1 - y, x])
    return d.min(0), d.argmin(0)


def bands(dist, edges):
    """edges: list of px distances from the outer edge; returns the band index per pixel (0 = outermost)"""
    b = np.zeros(dist.shape, int)
    for e in edges: b += (dist >= e)
    return b


# =========================================================================================== royal
def royal():
    seed(101)
    T = Top('royal'); N = T.N; sh = T.shape; k = T.k
    dist, side = sides_of(T)
    # the frame: mitred Macassar ebony, the grain along each side
    eH, hH = macassar(sh, 0); eV, hV = macassar(sh, 1)
    horiz = (side % 2 == 0)
    alb = np.where(horiz[..., None], eH, eV); h = np.where(horiz, hH, hV)
    rough = np.full(sh, .42); metal = np.zeros(sh)
    # the mitre: a hairline where the grain turns
    y, x = grid_xy(sh)
    mit = np.minimum(np.abs(y - x), np.abs(y - (N - 1 - x)))
    inner = dist < T.f0
    alb = mix(alb, alb * .55, (1 - sm(0, 1.6, mit)) * inner * .8)
    # bands (world units from the edge)
    U = lambda u: u * k
    B = [U(.56), U(.585), U(.80), U(.825), U(.87), U(.885)]
    bd = bands(dist, B)
    # amboyna burl band (with its own figure: one long strip per side, the grain loosely along it)
    bu, bh = burl(sh, C('#b4672c'), C('#d99a52'), C('#5a2a10'), eyes=700, swirl=16, sc=.9)
    m_burl = (bd == 2)
    alb = np.where(m_burl[..., None], bu, alb); h = np.where(m_burl, bh, h)
    gold = (bd == 1) | (bd == 3) | (bd == 5)
    ga = gold_alb(sh)
    alb = np.where(gold[..., None], ga, alb); h = np.where(gold, .03, h); rough = np.where(gold, .26, rough); metal = np.where(gold, 1, metal)
    eb_line = (bd == 4)
    alb = np.where(eb_line[..., None], eH * .6, alb)
    # the corners of the burl band: a mother-of-pearl lozenge with a gold sun-cross, framed in gold
    mp, mph = mop(sh)
    cm = Mask(sh, 3); gm = Mask(sh, 3)
    c0, c1 = U(.585), U(.80); cc = (c0 + c1) / 2; R = (c1 - c0) / 2
    for cx, cy in [(cc, cc), (N - cc, cc), (cc, N - cc), (N - cc, N - cc)]:
        cm.rect(cx - R, cy - R, cx + R, cy + R)
        gm.rect(cx - R, cy - R, cx + R, cy + R)
        gm.rect(cx - R + 5, cy - R + 5, cx + R - 5, cy + R - 5, fill=0)
        gm.ring(cx, cy, R * .62, 3.2); gm.circle(cx, cy, R * .13)
        for a in range(4):
            t = a * math.pi / 2 + math.pi / 4
            gm.line([(cx + math.cos(t) * R * .13, cy + math.sin(t) * R * .13), (cx + math.cos(t) * R * .62, cy + math.sin(t) * R * .62)], 2.6)
    cmv, gmv = cm.get(), gm.get()
    alb = mix(alb, mp, cmv); h = h * (1 - cmv) + mph * cmv; rough = rough * (1 - cmv) + .2 * cmv
    alb = mix(alb, ga, gmv); h = h + gmv * .03; rough = rough * (1 - gmv) + .24 * gmv; metal = np.maximum(metal * (1 - cmv), gmv)
    # the field's ground (hidden by the cells): plain maple
    fa, fh = fiddleback(sh, 0)
    fld = dist >= B[-1]
    alb = np.where(fld[..., None], fa, alb); h = np.where(fld, fh, h); rough = np.where(fld, .4, rough)
    # a soft rounding of the very edge (the geometry carries the bevel)
    exp_maps('3d-royal', alb, h * 2.5, rough, metal, k=1.0, qn=88)
    if 'preview' in sys.argv: preview(alb, h * 2.5, rough, metal, name='royal-top.png')

    # ---- atlas
    at = Atlas()
    a, hh = fiddleback((512, 512), 0); at.put(0, 512, a, hh * 6, np.full((512, 512), .4), np.zeros((512, 512)), np.ones((512, 512)))
    a, hh = fiddleback((512, 512), 1); at.put(512, 512, a, hh * 6, np.full((512, 512), .4), np.zeros((512, 512)), np.ones((512, 512)))
    # home: amboyna burl (cropped per cell)
    a, hh = burl((256, 256), C('#a95f28'), C('#d49048'), C('#4e220c'), eyes=800, swirl=14, sc=.85)
    at.put(512, 0, a, hh * 6, np.full((256, 256), .4), np.zeros((256, 256)), np.ones((256, 256)))
    # corner / throne: an ebony square framed in gold; a gold sun-cross — a ring and a cross — with four mother-of-pearl
    # quarters inside it and a mother-of-pearl bead on each diagonal; the throne adds a gold eight-point star over the cross
    for slot, throne in ((0, False), (256, True)):
        s = (256, 256); a, hh = macassar(s, 0); a = a * .92; hh = hh * .15; r = np.full(s, .4); m = np.zeros(s)
        mpv, mph = mop(s, .45)
        gm = Mask(s, 4); pm = Mask(s, 4)
        gm.rect(10, 10, 246, 246); gm.rect(14, 14, 242, 242, fill=0)
        gm.rect(22, 22, 234, 234); gm.rect(24, 24, 232, 232, fill=0)
        cx = cy = 128; R1 = 78 if throne else 72
        pm.circle(cx, cy, R1)
        for q in range(4):   # beads on the diagonals
            t = q * math.pi / 2 + math.pi / 4; pm.circle(cx + math.cos(t) * (R1 + 26), cy + math.sin(t) * (R1 + 26), 9)
        gm.ring(cx, cy, R1 + 3, 7)
        gm.rect(cx - 4, cy - R1, cx + 4, cy + R1); gm.rect(cx - R1, cy - 4, cx + R1, cy + 4)
        gm.circle(cx, cy, 15 if throne else 12)
        if throne:
            for q in range(8):
                t = q * math.pi / 4 + math.pi / 8
                gm.poly([(cx + math.cos(t) * (R1 - 8), cy + math.sin(t) * (R1 - 8)), (cx + math.cos(t + .3) * 20, cy + math.sin(t + .3) * 20), (cx + math.cos(t - .3) * 20, cy + math.sin(t - .3) * 20)])
        pv = pm.get(); gv = gm.get()
        ed = sdf(pv > .5); gv = np.maximum(gv, np.clip(1.6 - np.abs(ed) / 1.2, 0, 1) * (np.abs(ed) < 3))   # a gold thread round the pearl
        a = mix(a, mpv, pv); hh = hh * (1 - pv) + mph * pv; r = r * (1 - pv) + .18 * pv
        a = mix(a, gold_alb(s), gv); hh = hh + gv * .02; r = r * (1 - gv) + .24 * gv; m = gv
        at.put(slot, 0, a, hh * 6, r, m, np.ones(s))
    # the grid: ebony stringing with a gold hairline down its middle
    def prof(t):
        t = np.asarray(t, float); n = t.size
        ebc = np.tile(C('#160c07'), (n, 1)); gl = np.tile(C('#e3b85c'), (n, 1))
        g = 1 - sm(.1, .2, np.abs(t))
        c = ebc * (1 - g[:, None]) + gl * g[:, None]
        h = g * .02
        r = .4 * (1 - g) + .24 * g
        m = g
        a = 1 - sm(.8, .98, np.abs(t))
        return c, h * 6, r, m, a
    put_lines(at, prof)
    at.save('royal')

    # ---- sides: lacquered ebony, the grain along the edge, a gold bead under the top
    s = (128, 1024); a, hh = macassar(s, 0); a = a * .95; r = np.full(s, .4); m = np.zeros(s)
    yy = np.arange(128)[:, None] / 127.0 * np.ones(s)
    bead = (np.abs(yy - .1) < .028)
    a = np.where(bead[..., None], gold_alb(s), a); m = np.where(bead, 1, m); r = np.where(bead, .25, r)
    hh = hh + np.where(bead, np.sqrt(np.clip(1 - ((yy - .1) / .028) ** 2, 0, 1)) * .5, 0)
    _save(a, '3d-royal-s.webp', 90)
    n = normals(hh * 4); _save((n * .5 + .5) * 255, '3d-royal-sn.webp', 94)
    _save(np.dstack([np.full(s, 255.), r * 255, m * 255]), '3d-royal-sr.webp', 90)


# =========================================================================================== mono
def mineral(shape, base=C('#ebe7df'), sc=1.0):
    """honed warm-white mineral (a solid surface): very fine speckle, faint cloud"""
    a = np.tile(base, shape + (1,)).astype(float)
    cl = fbm(shape, [(90 * sc, 1), (30 * sc, .5)])
    a = a * (1 + .012 * cl)[..., None]
    sp = rng.uniform(0, 1, shape)
    a = mix(a, C('#b8b2a8'), (sp > .9965) * .55)
    a = mix(a, C('#fbf9f4'), (sp < .004) * .5)
    a = a * (1 + .006 * noise(shape, .6, 1))[..., None]
    h = noise(shape, .8, .004) + cl * .002
    return a, h


def mono():
    seed(202)
    T = Top('mono'); N = T.N; sh = T.shape; k = T.k
    dist, side = sides_of(T)
    alb, h = mineral(sh); rough = np.full(sh, .62); metal = np.zeros(sh)
    y, x = grid_xy(sh)
    U = lambda u: u * k
    # the slab stays bare: the composition (nested squares of four stones, after Albers) is laid per rule set in atlas/models/tafl.js;
    # here only a brass hairline let into the frame, a little outside the field
    e = U(.34)
    hl = np.clip(1.5 - np.abs(dist - (T.f0 - e)), 0, 1) * (dist < T.f0 - e + 3)
    alb = mix(alb, C('#bf9c52'), hl); rough = rough * (1 - hl) + .28 * hl; metal = np.maximum(metal, hl); h = h + hl * .004
    # the field's ground: the same mineral
    exp_maps('3d-mono', alb, h * 4, rough, metal, k=1.0, qn=88)
    if 'preview' in sys.argv: preview(alb, h * 4, rough, metal, name='mono-top.png')
    # ---- atlas
    at = Atlas()
    s512 = (512, 512); a, hh = mineral(s512); at.put(0, 512, a, hh * 4, np.full(s512, .62), np.zeros(s512), np.ones(s512))
    # home: a small black dot let into the stone; corner: a black square; throne: a black disc in a brass ring (the stone shows round them)
    s = (256, 256); yy, xx = grid_xy(s); d = np.hypot(xx - 127.5, yy - 127.5)
    dot_ = np.clip(15 - d + .5, 0, 1)
    at.put(512, 0, np.tile(C('#161616'), s + (1,)), -dot_ * .01 * 4, np.full(s, .8), np.zeros(s), dot_)
    sq = np.clip(100 - np.maximum(np.abs(xx - 127.5), np.abs(yy - 127.5)) + .5, 0, 1)
    a = np.tile(C('#151515'), s + (1,)) * (1 + .02 * noise(s, 2, 1))[..., None]
    at.put(0, 0, a, sq * .004 * 4, np.full(s, .74), np.zeros(s), sq)
    disc = np.clip(70 - d + .5, 0, 1); ring = np.clip(5.5 - np.abs(d - 84), 0, 1)
    a = mix(np.tile(C('#151515'), s + (1,)), C('#c4a258'), ring)
    at.put(256, 0, a, (disc * .004 + ring * .006) * 4, .74 * disc + .26 * ring + (1 - disc - ring).clip(0, 1) * .6, ring, np.maximum(disc, ring))
    def prof(t):
        t = np.asarray(t, float); n = t.size
        g = np.clip(1 - np.abs(t) / .55, 0, 1)   # a V-groove
        c = np.tile(C('#2c2824'), (n, 1))
        hh_ = -g * .05
        r = np.full(n, .7); m = np.zeros(n)
        a = np.clip(g ** .8 * .62, 0, 1)
        return c, hh_ * 4, r, m, a
    put_lines(at, prof)
    at.save('mono')
    # ---- sides: the same mineral, a faint arris line at the top
    s = (128, 1024); a, hh = mineral(s); r = np.full(s, .62); m = np.zeros(s)
    _save(a, '3d-mono-s.webp', 90); n_ = normals(hh * 4); _save((n_ * .5 + .5) * 255, '3d-mono-sn.webp', 90)
    _save(np.dstack([np.full(s, 255.), r * 255, m * 255]), '3d-mono-sr.webp', 90)


# =========================================================================================== amber
def amber(shape, kind='honey', sc=1.0, calm=None):
    """polished Baltic amber: resin flow bands, a deep / bright gradient, sun spangles (the bright disc-shaped flakes), bubbles, specks;
       kind: honey (clear cognac to gold), lemon (cloudy butterscotch), cherry (deep red-brown), white (opaque 'royal' amber)"""
    pal = {'honey': ('#5e2104', '#b4560c', '#e58f24', '#ffd36a'), 'lemon': ('#9a5410', '#d89a2c', '#f0c454', '#fff0b0'),
           'cherry': ('#3a1004', '#7a2a08', '#b4500e', '#e88a2e'), 'white': ('#d9c39a', '#ecdcb6', '#f6ead0', '#fffaf0')}[kind]
    c0, c1, c2, c3 = map(C, pal)
    y, x = grid_xy(shape)
    dx = fbm(shape, [(80 * sc, 14 * sc), (25 * sc, 4 * sc)]); dy = fbm(shape, [(80 * sc, 14 * sc), (25 * sc, 4 * sc)])
    flow = warp((y * .7 + x * .2) / (38 * sc), dx * .5, dy * .5)
    bands_ = .5 + .5 * np.sin(flow * 2 * np.pi + noise(shape, 20 * sc, .6))
    d0, dv = calm if calm else (.6, .17)   # (calm: the cells' swatches — a narrower depth, so no slice comes out far darker than the next)
    depth = np.clip(d0 + dv * fbm(shape, [(140 * sc, 1), (50 * sc, .35)]) + .06 * fbm(shape, [(16 * sc, 1)]), 0, 1)
    a = mix(c0, c1, sm(.0, .45, depth)); a = mix(a, c2, sm(.4, .85, depth)); a = mix(a, c3, sm(.8, 1.1, depth) * .6)
    a = a * (.95 + .07 * bands_)[..., None]
    # light caught deep inside: a soft glow towards one side of each piece
    a = a * (1 + .1 * sm(.3, 1, (x + y) / (shape[0] + shape[1])))[..., None]
    if kind in ('lemon', 'white'):   # cloudy: milky swirls
        cl = np.clip(fbm(shape, [(30 * sc, 1), (10 * sc, .35)]) * .5 + .3, 0, 1)
        a = mix(a, c3, warp(cl, dx, dy) * (.55 if kind == 'lemon' else .3))
    h = np.zeros(shape)
    if kind in ('honey', 'cherry'):
        # sun spangles: little bright discs at random angles with a gold-white face and a dark rim
        m = Mask(shape, 2); rim = Mask(shape, 2)
        nsp = int(12 * shape[0] * shape[1] / 512 ** 2)
        for _ in range(nsp):
            cx_, cy_ = rng.uniform(0, shape[1]), rng.uniform(0, shape[0]); R = rng.uniform(2.5, 8) * sc; e = rng.uniform(.15, .9); t = rng.uniform(0, math.pi)
            pts = [(cx_ + math.cos(t) * R * math.cos(u) - math.sin(t) * R * e * math.sin(u), cy_ + math.sin(t) * R * math.cos(u) + math.cos(t) * R * e * math.sin(u)) for u in np.linspace(0, 2 * math.pi, 28)]
            rim.poly(pts); m.poly([(cx_ + (px - cx_) * .8, cy_ + (py - cy_) * .8) for px, py in pts])
        mv, rv = m.get(), rim.get()
        a = mix(a, a * .55, rv - mv)
        sheen = np.clip(.6 + .4 * noise(shape, 2 * sc, 1), 0, 1)
        a = mix(a, C('#fff0b8') * sheen[..., None] + C('#e0a040') * (1 - sheen[..., None]), mv * .85)
        # bubbles and specks
        bm = np.zeros(shape); nb = int(25 * shape[0] * shape[1] / 512 ** 2)
        bm[rng.integers(0, shape[0], nb), rng.integers(0, shape[1], nb)] = 1
        b1 = gaussian_filter(bm, 1.2 * sc) * 25; b2 = gaussian_filter(bm, .6 * sc) * 8
        a = mix(a, C('#fff6d8'), np.clip(b1 - b2 * 1.5, 0, 1) * .7)
        sp = np.zeros(shape); ns = int(60 * shape[0] * shape[1] / 512 ** 2)
        sp[rng.integers(0, shape[0], ns), rng.integers(0, shape[1], ns)] = 1
        a = mix(a, C('#2a0e02'), np.clip(gaussian_filter(sp, .7) * 6, 0, 1) * .8)
    return np.clip(a, 0, 255), h


def silver_alb(shape, tarnish=None):
    a = np.tile(C('#dcdcd6'), shape + (1,)).astype(float) * (.94 + .06 * noise(shape, 1.5, 1))[..., None]
    if tarnish is not None: a = mix(a, C('#3a3834'), tarnish)
    return a


def filigree(shape, cx, cy, R, n=8, w=2.4, ss=4):
    """silver filigree rosette: n S-scrolls round a ring, granules at their ends → mask"""
    m = Mask(shape, ss)
    m.ring(cx, cy, R * .42, w); m.ring(cx, cy, R * .98, w)
    for i in range(n):
        t = i / n * 2 * math.pi
        # a spiral from the inner ring outward, curling back
        pts = []
        for j in range(40):
            u = j / 39
            rr = R * (.42 + .5 * u); aa = t + .9 * math.sin(u * math.pi) * .8 + u * .35
            pts.append((cx + math.cos(aa) * rr, cy + math.sin(aa) * rr))
        m.line(pts, w)
        # the curl at the outer end
        ex, ey = pts[-1]; tt = t + .35
        cur = [(ex + math.cos(tt + 1.8 + v * 4.2) * R * .12 * (1 - v * .6) - math.cos(tt + 1.8) * R * .12, ey + math.sin(tt + 1.8 + v * 4.2) * R * .12 * (1 - v * .6) - math.sin(tt + 1.8) * R * .12) for v in np.linspace(0, 1, 18)]
        m.line(cur, w * .9)
        gx, gy = cx + math.cos(t + math.pi / n) * R * .76, cy + math.sin(t + math.pi / n) * R * .76
        m.circle(gx, gy, w * 1.25)
    return m.get()


def interlace_band(top, b0, b1, P, wid, seed_=0):
    """two silver strands weaving along every side between b0 and b1 px from the edge (over / under at each crossing),
       a small ring at each crossing → (strand mask, shadow mask)"""
    N = top.N; dist, side = sides_of(top); y, x = grid_xy(top.shape)
    along = np.where(side == 0, x, np.where(side == 1, y, np.where(side == 2, N - 1 - x, N - 1 - y)))
    v = dist - (b0 + b1) / 2; A = (b1 - b0) / 2 - wid
    L = N - 2 * b0; Pn = L / max(1, round(L / P))   # a whole number of waves along each side
    u = along - b0
    fa = A * np.sin(2 * np.pi * u / Pn); fb = -fa
    slope = np.abs(A * 2 * np.pi / Pn * np.cos(2 * np.pi * u / Pn))
    da = np.abs(v - fa) / np.sqrt(1 + slope ** 2); db = np.abs(v - fb) / np.sqrt(1 + slope ** 2)
    m = np.round(u / (Pn / 2)).astype(int); topA = (m % 2 == 0)
    sa = np.clip(wid / 2 - da + .5, 0, 1); sb = np.clip(wid / 2 - db + .5, 0, 1)
    gap = 2.5
    ua = np.where(topA, sa, sa * np.clip(db - wid / 2 - gap, 0, 1)); ub = np.where(topA, sb * np.clip(da - wid / 2 - gap, 0, 1), sb)
    inband = (dist > b0 - 1) & (dist < b1 + 1)
    st = np.maximum(ua, ub) * inband
    # a midline groove down each strand (the twisted wire look)
    mid = np.maximum(ua * np.clip(1 - np.abs(v - fa) / 1.2, 0, 1), ub * np.clip(1 - np.abs(v - fb) / 1.2, 0, 1)) * inband
    return st, mid


def amber_board():
    seed(303)
    T = Top('amber'); N = T.N; sh = T.shape; k = T.k
    dist, side = sides_of(T); y, x = grid_xy(sh)
    U = lambda u: u * k
    # the frame: ebonised wood, a faint grain under a black lacquer
    a1, h1 = wood(sh, 30, C('#211814'), C('#120c0a'), C('#060404'), warpk=10, pore=.1, axis=0)
    a2, h2 = wood(sh, 30, C('#211814'), C('#120c0a'), C('#060404'), warpk=10, pore=.1, axis=1)
    hz = (side % 2 == 0); alb = np.where(hz[..., None], a1, a2); h = np.where(hz, h1, h2) * .2
    rough = np.full(sh, .35); metal = np.zeros(sh)
    # silver fillets and the knot band
    for (e0, e1) in [(U(.16), U(.19)), (U(.70), U(.73)), (U(.84), U(.865))]:
        f = np.clip(np.minimum(dist - e0, e1 - dist) + .5, 0, 1)
        alb = mix(alb, silver_alb(sh), f); metal = np.maximum(metal, f); rough = rough * (1 - f) + .22 * f
        h = h + f * .02
    st, mid = interlace_band(T, U(.25), U(.64), U(.62), U(.075))
    alb = mix(alb, silver_alb(sh), st); alb = mix(alb, C('#5a5852'), mid * .7)
    metal = np.maximum(metal, st); rough = rough * (1 - st) + .24 * st; h = h + gaussian_filter(st, 1.2) * .05 - mid * .01
    # corner medallions: a white-amber disc in a silver bezel with a filigree rosette
    for cx_, cy_ in [(U(.445), U(.445)), (N - U(.445), U(.445)), (U(.445), N - U(.445)), (N - U(.445), N - U(.445))]:
        R = U(.27); d = np.hypot(x - cx_, y - cy_)
        bez_ = np.clip(R + 3 - d + .5, 0, 1); inner = np.clip(R - 3 - d + .5, 0, 1)
        clr_ = np.clip(U(.36) - d + .5, 0, 1)   # clear the knots under it
        alb = mix(alb, C('#0e0a08'), clr_); metal = metal * (1 - clr_); h = h * (1 - clr_)
        alb = mix(alb, silver_alb(sh), bez_); metal = np.maximum(metal, bez_); rough = rough * (1 - bez_) + .22 * bez_
        cab, _ = amber(sh, 'cherry', 1.0)
        dome = np.sqrt(np.clip(1 - (d / max(R - 3, 1)) ** 2, 0, 1))
        alb = mix(alb, cab * (.75 + .35 * dome)[..., None], inner); metal = metal * (1 - inner); rough = rough * (1 - inner) + .08 * inner
        h = h + bez_ * .03 + inner * dome * .12
        fil = filigree(sh, cx_, cy_, U(.34), n=8, w=2.2) * (1 - bez_) * (d > R)
        alb = mix(alb, silver_alb(sh), fil); metal = np.maximum(metal, fil); h = h + fil * .03; rough = rough * (1 - fil) + .25 * fil
    fld = dist >= U(.865)
    ga, _ = amber(sh, 'honey', 1.4)
    alb = np.where(fld[..., None], ga, alb); rough = np.where(fld, .1, rough); metal = np.where(fld, 0, metal); h = np.where(fld, 0, h)
    exp_maps('3d-amber', alb, h * 4, rough, metal, k=1.0, qn=90)
    if 'preview' in sys.argv: preview(alb, h * 4, rough, metal, name='amber-top.png')
    # ---- atlas: swatches honey (A) and lemon (B), cherry for the attackers' squares, the refuges in white amber and filigree
    at = Atlas(); s512 = (512, 512)
    a, _ = amber(s512, 'honey', 1.0, (.7, .07)); at.put(0, 512, a, np.zeros(s512), np.full(s512, .08), np.zeros(s512), np.ones(s512))
    a, _ = amber(s512, 'honey', 1.2, (.6, .07)); at.put(512, 512, a, np.zeros(s512), np.full(s512, .1), np.zeros(s512), np.ones(s512))
    s = (256, 256); a, _ = amber(s, 'cherry', .7); at.put(512, 0, a, np.zeros(s), np.full(s, .08), np.zeros(s), np.ones(s))
    yy, xx = grid_xy(s)
    for slot, throne in ((0, False), (256, True)):
        a, _ = amber(s, 'white', .6); r = np.full(s, .14); m = np.zeros(s); hh = np.zeros(s)
        d = np.hypot(xx - 127.5, yy - 127.5)
        fil = filigree(s, 127.5, 127.5, 104 if throne else 96, n=8 if throne else 6, w=5.5)
        if throne:
            Rc = 34; bez_ = np.clip(Rc + 5 - d + .5, 0, 1); inner = np.clip(Rc - d + .5, 0, 1)
            cab, _ = amber(s, 'cherry', .5); dome = np.sqrt(np.clip(1 - (d / Rc) ** 2, 0, 1))
            fil = np.maximum(fil * (d > Rc + 5), bez_ - inner)
            a = mix(a, cab * (.7 + .4 * dome)[..., None], inner); hh = hh + inner * dome * .5; r = r * (1 - inner) + .06 * inner
        else:
            fil = np.maximum(fil, np.clip(14 - d + .5, 0, 1))
        ol = np.clip(gaussian_filter(fil, 2.2) * 2.2 - fil, 0, 1)   # the wire's shadow line on the amber
        a = mix(a, a * .5, ol)
        a = mix(a, silver_alb(s), fil); m = np.maximum(m, fil); r = r * (1 - fil) + .22 * fil; hh = hh + gaussian_filter(fil, 1) * .2
        frame_ = (np.maximum(np.abs(xx - 127.5), np.abs(yy - 127.5)) > 118).astype(float)
        a = mix(a, silver_alb(s), frame_); m = np.maximum(m, frame_)
        at.put(slot, 0, a, hh, r, m, np.ones(s))
    def prof(t):
        t = np.asarray(t, float); n = t.size
        w = .62; g = np.clip(1 - (t / w) ** 2, 0, 1)
        c = np.tile(C('#dcdcd6'), (n, 1)) * (.8 + .2 * np.sqrt(g))[:, None]
        edge = np.clip(1 - np.abs(np.abs(t) - w) / .14, 0, 1)
        c = c * (1 - .7 * edge)[:, None]
        a = np.clip((w + .14 - np.abs(t)) / .12, 0, 1)
        return c, np.sqrt(g) * .25, np.full(n, .22), (np.abs(t) < w).astype(float), a
    put_lines(at, prof)
    at.save('amber')
    # ---- sides: black lacquer, a silver bead under the top edge
    s = (128, 1024); a, hh = wood(s, 30, C('#211814'), C('#120c0a'), C('#060404'), warpk=10, pore=.1, axis=0); hh = hh * .2
    r = np.full(s, .35); m = np.zeros(s)
    yy = np.arange(128)[:, None] / 127.0 * np.ones(s)
    bead = np.abs(yy - .12) < .035
    a = np.where(bead[..., None], silver_alb(s), a); m = np.where(bead, 1, m); r = np.where(bead, .22, r)
    hh = hh + np.where(bead, np.sqrt(np.clip(1 - ((yy - .12) / .035) ** 2, 0, 1)) * .6, 0)
    _save(a, '3d-amber-s.webp', 90); n_ = normals(hh * 4); _save((n_ * .5 + .5) * 255, '3d-amber-sn.webp', 94)
    _save(np.dstack([np.full(s, 255.), r * 255, m * 255]), '3d-amber-sr.webp', 90)


# =========================================================================================== teak (Danish modern)
def teak(shape, axis=0, tone=1.0):
    """oiled teak: golden brown, straight close grain, the fine dark mineral lines teak is known by, an oily depth"""
    if axis == 1:
        a, h = teak(shape[::-1], 0, tone); return a.transpose(1, 0, 2), h.T
    a, h = wood(shape, 9, C('#c38d56') * tone, C('#a46c3a') * tone, C('#7a4a22') * tone, warpk=3, pore=.22)
    rib = np.sin((grid_xy(shape)[0] + noise(shape, 0, 6, aniso=(4, 120))) / 46 * 2 * np.pi)   # quarter-sawn: a soft ribbon of light and dark bands
    a = a * (1 + .045 * rib)[..., None]
    y, x = grid_xy(shape)
    ml = np.clip(noise(shape, 0, 1, aniso=(.55, 90)) - 1.9, 0, 1)   # the mineral streaks: thin, long, dark
    a = mix(a, C('#3e2410') * tone, ml * .75)
    a = a * (.96 + .05 * noise(shape, 0, 1, aniso=(25, 140)))[..., None]   # the oil: a soft depth that changes along the board
    return np.clip(a, 0, 255), h * .35 - ml * .03


def fumed_oak(shape, axis=0):
    """fumed (ammonia-darkened) white oak, quarter-sawn: smoky brown, the silver-grey ray flecks across the grain"""
    if axis == 1:
        a, h = fumed_oak(shape[::-1]); return a.transpose(1, 0, 2), h.T
    a, h = wood(shape, 24, C('#5e4330'), C('#463121'), C('#2a1b10'), warpk=9, pore=.55)
    fl = np.clip(noise(shape, 0, 1, aniso=(1.4, 7)) - 1.25, 0, 1)   # the rays: short flakes along the grain
    a = mix(a, C('#8a7562'), fl * .55)
    return np.clip(a, 0, 255), h + fl * .03


def sterling(shape, along=0, tarnish=0.0):
    """satin sterling: cool white, brushed along the work (axis 0: x), a breath of tarnish in the low places"""
    a = np.tile(C('#d9dadb'), shape + (1,)).astype(float)
    br = noise(shape, 0, 1, aniso=(.5, 30) if along == 0 else (30, .5))
    a = a * (.95 + .035 * br + .02 * noise(shape, 3, 1))[..., None]
    return a, br * .004


def blossom(shape, cx, cy, R, n=5, rot=0.0):
    """a repoussé blossom (the silversmith's flower): n domed petals round a bud ringed with granules → height 0..1"""
    y, x = grid_xy(shape); dx, dy = x - cx, y - cy; r = np.hypot(dx, dy) / R; th = np.arctan2(dy, dx) - rot
    h = np.zeros(shape)
    for i in range(n):
        c = i / n * 2 * math.pi; d = np.angle(np.exp(1j * (th - c)))
        u = np.clip((r - .26) / .7, 0, 1); wid = .62 * np.sin(np.pi * np.clip(u, 0, 1) ** .8) + .02
        lat = np.abs(d) / (wid * math.pi / n * 1.9 + 1e-6)
        pet = np.sqrt(np.clip(1 - lat ** 2, 0, 1)) * np.sin(np.pi * u) ** .6 * (r > .24) * (r < .97)
        vein = np.exp(-(d / .03) ** 2) * (u > .15) * (u < .8) * .25
        h = np.maximum(h, pet * .8 - vein * pet)
    bud = np.sqrt(np.clip(1 - (r / .2) ** 2, 0, 1))
    h = np.maximum(h, bud)
    for i in range(10):
        a = i / 10 * 2 * math.pi + .3; gx, gy = cx + math.cos(a + rot) * R * .24, cy + math.sin(a + rot) * R * .24
        g = np.hypot(x - gx, y - gy) / (R * .045); h = np.maximum(h, np.sqrt(np.clip(1 - g ** 2, 0, 1)) * .55)
    return h


def hammered(shape, cell=9.0, s_=0):
    """the planished surface: shallow overlapping dents → height (≤ 0)"""
    m = np.zeros(shape); n = int(shape[0] * shape[1] / cell ** 2 * .9)
    yy = rng.integers(0, shape[0], n); xx = rng.integers(0, shape[1], n); m[yy, xx] = rng.uniform(.6, 1.2, n)
    return -gaussian_filter(m, cell * .45) * cell * cell * .9


def teak_board():
    seed(707)
    T = Top('teak'); N = T.N; sh = T.shape; k = T.k
    dist, side = sides_of(T); y, x = grid_xy(sh)
    U = lambda u: u * k
    # the frame: fumed oak, mitred (dark against the teak field and the table)
    a1, h1 = fumed_oak(sh, 0); a2, h2 = fumed_oak(sh, 1)
    hz = (side % 2 == 0); alb = np.where(hz[..., None], a1, a2); h = np.where(hz, h1, h2)
    rough = np.full(sh, .5); metal = np.zeros(sh)
    mit = np.minimum(np.abs(y - x), np.abs(y - (N - 1 - x)))
    alb = mix(alb, alb * .6, (1 - sm(0, 1.4, mit)) * (dist < T.f0) * .7)
    sv1, _ = sterling(sh, 0); sv2, _ = sterling(sh, 1); sv = np.where(hz[..., None], sv1, sv2)
    def fillet(e0, e1):
        global_ = np.clip(np.minimum(dist - e0, e1 - dist) + .5, 0, 1)
        return global_
    # the bead row runs between sterling fillets; one more near the edge, one at the field
    fil = np.zeros(sh)
    for e0, e1 in [(U(.11), U(.13)), (U(.28), U(.30)), (U(.52), U(.54)), (U(.865), U(.885))]: fil = np.maximum(fil, fillet(e0, e1))
    # the beads: sterling half-spheres along the strip, a whole number per side
    L = N - 2 * U(.41); n_b = int(round(L / U(.205))); P = L / n_b
    along = np.where(side == 0, x, np.where(side == 1, y, np.where(side == 2, N - 1 - x, N - 1 - y))) - U(.41)
    v = dist - U(.41); ph = (along / P) % 1 - .5
    rb = U(.055); bd = np.hypot(ph * P, v) / rb
    bead = np.clip((1 - bd) * rb + .5, 0, 1) * (along > -rb) * (along < L + rb) * (dist < U(.6))
    dome = np.sqrt(np.clip(1 - bd ** 2, 0, 1))
    # the corner bosses: a sterling disc with a repoussé blossom (clears the beads round it)
    boss = np.zeros(sh); bh = np.zeros(sh)
    for cx_, cy_, rot in [(U(.41), U(.41), 0), (N - U(.41), U(.41), .6), (U(.41), N - U(.41), 1.2), (N - U(.41), N - U(.41), 1.8)]:
        R = U(.19); d = np.hypot(x - cx_, y - cy_)
        clr_ = np.clip(U(.24) - d + .5, 0, 1); bead = bead * (1 - clr_); fil = fil * (1 - np.clip(U(.215) - d + .5, 0, 1))
        disc = np.clip(R - d + .5, 0, 1); boss = np.maximum(boss, disc)
        bh = np.maximum(bh, disc * (blossom(sh, cx_, cy_, R * .86, 5, rot) * .9 + .15 * np.sqrt(np.clip(1 - (d / R) ** 2, 0, 1))))
        rim = np.clip(1 - np.abs(d - R + 2) / 2.2, 0, 1) * (d < R + 1); bh = np.maximum(bh, rim * .45)
    met = np.maximum(np.maximum(fil, bead), boss)
    alb = mix(alb, sv, met); metal = np.maximum(metal, met); rough = rough * (1 - met) + .3 * met
    occ = np.clip(gaussian_filter(bh, 3) - bh, 0, 1)   # the recesses of the blossom: a little darker
    alb = mix(alb, alb * .55, occ * boss * 1.2)
    sh_ = np.clip(gaussian_filter(bead + boss, 3) - (bead + boss), 0, 1)   # each bead's / boss's soft shadow on the wood
    alb = mix(alb, alb * .55, sh_ * (1 - met) * 1.4)
    h = h * (1 - met) + fil * .015 + bead * dome * .5 + bh * .55 * boss
    fld = dist >= U(.885)
    fa, fh = teak(sh, 0)
    alb = np.where(fld[..., None], fa, alb); h = np.where(fld, fh, h); rough = np.where(fld, .44, rough); metal = np.where(fld, 0, metal)
    exp_maps('3d-teak', alb, h * 3, rough, metal, k=1.0, qn=76)
    if 'preview' in sys.argv: preview(alb, h * 3, rough, metal, name='teak-top.png')   # (the preview's light exaggerates the grain)

    # ---- atlas: A teak along, B teak across (the parquet), the start squares fumed oak, the refuges sterling plaques
    at = Atlas(); s512 = (512, 512)
    a, hh = teak(s512, 0); at.put(0, 512, a, hh * 6, np.full(s512, .44), np.zeros(s512), np.ones(s512))
    a, hh = teak(s512, 1); at.put(512, 512, a, hh * 6, np.full(s512, .44), np.zeros(s512), np.ones(s512))
    s = (256, 256); a, hh = fumed_oak(s, 0); at.put(512, 0, a, hh * 6, np.full(s, .5), np.zeros(s), np.ones(s))
    yy, xx = grid_xy(s)
    for slot, throne in ((0, False), (256, True)):
        a, hh = fumed_oak(s, 0); hh = hh * 6; r = np.full(s, .5); m = np.zeros(s)
        sv_, br = sterling(s, 0)
        d = np.hypot(xx - 127.5, yy - 127.5); sq = np.maximum(np.abs(xx - 127.5), np.abs(yy - 127.5))
        if throne:   # a planished sterling plaque, a fillet round it, the blossom raised in the middle
            pl = np.clip(104 - sq + .5, 0, 1); fr = np.clip(1 - np.abs(sq - 114) / 2.5, 0, 1)
            hm = hammered(s, 12) * .012
            bl = blossom(s, 127.5, 127.5, 70, 6, .25)
            mt = np.maximum(pl, fr)
            a = mix(a, np.tile(C('#dcdddf'), s + (1,)) * (.99 + .6 * hm)[..., None], mt); m = mt; r = r * (1 - mt) + .28 * mt
            occ = np.clip(gaussian_filter(bl, 2.5) - bl, 0, 1); a = mix(a, a * .45, occ * pl * 2.2)
            hh = hh * (1 - mt) + (hm * .5 + bl * 1.0) * pl + fr * .15
        else:   # a sterling disc with a five-petal blossom on the fumed oak, a fine square fillet inset
            dc = np.clip(70 - d + .5, 0, 1); fr = np.clip(1 - np.abs(sq - 112) / 2.2, 0, 1)
            bl = blossom(s, 127.5, 127.5, 60, 5, 0)
            mt = np.maximum(dc, fr)
            a = mix(a, np.tile(C('#dcdddf'), s + (1,)), mt); m = mt; r = r * (1 - mt) + .28 * mt
            occ = np.clip(gaussian_filter(bl, 2.5) - bl, 0, 1); a = mix(a, a * .45, occ * dc * 2.2)
            shd = np.clip(gaussian_filter(dc, 4) - dc, 0, 1); a = mix(a, a * .5, shd * 1.5)
            hh = hh * (1 - mt) + (bl * 1.0 + .2 * np.sqrt(np.clip(1 - (d / 70) ** 2, 0, 1))) * dc + fr * .12
        at.put(slot, 0, a, hh, r, m, np.ones(s))
    def prof(t):   # sterling stringing: a satin strip with a fine dark joint either side
        t = np.asarray(t, float); n = t.size
        w = .5; g = (np.abs(t) < w).astype(float)
        c = np.tile(C('#d9dadb'), (n, 1)) * (.86 + .14 * np.sqrt(np.clip(1 - (t / w) ** 2, 0, 1)))[:, None]
        jt = np.clip(1 - np.abs(np.abs(t) - w - .06) / .08, 0, 1)
        c = c * (1 - .75 * jt)[:, None]
        a = np.clip((w + .16 - np.abs(t)) / .1, 0, 1)
        return c, g * .12, np.full(n, .3), g, a
    put_lines(at, prof)
    at.save('teak')
    # ---- sides: fumed oak along the edge, a sterling fillet under the top
    s = (128, 1024); a, hh = fumed_oak(s, 0); r = np.full(s, .5); m = np.zeros(s)
    yy = np.arange(128)[:, None] / 127.0 * np.ones(s)
    bead = np.abs(yy - .12) < .022
    sv_, _ = sterling(s, 0)
    a = np.where(bead[..., None], sv_, a); m = np.where(bead, 1, m); r = np.where(bead, .3, r)
    hh = hh + np.where(bead, np.sqrt(np.clip(1 - ((yy - .12) / .022) ** 2, 0, 1)) * .5, 0)
    _save(a, '3d-teak-s.webp', 90); n_ = normals(hh * 4); _save((n_ * .5 + .5) * 255, '3d-teak-sn.webp', 94)
    _save(np.dstack([np.full(s, 255.), r * 255, m * 255]), '3d-teak-sr.webp', 90)


# =========================================================================================== sami
def masur(shape, axis=0):
    """masur (curly) birch: honey-gold with the dark flame flecks of its figure"""
    a, h = wood(shape, 22, C('#d2a062'), C('#b47c42'), C('#8e5a2a'), warpk=22, pore=.05, axis=axis)
    y, x = grid_xy(shape)
    dx = fbm(shape, [(14, 5), (4, 1.5)]); dy = fbm(shape, [(14, 5), (4, 1.5)])
    # the flecks: many small dark flames, thin, twisting with the figure
    fl = warp(noise(shape, 0, 1, aniso=((.9, 3.2) if axis == 0 else (3.2, .9))), dx, dy)
    fleck = sm(1.9, 2.7, fl) * np.clip(.55 + .6 * noise(shape, 18, 1), 0, 1)
    a = mix(a, C('#6a3a18'), fleck * .9)
    a = mix(a, C('#e8bc78'), sm(1.0, 1.8, warp(noise(shape, 4, 1), dx, dy)) * .2)
    return a, h * .6 - fleck * .05


def leather(shape, base=C('#7c4a2a'), sc=1.0):
    """willow-bark tanned reindeer hide: warm brown, a fine pebbled grain, soft creases, darker where handled"""
    a = np.tile(base, shape + (1,)).astype(float)
    tone = fbm(shape, [(80 * sc, 1), (25 * sc, .5)])
    a = a * (1 + .04 * tone)[..., None]
    peb = noise(shape, 1.1 * sc, 1)
    cre = np.abs(fbm(shape, [(14 * sc, 1), (5 * sc, .4)]))
    crease = np.clip(1 - cre / .12, 0, 1)
    a = a * (1 - .12 * crease - .03 * peb)[..., None]
    a = mix(a, C('#5a3420'), sm(1.2, 2.6, fbm(shape, [(60 * sc, 1)])) * .08)
    pores = np.clip(noise(shape, .6, 1) - 1.8, 0, 1)
    a = a * (1 - .25 * pores)[..., None]
    h = peb * .02 - crease * .05 - pores * .04 + tone * .01
    return np.clip(a, 0, 255), h


def twist_tile(L, W, twists=3, col=C('#b9bbb8'), shadow=C('#3a2a20'), couch=C('#b02a26')):
    """a couched pewter thread along x: L × W px, twisted (diagonal highlights), one red wool couching stitch at the end"""
    y, x = grid_xy((W, L)); t = (y + .5) / W * 2 - 1
    w = .42
    body = np.clip((w - np.abs(t)) / .1, 0, 1)
    tw = .5 + .5 * np.sin((x / L * twists * 2 + t * .9) * 2 * np.pi)
    rnd_ = np.sqrt(np.clip(1 - (t / w) ** 2, 0, 1))
    c = col * (.55 + .35 * rnd_ + .25 * tw)[..., None]
    hgt = rnd_ * .5 + tw * .12
    # the couching stitch: a short red wool wrap across the thread near the end of the tile
    cx = L * .92; st = np.clip(1 - np.abs(x - cx) / (W * .14), 0, 1) * (np.abs(t) < .62)
    stw = st > 0
    c = np.where(stw[..., None], couch * (.6 + .5 * st)[..., None], c)
    hgt = np.where(stw, .55 + st * .2, hgt)
    alpha = np.maximum(body, (st > 0) * 1.0)
    # a faint shadow on the hide beside the thread
    sh = np.clip((.62 - np.abs(t)) / .2, 0, 1) * (1 - alpha)
    c = mix(c, shadow, sh)
    alpha = np.maximum(alpha, sh * .45)
    metal = body * (1 - stw)
    rough = np.where(stw, .85, .38)
    return c, hgt, rough, metal, alpha


def sami():
    seed(404)
    T = Top('sami'); N = T.N; sh = T.shape; k = T.k
    dist, side = sides_of(T); y, x = grid_xy(sh)
    U = lambda u: u * k
    along = np.where(side == 0, x, np.where(side == 1, y, np.where(side == 2, N - 1 - x, N - 1 - y)))
    # the frame: masur birch, mitred
    a1, h1 = masur(sh, 0); a2, h2 = masur(sh, 1)
    hz = side % 2 == 0
    alb = np.where(hz[..., None], a1, a2); h = np.where(hz, h1, h2)
    rough = np.full(sh, .55); metal = np.zeros(sh)
    mit = np.minimum(np.abs(y - x), np.abs(y - (N - 1 - x)))
    alb = mix(alb, alb * .6, (1 - sm(0, 1.4, mit)) * (dist < U(.58)) * .9)
    # engraved knife-handle patterns (cut and rubbed with soot): a zigzag between rows of little triangles, a fine border line
    e = Mask(sh, 2)
    b0, b1 = U(.1), U(.48); mid_ = (b0 + b1) / 2; A = (b1 - b0) * .18
    L = N - 2 * U(.58); per = L / round(L / U(.3))
    for sd in range(4):
        def P(u, v):   # side-local (along, inward) → px
            if sd == 0: return (u, v)
            if sd == 1: return (N - 1 - v, u)
            if sd == 2: return (N - 1 - u, N - 1 - v)
            return (v, N - 1 - u)
        u0, u1 = U(.58), N - U(.58)
        # border lines
        for v in (b0, b1): e.line([P(u0 - U(.05), v), P(u1 + U(.05), v)], 2.2)
        # zigzag
        zz = []; m_ = int(round((u1 - u0) / per * 2))
        for j in range(m_ + 1): zz.append(P(u0 + j * per / 2, mid_ + (A if j % 2 else -A)))
        e.line(zz, 2.4)
        # little filled triangles along both borders, between the zigzag's points
        for j in range(int(round((u1 - u0) / per))):
            uc = u0 + (j + .5) * per
            tw = per * .22
            e.poly([P(uc - tw, b0 + 1), P(uc + tw, b0 + 1), P(uc, b0 + tw * 1.1)])
            e.poly([P(uc - tw + per / 2, b1 - 1), P(uc + tw + per / 2, b1 - 1), P(uc + per / 2, b1 - tw * 1.1)]) if uc + per / 2 < u1 else None
        # a cross-hatched lozenge at each corner of the frame
    cut = e.get()
    for cx_, cy_ in [(U(.29), U(.29)), (N - U(.29), U(.29)), (U(.29), N - U(.29)), (N - U(.29), N - U(.29))]:
        cm = Mask(sh, 3); R = U(.19)
        cm.line([(cx_, cy_ - R), (cx_ + R, cy_), (cx_, cy_ + R), (cx_ - R, cy_), (cx_, cy_ - R)], 2.4)
        for q in range(-3, 4):
            o = q * R / 4
            cm.line([(cx_ - R / 2 + o / 2 + R / 2 - R / 2, cy_ - R / 2 - o / 2 + R / 2 - R / 2)], 1) if False else None
        cut = np.maximum(cut, cm.get())
        dd = np.abs(x - cx_) + np.abs(y - cy_)
        hatch = ((np.abs(((x - y) % 11) - 5.5) < 1.1) | (np.abs(((x + y) % 11) - 5.5) < 1.1)) & (dd < R * .82)
        cut = np.maximum(cut, gaussian_filter(hatch.astype(float), .6))
    fr = dist < U(.58)
    cut = cut * fr
    alb = mix(alb, C('#2a160a'), cut * .9); h = h - cut * .12; rough = rough * (1 - cut) + .8 * cut
    # the hide: from .58 in
    la, lh = leather(sh)
    hide = dist >= U(.58)
    alb = np.where(hide[..., None], la, alb); h = np.where(hide, lh, h); rough = np.where(hide, .72, rough)
    # a shadow where the hide meets the frame, and the thong lacing that holds it (a whip stitch over the joint)
    jn = np.clip(1 - np.abs(dist - U(.58)) / 3, 0, 1)
    alb = mix(alb, C('#2a1408'), jn * .8); h = h - jn * .1
    th = Mask(sh, 3); pitch = U(.16)
    for sd in range(4):
        n_ = int((N - 2 * U(.62)) / pitch)
        for j in range(n_ + 1):
            u = U(.62) + j * pitch
            pts = [(u - U(.035), U(.52)), (u + U(.035), U(.66))]
            if sd == 1: pts = [(N - 1 - v, uu) for uu, v in pts]
            elif sd == 2: pts = [(N - 1 - uu, N - 1 - v) for uu, v in pts]
            elif sd == 3: pts = [(v, N - 1 - uu) for uu, v in pts]
            th.line(pts, U(.028))
    thv = th.get()
    sh_t = np.clip(gaussian_filter(thv, 2.5) * 1.6 - thv, 0, 1)
    alb = mix(alb, alb * .55, sh_t)
    alb = mix(alb, C('#c89a6a') * (.85 + .2 * noise(sh, 1, 1))[..., None], thv); h = h + gaussian_filter(thv, 1) * .18; rough = rough * (1 - thv) + .7 * thv
    # the woollen band: blue broadcloth, red and yellow edges, tin-thread zigzag and rhombs couched along it
    bb0, bb1 = U(.70), U(.90)
    band = np.clip(np.minimum(dist - bb0, bb1 - dist) + .5, 0, 1) * (dist > bb0 - 2)
    wv = .5 + .5 * np.sin(x * 1.3) * np.sin(y * 1.3)
    cloth = np.tile(C('#22397e'), sh + (1,)) * (.9 + .12 * wv + .05 * noise(sh, .8, 1))[..., None]
    dv = dist - bb0; W_ = bb1 - bb0
    red = (dv < W_ * .16) | (dv > W_ * .84); yel = ((dv > W_ * .16) & (dv < W_ * .24)) | ((dv > W_ * .76) & (dv < W_ * .84))
    cloth = np.where(red[..., None], np.tile(C('#b3262a'), sh + (1,)) * (.9 + .12 * wv)[..., None], cloth)
    cloth = np.where(yel[..., None], np.tile(C('#e2b23a'), sh + (1,)) * (.9 + .12 * wv)[..., None], cloth)
    alb = mix(alb, cloth, band); h = h * (1 - band) + band * (.06 + .015 * wv); rough = rough * (1 - band) + .9 * band
    tm = Mask(sh, 3); m0 = bb0 + W_ * .5; A2 = W_ * .2
    perb = U(.24)
    for sd in range(4):
        u0, u1 = U(.70), N - U(.70)
        mm = int(round((u1 - u0) / (perb / 2)))
        pts = [(u0 + j * (u1 - u0) / mm, m0 + (A2 if j % 2 else -A2)) for j in range(mm + 1)]
        if sd == 1: pts = [(N - 1 - v, uu) for uu, v in pts]
        elif sd == 2: pts = [(N - 1 - uu, N - 1 - v) for uu, v in pts]
        elif sd == 3: pts = [(v, N - 1 - uu) for uu, v in pts]
        tm.line(pts, 4.2)
    tin = tm.get() * band
    alb = mix(alb, C('#c4c6c2') * (.8 + .3 * noise(sh, .8, 1))[..., None], tin); metal = np.maximum(metal, tin); rough = rough * (1 - tin) + .35 * tin; h = h + tin * .08
    exp_maps('3d-sami', alb, h * 4, rough, metal, k=1.0, qn=76)
    if 'preview' in sys.argv: preview(alb, h * 4, rough, metal, name='sami-top.png')
    # ---- atlas
    at = Atlas(); s512 = (512, 512)
    a, hh = leather(s512); at.put(0, 512, a, hh * 4, np.full(s512, .72), np.zeros(s512), np.ones(s512))
    s = (256, 256); yy, xx = grid_xy(s); cx = cy = 127.5
    # home: a red wool cross-stitch in the middle of the square, the hide a little darker round it (handled)
    hm = Mask(s, 4)
    for q in (-1, 1):
        hm.line([(cx - 26, cy - 26 * q), (cx + 26, cy + 26 * q)], 9)
    hv = hm.get(); dk = np.clip(1 - np.hypot(xx - cx, yy - cy) / 120, 0, 1) * .35
    a = np.tile(C('#b3262a'), s + (1,)) * (.75 + .35 * noise(s, .7, 1))[..., None]
    a = mix(np.tile(C('#3a1c0c'), s + (1,)), a, hv)
    at.put(512, 0, a, hv * .5 * 4, np.full(s, .85), np.zeros(s), np.maximum(hv, dk))
    for slot, throne in ((0, False), (256, True)):
        a, hh = leather(s); hh = hh * 4; r = np.full(s, .72); m = np.zeros(s)
        tm = Mask(s, 4); wm = Mask(s, 4); bm = Mask(s, 4)
        R = 92 if throne else 84
        rh = [(cx, cy - R), (cx + R, cy), (cx, cy + R), (cx - R, cy), (cx, cy - R)]
        tm.line(rh, 7)
        r2 = R * .62; rh2 = [(cx, cy - r2), (cx + r2, cy), (cx, cy + r2), (cx - r2, cy), (cx, cy - r2)]
        tm.line(rh2, 6)
        if throne:   # an eight-armed star of tin thread over blue and red wool
            for q in range(8):
                t = q * math.pi / 4
                tm.line([(cx, cy), (cx + math.cos(t) * R * .9, cy + math.sin(t) * R * .9)], 5)
            bm.poly(rh2[:-1])
            for q in range(4):
                t = q * math.pi / 2
                wm.poly([(cx + math.cos(t) * r2, cy + math.sin(t) * r2), (cx + math.cos(t) * R, cy + math.sin(t) * R), (cx + math.cos(t + math.pi / 4) * R * .72, cy + math.sin(t + math.pi / 4) * R * .72)])
        else:
            wm.poly(rh2[:-1])
            for q in range(4):
                t = q * math.pi / 2 + math.pi / 4
                tm.circle(cx + math.cos(t) * R * .78, cy + math.sin(t) * R * .78, 8)
            tm.line([(cx - r2, cy), (cx + r2, cy)], 5); tm.line([(cx, cy - r2), (cx, cy + r2)], 5)
        wv = .5 + .5 * np.sin(xx * 1.4) * np.sin(yy * 1.4)
        wmv, bmv, tmv = wm.get(), bm.get(), tm.get()
        a = mix(a, C('#b3262a') * (.85 + .2 * wv)[..., None], wmv); a = mix(a, C('#22397e') * (.85 + .2 * wv)[..., None], bmv)
        hh = hh + (wmv + bmv) * (.2 + .06 * wv); r = r * (1 - np.maximum(wmv, bmv)) + .9 * np.maximum(wmv, bmv)
        tw = .5 + .5 * np.sin((xx + yy) * .9)
        a = mix(a, C('#c4c6c2') * (.7 + .35 * tw)[..., None], tmv); m = np.maximum(m, tmv); r = r * (1 - tmv) + .35 * tmv; hh = hh + tmv * (.4 + .1 * tw)
        at.put(slot, 0, a, hh, r, m, np.ones(s))
    # the grid line: a couched tin thread (one tile = one segment; the page lays them every .14)
    c_, h_, r_, m_, a_ = twist_tile(256, LW)
    Hs = [c_, h_ * 4, r_, m_, a_]
    Vs = [v.T if v.ndim == 2 else v.transpose(1, 0, 2) for v in Hs]
    t = (np.arange(LW) + .5) / LW * 2 - 1; ty, tx = np.meshgrid(t, t, indexing='ij')
    d = np.hypot(tx, ty); kn = np.clip((.5 - d) / .1, 0, 1)   # the crossing: a tin knot
    Xs = [np.tile(C('#c4c6c2'), (LW, LW, 1)) * (.6 + .4 * np.sqrt(np.clip(1 - (d / .5) ** 2, 0, 1)))[..., None], np.sqrt(np.clip(1 - (d / .5) ** 2, 0, 1)) * 2.4, np.full((LW, LW), .35), kn, kn]
    at.put(0, 256, *Hs); at.put(256, 256, *Vs); at.put(320, 256, *Xs)
    at.save('sami')
    # ---- sides: masur birch along the edge, a soot-filled engraved line under the top
    s = (128, 1024); a, hh = masur(s, 0); r = np.full(s, .55); m = np.zeros(s)
    yy = np.arange(128)[:, None] / 127.0 * np.ones(s)
    ln = np.abs(yy - .16) < .012
    a = np.where(ln[..., None], C('#2a160a') * np.ones(s + (3,)), a); hh = hh - ln * .2
    _save(a, '3d-sami-s.webp', 90); n_ = normals(hh * 4); _save((n_ * .5 + .5) * 255, '3d-sami-sn.webp', 90)
    _save(np.dstack([np.full(s, 255.), r * 255, m * 255]), '3d-sami-sr.webp', 90)


# =========================================================================================== oseberg
def oak(shape, axis=0, planks=None):
    """oiled oak, darkened with age: medullary flecks, open pores; planks (px widths across the grain) with dark seams"""
    a, h = wood(shape, 16, C('#8a6440'), C('#5e3e24'), C('#3a2414'), warpk=10, pore=.55, axis=axis)
    ray = np.clip(noise(shape, 0, 1, aniso=((1.2, 9) if axis == 0 else (9, 1.2))) - 1.9, 0, 1)
    a = mix(a, C('#a88058'), ray * .6)
    return a, h + ray * .04


def beast_roundel(m, cx, cy, R, w, flip=1):
    """a coiled ribbon beast (Mammen / Urnes manner): a spiral body round a lentoid-eyed head, a lappet curling off it → lines in Mask m"""
    pts = []
    for j in range(90):
        u = j / 89
        a = flip * (u * 2.15 * 2 * math.pi) + .6
        r = R * (.98 - .62 * u)
        pts.append((cx + math.cos(a) * r, cy + math.sin(a) * r))
    m.line(pts, w)
    # the head at the inner end: a teardrop with an eye, the jaws open round the body
    hx, hy = pts[-1]; a0 = math.atan2(hy - cy, hx - cx) + flip * math.pi / 2
    hd = [(hx + math.cos(a0) * R * .3 * math.cos(t) - math.sin(a0) * R * .17 * math.sin(t), hy + math.sin(a0) * R * .3 * math.cos(t) + math.cos(a0) * R * .17 * math.sin(t)) for t in np.linspace(0, 2 * math.pi, 30)]
    m.poly(hd)
    return pts[-1], a0


def oseberg():
    seed(505)
    T = Top('oseberg'); N = T.N; sh = T.shape; k = T.k
    dist, side = sides_of(T); y, x = grid_xy(sh)
    U = lambda u: u * k
    alb, h = oak(sh, 0); rough = np.full(sh, .62); metal = np.zeros(sh)
    # planks across the board (seams along x), a little uneven in tone
    seams = np.cumsum(rng.uniform(U(1.15), U(1.6), 12)); seams = seams[seams < N - U(.4)]
    for e in seams:
        sd_ = np.abs(y - e - 3 * np.sin(x / 300))
        alb = mix(alb, C('#1e120a'), np.clip(1 - sd_ / 1.6, 0, 1) * .9); h = h - np.clip(1 - sd_ / 2.2, 0, 1) * .12
    pl = np.searchsorted(seams, y)
    tone = rng.uniform(.9, 1.08, len(seams) + 2)
    alb = alb * tone[pl][..., None]
    # the carved band (Urnes / Gotland stones): two broad ribbons weaving over and under along each side,
    # whirl discs at the corners and the middle of each side covering their crossings
    b0, b1 = U(.16), U(.94); W = b1 - b0; mid_ = (b0 + b1) / 2
    along = np.where(side == 0, x, np.where(side == 1, y, np.where(side == 2, N - 1 - x, N - 1 - y)))
    v = dist - mid_; L = N - 2 * b0; u = along - b0
    uc = W / 2; Rr = W * .5
    nh = max(1, round((L / 2 - uc) / U(.5))); hp = (L / 2 - uc) / nh   # half-period: crossings land on the discs
    wid = U(.2); A = W / 2 - wid / 2 - U(.035)
    ph = (u - uc) / hp * math.pi
    fa = A * np.sin(ph); fb = -fa
    slope = np.abs(A * math.pi / hp * np.cos(ph)); nrm = np.sqrt(1 + slope ** 2)
    da = np.abs(v - fa) / nrm; db = np.abs(v - fb) / nrm
    mi = np.round((u - uc) / hp).astype(int); topA = (mi % 2 == 0)
    sa = np.clip(wid / 2 - da + .5, 0, 1); sb = np.clip(wid / 2 - db + .5, 0, 1)
    gap = 3.0
    ua = np.where(topA, sa, sa * np.clip(db - wid / 2 - gap, 0, 1)); ub = np.where(topA, sb * np.clip(da - wid / 2 - gap, 0, 1), sb)
    band = ((dist > b0) & (dist < b1)).astype(float)
    # the discs: four corners, four mid-sides
    centres = [(b0 + uc, b0 + uc), (N - 1 - b0 - uc, b0 + uc), (b0 + uc, N - 1 - b0 - uc), (N - 1 - b0 - uc, N - 1 - b0 - uc),
               (N / 2, mid_), (N / 2, N - 1 - mid_), (mid_, N / 2), (N - 1 - mid_, N / 2)]
    dd = np.full(sh, 1e9); ang = np.zeros(sh); kind = np.zeros(sh, int)
    for i, (cx_, cy_) in enumerate(centres):
        di = np.hypot(x - cx_, y - cy_); nb = di < dd
        dd = np.where(nb, di, dd); ang = np.where(nb, np.arctan2(y - cy_, x - cx_), ang); kind = np.where(nb, i, kind)
    hole = np.clip(dd - (Rr + gap) + .5, 0, 1)
    ua = ua * hole; ub = ub * hole
    st = np.maximum(ua, ub) * band
    # rounded ribbon: height from the centre line of whichever strand shows
    dc = np.where(ua >= ub, da, db) / (wid / 2)
    ridge = np.sqrt(np.clip(1 - dc ** 2, 0, 1))
    contour = np.clip(1 - np.abs(dc - .62) * wid / 2 / 1.1, 0, 1) * st          # an incised line inside each edge
    pits_ = np.zeros(sh)
    sp = U(.105)
    for which, f in ((ua, fa), (ub, fb)):
        on = (which > .5) & (np.abs(v - f) < 4)
        pp = np.clip(1 - np.hypot(((u + sp / 2) % sp) - sp / 2, (v - f) * .9) / 3.2, 0, 1) * on
        pits_ = np.maximum(pits_, pp)
    # whirl discs: a beaded rim, then curved lobes turning round a boss (four at the corners, three mid-side)
    disc = np.clip(Rr - dd + .5, 0, 1)
    rim = np.clip(1 - np.abs(dd - Rr * .87) / (Rr * .07), 0, 1)
    nbd = 28
    bead = np.clip(1 - np.hypot(dd - Rr * .87, ((ang / (2 * math.pi) * nbd) % 1 - .5) * 2 * math.pi * Rr * .87 / nbd) / (Rr * .06), 0, 1)
    arms = np.where(kind < 4, 4, 3)
    sw = np.where(kind % 2 == 0, 1.0, -1.0)
    wh = .5 + .5 * np.cos(arms * ang + sw * dd / Rr * 6.5)
    lobe = sm(.35, .6, wh) * (dd < Rr * .76) * (dd > Rr * .17)
    groove = (1 - sm(.12, .35, wh)) * (dd < Rr * .76) * (dd > Rr * .17)
    boss = np.clip(Rr * .15 - dd + .5, 0, 1); bossh = np.sqrt(np.clip(1 - (dd / (Rr * .15)) ** 2, 0, 1))
    dsurf = disc * (1 - np.clip(1 - np.abs(dd - Rr * .78) / 1.5, 0, 1))
    relief = np.maximum(st, disc)
    ground = band * (1 - relief)
    wear = np.clip(noise(sh, 14, 1) * .5 + .5, 0, 1)
    strand_c = mix(alb * 1.2, np.minimum(alb * 1.6, 255), (ridge ** 1.5 * (.7 + .1 * wear))[..., None])
    alb = mix(alb, strand_c, st)
    alb = mix(alb, C('#1a100a'), ground * .95)
    alb = mix(alb, C('#2a180c'), contour * .9)
    alb = mix(alb, C('#22140a'), pits_ * .85)
    discc = mix(alb * 1.15, np.minimum(alb * 1.6, 255), (lobe * .8 + bead * .6 + boss * .7)[..., None])
    discc = mix(discc, C('#1c110a'), (groove * .85)[..., None])
    alb = mix(alb, discc, disc[..., None] * np.ones(3))
    h = h * (1 - band) + band * (h * .3)
    h = h - ground * .9 + st * (ridge * .5) - contour * .12 - pits_ * .14
    h = h + disc * (.2 + lobe * .22 - groove * .2 + bead * .28 + rim * .1 + boss * bossh * .5) * (1 - ground)
    rough = rough * (1 - ground) + .92 * ground
    rough = rough * (1 - st) + st * (.72 - ridge * wear * .06)
    # incised frame lines either side of the band
    for e in (U(.1), U(1.0)):
        ln = np.clip(1 - np.abs(dist - e) / 1.6, 0, 1)
        alb = mix(alb, C('#1a100a'), ln * .9); h = h - ln * .3
    exp_maps('3d-oseberg', alb, h * 3, rough, metal, k=1.0, qn=76)
    if 'preview' in sys.argv: preview(alb, h * 3, rough, metal, name='oseberg-top.png')
    # ---- atlas
    at = Atlas(); s = (256, 256); yy, xx = grid_xy(s); cx = cy = 127.5
    # home: the Tiwaz rune (the warrior's arrow) cut in the middle of the square and filled with red
    rm = Mask(s, 4)
    rm.line([(cx, cy - 48), (cx, cy + 50)], 9); rm.line([(cx - 30, cy - 18), (cx, cy - 50), (cx + 30, cy - 18)], 9)
    rv = rm.get()
    a = np.tile(C('#8a2e1c'), s + (1,)) * (.9 + .1 * noise(s, 8, 1))[..., None]
    at.put(512, 0, a, -gaussian_filter(rv, 1.5) * .4 * 3, np.full(s, .85), np.zeros(s), rv)
    for slot, throne in ((0, False), (256, True)):
        a, hh = oak(s, 0); hh = hh * 3; r = np.full(s, .62); m = np.zeros(s)
        d = np.hypot(xx - cx, yy - cy); R = 80 if throne else 70
        # a carved ring sunk round the boss
        ring_ = np.clip(1 - np.abs(d - (R + 14)) / 4, 0, 1)
        a = mix(a, C('#1a100a'), ring_ * .9); hh = hh - ring_ * .6
        boss = np.clip(R - d + .5, 0, 1); dome = np.sqrt(np.clip(1 - (d / R) ** 2, 0, 1))
        g = C('#c99a48') * (.75 + .35 * dome)[..., None] * (.96 + .05 * noise(s, 6, 1))[..., None]
        # relief on the boss: a whirl of three (or four) curved ribs, a granulated rim, a central stud
        ang = np.arctan2(yy - cy, xx - cx)
        arms = 4 if throne else 3
        wh = .5 + .5 * np.cos(arms * ang + d / R * 5.0)
        rib_ = sm(.72, .9, wh) * (d < R * .8) * (d > R * .2)
        gran = ((np.abs(d - R * .9) < 5) & ((np.round(ang / (2 * math.pi) * 40) % 1) == 0))
        granm = np.zeros(s)
        for q in range(40):
            t = q / 40 * 2 * math.pi; gx, gy = cx + math.cos(t) * R * .9, cy + math.sin(t) * R * .9
            granm = np.maximum(granm, np.clip(4.2 - np.hypot(xx - gx, yy - gy), 0, 1))
        stud = np.clip(R * .16 - d + .5, 0, 1)
        g = g * (1 - .5 * (1 - rib_) * (d < R * .8) * (d > R * .2))[..., None]
        a = mix(a, g, boss)
        hh = hh * (1 - boss) + boss * (dome * 1.4 + rib_ * .6 + granm * .4 + stud * .4)
        r = r * (1 - boss) + boss * (.28 + .12 * (1 - rib_)); m = np.maximum(m, boss * .95)
        at.put(slot, 0, a, hh, r, m, np.ones(s))
    # the grid: a V-cut with a twisted silver wire hammered into it
    def prof(t):
        t = np.asarray(t, float); n = t.size
        cut = np.clip(1 - np.abs(t) / .9, 0, 1)
        wire = np.clip((.32 - np.abs(t)) / .08, 0, 1)
        c = np.tile(C('#3a2414'), (n, 1)) * (1 - .4 * cut)[:, None]
        c = c * (1 - wire[:, None]) + np.tile(C('#d4d4ce'), (n, 1)) * wire[:, None]
        hh = -cut * .5 + wire * .45
        return c, hh * 3, .62 * (1 - wire) + .3 * wire, wire, np.clip((1 - np.abs(t)) / .15, 0, 1)
    put_lines(at, prof)
    # the wire twisted: stripes along the H / V tiles
    for (x0, y0, w_, h_, horiz) in ((0, 256, 256, LW, True), (256, 256, LW, 256, False)):
        yy2, xx2 = grid_xy((h_, w_)); along = xx2 if horiz else yy2
        st = .78 + .22 * np.sin(along * .9)
        sl = (slice(y0, y0 + h_), slice(x0, x0 + w_))
        at.c[sl] = at.c[sl] * (1 - at.m[sl][..., None] * (1 - st[..., None]))
    at.save('oseberg')
    # ---- sides: oak along the edge, an incised line, the ends of the planks
    s = (128, 1024); a, hh = oak(s, 0); r = np.full(s, .62); m = np.zeros(s)
    yy = np.arange(128)[:, None] / 127.0 * np.ones(s)
    ln = np.abs(yy - .14) < .014
    a = np.where(ln[..., None], C('#1a100a') * np.ones(s + (3,)), a); hh = hh - ln * .3
    _save(a, '3d-oseberg-s.webp', 90); n_ = normals(hh * 3); _save((n_ * .5 + .5) * 255, '3d-oseberg-sn.webp', 90)
    _save(np.dstack([np.full(s, 255.), r * 255, m * 255]), '3d-oseberg-sr.webp', 90)

# =========================================================================================== steel
#   (2026-12-11, in place of the Oseberg oak — ユーザー「木材系が続いているので大きくイメージが違うものに」) the Viking swordsmith's
#   board: pattern-welded steel, etched — the cells in turn the twisted-rod herringbone of the Viking blades and the wavy
#   pattern of the folded billet —, brass wire beaten into the grid, a forged iron frame inlaid with silver and copper wire as
#   the Viking stirrups and spearheads were (a running zigzag over a copper hatch), heat-blued start squares
def damascus(shape, kind='wave', sc=1.0, tone=1.0, blue=0.0):
    """etched pattern-welded steel → albedo, height, roughness, metalness. kind 'twist': strips of twisted rod (the herringbone,
       the stripes turned the other way strip by strip), 'wave': the folded billet's wavy layers"""
    y, x = grid_xy(shape)
    if kind == 'twist':
        W = 74 * sc; st = np.floor(y / W); v = (y % W) / W
        dirn = np.where(st % 2 == 0, 1.0, -1.0)
        ph = (x + dirn * (v - .5) * W * 1.25 + noise(shape, 0, 3.5 * sc, aniso=(10 * sc, 30 * sc))) / (14 * sc)
        ph = ph + .35 * np.sin(v * np.pi) * dirn   # the stripes bow a little across the strip (the rod was round)
        lay = np.sin(ph * 2 * np.pi) + .35 * noise(shape, 0, 1, aniso=(1.2 * sc, 4 * sc))
        weld = np.exp(-((np.minimum(v, 1 - v) * W) / (1.6 * sc)) ** 2)   # the weld seam between the strips: a dark line
        lay = lay - weld * 1.6
    else:
        wv = noise(shape, 0, 16 * sc, aniso=(30 * sc, 70 * sc)) + noise(shape, 0, 4 * sc, aniso=(10 * sc, 20 * sc))
        ph = (y + wv + 5 * sc * np.sin(x / (60 * sc))) / (7.5 * sc)
        lay = np.sin(ph * 2 * np.pi) + .2 * noise(shape, 0, 1, aniso=(1.2 * sc, 8 * sc))
    lt = sm(-.35, .45, lay)   # the light (nickel-rich, polished) layers against the dark (etched) ones
    dark, light = C('#6b6f75') * tone, C('#b7babe') * tone
    if blue:   # heat-bluing: deep blue-black, the light layers a cooler steel blue with a breath of straw / purple at the edges
        dark = mix(dark, C('#151a2e'), blue); light = mix(light, C('#4d5f8c'), blue)
    a = mix(np.tile(dark, shape + (1,)), np.tile(light, shape + (1,)), lt)
    a = a * (.95 + .05 * noise(shape, 2 * sc, 1))[..., None]
    if blue:
        tint = noise(shape, 0, 1, aniso=(40 * sc, 40 * sc))
        a = mix(a, a * np.array([1.15, .9, 1.1]), np.clip(tint, 0, 1) * .35 * blue)
    h = lt * .35 + noise(shape, 1.5 * sc, .04)
    rough = .52 - .24 * lt; metal = .62 + .38 * lt
    return np.clip(a, 0, 255), h, rough, metal


def forged(shape, sc=1.0):
    """forged iron, oil-blackened: near black with a grey scale mottle and the soft dents of the hammer → alb, h, rough, metal"""
    mot = fbm(shape, [(30 * sc, .35), (4 * sc, .5), (1 * sc, .4)])
    a = mix(np.tile(C('#232427'), shape + (1,)), np.tile(C('#43454a'), shape + (1,)), np.clip(mot * .16 + .3, 0, 1))
    hm = hammered(shape, 14 * sc) * .006
    a = a * (1 + 3.0 * hm)[..., None]   # (the dents catch a little less light)
    h = hm + noise(shape, 1 * sc, .02)
    rough = np.clip(.5 + .08 * mot, .3, .7); metal = np.clip(.72 + .06 * mot, 0, 1)
    return np.clip(a, 0, 255), h, rough, metal


SILVER_W, COPPER_W, BRASS_W = C('#d6d7d8'), C('#c27a4e'), C('#cfa75e')


def steel_board():
    seed(1066)
    T = Top('steel'); N = T.N; sh = T.shape; k = T.k
    dist, side = sides_of(T); y, x = grid_xy(sh)
    U = lambda u: u * k
    alb, h, rough, metal = forged(sh)
    along = np.where(side == 0, x, np.where(side == 1, y, np.where(side == 2, N - 1 - x, N - 1 - y)))
    def line(e, w):   # an inlaid line at distance e (px) from the edge, w px wide
        return np.clip(w / 2 - np.abs(dist - e) + .5, 0, 1)
    # the inlaid band: silver lines either side, a zigzag of silver wire running over a fine copper hatch
    b0, b1 = U(.17), U(.6); bw = b1 - b0
    band = (dist > b0) & (dist < b1)
    v = (dist - b0) / bw
    L = N - 2 * b0; n_z = int(round(L / U(.36))); P = L / n_z   # a whole number of zigzags per side
    t = ((along - b0) / P) % 1.0
    zig = .2 + .6 * (1 - np.abs(t * 2 - 1))   # 0.2..0.8 across the band
    wz = 2.6 / bw
    silver = np.clip((wz / 2 - np.abs(v - zig)) * bw + .5, 0, 1) * band
    for vv in (.06, .94): silver = np.maximum(silver, np.clip(1.3 - np.abs(v - vv) * bw + .5, 0, 1) * band)
    hatch = (np.sin((along + dist) / 3.1 * np.pi) > .1).astype(float)   # copper wire laid in fine diagonal lines
    hatch = gaussian_filter(hatch, .6)
    tri = ((v < zig - wz) & (v > .1)) | ((v > zig + wz) & (v < .9))
    above = (v < zig - wz) & (v > .1)
    cu = hatch * np.where(above, 1, 0) * band
    # (the other side of the zigzag: silver dots, one in each triangle)
    tc = (np.floor((along - b0) / P) + .5) * P + b0; dd = np.hypot(along - tc, (v - .78) * bw)
    dots = np.clip(U(.035) - dd + .5, 0, 1) * band * (v > zig + wz)
    silver = np.maximum(silver, dots)
    # the corners: a forged square plate with a silver ring and a copper sun-cross (the band stops at it)
    cs_ = np.zeros(sh); cc_ = np.zeros(sh); plate = np.zeros(sh); ph = np.zeros(sh)
    for cx_, cy_ in [(U(.385), U(.385)), (N - U(.385), U(.385)), (U(.385), N - U(.385)), (N - U(.385), N - U(.385))]:
        q = np.maximum(np.abs(x - cx_), np.abs(y - cy_)); d = np.hypot(x - cx_, y - cy_)
        pl = np.clip(U(.25) - q + .5, 0, 1); plate = np.maximum(plate, pl)
        silver = silver * (1 - pl); cu = cu * (1 - pl)
        cs_ = np.maximum(cs_, np.clip(2.2 - np.abs(d - U(.17)) + .5, 0, 1) + np.clip(1.6 - np.abs(q - U(.225)) + .5, 0, 1))
        arm = (np.minimum(np.abs(x - cx_), np.abs(y - cy_)) < U(.018)) & (d < U(.135))
        cc_ = np.maximum(cc_, gaussian_filter(arm.astype(float), .7) + np.clip(U(.045) - d + .5, 0, 1))
        ph = np.maximum(ph, pl * (.08 + .02 * np.sqrt(np.clip(1 - (d / U(.3)) ** 2, 0, 1))))
    cs_ = np.clip(cs_, 0, 1); cc_ = np.clip(cc_, 0, 1)
    silver = np.maximum(silver, cs_)
    # the lines either side of the band and at the field: brass
    br = np.maximum(line(U(.075), 3.2), line(U(.905), 3.6))
    alb = mix(alb, alb * .82, plate * .5)   # the corner plates a shade lighter than the frame? no: a little darker, finer forged
    alb = mix(alb, np.tile(COPPER_W, sh + (1,)) * (.9 + .1 * noise(sh, 1, 1))[..., None], cu * .92)
    alb = mix(alb, np.tile(COPPER_W, sh + (1,)), cc_)
    alb = mix(alb, np.tile(SILVER_W, sh + (1,)) * (.95 + .05 * noise(sh, 1, 1))[..., None], silver)
    alb = mix(alb, np.tile(BRASS_W, sh + (1,)), br)
    wire = np.clip(silver + cu * .9 + cc_ + br, 0, 1)
    rough = rough * (1 - wire) + .3 * wire; metal = np.maximum(metal, wire)
    occ = np.clip(gaussian_filter(wire, 1.2) - wire, 0, 1)   # the iron beaten up round each wire: a fine dark edge
    alb = mix(alb, alb * .5, occ * 1.5)
    h = h + wire * .05 + ph
    # the field: the ground under the cells (laid over at run time) — the etched steel
    fld = dist >= U(1.0) - 1
    fa, fh, fr, fm = damascus(sh, 'wave', 1.6)
    alb = np.where(fld[..., None], fa, alb); h = np.where(fld, fh * .3, h); rough = np.where(fld, fr, rough); metal = np.where(fld, fm, metal)
    exp_maps('3d-steel', alb, h * 3, rough, metal, k=1.0, qn=76)
    if 'preview' in sys.argv: preview(alb, h * 3, rough, metal, name='steel-top.png')

    # ---- atlas: A the twisted-rod herringbone, B the wavy billet (a shade darker): the cells in turn
    at = Atlas(); s512 = (512, 512)
    a, hh, r, m = damascus(s512, 'twist', 1.0); at.put(0, 512, a, hh, r, m, np.ones(s512))
    a, hh, r, m = damascus(s512, 'wave', 1.0, tone=.8); at.put(512, 512, a, hh, r, m, np.ones(s512))
    s = (256, 256); a, hh, r, m = damascus(s, 'wave', .8, blue=1.0); at.put(512, 0, a, hh, r, m * .9, np.ones(s))
    yy, xx = grid_xy(s); d = np.hypot(xx - 127.5, yy - 127.5); sq = np.maximum(np.abs(xx - 127.5), np.abs(yy - 127.5)); th = np.arctan2(yy - 127.5, xx - 127.5)
    for slot, throne in ((0, False), (256, True)):
        a, hh, r, m = forged(s, .6)
        sv = np.clip(2.4 - np.abs(sq - 112) + .5, 0, 1)   # a silver square fillet round the cell
        if throne:   # a gilt sun-wheel: a ring, eight spokes, a domed boss — on the forged plate
            ring = np.clip(5 - np.abs(d - 78) + .5, 0, 1) + np.clip(2 - np.abs(d - 92) + .5, 0, 1)
            spk = np.clip(3.2 - np.abs(np.sin(th * 4)) * d + .5, 0, 1) * (d > 30) * (d < 76)
            boss = np.clip(34 - d + .5, 0, 1); dome = np.sqrt(np.clip(1 - (d / 34) ** 2, 0, 1))
            gold = np.clip(ring + spk + boss, 0, 1)
            cu_ = np.clip(1.8 - np.abs(d - 104) + .5, 0, 1)   # and a copper ring outside
            a = mix(a, np.tile(C('#e0b45e'), s + (1,)) * (.9 + .1 * dome)[..., None], gold)
            a = mix(a, np.tile(COPPER_W, s + (1,)), cu_); a = mix(a, np.tile(SILVER_W, s + (1,)), sv)
            wire = np.clip(gold + cu_ + sv, 0, 1)
            occ = np.clip(gaussian_filter(gold, 3) - gold, 0, 1); a = mix(a, a * .45, occ * 2)
            hh = hh + gold * .25 + boss * dome * 1.2 + (cu_ + sv) * .1
            r = r * (1 - wire) + .22 * wire; m = np.maximum(m, wire)
        else:   # a silver ring, a copper sun-cross, eight silver dots
            ring = np.clip(2.6 - np.abs(d - 64) + .5, 0, 1)
            arm = gaussian_filter(((np.minimum(np.abs(xx - 127.5), np.abs(yy - 127.5)) < 5) & (d < 52)).astype(float), .7)
            dots = np.zeros(s)
            for i in range(8):
                aa = i / 8 * 2 * math.pi + math.pi / 8; dots = np.maximum(dots, np.clip(5 - np.hypot(xx - 127.5 - math.cos(aa) * 86, yy - 127.5 - math.sin(aa) * 86) + .5, 0, 1))
            cdot = np.clip(13 - d + .5, 0, 1)
            silv = np.clip(ring + dots + sv, 0, 1); cop = np.clip(arm + cdot, 0, 1)
            a = mix(a, np.tile(COPPER_W, s + (1,)), cop); a = mix(a, np.tile(SILVER_W, s + (1,)), silv)
            wire = np.clip(silv + cop, 0, 1); occ = np.clip(gaussian_filter(wire, 1.2) - wire, 0, 1); a = mix(a, a * .5, occ * 1.5)
            hh = hh + wire * .1 + cdot * .2
            r = r * (1 - wire) + .28 * wire; m = np.maximum(m, wire)
        at.put(slot, 0, a, hh * 6, r, m, np.ones(s))
    def prof(t):   # brass wire beaten into a groove in the steel: a round strip, a dark line either side
        t = np.asarray(t, float); n = t.size
        w = .42; g = (np.abs(t) < w).astype(float)
        c = np.tile(BRASS_W, (n, 1)) * (.8 + .2 * np.sqrt(np.clip(1 - (t / w) ** 2, 0, 1)))[:, None]
        jt = np.clip(1 - np.abs(np.abs(t) - w - .07) / .09, 0, 1)
        c = c * (1 - .8 * jt)[:, None]
        a = np.clip((w + .18 - np.abs(t)) / .1, 0, 1)
        return c, g * np.sqrt(np.clip(1 - (t / w) ** 2, 0, 1)) * .25, np.full(n, .26), g, a
    put_lines(at, prof)
    at.save('steel')
    # ---- sides: forged iron along the edge, a brass line under the top
    s = (128, 1024); a, hh, r, m = forged(s, .7)
    yy = np.arange(128)[:, None] / 127.0 * np.ones(s)
    bl = np.abs(yy - .13) < .02
    a = np.where(bl[..., None], np.tile(BRASS_W, s + (1,)), a); m = np.where(bl, 1, m); r = np.where(bl, .28, r)
    hh = hh + np.where(bl, np.sqrt(np.clip(1 - ((yy - .13) / .02) ** 2, 0, 1)) * .4, 0)
    _save(a, '3d-steel-s.webp', 90); n_ = normals(hh * 4); _save((n_ * .5 + .5) * 255, '3d-steel-sn.webp', 90)
    _save(np.dstack([np.full(s, 255.), r * 255, m * 255]), '3d-steel-sr.webp', 90)


if __name__ == '__main__':
    todo = [a for a in sys.argv[1:] if a != 'preview'] or ['royal', 'mono', 'sami', 'steel', 'teak']
    for k in todo: globals()[{'amber': 'amber_board', 'teak': 'teak_board', 'steel': 'steel_board'}.get(k, k)]()
