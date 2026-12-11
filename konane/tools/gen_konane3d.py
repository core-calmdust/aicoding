#!/usr/bin/env python3
"""The 3D boards of Kōnane beside the stone papamū and the quilt (atlas/models/konane.js, 2026-12-11).
Every board is baked whole for each size (6 × 6, 8 × 8, 10 × 10: the cups move with the size), its top in three maps
  img/3d-<look>-<n>-c|n|r.webp   the top (the slab is (n + .9) × (n + 1.6) units, the picture as tall as SIZE, as wide as it
                                 takes): unlit albedo, normal map of the height field (OpenGL), R clearcoat / G roughness / B metalness
  img/3d-<look>-s|sn|sr.webp     the slab's sides (u along the edge, v up)
and the tops are then GPU-compressed (konane/tools/bake_konane_ktx2.js → img/k/<look>-<n>-c|n|r[-h].ktx2).
  boards:
    alii      「星の羅針盤」 the Polynesian navigator's star compass: 32 houses in gold leaf on deep indigo lacquer, the Milky Way,
              stars in mother-of-pearl, Māui's fishhook (Scorpius) and Makali'i (the Pleiades) in gold hairline (the key kept
              from the first designs: the feathers, then curly koa)
    horizon   「水平線」 modern / abstract: one honed slab laid as sky, sea and sand, a terracotta sun on the horizon, its reflection
              in bars, a brass hairline along the horizon; machined cups polished inside
    surf      「ウッドサーフボード」 a proposal: a glassed wooden longboard — strips of balsa, koa, paulownia and cedar about a
              redwood stringer under deep resin, a turquoise resin tint round the rails with a white pinline
    heirloom  「ラグーンの夕映え」 stylish / luxury: the colours of a Hawaiian marine painting — a lagoon from above under deep resin,
              turquoise shallows to ultramarine and violet deep, the sunset and the moon glancing off the far water, light nets;
              a silver grid, a pāua shell fillet, a silver rim (the key kept from the first design, gold and black enamel)
python3 konane/tools/gen_konane3d.py [alii] [horizon] [surf] [heirloom] [n=6,8,10] [preview]
   SIZE=2048 (default) the height of the top in px; OUT=dir"""
import os, sys, math
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, distance_transform_edt, map_coordinates

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', '..', 'tafl', 'tools'))
import gen_tafl3d as G   # noqa: E402  (noise, wood, masks, normals)
from gen_tafl3d import C, mix, sm, noise, fbm, Mask   # noqa: E402

OUT = os.environ.get('OUT') or os.path.join(HERE, '..', 'img')
os.makedirs(OUT, exist_ok=True)
SIZE = int(os.environ.get('SIZE', 2048))
BX, BZ, CUP, DEPTH = .45, .8, .4, .07   # as atlas/models/konane.js (the side bands, the far / near bands, the cups)
PREVIEW = 'preview' in sys.argv


def seed(s): G.seed(s)


class Top:
    """the top of an n × n board, (n + 2 BX) × (n + 2 BZ) units; px per unit k; per pixel: X, Z (units from the far left corner)"""
    def __init__(self, n, Hp=SIZE):
        self.n = n; self.Wu = n + 2 * BX; self.Hu = n + 2 * BZ
        self.Hp = Hp; self.k = Hp / self.Hu; self.Wp = int(round(self.Wu * self.k / 4) * 4)
        self.shape = (self.Hp, self.Wp)
        y, x = np.mgrid[0:self.Hp, 0:self.Wp].astype(np.float32)
        self.X = (x + .5) * self.Wu / self.Wp; self.Z = (y + .5) / self.k
        self.d = np.minimum(np.minimum(self.X, self.Wu - self.X), np.minimum(self.Z, self.Hu - self.Z))   # to the outer edge
        self.fx = self.X - BX; self.fz = self.Z - BZ   # field coordinates (0..n)
        self.inF = (self.fx >= 0) & (self.fx < n) & (self.fz >= 0) & (self.fz < n)
        ci = np.clip(np.floor(self.fx), 0, n - 1); cj = np.clip(np.floor(self.fz), 0, n - 1)
        self.ci, self.cj = ci.astype(int), cj.astype(int)
        self.cu = self.fx - ci - .5; self.cv = self.fz - cj - .5   # in the cell, −.5..+.5
        self.r = np.hypot(self.cu, self.cv)   # from the cell's middle (units)
        self.s = self.k / 213.3   # noise scale (px) relative to the 8 × 8 board
        # which squares hold the black stones (col 1): a1 — the near left corner — is black, the colours alternate
        self.blk = ((self.ci + (n - 1 - self.cj)) % 2 == 0)

    def px(self, u): return u * self.k

    def cups(self, R=CUP, D=DEPTH, rim=.012):
        """a spherical bowl in every square: (mask 0..1 soft at the rim, height in px, rr = r / R)"""
        rr = self.r / R
        inside = self.inF & (rr < 1)
        h = np.where(inside, -D * np.sqrt(np.clip(1 - rr * rr, 0, 1)), 0) * self.k
        m = np.clip((1 - rr) * R * self.k / 1.2, 0, 1) * self.inF
        return m, h, rr

    def nz(self, s, amp=1.0, aniso=None):
        if aniso: return noise(self.shape, 0, amp, aniso=(aniso[0] * self.s, aniso[1] * self.s))
        return noise(self.shape, s * self.s, amp)


# ------------------------------------------------------------------ export
def save(arr, name, q=90, lossless=False):
    p = os.path.join(OUT, name)
    im = Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8), 'RGB')
    if name.endswith('.png'): im.save(p)
    elif lossless: im.save(p, lossless=True, method=6)
    else: im.save(p, quality=q, method=6)
    print(name, os.path.getsize(p) // 1024, 'KB')


def normals(h, blur=.6):
    gy, gx = np.gradient(gaussian_filter(h, blur) if blur else h)
    n = np.dstack([-gx, gy, np.ones_like(h)]); n /= np.linalg.norm(n, axis=2, keepdims=True)
    return n


def out_top(look, T, alb, h, rough, metal=None, cc=None, blur=.6):
    """the three maps: PNG (for the KTX2 baker, full size) and a WebP at half size (the stand-in when KTX2 will not load)"""
    m = np.zeros(T.shape) if metal is None else metal
    c = np.zeros(T.shape) if cc is None else cc
    nm = (normals(h, blur) * .5 + .5) * 255
    rm = np.dstack([np.clip(c, 0, 1) * 255, np.clip(rough, 0, 1) * 255, np.clip(m, 0, 1) * 255])
    base = f'3d-{look}-{T.n}'
    PNG = os.environ.get('PNG') or '/tmp/konane3d-png'; os.makedirs(PNG, exist_ok=True)   # (full size, for the KTX2 baker; not kept)
    for k, a in (('c', alb), ('n', nm), ('r', rm)):
        a8 = np.clip(a, 0, 255).astype(np.uint8)
        Image.fromarray(a8, 'RGB').save(os.path.join(PNG, f'{base}-{k}.png'))
        im = Image.fromarray(a8, 'RGB').resize((T.Wp // 2, T.Hp // 2), Image.LANCZOS)
        if k == 'n':
            v = np.asarray(im, np.float32) / 127.5 - 1; v /= np.maximum(np.linalg.norm(v, axis=2, keepdims=True), 1e-6)
            im = Image.fromarray(np.clip((v + 1) * 127.5 + .5, 0, 255).astype(np.uint8))
        im.save(os.path.join(OUT, f'{base}-{k}.webp'), quality={'c': 88, 'n': 84, 'r': 88}[k], method=6)
    print(base, T.Wp, 'x', T.Hp)
    if PREVIEW: preview(alb, h, rough, m, f'/tmp/kn-{look}-{T.n}.png')


LV = np.array([-0.45, 0.55, 0.7]); LV /= np.linalg.norm(LV)
HV = LV + np.array([0, 0, 1.0]); HV /= np.linalg.norm(HV)


def preview(alb, h, rough, metal, name):
    n = normals(h)
    d = np.clip(n @ LV, 0, 1)
    gl = 2 / np.maximum(rough, .04) ** 2
    sp = np.clip(n @ HV, 0, 1) ** gl * (1 - rough) * 1.4
    m = metal[..., None]
    env = (.55 + .45 * n[..., 1:2])
    col = alb * (1 - m) * (.45 + .6 * d[..., None]) + alb * m * env * 1.1 + sp[..., None] * (alb * m + (1 - m) * 255 * .5)
    Image.fromarray(np.clip(col, 0, 255).astype(np.uint8)).save(name)
    print('preview', name)


def side_maps(look, alb, h, rough, metal=None, cc=None, k=1.0):
    m = np.zeros(h.shape) if metal is None else metal
    c = np.zeros(h.shape) if cc is None else cc
    save(alb, f'3d-{look}-s.webp', 90)
    save((normals(h * k) * .5 + .5) * 255, f'3d-{look}-sn.webp', 90)
    save(np.dstack([np.clip(c, 0, 1) * 255, np.clip(rough, 0, 1) * 255, np.clip(m, 0, 1) * 255]), f'3d-{look}-sr.webp', 92)


def band_coords(T, inset=0.0):
    """for the frame band: s along the edge (units, running round), t from the outer edge (units); mitred corners"""
    X, Z, W, H = T.X, T.Z, T.Wu, T.Hu
    dl, dr, dt, db = X, W - X, Z, H - Z
    e = np.argmin(np.stack([dt, dr, db, dl]), 0)
    t = np.choose(e, [dt, dr, db, dl])
    s = np.choose(e, [X, W + Z, W + H + (W - X), 2 * W + H + (H - Z)])
    return s, t, e


# =========================================================================================== horizon
def honed(T, base, sc=1.0, speck=.5):
    """honed composite stone: a calm cloud, fine aggregate (light and dark grains), a few tiny pores"""
    sh = T.shape
    a = base * (1 + .025 * T.nz(18 * sc) + .015 * T.nz(4 * sc))[..., None]
    g1 = np.clip(T.nz(.7, 1) - 2.0, 0, 1); g2 = np.clip(T.nz(.7, 1) - 2.1, 0, 1)
    a = mix(a, base * .55, g1 * speck); a = mix(a, np.minimum(base * 1.18, 255), g2 * speck)
    pore = np.clip(T.nz(.5, 1) - 2.6, 0, 1)
    h = T.nz(2, .02) - pore * .3
    return a, h


def horizon(n):
    seed(300 + n); T = Top(n); sh = T.shape
    X, Z, W, H = T.X, T.Z, T.Wu, T.Hu
    zh = H * .42; zs = H * .70   # the horizon and the shore (units from the far edge)
    sky, sea, sand, sun = C('#d3d3cc'), C('#4f747a'), C('#c4a47c'), C('#b9502f')
    # sky: the faintest warm glow towards the horizon; sea: deeper towards the shore; sand: honed, a little paler near the sea
    sk, hs = honed(T, sky, speck=.35)
    sk = mix(sk, C('#ddd3c4'), sm(zh - 2.6, zh, Z) * .55)
    se, hse = honed(T, sea, speck=.55)
    se = mix(se, C('#3d6069'), sm(zh, zs, Z) * .6)
    sa, hsa = honed(T, sand, speck=.8)
    sa = mix(sa, C('#d6bb93'), (1 - sm(zs, zs + 1.8, Z)) * .5)
    alb = np.where((Z < zh)[..., None], sk, np.where((Z < zs)[..., None], se, sa))
    h = np.where(Z < zh, hs, np.where(Z < zs, hse, hsa))
    # the sun: a disc on the horizon off centre (only above), its reflection in bars below, shortening and thinning towards the shore
    sx, sr = W * .64, 1.55
    disc = (np.hypot(X - sx, Z - zh) < sr) & (Z < zh)
    sun_a, sun_h = honed(T, sun, speck=.5)
    alb = np.where(disc[..., None], sun_a, alb); h = np.where(disc, sun_h, h)
    bars = np.zeros(sh, bool)
    for i, (dz, w, th) in enumerate([(.16, 1.0, .11), (.42, .8, .09), (.68, .58, .075), (.92, .4, .06), (1.14, .24, .05), (1.33, .12, .04)]):
        bars |= (np.abs(Z - (zh + dz)) < th / 2) & (np.abs(X - sx) < sr * w)
    alb = np.where(bars[..., None], sun_a, alb); h = np.where(bars, sun_h, h)
    # every joint between two stones: a fine dark line, sunk a hair
    lab = np.where(Z < zh, 0, np.where(Z < zs, 1, 2)) + disc * 3 + bars * 4
    jx = np.zeros(sh, bool); jx[:, 1:] |= lab[:, 1:] != lab[:, :-1]; jx[1:, :] |= lab[1:, :] != lab[:-1, :]
    joint = gaussian_filter(jx.astype(float), .7) * 1.8
    alb = alb * (1 - np.clip(joint, 0, 1) * .45)[..., None]; h = h - np.clip(joint, 0, 1) * .4
    rough = np.full(sh, .56) + T.nz(6, .03); metal = np.zeros(sh)
    rough = np.where(disc | bars, .5, rough)
    # a brass hairline along the horizon, end to end
    br = np.abs(Z - zh) < .013
    brass = C('#caa45e') * (1 + .05 * T.nz(0, 1, aniso=(.5, 30)))[..., None]
    alb = np.where(br[..., None], brass, alb); metal = np.where(br, 1, metal); rough = np.where(br, .24, rough); h = np.where(br, h + .25, h)
    # the cups: machined, polished inside (the same stone, darker in the bowl's shade)
    m, ch, rr = T.cups()
    inside = T.inF & (rr < 1)
    alb = np.where(inside[..., None], alb * (.8 + .2 * rr ** 2)[..., None], alb)
    h = h + ch
    rough = np.where(inside, .16, rough); metal = np.where(inside, 0, metal)
    out_top('horizon', T, alb, h, rough, metal, None, blur=.5)


def horizon_sides():
    seed(9)
    s = (128, 1024)
    class S_: pass
    sh = s
    base = C('#8a857c')
    a = base * (1 + .03 * noise(sh, 20, 1) + .02 * noise(sh, 3, 1))[..., None]
    g1 = np.clip(noise(sh, .7, 1) - 2.0, 0, 1); a = mix(a, base * .6, g1 * .6)
    h = noise(sh, 2, .02)
    r = np.full(sh, .6)
    side_maps('horizon', a, h, r, None, None, k=2)


# =========================================================================================== surf
_SW = {}


def strip_wood(T, kind, x0, x1, sd):
    """one laminated strip (grain along z) of a given wood, filling x0..x1 (units)"""
    key = (kind, sd, T.shape)
    if key in _SW: return _SW[key]
    seed(sd)
    sh = T.shape
    P = {'balsa': (C('#e8d6ae'), C('#dcc495'), C('#c9a776'), 40, .1), 'koa': (C('#b36a34'), C('#7a3e1a'), C('#3e1c08'), 26, .25),
         'redwood': (C('#9a3e24'), C('#6e2614'), C('#4a1608'), 18, .2), 'paulownia': (C('#dcc099'), C('#c8a57a'), C('#a98458'), 34, .15),
         'cedar': (C('#c08856'), C('#94603a'), C('#6a3e22'), 22, .2), 'basswood': (C('#eadcc0'), C('#dccca8'), C('#c9b48c'), 50, .05)}[kind]
    a, h = G.wood(sh, P[3] * T.s, P[0], P[1], P[2], warpk=8 * T.s, pore=P[4], axis=1)
    _SW[key] = (a, h)
    return a, h


def surf(n):
    seed(500 + n); T = Top(n); sh = T.shape
    X, Z, W, H = T.X, T.Z, T.Wu, T.Hu
    # the strips, symmetric about the redwood stringer: (kind, width) from the middle out
    half = [('redwood', .034), ('balsa', .018), ('redwood', .012), ('koa', 1.06), ('balsa', .018), ('cedar', .04), ('balsa', .018), ('paulownia', .92),
            ('redwood', .022), ('koa', .62), ('balsa', .016), ('paulownia', 3)]
    xm = W / 2; xs = [0]; [xs.append(xs[-1] + w) for _, w in half]
    alb = np.zeros(sh + (3,)); h = np.zeros(sh)
    dx = np.abs(X - xm)
    for i, (kind, w) in enumerate(half):
        m = (dx >= xs[i] - (0 if i else 1)) & (dx < xs[i + 1])
        if not m.any(): continue
        a, hh = strip_wood(T, kind, xs[i], xs[i + 1], 700 + i * 13 + n)
        alb = np.where(m[..., None], a, alb); h = np.where(m, hh, h)
        gl = np.abs(dx - xs[i + 1]) < .005   # the glue line: a hair of darker wood
        alb = np.where(gl[..., None], alb * .7, alb)
    h = h * .6
    # the tail block (near band) and the nose block (far band): chevrons of redwood, balsa and koa set across the deck
    for zc, sgn in ((H - BZ / 2 - .03, 1), (BZ / 2 + .03, -1)):
        u = (X - xm); v = (Z - zc) * sgn
        blk = (np.abs(u) < .78) & (np.abs(v) < .2)
        ch_ = (v + np.abs(u) * .55) / .052
        lay = np.floor(ch_).astype(int) % 6
        woods = [('redwood', 1), ('balsa', 2), ('koa', 3), ('balsa', 2), ('redwood', 1), ('paulownia', 4)]
        for li, (kind, sd) in enumerate(woods):
            a, _ = strip_wood(T, kind, 0, 1, 900 + sd)
            mm = blk & (lay == li)
            alb = np.where(mm[..., None], a, alb)
        edge = blk & ((np.abs(np.abs(u) - .78) < .006) | (np.abs(np.abs(v) - .2) < .006))
        alb = np.where(edge[..., None], alb * .6, alb)
        tb = blk
    # the resin tint round the rails: turquoise, its inner edge a rounded rectangle; a white pinline and a black one inside it
    ins = np.array([.34, .62]); rr_ = .55
    qx = np.maximum(np.abs(X - W / 2) - (W / 2 - ins[0] - rr_), 0); qz = np.maximum(np.abs(Z - H / 2) - (H / 2 - ins[1] - rr_), 0)
    dout = np.hypot(qx, qz) - rr_   # > 0: in the tint (units past its inner edge)
    tint = (dout > 0) & ~(((np.abs(X - xm) < .78) & ((np.abs(Z - (H - BZ / 2 - .03)) < .2) | (np.abs(Z - (BZ / 2 + .03)) < .2))))
    teal = C('#10838a') * (1 + .035 * T.nz(10))[..., None]
    alb = np.where(tint[..., None], mix(teal, alb * .4 + teal * .6, sm(.0, -.06, -dout) * 0 + (dout < .05) * .25), alb)
    pin = np.abs(dout + .024) < .009
    alb = np.where(pin[..., None], C('#f4f1ea'), alb)
    pin2 = np.abs(dout + .046) < .0045
    alb = np.where(pin2[..., None], C('#1a1a1a'), alb)
    h = h + np.exp(-(dout / .006) ** 2) * .18   # the tint's cut line under the hot coat
    rough = np.full(sh, .22); cc = np.ones(sh); metal = np.zeros(sh)
    # the cups: routed into the deck and glassed — the end grain darker, the resin pooled glossy
    m, ch, rr = T.cups()
    inside = T.inF & (rr < 1)
    alb = np.where(inside[..., None], alb * (.6 + .32 * rr ** 2)[..., None], alb)
    rim = np.exp(-((rr - 1.0) * CUP / .008) ** 2) * T.inF
    alb = alb * (1 - rim * .35)[..., None]
    h = h + ch
    # a fine "hot coat" swirl: the resin's own faint unevenness
    h = h + T.nz(14, .25) * .3
    out_top('surf', T, alb, h, rough, metal, cc, blur=.6)


def surf_sides():
    seed(11)
    s = (128, 1024)
    teal = C('#11858c'); a = teal * (1 + .04 * noise(s, 12, 1))[..., None] * np.ones(s + (3,))
    yy = np.arange(128)[:, None] / 127.0 * np.ones(s)
    a = np.where((np.abs(yy - .5) < .012)[..., None], C('#f4f1ea'), a)   # a pinline round the rail
    h = noise(s, 10, .05)
    side_maps('surf', a, h, np.full(s, .2), None, np.ones(s), k=1)


# =========================================================================================== alii (koa calabash & pewa)
def nacre(T, sc=1.0):
    """white mother-of-pearl: a milky shell, faint rose / green / blue orient in fine bands"""
    u = T.nz(0, 1, aniso=(5 * sc, 14 * sc)) * 1.2 + T.nz(2 * sc, .4) + T.X * 3.1 - T.Z * 1.3
    pal = [C('#f4efe6'), C('#f3dfe2'), C('#e2efe4'), C('#dfe8f4'), C('#f6f0dc')]
    f = (u * 2.2) % len(pal); i0 = np.floor(f).astype(int); t = f - i0
    P = np.stack(pal); return P[i0 % len(pal)] * (1 - t[..., None]) + P[(i0 + 1) % len(pal)] * t[..., None]


# Ka Makau Nui o Māui (Scorpius as the hook Māui fished the islands up with): the head's three stars, then the body down
# and round to the barb; units of the hook's size, y down. Antares (index 4) the red heart
HOOK_HEAD = [(-.30, -1.02), (-.02, -1.0), (.24, -.9)]
HOOK = [(-.02, -1.0), (.08, -.72), (.14, -.46), (.13, -.22), (.10, .02), (.02, .3), (-.14, .56), (-.36, .72), (-.6, .74), (-.78, .6), (-.84, .38), (-.74, .22)]
PLEIADES = [(0, 0), (.09, -.05), (.17, .02), (.12, .1), (.03, .12), (.22, -.08), (.07, .2)]


def starcompass(n):
    """「星の羅針盤」 the sky a Polynesian navigator reads: the star compass — the horizon in 32 houses where the stars rise and
    set — laid in gold leaf on deep indigo lacquer, the Milky Way a dust of light across it, the stars set as mother-of-pearl,
    Māui's fishhook (Scorpius, red Antares at its heart) and Makali'i (the Pleiades) drawn in gold hairline"""
    seed(1200 + n); T = Top(n); sh = T.shape; k = T.k
    X, Z, W, H = T.X, T.Z, T.Wu, T.Hu
    rs = np.random.RandomState(1200 + n)
    cx, cy = W / 2, H / 2
    dx, dy = X - cx, Z - cy; R = np.hypot(dx, dy); A = np.arctan2(dy, dx)
    # ---- the lacquer: indigo, lighter in the middle of the sky, the faint depth of many coats
    t = np.clip(R / (math.hypot(W, H) / 2), 0, 1)
    alb = mix(C('#22386c'), C('#0e1733'), t ** 1.3)
    alb = alb * (1 + .05 * T.nz(0, 1, aniso=(70, 70)) + .02 * T.nz(4, 1))[..., None]
    # the Milky Way: a soft dusty band slanting across, uneven, with dark lanes
    ang = math.radians(-34)
    v = (X - cx) * math.sin(ang) + (Z - cy) * math.cos(ang) + T.nz(0, 1, aniso=(160, 160)) * .3
    mw = np.exp(-(v / 1.1) ** 2) * np.clip(.7 + .35 * T.nz(0, 1, aniso=(30, 50)), 0, 1.3)
    lane = np.clip(T.nz(0, 1, aniso=(12, 40)) - .4, 0, 1) * np.exp(-(v / .5) ** 2)
    alb = mix(alb, C('#5d6fa6'), np.clip(mw * .42 - lane * .3, 0, 1))
    dust = np.clip(T.nz(.45, 1) - 2.1, 0, 1) * 1.6 * (.3 + mw) * np.clip(.6 + .6 * T.nz(6, 1), 0, 1.4)   # (the uncountable faint stars, thick in the band)
    alb = alb + (dust * 90)[..., None] * np.array([.85, .9, 1])
    rough = np.full(sh, .07); cc = np.ones(sh); metal = np.zeros(sh)
    h = T.nz(14, .15) * .2
    gold = C('#ecc56a') * (1 + .05 * T.nz(1.5, 1))[..., None]
    def put_gold(m, lift=.003):
        nonlocal alb, metal, rough, h
        alb = mix(alb, gold, m); metal = np.maximum(metal, m); rough = np.where(m > .5, .24, rough); h = h + m * lift * k
    # ---- the compass: outer double ring, an inner ring, 32 houses as hairlines, ticks, the four quarters marked
    Ro = min(W, H) / 2 - .32; Ri = Ro * .36
    hw = .0065   # (gold hairline half width, units)
    aa = lambda d: np.clip(1 - np.abs(d) / hw + .5, 0, 1)   # (antialiased line from a distance in units)
    ring = aa(R - Ro) + aa(R - (Ro - .07)) + aa(R - Ri) + aa(R - Ri * .55)
    houses = np.round(A / (2 * np.pi / 32)) * (2 * np.pi / 32)
    da = (A - houses) * R   # (distance across the nearest house line, units)
    spoke = aa(da) * ((R > Ri) & (R < Ro - .07))
    major = np.abs(np.sin(houses * 2)) < 1e-3   # (the quarters and their halves: N S E W and the four between)
    spoke = spoke * np.where(major, 1, .55)
    tick = aa(da * .6) * ((R > Ro - .07) & (R < Ro))
    m_, ch, rr = T.cups(); bowl = T.inF & (rr < 1.03)
    put_gold(np.clip(ring + spoke + tick, 0, 1) * np.where(bowl, .25, 1))   # (faint in the bowls: the line dips under the stone)
    # the four quarters: a small gold diamond outside the ring at N, E, S, W (ʻĀkau, Hikina, Hema, Komohana)
    mk = Mask(sh, ss=3)
    for q in range(4):
        a0 = q * np.pi / 2; r0 = Ro + .12; L = .13; Wd = .05
        px_ = lambda r, a: ((cx + r * math.cos(a)) * k, (cy + r * math.sin(a)) * k)
        c0 = px_(r0 - L, a0); c1 = px_(r0 + L, a0)
        e0 = ((cx + r0 * math.cos(a0) - Wd * math.sin(a0)) * k, (cy + r0 * math.sin(a0) + Wd * math.cos(a0)) * k)
        e1 = ((cx + r0 * math.cos(a0) + Wd * math.sin(a0)) * k, (cy + r0 * math.sin(a0) - Wd * math.cos(a0)) * k)
        mk.poly([c0, e0, c1, e1])
    # the heart: an eight-pointed star where the four middle squares meet
    pts = []
    for i in range(16):
        r_ = (.16 if i % 4 == 0 else .07 if i % 2 == 0 else .035); a_ = i * np.pi / 8
        pts.append(((cx + r_ * math.cos(a_)) * k, (cy + r_ * math.sin(a_)) * k))
    mk.poly(pts)
    put_gold(mk.get() / 255.0 if mk.get().max() > 1 else mk.get(), .005)
    # ---- the constellations in gold hairline, their stars in nacre (Antares coral)
    lm = Mask(sh, ss=3)
    hk = 1.7; hx, hy = W * .27, H * .5
    P_ = lambda p, s, ox, oy: ((ox + p[0] * s) * k, (oy + p[1] * s) * k)
    lm.line([P_(p, hk, hx, hy) for p in HOOK], max(1.0, hw * 1.6 * k))
    lm.line([P_(p, hk, hx, hy) for p in HOOK_HEAD], max(1.0, hw * 1.6 * k))
    lmm = lm.get(); lmm = lmm / 255.0 if lmm.max() > 1 else lmm
    put_gold(lmm * .9)
    stars = [(hx + p[0] * hk, hy + p[1] * hk, .05 if i == 4 else .032, i == 4) for i, p in enumerate(HOOK)]
    stars += [(hx + p[0] * hk, hy + p[1] * hk, .034, False) for p in HOOK_HEAD[::2]]
    px0, py0 = W * .74, H * .26
    stars += [(px0 + p[0] * 1.6, py0 + p[1] * 1.6, .026 if i == 0 else .019, False) for i, p in enumerate(PLEIADES)]
    # the other bright stars, scattered (not on the hook)
    for i in range(46):
        x_, y_ = rs.uniform(.25, W - .25), rs.uniform(.3, H - .3)
        stars.append((x_, y_, .012 + rs.exponential(.009), False))
    nac = nacre(T); coral = mix(nac, C('#f08a6a'), .6)
    sm_ = np.zeros(sh); sc_ = np.zeros(sh)
    for x_, y_, r_, red in stars:
        x0, x1 = int(max(0, (x_ - r_ * 4) * T.Wp / W)), int(min(T.Wp, (x_ + r_ * 4) * T.Wp / W) + 1)
        y0, y1 = int(max(0, (y_ - r_ * 4) * k)), int(min(T.Hp, (y_ + r_ * 4) * k) + 1)
        if x0 >= x1 or y0 >= y1: continue
        d = np.hypot(X[y0:y1, x0:x1] - x_, Z[y0:y1, x0:x1] - y_)
        disc = np.clip((r_ - d) * k + .5, 0, 1)
        sm_[y0:y1, x0:x1] = np.maximum(sm_[y0:y1, x0:x1], disc)
        if red: sc_[y0:y1, x0:x1] = np.maximum(sc_[y0:y1, x0:x1], disc)
        # a faint glow round the bigger ones, in the lacquer
        g = np.exp(-(d / (r_ * 2.6)) ** 2) * min(1, r_ / .03) * .35
        alb[y0:y1, x0:x1] = alb[y0:y1, x0:x1] + (g * 60)[..., None] * np.array([.8, .88, 1])
    starc = mix(nac, coral, sc_)
    alb = mix(alb, starc, sm_); rough = np.where(sm_ > .5, .1, rough); h = h + sm_ * .002 * k
    # ---- the cups: lacquered bowls, darker, a gold leaf ring at the lip
    m_, ch, rr = T.cups()
    inside = T.inF & (rr < 1)
    alb = np.where(inside[..., None], alb * (.55 + .35 * rr ** 2)[..., None], alb)
    h = h + ch
    put_gold(np.clip(1 - np.abs(rr - 1.025) * T.k * CUP / 1.3, 0, 1) * T.inF * .45, .0015)
    # ---- the frame: a gold pinstripe round the field, a black lacquer rim
    dl = np.maximum(np.abs(T.fx - n / 2) - n / 2, np.abs(T.fz - n / 2) - n / 2)
    edge = np.minimum(T.d, 9)
    put_gold(aa(T.d - .14) + aa(T.d - .17) * .6)
    rim = np.clip((.09 - T.d) / .03, 0, 1)
    alb = mix(alb, C('#0a0f1f'), rim)
    out_top('alii', T, alb, h, rough, metal, cc, blur=.5)


def starcompass_sides():
    """the slab's sides: the indigo lacquer darkening to the foot, a gold pinstripe below the top edge"""
    seed(31)
    s = (128, 1024)
    yy = np.arange(128)[:, None] / 127.0 * np.ones(s)
    a = mix(C('#1c2e5c'), C('#0b1226'), yy ** .8) * (1 + .03 * noise(s, 14, 1))[..., None]
    m = np.zeros(s); r = np.full(s, .08); c = np.ones(s); h = noise(s, 10, .03)
    ln = np.clip(1 - np.abs(yy - .16) / .012, 0, 1)
    a = mix(a, C('#e0b860'), ln); m = np.maximum(m, ln); r = np.where(ln > .5, .24, r)
    side_maps('alii', a, h, r, m, c, k=1)


def paua(T, sc=1.0):
    """pāua / abalone: ribbons of teal, green, violet and blue, bright seams between them"""
    sh = T.shape
    u = T.nz(0, 1, aniso=(9 * sc, 26 * sc)) * 1.3 + T.nz(3 * sc, .4) + T.X * 1.7 + T.Z * .9
    pal = [C('#0f6d86'), C('#2fa58c'), C('#5a46b0'), C('#2a86d6'), C('#7fd3c4'), C('#1b4f9a')]
    f = (u * 1.6) % len(pal); i0 = np.floor(f).astype(int); t = f - i0
    P = np.stack(pal); a = P[i0 % len(pal)] * (1 - t[..., None]) + P[(i0 + 1) % len(pal)] * t[..., None]
    seam = np.clip(1 - np.abs(np.sin(u * 7.3)) * 4, 0, 1)
    a = mix(a, C('#e6f4f0'), seam * .35)
    return a


def heirloom(n):
    """the colours of a Hawaiian marine painting: a lagoon seen from above under deep resin — turquoise shallows near you,
    ultramarine and violet in the deep, the sunset's magenta and gold glancing off the far water, light nets on the floor;
    a fine silver grid, a pāua shell fillet round the field and a silver rim"""
    seed(900 + n); T = Top(n); sh = T.shape; k = T.k
    X, Z, W, H = T.X, T.Z, T.Wu, T.Hu
    t = np.clip(Z / H + (X / W - .5) * .12 + T.nz(0, 1, aniso=(60, 120)) * .04, 0, 1)   # 0 the far edge, 1 the near
    stops = [(0, '#24174f'), (.16, '#3b2a86'), (.34, '#163f98'), (.55, '#0c68a8'), (.78, '#13a3b4'), (1, '#4fd0c4')]
    alb = np.zeros(sh + (3,))
    for (t0, c0), (t1, c1) in zip(stops, stops[1:]):
        f = np.clip((t - t0) / (t1 - t0), 0, 1); f = f * f * (3 - 2 * f)
        seg = (t >= t0) & (t <= t1)
        alb = np.where(seg[..., None], mix(C(c0), C(c1), f), alb)
    # the sunset glancing off the far water: streaks of magenta and gold, long across the board
    sk = T.nz(0, 1, aniso=(6, 140)); sk2 = T.nz(0, 1, aniso=(3, 70))
    glow = np.exp(-((t - .12) / .09) ** 2)
    alb = mix(alb, C('#c94f92'), np.clip(sk * .5 + .35, 0, 1) * glow * .5)
    alb = mix(alb, C('#f2a25e'), np.clip(sk2 - .9, 0, 1) * glow * .75)
    # the moon's path: a soft pale column of glints from the far edge into the deep
    mx = W * .66
    mp = np.exp(-((X - mx) / (.35 + .6 * t)) ** 2) * np.exp(-((t - .05) / .3) ** 2)
    alb = mix(alb, C('#f6e7d8'), np.clip(sk2 - .4, 0, 1) * mp * .7)
    # the light nets on the floor, strong in the shallows
    def net(s, a):
        v = 1 - np.abs(T.nz(s, 1)) ; return np.clip(v, 0, 1) ** 7 * a
    ca = net(5, 1) + net(9, .7)
    alb = alb + (ca * sm(.35, 1, t) * 70)[..., None] * np.array([.75, 1, .95])
    # soft rays slanting down into the deep
    ray = np.clip(T.nz(0, 1, aniso=(80, 4)) - .3, 0, 1) * sm(.25, .55, t) * (1 - sm(.7, 1, t))
    alb = alb + (ray * 22)[..., None] * np.array([.6, .9, 1])
    rough = np.full(sh, .05); cc = np.ones(sh); metal = np.zeros(sh)
    h = T.nz(12, .2) * .25   # the faint unevenness of a hand-poured coat
    # the silver grid (the squares' joints) and the field's edge
    du = np.minimum(np.abs(T.fx - np.round(T.fx)), np.abs(T.fz - np.round(T.fz)))
    inbox = (T.fx > -.006) & (T.fx < n + .006) & (T.fz > -.006) & (T.fz < n + .006)
    gr = inbox & (du < .006)
    silver = C('#dfe3e6') * (1 + .03 * T.nz(1))[..., None]
    alb = np.where(gr[..., None], silver, alb); metal = np.where(gr, 1, metal); rough = np.where(gr, .18, rough); cc = np.where(gr, .3, cc)
    h = h + gr * .004 * k
    # the cups: polished, deeper in the bowl, a pearl collar at the lip
    m_, ch, rr = T.cups()
    inside = T.inF & (rr < 1)
    alb = np.where(inside[..., None], alb * (.62 + .3 * rr ** 2)[..., None], alb)
    h = h + ch
    lip = (rr >= 1) & (rr < 1.07) & T.inF
    pearl = mix(C('#f3efe9'), paua(T, .5), .25)
    alb = np.where(lip[..., None], mix(alb, pearl, .55), alb); rough = np.where(lip, .1, rough)
    h = h + np.where(lip, np.sqrt(np.clip(1 - ((rr - 1.035) / .035) ** 2, 0, 1)) * .006 * k, 0)
    # the pāua fillet round the field, silver lines either side of it, and the silver rim
    dl = np.maximum(np.abs(T.fx - n / 2) - n / 2, np.abs(T.fz - n / 2) - n / 2)
    pf = (dl > .09) & (dl < .16)
    alb = np.where(pf[..., None], paua(T), alb); rough = np.where(pf, .08, rough); metal = np.where(pf, .25, metal)
    for e in (.09, .16):
        sl = np.abs(dl - e) < .007
        alb = np.where(sl[..., None], silver, alb); metal = np.where(sl, 1, metal); rough = np.where(sl, .18, rough)
        h = h + sl * .004 * k
    rim = T.d < .05
    alb = np.where(rim[..., None], silver, alb); metal = np.where(rim, 1, metal); rough = np.where(rim, .2, rough); cc = np.where(rim, .3, cc)
    h = h + np.where(rim, np.sqrt(np.clip((.05 - T.d) / .03, 0, 1)) * .008 * k, 0)
    out_top('heirloom', T, alb, h, rough, metal, cc, blur=.5)


def heirloom_sides():
    seed(13)
    s = (128, 1024)
    yy = np.arange(128)[:, None] / 127.0 * np.ones(s)
    a = mix(C('#123f8e'), C('#1a1440'), yy) * (1 + .05 * noise(s, 14, 1))[..., None]   # deep resin, darker towards the foot
    m = np.zeros(s); r = np.full(s, .06); c = np.ones(s); h = noise(s, 10, .04)
    ln = np.abs(yy - .14) < .02   # a silver line near the top edge
    a = np.where(ln[..., None], C('#dfe3e6'), a); m = np.where(ln, 1, m); r = np.where(ln, .18, r)
    side_maps('heirloom', a, h, r, m, c, k=1)


# =========================================================================================== main
LOOKS = {'alii': (starcompass, starcompass_sides), 'horizon': (horizon, horizon_sides), 'surf': (surf, surf_sides), 'heirloom': (heirloom, heirloom_sides)}

if __name__ == '__main__':
    args = [a for a in sys.argv[1:] if a != 'preview' and not a.startswith('n=')]
    ns = [int(v) for a in sys.argv[1:] if a.startswith('n=') for v in a[2:].split(',')] or [6, 8, 10]
    for k in (args or list(LOOKS)):
        top, side = LOOKS[k]
        side()
        for n in ns: top(n)
