#!/usr/bin/env python3
"""The 3D boards of Kōnane beside the stone papamū and the quilt (atlas/models/konane.js, 2026-12-11).
Every board is baked whole for each size (6 × 6, 8 × 8, 10 × 10: the cups move with the size), its top in three maps
  img/3d-<look>-<n>-c|n|r.webp   the top (the slab is (n + .9) × (n + 1.6) units, the picture as tall as SIZE, as wide as it
                                 takes): unlit albedo, normal map of the height field (OpenGL), R clearcoat / G roughness / B metalness
  img/3d-<look>-s|sn|sr.webp     the slab's sides (u along the edge, v up)
and the tops are then GPU-compressed (konane/tools/bake_konane_ktx2.js → img/k/<look>-<n>-c|n|r[-h].ktx2).
  boards:
    alii      「王の羽毛とコウ材」 history: a slab of oiled kou (the wood of the ali'i's calabashes) with turned cups, framed by a band
              of feather work as on the royal cloaks ('ahu 'ula) — red 'i'iwi feathers, yellow 'ō'ō triangles and crescents —
              between two braided sennit cords
    horizon   「水平線」 modern / abstract: one honed slab laid as sky, sea and sand, a terracotta sun on the horizon, its reflection
              in bars, a brass hairline along the horizon; machined cups polished inside
    surf      「ウッドサーフボード」 a proposal: a glassed wooden longboard — strips of balsa, koa, paulownia and cedar about a
              redwood stringer under deep resin, a turquoise resin tint round the rails with a white pinline
    heirloom  「ハワイアン・ヘアルーム」 luxury: Hawaiian heirloom jewellery (from Queen Lili'uokalani's day) made a board — squares of
              polished gold and black enamel, every cup a gold bowl engraved with a plumeria, milgrain between, a black enamel
              band engraved with the scroll of maile and plumeria, a scalloped gold rim
python3 konane/tools/gen_konane3d.py [alii] [horizon] [surf] [heirloom] [n=6,8,10] [preview]
   SIZE=2048 (default) the height of the top in px; OUT=dir"""
import os, sys, math
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, distance_transform_edt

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


# =========================================================================================== alii
def feathers(T, inside, tdir, ssize=.075, dens=3.2, seed_=1):
    """small contour feathers tied on in overlapping rows (a cloak's netting), each its own stamp: tips towards −grad t (the
       outer edge), a little turned this way and that. inside: the band mask; tdir(x, y) → (dx, dy) unit vector pointing out.
       Painted from the inner rows out… no: the outer rows first, each row nearer the root covering the quills of the one before.
       returns (height px, shade 0 root → 1 tip, id 0..1 per feather, edge 0 middle → 1 rim, cover 0..1)"""
    rng = np.random.default_rng(seed_)
    k = T.k; L0 = ssize * k   # feather length px
    hgt = np.zeros(T.shape, np.float32); shade = np.zeros(T.shape, np.float32); fid = np.zeros(T.shape, np.float32)
    edge = np.ones(T.shape, np.float32); cov = np.zeros(T.shape, np.float32); brb = np.full(T.shape, .5, np.float32)
    ys, xs = np.nonzero(inside)
    area = len(ys); n = int(area / (L0 * L0 * .62) * dens)
    pick = rng.integers(0, area, n); py = ys[pick] + rng.uniform(-.5, .5, n); px = xs[pick] + rng.uniform(-.5, .5, n)
    tv = T.d[py.astype(int), px.astype(int)]   # the root's distance from the outer edge: outer rows first
    order = np.argsort(tv)
    Hh, Ww = T.shape
    for i in order:
        x0, y0 = px[i], py[i]
        dx, dy = tdir(int(x0), int(y0)); a = math.atan2(dy, dx) + rng.normal(0, .28)
        ca, sa = math.cos(a), math.sin(a)
        Lf = L0 * rng.uniform(.8, 1.2); Wf = Lf * rng.uniform(.8, .95)
        R = int(Lf * 1.25) + 2
        xa, xb, ya, yb = max(0, int(x0) - R), min(Ww, int(x0) + R + 1), max(0, int(y0) - R), min(Hh, int(y0) + R + 1)
        if xa >= xb or ya >= yb: continue
        yy, xx = np.mgrid[ya:yb, xa:xb].astype(np.float32)
        lx, ly = xx - x0, yy - y0
        v = (lx * ca + ly * sa) / Lf + .1        # along: 0 at the quill → ~1.1 at the tip
        u = (-lx * sa + ly * ca) / (Wf * .5)     # across
        w = np.clip(np.sqrt(np.clip(v, 0, None) / .5), 0, 1) * np.sqrt(np.clip(1 - ((v - .55) / .58) ** 2, 0, 1)) * 1.05   # ovate, round at the tip
        m = (v > 0) & (v < 1.1) & (np.abs(u) < w) & inside[ya:yb, xa:xb]
        if not m.any(): continue
        q = np.clip(1 - np.abs(u) / np.maximum(w, 1e-3), 0, 1)
        soft = np.clip(q * 3, 0, 1) * np.clip((1.1 - v) * 6, 0, 1)
        hh = (np.sqrt(q) * .6 + np.clip(v, 0, 1) * .55) * Lf * .12 + rng.uniform(0, Lf * .04)
        sl = (slice(ya, yb), slice(xa, xb))
        mm = m & (soft > .15)
        hgt[sl] = np.where(mm, hh, hgt[sl]); shade[sl] = np.where(mm, np.clip(v / 1.1, 0, 1), shade[sl])
        bb = .5 + .5 * np.sin((np.abs(u) * 1.6 - v) * 10) - np.exp(-(u / .1) ** 2) * (v < .85) * .6   # the barbs, the quill
        brb[sl] = np.where(mm, bb, brb[sl])
        fid[sl] = np.where(mm, rng.uniform(), fid[sl]); edge[sl] = np.where(mm, 1 - q, edge[sl]); cov[sl] = np.where(mm, np.maximum(cov[sl], soft), cov[sl])
    return hgt, shade, fid, edge, cov, brb


def braid(T, s, t, t0, w):
    """a braided sennit cord ('aha) centred at t0, width w: (mask, height px)"""
    q = (t - t0) / (w / 2)
    m = np.clip((1 - np.abs(q)) * w / 2 * T.k / 1.0, 0, 1)
    ph = s / (w * .9) * 2 * np.pi
    strand = np.where(np.sin(ph) * np.sign(q + 1e-6) > 0, np.cos((q - np.sign(q) * .5) * np.pi), np.cos(q * np.pi / 2) * .8)
    chev = .5 + .5 * np.cos(ph * 2 + np.abs(q) * 4)
    h = (np.sqrt(np.clip(1 - q * q, 0, 1)) * .8 + strand * .15 + chev * .1) * w * .45 * T.k
    return m * (np.abs(q) < 1), h * (np.abs(q) < 1)


def alii(n):
    seed(77 + n); T = Top(n)
    sh = T.shape
    # kou: honey to deep brown with dark streaks, figured, oiled and rubbed
    wa, wh = G.wood(sh, 30 * T.s, C('#a86434'), C('#6e3416'), C('#341406'), warpk=18 * T.s, pore=.24, axis=1, fig=1.2)
    streak = np.clip(T.nz(0, 1, aniso=(260, 14)) - .9, 0, 2)   # long dark streaks along the grain
    wa = mix(wa, C('#3a1808'), streak * .3)
    tone = T.nz(0, 1, aniso=(200, 60))   # broad ribbons of honey and red-brown across the board
    wa = mix(wa, C('#8c3e1c'), np.clip(tone, 0, 1) * .25)
    alb = wa.copy(); h = wh * 1.2
    rough = np.full(sh, .36) + T.nz(3, .03); cc = np.full(sh, .85); metal = np.zeros(sh)
    # the cups: turned, darker in the end grain, tool rings, a fine bead round the rim
    m, ch, rr = T.cups()
    inside = T.inF & (rr < 1)
    alb = np.where(inside[..., None], alb * (.62 + .3 * rr ** 2)[..., None], alb)
    ring = np.sin(rr * 46) * .04 * inside
    h = h + ch + ring
    bead = np.exp(-((rr - 1.06) * CUP / .012) ** 2) * T.inF
    h = h + bead * .012 * T.k
    alb = mix(alb, alb * 1.12, bead * .5)
    rough = np.where(inside, .42, rough)
    # the band: sennit cord, feathers, sennit cord — from the outer edge to just short of the cups (narrow on the sides, wide on the
    # far / near bands): mitred by the band's own width so the corners meet on the diagonal of each corner panel
    o0 = .05; ws = np.array([.74, .41, .74, .41])   # the inner edge (t) on each side: far, right, near, left
    X, Z, W_, H_ = T.X, T.Z, T.Wu, T.Hu
    dd = np.stack([Z, W_ - X, H_ - Z, X]); e = np.argmin((dd - o0) / (ws[:, None, None] - o0), 0)
    t = np.choose(e, dd); tin = ws[e]
    L = np.array([W_, H_, W_, H_]); sl = np.choose(e, [X, Z, W_ - X, H_ - Z]); Ls = L[e]
    s = np.choose(e, [X, W_ + Z, W_ + H_ + (W_ - X), 2 * W_ + H_ + (H_ - Z)])
    cw = .038
    fb = (t > o0 + cw * .5) & (t < tin - cw * .5)
    gy_, gx_ = np.gradient(t)   # outwards: down the slope of t
    def tdir(x, y): l = math.hypot(gx_[y, x], gy_[y, x]) or 1; return -gx_[y, x] / l, -gy_[y, x] / l
    fh, fsh, fid, fed, fcov, fbarb = feathers(T, fb, tdir, ssize=.064, seed_=n)
    tt = np.clip((t - o0 - cw / 2) / (tin - o0 - cw), 0, 1)   # 0 outer → 1 inner
    # yellow 'ō'ō triangles standing on the outer cord, points in; the corner panels apart
    cs_ = np.choose(e, [np.full_like(X, .41), np.full_like(X, .74), np.full_like(X, .41), np.full_like(X, .74)])   # the corner panel's length along this side
    span = Ls - 2 * cs_
    per = .56; cnt = np.maximum(1, np.round(span / per)); pp = span / cnt
    q = (sl - cs_) / pp; fq = q - np.floor(q) - .5
    inSpan = (sl > cs_) & (sl < Ls - cs_)
    tri = inSpan & (np.abs(fq) < (1 - tt) * .3) & (tt < .86)
    # a yellow line of feathers along the inner cord
    line = inSpan & (tt > .9)
    # the corner panels: a crescent (hoaka) opening towards the field, a dot in it
    cxp = np.where(X < W_ / 2, (o0 + .41) / 2, W_ - (o0 + .41) / 2); czp = np.where(Z < H_ / 2, (o0 + .74) / 2, H_ - (o0 + .74) / 2)
    sx_ = np.sign(W_ / 2 - X); sz_ = np.sign(H_ / 2 - Z)
    dxc = (X - cxp) / .16; dzc = (Z - czp) / .27
    rc = np.hypot(dxc, dzc)
    corner = ~inSpan
    cres = corner & (rc < 1) & (np.hypot(dxc - sx_ * .5, dzc - sz_ * .5) > .9)
    dot = corner & False
    yel = (tri | line | cres | dot) & fb
    blk = fb & ((tt < .05) | ((tt > .84) & (tt < .9) & inSpan))
    red = mix(C('#b81a10'), C('#cc2c18'), fid)
    red = mix(red, C('#5e0604'), fsh ** 2.2 * .5)
    ye = mix(C('#ecb420'), C('#fbcc3a'), fid)
    ye = mix(ye, C('#9a5e04'), fsh ** 2.2 * .45)
    bk = mix(C('#121010'), C('#2e2822'), fid)
    fc = np.where(yel[..., None], ye, np.where(blk[..., None], bk, red))
    barb = fbarb
    fc = fc * (.9 + .1 * barb)[..., None] * (1 - fed ** 1.5 * .22)[..., None] * (.78 + .22 * fcov)[..., None]
    alb = np.where(fb[..., None], fc, alb)
    h = np.where(fb, fh + barb * .0015 * T.k - .01 * T.k, h)
    rough = np.where(fb, .9 - fid * .06, rough); cc = np.where(fb, 0, cc)
    # the cords, over the feathers' edges
    for k0, t0 in ((0, o0 + cw / 2), (1, tin - cw / 2)):
        bm, bh = braid(T, s, t, t0, cw)
        cord = mix(C('#6e4a2a'), C('#a8834f'), np.clip(bh / (cw * .45 * T.k), 0, 1))
        alb = mix(alb, cord * (.9 + .1 * T.nz(.6))[..., None], bm)
        h = np.where(bm > 0, np.maximum(h, bh + .002 * T.k), h)
        rough = np.where(bm > .5, .8, rough); cc = np.where(bm > .5, 0, cc)
    out_top('alii', T, alb, h, rough, metal, cc)


def alii_sides():
    seed(5)
    s = (160, 1024)
    a, hh = G.wood(s, 22, C('#a8683a'), C('#6e3a1a'), C('#3a1a0a'), warpk=10, pore=.3, axis=0)
    r = np.full(s, .38); c = np.full(s, .85)
    side_maps('alii', a, hh, r, None, c, k=1.5)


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


# =========================================================================================== heirloom
def petal_pts(cx, cy, ang, L, Wd, skew=.35, nn=28):
    """a plumeria petal from (cx, cy) along ang: narrow at the throat, broad and round at the tip, one side fuller (the pinwheel)"""
    pts = []
    for i in range(nn + 1):
        t = i / nn; a = t * 2 * math.pi
        # an egg outline in (along, across), shifted so the throat sits at the centre
        u = (1 - math.cos(a)) / 2 * L
        w = math.sin(a) * Wd * (.35 + .65 * math.sin(math.pi * min(1, (1 - math.cos(a)) / 2 * 1.15)) ** .6) * (1 + skew * (1 if math.sin(a) > 0 else -.6) * (u / L))
        x = cx + math.cos(ang) * u - math.sin(ang) * w; y = cy + math.sin(ang) * u + math.cos(ang) * w
        pts.append((x, y))
    return pts


def plumeria(m, cx, cy, R, rot=0.0, w=None, fill=False):
    """five petals in a pinwheel (outlines drawn w px wide, or filled)"""
    for i in range(5):
        a = rot + i * 2 * math.pi / 5
        pts = petal_pts(cx + math.cos(a + .9) * R * .08, cy + math.sin(a + .9) * R * .08, a, R, R * .36)
        if fill: m.poly(pts)
        else: m.line(pts + [pts[0]], w)


def scroll_band(m, x0, y0, ux, uy, L, wid, amp, per, wline, flowers=True, ph=0):
    """a running scroll along a straight band: a wavy stem, a curled tendril off each crest, a plumeria in every other curl.
       (x0, y0) the band's centre line start, (ux, uy) the unit direction, L its length, wid the band's width (px)"""
    nx, ny = -uy, ux
    cnt = max(2, int(round(L / per))); pp = L / cnt
    pts = []
    for i in range(int(L / 2) + 1):
        s = i * 2.0; o = math.sin((s / pp) * math.pi + ph) * amp
        pts.append((x0 + ux * s + nx * o, y0 + uy * s + ny * o))
    m.line(pts, wline)
    for j in range(cnt):
        s = (j + .5) * pp; side = 1 if j % 2 == 0 else -1
        if ph: side = -side
        bx, by = x0 + ux * s + nx * side * amp * .98, y0 + uy * s + ny * side * amp * .98
        # the tendril: from the crest, back along the stem, curling in (a shrinking spiral)
        tp = []; R0 = amp * .9
        cxs, cys = bx - ux * R0 * .2 - nx * side * R0 * .05, by - uy * R0 * .2 - ny * side * R0 * .05
        for k in range(60):
            t = k / 59; r = R0 * (1 - .78 * t) * .62; a = t * 1.7 * math.pi
            # start pointing back along the stem, curl towards the band's middle
            dxl = -math.cos(a) * r; dyl = math.sin(a) * r * side
            tp.append((cxs + ux * dxl - nx * dyl + ux * R0 * .2, cys + uy * dxl - ny * dyl + uy * R0 * .2))
        m.line(tp, wline * .75)
        # a leaf (maile: long and narrow) off the stem between crests
        ls = s + pp * .5; lo = math.sin((ls / pp) * math.pi + ph) * amp
        lx, ly = x0 + ux * ls + nx * lo, y0 + uy * ls + ny * lo
        la = math.atan2(uy, ux) + (-1 if j % 2 == 0 else 1) * .9 * (1 if not ph else -1)
        m.poly(petal_pts(lx, ly, la, amp * .9, amp * .17, skew=0))
        if flowers and j % 2 == 0:
            fx, fy = bx - nx * side * amp * .55 + ux * pp * .02, by - ny * side * amp * .55 + uy * pp * .02
            plumeria(m, fx, fy, amp * .7, rot=j * .7, fill=True)


def heirloom(n):
    seed(900 + n); T = Top(n); sh = T.shape; k = T.k
    X, Z, W, H = T.X, T.Z, T.Wu, T.Hu
    gold = C('#e9c36e'); gold2 = C('#c99a3e'); ena = C('#0c0b0c')
    goldA = gold * (1 + .03 * T.nz(1.2) + .02 * T.nz(0, 1, aniso=(.4, 18)))[..., None]   # polished, the faintest brushing
    enaA = ena * np.ones(sh + (3,)) * (1 + .1 * T.nz(20))[..., None]
    # ---- the field: gold squares (the black pearls' own) and black enamel squares, milgrain along every joint
    G_ = T.inF & T.blk
    alb = np.where(G_[..., None], goldA, enaA)
    metal = np.where(G_, 1.0, 0.0); rough = np.where(G_, .2, .06); h = np.zeros(sh); cc = np.where(G_, 0, 1.0)
    # milgrain: tiny gold beads along the cell joints and the field's edge
    du = np.minimum(np.abs(T.fx - np.round(T.fx)), np.abs(T.fz - np.round(T.fz)))
    onj = (np.abs(T.fx - np.round(T.fx)) < np.abs(T.fz - np.round(T.fz)))
    along = np.where(onj, T.fz, T.fx)
    inbox = (T.fx > -.03) & (T.fx < n + .03) & (T.fz > -.03) & (T.fz < n + .03)
    bp = .034; bq = (along / bp) - np.floor(along / bp) - .5
    bead = np.sqrt(np.clip(1 - (np.hypot(bq * bp, du) / .0135) ** 2, 0, 1)) * inbox
    beadM = bead > 0
    alb = np.where(beadM[..., None], goldA * (.8 + .3 * bead)[..., None], alb); metal = np.where(beadM, 1, metal); rough = np.where(beadM, .22, rough); cc = np.where(beadM, 0, cc)
    h = h + bead * .012 * k
    # ---- the cups: gold bowls, an engraved ring at the rim and a plumeria engraved in the bottom
    m_, ch, rr = T.cups()
    inside = T.inF & (rr < 1)
    tile = int(round(2 * CUP * k)) + 4; c0 = tile / 2
    mk = Mask((tile, tile), ss=3)
    plumeria(mk, c0, c0, CUP * k * .5, rot=-math.pi / 2, w=max(1.2, k * .006))
    mk.circle(c0, c0, CUP * k * .07)
    mk.ring(c0, c0, CUP * k * .86, max(1.2, k * .005))
    eng = mk.get()
    E = np.zeros(sh)
    for j in range(n):
        for i in range(n):
            cx = (BX + i + .5) * k * (T.Wp / (T.Wu * k)); cy = (BZ + j + .5) * k
            x0 = int(round(cx - c0)); y0 = int(round(cy - c0))
            ya, yb, xa, xb = max(0, y0), min(T.Hp, y0 + tile), max(0, x0), min(T.Wp, x0 + tile)
            E[ya:yb, xa:xb] = np.maximum(E[ya:yb, xa:xb], eng[ya - y0:yb - y0, xa - x0:xb - x0])
    E = E * inside
    bowl = goldA * (.88 + .16 * rr ** 2)[..., None]
    alb = np.where(inside[..., None], bowl, alb); metal = np.where(inside, 1, metal); rough = np.where(inside, .16, rough); cc = np.where(inside, 0, cc)
    alb = mix(alb, goldA * .45, E * .85); rough = np.where(E > .3, .42, rough)
    h = h + ch - E * .006 * k
    # the cup's lip: a polished gold collar round every cup (also in the enamel squares)
    lip = (rr >= 1) & (rr < 1.08) & T.inF
    alb = np.where(lip[..., None], goldA, alb); metal = np.where(lip, 1, metal); rough = np.where(lip, .18, rough); cc = np.where(lip, 0, cc)
    h = h + np.where(lip, np.sqrt(np.clip(1 - ((rr - 1.04) / .04) ** 2, 0, 1)) * .008 * k, 0)
    # ---- the band: black enamel with a raised gold scroll (champlevé), a gold fillet round the field, a scalloped gold rim
    band = ~inbox
    sc = Mask(sh, ss=2)
    wl = max(3.0, .032 * k)
    ins = [.08, .08]   # the scroll keeps .08 from the rim
    # far / near: the band is .8 deep — a wide scroll; left / right .45 — a narrow one
    for (yc, wid) in ((BZ / 2 + .02, BZ - .16), (H - BZ / 2 - .02, BZ - .16)):
        scroll_band(sc, (.62) * k, yc * k, 1, 0, (W - 1.24) * k, wid * k, wid * k * .3, .8 * k, wl)
    for (xc, wid) in ((BX / 2 + .02, BX - .14), (W - BX / 2 - .02, BX - .14)):
        scroll_band(sc, xc * k, (BZ + .15) * k, 0, 1, (H - 2 * BZ - .3) * k, wid * k, wid * k * .3, .5 * k, wl * .8, flowers=True, ph=0)
    for (cx, cz) in ((BX / 2 + .1, BZ / 2 + .05), (W - BX / 2 - .1, BZ / 2 + .05), (BX / 2 + .1, H - BZ / 2 - .05), (W - BX / 2 - .1, H - BZ / 2 - .05)):
        plumeria(sc, cx * k, cz * k, .26 * k, rot=.3, fill=True)
    scm = sc.get() * band
    # the gold of the scroll: domed, a fine engraved vein down its middle
    sd = distance_transform_edt(scm > .5)
    dome = np.sqrt(np.clip(sd / (wl * .55), 0, 1))
    alb = np.where((scm > .5)[..., None], goldA * (.78 + .26 * dome)[..., None], alb)
    alb = mix(alb, goldA, np.clip(scm * 2 - 1, 0, 1) * (scm <= .5))
    metal = np.where(scm > .4, 1, metal); rough = np.where(scm > .4, .2, rough); cc = np.where(scm > .4, 0, cc)
    h = h + scm * .012 * k + dome * .006 * k * (scm > .5)
    # the gold fillet round the field (outside the milgrain) and the rim
    fil = (~inbox) & (T.fx > -.075) & (T.fx < n + .075) & (T.fz > -.075) & (T.fz < n + .075)
    alb = np.where(fil[..., None], goldA, alb); metal = np.where(fil, 1, metal); rough = np.where(fil, .18, rough); cc = np.where(fil, 0, cc)
    fd = np.minimum(np.minimum(T.fx + .075, n + .075 - T.fx), np.minimum(T.fz + .075, n + .075 - T.fz))
    h = h + np.where(fil, np.sqrt(np.clip(fd / .045, 0, 1)) * .01 * k, 0)
    # the rim: polished gold, scalloped on its inner edge, milgrain inside it
    sl = np.where((T.d == X) | (T.d == W - X), Z, X)
    scal = .055 + .018 * np.abs(np.cos(sl / .16 * math.pi))
    rim = T.d < scal
    alb = np.where(rim[..., None], goldA, alb); metal = np.where(rim, 1, metal); rough = np.where(rim, .18, rough); cc = np.where(rim, 0, cc)
    h = h + np.where(rim, (np.sqrt(np.clip((scal - T.d) / .03, 0, 1)) * .012) * k, 0)
    bq2 = (sl / .03) - np.floor(sl / .03) - .5
    bead2 = np.sqrt(np.clip(1 - (np.hypot(bq2 * .03, T.d - scal - .018) / .011) ** 2, 0, 1))
    b2 = bead2 > 0
    alb = np.where(b2[..., None], goldA * (.8 + .3 * bead2)[..., None], alb); metal = np.where(b2, 1, metal); rough = np.where(b2, .22, rough); cc = np.where(b2, 0, cc)
    h = h + bead2 * .009 * k
    # the enamel: glass-smooth, the faintest orange peel
    h = h + np.where(metal < .5, T.nz(10, .1), 0)
    out_top('heirloom', T, alb, h, rough, metal, cc, blur=.5)


def heirloom_sides():
    seed(13)
    s = (128, 1024)
    yy = np.arange(128)[:, None] / 127.0 * np.ones(s); xx = np.ones((128, 1)) * np.arange(1024)[None, :]
    gold = C('#e9c36e')
    a = C('#0c0b0c') * np.ones(s + (3,)); m = np.zeros(s); r = np.full(s, .06); c = np.ones(s); h = np.zeros(s)
    for y0 in (.12, .88):   # a gold bead line near the top and the foot, round the slab
        q = (xx / 9) - np.floor(xx / 9) - .5; d = np.hypot(q * 9 / 128 * 4, (yy - y0) * 4)
        b = np.sqrt(np.clip(1 - (d / .05) ** 2, 0, 1)); bm = b > 0
        a = np.where(bm[..., None], gold * (.8 + .3 * b)[..., None], a); m = np.where(bm, 1, m); r = np.where(bm, .22, r); c = np.where(bm, 0, c); h = h + b * 2
    band = np.abs(yy - .5) < .05
    a = np.where(band[..., None], gold, a); m = np.where(band, 1, m); r = np.where(band, .2, r); c = np.where(band, 0, c)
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
