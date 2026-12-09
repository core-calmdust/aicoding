# The go boards' fine sides (2026-12-09, the user: 「枯山水をテーマに極めて美しい超高級盤へ」「青花も陶器をイメージして美しく」
# 「竹は廃止 → 翡翠」): writes images/atlas/goban3d/side-<look>-<0..3>(.webp, -m.webp) and, for jade, surf-jade.
#   python3 atlas/tools/goban-lux.py [zen|blue|jade …]        (numpy, scipy, Pillow; then python3 atlas/tools/mobile-tex.py)
# Each face is its own picture (front +z = 0, right = 1, back = 2, left = 3), 2048 × 616 (the board's face is 1 : .3).
#   zen  枯山水蒔絵: black 呂色 lacquer; silver raked sand (straight lines, rings round each island), gold rocks on green-gold
#        moss islands (高蒔絵), a row of 雨落ち pebbles at the foot. Fifteen stones over the four faces (5+2 · 3 · 2 · 3),
#        like Ryōan-ji: you never see them all at once.
#   blue 青花: Ming-style cobalt on a soft blue-white glaze: 雷文 band, 纏枝蓮 (scrolling lotus) in outline and wash with
#        heaped dark specks, 蓮弁 (lotus-petal panels) at the foot.
#   jade 翡翠: the top a pale green jade slab (the gold grid is drawn in goban.js); the faces carved deep green jade:
#        raised key fret, a band of 如意雲 cloud scrolls, gilt lines between.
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
# 枯山水 (zen)
# =====================================================================================================
LAC = (17, 15, 14)
GOLD = (222, 184, 104); GOLD_D = (120, 84, 34); SILV = (206, 208, 212); MOSS = (138, 146, 88); MOSS_D = (60, 72, 40)
# rock groups per face: (centre x, centre y in the field, [(dx, dy, rx, ry, angle°, seed) …]) — 5+2 · 3 · 2 · 3 = 15
ZEN = [
    [(560, 300, [(-60, -6, 84, 54, -8, 1), (78, -22, 48, 36, 12, 2), (150, 26, 30, 22, -20, 3), (-186, 34, 32, 23, 5, 4), (20, 66, 24, 17, 0, 5)]),
     (1520, 330, [(0, 0, 64, 42, 10, 6), (82, 18, 30, 22, -15, 7)])],
    [(1050, 290, [(-40, 0, 78, 50, 6, 8), (60, -16, 44, 32, -10, 9), (22, 52, 24, 17, 20, 10)])],
    [(760, 320, [(0, 0, 70, 46, -6, 11), (-92, 20, 34, 24, 14, 12)])],
    [(1300, 300, [(30, 0, 84, 52, 4, 13), (-80, 24, 40, 28, -12, 14), (120, 34, 22, 16, 8, 15)])],
]
ZK = 1.3                  # the rock groups drawn this much larger than listed
FT, FB = 44, 540          # the raked field between these rows; below it the pebble band
def rock_height(X, Y, cx, cy, rx, ry, ang, seed):
    a = math.radians(ang); dx, dy = X - cx, Y - cy
    u = (dx * math.cos(a) + dy * math.sin(a)) / rx; v = (-dx * math.sin(a) + dy * math.cos(a)) / ry
    th = np.arctan2(v, u); rr = np.sqrt(u * u + v * v)
    # an irregular outline (a few lobes) and faceted top (stepped noise)
    edge = 1 + .12 * np.sin(th * 3 + seed) + .07 * np.sin(th * 5 + seed * 2.3) + .05 * np.sin(th * 7 + seed * .7)
    q = rr / edge
    hgt = np.sqrt(np.clip(1 - q * q, 0, 1)) ** .8
    fac = f3(X, Y, X * 0, rx * .55, ry * .55, 1, 100 + seed, 3)
    hgt = hgt * (.75 + .5 * fac)
    return hgt * (q < 1), q
def zen_side(face):
    X, Y = grid(W, H)
    # 呂色: a deep, very slightly warm black with a soft depth
    col = C(LAC) * (1 + (f3(X, Y, X * 0, 600, 300, 1, 3 + face, 4)[..., None] - .5) * .22)
    rough = np.full((H, W), .1, np.float32); metal = np.zeros((H, W), np.float32); hgt = np.zeros((H, W), np.float32)
    # rocks and islands
    rockH = np.zeros((H, W), np.float32); rockM = np.zeros((H, W), np.float32); isl = np.full((H, W), -1, np.float32)
    for gx, gy, rocks in ZEN[face]:
        for dx, dy, rx, ry, an, sd in rocks:
            dx, dy, rx, ry = dx * ZK, dy * ZK, rx * ZK, ry * ZK
            h_, q = rock_height(X, Y, gx + dx, gy + dy, rx, ry, an, sd)
            rockH = np.maximum(rockH, h_); rockM = np.maximum(rockM, smooth(1.0, .9, q))
            # the moss island: a softer, larger blob round each rock
            dd = np.sqrt(((X - gx - dx) / (rx * 1.55 + 18)) ** 2 + ((Y - gy - dy - ry * .18) / (ry * 1.5 + 16)) ** 2)
            isl = np.maximum(isl, 1 - dd)
    isl = isl + (f3(X, Y, X * 0, 26, 26, 1, 40 + face, 4) - .5) * .32
    islM = smooth(-.02, .02, isl)
    # raking: rings round each island (distance outside it), straight lines elsewhere
    dist = ndimage.distance_transform_edt(blur(islM, 7) < .35).astype(np.float32)
    SP_ = 19.0; RING = SP_ * 4 + .1
    ph_ring = dist / SP_; ph_str = (Y - FT) / SP_
    ring = dist < RING
    ph = np.where(ring, ph_ring, ph_str)
    wob = (f3(X, Y, X * 0, 220, 220, 1, 50 + face, 3) - .5) * .25   # a hand-raked line is never perfectly even
    tine = np.cos((ph + wob * (1 - ring) - .45 * ring) * 2 * math.pi)
    line = smooth(.72, .97, tine)
    field = (Y > FT + 4) & (Y < FB - 4)
    line = line * field * (1 - islM)
    # where rings meet the straight lines, the outermost ring is drawn whole (a clean boundary)
    seam = np.exp(-((dist - RING) / 1.4) ** 2) * field * 0
    lineS = np.clip(line, 0, 1) * (.78 + powder(60 + face) * .3)
    col = mix(col, C(SILV), np.clip(lineS * .7, 0, 1))
    metal += lineS * .55; rough = rough * (1 - lineS) + .38 * lineS; hgt += lineS * .08
    # moss: green-gold powder, denser (brighter) inside, a raised rim of the 高蒔絵
    mp = powder(70 + face, s=.8); mt = f3(X, Y, X * 0, 14, 14, 1, 80 + face, 3)
    inner = smooth(.0, .09, isl)
    mc = mix(C(MOSS_D) * np.ones((H, W, 1), np.float32), C(MOSS) * (1 + (mp[..., None] - .5) * .5), np.clip(.35 + inner * .5 + (mt - .5) * .6, 0, 1))
    mc *= (1 + (mp[..., None] - .5) * .35)
    col = mix(col, mc, islM * .97)
    metal = metal * (1 - islM) + .45 * islM; rough = rough * (1 - islM) + .5 * islM
    hgt += islM * (.18 + mt * .08)
    # rocks: raised gold, shaded, with a fine engraved line round each facet (毛彫) and a dark ring of lacquer (くくり)
    H2 = blur(rockH, 1.2) * 46
    lam = np.clip(shade(H2, 1.0), 0, 1)
    face_noise = f3(X, Y, X * 0, 18, 18, 1, 90 + face, 3)
    tone = np.zeros((H, W), np.float32)   # each rock its own metal: gold, a paler 青金, a deeper 赤金
    rid = 0
    for gx, gy, rocks in ZEN[face]:
        for dx, dy, rx, ry, an, sd in rocks:
            dx, dy, rx, ry = dx * ZK, dy * ZK, rx * ZK, ry * ZK
            h_, q = rock_height(X, Y, gx + dx, gy + dy, rx, ry, an, sd); tone = np.where(h_ > 0, (sd % 3) / 2, tone)
    tone = blur(tone, 1)
    hi = mix(C(GOLD) * np.ones((H, W, 1), np.float32), C((214, 206, 150)), np.clip(1 - np.abs(tone - .5) * 2, 0, 1) * .7)
    hi = mix(hi, C((228, 160, 92)), np.clip(tone * 2 - 1, 0, 1) * .55)
    lo = C(GOLD_D) * .8
    t_ = np.clip(lam * 1.3 - .25 + (face_noise - .5) * .3, 0, 1) ** 1.2
    rc = mix(lo * np.ones((H, W, 1), np.float32), hi, t_) + (np.clip(lam - .92, 0, 1) * 600)[..., None] * C((1, .95, .8))
    rc = rc * (1 + (powder(95 + face, s=.5)[..., None] - .5) * .18)
    # the 毛彫 lines: contours of the faceted height
    ctr = np.abs(np.sin(H2 / 46 * math.pi * 3.2)); kebori = (1 - smooth(.0, .12, ctr)) * smooth(.08, .3, rockH) * .55
    rc = rc * (1 - kebori[..., None] * .55)
    kuk = np.clip(blur((rockH > 0).astype(np.float32), 1.6) - (rockH > .02), 0, 1) * 1.6   # a thin dark outline
    rm = smooth(.0, .06, rockH)
    col = mix(col, rc, rm); col = col * (1 - np.clip(kuk, 0, .85)[..., None])
    metal = metal * (1 - rm) + .7 * rm; rough = rough * (1 - rm) + (.28 + kebori * .3) * rm
    hgt = hgt * (1 - rm) + (.3 + rockH * .7) * rm
    # gold hairlines framing the field, and the band of 雨落ち pebbles at the foot
    def hair(y, w_):
        m_ = np.exp(-((Y - y) / w_) ** 2); return m_
    gl = hair(FT - 10, 1.4) + hair(FB + 6, 1.4) + hair(H - 22, 1.2) + hair(18, 1.0)
    gl = np.clip(gl, 0, 1)
    col = mix(col, C(GOLD) * (1 + (powder(99 + face)[..., None] - .5) * .2), gl); metal = np.maximum(metal, gl); rough = rough * (1 - gl) + .3 * gl; hgt += gl * .12
    # pebbles: two staggered rows of small rounded stones in silver-grey, each shaded
    R = np.random.default_rng(200 + face); pH = np.zeros((H, W), np.float32)
    py0, py1 = FB + 14, H - 32
    for row in range(3):
        x = -10.0 + row * 7
        cy = py0 + (py1 - py0) * (.18 + .32 * row)
        while x < W + 20:
            rx = R.uniform(8, 12); ry = rx * R.uniform(.6, .8); cx_ = x + rx; cy_ = cy + R.uniform(-3, 3)
            x0, x1 = int(max(0, cx_ - rx - 2)), int(min(W, cx_ + rx + 3)); y0, y1 = int(max(0, cy_ - ry - 2)), int(min(H, cy_ + ry + 3))
            if x1 > x0:
                xx, yy = X[y0:y1, x0:x1], Y[y0:y1, x0:x1]; a = R.uniform(-.4, .4)
                u = ((xx - cx_) * math.cos(a) + (yy - cy_) * math.sin(a)) / rx; v = (-(xx - cx_) * math.sin(a) + (yy - cy_) * math.cos(a)) / ry
                q = np.clip(1 - u * u - v * v, 0, 1); pH[y0:y1, x0:x1] = np.maximum(pH[y0:y1, x0:x1], np.sqrt(q))
            x += rx * 2 + R.uniform(2, 5)
    pm = smooth(0, .15, pH); pl = np.clip(shade(blur(pH, .8) * 9), 0, 1)
    ptone = blur((np.random.default_rng(400 + face).random((H, W)) > .5).astype(np.float32), 6)
    pc = C((36, 36, 40)) + C((120, 122, 128)) * (pl[..., None] ** 2.2) * (.7 + ptone[..., None] * .5) + powder(300 + face)[..., None] * 10
    col = mix(col, pc, pm); metal = metal * (1 - pm) + .75 * pm; rough = rough * (1 - pm) + .42 * pm; hgt = hgt * (1 - pm) + pH * .35 * pm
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
def blue_side(face):
    X, Y = grid(W, H)
    col = C(GLAZE) * (1 + (f3(X, Y, X * 0, 300, 300, 1, 5 + face, 3)[..., None] - .5) * .025)
    col = col + C((-6, -3, 2)) * smooth(.4, .8, f3(X, Y, X * 0, 500, 200, 1, 9 + face, 3))[..., None]   # the glaze pools a touch bluer
    T0, T1 = 64, 470            # the main band (lotus scroll)
    P0 = 492                    # the lotus-petal band below it
    im = Image.new('L', (W * SS, H * SS), 0); d = ImageDraw.Draw(im); s = SS
    # the lotus scroll: a main stem waving across, a blossom in every loop, leaves and tendrils on the stem
    R = np.random.default_rng(10 + face); per = 1024.0; ph0 = face * 256.0; mid = (T0 + T1) / 2; A = (T1 - T0) * .2
    stem = lambda x: mid + A * math.sin((x + ph0) / per * 2 * math.pi)
    d.line([(x * s, stem(x) * s) for x in np.linspace(-40, W + 40, 600)], fill=LINE, width=int(4.6 * s), joint='curve')
    blos = []
    for k in range(-1, 4):
        for half, sg in ((0, -1), (.5, 1)):
            x0 = k * per + per * .25 - ph0 + half * per   # a crest (sg −1: the blossom hangs below) or a trough (above)
            y0 = stem(x0); bx = x0 + per * .2; by = mid - sg * A * .05 + sg * 10
            br = [(xx * s, (y0 + (by - y0) * math.sin((xx - x0) / (bx - x0) * math.pi / 2) - sg * 26 * math.sin((xx - x0) / (bx - x0) * math.pi)) * s) for xx in np.linspace(x0, bx, 30)]
            d.line(br, fill=LINE, width=int(3.4 * s), joint='curve')
            for t, la, Lk in ((.0, -160 + sg * 30, 1), (.28, 20 - sg * 55, .9), (.42, 200 + sg * 50, 1.1), (.7, -30 + sg * 70, .85), (.86, 160 - sg * 60, .8)):
                lx = x0 - per * .1 + per * .5 * t; ly = stem(lx)
                leaf(d, lx, ly, la + R.uniform(-10, 10), R.uniform(96, 124) * Lk, R.uniform(24, 30) * Lk, s, R.integers(2, 4))
            tx = x0 + per * .36; ty = stem(tx)
            d.line([(tx * s, ty * s), ((tx + 16) * s, (ty + sg * 26) * s)], fill=LINE, width=int(2.4 * s))
            spiral(d, tx + 30, ty + sg * 36, 18, 1.4, math.pi, sg, s, 2.4)
            blos.append((bx, by))
    for bx, by in blos: lotus(d, bx, by + 30, 104, s)   # the blossoms over the leaves
    # clear outside the main band, then the borders
    d.rectangle([0, 0, W * s, (T0 + 3) * s], fill=0); d.rectangle([0, (T1 - 3) * s, W * s, H * s], fill=0)
    for y, w_ in [(14, 6), (24, 2.2), (T0 - 10, 2.2), (T0, 5), (T1, 5), (T1 + 10, 2.2), (H - 14, 6), (H - 24, 2.2)]:
        d.line([(0, y * s), (W * s, y * s)], fill=LINE, width=int(w_ * s))
    u = 36.0; y0, y1 = 29, T0 - 15   # 雷文 (key fret)
    for i in range(int(W / u) + 1):
        x = i * u
        P = [(x + 3, y1), (x + 3, y0 + 3), (x + u - 6, y0 + 3), (x + u - 6, y1 - 4), (x + 11, y1 - 4), (x + 11, y0 + 10), (x + u - 14, y0 + 10), (x + u - 14, y1 - 10)]
        d.line([(a * s, b * s) for a, b in P], fill=LINE, width=int(2.4 * s), joint='curve')
    # 蓮弁: lotus-petal panels at the foot, washed in cobalt, a flame (如意頭) left white in each
    pw = 2048 / 14; top = T1 + 22; bot = H - 30
    for i in range(16):
        cx = (i - .5) * pw + (face * 37) % pw
        def arch(inset):
            l, rgt = cx - pw * .45 + inset, cx + pw * .45 - inset; tt = top + inset * 1.1; hh = (bot - tt) * .62
            return [(rgt * s, bot * s)] + [((cx + (rgt - cx) * math.cos(a)) * s, (tt + hh - hh * math.sin(a) ** .8) * s) for a in np.linspace(0, math.pi, 30)] + [(l * s, bot * s)]
        A0 = arch(0); d.polygon(A0, fill=LINE); A1 = arch(5); d.polygon(A1, fill=0); A2 = arch(10); d.polygon(A2, fill=WASH); d.line(A2 + [A2[0]], fill=LINE, width=int(2 * s))
        # the white flame: a ruyi head on a stalk
        for sg in (-1, 1): spiral(d, cx + sg * 11, top + 42, 11, 1.0, math.pi / 2 - sg * math.pi / 2, sg, s, 5, fill=0)
        d.polygon([((cx - 8) * s, (top + 50) * s), ((cx + 8) * s, (top + 50) * s), (cx * s, (top + 70) * s)], fill=0)
        d.line([(cx * s, (top + 60) * s), (cx * s, (bot - 12) * s)], fill=0, width=int(4 * s))
    pv = down(np.asarray(im, np.float32))
    om = smooth(170, 250, pv); wm = np.clip(pv / WASH, 0, 1) * (1 - om)
    mott = f3(X, Y, X * 0, 22, 22, 1, 20 + face, 4)
    near = blur(om, 4)   # the painter's wash is deeper towards the outline
    wk = np.clip(wm * (.42 + near * .5 + (mott - .5) * .45), 0, 1)
    spk = (np.random.default_rng(30 + face).random((H, W)) > .9988).astype(np.float32); spk = np.clip(blur(spk, 1.0) * 8, 0, 1) * smooth(.4, .7, blur(om, 1.5) * 2)
    ok = np.clip(om * (.82 + (mott - .5) * .35), 0, 1)
    bleed = np.clip(blur(om, 1.8) - om, 0, 1) * .3   # the cobalt runs a little under the glaze
    col = mix(col, C(COB_W), np.clip(wk + bleed * .6, 0, 1))
    col = mix(col, C(COB_D), ok)
    col = mix(col, C((10, 16, 60)), spk * .7)
    op = f3(X, Y, X * 0, 5, 5, 1, 40 + face, 2)   # the glaze: a soft orange-peel, very glossy
    return np.clip(col, 0, 255), mmap(np.full((H, W), .05, np.float32), np.zeros((H, W), np.float32), (op - .5) * .25 - ok * .04)

def blue_surf():
    """the top: a soft blue-white glaze; round the playing field (left plain for the grid) a double ring, a band of 雷文, a double ring"""
    N = 2048; X, Y = grid(N, N)
    col = C(GLAZE) * (1 + (f3(X, Y, X * 0, 400, 400, 1, 3, 4)[..., None] - .5) * .025)
    col = col + C((-5, -2, 2)) * smooth(.45, .8, f3(X, Y, X * 0, 700, 700, 1, 4, 3))[..., None]
    im = Image.new('L', (N * SS, N * SS), 0); d = ImageDraw.Draw(im); s = SS
    def ring(e, w_):
        d.rectangle([e * N * s, e * N * s, (1 - e) * N * s, (1 - e) * N * s], outline=LINE, width=int(w_ * s))
    for e, w_ in ((.007, 9), (.0135, 3), (.049, 3), (.0555, 8)): ring(e, w_)
    # the key fret along each side between .018 and .045, one unit every ~33 px, the corners squared off
    a0, a1 = .018 * N, .0445 * N; L0, L1 = a1 + 2, N - a1 - 2; n = int((L1 - L0) / 33); u = (L1 - L0) / n
    for side in range(4):
        for i in range(n):
            x = L0 + i * u
            P = [(x + 3, a1), (x + 3, a0 + 3), (x + u - 5, a0 + 3), (x + u - 5, a1 - 4), (x + 10, a1 - 4), (x + 10, a0 + 10), (x + u - 12, a0 + 10), (x + u - 12, a1 - 10)]
            for k in range(side):   # rotate 90° about the centre
                P = [(N - y, x_) for x_, y in P]
            d.line([(px * s, py * s) for px, py in P], fill=LINE, width=int(2.6 * s), joint='curve')
    for cx, cy in ((a0, a0), (N - a1, a0), (a0, N - a1), (N - a1, N - a1)):   # a square rosette in each corner
        w_ = a1 - a0
        d.rectangle([(cx + 3) * s, (cy + 3) * s, (cx + w_ - 3) * s, (cy + w_ - 3) * s], outline=LINE, width=int(2.6 * s))
        d.rectangle([(cx + 11) * s, (cy + 11) * s, (cx + w_ - 11) * s, (cy + w_ - 11) * s], fill=WASH, outline=LINE, width=int(2 * s))
    pv = down(np.asarray(im, np.float32)); om = smooth(170, 250, pv); wm = np.clip(pv / WASH, 0, 1) * (1 - om)
    mott = f3(X, Y, X * 0, 22, 22, 1, 21, 4)
    ok = np.clip(om * (.84 + (mott - .5) * .3), 0, 1); bleed = np.clip(blur(om, 1.8) - om, 0, 1) * .3
    col = mix(col, C(COB_W), np.clip(wm * .7 + bleed * .6, 0, 1)); col = mix(col, C(COB_D), ok)
    op = f3(X, Y, X * 0, 5, 5, 1, 41, 2)
    return np.clip(col, 0, 255), mmap(np.full((N, N), .06, np.float32), np.zeros((N, N), np.float32), (op - .5) * .2)

# =====================================================================================================
# 翡翠 (jade)
# =====================================================================================================
def jade_col(X, Y, seed, pale):
    Z = np.zeros_like(X)
    q = f3(X, Y, Z, 1.3, 1.3, 1.3, seed, 5); r = f3(X + q * 1.4, Y - q, Z, .8, .9, .8, seed + 7, 5)
    if pale:   # the top: a pale, glassy green, soft clouds of richer green flowing through it, milky drifts, fine veins
        A = np.array([200, 226, 200], np.float32); B = np.array([128, 192, 146], np.float32); E = np.array([70, 160, 106], np.float32); V = np.array([88, 150, 108], np.float32)
        ka, ke, kv = .75, .35, .12
    else:      # the faces: a deep, glowing emerald
        A = np.array([70, 156, 106], np.float32); B = np.array([16, 88, 54], np.float32); E = np.array([4, 58, 34], np.float32); V = np.array([150, 214, 176], np.float32)
        ka, ke, kv = .8, .45, .3
    t = smooth(.2, .85, r + (q - .5) * .6) * ka; col = A * (1 - t[..., None]) + B * t[..., None]
    em = smooth(.55, .85, f3(X + q, Y, Z, 1.1, 1.6, 1.1, seed + 31, 5)) * ke; col = col * (1 - em[..., None]) + E * em[..., None]
    milk = smooth(.58, .86, f3(X, Y + q, Z, .7, 1.4, .7, seed + 13, 5)) * .35
    col = col * (1 - milk[..., None]) + np.array([236, 244, 232], np.float32) * milk[..., None]
    v = np.abs(np.sin((f3(X, Y, Z, 2.2, 2.2, 2.2, seed + 19, 4) * 7 + q * 3) * math.pi)); vein = (1 - smooth(0, .035, v)) * smooth(.45, .7, f3(X, Y, Z, 1.2, 1.2, 1.2, seed + 23, 3)) * kv
    col = col * (1 - vein[..., None]) + V * vein[..., None]
    col *= (1 + (n3(X, Y, Z, .01, .01, .01, seed + 17) - .5) * .05)[..., None]   # the fine crystals
    sp = smooth(.88, .97, n3(X, Y, Z, .007, .007, .007, seed + 29)); col += (sp * 12)[..., None] * np.array([.8, 1, .85], np.float32)
    return col
def jade_surf():
    N = 2048; X, Y = grid(N, N); X /= 512; Y /= 512
    col = jade_col(X, Y, 3, True)
    # a fine gilt double line round the edge
    Xp, Yp = X * 512, Y * 512; e = np.minimum(np.minimum(Xp, N - Xp), np.minimum(Yp, N - Yp))
    gl = np.exp(-((e - 18) / 2.4) ** 2) + np.exp(-((e - 34) / 1.3) ** 2)
    col = mix(col, C((212, 172, 92)), np.clip(gl, 0, 1))
    rough = np.full((N, N), .07, np.float32) + (f3(X, Y, X * 0, .3, .3, 1, 9, 3) - .5) * .04
    rough = rough * (1 - np.clip(gl, 0, 1)) + .3 * np.clip(gl, 0, 1)
    return np.clip(col, 0, 255), mmap(rough, np.clip(gl, 0, 1), np.clip(gl, 0, 1) * .3)
def ruyi(d, cx, cy, r, s, w):
    """a 如意雲: three lobes (a heart-like head) each curling into a spiral, a pointed tail below"""
    for ox, oy, rr, a0, sg in ((0, -r * .55, r * .55, math.pi * .5, 1), (-r * .62, 0, r * .45, 0, -1), (r * .62, 0, r * .45, math.pi, 1)):
        pts = [((cx + ox + math.cos(a0 + sg * t * 1.75 * 2 * math.pi) * rr * (1 - t * .8)) * s, (cy + oy + math.sin(a0 + sg * t * 1.75 * 2 * math.pi) * rr * (1 - t * .8)) * s) for t in np.linspace(0, 1, 48)]
        d.line(pts, fill=255, width=int(w * s), joint='curve')
    d.line([((cx - r * .62) * s, (cy + r * .45) * s), (cx * s, (cy + r * 1.05) * s), ((cx + r * .62) * s, (cy + r * .45) * s)], fill=255, width=int(w * s), joint='curve')
def jade_side(face):
    X, Y = grid(W, H)
    col = jade_col(X / 512, Y / 512 + face * 3.1, 50 + face * 11, False)
    def draw(d, s):
        # raised fillets (border lines)
        for y, w_ in [(22, 7), (96, 7), (H - 96, 7), (H - 22, 7)]:
            d.line([(0, y * s), (W * s, y * s)], fill=255, width=int(w_ * s))
        # key fret in the upper and lower bands
        u = 56.0
        for (y0, y1) in ((34, 84), (H - 84, H - 34)):
            for i in range(int(W / u) + 2):
                x = i * u - (face * 13) % u
                P = [(x, y1), (x, y0), (x + u - 8, y0), (x + u - 8, y1 - 9), (x + 14, y1 - 9), (x + 14, y0 + 13), (x + u - 24, y0 + 13), (x + u - 24, y1 - 22)]
                d.line([(a * s, b * s) for a, b in P], fill=255, width=int(6 * s), joint='curve')
        # the main band: a cloud band (雲帯) — large 如意雲 heads at alternating heights, each trailing a flowing tail of
        # three parallel strokes, linked by an S scroll that curls up at both ends
        n = 6; pw = W / n; mid = H / 2
        for i in range(-1, n + 1):
            cx = (i + .5) * pw - (face * 97) % pw; fl = 1 if i % 2 == 0 else -1; cy = mid - fl * 34
            for k in range(3):   # the tail, behind the head
                o = (k - 1) * 17
                pts = [((cx - 70 - 150 * t) * s, (cy + 30 + o + fl * 40 * math.sin(t * math.pi) - t * 10 * fl) * s) for t in np.linspace(0, 1, 30)]
                d.line(pts, fill=255, width=int((8 - k * 1.5) * s), joint='curve')
            ruyi(d, cx, cy, 70, s, 11)
            # linking S scroll from this head to the next one's tail
            x0, x1 = cx + 64, cx + pw - 230; y0, y1 = cy + 20, mid + fl * 34 + 46
            pts = [((x0 + (x1 - x0) * t) * s, (y0 + (y1 - y0) * (3 * t * t - 2 * t ** 3)) * s) for t in np.linspace(0, 1, 30)]
            d.line(pts, fill=255, width=int(9 * s), joint='curve')
            spiral(d, x1 + 4, y1 + fl * 22, 22, 1.25, -math.pi / 2 * fl, fl, s, 8)
            spiral(d, x0 + 30, y0 - fl * 50, 16, 1.1, math.pi / 2, -fl, s, 7)
    m = mask(draw)
    # the carving: the raised design (m) is polished, the ground cut back, rounded off and a little matte; a soft shadow in the hollows
    h = blur(m, 2.2) * 1.0 + blur(m, .9) * .6
    lam = shade(h * 26, 1.0)
    ao = np.clip(blur(m, 7) * .9 - m, 0, 1)
    col = col * (1 - (1 - m)[..., None] * .28) * (1 - ao[..., None] * .4)        # the ground is lower: darker
    col = col * (.72 + .5 * np.clip(lam, 0, 1.2))[..., None]
    col += (np.clip(lam - .9, 0, 1) * m * 160)[..., None] * np.array([.85, 1, .9], np.float32)   # the polish catches the light on the ridges
    # gilt lines just inside the fillets (the 金線 of a court piece)
    gl = sum(np.exp(-((Y - y) / 1.3) ** 2) for y in (8, 108, H - 108, H - 8))
    gl = np.clip(gl, 0, 1); col = mix(col, C((214, 174, 92)), gl)
    rough = .09 + (1 - m) * .2; rough = rough * (1 - gl) + .3 * gl
    return np.clip(col, 0, 255), mmap(rough, gl, (m - .5) * .9 + gl * .2)

SIDES = {'zen': zen_side, 'blue': blue_side, 'jade': jade_side}
if __name__ == '__main__':
    names = [a for a in sys.argv[1:] if not a.startswith('-')] or list(SIDES)
    faces = [int(a[2:]) for a in sys.argv[1:] if a.startswith('-f')] or [0, 1, 2, 3]
    for nme in names:
        if nme in ('jade', 'blue') and '-nosurf' not in sys.argv:
            c, m = (jade_surf if nme == 'jade' else blue_surf)(); put('surf-' + nme, c, m)
        for f in faces:
            c, m = SIDES[nme](f); put('side-%s-%d' % (nme, f), c, m)
