# The six janggi boards' pictures (atlas/tools/janggi-tex.py): top-<look> (the whole plan), side-<look> (the four faces stacked:
# far, right, near, left — atlas/models/janggi.js sweep 'side'), and small parts. Each with a "-m" map (R height, G roughness, B metal).
import math, numpy as np
from PIL import Image, ImageDraw
from jgtex_common import *
from xqtex_field import n3, f3, wood3, perimeter, SP as WSP
from xqtex_wood import wood as wood2
import jgtex_motifs as M

WSP['ginkgo'] = dict(a=(236, 206, 150), b=(214, 176, 112), c=(190, 146, 86), rw=.032, pore=0, fib=.07, streak=0, tone=.1, late=(.7, .96), lc=.3)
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
    # the plank's slow changes of tone (one log: a warmer heart side, a paler sap side, soft cloudy figure)
    col *= (1 + (f3(X, Y, Z, .8, 4, .5, 17, 3) - .5) * .08 + (X / W - .5) * .05)[..., None]
    col = col * (1 - .06 * smooth(.55, .8, fbm(h, w, 400, 120, 19, 3))[..., None]) + np.array([200, 150, 90], np.float32) * .06 * smooth(.55, .8, fbm(h, w, 400, 120, 19, 3))[..., None]
    rough = np.full((h, w), .42, np.float32) + (fbm(h, w, 30, 4, 23, 2) - .5) * .06; met = np.zeros((h, w), np.float32)
    hgt = (blur(col.mean(-1), 1.0) / 255 - .5) * .04
    # the lines: black lacquer laid on with a brush-knife (as on good boards), thin, a little raised and glossier than the wood
    L = lines_mask(.016, [(.15, .036), (.22, .012)], grid_segments(True, .055, .17), wobble=.2, seed=3)
    col = over(col, np.clip(L * 1.05, 0, 1), INK * (.9 + .2 * fbm(h, w, 8, 8, 29, 2))[..., None])
    rough = rough * (1 - L) + .18 * L; hgt += blur(L, 1.1) * .45
    # the maker's seal: a vermilion square, the character left in the wood's colour, pressed slightly unevenly
    sx, sy, ss = W - FR * .5, D - FR * .5, .26
    sq = rect_mask(sx - ss / 2, sy - ss / 2, sx + ss / 2, sy + ss / 2, .015)
    gl = stamp_glyph('棊', 'seal', sx, sy, ss * .72)
    border = sq - rect_mask(sx - ss / 2 + .02, sy - ss / 2 + .02, sx + ss / 2 - .02, sy + ss / 2 - .02)
    ink = np.clip(sq - gl * (1 - border), 0, 1) * (.62 + .3 * smooth(.3, .7, fbm(h, w, 5, 5, 21, 3)))
    col = over(col, ink, (168, 40, 28), .85)
    return {'top-ginkgo': (col, mmap(rough, met, hgt))}
def ginkgo_side():
    X, Y, Z, Ek = side_pic(.6, .035)
    col = wood3(X, Y, Z, 'ginkgo', GK_P, 11, Ek)
    h, w = X.shape
    return {'side-ginkgo': (col, mmap(np.full((h, w), .46, np.float32) + Ek * .1, np.zeros((h, w), np.float32), (blur(col.mean(-1), .8) / 255 - .5) * .1))}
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
# 4. oseok — 烏石の石盤 (2026-12-12): a slab of Korean black stone (남포오석, the inkstone stone), the top honed and polished to a
#    soft sheen, the lines cut in with a chisel (the cut shows paler and matte), a double border cut round; the sides left with the
#    fine chisel-stippled dress (잔다듬) inside a polished drafted margin; on a low walnut stand.
# =====================================================================================================
def stone_field(h, w, seed, base=(44, 45, 47)):
    q = fbm(h, w, 260, 260, seed, 5); q2 = fbm(h, w, 40, 40, seed + 3, 3)
    col = np.ones((h, w, 3), np.float32) * np.array(base, np.float32) * (.86 + .22 * q + .08 * q2)[..., None]
    cr = smooth(.9, .97, vnoise(h, w, 1.1, 1.1, seed + 7)); col += cr[..., None] * np.array([26, 26, 28], np.float32)   # the stone's fine crystals
    vein = (1 - smooth(.0, .006, np.abs(fbm(h, w, 700, 300, seed + 9, 4) - .5))) * smooth(.55, .7, fbm(h, w, 900, 900, seed + 11, 2)); col += (vein * .35)[..., None] * np.array([30, 30, 28], np.float32)   # a faint quartz thread
    return col
def oseok():
    X, Y, Z = top_xyz(); h, w = X.shape
    col = stone_field(h, w, 401)
    rough = .2 + (fbm(h, w, 120, 120, 405, 3) - .5) * .06; met = np.zeros((h, w), np.float32)
    L = lines_mask(.022, [(.15, .03), (.24, .014)], grid_segments(True, .06, .19))
    # the chisel cut: a V groove — its floor and walls matte and pale grey, a hair of shadow along one wall
    cut = np.clip(L * 1.1, 0, 1); gy, gx = np.gradient(blur(L, 1.2))
    wall = np.clip((gx + gy) * 6, -1, 1)
    gcol = np.array([118, 118, 116], np.float32) * (1 + wall[..., None] * .18) * (.92 + .16 * fbm(h, w, 3, 3, 407, 2))[..., None]
    col = over(col, cut, gcol); rough = rough * (1 - cut) + .72 * cut
    hgt = -blur(L, 1.0) * .6 + (fbm(h, w, 8, 8, 409, 2) - .5) * .02
    return {'top-oseok': (col, mmap(rough, met, hgt))}
def oseok_side():
    def draw(k, L, hs, p, Xf, Yf):
        hh, ww = Xf.shape
        col = stone_field(hh, ww, 411 + k, (52, 53, 55))
        # 잔다듬: the face dressed with a fine point chisel — a field of small pits, paler and matte; a polished band drafted along the top
        pits = smooth(.55, .8, vnoise(hh, ww, 2.2, 2.2, 413 + k)) * .6 + smooth(.6, .85, vnoise(hh, ww, 5, 5, 415 + k)) * .4
        draft = smooth(.075, .06, Yf) + smooth(.33, .345, Yf)
        dressed = 1 - np.clip(draft, 0, 1)
        col = col * (1 + dressed[..., None] * (.28 + pits[..., None] * .22))
        rough = .22 * (1 - dressed) + (.78 - pits * .1) * dressed
        hgt = -pits * .5 * dressed - (1 - smooth(0, .004, np.abs(Yf - .068))) * .3
        return col, rough, np.zeros_like(Xf), hgt
    col, r, mt, hg = faces(.4, draw)
    return {'side-oseok': (col, mmap(r, mt, hg))}

# =====================================================================================================
# 5. nakdong — 焼き桐の折りたたみ盤 (2026-12-12): a folding board of paulownia finished by 낙동법 — the face scorched with an iron,
#    then brushed so the soft earlywood wears back and the hard latewood stands up in golden ridges over the dark char; waxed.
#    The two leaves book-matched about the fold; the lines in pale gold-ochre paint; brass hinges at the fold's ends, brass caps.
# =====================================================================================================
WSP['paulownia'] = dict(a=(66, 42, 26), b=(162, 112, 62), c=(40, 24, 14), rw=.2, pore=0, fib=.12, streak=0, tone=.12, late=(.62, .93), lc=.6)
def nak_field(X, Y, Z, seed):
    P_ = dict(cx=W / 2 + .4, cz=-.3, tx=.006, wob=.12, rwarp=.05)
    Zw = Z + .22 * (np.sin(Y * .45 + seed) + .5 * np.sin(Y * 1.1 + seed * 2))   # plain-sawn: the log rises and dips under the face → cathedrals
    col = wood3(X, Y, Zw, 'paulownia', P_, seed)
    h, w = X.shape
    col *= (.9 + .2 * f3(X, Y, Z, .6, 3, .5, seed + 3, 3))[..., None]   # the iron's heat never quite even
    return col
def nakdong():
    X, Y, Z = top_xyz(); h, w = X.shape
    Ym = np.abs(Y - D / 2)   # the two leaves book-matched about the fold
    col = nak_field(X, Ym + 2, Z, 211)
    lum = col.mean(-1) / 255
    rough = .5 - lum * .2; met = np.zeros((h, w), np.float32)
    hgt = (blur(lum, 1.2) - .35) * .9   # the ridges stand up
    L = lines_mask(.018, [(.15, .03), (.23, .012)], grid_segments(True, .055, .17), wobble=.15, seed=7)
    paint = np.array([226, 196, 128], np.float32) * (.9 + .14 * fbm(h, w, 6, 6, 215, 2) + hgt * .1)[..., None]
    col = over(col, np.clip(L * 1.05, 0, 1) * (.88 + .12 * smooth(.2, .5, lum)), paint)
    rough = rough * (1 - L) + .45 * L; hgt = hgt * (1 - L * .7) + L * .2
    sm = 1 - smooth(.004, .011, np.abs(Y - D / 2)); col = col * (1 - sm[..., None] * .85); hgt -= sm * .8
    return {'top-nakdong': (col, mmap(rough, met, hgt))}
def nakdong_side():
    def draw(k, L, hs, p, Xf, Yf):
        Z = -Yf - .05
        if k % 2 == 0: col = nak_field(Xf, np.full_like(Xf, 2.0) + Yf * .3, Z * 3 + k, 221 + k) * .9   # far / near: the grain's ends
        else: col = nak_field(np.full_like(Xf, 1.0) + Yf * .2, np.abs(Xf - L / 2) + 2, Z, 231 + k)
        lum = col.mean(-1) / 255
        rough = .5 - lum * .2; hgt = (blur(lum, .8) - .35) * .5
        if k % 2 == 1:
            sm = 1 - smooth(.004, .012, np.abs(Xf - L / 2)); col = col * (1 - sm[..., None] * .85); hgt -= sm * .5
        return col, rough, np.zeros_like(Xf), hgt
    col, r, mt, hg = faces(.3, draw)
    return {'side-nakdong': (col, mmap(r, mt, hg))}

# =====================================================================================================
# 6. seorap — 欅の引き出し付き盤 (2026-12-12): a thick block of figured zelkova (느티나무) with a drawer for each side's pieces under
#    its own edge, brass butterfly escutcheons (나비장석) and ring pulls, brass caps on the corners; the lines black lacquer, thin.
# =====================================================================================================
def zelkova_field(X, Y, Z, seed, along, cx=0.0, tz=.05):
    """plain-sawn: the log's axis just under the surface and tilted, so the rings come up as arches (cathedrals) along the grain.
       along 'y' or 'x': which way the grain runs; cx: where across the board the heart lies"""
    P_ = dict(cx=cx, cz=-.2, tx=.006, tz=0, wob=.12, rwarp=.05)
    a, b = (X, Y) if along == 'y' else (Y, X)
    Zw = Z + tz * 3 * (np.sin(b * .55 + seed) + .5 * np.sin(b * 1.3 + seed * 2))      # the log rises and dips under the surface
    return wood3(a, b, Zw, 'zelkova', P_, seed)
def seorap():
    X, Y, Z = top_xyz(); h, w = X.shape
    col = zelkova_field(X, Y - 1, Z, 251, 'y', W / 2 + .6, .07) * .97
    lum = col.mean(-1) / 255
    L = lines_mask(.017, [(.15, .034), (.23, .012)], grid_segments(True, .055, .17), wobble=.15, seed=5)
    col = over(col, np.clip(L * 1.05, 0, 1), (20, 13, 9))
    rough = .32 + (1 - lum) * .1 - L * .12
    hgt = (blur(lum, 1) - .5) * .2 + blur(L, 1.1) * .35
    return {'top-seorap': (col, mmap(rough, np.zeros_like(rough), hgt))}
SR_H = .74; SR_DW = .62; SR_DY = (.17, .5)   # the block's height (side picture), a drawer's width (× the face) and its top / bottom (down from the top)
def seorap_side():
    def draw(k, L, hs, p, Xf, Yf):
        Z = np.zeros_like(Xf) - .2
        col = zelkova_field(Xf + k * 3, Yf + 4, Z, 261 + k, 'x', 4.3, .04) * .95
        hgt = np.zeros_like(Xf)
        if k % 2 == 0:   # far and near: the drawer front — its own board (grain along), a dark reveal round it
            x0, x1 = L * (1 - SR_DW) / 2, L * (1 + SR_DW) / 2; y0, y1 = SR_DY
            inside = (Xf > x0) & (Xf < x1) & (Yf > y0) & (Yf < y1)
            dr = zelkova_field(Xf + 11 + k, Yf + 9, Z, 271 + k, 'x', 9.25, .03) * .97
            col = np.where(inside[..., None], dr, col)
            gap = np.maximum(1 - smooth(.004, .011, np.minimum(np.abs(Xf - x0), np.abs(Xf - x1))) * ((Yf > y0 - .01) & (Yf < y1 + .01)),
                             1 - smooth(.004, .011, np.minimum(np.abs(Yf - y0), np.abs(Yf - y1))) * ((Xf > x0 - .01) & (Xf < x1 + .01)))
            gap = gap * ((Xf > x0 - .012) & (Xf < x1 + .012) & (Yf > y0 - .012) & (Yf < y1 + .012))
            col = col * (1 - gap[..., None] * .82); hgt -= gap * .6
        lum = col.mean(-1) / 255
        return col, .34 + (1 - lum) * .1, np.zeros_like(Xf), hgt + (blur(lum, 1) - .5) * .2
    col, r, mt, hg = faces(SR_H, draw)
    return {'side-seorap': (col, mmap(r, mt, hg))}
LOOK = {'ginkgo': [ginkgo, ginkgo_side, ginkgo_parts], 'hwagak': [hwagak, hwagak_side], 'jogakbo': [jogakbo, jogakbo_side, jogakbo_parts], 'oseok': [oseok, oseok_side], 'nakdong': [nakdong, nakdong_side], 'seorap': [seorap, seorap_side]}
