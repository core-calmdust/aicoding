# The six janggi boards' pictures (atlas/tools/janggi-tex.py): top-<look> (the whole plan), side-<look> (the four faces stacked:
# far, right, near, left — atlas/models/janggi.js sweep 'side'), and small parts. Each with a "-m" map (R height, G roughness, B metal).
import math, numpy as np
from PIL import Image, ImageDraw
from jgtex_common import *
from xqtex_field import n3, f3, wood3, perimeter, SP as WSP
from xqtex_wood import wood as wood2
import jgtex_motifs as M

WSP['ginkgo'] = dict(a=(232, 198, 138), b=(204, 160, 96), c=(180, 130, 70), rw=.05, pore=0, fib=.09, streak=0, tone=.14, late=(.66, .95), lc=.42)
WSP['zelkova'] = dict(a=(204, 150, 92), b=(128, 76, 38), c=(84, 46, 22), rw=.12, pore=.5, fib=.1, streak=.03, tone=.08, late=(.5, .86), lc=.46)
WSP['rosewood'] = dict(a=(98, 46, 30), b=(44, 18, 12), c=(22, 8, 6), rw=.045, pore=.3, fib=.18, streak=.4, tone=.18, late=(.7, .95), lc=.45)
SPX = 246   # side pictures: px per unit
def side_pic(sh, e_ro): return perimeter(W, D, e_ro, sh, SPX)
INK = np.array([22, 15, 10], np.float32)

def top_xyz():
    X, Y = coords(); return X, Y, np.zeros_like(X)

# =====================================================================================================
# 1. ginkgo — 銀杏の脚付き盤: one quarter-sawn block of ginkgo (pale, close, satin), the lines brushed in ink, hooks at the
#    soldiers' and cannons' points, a double border, the maker's red seal; tiger legs (호족반) and a cloud apron below
# =====================================================================================================
GK_P = dict(cx=-30, cz=-.6, tx=.002, wob=.25, rwarp=.02)
def ginkgo():
    X, Y, Z = top_xyz(); h, w = X.shape
    col = wood3(X, Y, Z, 'ginkgo', GK_P, 11)
    col *= (1 + (f3(X, Y, Z, .8, 4, .5, 17, 3) - .5) * .06)[..., None]
    rough = np.full((h, w), .46, np.float32); met = np.zeros((h, w), np.float32)
    hgt = (blur(col.mean(-1), 1.0) / 255 - .5) * .05
    L = lines_mask(.024, [(.15, .05), (.235, .014)], grid_segments(True, .06, .2), wobble=.35, seed=3)
    bleed = blur(L, 1.6) * .2
    col = over(col, np.clip(L * .95 + bleed * .25, 0, 1), INK)
    rough = rough * (1 - L) + .28 * L; hgt += blur(L, .8) * .1
    # the maker's seal: a vermilion square, the character left in the wood's colour, pressed slightly unevenly
    sx, sy, ss = W - FR * .5, D - FR * .5, .3
    sq = rect_mask(sx - ss / 2, sy - ss / 2, sx + ss / 2, sy + ss / 2, .02)
    gl = stamp_glyph('棊', 'seal', sx, sy, ss * .72)
    border = sq - rect_mask(sx - ss / 2 + .025, sy - ss / 2 + .025, sx + ss / 2 - .025, sy + ss / 2 - .025)
    ink = np.clip(sq - gl * (1 - border), 0, 1) * (.72 + .28 * smooth(.3, .7, fbm(h, w, 6, 6, 21, 3)))
    col = over(col, ink, (176, 38, 26), .9)
    return {'top-ginkgo': (col, mmap(rough, met, hgt))}
def ginkgo_side():
    X, Y, Z, Ek = side_pic(.46, .05)
    col = wood3(X, Y, Z, 'ginkgo', GK_P, 11, Ek)
    h, w = X.shape
    return {'side-ginkgo': (col, mmap(np.full((h, w), .5, np.float32) + Ek * .1, np.zeros((h, w), np.float32), (blur(col.mean(-1), .8) / 255 - .5) * .12))}
def plain_wood(name, sp, seed, along='y', size=512, rough=.5):
    h = w = size; x = np.arange(w, dtype=np.float32) / w * 1.2; y = np.arange(h, dtype=np.float32) / h * 1.2; Xg, Yg = np.meshgrid(x, y)
    col = wood2(Xg, Yg, np.zeros_like(Xg), sp if sp in ('walnut', 'hongmu', 'box', 'ebony', 'kaya') else 'kaya', dict(cx=.5, cz=-1.4, tz=.04), h, w, seed, along)
    return col
def ginkgo_parts():
    X, Y = np.meshgrid(np.arange(512, dtype=np.float32) / 512 * 1.4, np.arange(512, dtype=np.float32) / 512 * 1.4)
    col = wood3(X * .3, Y, np.zeros_like(X) - .3 + X * .05, 'ginkgo', GK_P, 31) * .97
    return {'wood-ginkgo': (col, mmap(np.full(X.shape, .5, np.float32), np.zeros(X.shape, np.float32), (blur(col.mean(-1), .8) / 255 - .5) * .1))}


# ---------- shared: the side faces drawn one by one (far, right, near, left), each 2048 wide, x along the face 0..L, y down 0..sh ----------
def faces(sh, draw):
    """draw(k, L, hs, p, X, Y) → (col, rough, metal, hgt) for one face; X, Y in units (along, down). Stacked like side_pic"""
    hs = round(sh * SPX); out = []
    for k in range(4):
        L = W if k % 2 == 0 else D; p = Painter(2048, hs, 2048 / L, SPX)
        xs = (np.arange(2048, dtype=np.float32) + .5) / (2048 / L); ys = (np.arange(hs, dtype=np.float32) + .5) / SPX
        Xf, Yf = np.meshgrid(xs, ys); out.append(draw(k, L, hs, p, Xf, Yf))
    return [np.concatenate([o[i] for o in out]) for i in range(4)]
def cells():
    for j in range(9):
        for i in range(8): yield i, j, X0(i), Y0(j)
def in_palace(i, j): return 3 <= i <= 4 and (j <= 1 or j >= 7)
def hsh(*a):
    v = 0
    for x in a: v = (v * 1103515245 + int(x) * 2654435761 + 12345) & 0x7fffffff
    return v

# =====================================================================================================
# 2. hwagak — 華角: the whole top faced with thin plates of ox horn, painted on their backs in cinnabar, saffron, white and
#    green (peonies, lotus, cranes, butterflies, clouds, pomegranates), the plates parted by strips of bone — the strips are the
#    board's lines. A frame of vermilion plates with clouds, taegeuk at the corners, a black-lacquered rim; mirror-bright.
# =====================================================================================================
HG_GROUND = {'ivory': (232, 214, 176), 'red': (184, 58, 38), 'saffron': (222, 164, 58), 'green': (58, 120, 84), 'navy': (40, 58, 104)}
HG_INK = (26, 18, 14)
def horn_streaks(X, Y, seed, ang):
    """horn's fibres: soft wavy striations along a direction per plate (the sheet was pressed flat from a curled horn)"""
    c, s = math.cos(ang), math.sin(ang); u_ = X * c + Y * s; v_ = -X * s + Y * c
    v_ = v_ + (f3(u_, v_, np.zeros_like(u_), .5, .5, 1, seed + 2, 3) - .5) * .12
    return f3(u_, v_, np.zeros_like(u_), .7, .03, 1, seed, 4) * .7 + f3(u_, v_, np.zeros_like(u_), .25, .008, 1, seed + 5, 2) * .3
def hwagak():
    X, Y, Z = top_xyz(); h, w = X.shape; p = Painter()
    # the plates' grounds: the field's cells (checker of ivory and cinnabar/saffron), the palace in green, the margin and frame
    pal = {}
    for i, j, x, y in cells():
        g = 'green' if in_palace(i, j) else ('ivory' if (i + j) % 2 == 0 else ('red' if j % 2 == 0 else 'saffron'))
        pal[i, j] = g; p.rect(x, y, x + u, y + u, HG_GROUND[g])
    m0, m1 = FR, FR + MG        # the margin band: plates one cell long, saffron and ivory by turns
    for i in range(-1, 9):
        for side, (y0, y1) in enumerate(((m0, m1), (D - m1, D - m0))):
            x0 = X0(i) if i >= 0 else m0; x1 = X0(i + 1) if i < 8 else W - m0
            p.rect(x0, y0, x1, y1, HG_GROUND['ivory' if (i + side) % 2 else 'saffron'])
    for j in range(-1, 10):
        for side, (x0, x1) in enumerate(((m0, m1), (W - m1, W - m0))):
            y0 = Y0(j) if j >= 0 else m1; y1 = Y0(j + 1) if j < 9 else D - m1
            if j in (-1, 9): continue
            p.rect(x0, y0, x1, y1, HG_GROUND['ivory' if (j + side) % 2 else 'saffron'])
    p.rect(.07, .07, W - .07, m0, HG_GROUND['red']); p.rect(.07, D - m0, W - .07, D - .07, HG_GROUND['red'])
    p.rect(.07, m0, m0, D - m0, HG_GROUND['red']); p.rect(W - m0, m0, W - .07, D - m0, HG_GROUND['red'])
    # the motifs, painted (outlined in ink as the hwagak painters did)
    C_on = {'ivory': dict(petal=(196, 52, 40), petal2=(226, 120, 80), leaf=(52, 116, 78), heart=(236, 190, 70), body=(248, 244, 232), wing2=(226, 222, 210), cloud=(70, 110, 160), wing=(70, 110, 160), eye=(30, 24, 20)),
            'red': dict(petal=(244, 210, 120), petal2=(250, 240, 214), leaf=(64, 132, 90), heart=(196, 52, 40), body=(248, 244, 232), wing2=(230, 226, 214), cloud=(246, 234, 206), wing=(240, 200, 90), eye=(30, 24, 20)),
            'saffron': dict(petal=(186, 46, 36), petal2=(246, 236, 210), leaf=(46, 108, 72), heart=(250, 236, 200), body=(250, 246, 236), wing2=(232, 228, 216), cloud=(250, 242, 222), wing=(190, 50, 40), eye=(30, 24, 20)),
            'green': dict(petal=(240, 200, 90), petal2=(248, 236, 210), leaf=(30, 80, 56), heart=(190, 50, 40), body=(248, 244, 232), cloud=(246, 238, 214), wing=(240, 200, 90), eye=(30, 24, 20))}
    ground, _ = p.out(); p = Painter()        # the motifs on their own layer (shaded below)
    MOT = ['peony', 'lotus', 'crane', 'butterfly', 'cloud', 'pomegranate']
    def motif(kind, cx, cy, s, g, flip=1):
        C = C_on[g]
        if kind == 'peony': M.peony(p, cx, cy, s, C, HG_INK, .007)
        elif kind == 'lotus': M.lotus(p, cx, cy, s, C, HG_INK, .007)
        elif kind == 'crane': M.crane(p, cx, cy + s * .05, s * 1.05, C, HG_INK, .006, flip, -.25)
        elif kind == 'butterfly': M.butterfly(p, cx, cy, s, C, HG_INK, .006, .3 * flip)
        elif kind == 'cloud': M.cloud(p, cx, cy, s * 1.1, C, HG_INK, .008, flip)
        else: M.pomegranate(p, cx, cy, s, C, HG_INK, .007)
    for i, j, x, y in cells():
        if in_palace(i, j): continue
        k = (i * 5 + j * 3 + (j // 3)) % 6
        motif(MOT[k], x + u / 2, y + u / 2, u * .62, pal[i, j], 1 if (i + j) % 2 else -1)
    for i in range(0, 8):     # the margin's plates: butterflies and small clouds by turns
        for side, yc in enumerate(((m0 + m1) / 2, D - (m0 + m1) / 2)):
            g = 'ivory' if (i + side) % 2 else 'saffron'
            if i % 2: M.butterfly(p, X0(i) + u / 2, yc, MG * .66, C_on[g], HG_INK, .006, .5 if side else -.5)
            else: M.cloud(p, X0(i) + u / 2, yc + .02, MG * .62, C_on[g], HG_INK, .007, 1 if side else -1)
    for j in range(0, 9):
        for side, xc in enumerate(((m0 + m1) / 2, W - (m0 + m1) / 2)):
            g = 'ivory' if (j + side) % 2 else 'saffron'
            if j % 2: M.butterfly(p, xc, Y0(j) + u / 2, MG * .66, C_on[g], HG_INK, .006, 1.57)
            else: M.pomegranate(p, xc, Y0(j) + u / 2, MG * .62, C_on[g], HG_INK, .006)
    # the frame: vermilion plates, a crane flying between ruyi clouds on each, taegeuk on the corners
    fm = (.07 + m0) / 2; fs = m0 - .07
    nX = 6; nY = 7
    for k in range(nX):
        for side, yc in enumerate((fm, D - fm)):
            cx = m0 + (W - 2 * m0) * (k + .5) / nX
            if k % 2 == 0: M.crane(p, cx, yc + .02, fs * .9, C_on['red'], HG_INK, .006, 1 if side else -1, -.15)
            else: M.cloud(p, cx, yc + .04, fs * .82, C_on['red'], HG_INK, .008, 1 if k % 4 == 1 else -1)
    for k in range(nY):
        for side, xc in enumerate((fm, W - fm)):
            cy = m0 + (D - 2 * m0) * (k + .5) / nY
            if k % 2 == 0: M.peony(p, xc, cy, fs * .86, C_on['red'], HG_INK, .007)
            else: M.cloud(p, xc, cy + .02, fs * .82, C_on['red'], HG_INK, .008, 1 if k % 4 == 1 else -1)
    for cx in (fm, W - fm):
        for cy in (fm, D - fm):
            p.rect(cx - fs / 2, cy - fs / 2, cx + fs / 2, cy + fs / 2, (30, 24, 22)); p.disc(cx, cy, fs * .4, (236, 214, 160)); M.taegeuk(p, cx, cy, fs * .34)
            p.ring(cx, cy, fs * .4, .01, HG_INK)
    # the palaces: tone-on-tone gold cloud scrolls in each quarter, under the diagonals
    for jc in (1, 8):
        for qx, qy in ((-1, 0), (1, 0), (0, -1), (0, 1)):
            cx, cy = X0(4) + qx * u * .62, Y0(jc) + qy * u * .62
            M.cloud(p, cx, cy, u * .5, {'cloud': (214, 178, 84, 140)}, (196, 160, 70, 150), .006, 1 if qx + qy > 0 else -1)
    mot, ma = p.out()
    # paint has body: each shape a little darker at its edges, lighter where the brush laid it thick; the brush's strokes show
    inner = np.clip(blur(ma, 2.2) * 1.15, 0, 1)
    shade = (.86 + .2 * inner) * (1 + (f3(X * 3, Y, Z, .05, .015, 1, 49, 3) - .5) * .12)
    paint = ground * (1 - ma[..., None]) + mot * (ma * shade)[..., None]
    # horn over the paint: the plates' amber, their fibres, a little of the paint's brush texture; each plate a touch different
    plate = np.zeros((h, w), np.float32); ang = np.zeros((h, w), np.float32)
    for i, j, x, y in cells():
        sl = (slice(int(y * PY), int((y + u) * PY) + 1), slice(int(x * PX), int((x + u) * PX) + 1))
        plate[sl] = (hsh(i, j, 7) % 1000) / 1000; ang[sl] = (hsh(i, j, 3) % 4) * .8
    fib = horn_streaks(X, Y, 41, .3) * (ang < 1.2) + horn_streaks(X, Y, 43, 1.75) * (ang >= 1.2)
    amber = np.array([1.0, .9, .72], np.float32)
    col = paint * (amber * (.92 + .12 * plate[..., None])) * (.9 + .2 * fib[..., None])
    col *= (1 + (f3(X, Y, Z, .05, .05, 1, 47, 2) - .5) * .06)[..., None]
    clear = smooth(.55, .9, fib) * .22          # where the horn is thinner the paint glows through a little lighter
    col = col * (1 + clear[..., None] * .18)
    # bone strips: the lines (and every joint of the frame), each with a hairline of black lacquer along both edges
    segs = grid_segments(False) + rect_segments(MG)
    segs += [((m0, m0), (W - m0, m0)), ((W - m0, m0), (W - m0, D - m0)), ((W - m0, D - m0), (m0, D - m0)), ((m0, D - m0), (m0, m0))]
    for i in range(0, 9): segs += [((X0(i), m0), (X0(i), m1)), ((X0(i), D - m1), (X0(i), D - m0))]
    for j in range(0, 10): segs += [((m0, Y0(j)), (m1, Y0(j))), ((W - m1, Y0(j)), (W - m0, Y0(j)))]
    for k in range(1, nX): segs += [((m0 + (W - 2 * m0) * k / nX, .07), (m0 + (W - 2 * m0) * k / nX, m0)), ((m0 + (W - 2 * m0) * k / nX, D - m0), (m0 + (W - 2 * m0) * k / nX, D - .07))]
    for k in range(1, nY): segs += [((.07, m0 + (D - 2 * m0) * k / nY), (m0, m0 + (D - 2 * m0) * k / nY)), ((W - m0, m0 + (D - 2 * m0) * k / nY), (W - .07, m0 + (D - 2 * m0) * k / nY))]
    for c in ((.07, .07, m0, m0), (W - m0, .07, W - .07, m0), (.07, D - m0, m0, D - .07), (W - m0, D - m0, W - .07, D - .07)):
        segs += [((c[0], c[3]), (c[2], c[3])), ((c[2], c[1]), (c[2], c[3]))]
    Lb = np.maximum(lines_mask(.034, (), segs), lines_mask(.022, (), mark_segments(.07, .2)))
    Lk = np.clip(np.maximum(lines_mask(.046, (), segs), lines_mask(.032, (), mark_segments(.07, .2))) - Lb, 0, 1)
    bone = np.array([238, 228, 204], np.float32) * (1 + (f3(X, Y, Z, .3, .01, 1, 53, 3) - .5) * .1)[..., None]
    bone *= (1 - smooth(.7, .9, n3(X, Y, Z, .004, .004, 1, 57)) * .25)[..., None]          # bone's pores, a few dark specks
    col = over(col, Lk, (20, 14, 12)); col = over(col, Lb, bone)
    rim = 1 - rect_mask(.07, .07, W - .07, D - .07); col = over(col, rim, (22, 16, 14))
    rough = .1 + fib * .05 + Lb * .12 + Lk * .1
    hgt = Lb * .12 - Lk * .25 + (fib - .5) * .04
    return {'top-hwagak': (col, mmap(rough, np.zeros_like(rough), blur(hgt, .7)))}
def hwagak_side():
    e = .03; r0 = e * math.pi / 2 + .02
    def draw(k, L, hs, p, Xf, Yf):
        y0, y1 = r0 + .035, .3
        n = max(3, round(L / .95))
        for q in range(n):
            x0, x1 = L * q / n, L * (q + 1) / n; g = 'red' if q % 2 == 0 else 'saffron'; p.rect(x0, y0, x1, y1, HG_GROUND[g])
            C = dict(petal=(244, 210, 120) if g == 'red' else (186, 46, 36), petal2=(250, 240, 214), leaf=(64, 132, 90), heart=(196, 52, 40), body=(248, 244, 232), cloud=(246, 234, 206), wing=(240, 200, 90), eye=(30, 24, 20))
            cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
            if (q + k) % 3 == 0: M.crane(p, cx, cy + .01, (y1 - y0) * 1.2, C, HG_INK, .005, 1 if q % 2 else -1, -.1)
            elif (q + k) % 3 == 1: M.cloud(p, cx - .15, cy + .02, (y1 - y0) * .8, C, HG_INK, .006); M.cloud(p, cx + .2, cy, (y1 - y0) * .6, C, HG_INK, .006, -1)
            else: M.peony(p, cx, cy, (y1 - y0) * .9, C, HG_INK, .006)
        paint, a = p.out()
        col = np.zeros(Xf.shape + (3,), np.float32) + np.array([22, 16, 14], np.float32)
        col = col * (1 - a[..., None]) + paint * a[..., None] * np.array([1, .9, .72], np.float32)
        Z = np.zeros_like(Xf) + k * 3
        col *= (.9 + .2 * horn_streaks(Xf, Yf, 61 + k, .2))[..., None]
        segs = [(y0, .03), (y1, .03)]
        Lb = np.zeros_like(Xf); Lk = np.zeros_like(Xf)
        for yy, wd in segs: Lb = np.maximum(Lb, 1 - smooth(wd / 2 - .003, wd / 2 + .003, np.abs(Yf - yy))); Lk = np.maximum(Lk, 1 - smooth(wd / 2 + .003, wd / 2 + .009, np.abs(Yf - yy)))
        for q in range(1, n):
            xx = L * q / n; d = np.abs(Xf - xx) * ((Yf > y0) & (Yf < y1))
            Lb = np.maximum(Lb, (1 - smooth(.012, .018, d)) * ((Yf > y0) & (Yf < y1))); Lk = np.maximum(Lk, (1 - smooth(.018, .024, d)) * ((Yf > y0) & (Yf < y1)))
        Lk = np.clip(Lk - Lb, 0, 1)
        col = over(col, Lk, (20, 14, 12)); col = over(col, Lb, np.array([238, 228, 204], np.float32) * (1 + (f3(Xf, Yf, Z, .3, .01, 1, 53, 3) - .5) * .1)[..., None])
        rough = np.full(Xf.shape, .1, np.float32) + Lb * .1
        return col, rough, np.zeros_like(rough), Lb * .1 - Lk * .2
    col, r, mt, hg = faces(.4, draw)
    return {'side-hwagak': (col, mmap(r, mt, hg))}

# =====================================================================================================
# 3. jogakbo — 조각보: the top dressed in a patchwork of ramie and silk remnants in soft colours (pieced by hand, the seams
#    showing as fine double lines), the lines laid as a navy cord couched down with small stitches; an indigo border with a red
#    piping and 색동 (rainbow-striped) corner patches; the cloth wraps over the rounded edge
# =====================================================================================================
JB_PAL = [(228, 216, 190), (186, 208, 188), (236, 194, 168), (182, 200, 216), (204, 190, 208), (218, 166, 158), (222, 196, 134),
          (160, 176, 188), (204, 222, 200), (240, 226, 178), (214, 200, 176), (232, 212, 206)]
JB_ACC = [(150, 72, 64), (64, 112, 96), (196, 120, 70), (92, 100, 140)]   # a few small deep pieces
JB_INDIGO = (38, 46, 78)
SAEKDONG = [(196, 40, 44), (236, 180, 54), (52, 132, 84), (46, 84, 156), (240, 236, 224), (226, 120, 150), (110, 70, 140)]
def weave(X, Y, pitch, seed, ang=0.0):
    """plain weave: warp and weft threads (pitch units apart), each thread's thickness breathing (slubs)"""
    c, s = math.cos(ang), math.sin(ang); a = X * c + Y * s; b = -X * s + Y * c
    Z0 = np.zeros_like(a)
    sl_a = f3(a * 0 + np.floor(b / pitch), a, Z0, 1, .08, 1, seed, 2); sl_b = f3(b * 0 + np.floor(a / pitch), b, Z0, 1, .08, 1, seed + 3, 2)
    ta = .5 + .5 * np.cos(2 * math.pi * b / pitch); tb = .5 + .5 * np.cos(2 * math.pi * a / pitch)
    over_ = (np.floor(a / pitch) + np.floor(b / pitch)) % 2
    h = np.where(over_ > 0, ta * (.7 + .5 * sl_a), tb * (.7 + .5 * sl_b))
    return h
def jogakbo():
    X, Y, Z = top_xyz(); h, w = X.shape; R = np.random.default_rng(23)
    E = .1; B0, B1 = E, .44                       # the border band (the outer E hides under the round-over)
    p = Painter(); seams = []
    def split(x0, y0, x1, y1, d):
        ww, hh = x1 - x0, y1 - y0
        if d > 6 or (max(ww, hh) < .8 and R.uniform() < .5) or max(ww, hh) < .32:
            small = ww * hh < .09
            c = JB_ACC[R.integers(len(JB_ACC))] if small and R.uniform() < .35 else JB_PAL[R.integers(len(JB_PAL))]; p.rect(x0, y0, x1, y1, c)
            if min(ww, hh) > .22 and R.uniform() < .3:     # a piece halved on its diagonal
                c2 = JB_PAL[R.integers(len(JB_PAL))]
                if R.uniform() < .5: p.poly([(x0, y0), (x1, y0), (x1, y1)], c2); seams.append(((x0, y0), (x1, y1)))
                else: p.poly([(x0, y1), (x1, y1), (x1, y0)], c2); seams.append(((x0, y1), (x1, y0)))
            seams.extend([((x0, y0), (x1, y0)), ((x1, y0), (x1, y1)), ((x1, y1), (x0, y1)), ((x0, y1), (x0, y0))]); return
        if ww > hh * (.8 + R.uniform() * .4):
            t = x0 + ww * R.uniform(.3, .7); split(x0, y0, t, y1, d + 1); split(t, y0, x1, y1, d + 1)
        else:
            t = y0 + hh * R.uniform(.3, .7); split(x0, y0, x1, t, d + 1); split(x0, t, x1, y1, d + 1)
    split(B1, B1, W - B1, D - B1, 0)
    patch, _ = p.out()
    # each patch's cloth: ramie's open weave (lighter where the light comes through), a slight tone wander per patch
    wv = weave(X, Y, .022, 5)
    col = patch * (.94 + .09 * wv[..., None]) * (1 + (f3(X, Y, Z, .4, .4, 1, 7, 3) - .5) * .08)[..., None]
    # seams: the turned-in edges (a double layer, a shade darker) and the fine running stitch beside them
    Sm = lines_mask(.026, (), seams, wobble=.3, seed=5); Ss = lines_mask(.006, (), seams)
    col = col * (1 - Sm[..., None] * .12) * (1 - Ss[..., None] * .18)
    hgt = (wv - .5) * .5 + Sm * .25
    # the border: indigo cloth, a red piping along its inner edge, 색동 patches on the corners
    band = 1 - rect_mask(B1, B1, W - B1, D - B1)
    ind = np.array(JB_INDIGO, np.float32) * (.82 + .3 * weave(X, Y, .016, 9)[..., None]) * (1 + (f3(X, Y, Z, .6, .6, 1, 13, 3) - .5) * .12)[..., None]
    col = over(col, band, ind)
    q = Painter()
    for cx, cy, fx, fy in ((B0, B0, 1, 1), (W - B0, B0, -1, 1), (B0, D - B0, 1, -1), (W - B0, D - B0, -1, -1)):
        S_ = B1 - B0 + .04
        for k in range(7, 0, -1):
            t = S_ * 2 * k / 7
            q.poly([(cx, cy), (cx + fx * min(t, S_), cy), (cx + fx * min(t, S_), cy + fy * max(0, t - S_)), (cx + fx * max(0, t - S_), cy + fy * min(t, S_)), (cx, cy + fy * min(t, S_))], SAEKDONG[(k - 1) % 7])
        q.rect(min(cx, cx + fx * S_), min(cy, cy + fy * S_), max(cx, cx + fx * S_), max(cy, cy + fy * S_), (0, 0, 0, 0)) if False else None
    sk, ska = q.out()
    sk = sk * (.84 + .24 * weave(X, Y, .014, 17, .785)[..., None])
    col = col * (1 - ska[..., None]) + sk * ska[..., None]
    cs = [((B0 + B1 - B0 + .04, B0), (B0 + B1 - B0 + .04, B1 + .04))]
    pip = lines_mask(.026, (), [((B1, B1), (W - B1, B1)), ((W - B1, B1), (W - B1, D - B1)), ((W - B1, D - B1), (B1, D - B1)), ((B1, D - B1), (B1, B1))])
    pipsh = .75 + .25 * np.sin((X + Y) / .012 * math.pi)
    col = over(col, pip, np.array([178, 36, 40], np.float32) * pipsh[..., None])
    hgt = hgt * (1 - pip) + pip * (.6 + .2 * pipsh)
    # the lines: a navy cord (two plies twisted: diagonal light bands), tacked down every so often with a pale stitch across it
    def cord(segs, lw):
        Lc = lines_mask(lw, (), segs); return Lc
    H_ = [s_ for s_ in grid_segments() if abs(s_[0][1] - s_[1][1]) < 1e-6]; V_ = [s_ for s_ in grid_segments() if abs(s_[0][0] - s_[1][0]) < 1e-6]
    G_ = [s_ for s_ in grid_segments() if s_ not in H_ and s_ not in V_]
    MK = mark_segments(.07, .2); MH = [s_ for s_ in MK if abs(s_[0][1] - s_[1][1]) < 1e-6]; MV = [s_ for s_ in MK if s_ not in MH]
    Lh = np.maximum(cord(H_, .03), cord(MH, .02)); Lv = np.maximum(cord(V_, .03), cord(MV, .02)); Lg = cord(G_, .03)
    tw = lambda a: .62 + .38 * (.5 + .5 * np.sin(a / .02 * 2 * math.pi))
    cshade = np.maximum.reduce([Lh * tw(X + Y * 2), Lv * tw(Y + X * 2), Lg * tw(X * 2.2 - Y)])
    Lall = np.clip(Lh + Lv + Lg, 0, 1)
    rnd = blur(Lall, 1.4); rnd = rnd / (rnd.max() + 1e-6)
    navy = np.array([24, 30, 62], np.float32) * (.7 + .6 * cshade[..., None]) * (.8 + .35 * rnd[..., None])
    col = col * (1 - blur(Lall, 2.5)[..., None] * .22)          # the cord's shadow on the cloth
    col = over(col, Lall, navy)
    tack = np.zeros((h, w), np.float32)
    tk = lambda a: 1 - smooth(.0018, .0042, np.abs((a % .15) - .075))
    tack = np.maximum.reduce([Lh * tk(X), Lv * tk(Y), Lg * tk(X)])
    col = over(col, tack, (150, 156, 176), .8)
    hgt = hgt * (1 - Lall) + Lall * (.6 + .6 * rnd) * (.8 + .2 * cshade) + tack * .2
    rough = np.full((h, w), .86, np.float32) - Lall * .2
    return {'top-jogakbo': (col, mmap(rough, np.zeros_like(rough), np.clip(hgt * .9 - .3, -1, 1)))}
def jogakbo_side():
    def draw(k, L, hs, p, Xf, Yf):
        ind = np.array(JB_INDIGO, np.float32) * (.82 + .3 * weave(Xf, Yf, .016, 9 + k)[..., None]) * (1 + (f3(Xf, Yf, np.zeros_like(Xf) + k, .6, .6, 1, 13, 3) - .5) * .12)[..., None]
        pip = 1 - smooth(.012, .018, np.abs(Yf - .02))
        sh = .75 + .25 * np.sin((Xf * 1.3 + Yf) / .012 * math.pi)
        col = over(ind, pip, np.array([178, 36, 40], np.float32) * sh[..., None])
        hgt = (weave(Xf, Yf, .016, 9 + k) - .5) * .4 + pip * .5
        return col, np.full(Xf.shape, .86, np.float32), np.zeros_like(Xf), hgt
    col, r, mt, hg = faces(.42, draw)
    return {'side-jogakbo': (col, mmap(r, mt, hg))}
def wood_part(name, sp, seed, P_=None):
    X, Y = np.meshgrid(np.arange(512, dtype=np.float32) / 512 * 1.4, np.arange(512, dtype=np.float32) / 512 * 1.4)
    col = wood3(X * .3, Y, np.zeros_like(X) - .3 + X * .05, sp, P_ or dict(cx=-1.2, cz=-.8, tx=.01, wob=.4, rwarp=.04), seed)
    return {name: (col, mmap(np.full(X.shape, .45, np.float32), np.zeros(X.shape, np.float32), (blur(col.mean(-1), .8) / 255 - .5) * .12))}
def jogakbo_parts(): return wood_part('wood-walnut', 'walnut', 71)

# =====================================================================================================
# 4. dancheong — 丹青: the board painted like a palace's beams — a field of 뇌록 verdigris, the lines in white edged with
#    black (분선 and 먹선), the palaces in 주토 red; a frame of 머리초: graded bands (휘) of blue and green, ruyi heads on red,
#    lotus rosettes on the corners and the middles of the sides. Mineral paint over wood: matte, the grain just showing through.
# =====================================================================================================
DC = dict(nok=(92, 146, 120), red=(156, 52, 34), ink=(24, 20, 18), white=(236, 230, 214), yellow=(232, 184, 70), orange=(220, 112, 52),
          blue=[(28, 46, 104), (54, 92, 160), (116, 158, 204), (196, 216, 228)], green=[(20, 74, 54), (46, 120, 86), (110, 172, 126), (196, 222, 190)],
          pink=[(170, 40, 52), (210, 92, 96), (236, 164, 156), (246, 222, 210)])
def dc_rosette(p, cx, cy, r):
    """연화: outer ring of blue petals, then green, then the red-to-pink lotus, a yellow heart — each petal edged white and shaded by 휘"""
    for k, (r0, r1, cols, n, wd) in enumerate(((.55, 1.0, DC['blue'], 12, .34), (.35, .78, DC['green'], 10, .4), (.12, .56, DC['pink'], 8, .48))):
        for i in range(n):
            a = (i + .5 * (k % 2)) / n * 2 * math.pi
            x, y = cx + math.cos(a) * r0 * r, cy + math.sin(a) * r0 * r; ln = (r1 - r0) * r
            p.poly(M.petal(x, y, a, ln * 1.08, ln * wd * 1.15), DC['ink'])
            p.poly(M.petal(x, y, a, ln * 1.03, ln * wd * 1.05), DC['white'])
            for j, c in enumerate(cols):
                f = 1 - j * .22; p.poly(M.petal(x, y, a, ln * f, ln * wd * f * .92), c)
    p.disc(cx, cy, r * .2, DC['ink']); p.disc(cx, cy, r * .18, DC['white']); p.disc(cx, cy, r * .16, DC['yellow'])
    for i in range(8):
        a = i / 8 * 2 * math.pi; p.disc(cx + math.cos(a) * r * .1, cy + math.sin(a) * r * .1, r * .028, DC['orange'])
    p.disc(cx, cy, r * .05, DC['red'])
def dc_ruyi(p, cx, cy, s, ang, fill):
    """a ruyi head (여의두): a heart-like trefoil, edged black then white"""
    for k, (c, g) in enumerate(((DC['ink'], 1.18), (DC['white'], 1.08), (fill[0], 1.0), (fill[1], .62), (fill[2], .32))):
        pts = []
        for t in np.linspace(0, 2 * math.pi, 48):
            rr = (.55 + .25 * math.cos(3 * t)) * s * g * (1 if math.cos(t) > -.6 else .9)
            pts.append((rr * math.cos(t), rr * math.sin(t) * .9))
        p.poly(rot(pts, cx, cy, ang), c)
def paint_wood(X, Y, Z, seed):
    """the painted board's wood under its paint: the grain's relief and a slight tone"""
    g = wood3(X, Y, Z, 'kaya', dict(cx=-6, cz=-1, tx=.004, wob=.3, rwarp=.03), seed).mean(-1) / 255
    return g
def dancheong():
    X, Y, Z = top_xyz(); h, w = X.shape; p = Painter(); E = .035
    p.rect(0, 0, W, D, DC['ink'])
    def band(d0, c): p.rect(d0, d0, W - d0, D - d0, c)
    band(.06, DC['white']); band(.072, DC['red'])
    # 휘 on the frame's inner edge: white | blue ramp | white | green ramp | white | ink — then the field
    d = .5
    band(d, DC['white']); d += .014
    for c in DC['blue']: band(d, c); d += .017
    band(d, DC['white']); d += .012
    for c in DC['green'][::-1]: band(d, c); d += .017
    band(d, DC['white']); d += .012
    band(d, DC['ink']); band(d + .014, DC['nok'])
    p.rect(FR + .07, FR + .07, W - FR - .07, D - FR - .07, DC['white']); p.rect(FR + .082, FR + .082, W - FR - .082, D - FR - .082, DC['nok'])
    # the palaces in 주토 red, edged white and ink
    for j0 in (0, 7):
        p.rect(X0(3) - .02, Y0(j0) - .02, X0(5) + .02, Y0(j0 + 2) + .02, DC['ink'])
        p.rect(X0(3), Y0(j0), X0(5), Y0(j0 + 2), DC['red'])
    # the red band: rosettes on the corners and the middles; between them pairs of ruyi heads (one pointing in, one out)
    # strung on a white-edged ink cord, small yellow beads between
    fm = .285; RC = [(fm, fm), (W - fm, fm), (fm, D - fm), (W - fm, D - fm), (W / 2, fm), (W / 2, D - fm), (fm, D / 2), (W - fm, D / 2)]
    for (x0, y0, x1, y1, ang) in ((0, fm, W, fm, math.pi / 2), (0, D - fm, W, D - fm, -math.pi / 2), (fm, 0, fm, D, 0), (W - fm, 0, W - fm, D, math.pi)):
        L = math.hypot(x1 - x0, y1 - y0)
        p.line([(x0, y0), (x1, y1)], .03, DC['white']); p.line([(x0, y0), (x1, y1)], .016, DC['ink'])
        n = int(L / .42)
        for k in range(n):
            t = (k + .5) / n; x, y = x0 + (x1 - x0) * t, y0 + (y1 - y0) * t
            if min((x - cx) ** 2 + (y - cy) ** 2 for cx, cy in RC) < .5 ** 2: continue
            nx, ny = math.cos(ang), math.sin(ang)
            dc_ruyi(p, x + nx * .115, y + ny * .115, .118, ang, DC['blue'] if k % 2 else DC['green'])
            dc_ruyi(p, x - nx * .115, y - ny * .115, .118, ang + math.pi, DC['green'] if k % 2 else DC['blue'])
            tx, ty = (x1 - x0) / L, (y1 - y0) / L
            p.disc(x + tx * .21, y + ty * .21, .034, DC['ink']); p.disc(x + tx * .21, y + ty * .21, .026, DC['yellow']); p.disc(x + tx * .21, y + ty * .21, .01, DC['red'])
    for cx, cy in RC[:4]: dc_rosette(p, cx, cy, .25)
    for cx, cy in RC[4:]: dc_rosette(p, cx, cy, .23)
    paint, _ = p.out()
    # the lines: 분선 white over 먹선 black
    S_ = grid_segments(True, .07, .19); Lk = lines_mask(.04, (), S_); Lw = lines_mask(.02, (), S_)
    col = over(paint, Lk, DC['ink']); col = over(col, Lw, DC['white'])
    # mineral paint: a fine grain of the pigment, brush marks, a little wear on the high grain, the wood's figure showing through
    wd_ = paint_wood(X, Y, Z, 81)
    col *= (1 + (f3(X, Y, Z, .02, .02, 1, 83, 2) - .5) * .1 + (f3(X, Y, Z, .25, .04, 1, 85, 3) - .5) * .06)[..., None]
    col *= (.93 + .14 * smooth(.3, .8, wd_))[..., None]
    wear = smooth(.8, .95, f3(X, Y, Z, .3, .05, 1, 87, 4)) * .12
    col = col * (1 - wear[..., None]) + np.array([150, 110, 70], np.float32) * wear[..., None]
    hgt = (wd_ - .5) * .4 + Lk * .08 + (f3(X, Y, Z, .02, .02, 1, 83, 2) - .5) * .15
    rough = np.full((h, w), .62, np.float32) + wear * .2
    return {'top-dancheong': (col, mmap(rough, np.zeros_like(rough), hgt))}
def dancheong_side():
    def draw(k, L, hs, p, Xf, Yf):
        y = 0.0
        def stripe(t, c):
            nonlocal y; p.rect(0, y, L, y + t, c); y += t
        stripe(.04, DC['ink']); stripe(.012, DC['white'])
        for c in DC['green']: stripe(.016, c)
        stripe(.01, DC['white']); y0 = y; stripe(.2, DC['red']); y1 = y; stripe(.01, DC['white'])
        for c in DC['blue'][::-1]: stripe(.014, c)
        stripe(.2, DC['ink'])
        n = int(L / .3)
        for q in range(n):
            cx = (q + .5) * L / n
            if q % 3 == 1: dc_rosette(p, cx, (y0 + y1) / 2, .085)
            else: dc_ruyi(p, cx, (y0 + y1) / 2, .07, (q % 2) * math.pi, DC['green'] if q % 2 else DC['blue'])
        col, _ = p.out(); Z = np.zeros_like(Xf) + k * 5
        col *= (1 + (f3(Xf, Yf, Z, .02, .02, 1, 83, 2) - .5) * .1)[..., None]
        return col, np.full(Xf.shape, .62, np.float32), np.zeros_like(Xf), (f3(Xf, Yf, Z, .4, .03, 1, 89, 3) - .5) * .3
    col, r, mt, hg = faces(.4, draw)
    return {'side-dancheong': (col, mmap(r, mt, hg))}
def dancheong_parts():
    X, Y = np.meshgrid(np.arange(512, dtype=np.float32) / 512, np.arange(512, dtype=np.float32) / 512)
    Z = np.zeros_like(X); q = f3(X, Y, Z, .2, .2, 1, 91, 4)
    col = np.array([150, 146, 140], np.float32) * (.85 + .3 * q[..., None])
    for sd, c, th in ((93, (40, 38, 38), .8), (95, (210, 204, 196), .78), (97, (120, 96, 84), .84)):
        m = smooth(th, th + .04, n3(X, Y, Z, .008, .008, 1, sd)); col = over(col, m, c, .85)
    return {'stone-granite': (col, mmap(np.full(X.shape, .7, np.float32), np.zeros(X.shape, np.float32), (q - .5) * .6))}

# =====================================================================================================
# 5. celadon — 象嵌青磁: a slab of Goryeo celadon, the lines inlaid in black slip, a white-and-black double border; a band of
#    ruyi heads round the edge; cranes flying among clouds in the margin, some within white-ringed medallions (운학문);
#    a jade-blue glaze thick and glassy, finely crazed; on the sides a band of lotus petals and the unglazed foot
# =====================================================================================================
CL = dict(glaze=(150, 184, 170), deep=(104, 144, 132), white=(222, 228, 210), black=(44, 50, 44), foot=(176, 120, 84))
def crackle_xy(X, Y, cell, seed, wd):
    """crazing: the Voronoi edges of points scattered about cell units apart, lines wd units wide"""
    from scipy.spatial import cKDTree
    R_ = np.random.default_rng(seed); x0, x1, y0, y1 = X.min(), X.max(), Y.min(), Y.max()
    n = int((x1 - x0 + 2 * cell) * (y1 - y0 + 2 * cell) / cell / cell)
    pts = np.stack([R_.uniform(x0 - cell, x1 + cell, n), R_.uniform(y0 - cell, y1 + cell, n)], -1)
    Q = np.stack([X.ravel(), Y.ravel()], -1); d, ix = cKDTree(pts).query(Q, k=2)
    sep = np.linalg.norm(pts[ix[:, 1]] - pts[ix[:, 0]], axis=-1) + 1e-6
    e = ((d[:, 1] ** 2 - d[:, 0] ** 2) / sep).reshape(X.shape)     # twice the true distance to the bisector
    return np.clip(1 - e / wd, 0, 1)
def glaze_field(X, Y, Z, seed):
    q = f3(X, Y, Z, 1.2, 1.2, 1, seed, 4); g = np.array(CL['glaze'], np.float32) * (.95 + .1 * q[..., None])
    g += (f3(X, Y, Z, .3, .3, 1, seed + 3, 3) - .5)[..., None] * np.array([-6, 4, 8], np.float32)
    return g
def celadon():
    X, Y, Z = top_xyz(); h, w = X.shape; p = Painter()
    Wt, Bk = CL['white'], CL['black']
    def rline(pad, wd, c):
        p.line([(pad, pad), (W - pad, pad), (W - pad, D - pad), (pad, D - pad), (pad, pad)], wd, c, caps=False)
    # the ruyi band round the edge: heads in white slip outlined black, pointing in, between a black and a white line
    rline(.14, .016, Bk); rline(.33, .016, Bk); rline(.355, .01, Wt)
    def ruyi(cx, cy, s, ang):
        for c, g in ((Bk, 1.16), (Wt, 1.0)):
            pts = []
            for t in np.linspace(0, 2 * math.pi, 48):
                rr = (.55 + .25 * math.cos(3 * t)) * s * g
                pts.append((rr * math.cos(t) * 1.1, rr * math.sin(t) * .95))
            p.poly(rot(pts, cx, cy, ang), c)
    for (x0, y0, x1, y1, ang) in ((.235, .235, W - .235, .235, math.pi / 2), (.235, D - .235, W - .235, D - .235, -math.pi / 2), (.235, .235, .235, D - .235, 0), (W - .235, .235, W - .235, D - .235, math.pi)):
        L = math.hypot(x1 - x0, y1 - y0); n = int(L / .2)
        for k in range(n + 1):
            t = k / n; ruyi(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, .11, ang)
    # medallions (white ring inside black ring) with a crane inside; cranes and clouds flying free between them
    med = [(.68, .68), (W - .68, .68), (.68, D - .68), (W - .68, D - .68), (W / 2, .68), (W / 2, D - .68)]
    for cx, cy in med:
        p.ring(cx, cy, .28, .016, Bk); p.ring(cx, cy, .255, .02, Wt); p.ring(cx, cy, .232, .007, Bk)
    C = dict(body=Wt, wing2=(206, 214, 196), cloud=Wt, beak=Bk, crown=Bk)
    R = np.random.default_rng(5)
    for k, (cx, cy) in enumerate(med):
        M.crane(p, cx, cy + .03, .42, C, Bk, .006, 1 if k % 2 else -1, -.5 if cy < D / 2 else .3)
    free = []
    for si, yy in enumerate((.68, D - .68)):
        for q, t in enumerate(np.linspace(0, 1, 7)[1:-1]):
            x = .68 + (W - 1.36) * t
            if abs(x - W / 2) > .6: free.append((x, yy, (q + si) % 2))
    for si, xx in enumerate((.68, W - .68)):
        for q, t in enumerate(np.linspace(0, 1, 9)[1:-1]): free.append((xx, .68 + (D - 1.36) * t, (q + si) % 2))
    for k, (cx, cy, kind) in enumerate(free):
        if kind == 0: M.crane(p, cx + R.uniform(-.08, .08), cy + R.uniform(-.06, .06), .36, C, Bk, .005, 1 if R.uniform() < .5 else -1, R.uniform(-.6, .6))
        else:
            M.cloud(p, cx, cy + .04, .36, {'cloud': Wt}, Bk, .006, 1 if k % 4 == 1 else -1)
            M.cloud(p, cx + .16, cy - .13, .2, {'cloud': Wt}, Bk, .005, -1 if k % 4 == 1 else 1)
    slip, sa = p.out()
    # the lines inlaid in black slip; the double border (white outside, black inside)
    Lk = lines_mask(.022, [(.1, .014)], grid_segments(True, .07, .19)); Lw = lines_mask(.02, (), rect_segments(.15))
    G = glaze_field(X, Y, Z, 101)
    body = G * (1 - sa[..., None]) + (slip * .8 + G * .2) * sa[..., None]       # the slips seen through the glaze: tinted green
    body = over(body, Lw, np.array(Wt, np.float32) * .8 + G * .2); body = over(body, Lk, np.array(Bk, np.float32) * .85 + G * .15)
    # the glaze: pooling a shade deeper along the inlaid lines (they sit a hair lower), bubbles, the crazing
    pool = blur(np.clip(Lk + Lw + sa * .5, 0, 1), 3) * .2
    body = body * (1 - pool[..., None]) + np.array(CL['deep'], np.float32) * pool[..., None]
    bub = smooth(.86, .95, n3(X, Y, Z, .006, .006, 1, 103)) * .1
    body = body * (1 + bub[..., None])
    cr = crackle_xy(X, Y, .07, 107, .006) * (.25 + .75 * smooth(.35, .75, f3(X, Y, Z, .8, .8, 1, 109, 3)))
    cr2 = crackle_xy(X, Y, .22, 108, .008) * .8
    cr = np.maximum(cr * .7, cr2)
    body = body * (1 - cr[..., None] * .1)
    rough = np.full((h, w), .06, np.float32) + cr * .1
    hgt = -cr * .25 - pool * .8 + (f3(X, Y, Z, .6, .6, 1, 111, 3) - .5) * .1
    return {'top-celadon': (body, mmap(rough, np.zeros_like(rough), hgt))}
def celadon_side():
    e = .09; r0 = e * math.pi / 2
    def draw(k, L, hs, p, Xf, Yf):
        Wt, Bk = CL['white'], CL['black']; Z = np.zeros_like(Xf) + k * 4
        # lotus petals round the base (연판문), outlined black with a white inner line
        y0, y1 = .16, .29; n = int(L / .16)
        p.line([(0, y0 - .012), (L, y0 - .012)], .01, Bk, caps=False); p.line([(0, y1 + .012), (L, y1 + .012)], .01, Bk, caps=False)
        for q in range(n):
            cx = (q + .5) * L / n; wd = L / n * .46
            def arch(k_):
                ww, hh = wd * k_, (y1 - y0) * k_; yb = y1
                return bez((cx - ww, yb), (cx - ww, yb - hh * .7), (cx - ww * .3, yb - hh * .9), (cx, yb - hh), 14) + bez((cx, yb - hh), (cx + ww * .3, yb - hh * .9), (cx + ww, yb - hh * .7), (cx + ww, yb), 14)
            p.poly(arch(1), Bk); p.poly(arch(.86), Wt); p.poly(arch(.66), (0, 0, 0, 0)); p.line([(cx, y1), (cx, y1 - (y1 - y0) * .45)], .008, Bk)
        slip, sa = p.out()
        G = glaze_field(Xf, Yf, Z, 121 + k)
        col = G * (1 - sa[..., None]) + (slip * .8 + G * .2) * sa[..., None]
        # the glaze thickens as it runs down, stops in a wavering line above the foot; the foot bare, fired orange-brown with sand
        edge = .33 + (f3(Xf, Yf * 0, Z, .15, 1, 1, 125, 3) - .5) * .02
        col = col * (1 - smooth(.2, edge, Yf)[..., None] * .18) + np.array(CL['deep'], np.float32) * (smooth(.2, edge, Yf)[..., None] * .18)
        foot = smooth(edge - .002, edge + .002, Yf)
        fc = np.array(CL['foot'], np.float32) * (.85 + .3 * f3(Xf, Yf, Z, .03, .03, 1, 127, 3)[..., None]) * (1 - smooth(.85, .9, n3(Xf, Yf, Z, .006, .006, 1, 129))[..., None] * .3)
        col = col * (1 - foot[..., None]) + fc * foot[..., None]
        cr = crackle_xy(Xf, Yf, .08, 131 + k, .007) * (1 - foot)
        col = col * (1 - cr[..., None] * .1)
        rough = .06 + cr * .1 + foot * .8
        return col, rough, np.zeros_like(rough), -cr * .2 + foot * (f3(Xf, Yf, Z, .02, .02, 1, 127, 2) - .5) * .6 - foot * .3
    col, r, mt, hg = faces(.4, draw)
    return {'side-celadon': (col, mmap(r, mt, hg))}
def celadon_parts(): return wood_part('wood-rosewood', 'rosewood', 141, dict(cx=-.9, cz=-.7, tx=.01, wob=.3, rwarp=.04))

# =====================================================================================================
# 6. bandaji — 欅と鉄の金具: the board is the lid of a chest of figured zelkova — a centre panel (grain along the files) in a
#    mitred frame whose members run round it, the lines cut in and filled with black lacquer; oiled, the figure deep and warm.
#    Below, the chest: stiles and rails with panels on every face, black iron at the corners, a drawer for the pieces.
# =====================================================================================================
def zelkova_field(X, Y, Z, seed, along, cx=0.0, tz=.05):
    """plain-sawn: the log's axis just under the surface and tilted, so the rings come up as arches (cathedrals) along the grain.
       along 'y' or 'x': which way the grain runs; cx: where across the board the heart lies"""
    P_ = dict(cx=cx, cz=-.2, tx=.006, tz=0, wob=.12, rwarp=.05)
    a, b = (X, Y) if along == 'y' else (Y, X)
    Zw = Z + tz * 3 * (np.sin(b * .55 + seed) + .5 * np.sin(b * 1.3 + seed * 2))      # the log rises and dips under the surface
    return wood3(a, b, Zw, 'zelkova', P_, seed)
def bandaji():
    X, Y, Z = top_xyz(); h, w = X.shape; fw = .5
    pan = zelkova_field(X, Y - 1, Z, 151, 'y', W / 2 + .3, .08)
    hor = zelkova_field(X, Y + 3, Z, 153, 'x', 3.1 + .25, .03); ver = zelkova_field(X + 5, Y, Z, 157, 'y', 5.25, .03)
    dx = np.minimum(X, W - X); dy = np.minimum(Y, D - Y)
    inner = (dx > fw) & (dy > fw); isH = (~inner) & (dy <= dx)
    col = np.where(inner[..., None], pan, np.where(isH[..., None], hor, ver)) * .95
    # the joints: round the panel, and the mitres
    jn = (1 - smooth(.002, .006, np.abs(np.minimum(dx, dy) - fw))) * (np.minimum(dx, dy) < fw + .01)
    jn = np.maximum(jn, (1 - smooth(.002, .006, np.abs(dx - dy))) * (np.minimum(dx, dy) < fw))
    jn = np.maximum(jn, (1 - smooth(.002, .006, np.abs(dx - fw))) * (dy > fw - .01) * (dx < fw + .01))
    col = col * (1 - jn[..., None] * .6)
    # the lines cut in and filled with black lacquer, a border cut round the panel's inside
    L = lines_mask(.024, [(.13, .03)], grid_segments(True, .07, .2))
    col = over(col, L, (18, 12, 8), .96)
    lum = col.mean(-1) / 255
    rough = .34 + (1 - lum) * .1 - L * .1
    hgt = (blur(lum, 1) - .5) * .25 - L * .35 - jn * .4
    return {'top-bandaji': (col, mmap(rough, np.zeros_like(rough), hgt))}
def bandaji_side():
    def draw(k, L, hs, p, Xf, Yf):
        Z = np.zeros_like(Xf) - .2; st = .42; r0 = .025 * math.pi / 2; rt, rb = r0 + .1, .62     # stiles .42 wide; rails to rt / from rb
        hor = zelkova_field(Xf + k * 3, Yf + 7, Z, 161 + k, 'x', 7.3, .03); ver = zelkova_field(Xf + k * 3, Yf, Z, 171 + k, 'y', k * 3 + .2, .03)
        pan = zelkova_field(Xf + k * 5, Yf + 2, Z, 181 + k, 'x', 2.38, .05)
        stile = (Xf < st) | (Xf > L - st); rail = (~stile) & ((Yf < rt) | (Yf > rb))
        col = np.where(stile[..., None], ver, np.where(rail[..., None], hor, pan)) * .93
        # the panels sit a little back: a shadowed groove round each
        n = max(1, round((L - 2 * st) / 3.2)); pw = (L - 2 * st) / n
        jn = np.zeros_like(Xf)
        for q in range(n + 1):
            x = st + q * pw; jn = np.maximum(jn, (1 - smooth(.004, .012, np.abs(Xf - x))) * (Yf > rt - .01) * (Yf < rb + .01))
        jn = np.maximum(jn, (1 - smooth(.004, .012, np.abs(Yf - rt))) * (Xf > st) * (Xf < L - st))
        jn = np.maximum(jn, (1 - smooth(.004, .012, np.abs(Yf - rb))) * (Xf > st) * (Xf < L - st))
        col = col * (1 - jn[..., None] * .55)
        lum = col.mean(-1) / 255
        return col, .36 + (1 - lum) * .1, np.zeros_like(Xf), (blur(lum, 1) - .5) * .25 - jn * .5
    col, r, mt, hg = faces(.8, draw)
    return {'side-bandaji': (col, mmap(r, mt, hg))}
def bandaji_parts():
    X, Y = np.meshgrid(np.arange(512, dtype=np.float32) / 512 * 1.4, np.arange(512, dtype=np.float32) / 512 * 1.4)
    col = zelkova_field(X, Y, np.zeros_like(X), 191, 'x', .7) * .93; lum = col.mean(-1) / 255
    return {'wood-zelkova': (col, mmap(.36 + (1 - lum) * .1, np.zeros(X.shape, np.float32), (blur(lum, .8) - .5) * .2))}

LOOK = {'ginkgo': [ginkgo, ginkgo_side, ginkgo_parts], 'hwagak': [hwagak, hwagak_side], 'jogakbo': [jogakbo, jogakbo_side, jogakbo_parts], 'dancheong': [dancheong, dancheong_side, dancheong_parts], 'celadon': [celadon, celadon_side, celadon_parts], 'bandaji': [bandaji, bandaji_side, bandaji_parts]}
