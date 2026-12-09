#!/usr/bin/env python3
"""The four historical / premium 3D boards and piece faces of Agon (2026-12-10), after gen_art.py's 3D maps:
  img/3d-<look>-c|n|r.webp   1024 px top of the board: unlit albedo, normal map of the height field, G roughness / B metalness
  img/3d-<look>-s.webp       the board's sides (u along the edge, v up), img/3d-<look>-sn.webp their normal map
  img/3p-<set>-<1|2>-<g|q>-c|n|r.webp   512 px faces of the pieces (g = the guard's disc, q = the queen's hexagon)
  boards:
    pietra     Florence, 17th c. — a pietra dura table top: Belgian black marble, every cell a slice of hardstone (lapis, Siena
               yellow, Sicilian jasper, alabaster, verde antico), gilt-bronze fillets between the rings, a carnelian flower on the
               throne and sprays of hardstone flowers in the corners
    tunbridge  Tunbridge Wells, 1840s (Agon's own time and country) — rosewood with parquetry cells of English woods, holly and
               ebony stringing, a tessellated mosaic border of roses and leaves (end-grain tesserae), a mosaic rose on the throne
    malachite  St Petersburg, 19th c. — "Russian mosaic" malachite with rhodonite rings and a lapis throne, laid in gilt bronze:
               a laurel band round the field, palmettes in the corners, a beaded rim
    guilloche  a court jeweller's work, c. 1900 — translucent enamel over engine-turned gold: royal blue and oyster-white rings,
               a ruby throne set with rose-cut diamonds, seed pearls round the field, gold laurel wreaths on the oyster ground
  sets (faces):
    onyx    white and black onyx, a pietra dura flower on the face, gold crown (3D) on the queens
    mosaic  holly and rosewood, a Tunbridge mosaic rose on the face, a mosaic crown on the queens
    ormolu  gilt bronze and dark patinated bronze, a malachite cabochon in a beaded bezel
    enamel  oyster-white and midnight-blue enamel over guilloché, gold bezel, seed pearls round the queens
python3 agon/tools/gen_art_lux.py [pietra] [tunbridge] [malachite] [guilloche] [pieces] [sides] [preview <out.png>]"""
import os, sys, math
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter, distance_transform_edt, map_coordinates, rotate

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import gen_art as GA
from gen_art import (C, smooth, mix, Canvas, tear, curl, dot, bez, poly_line, crackle, wood, grid, ring_of, cell_xy,
                     NB, U, S3, CX, DIRS, RIDX, OUT)

N = NB
SH = (N, N)


def seed(s):
    GA.seed(s)


def rng():
    return GA.rng


def noise(shape, s, amp=1.0, wrap=False, aniso=None):
    return GA.noise(shape, s, amp, wrap, aniso)


def fbm(shape, scales):
    return GA.fbm(shape, scales)


def save(arr, name, q=90, lossless=False):
    p = os.path.join(OUT, name)
    im = Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8), 'RGB')
    if lossless: im.save(p, lossless=True, method=6)
    else: im.save(p, quality=q, method=6)
    print(name, os.path.getsize(p) // 1024, 'KB')


def exp_maps(name, alb, h, rough, metal=None, k=1.0, q=90):
    """unlit albedo, normal map (OpenGL convention, as gen_art.exp3d), roughness (G) / metalness (B)"""
    save(alb, f'{name}-c.webp', q)
    gy, gx = np.gradient(gaussian_filter(h, .6))
    n = np.dstack([-gx * k, gy * k, np.ones_like(h)]); n /= np.linalg.norm(n, axis=2, keepdims=True)
    save((n * .5 + .5) * 255, f'{name}-n.webp', 94)
    m = np.zeros_like(h) if metal is None else metal
    save(np.dstack([np.full_like(h, 255.), np.clip(rough, 0, 1) * 255, np.clip(m, 0, 1) * 255]), f'{name}-r.webp', 90)


def preview_shade(alb, h, metal=None, rough=None):
    """a quick lit picture for checking (not used by the game)."""
    m = np.zeros(alb.shape[:2]) if metal is None else metal
    return GA.shade(gaussian_filter(h, .6), alb, gloss=40, spec=.25, amb=.6, metal=m * .8)


def shift_by_cell(tex, g, seedv, spread=N):
    """each cell its own slice of the stone: the texture sampled at a per-cell offset (and a per-cell 180° turn)."""
    r2 = np.random.default_rng(seedv)
    lut_o = r2.integers(0, spread, (21, 21, 2)); lut_f = r2.integers(0, 2, (21, 21))
    Qc, Rc = np.clip(g.Q, -10, 10) + 10, np.clip(g.R, -10, 10) + 10
    oy, ox, fl = lut_o[Qc, Rc, 0], lut_o[Qc, Rc, 1], lut_f[Qc, Rc]
    yy, xx = np.mgrid[0:N, 0:N]
    yi = np.where(fl == 1, -yy, yy) + oy; xi = np.where(fl == 1, -xx, xx) + ox
    return tex[yi % tex.shape[0], xi % tex.shape[1]]


def hexpoly(cx, cy, R, a0=0.0):
    return [(cx + R * math.cos(a0 + k * math.pi / 3), cy + R * math.sin(a0 + k * math.pi / 3)) for k in range(6)]


def sd_poly(pts, shape=SH):
    """signed distance (px, + inside) to a convex polygon given in image coordinates."""
    yy, xx = np.mgrid[0:shape[0], 0:shape[1]].astype(float) + .5
    d = np.full(shape, 1e9)
    n = len(pts)
    cxp = sum(p[0] for p in pts) / n; cyp = sum(p[1] for p in pts) / n
    for i in range(n):
        x0, y0 = pts[i]; x1, y1 = pts[(i + 1) % n]
        ex, ey = x1 - x0, y1 - y0; L = math.hypot(ex, ey)
        nx, ny = ey / L, -ex / L
        if (cxp - x0) * nx + (cyp - y0) * ny < 0: nx, ny = -nx, -ny
        d = np.minimum(d, (xx - x0) * nx + (yy - y0) * ny)
    return d


# the field's outer frame: a flat-topped hexagon round the jagged field (corner cells (±5,0), (0,±5), (±5,∓5))
def frame_hex(R):
    return hexpoly(CX, CX, R, 0.0)


# =========================================================================================== stones
def st_black_marble(seedv=11):
    seed(seedv)
    m = fbm(SH, [(160, .5), (40, .35), (8, .2), (1.5, .12)])
    base = mix(C('#0b0b0d'), C('#1c1b1f'), .45 + .12 * m)
    # sparse thin white veins (Nero Belgio is nearly clean): warped level lines of a slow field
    w = noise(SH, 0, 1, aniso=(60, 140)) + .35 * noise(SH, 14, 1)
    v1 = smooth(.035, 0, np.abs(np.sin(w * 2.1 + .3))) * smooth(.2, .9, noise(SH, 90, 1))
    w2 = noise(SH, 0, 1, aniso=(150, 50)) + .3 * noise(SH, 10, 1)
    v2 = smooth(.02, 0, np.abs(np.sin(w2 * 3.3))) * smooth(.6, 1.4, noise(SH, 70, 1))
    vein = np.clip(v1 * .55 + v2 * .35, 0, 1)
    base = mix(base, C('#cfcac0'), vein * .55)
    base = base + (noise(SH, .5, 1) > 3.3)[..., None] * 18     # calcite sparks
    return base, vein


def st_lapis(seedv=21, shape=SH):
    seed(seedv)
    m = GA.fbm(shape, [(50, .5), (14, .45), (4, .3), (1, .15)])
    base = mix(C('#13226e'), C('#2c4cba'), .5 + .2 * m)
    base = mix(base, C('#0b1550'), smooth(.6, 1.8, GA.noise(shape, 30, 1)) * .45)                  # deeper, purer patches
    cl = GA.fbm(shape, [(16, .6), (5, .4), (1.5, .25)])
    cal = smooth(1.2, 2.0, cl + .5 * GA.noise(shape, 40, 1))                                       # clouds of white calcite
    base = mix(base, C('#b9bfd2'), cal * .6)
    base = mix(base, C('#6d82c4'), smooth(1.0, 1.5, cl) * (1 - cal) * .35)                         # their bluish haze
    pyr = (GA.noise(shape, .7, 1) > 3.0).astype(float)                                           # pyrite flecks
    pyr = np.clip(gaussian_filter(pyr, .5) * 2.5, 0, 1)
    base = mix(base, C('#e2c56a'), pyr)
    return base, pyr


def st_siena(seedv=31):
    seed(seedv)
    m = fbm(SH, [(60, .5), (18, .4), (4, .2)])
    d1, i1 = crackle(SH, 60, .9)
    d2, _ = crackle(SH, 20, .7)
    r2 = np.random.default_rng(seedv)
    clast = r2.uniform(0, 1, i1.max() + 1)[i1]                                                     # each clast its own tone
    base = mix(C('#c38c34'), C('#ecca74'), np.clip(.35 + .45 * clast + .14 * m, 0, 1))
    base = mix(base, C('#f4e2a8'), smooth(.8, 1.8, noise(SH, 9, 1)) * .35)
    thick = 1.2 + 1.6 * smooth(-.5, 1.2, noise(SH, 40, 1))
    vein = smooth(thick, thick * .25, d1)
    base = mix(base, C('#a4622e'), smooth(thick * 3, thick, d1) * .35)                              # an ochre halo along the veins
    base = mix(base, C('#5a3324'), vein * .85)
    base = mix(base, C('#7a4a2c'), smooth(.7, .1, d2) * smooth(.3, 1.2, noise(SH, 15, 1)) * .6)
    return base


def st_jasper(seedv=41):
    seed(seedv)
    m = fbm(SH, [(40, .5), (12, .5), (3, .3), (1, .15)])
    base = mix(C('#7e1a14'), C('#b8392a'), .5 + .18 * m)
    base = mix(base, C('#5a0f0c'), smooth(.8, 1.8, noise(SH, 10, 1)) * .55)
    q = smooth(.05, 0, np.abs(noise(SH, 0, 1, aniso=(30, 80)))) * smooth(.4, 1.2, noise(SH, 40, 1))   # quartz veinlets
    base = mix(base, C('#e8d4c0'), q * .7)
    return base


def st_alabaster(seedv=51):
    seed(seedv)
    w = noise(SH, 0, 1, aniso=(40, 120)) * 6 + noise(SH, 12, 1) * .8
    yy = np.mgrid[0:N, 0:N][0].astype(float)
    band = .5 + .5 * np.sin(yy / 17 + w)
    base = mix(C('#e2d6bf'), C('#f7f2e8'), .4 + .35 * band + .12 * noise(SH, 20, 1))
    base = mix(base, C('#c4a882'), smooth(.9, .99, band) * .5)
    base = mix(base, C('#efe2c8'), smooth(.8, 1.6, noise(SH, 30, 1)) * .4)
    return base


def st_verde(seedv=61):
    seed(seedv)
    d, idx = crackle(SH, 22, .45)
    r2 = np.random.default_rng(seedv)
    pal = np.array([C('#163626'), C('#24513a'), C('#2f6b4b'), C('#0f2419'), C('#3c7a58')])
    cl = pal[r2.integers(0, 5, idx.max() + 1)][idx]
    cl = cl * (1 + .08 * noise(SH, 3, 1))[..., None]
    base = mix(cl, C('#dfe6dc'), smooth(1.4, .3, d) * .8)                                         # white serpentine veins between the clasts
    base = mix(base, C('#0a1a12'), smooth(.8, 1.8, noise(SH, 5, 1)) * .35)
    return base


def st_carnelian(seedv=71, shape=SH):
    seed(seedv)
    m = GA.fbm(shape, [(20, .5), (6, .3)])
    return mix(C('#b23a12'), C('#e0662a'), .5 + .2 * m)


def st_greenjasper(seedv=81, shape=SH):
    seed(seedv)
    m = GA.fbm(shape, [(18, .5), (5, .35), (1.4, .2)])
    return mix(C('#1f4a2a'), C('#4f8a46'), .5 + .2 * m)


# =========================================================================================== pietra dura
def flower_spray(d_layers, flip=False):
    """one corner's spray of hardstone flowers drawn into named masks (top-left corner, image px)."""
    pass


def pietra():
    seed(1601); g = grid(); yy, xx, dsq = g.yy, g.xx, g.dsq
    black, vein = st_black_marble()
    lapis, pyr = st_lapis()
    stones = {5: shift_by_cell(lapis, g, 5), 4: shift_by_cell(st_siena(), g, 4), 3: shift_by_cell(st_jasper(), g, 3),
              2: shift_by_cell(st_alabaster(), g, 2), 1: shift_by_cell(st_verde(), g, 1)}
    pyr_c = shift_by_cell(pyr[..., None].repeat(3, 2), g, 5)[..., 0]
    alb = black.copy()
    for k, t in stones.items():
        m = (g.inside & (g.ring == k))[..., None]
        alb = np.where(m, t, alb)
    metal = np.zeros(SH); h = np.zeros(SH); rough = np.full(SH, .14)
    metal += pyr_c * (g.inside & (g.ring == 5)) * .8
    # joints: a hair of black mastic between cells; a gilt-bronze fillet between the rings and round the field
    joint = smooth(1.1, .3, g.edge) * g.inside
    alb = mix(alb, C('#141210'), joint * .85)
    h -= joint * .5
    fil = smooth(1.7, .9, g.rb) * g.inside * (g.fb > 2.5)
    fil = np.maximum(fil, smooth(2.6, 1.6, g.fb) * g.inside)
    gold = mix(C('#9a7330'), C('#e9c873'), .55 + .2 * noise(SH, 1.5, 1) + .1 * noise(SH, 30, 1))
    # the throne: black marble with a carnelian flower of six petals, a Siena heart, green leaves between, a gilt ring
    th = (g.ring == 0) & g.inside
    cv = Canvas(N, 3)
    def petals(d, P, ss):
        for k in range(6):
            a = -math.pi / 2 + k * math.pi / 3
            tear(d, P, ss, CX + math.cos(a) * 6, CX + math.sin(a) * 6, a, 26, 9)
    def leaves(d, P, ss):
        for k in range(6):
            a = -math.pi / 2 + math.pi / 6 + k * math.pi / 3
            tear(d, P, ss, CX + math.cos(a) * 10, CX + math.sin(a) * 10, a, 22, 4.5)
    pm, lm = cv.mask(petals, .35), cv.mask(leaves, .35)
    hm = Canvas(N, 3).mask(lambda d, P, ss: dot(d, P, ss, CX, CX, 7.5), .35)
    lm = lm * (1 - pm); pm = pm * (1 - hm)
    car = st_carnelian()
    rr = np.hypot(xx - CX, yy - CX)
    petal_sh = mix(C('#f08a48'), C('#8e2a0e'), np.clip(rr / 34, 0, 1) ** 1.2)
    alb = mix(alb, mix(car, petal_sh, .55), pm * th)
    alb = mix(alb, st_greenjasper(), lm * th)
    alb = mix(alb, mix(C('#e7c25a'), C('#a5741f'), np.clip(rr / 8, 0, 1)), hm * th)
    tr = smooth(1.2, .4, np.abs(g.edge - 4.5)) * th
    fil = np.maximum(fil, tr)
    # --- the frame round the field: gilt fillet, a band of alabaster, gilt fillet (a flat-topped hexagon)
    sdo = sd_poly(frame_hex(472)); sdi = sd_poly(frame_hex(452))
    out = ~g.inside
    band = smooth(-.6, .6, sdo) * smooth(.6, -.6, sdi) * out
    alab = st_alabaster(57)
    alb = mix(alb, alab, band)
    f1 = (smooth(1.6, .6, np.abs(sdo)) + smooth(1.6, .6, np.abs(sdi))) * out
    fil = np.maximum(fil, np.clip(f1, 0, 1))
    # notches between the jagged field and the hexagonal band: black marble (as it is) with a fine gilt line following the field
    ol = smooth(1.0, .4, np.abs(g.fout - 5)) * out * (sdi > 1)
    fil = np.maximum(fil, ol * .9)
    # --- the outer border: a band of Siena yellow between gilt fillets, a lapis lozenge at each corner
    bo, bi = 16, 34
    sien = st_siena(39)
    bmask = smooth(bo - .6, bo + .6, dsq) * smooth(bi + .6, bi - .6, dsq)
    # the band: Siena with a running scroll of black (a stylised wave: Vitruvian scroll cut in black marble)
    along = np.where(np.minimum(yy, N - yy) < np.minimum(xx, N - xx), xx, yy)
    side_sign = np.where(np.minimum(yy, N - yy) < np.minimum(xx, N - xx), np.where(yy < N / 2, 1, -1), np.where(xx < N / 2, -1, 1))
    across = (dsq - bo) / (bi - bo)
    ph = along / 44.0 * 2 * math.pi
    wave = .5 + .38 * np.sin(ph) * side_sign
    scr = smooth(.12, .06, np.abs(across - wave)) * bmask
    alb = mix(alb, sien, bmask)
    alb = mix(alb, black, scr * .95)
    corner = (np.minimum(xx, N - xx) < bi + 2) & (np.minimum(yy, N - yy) < bi + 2)
    cxx = np.where(xx < N / 2, (bo + bi) / 2, N - (bo + bi) / 2); cyy = np.where(yy < N / 2, (bo + bi) / 2, N - (bo + bi) / 2)
    loz = (np.abs(xx - cxx) + np.abs(yy - cyy))
    lzm = smooth(12, 10.6, loz) * corner
    alb = mix(alb, mix(black, sien, 0) , corner * bmask)       # the corner squares: black
    alb = mix(alb, lapis, lzm)
    fil = np.maximum(fil, (smooth(1.6, .6, np.abs(dsq - bo)) + smooth(1.6, .6, np.abs(dsq - bi))) * (dsq > 6))
    fil = np.maximum(fil, smooth(1.2, .4, np.abs(loz - 11.8)) * corner)
    # --- hardstone sprays in the four corner triangles and on the top / bottom margins
    spr_alb, spr_m, spr_h = pietra_sprays(g)
    alb = mix(alb, spr_alb, spr_m)
    h += spr_h
    fil = np.clip(fil, 0, 1)
    rub = smooth(1.0, 2.2, noise(SH, 2, 1) + noise(SH, 25, .7))
    alb = mix(alb, mix(gold, C('#7a5a26'), rub * .4), fil)
    metal = np.maximum(metal, fil * .95)
    rough = rough * (1 - fil) + (.28 + .15 * rub) * fil
    rough = rough + .06 * joint + .02 * noise(SH, 30, 1)
    h += fil * .6 + band * .05
    h += noise(SH, 1, .03)
    # an edge rounded over (the 3D slab's bevel carries the real edge; this only darkens the last pixels a little)
    alb = alb * (1 - .25 * np.clip(1 - dsq / 4, 0, 1))[..., None]
    return alb, h, np.clip(rough, .08, .9), np.clip(metal, 0, 1)


def stone_shade(m, col, R=7.0, light=(-.62, -.58, .52), lo=.62, hi=.5):
    """pietra dura is painting in stone: each petal or leaf cut from the part of a stone whose tone models it — a pillow of light
    from the upper left, darker towards its edges (in the albedo: the top is polished flat)."""
    dt = distance_transform_edt(m > .5)
    dome = np.sqrt(np.clip(dt / R, 0, 1))
    gy, gx = np.gradient(gaussian_filter(dome, 1.0))
    n = np.dstack([-gx * 6, -gy * 6, np.ones_like(dome)]); n /= np.linalg.norm(n, axis=2, keepdims=True)
    L = np.array(light); L = L / np.linalg.norm(L)
    lam = np.clip(n @ L, 0, 1)
    k = lo + hi * lam * (.55 + .45 * dome)
    return col * k[..., None]


def pietra_sprays(g):
    """flowers of hardstone on the black marble: a bouquet out of each corner (a rose, a ranunculus, tulips, morning glories,
    jasmine, buds, berries, a butterfly), and a garland along the top and bottom margins meeting at a lapis cartouche.
    Drawn for the top-left corner and mirrored to the others."""
    cv = Canvas(N, 3)
    E = []
    def add(fn, kind, R=7.0): E.append((cv.mask(fn, .35), kind, R))
    S_main = bez((44, 44), (88, 70), (124, 124))
    S_top = bez((70, 56), (190, 40), (300, 64))
    S_top2 = bez((300, 64), (380, 82), (474, 66))
    S_left = bez((56, 70), (40, 190), (64, 300))
    S_left2 = bez((64, 300), (80, 340), (70, 392))
    S_d1 = bez((100, 92), (170, 92), (196, 150))
    S_d2 = bez((92, 100), (92, 170), (150, 196))
    stems = [(S_main, 4.4), (S_top, 3.2), (S_top2, 2.4), (S_left, 3.2), (S_left2, 2.4), (S_d1, 2.6), (S_d2, 2.6)]
    add(lambda d, P, ss: [poly_line(d, P, ss, s_, w) for s_, w in stems], 'stem', 2.0)
    def leaves(d, P, ss):
        for s_, ts, ln, wd in ((S_top, (.2, .38, .56, .74, .9), 34, 10.5), (S_left, (.2, .38, .56, .74, .9), 34, 10.5),
                               (S_top2, (.2, .45, .7, .92), 24, 7.5), (S_left2, (.3, .7), 22, 7), (S_d1, (.35, .7), 28, 9), (S_d2, (.35, .7), 28, 9)):
            for j, t in enumerate(ts):
                i = int(t * 40); x, y = s_[i]; x2, y2 = s_[min(40, i + 1)]; a = math.atan2(y2 - y, x2 - x)
                sd_ = 1 if j % 2 == 0 else -1
                tear(d, P, ss, x, y, a + sd_ * .85, ln, wd)
    add(leaves, 'leaf', 6.0)
    # the rose: outer petals, a middle ring, the heart
    rx, ry = 124, 124
    add(lambda d, P, ss: [dot(d, P, ss, rx + math.cos(k * 2 * math.pi / 8) * 17, ry + math.sin(k * 2 * math.pi / 8) * 17, 13.5) for k in range(8)], 'rose1', 8)
    add(lambda d, P, ss: [dot(d, P, ss, rx + math.cos(.4 + k * 2 * math.pi / 6) * 9.5, ry + math.sin(.4 + k * 2 * math.pi / 6) * 9.5, 10) for k in range(6)], 'rose2', 6)
    add(lambda d, P, ss: dot(d, P, ss, rx, ry, 7.5), 'rose3', 5)
    # ranunculi (alabaster and pink) at the ends of the diagonal branches
    for (x, y) in ((196, 150), (150, 196)):
        add(lambda d, P, ss, x=x, y=y: [dot(d, P, ss, x + math.cos(k * 2 * math.pi / 7) * 9, y + math.sin(k * 2 * math.pi / 7) * 9, 8.5) for k in range(7)], 'ran1', 6)
        add(lambda d, P, ss, x=x, y=y: dot(d, P, ss, x, y, 7.5), 'ran2', 5)
    def tulip(x, y, a):
        def f(d, P, ss):
            for da in (-.45, .45): tear(d, P, ss, x, y, a + da, 30, 9)
        return f
    def tulip_mid(x, y, a):
        return lambda d, P, ss: tear(d, P, ss, x, y, a, 34, 10)
    for (x, y, a) in ((300, 64, -.25), (64, 300, math.pi / 2 + .25)):
        add(tulip(x, y, a), 'tulip', 6); add(tulip_mid(x, y, a), 'tulip2', 6)
    def glories(d, P, ss):
        for (x, y) in ((206, 52), (52, 206), (402, 80), (88, 372)):
            for k in range(5):
                a = k * 2 * math.pi / 5 - math.pi / 2
                dot(d, P, ss, x + math.cos(a) * 7, y + math.sin(a) * 7, 7)
    add(glories, 'blue', 6)
    add(lambda d, P, ss: [dot(d, P, ss, x, y, 3) for (x, y) in ((206, 52), (52, 206), (402, 80), (88, 372))], 'heart', 3)
    def jasmine(d, P, ss):
        for (x, y) in ((250, 92), (92, 250), (350, 50), (46, 350), (452, 54), (170, 64), (64, 170)):
            for k in range(5):
                a = k * 2 * math.pi / 5 + .3
                tear(d, P, ss, x, y, a, 9, 3.4)
    add(jasmine, 'jas', 3)
    def buds(d, P, ss):
        for (x, y, a) in ((474, 66, 0.1), (70, 392, math.pi / 2), (232, 118, .5), (118, 232, 1.07), (150, 40, -.4), (40, 150, 1.97)):
            tear(d, P, ss, x, y, a, 16, 6)
    add(buds, 'bud', 4)
    add(lambda d, P, ss: [dot(d, P, ss, x, y, 3.2) for (x, y) in ((332, 90), (340, 96), (328, 99), (90, 332), (96, 340), (99, 328))], 'berry', 3)
    # a butterfly settling near the rose
    def wings(d, P, ss):
        bx, by = 176, 112
        for s_ in (-1, 1):
            tear(d, P, ss, bx, by, -math.pi / 2 + s_ * 1.05, 20, 9)
            tear(d, P, ss, bx, by, math.pi / 2 + s_ * .75, 13, 6)
    add(wings, 'wing', 5)
    add(lambda d, P, ss: poly_line(d, P, ss, [(176, 102), (176, 122)], 2.6), 'body', 2)
    # the cartouche in the middle of the top margin: a lapis oval in a carnelian ring, leaf sprigs either side
    def cart_ring(d, P, ss):
        cx_, cy_ = 512, 70; d.ellipse([*P(cx_ - 30, cy_ - 20), *P(cx_ + 30, cy_ + 20)], fill=255)
    def cart_in(d, P, ss):
        cx_, cy_ = 512, 70; d.ellipse([*P(cx_ - 24, cy_ - 14.5), *P(cx_ + 24, cy_ + 14.5)], fill=255)
    add(cart_ring, 'cring', 5); add(cart_in, 'cin', 8)
    alb = np.zeros((N, N, 3)); m_all = np.zeros(SH); hh = np.zeros(SH)
    lap, _ = st_lapis(29)
    stones = {'stem': mix(C('#3b2c1a'), C('#6a5230'), .5 + .2 * noise(SH, 4, 1)), 'leaf': st_greenjasper(83),
              'rose1': st_carnelian(73) * .92, 'rose2': mix(C('#d8562a'), C('#f29a5c'), .5 + .2 * noise(SH, 5, 1)),
              'rose3': mix(C('#7a1c0c'), C('#a8341a'), .5), 'ran1': mix(C('#e9b9a8'), C('#f6dcd0'), .5 + .2 * noise(SH, 4, 1)),
              'ran2': mix(C('#c85a54'), C('#e08a78'), .5), 'tulip': st_jasper(43), 'tulip2': mix(C('#c63a22'), C('#f0a040'), .45 + .2 * noise(SH, 6, 1)),
              'blue': lap, 'heart': mix(C('#e8c860'), C('#b08a2c'), .5), 'jas': st_alabaster(55), 'bud': st_alabaster(56) * np.array([1, .93, .9]),
              'berry': mix(C('#9a1a10'), C('#d04020'), .5), 'wing': mix(lap, C('#e9c060'), .0), 'body': C('#1e1612') * np.ones((N, N, 3)),
              'cring': st_carnelian(77), 'cin': lap}
    for m, kind, R in E:
        m4 = np.maximum.reduce([m, m[:, ::-1], m[::-1, :], m[::-1, ::-1]]) if kind not in ('cring', 'cin') else np.maximum(m, m[::-1, :])
        col = stone_shade(m4, stones[kind], R)
        if kind == 'leaf':   # a paler midrib: the leaf cut across a vein of the jasper
            dt = distance_transform_edt(m4 > .5)
            col = mix(col, C('#9cc77a'), smooth(.55, 1, np.clip(dt / 5, 0, 1)) * .3)
        if kind == 'wing':   # a yellow band and black tips: the butterfly's wings of lapis, Siena and black
            dt = distance_transform_edt(m4 > .5)
            col = mix(col, C('#e2b34a'), smooth(2.5, 4.5, dt) * smooth(7.5, 5.5, dt) * .9)
        alb = mix(alb, col, m4)
        m_all = np.maximum(m_all, m4)
        hh -= np.clip(m4 * (1 - m4) * 4, 0, 1) * .4     # the joint round each element
    keep = (~g.inside) & (sd_poly(frame_hex(474)) < -2) & (g.dsq > 38)
    return alb, m_all * keep, hh * keep


# =========================================================================================== tunbridge
def tunbridge():
    seed(1840); g = grid(); yy, xx, dsq = g.yy, g.xx, g.dsq
    rose, h_r = wood(SH, 7, C('#5a2618'), C('#3a160d'), C('#140704'), warp=20, fig=.6, pore=.5)
    rose = rose * (1 + .1 * noise(SH, 0, 1, aniso=(2, 60)))[..., None]
    rose = mix(rose, C('#0d0604'), np.clip(noise(SH, 0, 1, aniso=(1.2, 70)) - 1.2, 0, 1) * .6)   # black streaks
    # parquetry: each ring its English wood, the grain of each cell at 0°, 60° or 120° (the light catches them differently)
    species = {5: ('#e9dcc0', '#d6c5a0', '#b9a37a', 7, .2), 4: ('#7c8656', '#5f6a3e', '#454d2a', 6, .3), 3: ('#e0b25a', '#c8963c', '#a47428', 9, .2),
               2: ('#6c3a3e', '#4e262c', '#2f1418', 5, .45), 1: ('#f2ede0', '#e4dcc8', '#cfc3a6', 8, .1)}
    alb = rose.copy(); hh = h_r * .5
    pick = g.per_cell(lambda q, r: [(q * 2 + r * 5 + 7) % 3], 1).astype(int)
    for k, (a, b, c_, per, pore) in species.items():
        cell = g.inside & (g.ring == k)
        for j, ang in enumerate((0, 60, 120)):
            m = cell & (pick == j)
            if not m.any(): continue
            seed(1840 + k * 10 + j)
            big = (int(N * 1.5), int(N * 1.5))
            w, hw = wood(big, per, C(a), C(b), C(c_), warp=10, fig=.0, pore=pore)
            if k == 3:   # satinwood: ribbon figure
                w = w * (1 + .12 * np.sin(np.mgrid[0:big[0], 0:big[1]][0] / 9 + noise(big, 0, 1, aniso=(10, 80)) * 2))[..., None]
            w = rotate(w, ang, reshape=False, order=1)
            hw = rotate(hw, ang, reshape=False, order=1)
            o = (big[0] - N) // 2
            alb = np.where(m[..., None], w[o:o + N, o:o + N], alb)
            hh = np.where(m, hw[o:o + N, o:o + N] * .5, hh)
    metal = np.zeros(SH)
    # stringing: an ebony hair between the cells, holly-ebony-holly between the rings and round the field
    ebony = C('#141010'); holly = C('#efe8d6')
    j1 = smooth(1.0, .4, g.edge) * g.inside
    alb = mix(alb, ebony, j1 * .9)
    rb = g.rb; inner = g.inside & (g.fb > 4)
    s_e = smooth(1.0, .45, rb) * inner
    s_h = smooth(.7, .2, np.abs(rb - 1.6)) * inner
    alb = mix(alb, holly, s_h); alb = mix(alb, ebony, s_e)
    fo = g.fout
    ring_l = (smooth(.8, .2, np.abs(fo - 2.0)) * 1.0, smooth(.8, .2, np.abs(fo - 3.6)), smooth(.8, .2, np.abs(fo - 5.2)))
    out = ~g.inside
    alb = mix(alb, holly, ring_l[0] * out); alb = mix(alb, ebony, ring_l[1] * out); alb = mix(alb, holly, ring_l[2] * out)
    j_all = np.clip(j1 + s_e + s_h, 0, 1)
    # the throne: a tessellated mosaic rose (end-grain tesserae, 4 px)
    th = (g.ring == 0) & g.inside
    m_alb, m_h, m_g = mosaic_rose_field(CX, CX, 34, 3.4, ground='#efe8d6')
    alb = np.where((th & (g.edge > 1.2))[..., None], m_alb, alb)
    hh = np.where(th, m_h, hh)
    # the outer border: a band of tessellated mosaic, a rose garland on ebony, between holly and ebony stringing
    bo, bi = 18, 78
    b_alb, b_h, b_m = mosaic_border(g, bo, bi)
    alb = mix(alb, b_alb, b_m); hh = hh * (1 - b_m) + b_h * b_m
    for dd, col in ((bo - 2.4, holly), (bo - 1.0, ebony), (bi + 1.0, ebony), (bi + 2.4, holly), (bi + 9, holly), (bi + 10.6, ebony)):
        l = smooth(.8, .2, np.abs(dsq - dd))
        alb = mix(alb, col, l)
    # a mosaic rose medallion in each corner triangle, ringed with stringing
    for (cxm, cym) in ((158, 158), (N - 158, 158), (158, N - 158), (N - 158, N - 158)):
        ma, mh, mm = mosaic_rose_field(cxm, cym, 46, 3.4, ground='#141010', rad=True)
        alb = mix(alb, ma, mm); hh = hh * (1 - mm) + mh * mm
        r_ = np.hypot(xx - cxm, yy - cym)
        alb = mix(alb, holly, smooth(.8, .2, np.abs(r_ - 47.6))); alb = mix(alb, ebony, smooth(.8, .2, np.abs(r_ - 49.2)))
    # french polish (shellac): warm, a gentle sheen, finest scratches
    alb = alb * np.array([1.0, .97, .9])
    rough = .3 + .06 * noise(SH, 40, 1) + .12 * j_all
    h = hh + noise(SH, 1, .02) - j_all * .3
    alb = alb * (1 - .25 * np.clip(1 - dsq / 4, 0, 1))[..., None]
    return alb, h, np.clip(rough, .15, .9), metal


TESS_PAL = {'k': '#151110', 'w': '#efe8d6', 'y': '#d9b25a', 'r1': '#7e1a1a', 'r2': '#b0302a', 'r3': '#d8604c', 'p': '#e8a090',
            'g1': '#2c4a22', 'g2': '#4f7436', 'g3': '#86a258', 'b': '#5b3a28'}


def tess_render(lab, t, x0, y0, shape=SH, seedv=7):
    """lab: a 2D array of palette keys (one per tessera); returns albedo, height and mask for a tessellated mosaic whose
    tesserae are t px, the first one's corner at (x0, y0)."""
    yy, xx = np.mgrid[0:shape[0], 0:shape[1]].astype(float) + .5
    ti = np.floor((yy - y0) / t).astype(int); tj = np.floor((xx - x0) / t).astype(int)
    inside = (ti >= 0) & (tj >= 0) & (ti < lab.shape[0]) & (tj < lab.shape[1])
    tic, tjc = np.clip(ti, 0, lab.shape[0] - 1), np.clip(tj, 0, lab.shape[1] - 1)
    keys = list(TESS_PAL.keys())
    idx = np.vectorize(lambda s: keys.index(s) if s in keys else -1)(lab)
    pal = np.array([C(TESS_PAL[k]) for k in keys])
    r2 = np.random.default_rng(seedv)
    jit = r2.uniform(.88, 1.1, lab.shape)
    li = idx[tic, tjc]
    col = pal[np.clip(li, 0, None)] * jit[tic, tjc][..., None]
    # end grain: fine rings / pores within each tessera
    fy, fx = (yy - y0) / t - ti, (xx - x0) / t - tj
    eg = np.sin((np.hypot(fx - r2.uniform(), fy - r2.uniform()) * 9 + r2.uniform() * 6)) * .04
    col = col * (1 + eg)[..., None]
    gx = np.minimum(fx, 1 - fx) * t; gy = np.minimum(fy, 1 - fy) * t
    grout = smooth(.55, .15, np.minimum(gx, gy))
    col = mix(col, C('#2a1f18'), grout * .55)
    h = -grout * .35
    m = (inside & (li >= 0)).astype(float)
    return col, h, m


def mosaic_rose_field(cx, cy, R, t, ground='#efe8d6', rad=False):
    """a mosaic rose (concentric rings of reds and pinks, a ring of green leaves) inside radius R, tesserae t px."""
    n = int(math.ceil(2 * R / t)) + 2
    x0, y0 = cx - n * t / 2, cy - n * t / 2
    gk = 'w' if ground == '#efe8d6' else 'k'
    lab = np.full((n, n), gk, dtype=object)
    for i in range(n):
        for j in range(n):
            px, py = x0 + (j + .5) * t - cx, y0 + (i + .5) * t - cy
            r = math.hypot(px, py) / R; a = math.atan2(py, px)
            if r > 1.0: lab[i, j] = ''; continue
            if r < .14: lab[i, j] = 'r1'
            elif r < .3: lab[i, j] = 'r2' if math.sin(a * 5) > -.2 else 'r1'
            elif r < .46: lab[i, j] = 'r3' if math.sin(a * 5 + 1.2) > -.3 else 'r2'
            elif r < .6: lab[i, j] = 'p' if math.sin(a * 7) > -.1 else 'r3'
            elif r < .86:   # leaves: six pointed green lobes, yellow-green tips
                lob = abs(math.cos(a * 3))
                if (r - .6) / .26 < lob ** .8: lab[i, j] = 'g2' if (r - .6) / .26 < lob * .55 else 'g1'
                else: lab[i, j] = gk
            else: lab[i, j] = 'y' if rad and (math.cos(a * 18) > .3) else gk
    return tess_render(lab, t, x0, y0, seedv=int(cx * 7 + cy))


def mosaic_border(g, bo, bi):
    """the outer band of tesserae (4 px): on each side a running garland on ebony — a wavy stem, a rose at every crest and
    trough (rings of reds and pinks round a dark heart), a pair of leaves between; yellow edges; a flower block at each corner."""
    t = 4.0
    n = int(N / t)
    lab = np.full((n, n), '', dtype=object)
    Wd = bi - bo
    per = 128.0
    for i in range(n):
        for j in range(n):
            x, y = (j + .5) * t, (i + .5) * t
            d = min(x, y, N - x, N - y)
            if d < bo or d > bi: continue
            k = int(np.argmin([y, N - x, N - y, x]))
            along = [x, y, N - x, N - y][k]
            ac = (d - bo)       # px across (0 at the outer edge)
            in_corner = min(x, N - x) < bi and min(y, N - y) < bi
            if in_corner:   # a square block: a rose on ebony inside a yellow frame
                cxr = bo + Wd / 2
                ux = (x if x < N / 2 else N - x) - cxr; uy = (y if y < N / 2 else N - y) - cxr
                r = math.hypot(ux, uy); a = math.atan2(uy, ux)
                if max(abs(ux), abs(uy)) > Wd / 2 - t * .9: lab[i, j] = 'y'
                elif r < 4.5: lab[i, j] = 'k'
                elif r < 9: lab[i, j] = 'r1'
                elif r < 13 + 2 * math.cos(a * 5): lab[i, j] = 'r2'
                elif r < 17 + 2.5 * math.cos(a * 5 + .6): lab[i, j] = 'r3'
                elif r < 20 + 2 * math.cos(a * 5): lab[i, j] = 'p'
                elif abs(math.cos(a * 2)) > .75 and r < 25: lab[i, j] = 'g2'
                else: lab[i, j] = 'k'
                continue
            ph = (along - bi) / per * 2 * math.pi
            amp = Wd * .22
            stem_y = Wd / 2 + amp * math.sin(ph)
            lab[i, j] = 'k'
            if abs(ac - stem_y) < 2.4: lab[i, j] = 'g1'
            # leaves: at a quarter period after each rose, one each side of the stem, along its slope
            for q in (.25, .75):
                lc = (math.floor((along - bi) / per - q + .5) + q) * per + bi
                lph = (lc - bi) / per * 2 * math.pi
                ly = Wd / 2 + amp * math.sin(lph); slope = amp * math.cos(lph) * 2 * math.pi / per
                for sgn in (-1, 1):
                    ang = math.atan(slope) + sgn * .9
                    cx_, cy_ = lc + math.cos(ang) * 8, ly + math.sin(ang) * 8
                    u = (along - cx_) * math.cos(ang) + (ac - cy_) * math.sin(ang)
                    v = -(along - cx_) * math.sin(ang) + (ac - cy_) * math.cos(ang)
                    if (u / 9.5) ** 2 + (v / 4.6) ** 2 < 1: lab[i, j] = 'g2' if v * sgn < 0 else 'g3'
            # roses at the crests and troughs
            crest = math.floor((along - bi) / per * 2 + .5) / 2 * per + bi
            cph = (crest - bi) / per * 2 * math.pi
            ry = Wd / 2 + amp * math.sin(cph)
            r = math.hypot(along - crest, ac - ry); a = math.atan2(ac - ry, along - crest)
            if r < 15.5 + 1.8 * math.cos(a * 5):
                lab[i, j] = 'k' if r < 3 else 'r1' if r < 6.5 else 'r2' if r < 10 + math.cos(a * 5) else 'r3' if r < 13.5 else 'p'
            if ac < t * 1.0 or ac > Wd - t * 1.0: lab[i, j] = 'y'
    a, hh, m = tess_render(lab, t, 0, 0, seedv=99)
    return a, hh, m


# =========================================================================================== malachite
def malachite_field(shape, cx, cy, period, seedv, warp=1.0):
    """concentric malachite bands round (cx, cy) (arrays: one centre per pixel), each band its own tone; returns albedo."""
    r2 = np.random.default_rng(seedv)
    yy, xx = np.mgrid[0:shape[0], 0:shape[1]].astype(float) + .5
    GA.rng = np.random.default_rng(seedv + 1)
    wv = GA.noise(shape, 0, 1, aniso=(18, 18)) * 9 * warp + GA.noise(shape, 4, 1) * 1.6 * warp
    d = np.hypot((xx - cx) * 1.0, (yy - cy) * 1.15) + wv
    t = d / period
    f = t - np.floor(t); ri = np.floor(t).astype(int); ri -= ri.min()
    tone = r2.uniform(0, 1, ri.max() + 2) ** 1.3
    wid = r2.uniform(.25, .7, ri.max() + 2)
    dark = C('#06301f'); mid = C('#13704a'); light = C('#3fae7e'); pale = C('#7fd0a6')
    base = mix(mid, light, tone[ri][..., None] * np.ones(3))
    base = mix(base, pale, (tone[ri] > .85)[..., None] * .5 * np.ones(3))
    ln = smooth(wid[ri], wid[ri] + .06, f) * (1 - smooth(.94, 1, f))
    base = mix(base, dark, ln[..., None] * (.55 + .4 * (1 - tone[ri]))[..., None])
    fine = np.sin(d * 2.2) * .5 + .5
    base = base * (1 + .06 * (fine - .5))[..., None]
    return base


def malachite():
    seed(1830); g = grid(); yy, xx, dsq = g.yy, g.xx, g.dsq
    # the ground: "Russian mosaic" — patches of a few hand-span, each its own banded slice, joined tight
    dp, ip = crackle(SH, 150, .35)
    r2 = np.random.default_rng(5)
    pc = r2.uniform(0, N, (ip.max() + 1, 2)) * .0
    # each patch's centre of banding: off its own middle (patch centres from a coarse Voronoi)
    cyx = np.zeros((ip.max() + 1, 2))
    cnt = np.bincount(ip.ravel(), minlength=ip.max() + 1) + 1e-9
    cyx[:, 0] = np.bincount(ip.ravel(), weights=yy.ravel(), minlength=ip.max() + 1) / cnt
    cyx[:, 1] = np.bincount(ip.ravel(), weights=xx.ravel(), minlength=ip.max() + 1) / cnt
    off = r2.normal(0, 60, cyx.shape)
    ground = malachite_field(SH, (cyx[:, 1] + off[:, 1])[ip], (cyx[:, 0] + off[:, 0])[ip], 7.5, 11)
    ground = mix(ground, C('#04170f'), smooth(1.2, .2, dp) * .6)
    # the field: malachite on the odd rings, each cell its own slice; rhodonite on the even rings; a lapis throne
    ccx, ccy = cell_xy(g.Q, g.R)
    lut = np.random.default_rng(8).normal(0, 1, (21, 21, 2))
    Qc, Rc = np.clip(g.Q, -10, 10) + 10, np.clip(g.R, -10, 10) + 10
    ang_ = np.arctan2(lut[Qc, Rc, 1], lut[Qc, Rc, 0]); dst = 40 + 90 * np.abs(lut[Qc, Rc, 0] * lut[Qc, Rc, 1]).clip(0, 1.4)
    fcx = ccx + np.cos(ang_) * dst; fcy = ccy + np.sin(ang_) * dst
    malc = malachite_field(SH, fcx, fcy, 4.2, 12, warp=.5)
    seed(1831)
    rm = fbm(SH, [(30, .5), (8, .4), (2, .2)])
    rhod = mix(C('#a63e55'), C('#d97a8e'), .5 + .2 * rm)
    rhod = mix(rhod, C('#e7a3ae'), smooth(1.0, 2.0, noise(SH, 12, 1)) * .3)
    d1, _ = crackle(SH, 26, .6); d2, _ = crackle(SH, 9, .4)
    mn = np.clip(smooth(1.6, .2, d1) * smooth(-.2, .6, noise(SH, 14, 1)) + smooth(.8, .1, d2) * .5 * smooth(.6, 1.4, noise(SH, 10, 1)), 0, 1)
    rhod = mix(rhod, C('#1a1210'), mn * .85)
    rhod = shift_by_cell(rhod, g, 21)
    lapis, pyr = st_lapis(23)
    alb = ground.copy()
    odd = g.inside & (g.ring % 2 == 1); even = g.inside & (g.ring % 2 == 0) & (g.ring > 0); th = g.inside & (g.ring == 0)
    alb = np.where(odd[..., None], malc, alb); alb = np.where(even[..., None], rhod, alb); alb = np.where(th[..., None], lapis, alb)
    metal = pyr * th * .8
    h = np.zeros(SH)
    gold_m = np.zeros(SH); gold_h = np.zeros(SH)
    # gilt fillets between the cells (thin) and the rings (thicker), a gilt star on the throne
    fil = np.clip(smooth(.9, .3, g.edge) * g.inside * .8 + smooth(1.8, 1.0, g.rb) * g.inside * (g.fb > 2.5), 0, 1)
    gold_m = np.maximum(gold_m, fil); gold_h += fil * .5
    st = Canvas(N, 3).mask(lambda d, P, ss: [d.polygon([P(CX + (22 if k % 2 == 0 else 9) * math.cos(-math.pi / 2 + k * math.pi / 6), CX + (22 if k % 2 == 0 else 9) * math.sin(-math.pi / 2 + k * math.pi / 6)) for k in range(12)], fill=255)], .4)
    st = st * th
    gold_m = np.maximum(gold_m, st); gold_h += gaussian_filter(st, 2) * 2.2
    # the gilt-bronze laurel band round the field (a flat-topped hexagon), beaded on both edges
    out = ~g.inside
    Ro, Ri = 486, 456
    sdo, sdi = sd_poly(frame_hex(Ro)), sd_poly(frame_hex(Ri))
    band = smooth(-.6, .6, sdo) * smooth(.6, -.6, sdi) * out
    lau, lau_h = laurel_hex(Ri + 4, Ro - 4)
    gold_m = np.maximum(gold_m, band)
    gold_h += band * (1.2 + lau_h * 2.6)
    # the beads along both edges of the band
    for R_, step in ((Ro + 5, 9.6), (Ri - 5, 9.0)):
        bm, bh = beads_on_poly(frame_hex(R_), step, 3.6)
        gold_m = np.maximum(gold_m, bm * out); gold_h = np.maximum(gold_h, bh * out * 2.4 + 1.0 * bm * out)
    # a malachite moulding between the band and the jagged field (the ground as it is) and a gilt line following the field
    gl = smooth(1.2, .4, np.abs(g.fout - 4.5)) * out * (sdi > 8)
    gold_m = np.maximum(gold_m, gl); gold_h += gl * .5
    # palmettes in the corner triangles, laurel swags along the top and bottom margins
    pm, ph = palmettes(g)
    gold_m = np.maximum(gold_m, pm); gold_h += ph
    # the beaded rim round the board and a plain gilt fillet inside it
    rb_m, rb_h = beads_on_poly([(14, 14), (N - 14, 14), (N - 14, N - 14), (14, N - 14)], 10.4, 4.0)
    gold_m = np.maximum(gold_m, rb_m); gold_h = np.maximum(gold_h, rb_h * 2.6)
    fr = smooth(4.5, 3.5, np.abs(dsq - 26))
    gold_m = np.maximum(gold_m, fr); gold_h += fr * 1.0
    rimg = smooth(7, 5, dsq); gold_m = np.maximum(gold_m, rimg); gold_h += rimg * .6
    gold_m = np.clip(gold_m, 0, 1)
    # gilt bronze: matte (mercury gilding) on the grounds, burnished on the highs, darker in the hollows
    hb = gaussian_filter(gold_h, 1.0)
    occ = np.clip(hb - gaussian_filter(hb, 4), -1, 1)
    gilt = mix(C('#8a6426'), C('#efcf7c'), np.clip(.55 + .6 * occ + .1 * noise(SH, 1.2, 1), 0, 1))
    alb = mix(alb, gilt, gold_m)
    rough = .1 + .05 * noise(SH, 20, 1)
    rough = rough * (1 - gold_m) + np.clip(.42 - .5 * occ, .18, .6) * gold_m
    metal = np.maximum(metal, gold_m)
    h = h + gold_h + noise(SH, 1, .02) - smooth(1.2, .2, dp) * .2 * (1 - gold_m)
    return alb, h, np.clip(rough, .06, .9), np.clip(metal, 0, 1)


def beads_on_poly(pts, step, r):
    """beads (half spheres) of radius r every `step` px along a closed polyline: mask and height (0…1)."""
    cv = Canvas(N, 2)
    centres = []
    n = len(pts)
    for i in range(n):
        x0, y0 = pts[i]; x1, y1 = pts[(i + 1) % n]
        L = math.hypot(x1 - x0, y1 - y0); k = max(1, int(round(L / step)))
        for j in range(k): t = j / k; centres.append((x0 + (x1 - x0) * t, y0 + (y1 - y0) * t))
    m = cv.mask(lambda d, P, ss: [dot(d, P, ss, x, y, r) for x, y in centres], .3)
    # height: a dome per bead from the distance to its centre
    pts_a = np.array(centres)
    from scipy.spatial import cKDTree
    yy, xx = np.mgrid[0:N, 0:N].astype(float) + .5
    dd, _ = cKDTree(pts_a).query(np.column_stack([xx.ravel(), yy.ravel()]), workers=-1)
    dd = dd.reshape(SH)
    hh = np.sqrt(np.clip(1 - (dd / r) ** 2, 0, 1))
    return m, hh


def laurel_hex(Ri, Ro):
    """laurel leaves overlapping along each side of the hexagonal band (all pointing one way round), ribbon crossings at the corners."""
    cv = Canvas(N, 3)
    pts_i, pts_o = frame_hex(Ri), frame_hex(Ro)
    mid = [((a[0] + b[0]) / 2, (a[1] + b[1]) / 2) for a, b in zip(pts_i, pts_o)]
    def leaves(d, P, ss):
        for i in range(6):
            x0, y0 = mid[i]; x1, y1 = mid[(i + 1) % 6]
            L = math.hypot(x1 - x0, y1 - y0); a = math.atan2(y1 - y0, x1 - x0); k = int(L / 13)
            nx, ny = -math.sin(a), math.cos(a)
            for j in range(1, k):
                t = j / k; x, y = x0 + (x1 - x0) * t, y0 + (y1 - y0) * t
                for s in (-1, 1):
                    tear(d, P, ss, x - nx * s * 1.5, y - ny * s * 1.5, a + s * .55, 15, 4.6)
    m = cv.mask(leaves, .3)
    dt = distance_transform_edt(m > .5)
    hh = np.clip(dt / 3.0, 0, 1) ** .7
    return m, hh * m


def chased(m, R=3.2, k=2.4):
    """the height of a cast-and-chased ornament: each separate part a rounded pillow (distance to its edge)."""
    dt = distance_transform_edt(m > .5)
    return np.clip(dt / R, 0, 1) ** .7 * k * m


def palmettes(g):
    """gilt-bronze mounts: an anthemion (a fan of nine lobes, cut apart, over two C-scrolls and a boss) in each corner, acanthus
    scrolls running from it along the edges; a laurel swag between rosettes on the top and bottom margins."""
    cv = Canvas(N, 3)
    x0, y0, base = 70, 70, math.pi / 4
    def palm(d, P, ss):
        for k in range(-4, 5):
            a = base + k * .24
            ln = 78 - abs(k) * 7
            tear(d, P, ss, x0 + 10 * math.cos(a), y0 + 10 * math.sin(a), a, ln, 9.5 - abs(k) * .5)
        # cut the lobes apart: fine gaps along the bisectors
        for k in range(-4, 4):
            a = base + (k + .5) * .24
            d.line([P(x0 + 14 * math.cos(a), y0 + 14 * math.sin(a)), P(x0 + 90 * math.cos(a), y0 + 90 * math.sin(a))], fill=0, width=int(1.6 * ss))
    def scrolls(d, P, ss):
        for s_ in (1, -1):
            if s_ == 1:
                pts = bez((x0 + 26, y0 - 4), (x0 + 120, y0 - 34), (x0 + 236, y0 - 18))
            else:
                pts = bez((x0 - 4, y0 + 26), (x0 - 34, y0 + 120), (x0 - 18, y0 + 236))
            poly_line(d, P, ss, pts, 4.2)
            for t in (.18, .36, .54, .72):
                i = int(t * 40); x, y = pts[i]; x2, y2 = pts[i + 1]; a2 = math.atan2(y2 - y, x2 - x)
                tear(d, P, ss, x, y, a2 + s_ * .75, 22 - t * 8, 6.5)
                tear(d, P, ss, x, y, a2 - s_ * .5, 14 - t * 5, 4.5)
            ex, ey = pts[-1]
            curl(d, P, ss, ex, ey, 13, (math.pi / 2) if s_ == 1 else 0, 1.0, 4, s_)
    def boss(d, P, ss):
        dot(d, P, ss, x0, y0, 13)
    def bossring(d, P, ss):
        d.ellipse([*P(x0 - 18, y0 - 18), *P(x0 + 18, y0 + 18)], outline=255, width=int(3 * ss))
    parts = [cv.mask(palm, .3), cv.mask(scrolls, .3), cv.mask(boss, .3), cv.mask(bossring, .3)]
    m4s = [np.maximum.reduce([m, m[:, ::-1], m[::-1, :], m[::-1, ::-1]]) for m in parts]
    # swags on the top / bottom margins: a laurel garland between two rosettes
    cv2 = Canvas(N, 3)
    def swag(d, P, ss):
        yy0 = 70; xs = (330, 694)
        pts = bez((xs[0], yy0), (512, yy0 + 64), (xs[1], yy0), 60)
        for i in range(0, 61):
            x, y = pts[i]; x2, y2 = pts[min(60, i + 1)]; a = math.atan2(y2 - y, x2 - x)
            wdt = 5 + 7 * math.sin(i / 60 * math.pi)
            if i % 2 == 0: tear(d, P, ss, x, y, a + .75, 9 + wdt, 4.0)
            else: tear(d, P, ss, x, y, a - .75, 9 + wdt, 4.0)
    def rosettes(d, P, ss):
        for x in (330, 694):
            for k in range(8):
                a = k * math.pi / 4; tear(d, P, ss, x + 3 * math.cos(a), 70 + 3 * math.sin(a), a, 13, 5)
    def rcentre(d, P, ss):
        for x in (330, 694): dot(d, P, ss, x, 70, 5)
    sw = [cv2.mask(f, .3) for f in (swag, rosettes, rcentre)]
    sw = [np.maximum(m, m[::-1, :]) for m in sw]
    keep = (~g.inside) & (sd_poly(frame_hex(494)) < -3) & (g.dsq > 30)
    allm = np.zeros(SH); hh = np.zeros(SH)
    for m, R_, k_ in zip(m4s + sw, (3.6, 3.0, 6, 2, 2.8, 2.4, 3), (2.6, 2.2, 3.2, 1.6, 1.8, 1.8, 2.6)):
        m = m * keep
        allm = np.maximum(allm, m); hh = np.maximum(hh, chased(m, R_, k_))
    return allm, hh


# =========================================================================================== guilloché enamel
def guilloche():
    seed(1900); g = grid(); yy, xx, dsq = g.yy, g.xx, g.dsq
    X, Y = xx - CX, yy - CX
    rc = np.hypot(X, Y); ang = np.arctan2(Y, X)
    # engine turning: the ground a wavy "moiré" of concentric rings round the centre; each cell a sunburst (blue) or rings (oyster)
    gr_ground = .5 + .5 * np.sin(rc / 2.2 + .9 * np.sin(ang * 16))
    dx, dy = g.dx, g.dy
    ca = np.arctan2(dy, dx); cr = np.hypot(dx, dy)
    sun = .5 + .5 * np.cos(ca * 40)
    sun = sun ** 1.6
    rings = .5 + .5 * np.sin(cr / 1.9)
    barley = .5 + .5 * np.sin(cr / 1.5 + .7 * np.sin(ca * 24))
    # enamel colours: translucent — thicker (darker, richer) over the cuts, thinner (paler, golden) over the crests
    def enamel(light, dark, cut, gold_tint=.12):
        c = mix(C(light), C(dark), cut)
        return mix(c, C('#f1d58a'), (1 - cut) ** 4 * gold_tint)
    blue = enamel('#4b74d6', '#0e1f6e', 1 - sun * .85)
    oyster = mix(enamel('#f9f5ee', '#dcd8e2', 1 - barley * .6, .05), C('#f3e5e2'), .15 * (.5 + .5 * np.sin(cx_ := (xx + yy) / 90)))
    ruby = enamel('#d8283f', '#5c0613', 1 - (.5 + .5 * np.cos(ca * 24)) ** 1.4)
    ground = mix(enamel('#fbf8f2', '#e6ddd6', 1 - gr_ground * .55, .05), C('#f2e6e4'), .14 + .1 * np.sin((xx - yy) / 140))
    odd = g.inside & (g.ring % 2 == 1); even = g.inside & (g.ring % 2 == 0) & (g.ring > 0); th = g.inside & (g.ring == 0)
    alb = np.where(odd[..., None], blue, ground); alb = np.where(even[..., None], oyster, alb); alb = np.where(th[..., None], ruby, alb)
    rough = np.full(SH, .06); metal = np.zeros(SH); h = np.zeros(SH)
    # the enamel is fired flat and polished: only a faint ripple of the cut shows in its surface
    h += (sun * odd + rings * even + gr_ground * (~g.inside)) * .05
    gold_m = np.zeros(SH); gold_h = np.zeros(SH)
    # gold paillons between the cells, a heavier wire between the rings
    w1 = smooth(1.1, .4, g.edge) * g.inside; w2 = smooth(2.2, 1.3, g.rb) * g.inside * (g.fb > 3)
    fil = np.clip(w1 + w2, 0, 1); gold_m = np.maximum(gold_m, fil); gold_h += w1 * .6 + w2 * 1.0
    # the throne: rose-cut diamonds round a pearl, set in gold
    dia_c = [(CX + 17 * math.cos(-math.pi / 2 + k * math.pi / 3), CX + 17 * math.sin(-math.pi / 2 + k * math.pi / 3)) for k in range(6)]
    dm, dh = gems(dia_c, 6.2)
    pm, ph = pearls_at([(CX, CX)], 8.0)
    setting = Canvas(N, 3).mask(lambda d, P, ss: [dot(d, P, ss, x, y, 7.8) for x, y in dia_c] + [dot(d, P, ss, CX, CX, 9.6)], .3)
    gold_m = np.maximum(gold_m, setting * th); gold_h += setting * th * 1.2
    # --- seed pearls round the field (on a flat-topped hexagon) between two gold wires
    out = ~g.inside
    Rp = 470
    sp_c = poly_points(frame_hex(Rp), 11.2)
    spm, sph = pearls_at(sp_c, 4.6)
    wires = (smooth(1.3, .5, np.abs(sd_poly(frame_hex(Rp + 8.5)))) + smooth(1.3, .5, np.abs(sd_poly(frame_hex(Rp - 8.5))))) * out
    gold_m = np.maximum(gold_m, np.clip(wires, 0, 1)); gold_h += wires * 1.0
    # between the field and the pearls: a gold-wire line following the field's jagged edge
    gl = smooth(1.2, .5, np.abs(g.fout - 3.5)) * out * (sd_poly(frame_hex(Rp - 8.5)) > 2)
    gold_m = np.maximum(gold_m, gl); gold_h += gl * .7
    # --- laurel wreaths with ribbon bows in the four corner triangles, swags on the top and bottom margins (chased gold)
    lm, lh = wreaths(g)
    gold_m = np.maximum(gold_m, lm); gold_h += lh
    # --- the border: a band of reeded gold (engine-turned straight lines across it) between plain fillets
    bo, bi = 12, 30
    bm = smooth(bo - .5, bo + .5, dsq) * smooth(bi + .5, bi - .5, dsq)
    along = np.where(np.minimum(yy, N - yy) < np.minimum(xx, N - xx), xx, yy)
    reed = .5 + .5 * np.cos(along / 1.6 * 1.0 + 0)
    gold_m = np.maximum(gold_m, bm); gold_h += bm * (1.0 + reed * .35)
    for dd in (bo - 2.5, bi + 2.5):
        l = smooth(1.5, .6, np.abs(dsq - dd)); gold_m = np.maximum(gold_m, l); gold_h += l * 1.4
    rim = smooth(9, 7, dsq); gold_m = np.maximum(gold_m, rim); gold_h += rim * .8
    gold_m = np.clip(gold_m, 0, 1)
    hb = gaussian_filter(gold_h, .8)
    occ = np.clip(hb - gaussian_filter(hb, 3), -1, 1)
    gold = mix(C('#b48b3a'), C('#f6dc8e'), np.clip(.6 + .5 * occ + .08 * noise(SH, 1, 1), 0, 1))
    alb = mix(alb, gold, gold_m)
    rough = rough * (1 - gold_m) + np.clip(.22 - .2 * occ + .05 * reed * bm, .1, .45) * gold_m
    metal = np.maximum(metal, gold_m)
    h += gold_h
    # pearls and diamonds over everything
    pm_all = np.clip(pm * th + spm * out, 0, 1); ph_all = ph * th + sph * out
    pearl = mix(C('#efe6da'), C('#fffaf2'), ph_all) * (1 + .05 * np.sin((xx + yy) * .9))[..., None]
    pearl = mix(pearl, C('#e9d6e0'), (1 - ph_all) * .35)
    alb = mix(alb, pearl, pm_all); metal = metal * (1 - pm_all); rough = rough * (1 - pm_all) + .2 * pm_all
    h = h * (1 - pm_all) + (1.2 + ph_all * 3.2) * pm_all
    dm = dm * th
    alb = mix(alb, mix(C('#e9eef5'), C('#ffffff'), dh), dm); metal = np.maximum(metal * (1 - dm), dm * .9); rough = rough * (1 - dm) + .04 * dm
    h = h * (1 - dm) + (1.4 + dh * 2.0) * dm
    return alb, h, np.clip(rough, .03, .9), np.clip(metal, 0, 1)


def poly_points(pts, step):
    c = []
    for i in range(len(pts)):
        x0, y0 = pts[i]; x1, y1 = pts[(i + 1) % len(pts)]
        L = math.hypot(x1 - x0, y1 - y0); k = max(1, int(round(L / step)))
        for j in range(k): t = j / k; c.append((x0 + (x1 - x0) * t, y0 + (y1 - y0) * t))
    return c


def pearls_at(centres, r):
    from scipy.spatial import cKDTree
    yy, xx = np.mgrid[0:N, 0:N].astype(float) + .5
    dd, _ = cKDTree(np.array(centres)).query(np.column_stack([xx.ravel(), yy.ravel()]), workers=-1)
    dd = dd.reshape(SH)
    m = smooth(r + .6, r - .6, dd)
    hh = np.sqrt(np.clip(1 - (dd / r) ** 2, 0, 1))
    return m, hh


def gems(centres, r):
    """rose-cut diamonds: a dome of triangular facets (a height made of planes)."""
    from scipy.spatial import cKDTree
    yy, xx = np.mgrid[0:N, 0:N].astype(float) + .5
    dd, ii = cKDTree(np.array(centres)).query(np.column_stack([xx.ravel(), yy.ravel()]), workers=-1)
    dd = dd.reshape(SH); ii = ii.reshape(SH)
    cc = np.array(centres)
    a = np.arctan2(yy - cc[ii, 1], xx - cc[ii, 0])
    sec = (a + math.pi) / (math.pi / 3); fs = np.floor(sec); fr_ = sec - fs - .5
    facet = (1 - dd / r) - np.abs(fr_) * .25 * (dd / r)
    tier = np.where(dd < r * .45, 1 - dd / r * .3, facet)
    m = smooth(r + .6, r - .6, dd)
    return m, np.clip(tier, 0, 1) * m


def wreaths(g):
    """chased gold on the oyster ground: in each corner a laurel wreath tied at the top with a ribbon bow whose tails flutter
    down either side; on the top and bottom margins a laurel swag between two ribbon knots."""
    cv = Canvas(N, 3)
    x0, y0, R = 128, 128, 50
    def wreath(d, P, ss):
        for side in (-1, 1):   # two branches from the bottom, meeting under the bow at the top
            for k in range(15):
                t = k / 14
                a = math.pi / 2 + side * (t * math.pi * .92)
                x, y = x0 + R * math.cos(a), y0 + R * math.sin(a)
                tan = a + side * math.pi / 2
                sz = 1 - t * .35
                tear(d, P, ss, x + 2 * math.cos(a), y + 2 * math.sin(a), tan + .6, 15 * sz + 3, 4.8 * sz + .8)
                tear(d, P, ss, x - 2 * math.cos(a), y - 2 * math.sin(a), tan - .6, 13 * sz + 3, 4.2 * sz + .8)
            for k in (3, 7, 11):
                a = math.pi / 2 + side * (k / 14 * math.pi * .92)
                dot(d, P, ss, x0 + (R + 9) * math.cos(a), y0 + (R + 9) * math.sin(a), 2.8)
    def stems(d, P, ss):
        for side in (-1, 1):
            pts = [(x0 + R * math.cos(math.pi / 2 + side * t * math.pi * .92), y0 + R * math.sin(math.pi / 2 + side * t * math.pi * .92)) for t in np.linspace(0, 1, 30)]
            poly_line(d, P, ss, pts, 2.2)
    def bow(d, P, ss):
        bx, by = x0, y0 - R - 2
        for s_ in (-1, 1):
            loop = bez((bx, by), (bx + s_ * 34, by - 30), (bx + s_ * 30, by + 2)) + bez((bx + s_ * 30, by + 2), (bx + s_ * 16, by + 6), (bx, by))
            d.polygon([P(x, y) for x, y in loop], fill=255)
    def tails(d, P, ss):
        bx, by = x0, y0 - R - 2
        for s_ in (-1, 1):
            pts = bez((bx, by), (bx + s_ * 46, by + 30), (bx + s_ * 62, by + 92))
            for i in range(len(pts) - 1):
                w = 6.5 - i * .1
                d.line([P(*pts[i]), P(*pts[i + 1])], fill=255, width=int(w * ss))
    def knot(d, P, ss): dot(d, P, ss, x0, y0 - R - 2, 6)
    parts = [(cv.mask(wreath, .3), 2.6, 1.8), (cv.mask(stems, .3), 1.2, 1.0), (cv.mask(bow, .3), 4, 1.6), (cv.mask(tails, .3), 2.5, 1.3), (cv.mask(knot, .3), 4, 2.2)]
    cv2 = Canvas(N, 3)
    def swag(d, P, ss):
        yy0 = 62; xs = (318, 706)
        pts = bez((xs[0], yy0), (512, yy0 + 72), (xs[1], yy0), 64)
        for i in range(0, 65):
            x, y = pts[i]; x2, y2 = pts[min(64, i + 1)]; a = math.atan2(y2 - y, x2 - x)
            wdt = 4 + 6 * math.sin(i / 64 * math.pi)
            tear(d, P, ss, x, y, a + (.8 if i % 2 == 0 else -.8), 8 + wdt, 3.6)
    def knots(d, P, ss):
        for x in (318, 706):
            for s_ in (-1, 1):
                loop = bez((x, 62), (x + s_ * 20, 40), (x + s_ * 16, 62)) + bez((x + s_ * 16, 62), (x + s_ * 8, 64), (x, 62))
                d.polygon([P(a, b) for a, b in loop], fill=255)
                poly_line(d, P, ss, bez((x, 62), (x + s_ * 6, 80), (x + s_ * 16, 96)), 3.2)
            dot(d, P, ss, x, 62, 4.2)
    parts += [(np.maximum(m, m[::-1, :]), r_, k_) for m, r_, k_ in ((cv2.mask(swag, .3), 2.4, 1.6), (cv2.mask(knots, .3), 3, 1.6))]
    keep = (~g.inside) & (sd_poly(frame_hex(482)) < -3) & (g.dsq > 34)
    allm = np.zeros(SH); hh = np.zeros(SH)
    for i, (m, R_, k_) in enumerate(parts):
        if i < 5: m = np.maximum.reduce([m, m[:, ::-1], m[::-1, :], m[::-1, ::-1]])
        m = m * keep
        allm = np.maximum(allm, m); hh = np.maximum(hh, chased(m, R_, k_))
    return allm, hh


# =========================================================================================== sides (u along the edge, v up)
def sides():
    W, H = 1024, 96
    yy, xx = np.mgrid[0:H, 0:W].astype(float) + .5
    v = 1 - yy / H     # 0 bottom, 1 top
    out = {}
    def lin(a, b, t): return mix(C(a), C(b), t)
    def gn(s, aniso=None):
        x = GA.rng.standard_normal((H, W)); x = gaussian_filter(x, aniso if aniso else s, mode='wrap'); return x / (x.std() + 1e-9)
    # pietra: an ebony frame, a gilt bead along the top, a fine gilt line low down
    seed(7001)
    eb = lin('#0d0a09', '#2a1e17', .35 + .14 * gn(0, (1, 40)) + .08 * gn(0, (.6, 120)))
    hgt = np.zeros((H, W)); gm = np.zeros((H, W))
    bead = smooth(.03, 0, np.abs(v - .86)) ; gm = np.maximum(gm, smooth(.06, .03, np.abs(v - .86))); hgt += np.sqrt(np.clip(1 - ((v - .86) / .06) ** 2, 0, 1)) * 2
    gl = smooth(.012, .004, np.abs(v - .2)); gm = np.maximum(gm, gl)
    gold = lin('#9a7330', '#e9c873', .55 + .2 * gn(1))
    out['pietra'] = (mix(eb, gold, gm), hgt, gm)
    # tunbridge: rosewood, a holly line and a band of mosaic "cube" stickware along the middle
    seed(7002)
    rw = lin('#3a160d', '#5a2618', .4 + .15 * gn(0, (.8, 60)) + .1 * gn(0, (3, 200)))
    rw = mix(rw, C('#0d0604'), np.clip(gn(0, (1, 80)) - 1.2, 0, 1) * .6)
    col = rw.copy(); hgt = np.zeros((H, W))
    t = 6.0
    band = (v > .38) & (v < .62)
    ti = np.floor((v - .38) / .24 * 4).astype(int); tj = np.floor(xx / t).astype(int)
    pal = [C('#efe8d6'), C('#151110'), C('#b0302a'), C('#4f7436'), C('#d9b25a')]
    k = ((tj + ti * 2) % 5)
    tess = np.array(pal)[np.clip(k, 0, 4)]
    fy = ((v - .38) / .24 * 4) % 1; fx = (xx / t) % 1
    grout = smooth(.12, .03, np.minimum(np.minimum(fx, 1 - fx), np.minimum(fy, 1 - fy)))
    tess = mix(tess, C('#2a1f18'), grout * .6)
    col = np.where(band[..., None], tess, col)
    for vv, c_ in ((.66, '#efe8d6'), (.34, '#efe8d6'), (.92, '#efe8d6')):
        l = smooth(.012, .004, np.abs(v - vv)); col = mix(col, C(c_), l)
    hgt -= grout * band * .3
    out['tunbridge'] = (col, hgt, np.zeros((H, W)))
    # malachite: gilt bronze above and below (a bead and a reed), a malachite band in between
    seed(7003)
    mal = malachite_side(H, W)
    gm = ((v > .74) | (v < .2)).astype(float)
    hgt = np.zeros((H, W))
    hgt += np.sqrt(np.clip(1 - ((v - .87) / .1) ** 2, 0, 1)) * 3 * (v > .74)
    reed = (.5 + .5 * np.cos((v - .1) / .2 * math.pi * 6)) * (v < .2)
    hgt += reed * 1.2
    bd = (.5 + .5 * np.cos(xx / 6.0 * 2 * math.pi)) * (np.abs(v - .87) < .1)
    hgt += bd * 1.5
    gold = lin('#8a6426', '#efcf7c', np.clip(.5 + .3 * (hgt - gaussian_filter(hgt, 3)) + .1 * gn(1), 0, 1))
    out['malachite'] = (mix(mal, gold, gm), hgt, gm)
    # guilloche: engine-turned gold (a wave pattern), a band of blue enamel with a row of pearls
    seed(7004)
    wave = .5 + .5 * np.sin(xx / 2.2 + 3 * np.sin(v * 9))
    gold = lin('#b48b3a', '#f6dc8e', .55 + .3 * (wave - .5))
    en = (v > .42) & (v < .7)
    blue = mix(C('#4b74d6'), C('#0e1f6e'), 1 - (.5 + .5 * np.cos(xx / 1.6)) * .8)
    col = np.where(en[..., None], blue, gold)
    pd = np.hypot((xx % 12) - 6, (v - .56) * H)
    pr = smooth(5.2, 4.2, pd) * en
    pearl = mix(C('#efe6da'), C('#fffaf2'), np.sqrt(np.clip(1 - (pd / 5) ** 2, 0, 1)))
    col = mix(col, pearl, pr)
    gm = (~en).astype(float)
    hgt = wave * .3 * gm + np.sqrt(np.clip(1 - (pd / 5) ** 2, 0, 1)) * 2.2 * en
    out['guilloche'] = (col, hgt, gm * (1 - pr))
    for k, (col, hgt, gm) in out.items():
        save(col, f'3d-{k}-s.webp', 90)
        gy, gx = np.gradient(gaussian_filter(hgt, .7))
        n = np.dstack([-gx, gy, np.ones_like(hgt)]); n /= np.linalg.norm(n, axis=2, keepdims=True)
        save((n * .5 + .5) * 255, f'3d-{k}-sn.webp', 92)
        rgh = {'pietra': .22, 'tunbridge': .32, 'malachite': .14, 'guilloche': .08}[k]
        save(np.dstack([np.full_like(hgt, 255.), (rgh * (1 - gm) + .28 * gm) * 255, gm * 255]), f'3d-{k}-sr.webp', 90)


def malachite_side(H, W):
    yy, xx = np.mgrid[0:H, 0:W].astype(float) + .5
    t = (yy * 3 + np.sin(xx / 40) * 20 + GA.noise((H, W), 0, 1, aniso=(4, 30)) * 8) / 4.5
    f = t - np.floor(t); ri = np.floor(t).astype(int); ri -= ri.min()
    r2 = np.random.default_rng(3); tone = r2.uniform(0, 1, ri.max() + 2)
    base = mix(C('#13704a'), C('#3fae7e'), tone[ri][..., None] * np.ones(3))
    return mix(base, C('#06301f'), smooth(.5, .56, f)[..., None] * np.ones(3) * .7)


BOARDS = {'pietra': pietra, 'tunbridge': tunbridge, 'malachite': malachite, 'guilloche': guilloche}


def board(k, preview=None):
    alb, h, rough, metal = BOARDS[k]()
    exp_maps(f'3d-{k}', alb, h, rough, metal, k=1.3)
    if preview:
        col = preview_shade(alb, h, metal)
        Image.fromarray(np.clip(col, 0, 255).astype(np.uint8)).save(preview)


if __name__ == '__main__':
    want = sys.argv[1:]
    for k in BOARDS:
        if k in want: board(k, f'/tmp/agprev-{k}.png')
    if 'sides' in want: sides()
    if 'pieces' in want:
        import gen_art_lux_pc
        gen_art_lux_pc.main()
