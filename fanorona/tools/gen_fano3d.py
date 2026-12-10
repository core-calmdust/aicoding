#!/usr/bin/env python3
"""The 3D boards of Fanorona beside the carved acacia one (atlas/models/fanorona.js, 2026-12-11).
Every board is baked whole, per board size (sivy 9×5 → an 11 × 8 slab, dimy 5×5 → 7 × 8, telo 3×3 → 5 × 6; one step between
points = 1.0, the slab (points + 2) × (points + 3) as the acacia board, the grooves for the taken balls on the long sides):
  /tmp/fano3d/<look>-<rule>-c|n|r.png   the top (longest side 2048 px): unlit albedo, normal map (OpenGL), G roughness / B metalness
                                         → fanorona/tools/bake_fano_ktx2.js makes fanorona/img/k/<look>-<rule>-{c,n,r}[-h].ktx2
                                            (2048 / phones 1024) and the 1024 WebP stand-ins fanorona/img/3d-<look>-<rule>-{c,n,r}.webp
  fanorona/img/3d-<look>-s|sn|sr.webp    the slab's sides (u along the edge, v up the profile)
  boards:
    stone   「王の丘の石盤」 history: the boards pecked into the granite of the royal hills of Imerina (Ambohimanga): pink-grey
            gneissic granite, the lines pecked, a cup at every point, lichen at the edges, the middle worn smooth by hands
    compo   「三角のコンポジション」 modern / abstract: the board's own triangles as a composition of colour fields in honed mineral,
            shadow joints for the lines, a brass dot at every point
    lamba   「ランバの絹」 a proposal: Malagasy wild silk (landibe) woven with akotofahana bands, the lines couched in silk cord,
            stretched in a frame of dark Malagasy hardwood
    palis   「紫檀と金」 luxury: book-matched Madagascar rosewood under a piano finish, gold wire lines, mother-of-pearl points,
            ravinala fans of mother-of-pearl at the ends, bone and horn stringing, the grooves lined in green velvet
    labra   「ラブラドライトと銀」 chic: a polished slab of Malagasy labradorite with its blue-gold schiller, sterling silver lines
            and studs, a frame of honed black granite, the grooves lined in grey suede
python3 fanorona/tools/gen_fano3d.py [look ...] [rule=sivy,dimy,telo] [preview] [half] (half: 1024, quick look)"""
import os, sys, math
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter, distance_transform_edt, map_coordinates

HERE = os.path.dirname(os.path.abspath(__file__))
IMG = os.path.join(HERE, '..', 'img')
TMP = os.environ.get('FN_OUT') or '/tmp/fano3d'
os.makedirs(TMP, exist_ok=True)
RULES = {'sivy': (9, 5), 'dimy': (5, 5), 'telo': (3, 3)}
GM, GW = .62, .28   # the grooves: the axis from the long edge, half width (as atlas/models/fanorona.js)
rng = np.random.default_rng(1)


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


def noise(shape, s, amp=1.0, aniso=None):
    x = rng.standard_normal(shape)
    if aniso: x = gaussian_filter(x, aniso, mode='reflect')
    elif s > 0: x = gaussian_filter(x, s, mode='reflect')
    return x / (x.std() + 1e-9) * amp


def fbm(shape, scales):
    t = 0
    for s, a in scales: t = t + noise(shape, s, a)
    return t


def warp(img, dx, dy):
    h, w = img.shape[:2]; y, x = np.mgrid[0:h, 0:w].astype(float)
    co = [np.clip(y + dy, 0, h - 1), np.clip(x + dx, 0, w - 1)]
    if img.ndim == 2: return map_coordinates(img, co, order=1, mode='nearest')
    return np.dstack([map_coordinates(img[..., k], co, order=1, mode='nearest') for k in range(img.shape[2])])


def save_png(arr, name):
    Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8)).save(os.path.join(TMP, name), optimize=False, compress_level=1)


def save_webp(arr, path, q=90):
    Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8)).save(path, quality=q, method=6)
    print(os.path.basename(path), os.path.getsize(path) // 1024, 'KB')


# ------------------------------------------------------------------ the board in pixels
class B:
    """world coordinates per pixel: x across (−W/2 … W/2), z towards the player (−H/2 … H/2); c, r: point units (0 … NC−1, NR−1)"""
    def __init__(self, rule, size=2048):
        self.rule = rule; self.NC, self.NR = RULES[rule]; self.W, self.H = self.NC + 2, self.NR + 3
        k = size / max(self.W, self.H)
        self.Wp = int(round(self.W * k / 4)) * 4; self.Hp = int(round(self.H * k / 4)) * 4
        self.kx, self.ky = self.Wp / self.W, self.Hp / self.H; self.k = (self.kx + self.ky) / 2
        self.shape = (self.Hp, self.Wp)
        xs = (np.arange(self.Wp) + .5) / self.kx - self.W / 2; zs = (np.arange(self.Hp) + .5) / self.ky - self.H / 2
        self.x = np.broadcast_to(xs[None, :], self.shape).astype(np.float32); self.z = np.broadcast_to(zs[:, None], self.shape).astype(np.float32)
        self.ox, self.oz = (self.NC - 1) / 2, (self.NR - 1) / 2
        self.c = self.x + self.ox; self.r = self.z + self.oz
        self.gz = self.H / 2 - GM; self.ga = (self.W - 1.1) / 2 - GW

    def U(self, u): return u * self.k   # world → px

    def lines(self):
        """distance (world) to the nearest line of the board, and which kind (0 row/column, 1 diagonal)"""
        NC, NR, c, r = self.NC, self.NR, self.c, self.r
        cc = np.clip(c, 0, NC - 1); rc = np.clip(r, 0, NR - 1)
        d0 = np.minimum(np.hypot(c - cc, r - np.round(rc)), np.hypot(c - np.round(cc), r - rc))
        # the diagonals c − r = even, c + r = even, clipped to the field (a segment between two points)
        dd = np.full(self.shape, 9.0, np.float32)
        for s in (1, -1):
            for k in range(-(NC + NR), NC + NR + 1, 2):   # the line c − s·r = k … param along t: (c, r) = (k + s·t, t)
                # nearest point on the infinite line, then clamp t to the part inside the field
                t = (s * (c - k) + r) / 2
                ts = [t0 for t0 in range(0, NR) if 0 <= k + s * t0 <= NC - 1]
                if len(ts) < 2: continue
                tc = np.clip(t, min(ts), max(ts))
                d = np.hypot(c - (k + s * tc), r - tc)
                dd = np.minimum(dd, d)
        d = np.minimum(d0, dd)
        return d, (dd < d0)

    def point(self):
        """distance (world) to the nearest point, and its (c, r)"""
        pc = np.clip(np.round(self.c), 0, self.NC - 1); pr = np.clip(np.round(self.r), 0, self.NR - 1)
        return np.hypot(self.c - pc, self.r - pr), pc, pr

    def groove(self):
        """distance (world) from the grooves' axis segments (0 at the axis; GW at the rim)"""
        return np.hypot(np.maximum(0, np.abs(self.x) - self.ga), np.abs(np.abs(self.z) - self.gz))

    def rect(self, hx, hz, rr=0.0):
        """signed distance (world, + inside) of a centred rectangle of half sizes hx, hz (round corners rr)"""
        qx = np.abs(self.x) - (hx - rr); qz = np.abs(self.z) - (hz - rr)
        out = np.hypot(np.maximum(qx, 0), np.maximum(qz, 0)) + np.minimum(np.maximum(qx, qz), 0) - rr
        return -out

    def edge(self):
        """distance (world) to the slab's outer edge"""
        return np.minimum(self.W / 2 - np.abs(self.x), self.H / 2 - np.abs(self.z))

    def field(self, m=.5):
        """the field's rectangle: the points ± m"""
        return self.rect(self.ox + m, self.oz + m)


def normals(h, k):
    """h: height (world units) per pixel; k: px per world unit → OpenGL normal map (0–255)"""
    gy, gx = np.gradient(gaussian_filter(h, .55))
    n = np.dstack([-gx * k, gy * k, np.ones_like(h)]); n /= np.linalg.norm(n, axis=2, keepdims=True)
    return (n * .5 + .5) * 255


def export(look, b, alb, h, rough, metal, cc=None):
    """r map: R the clearcoat's strength (models/fanorona.js clearcoatMap; 1 where not given), G roughness, B metalness"""
    save_png(alb, f'{look}-{b.rule}-c.png')
    save_png(normals(h, b.k), f'{look}-{b.rule}-n.png')
    save_png(np.dstack([np.full(h.shape, 255.) if cc is None else np.clip(cc, 0, 1) * 255, np.clip(rough, 0, 1) * 255, np.clip(metal, 0, 1) * 255]), f'{look}-{b.rule}-r.png')
    if 'preview' in sys.argv: preview(alb, h, rough, metal, b.k, f'pv-{look}-{b.rule}.png')
    print(look, b.rule, b.shape)


LV = np.array([-0.45, 0.6, 0.66]); LV /= np.linalg.norm(LV)
HV = LV + np.array([0, 0, 1.0]); HV /= np.linalg.norm(HV)


def preview(alb, h, rough, metal, k, name):
    n = normals(h, k) / 127.5 - 1
    d = np.clip(n @ LV, 0, 1)
    gl = 2 / np.maximum(rough, .04) ** 2
    sp = np.clip(n @ HV, 0, 1) ** gl * (1 - rough) * 1.4
    m = metal[..., None]
    env = (.55 + .45 * n[..., 1:2])
    col = alb * (1 - m) * (.45 + .6 * d[..., None]) + alb * m * env * 1.1 + sp[..., None] * (alb * m + (1 - m) * 255 * .5)
    Image.fromarray(np.clip(col, 0, 255).astype(np.uint8)).save(os.path.join(TMP, name))


def vgroove(d, w, depth, rnd=None):
    """a V / rounded groove of half width w (world) and depth: height ≤ 0"""
    q = np.clip(d / w, 0, 1)
    g = (1 - q ** 1.6) if rnd is None else (1 - q ** 2) ** .5
    return -depth * g * (d < w)


def cupd(d, r, depth):
    """a spherical cup of radius r"""
    q = np.clip(d / r, 0, 1)
    return -depth * (1 - q * q) * (d < r)


def channel(q, depth=.24):
    """the grooves' elliptic channel (the geometry dips there; here only shading of the floor)"""
    return np.clip(1 - (q / GW) ** 2, 0, 1)


# ------------------------------------------------------------------ materials
def granite(b, sc=1.0):
    """grey highland granite (Imerina): a warm grey ground, feldspar (cream, a little pink), smoky quartz, biotite in small clusters,
       broad weathered mottling; albedo + height (world)"""
    sh = b.shape; k = b.k * sc
    mott = fbm(sh, [(k * .9, 1), (k * .3, .5)])
    a = np.tile(C('#a59c93'), sh + (1,)).astype(float)
    a = mix(a, C('#b8a99c'), sm(-.8, 1.2, mott) * .8)
    fs = noise(sh, 0, 1, aniso=(k * .04, k * .055))
    a = mix(a, C('#cdbfae'), sm(.3, 1.2, fs) * .55)                    # cream feldspar
    a = mix(a, C('#c4a596'), sm(.9, 1.6, noise(sh, k * .05, 1)) * .4)  # a few pinkish crystals
    qz = noise(sh, 0, 1, aniso=(k * .03, k * .04))
    a = mix(a, C('#7e7873'), sm(1.0, 1.8, qz) * .45)                  # smoky quartz
    cluster = sm(.2, 1.4, noise(sh, k * .12, 1))
    bi = noise(sh, k * .008, 1)
    a = mix(a, C('#3a3532'), sm(1.7, 2.4, bi) * (.35 + .5 * cluster))  # biotite, in clusters
    a = a * (1 + .03 * noise(sh, 1.2, 1))[..., None]
    h = sm(1.0, 1.8, qz) * .0008 - sm(1.7, 2.4, bi) * .0008 + noise(sh, 1.5, .0005)
    return a, h


RW = (C('#5b2a22'), C('#3a1712'), C('#7a3a26'), C('#1a0a08'))   # rosewood: light, dark, flush, streak
EB = (C('#5a3a24'), C('#311d10'), C('#6e4626'), C('#160c06'))   # hazomainty (Malagasy ebony-brown hardwood)


def rosewood(shape, k, axis=0, pal=RW):
    """Madagascar rosewood (palissandre): violet-brown with black streaks; grain along x (axis 0) or y"""
    if axis == 1:
        a, h = rosewood(shape[::-1], k, 0, pal); return a.transpose(1, 0, 2), h.T
    hN, wN = shape
    y = np.mgrid[0:hN, 0:wN][0].astype(float)
    w = noise(shape, 0, 1, aniso=(k * .2, k * 1.4)) * k * .09 + noise(shape, 0, 1, aniso=(k * .03, k * .3)) * k * .012
    t = (y + w) / (k * .055)
    f = t - np.floor(t)
    late = sm(.55, .9, f) * (1 - sm(.9, 1, f))
    streak = sm(.5, 1.6, noise(shape, 0, 1, aniso=(k * .02, k * .9)))   # long black streaks
    fib = noise(shape, 0, 1, aniso=(k * .004, k * .2))
    base = mix(pal[0], pal[1], .45 + .25 * noise(shape, 0, 1, aniso=(k * .15, k * .8)) + .1 * fib)
    base = mix(base, pal[2], sm(.3, 1.4, noise(shape, 0, 1, aniso=(k * .08, k * .6))) * .55)   # warm flushes
    base = mix(base, pal[3], late * .55 + streak * .75)
    pores = np.clip(noise(shape, 0, 1, aniso=(k * .003, k * .06)) - 1.4, 0, 2)
    base = base * (1 - .35 * pores)[..., None]
    h = -late * .0006 - pores * .0008 + fib * .0002
    return base, h


def labradorite(b, region):
    """polished labradorite: dark grey-green feldspar in crystal domains (sharp edges), each domain flashing its own colour (mostly
       cobalt → peacock, some green-gold, a rare copper) across fine parallel twin lamellae, healed dark cracks"""
    sh = b.shape; k = b.k
    a = np.tile(C('#3d4241'), sh + (1,)).astype(float)
    cl = fbm(sh, [(k * .5, 1), (k * .15, .5), (k * .05, .25)])
    a = mix(a, C('#262a2a'), sm(-.5, 1, cl) * .75)
    a = mix(a, C('#5e615a'), sm(.9, 1.9, -cl) * .45)
    # crystal domains: jittered cells, the borders wavering a little
    n = int(b.W * b.H * 1.1)
    px = rng.uniform(-b.W / 2, b.W / 2, n); pz = rng.uniform(-b.H / 2, b.H / 2, n)
    wx = b.x + noise(sh, k * .2, .08); wz = b.z + noise(sh, k * .2, .08)
    best = np.full(sh, 1e9, np.float32); idx = np.zeros(sh, np.int32)
    for i in range(n):
        d = (wx - px[i]) ** 2 + (wz - pz[i]) ** 2
        m = d < best; best[m] = d[m]; idx[m] = i
    hue = rng.choice([0, 1, 1, 1, 2, 2, 2, 3, 3, 4, 5], n) + rng.uniform(-.3, .3, n)
    amt = rng.uniform(0, 1, n) ** .7 * (rng.uniform(0, 1, n) < .78)
    ang = rng.uniform(0, np.pi, n)
    pal = np.stack([C('#14307a'), C('#2a62c4'), C('#2b93b5'), C('#4fae8c'), C('#b9b04a'), C('#c97a2e')])
    hv = np.clip(hue[idx], 0, len(pal) - 1.001); i0 = np.floor(hv).astype(int); t = (hv - i0)[..., None]
    sch = pal[i0] * (1 - t) + pal[np.minimum(i0 + 1, len(pal) - 1)] * t
    # within a domain the flash comes and goes; the lamellae run straight across it
    within = sm(-.6, .9, noise(sh, k * .35, 1)) * amt[idx]
    proj = b.x * np.cos(ang[idx]) + b.z * np.sin(ang[idx])
    lam = .5 + .5 * np.sin(proj * 2 * np.pi / .022 + noise(sh, k * .5, .6))
    lam2 = .5 + .5 * np.sin(proj * 2 * np.pi / .09)
    f = within * (.62 + .25 * lam + .13 * lam2)
    a = mix(a, sch, f * .9)
    a = a * (1 + .18 * f * (lam - .5))[..., None]
    # healed cracks: thin dark veins, a paler edge
    v = np.abs(noise(sh, 0, 1, aniso=(k * .3, k * .3)))
    vis = sm(.1, .9, noise(sh, k * .6, 1))
    vein = sm(.03, 0, v) * vis
    a = mix(a, C('#151717'), vein * .75)
    h = -vein * .0005 + noise(sh, 1, .0001)
    return a, h


def mop(shape, k):
    f = fbm(shape, [(k * .08, 1), (k * .025, .5), (k * .008, .25)])
    g = fbm(shape, [(k * .04, 1), (k * .012, .35)])
    hue = (f * .55 + g * .25) % 1.0
    pal = np.array([C('#f4eef0'), C('#e4eef6'), C('#eee4f6'), C('#f6efe0'), C('#def2ea'), C('#f6e6ea')])
    i0 = (hue * len(pal)).astype(int) % len(pal); i1 = (i0 + 1) % len(pal); t = (hue * len(pal)) % 1
    a = pal[i0] * (1 - t[..., None]) + pal[i1] * t[..., None]
    sh_ = noise(shape, 0, 1, aniso=(k * .003, k * .05))
    a = a * (.9 + .07 * sh_ + .05 * g)[..., None]
    return np.clip(a, 0, 255)


def gold(shape, c=C('#e4bb5e')):
    return np.clip(c * (.93 + .07 * noise(shape, 1.5, 1))[..., None], 0, 255)


def silver(shape):
    return np.clip(C('#dcdcd8') * (.94 + .06 * noise(shape, 1.5, 1))[..., None], 0, 255)


def paste(base, val, m):
    """alpha-composite val over base where mask m (0..1)"""
    return mix(base, val, m) if np.ndim(base) == 3 else base * (1 - np.clip(m, 0, 1)) + val * np.clip(m, 0, 1)


def mask_draw(b, draw, ss=3):
    """a PIL drawing in world coordinates (supersampled) → float mask"""
    im = Image.new('L', (b.Wp * ss, b.Hp * ss), 0); d = ImageDraw.Draw(im)
    P = lambda x, z: ((x + b.W / 2) * b.kx * ss, (z + b.H / 2) * b.ky * ss)
    draw(d, P, ss)
    return np.asarray(im.resize((b.Wp, b.Hp), Image.LANCZOS), float) / 255


# =========================================================================================== stone
def stone(b):
    seed(1787)   # (Andrianampoinimerina's reign begins at Ambohimanga)
    sh = b.shape; k = b.k
    alb, h = granite(b)
    rough = np.full(sh, .8); metal = np.zeros(sh)
    e = b.edge()
    # the mason's dressing: a drafted margin (a smooth chiselled band, fine parallel strokes across it) round a point-tooled face
    # (small pecked dimples), the field worn smooth and a shade darker by hands
    draft = sm(.36, .32, e)
    strokes = np.where(np.abs(b.x) / b.W > np.abs(b.z) / b.H, np.sin(b.z * k / 3.1 + noise(sh, k * .2, 3)), np.sin(b.x * k / 3.1 + noise(sh, k * .2, 3)))
    h = h + draft * strokes * .0005
    dimp = np.clip(noise(sh, k * .012, 1) - .6, 0, 2)
    face = 1 - draft
    wear = sm(-.2, .6, b.field(.75))
    h = h - dimp * .0024 * face * (1 - .8 * wear)
    alb = alb * (1 - .1 * dimp * face * (1 - wear))[..., None]
    rough = rough - wear * .3 - draft * .08
    alb = alb * (1 - .06 * wear)[..., None]
    # a fine margin line where the draft meets the face
    ml = sm(.012, .004, np.abs(e - .36))
    h = h - ml * .003; alb = alb * (1 - .25 * ml)[..., None]
    # weathering: a little grime towards the rim, a few lichens on the margin only
    alb = alb * (1 - .12 * (1 - sm(0, .5, e)))[..., None]
    for (col, n, rr) in ((C('#8f9a86'), 10, .11), (C('#c7b98c'), 6, .07), (C('#c98a3c'), 4, .05)):
        for i in range(n):
            for _ in range(60):
                x0 = rng.uniform(-b.W / 2 + .1, b.W / 2 - .1); z0 = rng.uniform(-b.H / 2 + .1, b.H / 2 - .1)
                ee = min(b.W / 2 - abs(x0), b.H / 2 - abs(z0))
                if ee < .3 and abs(abs(z0) - b.gz) > GW + .1: break
            R = rr * rng.uniform(.5, 1.3)
            d = np.hypot(b.x - x0, b.z - z0) / R
            lob = 1 + .3 * noise(sh, k * R * .25, 1)
            m = sm(1.05, .8, d / lob) * (.5 + .5 * sm(.2, .8, noise(sh, k * .01, 1)))
            alb = mix(alb, col, m * .7); h = h + m * .001; rough = np.maximum(rough, m * .95)
    # the lines: pecked into the stone — a rounded channel with a dimpled floor and ragged lips; the floor holds a little grime
    d, diag = b.lines()
    jag = noise(sh, k * .012, .005) + noise(sh, k * .03, .005)
    w = .05 + jag
    peck = np.clip(noise(sh, k * .007, 1), -2, 2)
    q = np.clip(d / w, 0, 1)
    g = -.04 * np.sqrt(np.clip(1 - q * q, 0, 1)) * (d < w) * (1 + .15 * peck)
    h = h + g
    inside = sm(w, w * .55, d)
    alb = mix(alb, alb * .5 + C('#4a3f38') * .2, inside * (.8 + .1 * peck))
    alb = mix(alb, np.minimum(alb * 1.12, 255), sm(w * 1.5, w * 1.05, d) * (1 - inside) * .6)   # crushed, paler lips
    rough = np.maximum(rough, inside * .92)
    # a cup at every point
    dp, pc, pr = b.point()
    cr = .135 * (1 + .04 * noise(sh, k * .02, 1))
    h = np.minimum(h, -.055 * np.clip(1 - (dp / cr) ** 2, 0, 1) * (1 + .08 * peck))
    cin = sm(cr, cr * .6, dp)
    alb = mix(alb, alb * .45 + C('#3a3029') * .2, cin * .85); rough = np.maximum(rough, cin * .9)
    alb = mix(alb, np.minimum(alb * 1.1, 255), sm(cr * 1.3, cr * 1.02, dp) * (1 - cin) * .5)
    # the grooves for the taken balls: pecked channels, the floor darker
    q = b.groove()
    gin = sm(GW - .005, GW - .03, q + jag)
    alb = mix(alb, alb * .6 + C('#4a3c34') * .15, gin * (.5 + .4 * channel(q)))
    h = h + gin * peck * .0015
    rough = np.maximum(rough, gin * .9)
    export('stone', b, alb, h, rough, metal)


def stone_sides():
    seed(7)
    s = (128, 1024); k = 128 / .62
    class S: pass
    bb = S(); bb.shape = s; bb.k = k
    a, h = granite(bb)
    a = a * .9
    # split-face: chisel marks across, darker towards the foot
    yy = np.arange(128)[:, None] / 127 * np.ones(s)
    marks = noise(s, 0, 1, aniso=(6, 1.5)) * .004
    a = a * (1 - .18 * yy)[..., None]
    r = np.full(s, .85)
    sides('stone', a, h + marks, r, np.zeros(s), k)


def sides(look, a, h, r, m, k):
    save_webp(a, os.path.join(IMG, f'3d-{look}-s.webp'), 88)
    save_webp(normals(h, k), os.path.join(IMG, f'3d-{look}-sn.webp'), 88)
    save_webp(np.dstack([np.full(h.shape, 255.), np.clip(r, 0, 1) * 255, np.clip(m, 0, 1) * 255]), os.path.join(IMG, f'3d-{look}-sr.webp'), 90)


# =========================================================================================== compo
def mineral(b, base):
    sh = b.shape; k = b.k
    a = np.tile(base, sh + (1,)).astype(float)
    a = a * (1 + .012 * fbm(sh, [(k * .5, 1), (k * .15, .5)]))[..., None]
    sp = rng.uniform(0, 1, sh)
    a = mix(a, a * .72, (sp > .9975) * .6); a = mix(a, np.minimum(a * 1.08, 255), (sp < .003) * .5)
    return a, noise(sh, .8, .00012)


# the composition (sivy): the colour of each unit cell's two triangles, by name; the rest stays the ground
PAL = {'g': C('#ebe5d8'), 's': C('#ddd0b8'), 't': C('#b8573a'), 'o': C('#d49a3a'), 'i': C('#26375a'), 'v': C('#7d8c6a'), 'k': C('#1d1d1f'), 'p': C('#e3b7a0')}


def compo_cells(NC, NR):
    """per unit cell (ci, ri): (colour of the triangle on the side of the cell's lower-left / upper-right half…) as two keys:
       a cell is cut by its diagonal into tri A (the one holding the cell's corner (ci, ri)… ) and tri B. A composition built from
       large shapes: a terracotta sun (a rhombus of triangles round a strong point), an indigo descent, an ochre field, one sage."""
    cells = {}
    CW, CH = NC - 1, NR - 1
    cx, cz = CW / 2, CH / 2
    for ri in range(CH):
        for ci in range(CW):
            cells[(ci, ri)] = ['g', 's'] if (ci + ri) % 2 else ['s', 'g']
    def put(ci, ri, j, col):
        if (ci, ri) in cells: cells[(ci, ri)][j] = col
    if CW >= 8:
        # a terracotta rhombus round the strong point (2, 2): the four cells' inner triangles + the next ring's
        for (ci, ri, j) in ((1, 1, 1), (2, 1, 0), (1, 2, 0), (2, 2, 1), (1, 1, 0), (2, 2, 0), (2, 1, 1), (1, 2, 1)): put(ci, ri, j, 't')
        put(0, 1, 1, 'p'); put(3, 2, 0, 'p')
        # an indigo descent from the far edge to the middle
        for (ci, ri, j) in ((5, 0, 0), (5, 0, 1), (5, 1, 0), (6, 1, 1), (6, 2, 0), (5, 1, 1)): put(ci, ri, j, 'i')
        # an ochre field at the near right, a black accent, one sage triangle
        for (ci, ri, j) in ((6, 3, 0), (6, 3, 1), (7, 3, 1), (7, 2, 1), (5, 3, 1)): put(ci, ri, j, 'o')
        put(7, 0, 0, 'k'); put(3, 0, 1, 'v'); put(4, 3, 0, 'v'); put(0, 3, 1, 'i')
    elif CW == 4:
        for (ci, ri, j) in ((0, 0, 1), (1, 0, 0), (0, 1, 0), (1, 1, 1), (0, 0, 0), (1, 1, 0)): put(ci, ri, j, 't')
        for (ci, ri, j) in ((3, 0, 0), (3, 0, 1), (2, 1, 1), (3, 1, 0)): put(ci, ri, j, 'i')
        for (ci, ri, j) in ((2, 3, 0), (3, 3, 1), (3, 2, 1)): put(ci, ri, j, 'o')
        put(0, 3, 1, 'k'); put(1, 2, 1, 'v')
    else:
        put(0, 0, 0, 't'); put(0, 0, 1, 't'); put(1, 0, 1, 'i'); put(1, 1, 0, 'o'); put(1, 1, 1, 'o'); put(0, 1, 1, 'k')
    return cells


def compo(b):
    seed(1919)
    sh = b.shape; k = b.k; NC, NR = b.NC, b.NR
    alb, h = mineral(b, C('#ebe5d8'))
    rough = np.full(sh, .66); metal = np.zeros(sh)
    # the field's triangles: which cell, which side of its diagonal (the cell's diagonal: c − r even through its corner, else c + r)
    inF = (b.c >= 0) & (b.c <= NC - 1) & (b.r >= 0) & (b.r <= NR - 1)
    ci = np.clip(np.floor(b.c), 0, NC - 2).astype(int); ri = np.clip(np.floor(b.r), 0, NR - 2).astype(int)
    u = b.c - ci; v = b.r - ri
    main = (ci + ri) % 2 == 0          # diagonal (ci, ri)–(ci+1, ri+1): u = v; else (ci+1, ri)–(ci, ri+1): u + v = 1
    side = np.where(main, u > v, u + v > 1).astype(int)
    cells = compo_cells(NC, NR)
    col = np.zeros(sh + (3,))
    for (cx, rz), pr in cells.items():
        for j in (0, 1):
            m = (ci == cx) & (ri == rz) & (side == j) & inF
            col[m] = PAL[pr[j]]
    tint = (1 + .01 * noise(sh, k * .4, 1))[..., None]
    alb = np.where(inF[..., None], col * tint, alb)
    # each colour a touch different in finish (the dark ones a little more satin)
    lum = col.mean(2)
    rough = np.where(inF, .7 - (255 - lum) / 255 * .12, rough)
    # the lines: shadow joints (a narrow, square-bottomed gap)
    d, diag = b.lines()
    w = .016
    j = sm(w, w * .6, d)
    h = h - j * .012
    alb = mix(alb, C('#2a2724'), j * .85); rough = np.maximum(rough, j * .9)
    # the field's outline: a finer joint a little outside the points, then a brass hairline
    fr = b.field(.42)
    fj = sm(.012, .004, np.abs(fr)); h = h - fj * .008; alb = mix(alb, C('#2a2724'), fj * .8)
    br = sm(.009, .003, np.abs(b.field(.62)))
    alb = mix(alb, C('#c09a52'), br); metal = np.maximum(metal, br); rough = rough * (1 - br) + .3 * br
    # outside the field: the ground, a pale warm grey, a little darker than the field's pale triangles
    out = sm(0, .02, -fr)
    alb = mix(alb, alb * .97, out)
    # the points: a brass dot, flush
    dp, pc, pr = b.point()
    dot = sm(.052, .044, dp)
    alb = mix(alb, gold(sh, C('#c9a45a')), dot); metal = np.maximum(metal, dot); rough = rough * (1 - dot) + .24 * dot
    h = h + dot * .0015 - sm(.06, .052, dp) * (1 - dot) * .002
    # the grooves: lined in black (the composition's black)
    q = b.groove()
    gin = sm(GW - .004, GW - .016, q)
    alb = mix(alb, C('#2a2928'), gin); rough = np.maximum(rough, gin * .8)
    export('compo', b, alb, h, rough, metal)


def compo_sides():
    seed(8)
    s = (128, 1024)
    class S: pass
    bb = S(); bb.shape = s; bb.k = 128 / .4
    a, h = mineral(bb, C('#e6e0d3'))
    sides('compo', a, h, np.full(s, .66), np.zeros(s), bb.k)


# =========================================================================================== lamba
def lines_d(b):
    """the distance to each family of lines: rows, columns, the two diagonals (world), each with the coordinate along it"""
    NC, NR, c, r = b.NC, b.NR, b.c, b.r
    cc = np.clip(c, 0, NC - 1); rc = np.clip(r, 0, NR - 1)
    out = [(np.hypot(c - cc, r - np.round(rc)), c), (np.hypot(c - np.round(cc), r - rc), r)]
    for s_ in (1, -1):
        dd = np.full(b.shape, 9.0, np.float32)
        for k in range(-(NC + NR), NC + NR + 1, 2):
            ts = [t0 for t0 in range(0, NR) if 0 <= k + s_ * t0 <= NC - 1]
            if len(ts) < 2: continue
            t = np.clip((s_ * (c - k) + r) / 2, min(ts), max(ts))
            dd = np.minimum(dd, np.hypot(c - (k + s_ * t), r - t))
        out.append((dd, (s_ * c + r) / math.sqrt(2)))
    return out


def silk(b, hx, hz):
    """hand-woven wild silk (landibe): plain weave, warp along z, weft along x, slubbed threads each its own tone"""
    sh = b.shape; k = b.k; p = .034
    wi = np.floor(b.x / p); fi = np.floor(b.z / p)                     # warp / weft thread index
    fu = b.x / p - wi; fv = b.z / p - fi
    tw = np.sin(wi * 12.9898 + 3.1) * 43758.5453 % 1; tf = np.sin(fi * 78.233 + 1.7) * 43758.5453 % 1
    slw = noise(sh, 0, 1, aniso=(.1, k * .25)); slf = noise(sh, 0, 1, aniso=(k * .25, .1))   # slubs along each thread
    over = ((wi + fi) % 2 == 0)                                         # the warp on top
    prof_w = np.sin(np.pi * fu) ** .6; prof_f = np.sin(np.pi * fv) ** .6
    base = C('#cfae74')
    cw = base * (.9 + .14 * tw[..., None]) * (1 + .06 * slw)[..., None]
    cf = C('#d8b983') * (.9 + .12 * tf[..., None]) * (1 + .06 * slf)[..., None]
    a = np.where(over[..., None], cw * (.86 + .14 * prof_w[..., None]), cf * (.86 + .14 * prof_f[..., None]))
    a = a * (1 + .05 * fbm(sh, [(k * .4, 1), (k * .1, .4)]))[..., None]   # a cloud in the dye
    h = np.where(over, prof_w, prof_f) * .0016 + (slw * over + slf * ~over) * .0004
    return a, h, over


def motif_band(b, x0, x1, z0, z1, vertical=False):
    """an akotofahana band: rows of small lozenges with a dot, between black stripes, as supplementary-weft floats → (colour, mask)"""
    sh = b.shape
    u = (b.z - z0) / (z1 - z0) if vertical else (b.x - x0) / (x1 - x0)   # across / along swapped for a vertical band
    along = b.z if vertical else b.x
    across = ((b.x - x0) / (x1 - x0)) if vertical else ((b.z - z0) / (z1 - z0))
    inside = (b.x >= x0) & (b.x <= x1) & (b.z >= z0) & (b.z <= z1)
    L = (x1 - x0) if vertical else (z1 - z0)   # the band's width
    pitch = L * .9
    t = (along / pitch) % 1; jn = np.floor(along / pitch)
    loz = np.abs(t - .5) * 2 * .9 + np.abs(across - .5) * 2 * .55     # a lozenge in each cell
    col = np.zeros(sh + (3,)); m = np.zeros(sh)
    stripe = (np.abs(across - .5) > .41) & (np.abs(across - .5) < .47)
    col[stripe] = C('#1b1512'); m[stripe] = 1
    lz = (loz < .62) & (loz > .4)
    cA, cB = C('#283a6e'), C('#9a3324')
    lc = np.where(((jn % 2) == 0)[..., None], cA, cB)
    col = np.where(lz[..., None], lc, col); m = np.where(lz, 1.0, m)
    dot = loz < .16
    col = np.where(dot[..., None], C('#1b1512'), col); m = np.where(dot, 1.0, m)
    tri = (np.abs(across - .5) <= .41) & (np.abs(across - .5) > .33) & (((t * 8) % 1) < .5)   # little teeth along the stripes
    col = np.where(tri[..., None], C('#7a5b2a'), col); m = np.where(tri, 1.0, m)
    return col, m * inside


def lamba(b):
    seed(1896)
    sh = b.shape; k = b.k; NC, NR = b.NC, b.NR
    # the frame: dark hardwood, mitred: grain along the nearer edge
    ax, hx_ = rosewood(sh, k, 0, EB); ay, hy_ = rosewood(sh, k, 1, EB)
    along_x = (b.W / 2 - np.abs(b.x)) > (b.H / 2 - np.abs(b.z))
    alb = np.where(along_x[..., None], ax, ay); h = np.where(along_x, hx_, hy_)
    rough = np.full(sh, .42); metal = np.zeros(sh)
    # the cloth
    hx, hz = b.ox + .78, b.oz + .72
    panel = b.rect(hx, hz)
    inP = sm(-.004, .004, panel)
    sa, shh, over = silk(b, hx, hz)
    alb = mix(alb, sa, inP); h = h * (1 - inP) + (shh - .004) * inP; rough = rough * (1 - inP) + .5 * inP
    # akotofahana bands along the long sides and the ends of the cloth, outside the field
    fz0 = b.oz + .32; fx0 = b.ox + .3
    for sgn in (-1, 1):
        col, m = motif_band(b, -hx + .1, hx - .1, *(sorted([sgn * (fz0 + .02), sgn * (hz - .07)])))
        fl = (.88 + .12 * np.sin(np.pi * ((b.x / .017) % 1)) ** .5)   # floats along the weft
        alb = mix(alb, col * fl[..., None], m * inP); h = h + m * .0012
        col, m = motif_band(b, *(sorted([sgn * (fx0 + .02), sgn * (hx - .07)])), -hz + .1, hz - .1, vertical=True)
        m = m * (np.abs(b.z) < fz0 - .02)
        alb = mix(alb, col * fl[..., None], m * inP); h = h + m * .0012
    # the lines: couched silk cord (two-ply, twisted), a gold couching stitch every so often
    fam = lines_d(b)
    d = np.minimum.reduce([f[0] for f in fam]); along = np.zeros(sh)
    for dd, al in fam: along = np.where(dd <= d + 1e-6, al, along)
    cw = .022
    q = np.clip(d / cw, 0, 1)
    cord = (q < 1)
    tw = .5 + .5 * np.sin((along / .02 + q * 1.4) * 2 * np.pi)
    ccol = mix(C('#20140f'), C('#4a2a1c'), tw * .6)
    prof = np.sqrt(np.clip(1 - q * q, 0, 1))
    alb = mix(alb, ccol * (.75 + .3 * prof)[..., None], sm(1, .8, q) * inP)
    h = h + prof * .009 * inP + tw * prof * .0008
    st = (((along / .14) % 1) < .09) & (q < 1.25)
    alb = mix(alb, C('#d9b45a'), st * inP * .9); h = h + st * .0012
    # a drop of shadow beside the cord
    alb = alb * (1 - .25 * sm(1.6, 1, d / cw) * (1 - cord))[..., None]
    rough = np.where(cord, .46, rough)
    # the points: a satin-stitched madder-red rosette with a dark centre
    dp, pc, pr = b.point()
    ros = sm(.07, .062, dp)
    ang = np.arctan2(b.z - (pr - b.oz), b.x - (pc - b.ox))
    sat = .85 + .15 * np.sin(ang * 14)
    alb = mix(alb, C('#9e3324') * sat[..., None], ros * inP); h = h + ros * (.012 * np.sqrt(np.clip(1 - (dp / .07) ** 2, 0, 1)))
    alb = mix(alb, C('#2a120c'), sm(.024, .018, dp) * inP)
    # the cloth's edge: a gold twisted cord laid round it
    ed = np.abs(panel)
    q2 = np.clip(ed / .018, 0, 1); onE = q2 < 1
    al2 = np.where(np.abs(np.abs(b.x) - hx) < np.abs(np.abs(b.z) - hz), b.z, b.x)
    tw2 = .5 + .5 * np.sin((al2 / .018 + q2) * 2 * np.pi)
    alb = mix(alb, mix(C('#8a6424'), C('#e4c070'), tw2), onE * sm(1, .7, q2))
    h = h + np.sqrt(np.clip(1 - q2 * q2, 0, 1)) * .008 * onE; metal = np.maximum(metal, onE * .0); rough = np.where(onE, .4, rough)
    # the grooves: in the frame, the end grain a little darker
    q = b.groove(); gin = sm(GW + .004, GW - .004, q)
    alb = mix(alb, alb * .5, gin)
    export('lamba', b, alb, h, rough, metal)


def lamba_sides():
    seed(9)
    s = (128, 1024); k = 128 / .6
    a, h = rosewood(s, k, 0, EB)
    sides('lamba', a, h, np.full(s, .42), np.zeros(s), k)


# =========================================================================================== palis
def quartered(b, hx, hz, pal=RW):
    """a book-matched (quartered) veneer: one leaf, mirrored left / right and far / near"""
    k = b.k
    qh, qw = b.Hp // 2 + 2, b.Wp // 2 + 2
    a, h = rosewood((qh, qw), k, 0, pal)
    A = np.concatenate([a, a[::-1]], 0)[:b.Hp]; Hh = np.concatenate([h, h[::-1]], 0)[:b.Hp]
    A = np.concatenate([A[:, ::-1], A], 1); Hh = np.concatenate([Hh[:, ::-1], Hh], 1)
    o = (A.shape[1] - b.Wp) // 2
    return A[:, o:o + b.Wp], Hh[:, o:o + b.Wp]


def ravinala(b, cx, cz, Hh, Wd):
    """a ravinala (traveller's palm) in mother-of-pearl, upright (the crown towards the far side): a short trunk, its leaf stalks
       fanned in one plane, each ending in a long blade; Hh: its height, Wd: its width (world)"""
    def dr(d, P, ss):
        base = cz + Hh * .5; crown = cz + Hh * .12
        d.polygon([P(cx - .03, base), P(cx + .03, base), P(cx + .022, crown), P(cx - .022, crown)], fill=255)
        n = 13
        for i in range(n):
            a = (i / (n - 1) - .5) * 2.5                     # the fan's spread (radians from straight up)
            L = Hh * (.62 - .1 * abs(i / (n - 1) - .5) * 2)
            ex, ez = cx + math.sin(a) * min(L, Wd * .5 / max(.35, abs(math.sin(a)))), crown - math.cos(a) * L
            dx, dz = ex - cx, ez - crown; ln = math.hypot(dx, dz); nx, nz = -dz / ln, dx / ln
            # stalk (thin) for the first 45 %, then the blade (a long ellipse)
            wq, ws = Wd * .06, .012
            pts = []
            for t in np.linspace(0, 1, 24):
                w_ = ws if t < .42 else max(ws, wq * max(0.0, math.sin(math.pi * min(1.0, (t - .42) / .58))) ** .7)
                pts.append(P(cx + dx * t + nx * w_, crown + dz * t + nz * w_))
            for t in np.linspace(1, 0, 24):
                w_ = ws if t < .42 else max(ws, wq * max(0.0, math.sin(math.pi * min(1.0, (t - .42) / .58))) ** .7)
                pts.append(P(cx + dx * t - nx * w_, crown + dz * t - nz * w_))
            d.polygon(pts, fill=255)
    return mask_draw(b, dr)


def palis(b):
    seed(1883)
    sh = b.shape; k = b.k
    hx, hz = b.ox + .6, b.oz + .56
    # the crossbanded frame (grain across the edge), mitred at the corners
    ax, hx_ = rosewood(sh, k, 1); ay, hy_ = rosewood(sh, k, 0)
    along_x = (b.W / 2 - np.abs(b.x)) > (b.H / 2 - np.abs(b.z))
    alb = np.where(along_x[..., None], ax, ay); h = np.where(along_x, hx_, hy_)
    alb = alb * .88
    qa, qh = quartered(b, hx, hz)
    panel = b.rect(hx, hz); inP = sm(-.003, .003, panel)
    alb = mix(alb, qa, inP); h = h * (1 - inP) + qh * inP
    rough = np.full(sh, .14); metal = np.zeros(sh)
    def goldline(mask, raise_=.0008):
        nonlocal alb, metal, rough, h
        alb = mix(alb, gold(sh), mask); metal = np.maximum(metal, mask); rough = rough * (1 - mask) + .22 * mask; h = h + mask * raise_
    # the stringing round the field: gold, a rope of bone and zebu horn, gold
    e = -panel
    goldline(sm(.008, .004, np.abs(e - .004)))
    rope = (e > .018) & (e < .07)
    al = np.where(np.abs(np.abs(b.x) - hx) < np.abs(np.abs(b.z) - hz), b.z, b.x) + e
    seg = ((al / .045) % 1) < .5
    rc = np.where(seg[..., None], C('#eadfc6') * (.95 + .05 * noise(sh, 1, 1))[..., None], C('#1a1410') * (1 + .2 * noise(sh, 1, 1))[..., None])
    alb = np.where(rope[..., None], rc, alb); h = h - rope * 0.0
    goldline(sm(.008, .004, np.abs(e - .084)))
    # the ends: ravinala fans in mother-of-pearl, gold-edged
    mp = mop(sh, k)
    for sgn in (-1, 1):
        cx = sgn * (hx + .09 + (b.W / 2 - .1 - hx - .09) * .5)
        Hh = min(1.5, (b.gz - GW) * 2 - .5)
        m = ravinala(b, cx, 0, Hh, min(.62, (b.W / 2 - .12 - hx - .09) * .92))
        edge = np.clip(gaussian_filter(m, .9) - m, 0, 1) * 3
        alb = mix(alb, gold(sh), np.clip(edge, 0, 1)); alb = mix(alb, mp, m)
        rough = rough * (1 - m) + .12 * m; h = h + m * .0006
    # the lines: gold wire let in flush
    d, diag = b.lines()
    goldline(sm(.016, .011, d), .0012)
    # the points: a mother-of-pearl disc in a gold ring
    dp, pc, pr = b.point()
    disc = sm(.068, .062, dp); ring = sm(.084, .078, dp) * (1 - disc)
    alb = mix(alb, mp, disc); rough = rough * (1 - disc) + .1 * disc; metal = metal * (1 - disc)
    goldline(ring, .0012)
    h = h + disc * .0006
    # the grooves: lined in bottle-green velvet
    q = b.groove(); gin = sm(GW - .004, GW - .014, q)
    vel = C('#173a2a') * (.85 + .12 * noise(sh, 1, 1) + .1 * channel(q))[..., None]
    alb = mix(alb, vel, gin); rough = np.maximum(rough * (1 - gin), gin * 1.0); metal = metal * (1 - gin)
    goldline(sm(.007, .003, np.abs(q - GW + .009)))
    export('palis', b, alb, h, rough, metal, 1 - gin)


def palis_sides():
    seed(10)
    s = (128, 1024); k = 128 / .5
    a, h = rosewood(s, k, 0)
    sides('palis', a * .88, h, np.full(s, .14), np.zeros(s), k)


# =========================================================================================== labra
def black_granite(b):
    sh = b.shape; k = b.k
    a = np.tile(C('#1d1e1f'), sh + (1,)).astype(float)   # 'absolute black': a fine, even grain, a glint of mica here and there
    a = a * (1 + .12 * noise(sh, k * .01, 1) + .06 * noise(sh, k * .003, 1) + .04 * noise(sh, k * .2, 1))[..., None]
    sp = rng.uniform(0, 1, sh); a = mix(a, C('#55575a'), (sp > .994) * .6)
    return a, noise(sh, 1, .0002)


def labra(b):
    seed(1770)
    sh = b.shape; k = b.k
    hx, hz = b.ox + .58, b.oz + .54
    alb, h = black_granite(b)
    rough = np.full(sh, .2); metal = np.zeros(sh)
    la, lh = labradorite(b, None)
    panel = b.rect(hx, hz, .04); inP = sm(-.003, .003, panel)
    alb = mix(alb, la, inP); h = h * (1 - inP) + lh * inP; rough = rough * (1 - inP) + .06 * inP
    def silv(mask, raise_=.001, r_=.16):
        nonlocal alb, metal, rough, h
        alb = mix(alb, silver(sh), mask); metal = np.maximum(metal, mask); rough = rough * (1 - mask) + r_ * mask; h = h + mask * raise_
    # a silver bead round the slab, a second fine line in the granite
    e = -panel
    bead = np.clip(1 - np.abs(e - .006) / .012, 0, 1)
    silv(sm(.0, .25, bead), 0); h = h + np.sqrt(np.clip(1 - ((e - .006) / .012) ** 2, 0, 1)) * .006 * (np.abs(e - .006) < .012)
    silv(sm(.006, .0025, np.abs(e - .11)), .0004, .3)
    # the lines: sterling silver let in flush, polished
    d, diag = b.lines()
    silv(sm(.013, .009, d), .0008)
    # the points: a domed silver stud
    dp, pc, pr = b.point()
    st = sm(.062, .056, dp)
    silv(st, 0, .12); h = h + np.sqrt(np.clip(1 - (dp / .06) ** 2, 0, 1)) * .012 * st
    # the grooves: lined in dove-grey suede
    q = b.groove(); gin = sm(GW - .004, GW - .014, q)
    su = C('#8d8a86') * (.9 + .05 * noise(sh, 2.5, 1) + .08 * channel(q))[..., None]
    alb = mix(alb, su, gin); rough = rough * (1 - gin) + 1 * gin; metal = metal * (1 - gin)
    silv(sm(.007, .003, np.abs(q - GW + .009)), .0005)
    export('labra', b, alb, h, rough, metal, (1 - gin) * (.55 + .45 * inP))


def labra_sides():
    seed(11)
    s = (128, 1024)
    class S: pass
    bb = S(); bb.shape = s; bb.k = 128 / .4
    a, h = black_granite(bb)
    sides('labra', a, h, np.full(s, .2), np.zeros(s), bb.k)


LOOKS = {'stone': stone, 'compo': compo, 'lamba': lamba, 'palis': palis, 'labra': labra}
SIDES = {'stone': stone_sides, 'compo': compo_sides, 'lamba': lamba_sides, 'palis': palis_sides, 'labra': labra_sides}

if __name__ == '__main__':
    args = [a for a in sys.argv[1:] if '=' not in a and a not in ('preview', 'half')]
    rules = next((a.split('=')[1].split(',') for a in sys.argv[1:] if a.startswith('rule=')), list(RULES))
    size = 1024 if 'half' in sys.argv else 2048
    for look in args or list(LOOKS):
        if look in SIDES and size == 2048: SIDES[look]()
        for ru in rules: LOOKS[look](B(ru, size))
