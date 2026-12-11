#!/usr/bin/env python3
"""The 3D boards of Alquerque beside the Damascene one (atlas/models/alquerque.js, 2026-12-11). Each board's top is baked whole
(the board is 5 × 5 points for both rule sets): 7 × 8 world units (one step between points = 1), drawn at 256 px a unit
(1792 × 2048) and saved stretched to a square:
  img/3d-<look>-c|n|r.webp       2048 px: unlit albedo, normal map (OpenGL), G roughness / B metalness
  img/3d-<look>-c|n|r-h.webp     1024 px copies (phones)
  img/3d-<look>-s|sn|sr.webp     the slab's sides (u along the edge, v up); -b|bn|br: the base's sides where the board has one
  (the trays' floors are part of the top picture: the model lays a plane there with the top's material)
  boards:
    cloister   a slab of honey limestone from a cathedral cloister bench (Norwich, Gloucester, Westminster): the board cut into it
               with a mason's V-chisel, cups worn at the points, an older merels board scratched in the margin, mason's marks,
               a crack held by a lead-run iron cramp
    alhambra   Nasrid alicatado: a field of white tin-glazed zellige, the lines in black-glazed strips, cobalt stars at the points;
               a band of eight-pointed stars and crosses in green, black, honey and blue; a carved cedar frame
    triangles  modern / abstract: the 32 triangles the lines cut the field into, each its own tone of mineral plaster, the lines
               the joints between them; a chalk-white frame on a black shadow plinth, brass dots at the points
    astrolabe  a brass plate engraved like the astrolabes of Toledo (al-Zarqālī, 11th c.): the field over the projection's arcs,
               the lines inlaid in silver, degree scales along the margins, pierced star pointers in the corners
    hardedge   contemporary art, bold (2026-12-11, after shagreen, rhythm, ultra and overlap): a hard-edge supergraphic over the
               whole slab and its sides (electric blue, hot pink, lime, orange stripes, a black sun); the lines white edged in
               black
python3 alquerque/tools/gen_alq3d.py [cloister] [alhambra] [triangles] [astrolabe] [hardedge] [preview]
(uses the material helpers of board/tafl/tools/gen_tafl3d.py)"""
import os, sys, math
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, distance_transform_edt

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', '..', 'tafl', 'tools'))
import gen_tafl3d as G   # noqa: E402
from gen_tafl3d import C, mix, sm, grid_xy, warp, Mask, normals, mop   # noqa: E402

OUT = os.environ.get('ALQ_OUT') or os.path.join(HERE, '..', 'img')
os.makedirs(OUT, exist_ok=True)
G.OUT = OUT
PV = 'preview' in sys.argv

# ------------------------------------------------------------------ the board's plan (as atlas/models/alquerque.js)
K0 = 256                     # px a unit of the 2048 picture
RES = int(os.environ.get('ALQ_RES', '2'))   # drawn at RES × that (2: 512 px a unit → the 4096 KTX2 for PCs), the look kept the same
K = K0 * RES
WB, HB = 7.0, 8.0            # the slab
NW, NH = int(WB * K), int(HB * K)
SH = (NH, NW)
GZ, GW, GL, GR = 4 - 1.02, .29, 5.6, .2      # the trays: axis z = ±GZ, half width, length, corner round
RAD = .26                    # the slab's corner round

# at RES > 1 the soft, pixel-scaled things (noise, wood, ebony, blurs) are made at the 2048 picture's size and enlarged, so the
# look is that of the 2048 picture; the hard edges (lines, inlays, joints, from world coordinates) are drawn sharp at full size
SH0 = (int(HB * K0), int(WB * K0))
from scipy.ndimage import zoom as _zoom   # noqa: E402
def _up(x):
    if RES == 1: return x
    if x.ndim == 3: return np.dstack([_up(x[..., i]) for i in range(x.shape[2])])
    return _zoom(x, RES, order=3, mode='nearest')[:SH[0], :SH[1]]
_noise0, _wood0, _mac0 = G.noise, G.wood, G.macassar
def noise(shape, s, amp=1.0, wrap=False, aniso=None):
    if RES > 1 and tuple(shape) == SH: return _up(_noise0(SH0, s, amp, wrap, aniso))
    return _noise0(shape, s, amp, wrap, aniso)
def fbm(shape, scales, wrap=False):
    t = 0
    for s_, a_ in scales: t = t + noise(shape, s_, a_, wrap)
    return t
def wood(shape, *a, **k):
    if RES > 1 and tuple(shape) == SH: return tuple(_up(v) for v in _wood0(SH0, *a, **k))
    return _wood0(shape, *a, **k)
def macassar(shape, *a, **k):
    if RES > 1 and tuple(shape) == SH: return tuple(_up(v) for v in _mac0(SH0, *a, **k))
    return _mac0(shape, *a, **k)
_gf0 = gaussian_filter
def gaussian_filter(x, sigma, *a, **k):
    if RES > 1 and x.shape[:2] == SH: sigma = sigma * RES
    return _gf0(x, sigma, *a, **k)


def PX(x): return (x + WB / 2) * K


def PY(z): return (z + HB / 2) * K


YY, XX = grid_xy(SH)
XW = XX / K - WB / 2 + .5 / K   # world x of each pixel's centre
ZW = YY / K - HB / 2 + .5 / K   # world z


def seed(s): G.seed(s)


def rng(): return G.rng


# the lines: 5 rows, 5 columns and the diagonals through the points where c + r is even
PTS = [(c - 2.0, r - 2.0) for r in range(5) for c in range(5)]
SEGS = [((-2.0, r - 2.0), (2.0, r - 2.0)) for r in range(5)] + [((c - 2.0, -2.0), (c - 2.0, 2.0)) for c in range(5)]
for c in range(4):
    for r in range(4):
        SEGS.append(((c - 2.0, r - 2.0), (c - 1.0, r - 1.0)) if (c + r) % 2 == 0 else ((c - 1.0, r - 2.0), (c - 2.0, r - 1.0)))


def seg_dist(x, z, segs):
    """distance (world units) from every pixel to the nearest of the segments"""
    d = np.full(x.shape, 1e9)
    for (x0, z0), (x1, z1) in segs:
        vx, vz = x1 - x0, z1 - z0; L2 = vx * vx + vz * vz
        t = np.clip(((x - x0) * vx + (z - z0) * vz) / L2, 0, 1)
        d = np.minimum(d, np.hypot(x - x0 - t * vx, z - z0 - t * vz))
    return d


def pt_dist(x, z, pts=PTS):
    d = np.full(x.shape, 1e9)
    for (px, pz) in pts: d = np.minimum(d, np.hypot(x - px, z - pz))
    return d


def rrect_sd(x, z, cx, cz, hx, hz, r):
    """signed distance to a rounded rectangle (negative inside)"""
    qx = np.abs(x - cx) - (hx - r); qz = np.abs(z - cz) - (hz - r)
    return np.hypot(np.maximum(qx, 0), np.maximum(qz, 0)) + np.minimum(np.maximum(qx, qz), 0) - r


def tray_sd(x=None, z=None, grow=0.0):
    x = XW if x is None else x; z = ZW if z is None else z
    return np.minimum(rrect_sd(x, z, 0, -GZ, GL / 2 + grow, GW + grow, GR + grow), rrect_sd(x, z, 0, GZ, GL / 2 + grow, GW + grow, GR + grow))


EDGE = -rrect_sd(XW, ZW, 0, 0, WB / 2, HB / 2, RAD)   # distance in from the slab's edge (world units)
FIELD_IN = np.maximum(np.abs(XW), np.abs(ZW))           # 'square radius' from the centre
AA = 1.0 / K                                           # one pixel in world units (for anti-aliased masks)


def cov(sd):
    """coverage of a signed distance (world units, negative inside) → 0..1, anti-aliased over a pixel"""
    return np.clip(.5 - sd / AA, 0, 1)


def band(d, a, b):
    """coverage of a ≤ d ≤ b (d in world units)"""
    return np.clip(np.minimum(d - a, b - d) / AA + .5, 0, 1)


class Layers:
    """albedo (0–255), height (px), roughness, metalness"""
    def __init__(self, alb, h=None, r=.5, m=0.):
        self.a = alb.astype(np.float32)
        self.h = np.zeros(SH, np.float32) if h is None else h.astype(np.float32)
        self.r = np.full(SH, r, np.float32) if np.ndim(r) == 0 else r.astype(np.float32)
        self.m = np.full(SH, m, np.float32) if np.ndim(m) == 0 else m.astype(np.float32)

    def put(self, f, a=None, h=None, r=None, m=None, hadd=None):
        """lay a material where f (0..1) covers: albedo / height (set) / roughness / metalness; hadd adds to the height"""
        f = np.clip(f, 0, 1).astype(np.float32)
        if a is not None: self.a = mix(self.a, a, f)
        if h is not None: self.h = self.h * (1 - f) + np.asarray(h, np.float32) * f
        if hadd is not None: self.h = self.h + np.asarray(hadd, np.float32) * f
        if r is not None: self.r = self.r * (1 - f) + np.asarray(r, np.float32) * f
        if m is not None: self.m = self.m * (1 - f) + np.asarray(m, np.float32) * f


# ------------------------------------------------------------------ export
def _resize(arr, size):
    """float array (H, W[, 3]) → (size, size) by Lanczos, per channel"""
    if arr.ndim == 2: return np.asarray(Image.fromarray(arr.astype(np.float32), 'F').resize((size, size), Image.LANCZOS))
    return np.dstack([_resize(arr[..., i], size) for i in range(arr.shape[2])])


def _save(arr, name, q=90):
    p = os.path.join(OUT, name)
    Image.fromarray(np.clip(arr + .5, 0, 255).astype(np.uint8), 'RGB').save(p, quality=q, method=6)
    print(name, os.path.getsize(p) // 1024, 'KB')


SRC = os.environ.get('ALQ_SRC') or '/tmp/alq-src'   # the 4096 colour / normal and 2048 roughness pictures the KTX2 is baked from


def export(look, L, nk=1.0, qn=90):
    """the top: normals from the height (px of the 2048 picture) at full size, then the squares: 4096 (c, n) / 2048 (r) PNG for the
    KTX2 in SRC, and the 2048 / 1024 WebP (the stand-ins where KTX2 cannot be read)"""
    n = normals(L.h * RES, nk)
    if RES > 1:
        os.makedirs(SRC, exist_ok=True)
        def png(arr, name):
            Image.fromarray(np.clip(arr + .5, 0, 255).astype(np.uint8), 'RGB').save(os.path.join(SRC, name)); print(name, '(png)')
        png(_resize(L.a, 2048 * RES), f'3d-{look}-c.png')
        nn = _resize(n, 2048 * RES); nn /= np.maximum(np.linalg.norm(nn, axis=2, keepdims=True), 1e-6); png((nn * .5 + .5) * 255, f'3d-{look}-n.png')
        del nn
    rm = np.dstack([np.full(SH, 255.), np.clip(L.r, 0, 1) * 255, np.clip(L.m, 0, 1) * 255])
    for size, sfx in ((2048, ''), (1024, '-h')):
        _save(_resize(L.a, size), f'3d-{look}-c{sfx}.webp', 90)
        nn = _resize(n, size); nn /= np.maximum(np.linalg.norm(nn, axis=2, keepdims=True), 1e-6)
        _save((nn * .5 + .5) * 255, f'3d-{look}-n{sfx}.webp', qn)
        _save(_resize(rm, size), f'3d-{look}-r{sfx}.webp', 90)
    if PV:
        G.preview(L.a, L.h, L.r, L.m, k=nk, name=f'alq-{look}-top.png')


def export_side(name, a, h, r, m, nk=1.0):
    s = h.shape
    _save(a, f'{name}.webp', 90)
    _save((normals(h, nk) * .5 + .5) * 255, f'{name.replace("-s", "-sn").replace("-b", "-bn")}.webp', 92)
    _save(np.dstack([np.full(s, 255.), np.clip(r, 0, 1) * 255, np.clip(m, 0, 1) * 255]), f'{name.replace("-s", "-sr").replace("-b", "-br")}.webp', 90)


# =========================================================================================== cloister
def limestone(shape, base=C('#c6aa78'), sc=1.0, fossils=True):
    """oolitic limestone (Caen / Bath): honey-cream, soft clouds of tone and bedding, shell grit and the sections of shells, fine pores"""
    a = np.tile(base, shape + (1,)).astype(np.float32)
    cl = fbm(shape, [(260 * sc, 1), (90 * sc, .6), (30 * sc, .3)])
    a = a * (1 + .06 * cl)[..., None]
    bed = noise(shape, 0, 1, aniso=(40 * sc, 600 * sc))   # faint bedding along the slab
    a = a * (1 + .03 * bed)[..., None]
    a = mix(a, C('#b8925c'), np.clip(fbm(shape, [(140 * sc, 1), (40 * sc, .4)]) - .7, 0, 1) * .45)   # warmer, iron-stained patches
    a = mix(a, C('#e6d7b4'), np.clip(fbm(shape, [(110 * sc, 1), (30 * sc, .4)]) - 1.0, 0, 1) * .4)   # paler, chalkier clouds
    if fossils:   # shell sections: thin pale arcs with a darker line inside, here and there
        m = Mask(shape, 2); md = Mask(shape, 2)
        fr = RES if tuple(shape) == SH else 1   # (drawn at RES: the same shells, RES × the pixels)
        for _ in range(int(70 * shape[0] * shape[1] / 2048 ** 2 / fr ** 2)):
            cx, cy = G.rng.uniform(0, shape[1]), G.rng.uniform(0, shape[0]); r = G.rng.uniform(6, 22) * sc * fr; t0 = G.rng.uniform(0, 2 * math.pi); sp = G.rng.uniform(1.4, 2.6)
            pts = [(cx + math.cos(t) * r, cy + math.sin(t) * r * .55) for t in np.linspace(t0, t0 + sp, 16)]
            m.line(pts, 2.2 * sc * fr); md.line([(x + fr, y + fr) for x, y in pts], 1.0 * sc * fr)
        a = mix(a, C('#efe4c8'), m.get() * .55); a = mix(a, C('#8f7448'), md.get() * .35)
    g = G.rng.uniform(0, 1, shape)
    grit = gaussian_filter((g > .9975).astype(np.float32), .7) * 5
    a = mix(a, C('#a88a5e'), np.clip(grit, 0, 1) * .55)                     # shell fragments
    a = mix(a, C('#f2e6cc'), np.clip(gaussian_filter((g < .002).astype(np.float32), .8) * 6, 0, 1) * .45)   # ooids catching the light
    pores = np.clip(noise(shape, .7, 1) - 1.5, 0, 1) + np.clip(noise(shape, 1.6, 1) - 2.0, 0, 1) * 1.5   # pin holes and the odd larger vug
    a = a * (1 - .35 * np.clip(pores, 0, 1))[..., None]
    h = noise(shape, 1.5, .25) + noise(shape, 6, .5) + cl * 1.2 - pores * 1.0
    return a, h


def cloister():
    seed(1260)
    a, h = limestone(SH)
    L = Layers(a, h, r=.82)
    # the bench's top worn by centuries of sitting and play: smoother and paler towards the middle, a shallow dish over the field
    wear = sm(3.2, .6, np.hypot(XW * .95, ZW * .85))
    L.a = L.a * (1 + .05 * wear)[..., None]; L.r = L.r - .2 * wear
    L.h = L.h - wear * 6 + gaussian_filter(L.h, 3) * 0   # (px: the dish)
    # grime: darker in the low places and near the edge where the cloths never reached
    edge_g = sm(.35, .0, EDGE)
    L.a = mix(L.a, C('#8a7552'), edge_g * .35)
    L.a = mix(L.a, C('#9c8258'), np.clip(fbm(SH, [(300, 1), (90, .5)]) - .4, 0, 1) * .3)   # the patina of handling, in broad clouds
    # the margin: a double incised line round the board, as a mason sets out a panel
    def vcut(d, w, depth, col=C('#6e5a3c'), dark=.75):
        """a V-chisel cut along a distance field d (world units): returns the coverage; lays colour (grime in the cut), depth"""
        t = np.clip(1 - d / w, 0, 1)
        L.h = L.h - depth * t
        L.a = mix(L.a, col, t ** .7 * dark)
        L.r = L.r + .08 * t
        return t
    for e in (.3, .38):
        vcut(np.abs(EDGE - e), .022, 6, dark=.6)
    # an older merels board scratched faintly into the right margin (a square, its diagonals and middles), and tally marks
    m_c = (2.98, -1.2); s3 = .36
    mer = [((m_c[0] - s3, m_c[1] - s3), (m_c[0] + s3, m_c[1] - s3)), ((m_c[0] + s3, m_c[1] - s3), (m_c[0] + s3, m_c[1] + s3)),
           ((m_c[0] + s3, m_c[1] + s3), (m_c[0] - s3, m_c[1] + s3)), ((m_c[0] - s3, m_c[1] + s3), (m_c[0] - s3, m_c[1] - s3)),
           ((m_c[0] - s3, m_c[1] - s3), (m_c[0] + s3, m_c[1] + s3)), ((m_c[0] + s3, m_c[1] - s3), (m_c[0] - s3, m_c[1] + s3)),
           ((m_c[0], m_c[1] - s3), (m_c[0], m_c[1] + s3)), ((m_c[0] - s3, m_c[1]), (m_c[0] + s3, m_c[1]))]
    vcut(seg_dist(XW, ZW, mer), .013, 3, dark=.45)
    tally = [((-3.0 + i * .07, 1.3), (-2.98 + i * .07, 1.62)) for i in range(4)] + [((-3.04, 1.42), (-2.74, 1.5))]
    vcut(seg_dist(XW, ZW, tally), .009, 1.2, dark=.3)
    # mason's marks: a bow and arrow, an hourglass — the banker marks of the men who dressed the stone
    bow = [((-2.95, -1.55), (-2.95, -1.05)), ((-3.1, -1.4), (-2.95, -1.55)), ((-2.8, -1.4), (-2.95, -1.55)), ((-3.08, -1.2), (-2.82, -1.2))]
    vcut(seg_dist(XW, ZW, bow), .014, 3, dark=.5)
    hg = [((2.82, 1.1), (3.12, 1.1)), ((2.82, 1.5), (3.12, 1.5)), ((2.82, 1.1), (3.12, 1.5)), ((3.12, 1.1), (2.82, 1.5))]
    vcut(seg_dist(XW, ZW, hg), .014, 3, dark=.5)
    # the crack across the lower left corner and the iron cramp let into the stone over it, run with lead
    cr = [(-3.5, 2.15)]
    for i in range(1, 15):
        x0, z0 = cr[-1]; cr.append((x0 + .1 + G.rng.uniform(-.02, .05), z0 + .035 + G.rng.uniform(-.05, .05)))
    crack = [(cr[i], cr[i + 1]) for i in range(len(cr) - 1)]
    dc = seg_dist(XW, ZW, crack)
    t = np.clip(1 - dc / .007, 0, 1); L.a = mix(L.a, C('#4a3a26'), t * .9); L.h = L.h - t * 3
    L.a = mix(L.a, C('#7d6646'), np.clip(1 - dc / .05, 0, 1) * .25)
    cx, cz = cr[6]; ang = math.atan2(cr[7][1] - cr[5][1], cr[7][0] - cr[5][0]) + math.pi / 2
    ca, sa = math.cos(ang), math.sin(ang)
    u = (XW - cx) * ca + (ZW - cz) * sa; v = -(XW - cx) * sa + (ZW - cz) * ca
    dove = np.maximum(np.abs(u) - .2, np.abs(v) - (.035 + .03 * np.clip(np.abs(u) - .08, 0, 1) / .12))   # a dovetail cramp: wider at its ends
    lead = cov(dove)
    L.put(cov(dove - .012), a=C('#5c4a34'), hadd=-2)
    lr = G.rng.uniform(0, 1, SH)
    L.put(lead, a=mix(np.tile(C('#6f6e6a'), SH + (1,)), C('#4c4b48'), np.clip(noise(SH, 3, 1) * .5 + .5, 0, 1)), h=L.h * 0 - 1.5 + lr * .4, r=.55, m=.35)
    # ---- the board itself: V-grooves cut with a chisel, cups drilled at the points
    dl = seg_dist(XW, ZW, SEGS)
    wob = noise(SH, 30, .004)   # the mason's hand: the width wanders a little
    wd = .046 + wob
    t = np.clip(1 - dl / wd, 0, 1)
    L.h = L.h - 15 * t
    L.a = mix(L.a, C('#7a6240'), np.clip(t * 2.2, 0, 1) * .6)           # the cut's walls in their own shade
    L.a = mix(L.a, C('#3e3020'), np.clip((t - .55) * 2.6, 0, 1) * .9)   # grime packed in the bottom of the V
    L.a = mix(L.a, C('#efe3c6'), np.clip(1 - np.abs(dl - wd - .006) / .01, 0, 1) * .3)   # the arris worn bright by fingers
    L.r = L.r + .1 * t
    dp = pt_dist(XW, ZW)
    for (px, pz) in PTS:
        pass
    big = np.hypot(XW, ZW) < .2
    rc = np.where(big, .14, .115)
    cup = np.sqrt(np.clip(1 - (dp / rc) ** 2, 0, 1))
    L.h = L.h - cup * 20
    L.a = mix(L.a, C('#6a5434'), cup ** .5 * .7); L.a = mix(L.a, C('#f0e5ca'), np.clip(1 - np.abs(dp - rc - .006) / .012, 0, 1) * .35)
    L.r = L.r - .2 * cup
    # ---- the trays: two troughs cut out of the bench; their floors rough from the punch, dusty
    tf = cov(tray_sd(grow=.01))
    pa, ph = limestone(SH, C('#c8b087'), 1.0)
    punch = gaussian_filter((G.rng.uniform(0, 1, SH) > .985).astype(np.float32), 1.6) * 30
    L.put(tf, a=pa * (.78 - .1 * np.clip(punch, 0, 1))[..., None], h=ph * 1.5 - np.clip(punch, 0, 2) * 3, r=.92)
    L.h = gaussian_filter(L.h, .5)
    export('cloister', L, nk=.9)
    # ---- sides: the same stone, dressed with a claw tool in diagonal strokes; a rounded arris at the top
    s = (192, 1536)
    a, hh = limestone(s, C('#d2bb90'))
    yy, xx = grid_xy(s)
    claw = np.sin((xx + yy * .8) / 6.0 * 2 * np.pi + noise(s, 8, 1.5)) * np.clip(noise(s, 0, 1, aniso=(20, 60)) * .5 + .6, 0, 1)
    hh = hh + claw * 1.6
    a = a * (1 - .03 * claw)[..., None]
    a = mix(a, C('#8a7552'), sm(.6, 1.0, yy / 191.0) * .35)   # darker towards the foot
    export_side('3d-cloister-s', a, hh, np.full(s, .86), np.zeros(s), nk=.8)


# =========================================================================================== alhambra
def zellige(col, var=.03, tile=.25, rot=False, gl=.008, seed_=0):
    """hand-cut glazed tiles on a square grid (world units): each tile its own shade and a slight tilt, the glaze rippled,
       recessed grout between → albedo, height (px), roughness, grout mask"""
    x, z = (XW + ZW, ZW - XW) if rot else (XW, ZW)
    s = tile * (math.sqrt(2) if rot else 1)
    ix, iz = np.floor(x / s), np.floor(z / s); fx, fz = x / s - ix, z / s - iz
    hsh = lambda a, b, k: (np.sin(a * 12.9898 + b * 78.233 + k * 37.719 + seed_) * 43758.5453) % 1.0
    shade = (hsh(ix, iz, 1) - .5) * 2 * var
    a = np.asarray(col, np.float32)[None, None, :] * (1 + shade)[..., None]
    tx, tz = (hsh(ix, iz, 2) - .5) * .02, (hsh(ix, iz, 3) - .5) * .02
    h = (tx * (fx - .5) + tz * (fz - .5)) * s * K0 + noise(SH, 10, .5) + noise(SH, 2.5, .15)
    edge = np.minimum(np.minimum(fx, 1 - fx), np.minimum(fz, 1 - fz)) * s   # world units to the tile's edge
    grout = np.clip(1 - (edge - gl / 2) / AA, 0, 1)
    h = h - grout * 2.5 - (np.clip(1 - edge / (gl * 2.2), 0, 1) * 1.2 if gl > 0 else 0)   # the glaze rolls over at the tile's edge
    return a, h, grout


def alhambra():
    seed(1354)
    # the cedar frame (all of it first: the tiles are laid over it)
    a1, h1 = wood(SH, 34, C('#a8643a'), C('#7a4222'), C('#4e2610'), warpk=12, pore=.25, axis=0)
    a2, h2 = wood(SH, 34, C('#a8643a'), C('#7a4222'), C('#4e2610'), warpk=12, pore=.25, axis=1)
    horiz = (np.abs(ZW) - HB / 2) > (np.abs(XW) - WB / 2)
    L = Layers(np.where(horiz[..., None], a1, a2), np.where(horiz, h1, h2) * 1.5, r=.5)
    # a carved bead and cove in the cedar
    for e, w, d in ((.07, .018, 3), (.2, .03, -4)):
        t = np.clip(1 - np.abs(EDGE - e) / w, 0, 1); L.h = L.h + d * np.sqrt(t); L.a = L.a * (1 - .12 * t * (d < 0))[..., None]
    # mitre joints at the corners
    mit = np.abs(np.abs(XW) - WB / 2 - (np.abs(ZW) - HB / 2)) < .006
    L.put(mit * (EDGE < .27), a=C('#3a1e0e'), hadd=-2)
    BLACK, WHITE, GREEN, HONEY, BLUE = C('#1b1817'), C('#efe8d8'), C('#2c6a4c'), C('#c48a2c'), C('#22458c')
    E0, E1, E2, E3 = .27, .31, .63, .67     # black fillet, the star band, black fillet, the white field
    inner = EDGE >= E0
    L.put(inner, r=.12, m=0)
    # black fillets: long glazed strips
    fil = band(EDGE, E0, E1) + band(EDGE, E2, E3)
    ga, gh, gg = zellige(BLACK, .05, tile=.6, gl=.006, seed_=3)
    L.put(fil, a=mix(ga, C('#cfc7b5'), gg), h=gh, r=.1 + .7 * gg)
    # the band of eight-pointed stars and crosses
    bw = E2 - E1; sP = bw; Rs = sP / 2
    v = EDGE - (E1 + E2) / 2                      # across the band
    side_lr = (WB / 2 - np.abs(XW)) < (HB / 2 - np.abs(ZW))
    along = np.where(side_lr, ZW, XW)
    Lh = np.where(side_lr, HB / 2 - (E1 + E2) / 2, WB / 2 - (E1 + E2) / 2)   # half the band's length on this side (centre line)
    k = np.round((along + Lh) / sP - .5); dx = along + Lh - (k + .5) * sP
    sdd = (np.abs(dx) + np.abs(v) - Rs) / math.sqrt(2); sds = np.maximum(np.abs(dx), np.abs(v)) - Rs / math.sqrt(2)
    sd = np.minimum(sdd, sds)
    corner = (np.abs(np.abs(XW) - (WB / 2 - (E1 + E2) / 2)) < bw / 2) & (np.abs(np.abs(ZW) - (HB / 2 - (E1 + E2) / 2)) < bw / 2)
    pal = np.stack([GREEN, BLUE, BLACK, HONEY])
    ki = (k.astype(int) % 4)
    starC = pal[ki]
    inb = band(EDGE, E1, E2) * (1 - corner)
    star = cov(sd)
    groutB = np.clip(1 - (np.abs(sd) - .004) / AA, 0, 1)
    ra, rh, rg = zellige(WHITE, .03, tile=10, gl=0, seed_=5)
    ta = mix(ra, starC, star)
    th = noise(SH, 8, .6) + (k % 7) * 0 - groutB * 2.5
    L.put(inb, a=mix(ta, C('#b9b1a0'), groutB), h=th, r=.1 + .7 * groutB)
    # the corners: a square of black with a honey star
    cx_ = np.abs(XW) - (WB / 2 - (E1 + E2) / 2); cz_ = np.abs(ZW) - (HB / 2 - (E1 + E2) / 2)
    csd = np.minimum((np.abs(cx_) + np.abs(cz_) - Rs * .95) / math.sqrt(2), np.maximum(np.abs(cx_), np.abs(cz_)) - Rs * .95 / math.sqrt(2))
    cb = corner.astype(np.float32)
    L.put(cb, a=mix(np.tile(BLACK, SH + (1,)), HONEY, cov(csd)), h=noise(SH, 8, .6) - np.clip(1 - (np.abs(csd) - .004) / AA, 0, 1) * 2.5, r=.1)
    # the white field: square zellige, the lines in black-glazed strips over it, cobalt stars at the points
    fld = cov(-(EDGE - E3))
    za, zh, zg = zellige(WHITE, .035, tile=.25, gl=.007, seed_=11)
    L.put(fld, a=mix(za, C('#c2bba9'), zg), h=zh, r=.1 + .7 * zg)
    # the trays: a green tile edging, the floor in small green tiles
    tsd = tray_sd()
    edg = cov(tsd - .07) * (1 - cov(tsd))
    ea, eh, eg = zellige(GREEN, .05, tile=.18, gl=.006, seed_=7)
    L.put(edg, a=mix(ea, C('#b9b1a0'), eg), h=eh, r=.1 + .7 * eg)
    fa, fh, fg = zellige(C('#1f5a3e'), .06, tile=.14, rot=True, gl=.006, seed_=9)
    L.put(cov(tsd + .004), a=mix(fa, C('#a9a290'), fg), h=fh, r=.14 + .6 * fg)
    dl = seg_dist(XW, ZW, SEGS)
    ln = cov(dl - .036)
    sa, sh_, sg = zellige(BLACK, .05, tile=.5, gl=.006, seed_=13)
    L.put(ln, a=mix(sa, C('#bdb5a3'), sg * .7), h=gaussian_filter(zh, 1) * 0 + 1.5 * np.sqrt(np.clip(1 - dl / .036, 0, 1)) + sh_ * .6, r=.08 + .6 * sg)
    L.put(np.clip(1 - (np.abs(dl - .036) - .003) / AA, 0, 1) * cov(-(EDGE - E3)), a=C('#b9b1a0'), hadd=-1.5, r=.8)   # the grout line round each strip
    # stars at the points (the middle one honey with a cobalt heart)
    for (px, pz) in PTS:
        mid = px == 0 and pz == 0
        Rr = .19 if mid else .145
        dx_, dz_ = XW - px, ZW - pz
        if np.abs(px) > 3: continue
        ssd = np.minimum((np.abs(dx_) + np.abs(dz_) - Rr) / math.sqrt(2), np.maximum(np.abs(dx_), np.abs(dz_)) - Rr / math.sqrt(2))
        f = cov(ssd)
        if f.max() == 0: continue
        L.put(np.clip(1 - (ssd - .006) / AA, 0, 1), a=C('#b9b1a0'), r=.8)
        L.put(f, a=(HONEY if mid else BLUE) * (1 + noise(SH, 6, .03))[..., None], h=1.2 + noise(SH, 5, .5), r=.08)
        hd = np.hypot(dx_, dz_)
        L.put(cov(hd - (.06 if mid else .035)), a=(BLUE if mid else WHITE), r=.08)
    export('alhambra', L, nk=1.0)
    # ---- sides: cedar along the edge, a carved bead near the top
    s = (192, 1536)
    a, hh = wood(s, 34, C('#a8643a'), C('#7a4222'), C('#4e2610'), warpk=12, pore=.25, axis=0)
    yy = np.arange(192)[:, None] / 191.0 * np.ones(s)
    bead = np.clip(1 - np.abs(yy - .16) / .05, 0, 1)
    hh = hh * 1.5 + np.sqrt(bead) * 3; a = a * (1 - .15 * (np.abs(yy - .21) < .012))[..., None]
    export_side('3d-alhambra-s', a, hh, np.full(s, .5), np.zeros(s))


# =========================================================================================== triangles
def plaster(shape, base, sc=1.0):
    """mineral plaster / honed composite: a faint cloud and a very fine aggregate"""
    a = np.tile(base, shape + (1,)).astype(np.float32)
    cl = fbm(shape, [(180 * sc, 1), (50 * sc, .5)])
    a = a * (1 + .018 * cl + .012 * noise(shape, 1.2, 1))[..., None]
    sp = G.rng.uniform(0, 1, shape)
    a = mix(a, a * .72, (sp > .9975) * .6); a = mix(a, np.minimum(a * 1.12, 255), (sp < .0025) * .5)
    h = noise(shape, 1.0, .12) + cl * .3
    return a, h


def triangles():
    seed(1919)
    CHALK = C('#e7e3da')
    a, h = plaster(SH, CHALK)
    L = Layers(a, h, r=.66)
    # the panel: the field between the outer points, cut into its 32 triangles by the lines; each pinwheel of eight round the points
    # (±1, ±1) is split into two halves of colour, the split turning a quarter from one pinwheel to the next
    # each pinwheel of eight round the hubs (±1, ±1): its rays in two tones, turn and turn about — four windmills, warm against cool
    TONES = {
        (-1, -1): (C('#3e5677'), C('#8fa2b8')),   # ink / slate blue
        (1, -1): (C('#b5603f'), C('#ddb7a0')),    # terracotta / rose clay
        (1, 1): (C('#8c9a7f'), C('#4b5249')),     # sage / graphite
        (-1, 1): (C('#c8953d'), C('#e2d0ad')),    # ochre / sand
    }
    inP = np.maximum(np.abs(XW), np.abs(ZW)) <= 2.0
    qx = np.where(XW < 0, -1, 1); qz = np.where(ZW < 0, -1, 1)
    ang = np.arctan2(ZW - qz, XW - qx)   # round the pinwheel's hub
    ray = np.floor((ang + math.pi) / (math.pi / 4)).astype(int) % 8
    col = np.zeros(SH + (3,), np.float32)
    for (hx, hz), (c0, c1) in TONES.items():
        sel = (qx == hx) & (qz == hz)
        col = np.where(sel[..., None], np.where((ray % 2 == 0)[..., None], c0, c1), col)
    pa, ph = plaster(SH, C('#ffffff'), 1.3)
    col = col * (pa / 255.0)
    L.put(inP.astype(np.float32), a=col, h=ph + 1.5, r=.72)
    # the joints: the lines are hairline gaps between the stones (and round the panel)
    dl = seg_dist(XW, ZW, SEGS)
    j = np.clip(1 - (dl - .01) / AA, 0, 1)
    L.put(j, a=C('#191919'), hadd=-3, r=.9)
    # a shadow gap round the panel, then the chalk frame; a brass hairline let into the frame
    sq = np.maximum(np.abs(XW), np.abs(ZW))
    L.put(band(sq, 2.0, 2.0 + .012) * (1 - inP), a=C('#191919'), hadd=-3, r=.9)
    hl = band(-rrect_sd(XW, ZW, 0, 0, 3.12, 3.62, .05), 0, .008)
    L.put(hl, a=C('#c6a057'), r=.3, m=1, hadd=.6)
    # the points: brass dots flush with the stone; the middle one a ring
    dp = pt_dist(XW, ZW)
    mid = np.hypot(XW, ZW)
    L.put(cov(dp - .05) * (mid > .2), a=C('#c9a35a'), r=.28, m=1, hadd=.8)
    L.put(band(mid, .055, .085), a=C('#c9a35a'), r=.28, m=1, hadd=.8)
    L.put(cov(mid - .03), a=C('#191919'), r=.8)
    # the trays: black wool felt
    tsd = tray_sd()
    fa = np.tile(C('#222120'), SH + (1,)) * (1 + .08 * noise(SH, .8, 1) + .05 * noise(SH, 6, 1))[..., None]
    L.put(cov(tsd + .004), a=fa, h=noise(SH, .8, .4), r=.95)
    export('triangles', L, nk=1.0)
    s = (192, 1536)
    yy, xx = grid_xy(s)
    G.seed(5)
    sa = np.tile(CHALK, s + (1,)) * (1 + .015 * noise(s, 30, 1) + .01 * noise(s, 1.2, 1))[..., None]
    export_side('3d-triangles-s', sa, noise(s, 1, .1), np.full(s, .66), np.zeros(s))


# =========================================================================================== astrolabe
def circle_dist(cx, cz, r):
    return np.abs(np.hypot(XW - cx, ZW - cz) - r)


def astrolabe():
    seed(1080)
    BRASS = C('#e4c176')
    # the plate: planished brass, turned on the lathe (a faint ring brushing round the middle), warmer tarnish in clouds and at the edge
    rr_ = np.hypot(XW, ZW)
    brush = noise(SH, 0, 1, aniso=(.6, 6))   # (stand-in, replaced by the turned rings)
    turn = np.sin(rr_ * K0 * .9 + noise(SH, 40, 2)) * .5 + np.sin(rr_ * K0 * .37 + 1.3) * .5
    a = np.tile(BRASS, SH + (1,)).astype(np.float32) * (1 + .03 * fbm(SH, [(200, 1), (60, .5)]) + .012 * turn)[..., None]
    tarn = np.clip(fbm(SH, [(220, 1), (70, .5)]) * .5 + sm(.5, .0, EDGE) * 1.2 - .3, 0, 1)
    a = mix(a, C('#a27a3c'), tarn * .4)
    L = Layers(a, noise(SH, 3, .06) + noise(SH, 18, .25), r=.2 + .1 * tarn + .03 * turn, m=1.0)
    INK = C('#1d1610')

    def engrave(d, w, depth=2.5, col=INK, rough=.6):
        t = np.clip(1 - (d - w / 2) / AA, 0, 1)
        L.put(t, a=col, r=rough, m=0, hadd=-depth)
        return t
    # the field: a satin panel inside a double line
    sq = np.maximum(np.abs(XW), np.abs(ZW))
    fpan = cov(sq - 2.42)
    L.r = L.r + .1 * fpan
    engrave(np.abs(sq - 2.42), .014); engrave(np.abs(sq - 2.47), .008)
    # the projection for Toledo (40° N): the tropics and the equator, the almucantars every 10°, a few azimuths, all inside Capricorn
    Re, eps, phi = 1.32, math.radians(23.44), math.radians(39.86)
    Rcap, Rcan = Re * math.tan((math.pi / 2 + eps) / 2), Re * math.tan((math.pi / 2 - eps) / 2)
    inCap = rr_ <= Rcap + .002
    for r_, w in ((Rcap, .012), (Re, .009), (Rcan, .009)): engrave(circle_dist(0, 0, r_), w)
    for alt in range(0, 90, 10):
        a_ = math.radians(alt); rad = Re * math.cos(a_) / (math.sin(phi) + math.sin(a_)); zc = -Re * math.cos(phi) / (math.sin(phi) + math.sin(a_))
        engrave(np.where(inCap, circle_dist(0, zc, rad), 9), .006 if alt else .011, 1.6)
    # the zenith and the meridian
    zz = -Re * math.cos(phi) / (math.sin(phi) + 1)
    engrave(np.where(inCap, np.abs(XW), 9), .006, 1.6)
    for az in (30, 60, 120, 150):   # azimuth arcs through the zenith and the nadir (circles centred on the line through them)
        # zenith Z (0, zz) and nadir N (0, zn) in the plate: azimuth circles pass through both
        zn = Re * math.cos(phi) / (1 - math.sin(phi)) * 1.0
        mz = (zz + zn) / 2; half = (zn - zz) / 2; off = half / math.tan(math.radians(az))
        engrave(np.where(inCap, circle_dist(off, mz, math.hypot(off, half)), 9), .005, 1.2)
    # the rim of the panel: a degree scale between Capricorn and the panel's edge (ticks every 5°, longer every 10°)
    th = np.arctan2(ZW, XW); deg = (np.degrees(th) + 360) % 360
    ring0 = Rcap + .03
    engrave(circle_dist(0, 0, ring0 + .16), .008)
    tick = (np.abs(((deg + 2.5) % 5) - 2.5) * np.pi / 180 * rr_ < .005) & (rr_ > ring0) & (rr_ < ring0 + np.where((np.round(deg) % 10) < 1, .16, .1))
    engrave(np.where(tick, 0, 9), .01, 1.4)
    # the alquerque lines: silver inlay strips over the engraving, each edged with a cut; silver studs at the points
    dl = seg_dist(XW, ZW, SEGS)
    SIL = C('#dadad6')
    sl = cov(dl - .028)
    L.put(np.clip(1 - (dl - .036) / AA, 0, 1), a=INK, r=.6, m=0, hadd=-1.5)
    L.put(sl, a=SIL * (1 + .03 * noise(SH, 3, 1))[..., None], r=.22, m=1, h=L.h * 0 + 1.2 * np.sqrt(np.clip(1 - dl / .028, 0, 1)))
    dp = pt_dist(XW, ZW)
    big = rr_ < .2
    rs = np.where(big, .1, .075)
    dome = np.sqrt(np.clip(1 - (dp / rs) ** 2, 0, 1))
    L.put(np.clip(1 - (dp - rs - .012) / AA, 0, 1), a=INK, r=.6, m=0)
    L.put(cov(dp - rs), a=SIL * (.9 + .12 * dome)[..., None], r=.2, m=1, h=L.h * 0 + 3 + dome * 6)
    # the margins: degree scales along the sides (a rule's ticks every half unit, finer every tenth), the 'kursi' scrollwork
    # above and below between the trays and the edge, pierced star pointers in the four corners
    for sx in (-1, 1):
        x0 = sx * 3.12
        engrave(np.where(np.abs(ZW) < 2.45, np.abs(XW - x0), 9), .008); engrave(np.where(np.abs(ZW) < 2.45, np.abs(XW - (x0 + sx * .24)), 9), .008)
        zt = (ZW + 2.4) / .1; ti = np.round(zt); dz = np.abs(zt - ti) * .1
        ln_ = np.where(ti % 5 == 0, .17, .09)
        engrave(np.where((np.abs(ZW) < 2.42) & (np.abs(XW - x0) < ln_) & (sx * (XW - x0) > 0), dz, 9), .007, 1.4)
        ent = np.round((ZW + 2.4) / .5); dd = np.hypot(XW - (x0 + sx * .32), ZW - (ent * .5 - 2.4))
        engrave(np.where(np.abs(ZW) < 2.45, dd, 9) - .018, .012, 1.2)
    for sz in (-1, 1):
        z0 = sz * 3.6
        # the scroll: a wave stem with a spiral in each bay and a leaf at each turn
        segs = []; xs = np.linspace(-1.5, 1.5, 120)
        pts = [(x, z0 + .09 * math.sin(x * math.pi / .5)) for x in xs]
        segs += [(pts[i], pts[i + 1]) for i in range(len(pts) - 1)]
        for k_ in range(-3, 3):
            xc = (k_ + .5) * .5; up = 1 if k_ % 2 == 0 else -1
            sp = [(xc + .03 * t * math.cos(t * 2.2 + (0 if up > 0 else math.pi)), z0 + up * .02 + .03 * t * math.sin(t * 2.2) * up) for t in np.linspace(0, 3.2, 40)]
            segs += [(sp[i], sp[i + 1]) for i in range(len(sp) - 1)]
        engrave(seg_dist(XW, ZW, segs), .01, 2)
        engrave(np.where(np.abs(XW) < 1.7, np.abs(ZW - (z0 - sz * .2)), 9), .007, 1.2)
        engrave(np.where(np.abs(XW) < 1.7, np.abs(ZW - (z0 + sz * .2)), 9), .007, 1.2)
    for sx in (-1, 1):
        for sz in (-1, 1):
            cx, cz = sx * 3.1, sz * 3.08
            d = np.hypot(XW - cx, ZW - cz); t_ = np.arctan2(ZW - cz, XW - cx)
            star = d < .16 * (.55 + .45 * np.abs(np.cos(t_ * 4))) ** 2.2
            pierce = (d < .07)
            L.put(np.clip(1 - (d - .2) / AA, 0, 1) * (d > .185), a=INK, r=.6, m=0, hadd=-2)
            L.put(gaussian_filter(star.astype(np.float32), 1), a=C('#e4c27a'), r=.22, m=1, hadd=3)
            L.put(gaussian_filter(pierce.astype(np.float32), .8), a=C('#120d0a'), r=.8, m=0, hadd=-6)
    # the trays: midnight-blue velvet
    tsd = tray_sd()
    va = np.tile(C('#1a2340'), SH + (1,)) * (1 + .12 * noise(SH, 1, 1) + .08 * noise(SH, 10, 1))[..., None]
    L.put(cov(tsd + .004), a=va, h=noise(SH, 1, .3), r=.95, m=0)
    L.put(np.clip(1 - np.abs(tsd - .02) / .008, 0, 1), a=INK, r=.6, m=0, hadd=-1.5)
    export('astrolabe', L, nk=1.0)
    # ---- sides: the plate's edge (brass, turned) and the base (ebonised walnut, a gloss)
    s = (128, 1536)
    yy, xx = grid_xy(s)
    a = np.tile(BRASS, s + (1,)) * (1 + .04 * np.sin(yy * .9) + .02 * noise(s, 2, 1))[..., None]
    export_side('3d-astrolabe-s', a, np.sin(yy * .9) * .6, np.full(s, .3), np.ones(s))
    s = (192, 1536)
    wa, wh = wood(s, 30, C('#3a2618'), C('#24160d'), C('#120a05'), warpk=12, pore=.2, axis=0)
    export_side('3d-astrolabe-b', wa, wh, np.full(s, .4), np.zeros(s))


# =========================================================================================== overlap
def lacquer(shape, base, sc=1.0):
    """a hand-rubbed lacquer ground: almost flat colour, the faintest cloud, a very fine orange-peel in the height"""
    a = np.tile(base, shape + (1,)).astype(np.float32) * (1 + .012 * fbm(shape, [(200 * sc, 1), (60 * sc, .5)]))[..., None]
    h = noise(shape, 1.4, .02) + noise(shape, 9, .025)
    return a, h


def hardedge():
    """contemporary art, bold (2026-12-11, after shagreen, a rhythm disc, an ultramarine monochrome and overlapping circles):
    a hard-edge supergraphic over the whole slab — great flat fields of electric blue, hot pink, lime, orange stripes and a black
    sun, meeting in knife-sharp edges and running on down the sides; the lines white edged in black, so they read on every field"""
    seed(1965)
    BLUE, PINK, LIME, ORNG, BLK, WHT = C('#2346ff'), C('#ff3d8b'), C('#c6ef3a'), C('#ff6b1a'), C('#141414'), C('#f7f5ef')
    X_, Z_ = XW, ZW
    col = np.tile(BLUE, SH + (1,)).astype(np.float32)
    def lay(f, c):
        nonlocal col
        col = mix(col, c, np.clip(f, 0, 1))
    lay(cov(np.hypot(X_ + 3.9, Z_ - 4.4) - 5.0), PINK)                       # a pink quarter-sun rising from the near left corner
    d_l = (X_ * .8 - Z_ * .6)
    lay(np.clip((d_l - 1.55) / AA + .5, 0, 1), LIME)                       # lime beyond a hard diagonal, far right
    # three orange stripes across the pink and blue, parallel to the lime edge
    for k in range(3):
        o = -1.2 - k * .42
        lay(band(d_l, o - .13, o + .13) * (np.hypot(X_ + 3.9, Z_ - 4.4) > 2.2), ORNG)
    # the black sun in the far right corner, half over the lime (no point stands on it)
    lay(cov(np.hypot(X_ - 3.0, Z_ + 3.6) - 1.25), BLK)
    la, lh = lacquer(SH, C('#ffffff'), 1.3)
    a = col * (la / 255.0)
    L = Layers(a, lh, r=.26)
    # the lines and points: white, edged in black, so they read on every field
    lc, ec = WHT, BLK
    dl = seg_dist(XW, ZW, SEGS)
    L.put(cov(dl - .05), a=ec, r=.26, hadd=.6)
    L.put(cov(dl - .027), a=lc, r=.22, hadd=.4)
    dp = pt_dist(XW, ZW)
    L.put(cov(dp - .11), a=ec, r=.26, hadd=.8)
    L.put(cov(dp - .078), a=lc, r=.2, hadd=.8)
    rr = np.hypot(XW, ZW)
    L.put(cov(rr - .035), a=ec, r=.26, hadd=.9)
    # the trays: a black rim, black felt inside
    tsd = tray_sd()
    L.put(np.clip(1 - (np.abs(tsd - .03) - .02) / AA, 0, 1), a=BLK, r=.2, hadd=.4)
    fa = np.tile(C('#1b1a1a'), SH + (1,)) * (1 + .08 * noise(SH, .8, 1) + .05 * noise(SH, 6, 1))[..., None]
    L.put(cov(tsd + .004), a=fa, h=noise(SH, .8, .4), r=.95)
    export('hardedge', L, nk=1.0)
    # ---- sides: the fields run down over the edge as bold blocks (the picture goes three times round the slab)
    s = (192, 1536)
    G.seed(14)
    u = np.linspace(0, 1, 1536)[None, :] * np.ones(s); v = np.arange(192)[:, None] / 191.0 * np.ones(s)
    sa = np.tile(BLUE, s + (1,)).astype(np.float32)
    seq = [(0, .18, PINK), (.18, .24, ORNG), (.27, .33, ORNG), (.36, .55, BLUE), (.55, .8, LIME), (.8, .9, BLK), (.9, 1.0, PINK)]
    for u0, u1, c in seq:
        f = np.clip(np.minimum(u - u0, u1 - u) * 1536 + .5, 0, 1)
        sa = mix(sa, c, f)
    a2, hh = lacquer(s, C('#ffffff'))
    export_side('3d-hardedge-s', sa * (a2 / 255.0), hh, np.full(s, .26), np.zeros(s))


if __name__ == '__main__':
    todo = [a for a in sys.argv[1:] if a != 'preview'] or ['cloister', 'alhambra', 'triangles', 'astrolabe', 'hardedge']
    for k in todo: globals()[k]()
