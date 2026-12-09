# The go boards' fine sides (2026-12-09, the user: 「枯山水をテーマに極めて美しい超高級盤へ」「青花も陶器をイメージして美しく」, then
# 「枯山水はチープ → 白砂の線・現代アート風」「青花はもっと積極的に」「翡翠はイマイチ → 蒔絵碁盤」): writes images/atlas/goban3d/
# side-<look>-<0..3>(.webp, -m.webp), and for blue / karakusa the top (surf-<look>), for karakusa the legs (leg-karakusa).
#   python3 atlas/tools/goban-lux.py [zen|blue|karakusa …] [-f<face>] [-nosurf]   (numpy, scipy, Pillow; then the -h copies:
#   atlas/tools/mobile-tex.py, or its half() on the new files)
# Each face is its own picture (front +z = 0, right = 1, back = 2, left = 3), 2048 × 616 (the board's face is 1 : .3).
# The -m map: R height, G roughness, B metalness.
import os, sys, math
import numpy as np
from scipy import ndimage
from PIL import Image, ImageDraw
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from xqtex_lib import smooth, save
from xqtex_field import f3, n3
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
OUT = os.path.join(ROOT, 'images', 'atlas', 'goban3d')
W, H = 2048, 616
SS = 2   # supersampling for the drawn shapes

def blur(a, s): return ndimage.gaussian_filter(a, s)
def C(c): return np.array(c, np.float32)[None, None, :]
def mix(a, b, t): return a * (1 - t[..., None]) + b * t[..., None]
def down(a):   # SS → 1
    if a.ndim == 2: return a.reshape(a.shape[0] // SS, SS, a.shape[1] // SS, SS).mean((1, 3))
    return a.reshape(a.shape[0] // SS, SS, a.shape[1] // SS, SS, a.shape[2]).mean((1, 3))
def grid(w, h): return np.meshgrid(np.arange(w, dtype=np.float32) + .5, np.arange(h, dtype=np.float32) + .5)
def mask(draw, w=W, h=H):
    """a shape drawn with PIL at SS× → float mask at 1×"""
    im = Image.new('L', (w * SS, h * SS), 0); draw(ImageDraw.Draw(im), SS)
    return down(np.asarray(im, np.float32) / 255)
def mmap(rough, metal, hgt):
    return np.stack([np.clip(128 + hgt * 127, 0, 255), np.clip(rough, 0, 1) * 255, np.clip(metal, 0, 1) * 255], -1)
def put(name, rgb, m):
    save(rgb, os.path.join(OUT, name + '.webp'), 90); save(m, os.path.join(OUT, name + '-m.webp'), 92)
def shade(h, k=1.0, L=(-.55, -.65, .52)):
    """lambert from a height field (pixels): light from the upper left"""
    gy, gx = np.gradient(h); nx, ny, nz = -gx * k, -gy * k, np.ones_like(h)
    l = np.sqrt(nx * nx + ny * ny + 1); L = np.array(L, np.float32); L /= np.linalg.norm(L)
    return (nx * L[0] + ny * L[1] + nz * L[2]) / l
def powder(seed, w=W, h=H, s=.6):   # metal powder: fine grains, some catching the light
    g = np.random.default_rng(seed).random((h, w)).astype(np.float32)
    return blur(g, s) * 2 - .5 + (g > .985) * .5

# =====================================================================================================
# 枯山水 (zen) — v2 (2026-12-09, the user: 「チープすぎ。蒔絵・白い砂の線・現代アート風のイメージで」):
# white sand pours over the top edge onto a black urushi face; its raked lines follow the shore it makes and ring the stones set in it;
# below the shore, polished black lacquer with stones of rough black relief flecked with gold leaf; three gold lines trace the shore.
# =====================================================================================================
LAC = (14, 12, 11); SAND = (238, 233, 220); GOLD = (226, 190, 112)
def shore(face):
    """the sand's lower edge, y of x: the same height at both ends (the faces meet at the corners)"""
    R = np.random.default_rng(500 + face); k = [R.uniform(-1, 1) for _ in range(4)]
    def f(x):
        t = x / W
        return H * (.5 + .2 * k[0] * np.sin(math.pi * t) + .12 * k[1] * np.sin(2 * math.pi * t) + .08 * k[2] * np.sin(3 * math.pi * t) + .04 * k[3] * np.sin(5 * math.pi * t))
    return f
ZROCK = [   # (x, y as a share of H, radius, in the sand?) per face
    [(.24, .24, 56, 1), (.31, .29, 30, 1), (.7, .8, 92, 0), (.82, .86, 54, 0)],
    [(.62, .2, 64, 1), (.25, .82, 70, 0), (.36, .86, 40, 0)],
    [(.4, .26, 48, 1), (.47, .3, 26, 1), (.78, .82, 84, 0)],
    [(.7, .24, 58, 1), (.2, .8, 88, 0), (.33, .9, 44, 0), (.9, .84, 36, 0)],
]
def zen_side(face):
    X, Y = grid(W, H); yb = shore(face)(X)
    # a soft-edged sand mass: its edge wanders a little at a finer scale
    edge = yb + (f3(X, Y, X * 0, 60, 60, 1, 510 + face, 3) - .5) * 14
    sand = smooth(-1.2, 1.2, edge - Y)
    # stones: rough black relief (a lumpy dome, then fine crumbled texture) — in the sand and on the black below
    rockH = np.zeros((H, W), np.float32); rid = np.zeros((H, W), np.float32)
    for i, (rx_, ry_, r, ins) in enumerate(ZROCK[face]):
        if ins: continue   # v3 (the user: 「白い砂地のところにある岩が不要」): the sand is left bare
        cx, cy = rx_ * W, ry_ * H
        if ins: cy = min(cy, float(yb[0, int(cx)]) - r - 40)   # well inside the sand
        dx, dy = (X - cx) / (r * 1.35), (Y - cy) / r
        th = np.arctan2(dy, dx); rr = np.sqrt(dx * dx + dy * dy)
        q = rr / (1 + .16 * np.sin(th * 3 + i * 2.1 + face) + .1 * np.sin(th * 5 + i) + (f3(X, Y, X * 0, 14, 14, 1, 520 + i + face * 9, 3) - .5) * .35)
        h_ = np.sqrt(np.clip(1 - q * q, 0, 1)) ** .7
        rockH = np.maximum(rockH, h_); rid = np.where(h_ > 0, i + 1, rid)
    rockM = smooth(0, .08, rockH)
    # raking: parallel to the shore (distance from it, inside the sand); rings round the stones set in the sand
    dB = ndimage.distance_transform_edt(sand > .5).astype(np.float32)
    dR = ndimage.distance_transform_edt(rockM < .5).astype(np.float32)
    SP = 15.0; RR = SP * 5.2
    ring = (dR < RR) & (sand > .5)
    ph = np.where(ring, dR / SP + .5, dB / SP + .3) + (f3(X, Y, X * 0, 160, 160, 1, 530 + face, 3) - .5) * .18 * (1 - ring)
    groove = np.cos(ph * 2 * math.pi)                      # +1 the ridge, −1 the furrow
    # the sand: a raked relief, lit; fine grains
    gr = np.random.default_rng(540 + face).random((H, W)).astype(np.float32)
    hs = (groove * .5 + .5) * 3.2 + blur(gr, .6) * .5
    lam = np.clip(shade(hs, 1.0), 0, 1.2)
    sc = C(SAND) * (.7 + .38 * lam)[..., None] * (1 + (blur(gr, .5)[..., None] - .5) * .16)
    sc = sc * (1 - smooth(.0, 6.0, 6.0 - dB)[..., None] * .12)   # a hair of shadow where the sand stops
    col = C(LAC) * (1 + (f3(X, Y, X * 0, 500, 260, 1, 550 + face, 4)[..., None] - .5) * .25)
    col = mix(col, sc, sand)
    rough = .08 * (1 - sand) + .86 * sand; metal = np.zeros((H, W), np.float32); hgt = sand * (.15 + groove * .12)
    # three gold lines tracing the shore on the black side (as in the modern pieces: a thin gilt contour)
    dOut = ndimage.distance_transform_edt(sand < .5).astype(np.float32)
    gl = sum(np.exp(-((dOut - o) / w_) ** 2) for o, w_ in ((9, 1.6), (19, 1.2), (28, .9)))
    gl = np.clip(gl, 0, 1) * (1 - sand) * (1 - rockM)
    gold_c = C(GOLD) * (1 + (powder(560 + face)[..., None] - .5) * .25)
    col = mix(col, gold_c, gl); metal = np.maximum(metal, gl * .9); rough = rough * (1 - gl) + .3 * gl; hgt += gl * .2
    # gold dust drifting over the black (撒き: a cloud of fine flakes, thickest near the shore and round the stones)
    near = np.exp(-dOut / 60) * .8 + blur(rockM, 40) * 2.5
    dens = np.clip(smooth(.45, .8, f3(X, Y, X * 0, 120, 70, 1, 600 + face, 4)) * near, 0, 1) * (1 - sand) * (1 - rockM) * (1 - gl)
    fl = (np.random.default_rng(610 + face).random((H, W)) < dens * .16).astype(np.float32)
    fl = np.clip(fl * .8 + blur(fl, .7) * 1.5, 0, 1)
    col = mix(col, gold_c, fl * .9); metal = np.maximum(metal, fl * .85); rough = rough * (1 - fl) + .35 * fl
    # the stones: glossy black relief, crumbled; gold leaf caught in the hollows of the top
    tex = f3(X, Y, X * 0, 5, 5, 1, 570 + face, 3); tex2 = f3(X, Y, X * 0, 2, 2, 1, 575 + face, 2)
    RH = rockH * 34 + (tex - .5) * 9 * rockM + (tex2 - .5) * 3 * rockM
    lamR = shade(blur(RH, .7), 1.0)
    rc = C((10, 10, 11)) + C((150, 148, 142)) * (np.clip(lamR - .6, 0, 1) ** 1.6)[..., None] * 2.6
    leaf = smooth(.6, .66, f3(X, Y, X * 0, 22, 22, 1, 580 + face, 4)) * smooth(.35, .6, rockH) * smooth(.45, .55, 1 - tex)
    lc = C(GOLD) * (.75 + .5 * np.clip(lamR, 0, 1))[..., None] * (1 + (powder(590 + face, s=.4)[..., None] - .5) * .3)
    rc = mix(rc, lc, leaf)
    shadow = np.clip(blur(rockM, 6) * 1.2 - rockM, 0, 1) * .55    # the stones cast a soft shadow on the sand / lacquer
    col = col * (1 - shadow[..., None])
    col = mix(col, rc, rockM)
    metal = metal * (1 - rockM) + leaf * rockM; rough = rough * (1 - rockM) + (.14 + leaf * .2) * rockM
    hgt = hgt * (1 - rockM) + np.clip(.2 + RH / 40, 0, 1) * rockM
    return np.clip(col, 0, 255), mmap(rough, metal, hgt)

# =====================================================================================================
# 青花 (blue and white)
# =====================================================================================================
GLAZE = (240, 243, 242); COB_D = (22, 36, 112); COB_W = (74, 104, 182)
WASH, LINE = 110, 255   # one paint layer: 0 the glaze, WASH the cobalt wash, LINE the outline; what is painted later covers what is behind
def _petal(cx, cy, ang, L, wdt, br, s, k=1.0):
    a = math.radians(ang); bx, by = cx + math.sin(a) * br, cy - math.cos(a) * br * .55
    tx, ty = cx + math.sin(a) * (br + L), cy - math.cos(a) * (br * .55 + L)
    nx, ny = math.cos(a), math.sin(a); P = []
    for t in np.linspace(0, 1, 26): w_ = wdt * k * math.sin(math.pi * t) ** .65 * (1 - t * .3); P.append(((bx + (tx - bx) * t + nx * w_) * s, (by + (ty - by) * t + ny * w_) * s))
    for t in np.linspace(1, 0, 26): w_ = wdt * k * math.sin(math.pi * t) ** .65 * (1 - t * .3); P.append(((bx + (tx - bx) * t - nx * w_) * s, (by + (ty - by) * t - ny * w_) * s))
    return P
def lotus(d, cx, cy, r, s):
    """a Ming lotus from the side: two rows of pointed petals fanned upward (the back row first), each with an inner contour,
       a seed pod, two sepals curling down"""
    for sg in (-1, 1):   # the sepals (behind everything)
        up = [((cx + sg * (r * .15 + r * .8 * t)) * s, (cy + r * .1 + math.sin(t * math.pi) * r * .26) * s) for t in np.linspace(0, 1, 20)]
        lo = [((cx + sg * (r * .15 + r * .72 * t)) * s, (cy + r * .2 + math.sin(t * math.pi) * r * .2) * s) for t in np.linspace(1, 0, 20)]
        tip = up[-1]; curl = [(tip[0] - sg * r * .1 * s + sg * math.cos(a) * r * .1 * s, tip[1] - math.sin(a) * r * .1 * s) for a in np.linspace(0, 4.4, 16)]
        d.polygon(up + lo, fill=WASH); d.line(up + curl, fill=LINE, width=int(3 * s), joint='curve'); d.line(lo, fill=LINE, width=int(2.2 * s), joint='curve')
    for a0, a1, n, L, wd, br in ((-84, 84, 6, r * 1.0, r * .3, r * .3), (-56, 56, 5, r * .8, r * .27, r * .16), (-24, 24, 2, r * .62, r * .22, r * .05)):
        for i in range(n):
            ang = a0 + (a1 - a0) * i / (n - 1) if n > 1 else 0
            P = _petal(cx, cy, ang, L, wd, br, s); d.polygon(P, fill=WASH); d.line(P + [P[0]], fill=LINE, width=int(3 * s), joint='curve')
            Q = _petal(cx, cy, ang, L * .7, wd, br + L * .1, s, .55); d.line(Q, fill=LINE, width=int(1.6 * s), joint='curve')   # the inner contour
    d.ellipse([(cx - r * .34) * s, (cy - r * .16) * s, (cx + r * .34) * s, (cy + r * .16) * s], fill=WASH, outline=LINE, width=int(3 * s))
    for k in range(6): d.ellipse([(cx - r * .25 + k * r * .1 - 3.4) * s, (cy - 3.4) * s, (cx - r * .25 + k * r * .1 + 3.4) * s, (cy + 3.4) * s], fill=LINE)
def leaf(d, x, y, ang, L, wd, s, lobes=3):
    a = math.radians(ang); ux, uy = math.cos(a), math.sin(a); nx, ny = -uy, ux; pts = []
    for t in np.linspace(0, 1, 40):
        w_ = wd * math.sin(math.pi * t ** .8) * (1 + .3 * abs(math.sin(t * math.pi * lobes)))   # a scalloped edge
        pts.append(((x + ux * L * t + nx * w_) * s, (y + uy * L * t + ny * w_) * s))
    for t in np.linspace(1, 0, 40):
        w_ = wd * math.sin(math.pi * t ** .8) * (1 + .3 * abs(math.sin(t * math.pi * lobes + .8)))
        pts.append(((x + ux * L * t - nx * w_) * s, (y + uy * L * t - ny * w_) * s))
    d.polygon(pts, fill=WASH); d.line(pts + [pts[0]], fill=LINE, width=int(2.8 * s), joint='curve')
    mid = [((x + ux * L * t + nx * wd * .15 * math.sin(t * math.pi)) * s, (y + uy * L * t + ny * wd * .15 * math.sin(t * math.pi)) * s) for t in np.linspace(.05, .85, 12)]
    d.line(mid, fill=LINE, width=int(1.8 * s), joint='curve')
    for t in (.3, .5, .68):   # side veins
        for sg in (-1, 1):
            px, py = x + ux * L * t, y + uy * L * t
            d.line([(px * s, py * s), ((px + ux * wd * .7 + sg * nx * wd * .7) * s, (py + uy * wd * .7 + sg * ny * wd * .7) * s)], fill=LINE, width=int(1.3 * s))
def spiral(d, x, y, r0, turns, ang0, sg, s, w, fill=255):
    pts = [((x + math.cos(ang0 + sg * t * turns * 2 * math.pi) * r0 * (1 - t * .85)) * s, (y + math.sin(ang0 + sg * t * turns * 2 * math.pi) * r0 * (1 - t * .85)) * s) for t in np.linspace(0, 1, 40)]
    d.line(pts, fill=fill, width=int(w * s), joint='curve')
# v3 (the user: 「天面の雷文など中華系のモチーフから離れて、とにかく西欧型の陶器っぽく」): European fine china — white porcelain,
# bands of deep cobalt (bleu de roi) under raised gilding (a laurel garland, beading), and between them, painted in cobalt
# under the glaze, a bouquet of roses in a gilt oval cartouche, flanked by festoons of flowers hung from ribbon bows.
GILD = (232, 196, 118); ROI = (22, 38, 124)
def oval(cx, cy, rx, ry, s, n=90): return [((cx + rx * math.cos(a)) * s, (cy + ry * math.sin(a)) * s) for a in np.linspace(0, 2 * math.pi, n)]
def pleaf(d, x, y, ang, L, wd, s, vein=True):
    """a pointed leaf painted in cobalt: a wash, a dark outline, a midrib"""
    a = math.radians(ang); ux, uy = math.cos(a), math.sin(a); nx, ny = -uy, ux; P = []
    for t in np.linspace(0, 1, 24): w_ = wd * math.sin(math.pi * t) ** .8 * (1 - .25 * t); P.append(((x + ux * L * t + nx * w_) * s, (y + uy * L * t + ny * w_) * s))
    for t in np.linspace(1, 0, 24): w_ = wd * math.sin(math.pi * t) ** .8 * (1 - .25 * t); P.append(((x + ux * L * t - nx * w_) * s, (y + uy * L * t - ny * w_) * s))
    d.polygon(P, fill=WASH); d.line(P + [P[0]], fill=LINE, width=max(2, int(2.2 * s)), joint='curve')
    if vein: d.line([(x * s, y * s), ((x + ux * L * .85) * s, (y + uy * L * .85) * s)], fill=LINE, width=max(2, int(1.6 * s)))
def rose(d, x, y, r, s, R):
    """an open rose: five broad outer petals (each its own scalloped lobe, outlined), a cupped middle, a tight curled heart"""
    rot = R.uniform(0, 2 * math.pi)
    for k in range(5):
        a = rot + k * 2 * math.pi / 5; P = []
        for u in np.linspace(-1, 1, 30):
            aa = a + u * .78; rr = r * (.35 + .65 * (1 - u * u) ** .35) * (1 + .05 * math.sin(u * 9))
            P.append(((x + math.cos(aa) * rr) * s, (y + math.sin(aa) * rr * .92) * s))
        P.append((x * s, y * s)); d.polygon(P, fill=WASH); d.line(P[:-1], fill=LINE, width=max(2, int(2.4 * s)), joint='curve')
        for f in (.62, .8):   # the petal's fold lines
            aa = a + .25 * (1 if k % 2 else -1); d.line([((x + math.cos(aa) * r * .4) * s, (y + math.sin(aa) * r * .4 * .92) * s), ((x + math.cos(aa) * r * f) * s, (y + math.sin(aa) * r * f * .92) * s)], fill=LINE, width=max(1, int(1.3 * s)))
    q = r * .52; d.ellipse([(x - q) * s, (y - q * .88) * s, (x + q) * s, (y + q * .88) * s], fill=WASH, outline=LINE, width=int(2.4 * s))
    for f, a0 in ((.44, 200), (.34, 20), (.26, 230)):
        d.arc([(x - r * f) * s, (y - r * f * .8) * s, (x + r * f) * s, (y + r * f * .8) * s], a0, a0 + 130, fill=LINE, width=int(2.2 * s))
    spiral(d, x, y, r * .2, 1.5, rot, 1, s, 2.6, fill=LINE)
def tulip(d, x, y, ang, L, s):
    a = math.radians(ang); ux, uy = math.cos(a), math.sin(a); nx, ny = -uy, ux
    for sg, k in ((-1, .9), (1, .9), (0, 1.05)):   # two side petals, then the front one
        P = []
        for t in np.linspace(0, 1, 20):
            w_ = L * .34 * math.sin(math.pi * t ** .9) * (1 - .3 * t); off = sg * L * .18 * t
            P.append(((x + ux * L * k * t + nx * (off + w_)) * s, (y + uy * L * k * t + ny * (off + w_)) * s))
        for t in np.linspace(1, 0, 20):
            w_ = L * .34 * math.sin(math.pi * t ** .9) * (1 - .3 * t); off = sg * L * .18 * t
            P.append(((x + ux * L * k * t + nx * (off - w_)) * s, (y + uy * L * k * t + ny * (off - w_)) * s))
        d.polygon(P, fill=WASH); d.line(P + [P[0]], fill=LINE, width=int(2.2 * s), joint='curve')
def floret(d, x, y, r, s):   # a little five-petalled flower (forget-me-not)
    for k in range(5):
        a = k * 2 * math.pi / 5 - math.pi / 2; px, py = x + math.cos(a) * r * .55, y + math.sin(a) * r * .55; q = r * .45
        d.ellipse([(px - q) * s, (py - q) * s, (px + q) * s, (py + q) * s], fill=WASH, outline=LINE, width=max(2, int(1.6 * s)))
    q = r * .2; d.ellipse([(x - q) * s, (y - q) * s, (x + q) * s, (y + q) * s], fill=LINE)
def bouquet(d, cx, cy, sc, s, R):
    """roses, tulips, buds and florets in a full spray, the stems curving to a ribbon at the foot"""
    fx, fy = cx, cy + 128 * sc
    def stem(tx, ty, bend):
        P = []
        for t in np.linspace(0, 1, 24):
            x = fx + (tx - fx) * t + bend * math.sin(math.pi * t); y = fy + (ty - fy) * t
            P.append((x * s, y * s))
        d.line(P, fill=LINE, width=int(2.6 * s), joint='curve')
    for tx, ty, bend in ((-180, -60, -30), (-120, -120, -20), (-40, -150, -10), (50, -150, 10), (130, -110, 20), (190, -50, 30), (-210, 20, -30), (215, 25, 30)):
        stem(cx + tx * sc, cy + ty * sc, bend * sc)
    for x, y, ang, L in ((-205, -20, 190, 70), (-150, 70, 150, 72), (205, -30, -10, 72), (150, 66, 30, 70), (-90, -132, 240, 64), (100, -130, -60, 64),
                         (-230, -70, 210, 56), (235, -80, -30, 56), (-40, 92, 115, 58), (44, 96, 65, 58), (-250, 40, 160, 50), (255, 40, 20, 50),
                         (-170, -100, 220, 52), (170, -104, -40, 52), (0, -170, -90, 50)):
        pleaf(d, cx + x * sc, cy + y * sc, ang + R.uniform(-8, 8), L * sc, L * sc * .32, s)
    tulip(d, cx + 120 * sc, cy - 112 * sc, -62, 78 * sc, s); tulip(d, cx - 128 * sc, cy - 110 * sc, -118, 72 * sc, s); tulip(d, cx + 210 * sc, cy - 52 * sc, -20, 58 * sc, s); tulip(d, cx - 214 * sc, cy - 46 * sc, -160, 58 * sc, s)
    for x, y, r in ((-176, 26, 16), (182, 22, 16), (-36, -150, 15), (36, -156, 14), (-230, -14, 12), (238, -20, 12), (-110, 86, 13), (112, 86, 13), (0, -112, 13)): floret(d, cx + x * sc, cy + y * sc, r * sc, s)
    rose(d, cx - 92 * sc, cy + 18 * sc, 52 * sc, s, R); rose(d, cx + 90 * sc, cy + 22 * sc, 50 * sc, s, R); rose(d, cx + 4 * sc, cy - 42 * sc, 66 * sc, s, R)
    rose(d, cx - 4 * sc, cy + 62 * sc, 36 * sc, s, R)
    for x in (-34, 34):   # the ribbon
        d.ellipse([(fx + x * sc - 28 * sc) * s, (fy - 6 * sc - 12 * sc) * s, (fx + x * sc + 28 * sc) * s, (fy - 6 * sc + 12 * sc) * s], fill=WASH, outline=LINE, width=int(2.2 * s))
    for sg in (-1, 1): d.line([((fx + sg * 6 * sc) * s, fy * s), ((fx + sg * 34 * sc) * s, (fy + 42 * sc) * s), ((fx + sg * 26 * sc) * s, (fy + 54 * sc) * s)], fill=LINE, width=int(3 * s), joint='curve')
def bow(d, x, y, sc, s):
    """a ribbon bow with long trailing tails"""
    for sg in (-1, 1):
        P = [((x + sg * 6 * sc) * s, y * s)] + [((x + sg * (6 + 34 * sc * (1 - math.cos(a)) / 2 * 2)) * s, (y - 16 * sc * math.sin(a)) * s) for a in np.linspace(0, math.pi, 16)] \
            + [((x + sg * (6 + 34 * sc * (1 - math.cos(a)))) * s, (y + 14 * sc * math.sin(a)) * s) for a in np.linspace(math.pi, 0, 16)]
        d.polygon(P, fill=WASH); d.line(P + [P[0]], fill=LINE, width=int(2.4 * s), joint='curve')
        T = [((x + sg * (4 + 10 * t + 8 * math.sin(t * 5))) * s, (y + 6 + 90 * sc * t) * s) for t in np.linspace(0, 1, 20)]
        d.line(T, fill=LINE, width=int(7 * s), joint='curve'); d.line(T, fill=WASH, width=int(3.4 * s), joint='curve')
    d.ellipse([(x - 9 * sc) * s, (y - 9 * sc) * s, (x + 9 * sc) * s, (y + 9 * sc) * s], fill=WASH, outline=LINE, width=int(2.4 * s))
def festoon(d, x0, x1, y0, sag, s, R):
    """a swag of leaves and flowers hung between two bows, thickest at the middle, and a short drop under each bow"""
    def at(t): return x0 + (x1 - x0) * t, y0 + sag * math.sin(math.pi * t)
    for i in range(64):   # the leaves first, overlapping all along, pointing out on both sides
        t = (i + .5) / 64; x, y = at(t); k = .5 + .5 * math.sin(math.pi * t)
        tang = math.degrees(math.atan2(sag * math.pi * math.cos(math.pi * t), x1 - x0)); sd = 1 if i % 2 else -1
        d_ = tang + sd * (40 + R.uniform(-10, 14)) + (0 if t > .5 else 180) * (1 if R.random() < .7 else 0)
        pleaf(d, x, y + sd * 4 * k, d_, (34 + 22 * k) * (.85 + .3 * R.random()), (10 + 7 * k), s, vein=k > .6)
    for x_ in (x0, x1):   # the drops
        for j in range(7): yy = y0 + 18 + j * 15; k = 1 - j / 8; pleaf(d, x_, yy, 90 + (32 if j % 2 else -32), 30 * k + 8, 9 * k + 3, s, vein=False)
        floret(d, x_, y0 + 128, 11, s)
    for t, r in ((.5, 36), (.27, 24), (.73, 24)): x, y = at(t); rose(d, x, y + 4, r, s, R)
    for t in (.12, .19, .37, .43, .57, .63, .81, .88): x, y = at(t); floret(d, x + R.uniform(-6, 6), y + R.uniform(-12, 12), 11 + 3 * math.sin(math.pi * t), s)
def laurel_path(d, P, s, sz=1.0, fill=255, stem=True, taper=False):
    """a gilt laurel garland along a path P (list of points, any curve): slim pointed leaves in pairs leaning along it, berries between"""
    P = np.array(P, np.float32); seg = np.hypot(*np.diff(P, axis=0).T); cum = np.concatenate([[0], np.cumsum(seg)]); tot = cum[-1]
    if stem: d.line([(x * s, y * s) for x, y in P], fill=fill, width=max(2, int(2.2 * sz * s)), joint='curve')
    step = 34 * sz; n = int(tot / step)
    for i in range(n + 1):
        l = i * step; x, y = np.interp(l, cum, P[:, 0]), np.interp(l, cum, P[:, 1])
        j = min(np.searchsorted(cum, l), len(P) - 1); j0 = max(j - 1, 0); tx, ty = P[j] - P[j0]; ta = math.atan2(ty, tx)
        k = (.55 + .45 * math.sin(math.pi * l / tot)) if taper else 1
        for sg in (-1, 1):
            a = ta - math.radians(34) * sg; L = 30 * sz * k; wd = 5.2 * sz * k; ux, uy = math.cos(a), math.sin(a); nx, ny = -uy, ux; Q = []
            for t in np.linspace(0, 1, 16): w_ = wd * math.sin(math.pi * t ** .8); Q.append(((x + ux * L * t + nx * w_) * s, (y + uy * L * t + ny * w_) * s))
            for t in np.linspace(1, 0, 16): w_ = wd * math.sin(math.pi * t ** .8); Q.append(((x + ux * L * t - nx * w_) * s, (y + uy * L * t - ny * w_) * s))
            d.polygon(Q, fill=fill)
        if i % 2 and i < n:
            r = 3.8 * sz * k; bx, by = x + math.cos(ta) * step * .5, y + math.sin(ta) * step * .5
            d.ellipse([(bx - r) * s, (by - r) * s, (bx + r) * s, (by + r) * s], fill=fill)
def laurel(d, x0, x1, y, s, sz=1.0, fill=255): laurel_path(d, [(x0, y), (x1, y)], s, sz, fill)
def porcelain(pv, gm, bm, X, Y, seed, ground_col):
    """compose: white glaze; cobalt ground (bm); the under-glaze painting (pv: WASH / LINE); raised gilding (gm)"""
    h, w = X.shape
    col = C((247, 247, 244)) * (1 + (f3(X, Y, X * 0, 300, 300, 1, seed, 3)[..., None] - .5) * .02) * np.ones((h, w, 1), np.float32)
    col = col + C((-5, -3, 1)) * smooth(.45, .8, f3(X, Y, X * 0, 600, 300, 1, seed + 1, 3))[..., None]
    om = smooth(170, 250, pv); wm = np.clip(pv / WASH, 0, 1) * (1 - om)
    mott = f3(X, Y, X * 0, 16, 16, 1, seed + 2, 4); near = blur(om, 3.5)
    wk = np.clip(wm * (.5 + near * .5 + (mott - .5) * .4), 0, 1); bleed = np.clip(blur(om, 1.4) - om, 0, 1) * .25
    col = mix(col, C((70, 100, 192)), np.clip(wk + bleed * .5, 0, 1)); col = mix(col, C((22, 38, 126)), np.clip(om * (.85 + (mott - .5) * .3), 0, 1))
    m2 = f3(X, Y, X * 0, 60, 60, 1, seed + 3, 4)
    gr = mix(C(ROI) * np.ones((h, w, 1), np.float32), C((40, 62, 160)), np.clip(.3 + (m2 - .5) * .6, 0, 1))   # bleu de roi, gently clouded
    col = mix(col, gr, bm)
    hh = blur(gm, 1.3) * 5 + blur(gm, .6) * 1.5; lam = np.clip(shade(hh, 1.0), 0, 1.3)
    pw = powder(seed + 4, w, h, .5)
    gc = C(GILD) * (.66 + .44 * lam)[..., None] * (1 + (pw[..., None] - .5) * .12)
    col = mix(col, gc, gm)
    op = f3(X, Y, X * 0, 5, 5, 1, seed + 5, 2)
    rough = .05 * (1 - gm) + .22 * gm; metal = gm * .95; hgt = (op - .5) * .2 * (1 - gm) + gm * .45 - om * .03
    return np.clip(col, 0, 255), mmap(rough, metal, hgt)
def gbow(d, x, y, sc, s, tails=True):
    """a gilt ribbon bow, its tails falling"""
    for sg in (-1, 1):
        P = [((x + sg * (8 + 44 * sc * (1 - math.cos(a)))) * s, (y - 20 * sc * math.sin(a)) * s) for a in np.linspace(0, math.pi, 18)] + \
            [((x + sg * (8 + 44 * sc * (1 - math.cos(a)))) * s, (y + 16 * sc * math.sin(a)) * s) for a in np.linspace(math.pi, 0, 18)]
        d.line(P + [P[0]], fill=255, width=int(6 * s), joint='curve')
        if tails:
            T = [((x + sg * (6 + 16 * t + 10 * math.sin(t * 5.5))) * s, (y + 8 + 120 * sc * t) * s) for t in np.linspace(0, 1, 24)]
            d.line(T, fill=255, width=int(6 * s), joint='curve')
    d.ellipse([(x - 12 * sc) * s, (y - 12 * sc) * s, (x + 12 * sc) * s, (y + 12 * sc) * s], fill=255)
def blue_side(face):
    """v4 (the user: 「側面をもっと大胆に」): the whole face in bleu de roi; a great white oval reserve with a full bouquet of roses in
       cobalt, in a heavy beaded gilt frame wreathed in laurel; on either side a gilt laurel swag hung from gilt bows over a round
       white reserve with a single big rose; gilt laurel and beading along the top and the foot"""
    X, Y = grid(W, H); s = SS; R = np.random.default_rng(10 + face)
    L_ = lambda: Image.new('L', (W * SS, H * SS), 0)
    ip, ig, ib = L_(), L_(), L_(); dp, dg, db = ImageDraw.Draw(ip), ImageDraw.Draw(ig), ImageDraw.Draw(ib)
    db.rectangle([0, 0, W * s, H * s], fill=255)
    for y, w_ in ((6, 8), (20, 2.4), (H - 20, 2.4), (H - 7, 8)): dg.line([(0, y * s), (W * s, y * s)], fill=255, width=int(w_ * s))
    laurel(dg, -20, W + 20, 42, s, .9)
    yb = H - 40
    for i in range(int(W / 24) + 1):
        x = i * 24 + 12; r = 6.4 if i % 2 else 4; dg.ellipse([(x - r) * s, (yb - r) * s, (x + r) * s, (yb + r) * s], fill=255)
    # the great reserve
    cx, cy, rx, ry = W / 2, H / 2 + 4, 392, 222
    db.polygon(oval(cx, cy, rx, ry, s, 180), fill=0)
    dg.line(oval(cx, cy, rx + 4, ry + 4, s, 180), fill=255, width=int(12 * s), joint='curve')
    dg.line(oval(cx, cy, rx - 16, ry - 16, s, 180), fill=255, width=int(3 * s), joint='curve')
    for a in np.linspace(0, 2 * math.pi, 96, endpoint=False):
        px, py = cx + (rx + 22) * math.cos(a), cy + (ry + 22) * math.sin(a); dg.ellipse([(px - 5) * s, (py - 5) * s, (px + 5) * s, (py + 5) * s], fill=255)
    for sg in (-1, 1):   # laurel wreathing the frame from the foot up both sides
        P = [(cx + sg * (rx + 46) * math.sin(u), cy + (ry + 40) * math.cos(u)) for u in np.linspace(.08, 2.75, 70)]
        laurel_path(dg, P, s, 1.15, taper=True)
    gbow(dg, cx, cy - ry - 22, 1.1, s, tails=False)
    bouquet(dp, cx, cy + 2, 1.14, s, R)
    # the swags and the round reserves on either side
    for x0, x1 in ((84, cx - rx - 96), (cx + rx + 96, W - 84)):
        mx = (x0 + x1) / 2; sag = 150
        P = [(x0 + (x1 - x0) * t, 96 + sag * math.sin(math.pi * t)) for t in np.linspace(0, 1, 60)]
        laurel_path(dg, P, s, 1.5, taper=True)
        for x in (x0, x1):
            gbow(dg, x, 86, .9, s)
            laurel_path(dg, [(x, 110), (x, 250)], s, 1.0, taper=True)   # the drops
        rr = 104; ry_ = 404
        db.ellipse([(mx - rr) * s, (ry_ - rr) * s, (mx + rr) * s, (ry_ + rr) * s], fill=0)
        dg.ellipse([(mx - rr - 6) * s, (ry_ - rr - 6) * s, (mx + rr + 6) * s, (ry_ + rr + 6) * s], outline=255, width=int(9 * s))
        for a in np.linspace(0, 2 * math.pi, 40, endpoint=False):
            px, py = mx + (rr + 20) * math.cos(a), ry_ + (rr + 20) * math.sin(a); dg.ellipse([(px - 4.4) * s, (py - 4.4) * s, (px + 4.4) * s, (py + 4.4) * s], fill=255)
        for ang, L in ((200, 64), (-20, 64), (130, 52), (50, 52), (250, 46), (-70, 46)):
            a = math.radians(ang); pleaf(dp, mx + math.cos(a) * 30, ry_ + math.sin(a) * 30, ang + R.uniform(-8, 8), L, L * .32, s)
        rose(dp, mx, ry_, 54, s, R)
        for ang in (-130, -50, 90): a = math.radians(ang); floret(dp, mx + math.cos(a) * 82, ry_ + math.sin(a) * 82, 13, s)
        for k in range(4):   # gilt sprays flanking the medallion
            sg = -1 if k < 2 else 1; up = 1 if k % 2 else -1
            P = [(mx + sg * (rr + 34) * math.cos(u), ry_ + up * (rr + 34) * math.sin(u)) for u in np.linspace(.15, .75, 14)]
            laurel_path(dg, P, s, .7, taper=True)
    pv = down(np.asarray(ip, np.float32)); gm = down(np.asarray(ig, np.float32) / 255); bm = down(np.asarray(ib, np.float32) / 255)
    return porcelain(pv, gm, bm, X, Y, 50 + face, ROI)

def blue_surf():
    """the top: white porcelain; round the playing field (left plain for the grid) a gilt rim, a cobalt band with a gilt laurel
       garland and a rosette at each corner, a thin gilt line, a fine painted cobalt line"""
    N = 2048; X, Y = grid(N, N); s = SS
    L_ = lambda: Image.new('L', (N * SS, N * SS), 0)
    ip, ig, ib = L_(), L_(), L_(); dp, dg, db = ImageDraw.Draw(ip), ImageDraw.Draw(ig), ImageDraw.Draw(ib)
    def rect(e, w_, d, fill=255): d.rectangle([e * s, e * s, (N - e) * s, (N - e) * s], outline=fill, width=int(w_ * s))
    e0, e1 = 26, 90                      # the band (px from the edge)
    db.rectangle([e0 * s, e0 * s, (N - e0) * s, (N - e0) * s], fill=255); db.rectangle([e1 * s, e1 * s, (N - e1) * s, (N - e1) * s], fill=0)
    rect(10, 9, dg); rect(e0 + 5, 2.2, dg); rect(e1 - 5, 2.2, dg); rect(e1 + 10, 4, dg); rect(e1 + 22, 2.2, dp, LINE)
    m = (e0 + e1) / 2
    for side in range(4):   # the garland along each side, drawn on a strip, then turned into place
        st = Image.new('L', (N * s, int((e1 - e0) * s)), 0); sd = ImageDraw.Draw(st)
        laurel(sd, e1 + 8, N - e1 - 8, (e1 - e0) / 2, s, 1.05)
        st = st.rotate(0, expand=True)
        if side == 0: ig.paste(255, (0, int(e0 * s)), st)
        elif side == 1: ig.paste(255, (0, int((N - e1) * s)), st.transpose(Image.FLIP_TOP_BOTTOM))
        elif side == 2: ig.paste(255, (int(e0 * s), 0), st.transpose(Image.ROTATE_90))
        else: ig.paste(255, (int((N - e1) * s), 0), st.transpose(Image.ROTATE_270))
    for cx, cy in ((m, m), (N - m, m), (m, N - m), (N - m, N - m)):   # corner rosettes
        dg.rectangle([(cx - 30) * s, (cy - 30) * s, (cx + 30) * s, (cy + 30) * s], fill=0)
        for k in range(8): a = k * math.pi / 4; px, py = cx + math.cos(a) * 16, cy + math.sin(a) * 16; dg.ellipse([(px - 9) * s, (py - 9) * s, (px + 9) * s, (py + 9) * s], fill=255)
        dg.ellipse([(cx - 9) * s, (cy - 9) * s, (cx + 9) * s, (cy + 9) * s], fill=0); dg.ellipse([(cx - 5) * s, (cy - 5) * s, (cx + 5) * s, (cy + 5) * s], fill=255)
    pv = down(np.asarray(ip, np.float32)); gm = down(np.asarray(ig, np.float32) / 255); bm = down(np.asarray(ib, np.float32) / 255)
    return porcelain(pv, gm, bm, X, Y, 80, ROI)

# =====================================================================================================
# 唐草蒔絵 (karakusa) — 2026-12-09, in place of 翡翠 (the user: 「翡翠はイマイチ → 蒔絵碁盤を」, after an Edo court board):
# the top a gold 梨子地 (gold flakes in amber lacquer); the faces a ground shaded from black to a deep vermilion-brown (ぼかし) with
# gold flakes, over it a gold scrolling vine (唐草) curling into spirals, broad three-lobed leaves in four metals (gold, pale gold,
# silver, copper), roundels of a 唐花 flower in a ring, and chrysanthemum bursts in fine lines. (No family crest: a generic flower.)
# =====================================================================================================
KG = (232, 192, 112); KP = (226, 214, 170); KS = (196, 196, 190); KC = (206, 128, 74)
def nashiji(X, Y, seed, base, dens, w=W, h=H):
    """gold flakes in lacquer: returns (flake mask 0..1, sparkle)"""
    R = np.random.default_rng(seed); g = R.random((h, w)).astype(np.float32)
    fl = (g < dens).astype(np.float32); fl = np.clip(fl * .6 + blur(fl, .6) * 1.4, 0, 1)
    sp = (g < dens * .08).astype(np.float32)
    return fl, sp
def karakusa_surf():
    N = 2048; X, Y = grid(N, N)
    base = mix(C((196, 138, 64)) * np.ones((N, N, 1), np.float32), C((150, 88, 38)), smooth(.25, .9, f3(X, Y, X * 0, 600, 600, 1, 7, 4)) * .55)
    fl, sp = nashiji(X, Y, 11, base, .16, N, N)
    col = mix(base, C(KG), fl * .3) + sp[..., None] * 26
    # a fine gold border line near the edge
    e = np.minimum(np.minimum(X, N - X), np.minimum(Y, N - Y)); gl = np.clip(np.exp(-((e - 16) / 2.2) ** 2), 0, 1)
    col = mix(col, C((70, 34, 12)), gl * .8)
    return np.clip(col, 0, 255), mmap(.32 - fl * .1, .25 + fl * .5, (fl - .5) * .15)
def karakusa_leg():
    N = 512; X, Y = grid(N, N)
    t = smooth(.35, .75, f3(X, Y, X * 0, 90, 90, 1, 31, 4))
    base = mix(C((22, 12, 8)) * np.ones((N, N, 1), np.float32), C((150, 66, 26)), t)
    fl, sp = nashiji(X, Y, 33, base, .22 + .3 * t, N, N)
    col = mix(base, C(KG), fl * .55) + sp[..., None] * 30
    return np.clip(col, 0, 255), mmap(.3 - fl * .1, .15 + fl * .5, fl * .1)
def trefoil(d, x, y, ang, r, s, fill=255):
    """a broad three-lobed leaf (as on the Edo scroll boards): three rounded lobes and a short stalk"""
    a = math.radians(ang)
    for k, (da, rr, off) in enumerate(((0, .52, .62), (-1.05, .44, .5), (1.05, .44, .5))):
        cx = x + math.cos(a + da) * r * off; cy = y + math.sin(a + da) * r * off; R_ = r * rr
        d.ellipse([(cx - R_) * s, (cy - R_) * s, (cx + R_) * s, (cy + R_) * s], fill=fill)
    d.ellipse([(x - r * .3) * s, (y - r * .3) * s, (x + r * .3) * s, (y + r * .3) * s], fill=fill)
def crest(d, cx, cy, r, kind, s):
    """a family-crest roundel in gold (generic shapes, no one house's crest): a double ring, the motif inside"""
    d.ellipse([(cx - r) * s, (cy - r) * s, (cx + r) * s, (cy + r) * s], fill=255)
    d.ellipse([(cx - r + 7) * s, (cy - r + 7) * s, (cx + r - 7) * s, (cy + r - 7) * s], fill=0)
    d.ellipse([(cx - r + 11) * s, (cy - r + 11) * s, (cx + r - 11) * s, (cy + r - 11) * s], outline=255, width=int(2.4 * s))
    q = r - 17
    if kind == 'hanabishi':   # 花菱: four notched lozenge petals
        for k in range(4):
            a = k * math.pi / 2; ux, uy = math.cos(a), math.sin(a); nx, ny = -uy, ux
            P = [(cx + ux * q * .12, cy + uy * q * .12), (cx + ux * q * .5 + nx * q * .36, cy + uy * q * .5 + ny * q * .36),
                 (cx + ux * q * .95 + nx * q * .1, cy + uy * q * .95 + ny * q * .1), (cx + ux * q * .78, cy + uy * q * .78),
                 (cx + ux * q * .95 - nx * q * .1, cy + uy * q * .95 - ny * q * .1), (cx + ux * q * .5 - nx * q * .36, cy + uy * q * .5 - ny * q * .36)]
            d.polygon([(x * s, y * s) for x, y in P], fill=255)
            d.line([((cx + ux * q * .2) * s, (cy + uy * q * .2) * s), ((cx + ux * q * .7) * s, (cy + uy * q * .7) * s)], fill=0, width=int(2 * s))
    elif kind == 'umebachi':   # 梅鉢: five round petals round a ringed heart
        for k in range(5):
            a = k * 2 * math.pi / 5 - math.pi / 2; px, py = cx + math.cos(a) * q * .58, cy + math.sin(a) * q * .58; rr = q * .38
            d.ellipse([(px - rr) * s, (py - rr) * s, (px + rr) * s, (py + rr) * s], fill=255)
        rr = q * .3; d.ellipse([(cx - rr) * s, (cy - rr) * s, (cx + rr) * s, (cy + rr) * s], fill=0)
        rr = q * .2; d.ellipse([(cx - rr) * s, (cy - rr) * s, (cx + rr) * s, (cy + rr) * s], fill=255)
    elif kind == 'tomoe':   # 三つ巴: three commas chasing each other
        for k in range(3):
            a0 = k * 2 * math.pi / 3; P = []
            for t in np.linspace(0, 1, 40):   # the tail: a spiral arc from the head outwards round the ring
                a = a0 + t * 2.1; rr = q * (.3 + .62 * t); w_ = q * .34 * (1 - t) ** 1.2
                P.append((cx + math.cos(a) * (rr + w_ * .5), cy + math.sin(a) * (rr + w_ * .5)))
            for t in np.linspace(1, 0, 40):
                a = a0 + t * 2.1; rr = q * (.3 + .62 * t); w_ = q * .34 * (1 - t) ** 1.2
                P.append((cx + math.cos(a) * (rr - w_ * .5), cy + math.sin(a) * (rr - w_ * .5)))
            d.polygon([(x * s, y * s) for x, y in P], fill=255)
            hx, hy = cx + math.cos(a0) * q * .36, cy + math.sin(a0) * q * .36; rr = q * .26
            d.ellipse([(hx - rr) * s, (hy - rr) * s, (hx + rr) * s, (hy + rr) * s], fill=255)
    else:   # 唐花: four rounded petals with a notch, a round heart
        for k in range(4):
            a = k * math.pi / 2 + math.pi / 4; px, py = cx + math.cos(a) * q * .4, cy + math.sin(a) * q * .4; rr = q * .4
            d.ellipse([(px - rr) * s, (py - rr) * s, (px + rr) * s, (py + rr) * s], fill=255)
            nx, ny = cx + math.cos(a) * q * .78, cy + math.sin(a) * q * .78; rr = q * .12
            d.ellipse([(nx - rr) * s, (ny - rr) * s, (nx + rr) * s, (ny + rr) * s], fill=0)
        rr = q * .24; d.ellipse([(cx - rr) * s, (cy - rr) * s, (cx + rr) * s, (cy + rr) * s], fill=0)
        rr = q * .14; d.ellipse([(cx - rr) * s, (cy - rr) * s, (cx + rr) * s, (cy + rr) * s], fill=255)
def mum(dA, dB, cx, cy, r, s, R):
    """a chrysanthemum seen from the front: a ring of long round-tipped petals in one metal, a shorter ring in another, a small heart"""
    n = 28
    for ring, d, rr, w_ in ((0, dA, r, 10.5), (1, dB, r * .64, 9)):
        for k in range(n):
            a = (k + ring * .5) / n * 2 * math.pi
            x1, y1 = cx + math.cos(a) * r * .2, cy + math.sin(a) * r * .2; x2, y2 = cx + math.cos(a) * (rr - w_ / 2), cy + math.sin(a) * (rr - w_ / 2)
            d.line([(x1 * s, y1 * s), (x2 * s, y2 * s)], fill=255, width=int(w_ * s))
            d.ellipse([(x2 - w_ / 2) * s, (y2 - w_ / 2) * s, (x2 + w_ / 2) * s, (y2 + w_ / 2) * s], fill=255)
            if ring == 0:   # a dark hairline down each outer petal so they read as petals, not a disc
                d.line([((cx + math.cos(a) * r * .7) * s, (cy + math.sin(a) * r * .7) * s), (x2 * s, y2 * s)], fill=0, width=max(1, int(1.2 * s)))
    rr = r * .2; dA.ellipse([(cx - rr) * s, (cy - rr) * s, (cx + rr) * s, (cy + rr) * s], fill=255)
    for k in range(9): a = k / 9 * 2 * math.pi; px, py = cx + math.cos(a) * rr * .55, cy + math.sin(a) * rr * .55; dA.ellipse([(px - 2.4) * s, (py - 2.4) * s, (px + 2.4) * s, (py + 2.4) * s], fill=0)
def karakusa_side(face):
    """v3 (the user: 「家紋なども交えてオリジナルくらいの密度の高さを」): crests and chrysanthemums set all over the face (two
       staggered rows), two vines weaving round them, and every gap filled with smaller scrolls curling off the vines, each with its
       leaves (gold, pale gold, silver, copper), as densely as on the Edo boards"""
    X, Y = grid(W, H)
    t = smooth(.36, .74, f3(X, Y, X * 0, 420, 170, 1, 700 + face, 4))      # ぼかし: black ↔ vermilion-brown clouds
    base = mix(C((16, 9, 6)) * np.ones((H, W, 1), np.float32), C((124, 48, 18)), t)
    fl, sp = nashiji(X, Y, 710 + face, base, .025 + .1 * t)
    col = mix(base, C(KG) * (1 + (np.random.default_rng(720 + face).random((H, W)).astype(np.float32)[..., None] - .5) * .3), fl * .6) + sp[..., None] * 36
    metal = .1 + fl * .55; rough = .25 - fl * .05; hgt = fl * .05
    R = np.random.default_rng(730 + face)
    ims = {k: Image.new('L', (W * SS, H * SS), 0) for k in ('g', 'p', 's', 'c')}; D = {k: ImageDraw.Draw(v) for k, v in ims.items()}; s = SS
    Q = 4; occ = Image.new('L', (W // Q, H // Q), 0); O = ImageDraw.Draw(occ)   # what is taken, at ¼ size, for placing the scrolls
    def take_line(pts, w_): O.line([(x / s / Q, y / s / Q) for x, y in pts], fill=255, width=max(1, int(w_ / Q + 1)))
    def take_disc(x, y, r): O.ellipse([(x - r) / Q, (y - r) / Q, (x + r) / Q, (y + r) / Q], fill=255)
    # medallions: crests on the middle line (in the eyes of the two vines), chrysanthemums above and below where the vines cross
    per = 820.0; ph = face * 205.0; mid = H / 2; A = H * .2
    wav = [lambda x: mid + A * math.sin((x + ph) / per * 2 * math.pi), lambda x: mid - A * math.sin((x + ph) / per * 2 * math.pi)]
    kinds = ['tomoe', 'hanabishi', 'umebachi', 'karahana']; meds = []
    for k in range(-1, 5):
        for half in (0, .5):
            xe = k * per + per * (.25 + half) - ph + (per * .0)   # an eye of the lattice (the vines farthest apart)
            xe = k * per + per * half - ph + per * .25
            xc = xe + per * .25                                    # a crossing
            meds.append(('crest', xe, mid, 74, kinds[(k * 2 + int(half * 2) + face) % 4]))
            meds.append(('mum', xc, mid + (-1 if (k + int(half * 2)) % 2 else 1) * H * .3, 80, None))
    for kind, x, y, r, kk in meds:
        if -r * 1.2 < x < W + r * 1.2: take_disc(x, y, r + 10)
    # the two vines, each broken where it passes a medallion
    for wv in wav:
        pts = [(x * s, wv(x) * s) for x in np.linspace(-60, W + 60, 900)]
        D['g'].line(pts, fill=255, width=int(6 * s), joint='curve'); take_line(pts, 6)
    def leafy(x, y, ang, size, tone=None):
        if 14 < y < H - 14 and -20 < x < W + 20:
            trefoil(D[tone or R.choice(['g', 'g', 'g', 'g', 'p', 'p', 's', 's', 'c'])], x, y, ang, size, s); take_disc(x, y, size * .8)
    # scrolls: again and again, the emptiest point gets a spiral that springs from the nearest stroke (it passes through that point,
    # so the branch leaves the stroke curling, never as a straight stalk)
    stroke = Image.new('L', occ.size, 0); SD = ImageDraw.Draw(stroke)
    for wv in wav: SD.line([(x / Q, wv(x) / Q) for x in np.linspace(-60, W + 60, 400)], fill=255, width=2)
    for it in range(400):
        a_ = np.asarray(occ) > 0; a_[:4, :] = True; a_[-4:, :] = True
        dist = ndimage.distance_transform_edt(~a_)[:, 4:-4]
        y0_, x0_ = np.unravel_index(np.argmax(dist), dist.shape); x0_ += 4; dm = dist.max() * Q
        if dm < 24: break
        _, (iy, ix) = ndimage.distance_transform_edt(~(np.asarray(stroke) > 0), return_indices=True)
        cx, cy = x0_ * Q + Q / 2, y0_ * Q + Q / 2; px, py = ix[y0_, x0_] * Q + Q / 2, iy[y0_, x0_] * Q + Q / 2   # the nearest stroke
        L = math.hypot(cx - px, cy - py); rs = min(L, dm * 1.1, 78)
        if L > rs: cx, cy = px + (cx - px) * rs / L, py + (cy - py) * rs / L
        a0 = math.atan2(py - cy, px - cx); sg = 1 if R.random() < .5 else -1
        turns = 1.3 + R.random() * .3; pts = []
        for u in np.linspace(0, 1, 110):
            ang = a0 + sg * u * 2 * math.pi * turns; rr = rs * (1 - u) ** 1.15 + 3
            pts.append(((cx + math.cos(ang) * rr) * s, (cy + math.sin(ang) * rr) * s))
        w_ = 4.6 if rs > 40 else 3.4
        D['g'].line(pts, fill=255, width=int(w_ * s), joint='curve'); take_line(pts, w_ + 8); take_disc(cx, cy, rs * .75)
        SD.line([(x / s / Q, y / s / Q) for x, y in pts[:70]], fill=255, width=1)
        n = 2 + int(rs / 24)
        for j in range(n):   # leaves along the outside of the scroll's first turn, alternating sides
            u = .12 + .42 * j / n; ang = a0 + sg * u * 2 * math.pi * turns; rr = rs * (1 - u) ** 1.15 + 3; side = 1 if j % 2 == 0 else -1
            sz = R.uniform(15, 20) * (1.2 if rs > 40 else 1); off = (sz + 3) * side
            leafy(cx + math.cos(ang) * (rr + off), cy + math.sin(ang) * (rr + off), math.degrees(ang) + (0 if side > 0 else 180), sz)
    # the medallions over everything (their ground cleared)
    for kind, x, y, r, kk in meds:
        if not (-r * 1.2 < x < W + r * 1.2): continue
        for dd in D.values(): dd.ellipse([(x - r - 6) * s, (y - r - 6) * s, (x + r + 6) * s, (y + r + 6) * s], fill=0)
        if kind == 'crest': crest(D['g'], x, y, r, kk, s)
        else:
            a_, b_ = ('s', 'g') if R.random() < .5 else ('g', 'p'); mum(D[a_], D[b_], x, y, r, s, R)
    for y_ in (8, H - 8): D['g'].line([(0, y_ * s), (W * s, y_ * s)], fill=255, width=int(4 * s))   # gold fillets top and bottom
    M = {k: down(np.asarray(v, np.float32) / 255) for k, v in ims.items()}
    allm = np.clip(sum(M.values()), 0, 1)
    hh = blur(allm, 1.6) * 6 + blur(allm, .7) * 2
    lam = np.clip(shade(hh, 1.0), 0, 1.3)
    pw = powder(740 + face)
    for k, c_ in (('g', KG), ('p', KP), ('s', KS), ('c', KC)):
        mk = M[k]
        mc = C(c_) * (.62 + .48 * lam)[..., None] * (1 + (pw[..., None] - .5) * .22)
        col = mix(col, mc, mk); metal = metal * (1 - mk) + .85 * mk; rough = rough * (1 - mk) + .3 * mk
    kuk = np.clip(blur(allm, 1.2) - allm, 0, 1) * 1.2; col = col * (1 - np.clip(kuk, 0, .6)[..., None])   # くくり: a dark hairline
    hgt = hgt + allm * .55
    return np.clip(col, 0, 255), mmap(rough, metal, hgt)

SIDES = {'zen': zen_side, 'blue': blue_side, 'karakusa': karakusa_side}
if __name__ == '__main__':
    names = [a for a in sys.argv[1:] if not a.startswith('-')] or list(SIDES)
    faces = [int(a[2:]) for a in sys.argv[1:] if a.startswith('-f')] or [0, 1, 2, 3]
    for nme in names:
        if nme in ('karakusa', 'blue') and '-nosurf' not in sys.argv:
            c, m = (karakusa_surf if nme == 'karakusa' else blue_surf)(); put('surf-' + nme, c, m)
        if nme == 'karakusa' and '-nosurf' not in sys.argv: c, m = karakusa_leg(); put('leg-karakusa', c, m)
        for f in faces:
            c, m = SIDES[nme](f); put('side-%s-%d' % (nme, f), c, m)
