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
def blue_side(face):
    X, Y = grid(W, H)
    col = C(GLAZE) * (1 + (f3(X, Y, X * 0, 300, 300, 1, 5 + face, 3)[..., None] - .5) * .025)
    col = col + C((-6, -3, 2)) * smooth(.4, .8, f3(X, Y, X * 0, 500, 200, 1, 9 + face, 3))[..., None]   # the glaze pools a touch bluer
    T0, T1 = 64, 470            # the main band (lotus scroll)
    P0 = 492                    # the lotus-petal band below it
    im = Image.new('L', (W * SS, H * SS), 0); d = ImageDraw.Draw(im); s = SS
    # the main band (v2, the user: もっと積極的な絵柄で): a big lotus scroll left white on a deep cobalt ground (the reverse of
    # the usual — 白抜き, as on the boldest Yuan pieces), blossoms nearly the band's height, broad leaves, the stems as white ribbons
    im2 = Image.new('L', (W * SS, H * SS), 0); d2 = ImageDraw.Draw(im2)
    R = np.random.default_rng(10 + face); per = 1024.0; ph0 = face * 256.0; mid = (T0 + T1) / 2; A = (T1 - T0) * .24
    stem = lambda x: mid + A * math.sin((x + ph0) / per * 2 * math.pi)
    def ribbon(pts, w_):   # a white stem with a dark outline
        d2.line(pts, fill=LINE, width=int((w_ + 5) * s), joint='curve'); d2.line(pts, fill=WASH, width=int(w_ * s), joint='curve')
    ribbon([(x * s, stem(x) * s) for x in np.linspace(-40, W + 40, 600)], 9)
    blos = []
    for k in range(-1, 4):
        for half, sg in ((0, -1), (.5, 1)):
            x0 = k * per + per * .25 - ph0 + half * per
            y0 = stem(x0); bx = x0 + per * .2; by = mid - sg * A * .1 + sg * 8
            br = [(xx * s, (y0 + (by - y0) * math.sin((xx - x0) / (bx - x0) * math.pi / 2) - sg * 34 * math.sin((xx - x0) / (bx - x0) * math.pi)) * s) for xx in np.linspace(x0, bx, 30)]
            ribbon(br, 6)
            for t, la, Lk in ((.0, -160 + sg * 30, 1), (.3, 20 - sg * 55, .95), (.44, 200 + sg * 50, 1.1), (.72, -30 + sg * 70, .9), (.9, 160 - sg * 60, .85)):
                lx = x0 - per * .1 + per * .5 * t; ly = stem(lx)
                leaf(d2, lx, ly, la + R.uniform(-10, 10), R.uniform(130, 160) * Lk, R.uniform(34, 42) * Lk, s, R.integers(2, 4))
            tx = x0 + per * .38; ty = stem(tx)
            d2.line([(tx * s, ty * s), ((tx + 20) * s, (ty + sg * 30) * s)], fill=WASH, width=int(4 * s))
            spiral(d2, tx + 36, ty + sg * 44, 24, 1.4, math.pi, sg, s, 4, fill=WASH)
            blos.append((bx, by))
    for bx, by in blos: lotus(d2, bx, by + 44, 150, s)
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
    # the main band: cobalt ground, the scroll white with a pale wash towards its outlines, the outlines a deep blue
    pv2 = down(np.asarray(im2, np.float32)); o2 = smooth(170, 250, pv2); f2 = np.clip(pv2 / WASH, 0, 1) * (1 - o2)
    band = smooth(T0 + 2, T0 + 5, Y) * (1 - smooth(T1 - 5, T1 - 2, Y))
    m2 = f3(X, Y, X * 0, 40, 40, 1, 60 + face, 4); m3 = f3(X, Y, X * 0, 9, 9, 1, 65 + face, 3)
    ground = mix(C((40, 66, 160)) * np.ones((H, W, 1), np.float32), C((16, 28, 98)), np.clip(.35 + (m2 - .5) * 1.4 + (m3 - .5) * .4, 0, 1))
    gspk = (np.random.default_rng(70 + face).random((H, W)) > .9975).astype(np.float32); ground = mix(ground, C((8, 12, 52)), np.clip(blur(gspk, 1.2) * 7, 0, 1) * .7)   # heaped specks
    near2 = blur(o2, 5)
    white = mix(C(GLAZE) * np.ones((H, W, 1), np.float32), C((150, 172, 222)), np.clip(near2 * .8 + (m3 - .5) * .25, 0, .75))
    bc = mix(ground, white, f2); bc = mix(bc, C((14, 24, 86)), o2)
    bc = mix(bc, C((60, 86, 170)), np.clip(blur(o2, 1.4) - o2, 0, 1) * (1 - f2) * .5)
    col = mix(col, bc, band); ok = np.maximum(ok * (1 - band), (o2 + (1 - f2) * .3) * band)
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
def karakusa_side(face):
    X, Y = grid(W, H)
    t = smooth(.36, .74, f3(X, Y, X * 0, 420, 170, 1, 700 + face, 4))      # ぼかし: black ↔ vermilion-brown clouds
    base = mix(C((16, 9, 6)) * np.ones((H, W, 1), np.float32), C((124, 48, 18)), t)
    fl, sp = nashiji(X, Y, 710 + face, base, .025 + .1 * t)
    col = mix(base, C(KG) * (1 + (np.random.default_rng(720 + face).random((H, W)).astype(np.float32)[..., None] - .5) * .3), fl * .6) + sp[..., None] * 36
    metal = .1 + fl * .55; rough = .25 - fl * .05; hgt = fl * .05
    R = np.random.default_rng(730 + face)
    ims = {k: Image.new('L', (W * SS, H * SS), 0) for k in ('g', 'p', 's', 'c')}; D = {k: ImageDraw.Draw(v) for k, v in ims.items()}; s = SS
    # the vine: one wave across the face; in every hollow of it a branch springs off and curls into a big spiral
    # (crest → the spiral sits under it, trough → over it), the spirals nearly the face's height
    per = 900.0; A = H * .3; ph = face * 225.0; mid = H / 2; rs = 150.0
    wave = lambda x: mid + A * math.sin((x + ph) / per * 2 * math.pi)
    D['g'].line([(x * s, wave(x) * s) for x in np.linspace(-60, W + 60, 900)], fill=255, width=int(7 * s), joint='curve')
    spots = []
    def leafy(x, y, ang, size):
        if 16 < y < H - 16: trefoil(D[R.choice(['g', 'g', 'g', 'p', 's', 'c'])], x, y, ang, size, s)
    for k in range(-2, 5):
        for half in (.25, .75):
            x0 = k * per + half * per - ph; y0 = wave(x0); sg = -1 if half == .25 else 1   # .25: the wave's lowest point (image y down)
            cx, cy = x0, mid + sg * 8; rs = abs(y0 - cy)   # the spiral leaves the stem along it (tangent), no kink
            # from the stem at its turning point into the spiral (outer radius rs, about 1.3 turns, to a curl)
            a0 = math.atan2(y0 - cy, x0 - cx); pts = []
            for u in np.linspace(0, 1, 120):
                ang = a0 + sg * u * 2 * math.pi * 1.3; rr = rs * (1 - u) ** 1.0 + 6
                pts.append(((cx + math.cos(ang) * rr) * s, (cy + math.sin(ang) * rr) * s))
            D['g'].line(pts, fill=255, width=int(5 * s), joint='curve')
            spots.append((cx, cy, sg))
            for j in range(13):   # leaves on both sides of the spiral's turns
                u = .05 + .68 * j / 13; ang0 = a0 + sg * u * 2 * math.pi * 1.3; rr = rs * (1 - u) + 6; side = 1 if j % 2 else -1
                leafy(cx + math.cos(ang0) * (rr + 26 * side), cy + math.sin(ang0) * (rr + 26 * side), math.degrees(ang0) + (0 if side > 0 else 180), R.uniform(22, 30))
            # small scrolls off the stem where it crosses the middle, curling into the corners above and below
            xm = x0 + per / 4; ym = wave(xm)
            for vs in (-1, 1):
                ex, ey = xm + 70 * -sg, ym + vs * 150; cx2, cy2 = ex, ey - vs * 46 * 0 
                br = [((xm + (ex - xm) * t_) * s, (ym + (ey - ym) * (1 - (1 - t_) ** 2)) * s) for t_ in np.linspace(0, 1, 20)]
                a1 = math.atan2(0, 0); pts2 = []
                for u in np.linspace(0, 1, 60):
                    ang = (math.pi if sg > 0 else 0) + vs * sg * u * 2 * math.pi * 1.15; rr = 50 * (1 - u) + 4
                    pts2.append(((ex + (50 if sg > 0 else -50) + math.cos(ang) * rr) * s, (ey + math.sin(ang) * rr) * s))
                D['g'].line(br + pts2, fill=255, width=int(3.6 * s), joint='curve')
                for j in range(5): u = .1 + .15 * j; ang = (math.pi if sg > 0 else 0) + vs * sg * u * 2 * math.pi * 1.15; rr = 50 * (1 - u) + 30; leafy(ex + (50 if sg > 0 else -50) + math.cos(ang) * rr, ey + math.sin(ang) * rr, math.degrees(ang), R.uniform(16, 21))
            for j in range(5):   # and along the stem, with a tendril now and then
                xx = x0 + per * (.06 + .085 * j); yy = wave(xx); side = 1 if j % 2 else -1
                leafy(xx, yy + side * 26, 90 * side, R.uniform(18, 24))
                if j == 2:
                    q = [((xx + 10 + math.cos(v * 6) * 18 * (1 - v)) * s, (yy - side * (14 + 34 * v) + math.sin(v * 6) * 18 * (1 - v)) * s) for v in np.linspace(0, 1, 30)]
                    D['g'].line(q, fill=255, width=int(3 * s), joint='curve')
    # roundels (a 唐花 in a ring) in some of the spiral hearts, chrysanthemum bursts in the others
    for i, (cx, cy, sg) in enumerate(spots):
        if not (-80 < cx < W + 80): continue
        for dd in D.values(): dd.ellipse([(cx - 70) * s, (cy - 70) * s, (cx + 70) * s, (cy + 70) * s], fill=0)   # the medallion's ground kept clear
        if i % 3 == 0:
            r = 60; d = D['g']
            d.ellipse([(cx - r) * s, (cy - r) * s, (cx + r) * s, (cy + r) * s], outline=255, width=int(6 * s))
            d.ellipse([(cx - r + 12) * s, (cy - r + 12) * s, (cx + r - 12) * s, (cy + r - 12) * s], fill=0)
            for k in range(4):   # four rounded petals with a notch, a round heart
                a = k * math.pi / 2 + math.pi / 4; px, py = cx + math.cos(a) * 20, cy + math.sin(a) * 20
                d.ellipse([(px - 19) * s, (py - 19) * s, (px + 19) * s, (py + 19) * s], fill=255)
                nx, ny = cx + math.cos(a) * 38, cy + math.sin(a) * 38; d.ellipse([(nx - 6) * s, (ny - 6) * s, (nx + 6) * s, (ny + 6) * s], fill=0)
            d.ellipse([(cx - 12) * s, (cy - 12) * s, (cx + 12) * s, (cy + 12) * s], fill=0); d.ellipse([(cx - 7) * s, (cy - 7) * s, (cx + 7) * s, (cy + 7) * s], fill=255)
        else:
            tone = 's' if i % 3 == 1 else 'p'; d = D[tone]; r = 66
            d2_ = D['g']; d2_.ellipse([(cx - r - 4) * s, (cy - r - 4) * s, (cx + r + 4) * s, (cy + r + 4) * s], fill=0)
            for k in range(64):   # fine petals radiating from a small heart, two rings
                a = k / 64 * 2 * math.pi + (k % 2) * .03; r1 = r * (.92 if k % 2 else 1)
                d.line([((cx + math.cos(a) * 14) * s, (cy + math.sin(a) * 14) * s), ((cx + math.cos(a) * r1) * s, (cy + math.sin(a) * r1) * s)], fill=255, width=int(2.2 * s))
            d.ellipse([(cx - 13) * s, (cy - 13) * s, (cx + 13) * s, (cy + 13) * s], fill=255)
    # gold fillets top and bottom
    for y_ in (10, H - 10): D['g'].line([(0, y_ * s), (W * s, y_ * s)], fill=255, width=int(4 * s))
    M = {k: down(np.asarray(v, np.float32) / 255) for k, v in ims.items()}
    allm = np.clip(sum(M.values()), 0, 1)
    hh = blur(allm, 1.6) * 6 + blur(allm, .7) * 2
    lam = np.clip(shade(hh, 1.0), 0, 1.3)
    pw = powder(740 + face)
    for k, c_ in (('g', KG), ('p', KP), ('s', KS), ('c', KC)):
        mk = M[k]
        mc = C(c_) * (.62 + .48 * lam)[..., None] * (1 + (pw[..., None] - .5) * .22)
        col = mix(col, mc, mk); metal = metal * (1 - mk) + .85 * mk; rough = rough * (1 - mk) + .3 * mk
    # a hairline of dark lacquer round each raised shape (くくり)
    kuk = np.clip(blur(allm, 1.2) - allm, 0, 1) * 1.2; col = col * (1 - np.clip(kuk, 0, .6)[..., None])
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
