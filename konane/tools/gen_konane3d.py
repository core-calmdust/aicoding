#!/usr/bin/env python3
"""The 3D boards of Kōnane beside the stone papamū and the quilt (atlas/models/konane.js, 2026-12-11).
Every board is baked whole for each size (6 × 6, 8 × 8, 10 × 10: the cups move with the size), its top in three maps
  img/3d-<look>-<n>-c|n|r.webp   the top (the slab is (n + .9) × (n + 1.6) units, the picture as tall as SIZE, as wide as it
                                 takes): unlit albedo, normal map of the height field (OpenGL), R clearcoat / G roughness / B metalness
  img/3d-<look>-s|sn|sr.webp     the slab's sides (u along the edge, v up)
and the tops are then GPU-compressed (konane/tools/bake_konane_ktx2.js → img/k/<look>-<n>-c|n|r[-h].ktx2).
  boards:
    alii      「コア材とペワ継ぎ」 history: curly koa as in the ali'i's heirloom calabashes, one book-matched slab, oiled, turned cups;
              natural checks in the band stopped by bow-tie patches (pewa) of dark kou, as the old bowl-makers mended their bowls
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
def table(n, step, rs):
    """1D: the grain lines across the board (index = u' / step): dark lines of random weight, clustered"""
    a = rs.exponential(1, n) ** 1.6
    a = a * (rs.rand(n) < .5)
    env = gaussian_filter(rs.standard_normal(n), 40); env = env / env.std()
    a = a * np.clip(.85 + .35 * env, .45, 1.6)
    lines = gaussian_filter(a, .6); lines = lines / np.percentile(lines, 96)
    broad = gaussian_filter(rs.standard_normal(n), 60); broad /= broad.std()
    mid = gaussian_filter(rs.standard_normal(n), 12); mid /= mid.std()
    return np.clip(lines, 0, 1.4), broad, mid

def koa(U, V, ppu, sd=1, curl=1.0):
    """curly koa: U across the grain, V along it (units), ppu px per unit. returns albedo (0..255), height (px-ish), roughness"""
    rs = np.random.RandomState(sd); G.seed(sd)
    sh = U.shape; s = ppu / 213.3
    # the grain's slow sweep, and a cathedral bend here and there
    sweep = noise(sh, 0, 1, aniso=(260 * s, 90 * s)) * .1 + noise(sh, 0, 1, aniso=(80 * s, 40 * s)) * .05
    # the curl: the fibres ripple sideways; the ripple's wavelength / phase wander, its strength comes and goes in patches
    lam = .09 * (1 + .18 * noise(sh, 0, 1, aniso=(200 * s, 200 * s)))
    ph = V / lam + noise(sh, 0, 1, aniso=(40 * s, 220 * s)) * 1.6 + U * .6 + noise(sh, 0, 1, aniso=(3 * s, 10 * s)) * .12
    wv = np.sin(2 * np.pi * ph) + .15 * np.sin(4 * np.pi * ph + .8)
    A = np.clip(.55 + .55 * noise(sh, 0, 1, aniso=(70 * s, 160 * s)), 0, 1.2) * curl
    d = A * .0062 * wv
    up = U + sweep + d
    step = .0042; n0 = int(np.floor(up.min() / step)) - 4; n = int(np.ceil(up.max() / step)) - n0 + 8
    lines, broad, mid = table(n, step, rs)
    idx = up / step - n0
    L = np.interp(idx, np.arange(n), lines); B = np.interp(idx, np.arange(n), broad); M = np.interp(idx, np.arange(n), mid)
    # colour: from the broad streaks along the grain (gold ↔ red-brown), the grain lines dark chocolate
    t = np.clip(.55 + .26 * B + .15 * M + .05 * noise(sh, 0, 1, aniso=(4 * s, 40 * s)), 0, 1)
    lo, me, hi = C('#6e2c0a'), C('#b5601c'), C('#e8aa56')
    base = np.where((t < .5)[..., None], mix(lo, me, t / .5), mix(me, hi, (t - .5) / .5))
    base = mix(base, C('#3a1203'), np.clip(L, 0, 1) ** .9 * .6)
    # the chatoyance: where the fibres lean one way the light comes back bright, the other way dark
    sl = np.gradient(gaussian_filter(d, 2.5 * s), axis=0) * ppu   # d(d)/dV
    sl = sl / (np.percentile(np.abs(sl), 98) + 1e-6)
    chat = np.tanh(sl * 1.6)
    base = base * (1 + .17 * chat)[..., None]
    # fine fibres following the same ripple
    fs = .0016; fn = int(np.ceil((up.max() - up.min()) / fs)) + 8
    fib = gaussian_filter(rs.standard_normal(fn), .7); fib /= fib.std()
    F = np.interp((up - up.min()) / fs, np.arange(fn), fib)
    base = base * (1 + .07 * F)[..., None]
    # pores: tiny dark dashes along the lines
    pr = np.clip(noise(sh, 0, 1, aniso=(2.5 * s, .6 * s)) - 2.4, 0, 1)
    base = base * (1 - pr * .35)[..., None]
    h = -L * .06 - pr * .25   # (oiled and rubbed flat: the figure is in the light, not in the relief)
    rough = .32 - .05 * chat + .03 * L
    return base, h, rough


def koa3(Hp, Wp, ppu, sd=1):
    """curly koa as in the photographs: a dense run of fine dark fibre lines (a few px apart) along the grain, each kinking in
    small steps where the curl crosses — the kinks lined up across the board in bands, which catch the light (chatoyance);
    fine pale lines between, a golden ground streaked lighter and darker. Hp × Wp px, ppu px per unit; the grain runs down
    the picture (rows). returns albedo, height, roughness"""
    rs = np.random.RandomState(sd); G.seed(sd)
    sh = (Hp, Wp); s = ppu / 100.0
    nz = lambda sy, sx, a=1.0: noise(sh, 0, a, aniso=(sy * s, sx * s))
    y, x = np.mgrid[0:Hp, 0:Wp].astype(np.float32)
    # ---- the curl: its phase down the grain (bands gently arched and tilted), its strength in patches, the step-shaped jog
    sweep = nz(300, 160) * .16 * ppu
    lam = .1 * ppu * (1 + .2 * nz(200, 200) + .08 * nz(40, 40))
    ph = np.cumsum(1.0 / lam, axis=0) + nz(60, 120) * .9 + x / ppu * .22 + nz(220, 420) * 1.6
    stre = np.clip(.9 + .22 * nz(120, 70) + .22 * nz(18, 140), .45, 1.3)
    P = 2 * np.pi * ph
    tri = (np.sin(P) + .34 * np.sin(2 * P) + .1 * np.sin(3 * P)) / 1.2   # (a slow lean then a quick jog back: the curl's hook, not a zigzag)
    ph = ph - ph.min(); NB = int(ph.max()) + 3; ab = np.clip(rs.gamma(3.0, .36, NB), .4, 2.0)   # (each ripple its own depth: some deep, some hardly there)
    tri = tri * np.interp(ph, np.arange(NB), ab)
    D = sweep + stre * .03 * ppu * (tri + .3 * nz(5, 12))   # (+ each line's own touch: the kinks are not stamped)
    xs = x + D
    # ---- the lines: isolines of a warped coordinate q, unevenly spaced (a 1D density across the grain)
    N1 = Wp * 3; xx1 = np.arange(N1) - Wp
    dens = gaussian_filter(rs.standard_normal(N1), .05 * ppu); dens /= dens.std()
    dens2 = gaussian_filter(rs.standard_normal(N1), .012 * ppu); dens2 /= dens2.std()
    dens = np.clip(1 + .3 * dens + .2 * dens2, .35, 2) / (.03 * ppu)
    Q1 = np.cumsum(dens)
    q = np.interp(xs, xx1, Q1)
    qy, qx = np.gradient(q)
    gq = np.sqrt(qx ** 2 + qy ** 2) + 1e-6
    idx = np.floor(q).astype(np.int64); fq = q - idx
    NL = int(Q1[-1]) + 4
    cl = gaussian_filter(rs.standard_normal(NL), 7.0); cl /= cl.std()   # (lines gather in darker runs)
    wt = np.clip((.25 + rs.exponential(1.0, NL) ** 1.2 * .6) * (1 + .2 * cl), 0, 1.4) * (rs.rand(NL) < .93)
    wd = (.0045 + rs.exponential(.0035, NL)) * ppu
    brk = np.clip(.55 + .6 * nz(22, 1.5), 0, 1.3)   # (a line fades and comes back along its length)
    dpx = np.abs(fq - .5) / gq   # (distance to the line at q = idx + .5, in px across it: even where it leans)
    dark = wt[idx] * np.exp(-(dpx / wd[idx]) ** 2) * brk
    lt = rs.exponential(1.0, NL) * .7 * (rs.rand(NL) < .7)
    dl = np.minimum(fq, 1 - fq) / gq   # (the pale fibre between: at q = idx)
    pale = lt[idx] * np.exp(-(dl / (.004 * ppu)) ** 2) * np.clip(.5 + .7 * nz(15, 1.5), 0, 1)
    q2 = q * 2.6 + .3 * np.interp(xs, xx1, dens2 * 0 + gaussian_filter(rs.standard_normal(N1), 3.0) * 4)
    i2 = np.floor(q2).astype(np.int64); f2 = q2 - i2; N2 = int(q2.max()) + 4; i2 = np.clip(i2, 0, N2 - 1)
    w2 = rs.exponential(1.0, N2) * .22
    fine2 = w2[np.clip(i2, 0, N2 - 1)] * np.exp(-((np.abs(f2 - .5) / (gq * 2.6)) / (.0028 * ppu)) ** 2) * np.clip(.4 + .8 * nz(9, 1), 0, 1)   # (the fibres between: hair-fine, broken)
    dark = dark + fine2
    # ---- the ground: broad streaks along the grain (through the warp), the fibre texture, pores
    def streak(sig_u):
        t1 = gaussian_filter(rs.standard_normal(N1), sig_u * ppu); t1 /= t1.std()
        return np.interp(xs, xx1, t1)
    B = streak(.16); M = streak(.045)
    t = np.clip(.56 + .14 * B + .1 * M + .05 * nz(40, 10), 0, 1)
    c0, c1, c2 = C('#7c3810'), C('#bf7230'), C('#e8b062')
    base = np.where((t < .5)[..., None], mix(c0, c1, t / .5), mix(c1, c2, (t - .5) / .5))
    NF = noise((Hp, N1), 0, 1, aniso=(3.5 * s, .22 * s))
    fibre = map_coordinates(NF, [y, xs + Wp], order=1, mode='nearest')
    base = base * (1 + .1 * fibre)[..., None]
    PN = noise((Hp, N1), 0, 1, aniso=(.9 * s, .25 * s))
    pore = np.clip((map_coordinates(PN, [y, xs + Wp], order=1, mode='nearest') - 2.1) * 1.5, 0, 1)
    base = mix(base, C('#f2c888'), np.clip(pale, 0, 1) * .5)
    dk = np.clip(dark * 1.15 + pore * .5, 0, 1)
    base = mix(base, C('#4e1c06'), dk ** .8 * .78)
    # ---- the light: the fibres' lean in the curl (bright one way, dark the other: bands across), and broad soft shading
    sl = np.gradient(gaussian_filter(D - sweep, (2.5 * s, 1.5 * s)), axis=0); sl /= np.percentile(np.abs(sl), 97) + 1e-6
    fine = np.tanh(sl * 1.4) * np.clip(stre, 0, 1)
    hb = gaussian_filter(np.sin(2 * np.pi * (ph / 4.3 + nz(150, 200) * .35)) + .5 * np.sin(2 * np.pi * (ph / 2.6 + nz(90, 160) * .4)), (4 * s, 2 * s)) / 1.2
    lum = 1 + .17 * fine + .12 * hb + .04 * nz(80, 30)
    base = base * lum[..., None]
    base = mix(base, C('#8a3a0e'), np.clip(-fine, 0, 1) * .18)   # (the shadowed side of a band goes red-brown, not grey)
    base = gaussian_filter(base, (.3 * s, .3 * s, 0))
    h = -dk * .03
    rough = .34 - .05 * fine + .02 * dk
    return base, h, rough


def bowtie(m, cx, cy, ang, L, Wd, waist):
    """a pewa: the bow-tie patch that stops a crack in a calabash — two flared wings meeting at a narrow waist (px)"""
    ca, sa = math.cos(ang), math.sin(ang)
    P = lambda u, v: (cx + u * ca - v * sa, cy + u * sa + v * ca)
    m.poly([P(-L / 2, -Wd / 2), P(0, -waist / 2), P(L / 2, -Wd / 2), P(L / 2, Wd / 2), P(0, waist / 2), P(-L / 2, Wd / 2)])


def alii(n):
    """koa as in the ali'i's heirloom calabashes ('umeke lā'au): one wide slab of curly koa, oiled; two natural checks
    in the band stopped by pewa of dark kou, as the old bowl-makers mended their treasured bowls"""
    seed(77 + n); T = Top(n); sh = T.shape; k = T.k
    X, Z, W, H = T.X, T.Z, T.Wu, T.Hu
    hw = T.Wp // 2
    hs = (T.Hp, hw)
    # the half slab: curly koa, the grain along the board's length (the lines ripple sideways: the curl, and its chatoyance)
    alb, h, rough = koa3(T.Hp, T.Wp, T.Wp / T.Wu, 77)   # (fibre bundles drawn one by one: see koa3)
    seed(78 + n)
    h = h * .5; rough = rough + T.nz(3, .02)
    cc = np.full(sh, .6); metal = np.zeros(sh)
    # two incised lines round the field, as the turner's lines round a bowl's lip
    for off in (.1, .14):
        dl = np.maximum(np.abs(T.fx - n / 2) - n / 2, np.abs(T.fz - n / 2) - n / 2)
        g = np.exp(-((dl - off) / .006) ** 2)
        alb = alb * (1 - g * .45)[..., None]; h = h - g * .006 * k
    # the checks and their pewa (in the band only): a meandering crack from the edge, stopped by bow ties of dark kou
    crk = Mask(sh, ss=2); pw = Mask(sh, ss=3)
    rs = np.random.RandomState(40 + n)
    def check(x0, z0, dx, dz, L, ties):
        pts = []; x, z = x0, z0
        for i in range(24):
            t = i / 23; pts.append((x * k * T.Wp / (W * k), z * k))
            x += dx * L / 23 + rs.uniform(-.012, .012) * (dz != 0); z += dz * L / 23 + rs.uniform(-.012, .012) * (dx != 0)
        crk.line(pts, max(1.4, k * .0026))
        ang = math.atan2(dz, dx) + math.pi / 2
        for t in ties:
            px_, pz_ = pts[int(t * 23)]
            bowtie(pw, px_, pz_, ang, .4 * k, .21 * k, .085 * k)
    check(W * .27, 0, 0, 1, .66, (.26, .8))   # from the far edge
    check(W * .71, H, 0, -1, .6, (.5,))   # from the near edge
    check(W, H * .58, -1, 0, .34, (.55,))   # from the right edge, in the narrow band
    cm = crk.get(); pm = pw.get()
    cm = cm * (1 - pm)
    alb = alb * (1 - cm * .75)[..., None]; h = h - cm * .012 * k
    # the patches: kou, near-black brown with its own fine grain across the crack, a hairline round each
    ka, kh = G.wood(sh, 14 * T.s, C('#4a2512'), C('#2e1408'), C('#140802'), warpk=8 * T.s, pore=.3, axis=0)
    edge = np.clip(gaussian_filter(pm, 1.0) - pm, 0, 1) + np.clip(pm - gaussian_filter(pm, 1.0), 0, 1)
    alb = mix(alb, ka, pm); h = h * (1 - pm) + kh * pm * .8
    alb = alb * (1 - np.clip(edge * 2.5, 0, 1) * .5)[..., None]
    rough = np.where(pm > .5, .3, rough)
    # the cups: turned, darker in the end grain, faint tool rings, a fine bead round the rim
    m, ch, rr = T.cups()
    inside = T.inF & (rr < 1)
    alb = np.where(inside[..., None], alb * (.82 + .14 * rr ** 2)[..., None], alb)
    h = h + ch + np.sin(rr * 46) * .04 * inside
    bead = np.exp(-((rr - 1.06) * CUP / .012) ** 2) * T.inF
    h = h + bead * .01 * k; alb = mix(alb, alb * 1.1, bead * .5)
    rough = np.where(inside, .42, rough)
    out_top('alii', T, alb, h, rough, metal, cc)


def alii_sides():
    """the slab's sides in one picture, two halves (a gutter between): the top half the long edges — the grain running along them,
    the curl crossing it as soft bands — and the bottom half the end grain of the far / near ends — the growth rings in shallow
    arcs, the scattered pores; tiling round (u: 2.4 units a repeat, as atlas/models/konane.js maps the sides)"""
    Wp, Hh = 2048, 256; P = 2.4; ppu = Wp / P; s = ppu / 213.3
    rs = np.random.RandomState(9); G.seed(9)
    y, x = np.mgrid[0:Hh, 0:Wp].astype(np.float32)
    U = x / ppu; V = y * .52 / Hh   # (V down from the top edge: the 256 rows span the slab's .52)
    sh = (Hh, Wp)
    wn = lambda sy, sx, a=1.0: noise(sh, 0, a, wrap=True, aniso=(sy, sx))
    # ---- the long edge: fibres along u, their lines straight across v (on the edge the curl does not bend the lines: it shows as
    # soft bands of light and shade crossing them, the "flame")
    lam = P / round(P / .09)
    ph = U / lam + wn(30 * s, 200 * s) * .8 + V * 1.2
    band = np.sin(2 * np.pi * ph); band = gaussian_filter(np.sign(band) * np.abs(band) ** .7, 1.5 * s, mode='wrap')
    amt = np.clip(.5 + .5 * wn(60 * s, 300 * s), 0, 1)
    vp = V + wn(80 * s, 400 * s) * .012
    step = .0042; n0 = int(np.floor(vp.min() / step)) - 4; n = int(np.ceil(vp.max() / step)) - n0 + 8
    lines, broad, mid = table(n, step, rs)
    idx = vp / step - n0
    L = np.interp(idx, np.arange(n), lines); B = np.interp(idx, np.arange(n), broad); M = np.interp(idx, np.arange(n), mid)
    t = np.clip(.5 + .24 * B + .15 * M + .04 * wn(2 * s, 30 * s), 0, 1)
    lo, me, hi = C('#6e2c0a'), C('#b5601c'), C('#dc9a4a')
    ea = np.where((t < .5)[..., None], mix(lo, me, t / .5), mix(me, hi, (t - .5) / .5))
    ea = mix(ea, C('#3a1203'), np.clip(L, 0, 1) ** .9 * .5)
    chat = band * amt
    ea = ea * (1 + .14 * chat)[..., None]
    eh = -L * .06; er = .32 - .05 * chat + .03 * L
    # ---- the end grain: growth rings in shallow arcs (the log's heart far below), late wood a fine dark line, pores as dots
    rr = V + .05 * (1 - np.cos(2 * np.pi * U / P)) + wn(20 * s, 60 * s) * .01
    rw = .05; f = rr / rw; fr = f - np.floor(f)
    late = np.exp(-((fr - .88) / .05) ** 2) + .5 * np.exp(-((fr - .2) / .12) ** 2)
    na = mix(C('#7a3610'), C('#a3541c'), np.clip(.5 + .35 * wn(10 * s, 40 * s), 0, 1))
    na = mix(na, C('#4a1a06'), np.clip(late, 0, 1) * .55)
    pores = np.clip(noise(sh, .8 * s, 1, wrap=True) - 2.2, 0, 1)
    na = mix(na, C('#2a0e04'), pores * .8)
    rays = np.clip(wn(4 * s, .5 * s) - 2.0, 0, 1) * .12   # (the fine rays, across the rings)
    na = na * (1 + rays)[..., None]
    nh = -pores * .4 - late * .05; nr = np.full(sh, .46) + pores * .2
    # the two halves, a gutter of 16 px of each between (the picture is upside down to v: row 0 is v = 1)
    g = 16
    a = np.zeros((2 * Hh + 2 * g, Wp, 3)); h = np.zeros(a.shape[:2]); r = np.zeros(a.shape[:2])
    a[:Hh + g] = np.concatenate([ea, ea[-1:].repeat(g, 0)]); h[:Hh + g] = np.concatenate([eh, eh[-1:].repeat(g, 0)]); r[:Hh + g] = np.concatenate([er, er[-1:].repeat(g, 0)])
    a[Hh + g:] = np.concatenate([na[:1].repeat(g, 0), na]); h[Hh + g:] = np.concatenate([nh[:1].repeat(g, 0), nh]); r[Hh + g:] = np.concatenate([nr[:1].repeat(g, 0), nr])
    side_maps('alii', a, h * 6, r, None, np.full(r.shape, .6), k=1)


# =========================================================================================== heirloom (lagoon twilight)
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
LOOKS = {'alii': (alii, alii_sides), 'horizon': (horizon, horizon_sides), 'surf': (surf, surf_sides), 'heirloom': (heirloom, heirloom_sides)}

if __name__ == '__main__':
    args = [a for a in sys.argv[1:] if a != 'preview' and not a.startswith('n=')]
    ns = [int(v) for a in sys.argv[1:] if a.startswith('n=') for v in a[2:].split(',')] or [6, 8, 10]
    for k in (args or list(LOOKS)):
        top, side = LOOKS[k]
        side()
        for n in ns: top(n)
