#!/usr/bin/env python3
"""The four historical / premium 3D boards and piece faces of Agon (2026-12-10), after gen_art.py's 3D maps:
  img/3d-<look>-c|n|r.webp   1024 px top of the board: unlit albedo, normal map of the height field, G roughness / B metalness
  img/3d-<look>-s.webp       the board's sides (u along the edge, v up), img/3d-<look>-sn.webp their normal map
  img/3p-<set>-<1|2>-<g|q>-c|n|r.webp   512 px faces of the pieces (g = the guard's disc, q = the queen's hexagon)
  boards:
    pietra     Florence, 17th c. — a pietra dura table top: Belgian black marble, every cell a slice of hardstone (lapis, Siena
               yellow, Sicilian jasper, alabaster, verde antico), gilt-bronze fillets between the rings, a carnelian flower on the
               throne; round the field flat inlaid flowers as on the Florentine brooches (banded agate and white chalcedony
               petals, malachite and olive-jasper leaves, coral and turquoise), a dove on each long margin, the black ground laid
               in slabs, a running key of black marble in a giallo antico border
    slate      modern — the 2D page's slate board as a slab: honed slate in two greys, V-grooves cut to the pale stone, a double
               groove round the field, a brushed-brass hexagon on the throne, a brass hairline, a pale chamfer (2048 px colour)
    boulle     Paris, Louis XIV — Boulle marquetry: red tortoiseshell and engraved brass cut together (brass fleurons in the shell
               cells, shell fleurons in the brass ones), pewter stringing, Bérain rinceaux and lambrequins, a brass sunburst throne
    guilloche  a court jeweller's work, c. 1900 — translucent enamel over engine-turned gold: royal blue and oyster-white rings,
               a ruby throne set with rose-cut diamonds, seed pearls round the field, gold laurel wreaths on the oyster ground
  sets (faces):
    onyx    white and black onyx, a pietra dura flower on the face, gold crown (3D) on the queens
    mosaic  holly and rosewood, a Tunbridge mosaic rose on the face, a mosaic crown on the queens
    boulle  White brass with a red-shell fleuron, Black red shell with a brass fleuron
    enamel  oyster-white and midnight-blue enamel over guilloché, gold bezel, seed pearls round the queens
python3 agon/tools/gen_art_lux.py [pietra] [slate] [boulle] [guilloche] [pieces] [sides] [preview <out.png>]"""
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
    # --- the outer border: a band of giallo antico with a running key of black marble let into it, a lapis lozenge on black
    #     at each corner, gilt fillets either side (the Siena laid in short lengths: a hairline joint every key)
    bo, bi = 14, 44
    sien = st_siena(39)
    bmask = smooth(bo - .6, bo + .6, dsq) * smooth(bi + .6, bi - .6, dsq)
    alb = mix(alb, sien, bmask)
    key = greek_key(g, bo + 3, bi - 3, 30.0)
    alb = mix(alb, black * .9, key * bmask)
    edge_k = np.clip(key * (1 - key) * 4, 0, 1)
    alb = mix(alb, C('#120e0b'), edge_k * .6)
    h -= edge_k * .3
    along = np.where(np.minimum(yy, N - yy) < np.minimum(xx, N - xx), xx, yy)
    cuts = smooth(.9, .3, np.abs(((along - bi - 4) % 61.7) - 30.85)) * bmask * (1 - key)
    alb = mix(alb, C('#5a3c18'), cuts * .5)
    corner = (np.minimum(xx, N - xx) < bi + 2) & (np.minimum(yy, N - yy) < bi + 2)
    cxx = np.where(xx < N / 2, (bo + bi) / 2, N - (bo + bi) / 2); cyy = np.where(yy < N / 2, (bo + bi) / 2, N - (bo + bi) / 2)
    loz = (np.abs(xx - cxx) + np.abs(yy - cyy))
    lzm = smooth(13.5, 12.3, loz) * corner
    alb = mix(alb, black, corner * bmask)       # the corner squares: black
    alb = mix(alb, lapis, lzm)
    fil = np.maximum(fil, (smooth(1.6, .6, np.abs(dsq - bo)) + smooth(1.6, .6, np.abs(dsq - bi))) * (dsq > 6))
    fil = np.maximum(fil, smooth(1.2, .4, np.abs(loz - 13.3)) * corner)
    # --- the black ground round the field is itself laid in irregular slabs (fine joints, each slab its own tone)
    out_g = (~g.inside) & (sd_poly(frame_hex(452)) < -1.5) & (dsq > bi + 1)
    out_g = out_g | ((~g.inside) & (sd_poly(frame_hex(452)) > 1.5) & (g.fout > 1.5))
    r2 = np.random.default_rng(77)
    pts = r2.uniform(0, N, (90, 2))
    from scipy.spatial import cKDTree
    dd2, ll2 = cKDTree(pts).query(np.dstack([yy, xx]).reshape(-1, 2), k=2)
    lab = ll2[:, 0].reshape(SH)
    tone = r2.uniform(.9, 1.12, 90)
    # the joint between two slabs: half the difference of the distances to the two nearest slab centres, scaled to px
    p1, p2 = pts[ll2[:, 0]], pts[ll2[:, 1]]
    gap = ((dd2[:, 1] ** 2 - dd2[:, 0] ** 2) / (2 * np.hypot(*(p2 - p1).T) + 1e-9)).reshape(SH)
    seam = smooth(.75, .25, gap)
    shifted = shift_by_cell(black, type('G', (), {'Q': (lab % 21) - 10, 'R': (lab // 21) - 10})(), 78)
    alb = np.where(out_g[..., None], shifted * tone[lab][..., None], alb)
    alb = mix(alb, C('#2a2826'), seam * out_g * .4)
    h -= seam * out_g * .25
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


# ---- pietra dura ornament: every flower, leaf and stem a flat slice of stone, cut and laid into the black marble
class Inlay:
    """pieces drawn as supersampled masks; each gets its own slice of its stone, oriented along the piece (as a cutter would
    choose the banding of an agate to run across a petal), with a hair of black mastic round it. Flat: the top is polished."""
    def __init__(self, seedv, S=1):
        """S: drawn S times finer than the board's 1024 px (coordinates stay in board px)."""
        self.rg = np.random.default_rng(seedv); self.S = S; self.NS = N * S
        seed(seedv)
        sh2 = (self.NS, self.NS)
        self.n1 = noise(sh2, 9 * S, 1); self.n2 = noise(sh2, 2.5 * S, 1); self.n3 = noise(sh2, 24 * S, 1); self.n4 = noise(sh2, 1.0 * S, 1)
        self.P = []
    def add(self, fn, kind, x0, y0, a, **kw):
        self.P.append((fn, kind, x0, y0, a, kw))
    def mirrored(self, mode):
        """the same pieces mirrored: 'x' left↔right, 'y' top↔bottom, 'xy' both."""
        out = []
        for fn, kind, x0, y0, a, kw in self.P:
            def f2(d, P, ss, fn=fn):
                if mode == 'x': Q = lambda x, y: P(N - x, y)
                elif mode == 'y': Q = lambda x, y: P(x, N - y)
                else: Q = lambda x, y: P(N - x, N - y)
                fn(d, Q, ss)
            if mode == 'x': out.append((f2, kind, N - x0, y0, math.pi - a, kw))
            elif mode == 'y': out.append((f2, kind, x0, N - y0, -a, kw))
            else: out.append((f2, kind, N - x0, N - y0, a + math.pi, kw))
        return out
    def stone(self, kind, u, v, sl, kw):
        rg = self.rg
        n1, n2, n3, n4 = (f[sl] for f in self.sh)
        ones = np.ones(u.shape + (3,))
        if kind == 'agate':      # banded agate: bands running across the piece, slightly bowed, of uneven width
            bc = u * kw.get('f', 1.0) + .008 * v * v * rg.uniform(-1, 1) + 2.2 * n1 + .5 * n2
            p1, p2 = rg.uniform(0, 6, 2)
            s1 = .5 + .5 * np.sin(bc * .42 + p1); s2 = .5 + .5 * np.sin(bc * 1.25 + p2)
            val = .6 * s1 + .4 * s2
            pal = [C('#6e3b25'), C('#a8653f'), C('#cf9a6e'), C('#e7d3bb'), C('#f1e8da')]
            if rg.uniform() < .35: pal = [C('#5d4a4c'), C('#8f7476'), C('#b9a3a3'), C('#ddd0cc'), C('#efe8e2')]
            t = np.clip(val, 0, 1) * (len(pal) - 1); i = np.clip(t.astype(int), 0, len(pal) - 2); f = (t - i)[..., None]
            col = np.choose(i[..., None] * ones.astype(int), pal[:-1]) if False else None
            stack = np.stack(pal)                  # (k,3)
            col = stack[i] * (1 - f) + stack[i + 1] * f
            line = smooth(.86, .97, s2) * smooth(.25, .6, s1)
            col = mix(col, C('#5a301e'), line * .55)
            return col * (1 + .04 * n4)[..., None]
        if kind == 'white':      # white chalcedony / alabaster: milky, cloudy, a yellow stain where it was cut near the rind
            col = mix(C('#ece3cf'), C('#fbf7ee'), np.clip(.55 + .3 * n1 + .15 * n2, 0, 1))
            stain = smooth(kw.get('st', 6.0), 0, u) * .35 if kw.get('st') else 0
            return mix(col, C('#d9c486'), stain) * kw.get('dim', 1.0)
        if kind == 'mal':        # malachite: tight concentric bands round a centre off the piece
            cx, cy = kw.get('c', (0.0, -1.0)); L = kw.get('L', 20)
            r = np.hypot(u - cx * L, v - cy * L) + 3.2 * n1 + .9 * n2
            ph = r / rg.uniform(2.6, 3.4)
            val = .5 + .5 * np.sin(2 * math.pi * ph)
            broad = .5 + .5 * np.sin(r / 7.0 + rg.uniform(0, 6))
            col = mix(C('#0a4a31'), C('#2f9c66'), np.clip(val ** 1.6 * (.55 + .45 * broad), 0, 1))
            return mix(col, C('#86d6a6'), smooth(.93, .99, val) * .6 * broad)
        if kind == 'coral':
            t = np.clip(.5 + .28 * n1 + .1 * n2 + .02 * u, 0, 1)
            return mix(C('#cc5a3a'), C('#ef9a75'), t) * (1 + .03 * n4)[..., None]
        if kind == 'turq':
            col = mix(C('#4fb3b4'), C('#9fe0d8'), np.clip(.55 + .35 * n1 + .15 * n2, 0, 1))
            spot = smooth(.9, 1.4, n2 + .5 * n4) * .5
            return mix(col, C('#3d8d93'), spot)
        if kind == 'olive':      # olive jasper (the leaves of the Florentine brooches): fibrous streaks along the leaf
            st = .5 + .5 * np.sin(v * 1.35 + 2.6 * n1 + .8 * n4)
            col = mix(C('#566128'), C('#99984e'), np.clip(.35 + .45 * st + .2 * n2, 0, 1))
            return col
        if kind == 'moon':       # moonstone: a blue sheen
            r = np.hypot(u, v) / kw.get('r', 4)
            return mix(C('#eef0fb'), C('#9aa8e6'), np.clip(r, 0, 1) ** 1.5 * .8)
        if kind == 'lapis':
            col = mix(C('#16307e'), C('#2f55b8'), np.clip(.5 + .35 * n1 + .2 * n2, 0, 1))
            return mix(col, C('#c9b46a'), smooth(1.55, 1.9, n4 + .6 * n2) * .8)
        if kind == 'yellow':     # giallo antico
            return mix(C('#c98d2a'), C('#f0c35e'), np.clip(.55 + .3 * n1 + .15 * n2, 0, 1))
        return ones * C('#888888')
    def render(self, extra=()):
        self.sh = (self.n1, self.n2, self.n3, self.n4)
        S, NS = self.S, self.NS
        ssv = 3 if S == 1 else 2
        def maskS(fn):
            im = Image.new('L', (NS * ssv, NS * ssv), 0); d = ImageDraw.Draw(im)
            fn(d, lambda x, y: (x * S * ssv, y * S * ssv), S * ssv)
            return gaussian_filter(np.asarray(im.resize((NS, NS), Image.LANCZOS)).astype(float) / 255, .3 * S)
        alb = np.zeros((NS, NS, 3)); m_all = np.zeros((NS, NS)); hh = np.zeros((NS, NS)); edge = np.zeros((NS, NS))
        yy, xx = (np.mgrid[0:NS, 0:NS].astype(float) + .5) / S
        for fn, kind, x0, y0, a, kw in list(self.P) + list(extra):
            m = maskS(fn)
            ys, xs = np.nonzero(m > .01)
            if len(ys) == 0: continue
            sl = (slice(max(0, ys.min() - 2), min(NS, ys.max() + 3)), slice(max(0, xs.min() - 2), min(NS, xs.max() + 3)))
            # a fresh slice of the stone for every piece: shift the noise fields
            oy, ox = self.rg.integers(0, NS, 2)
            ysl = (np.arange(sl[0].start, sl[0].stop)[:, None] + oy) % NS; xsl = (np.arange(sl[1].start, sl[1].stop)[None, :] + ox) % NS
            self.sh = tuple(f[ysl, xsl] for f in (self.n1, self.n2, self.n3, self.n4))
            X, Y = xx[sl] - x0, yy[sl] - y0
            u = X * math.cos(a) + Y * math.sin(a); v = -X * math.sin(a) + Y * math.cos(a)
            col = self.stone(kind, u, v, (slice(None), slice(None)), kw)
            mm = m[sl]
            alb[sl] = mix(alb[sl], col, mm)
            m_all[sl] = np.maximum(m_all[sl], mm)
            e = np.clip(mm * (1 - mm) * 4.4, 0, 1)
            edge[sl] = np.maximum(edge[sl] * (1 - mm), e)
        alb = mix(alb, C('#0d0b0a'), edge * .9)
        hh -= edge * .35
        return alb, m_all, hh


def petal_shape(d, P, ss, x, y, a, L, W, tip=.0, part=None, split=.5):
    """a petal: rounded, widest at 60%, from (x, y) along a; part 'base' / 'tip' cuts it across at split (two stones)."""
    n = 30; pts = []
    for k in range(n + 1):
        t = k / n; w = W * (math.sin(math.pi * min(1, t * .92 + .04)) ** .75) * (1 - tip * t ** 3)
        pts.append((t, w))
    ca, sa = math.cos(a), math.sin(a)
    def side(sg, ts):
        return [P(x + ca * t * L - sa * sg * w, y + sa * t * L + ca * sg * w) for t, w in ts]
    if part == 'base': ts = [p for p in pts if p[0] <= split] + [(split, W * (math.sin(math.pi * min(1, split * .92 + .04)) ** .75))]
    elif part == 'tip': ts = [(split, W * (math.sin(math.pi * min(1, split * .92 + .04)) ** .75))] + [p for p in pts if p[0] >= split]
    else: ts = pts
    poly = side(1, ts) + side(-1, ts)[::-1]
    d.polygon(poly, fill=255)


def leaf_shape(d, P, ss, x, y, a, L, W, bend=0.0):
    """a pointed leaf, slightly curved by bend (px of the tip off the axis)."""
    n = 30; s1 = []; s2 = []
    ca, sa = math.cos(a), math.sin(a)
    for k in range(n + 1):
        t = k / n; w = W * math.sin(math.pi * t) ** .8 * (1 - .25 * t)
        off = bend * t * t
        cxp = x + ca * t * L - sa * off; cyp = y + sa * t * L + ca * off
        s1.append(P(cxp - sa * w, cyp + ca * w)); s2.append(P(cxp + sa * w, cyp - ca * w))
    d.polygon(s1 + s2[::-1], fill=255)


def pietra_sprays(g, S=1):
    """the corners and the top / bottom margins of the black marble, inlaid as the Florentine workshops' brooches and table
    tops were: big flat flowers of banded agate and white chalcedony, malachite and olive-jasper leaves, coral and turquoise
    forget-me-nots, thin stems of white stone; a white dove on a malachite sprig in the middle of the top and bottom margins.
    Drawn for the top-left corner and mirrored."""
    I = Inlay(1622, S)
    # stems first (under everything): thin strips of white stone
    def stem(pts, w):
        return lambda d, P, ss: poly_line(d, P, ss, pts, w)
    S0 = bez((66, 66), (82, 112), (128, 130))
    S1 = bez((128, 130), (214, 142), (236, 74))
    S2 = bez((128, 130), (142, 214), (74, 236))
    S3_ = bez((236, 74), (292, 36), (372, 70))
    S4 = bez((74, 236), (36, 292), (70, 372))
    for s_, w in ((S0, 3.6), (S1, 3.0), (S2, 3.0), (S3_, 2.4), (S4, 2.4)):
        I.add(stem(s_, w), 'white', s_[0][0], s_[0][1], math.atan2(s_[-1][1] - s_[0][1], s_[-1][0] - s_[0][0]))
    # leaves along the stems: malachite and olive jasper, alternately
    k = 0
    for s_, ts, L, W in ((S1, (.55, .8), 30, 10), (S2, (.55, .8), 30, 10), (S3_, (.25, .6, .9), 27, 9), (S4, (.25, .6, .9), 27, 9)):
        for j, t in enumerate(ts):
            i = int(t * 40); x, y = s_[i]; x2, y2 = s_[min(40, i + 1)]; a0 = math.atan2(y2 - y, x2 - x)
            sg = 1 if (j + k) % 2 == 0 else -1
            a = a0 + sg * .95
            kind = 'mal' if (j + k) % 2 == 0 else 'olive'
            I.add(lambda d, P, ss, x=x, y=y, a=a, L=L, W=W, sg=sg: leaf_shape(d, P, ss, x, y, a, L, W, bend=sg * 4), kind, x, y, a,
                  c=(rng().uniform(.2, .8), 1.6 * sg), L=L)
        k += 1
    # big leaves under the main flower
    for a, kind, b in ((math.radians(15), 'mal', 7), (math.radians(75), 'mal', -7), (math.radians(-28), 'olive', -5), (math.radians(118), 'olive', 5)):
        x, y = 128 + math.cos(a) * 40, 130 + math.sin(a) * 40
        I.add(lambda d, P, ss, x=x, y=y, a=a, b=b: leaf_shape(d, P, ss, x, y, a, 46, 14, bend=b), kind, x, y, a, c=(.5, 1.8), L=46)
    # the main flower (as the first brooch): six petals, each cut from two stones — banded agate at the heart, white at the tip
    cx0, cy0 = 128, 130
    for j in range(6):
        a = math.radians(45 + 30) + j * math.pi / 3
        x, y = cx0 + math.cos(a) * 9, cy0 + math.sin(a) * 9
        sp = .5 if j % 2 == 0 else .62
        I.add(lambda d, P, ss, x=x, y=y, a=a, sp=sp: petal_shape(d, P, ss, x, y, a, 50, 15.5, part='base', split=sp), 'agate', x, y, a, f=1.0)
        I.add(lambda d, P, ss, x=x, y=y, a=a, sp=sp: petal_shape(d, P, ss, x, y, a, 50, 15.5, part='tip', split=sp), 'white', x, y, a)
    I.add(lambda d, P, ss: dot(d, P, ss, cx0, cy0, 9.5), 'coral', cx0, cy0, .7)
    I.add(lambda d, P, ss: dot(d, P, ss, cx0, cy0, 4.5), 'mal', cx0, cy0, .7, c=(.4, .9), L=6)
    # second flowers at the ends of the side stems (as the second brooch): five coral petals round a malachite heart
    for (fx, fy) in ((236, 74), (74, 236)):
        for j in range(5):
            a = -math.pi / 2 + j * 2 * math.pi / 5 + (0 if fx > fy else .3)
            x, y = fx + math.cos(a) * 3, fy + math.sin(a) * 3
            I.add(lambda d, P, ss, x=x, y=y, a=a: petal_shape(d, P, ss, x, y, a, 23, 12), 'coral', x, y, a)
        I.add(lambda d, P, ss, fx=fx, fy=fy: dot(d, P, ss, fx, fy, 6.5), 'mal', fx, fy, 0, c=(.6, .6), L=8)
    # forget-me-nots of turquoise and turquoise buds
    for (fx, fy, r) in ((178, 62, 7), (62, 178, 7), (330, 54, 6), (54, 330, 6), (178, 168, 6.5)):
        for j in range(5):
            a = -math.pi / 2 + j * 2 * math.pi / 5
            x, y = fx + math.cos(a) * r * .95, fy + math.sin(a) * r * .95
            I.add(lambda d, P, ss, x=x, y=y, r=r: dot(d, P, ss, x, y, r * .62), 'turq', x, y, a)
        I.add(lambda d, P, ss, fx=fx, fy=fy, r=r: dot(d, P, ss, fx, fy, r * .3), 'coral', fx, fy, 0)
    for (bx, by, a) in ((372, 70, 0.05), (70, 372, math.pi / 2 - .05), (300, 50, -.6), (50, 300, math.pi / 2 + .6)):
        I.add(lambda d, P, ss, bx=bx, by=by, a=a: petal_shape(d, P, ss, bx - math.cos(a) * 4, by - math.sin(a) * 4, a, 14, 6.5), 'turq', bx, by, a)
    for (bx, by, a) in ((420, 64, -.15), (64, 420, math.pi / 2 + .15)):
        I.add(lambda d, P, ss, bx=bx, by=by, a=a: petal_shape(d, P, ss, bx, by, a, 16, 6.5, tip=.4), 'coral', bx, by, a)
        I.add(lambda d, P, ss, bx=bx, by=by, a=a: leaf_shape(d, P, ss, bx, by, a + math.pi + .5, 14, 4.5), 'olive', bx, by, a + math.pi + .5)
        I.add(lambda d, P, ss, bx=bx, by=by, a=a: leaf_shape(d, P, ss, bx, by, a + math.pi - .5, 14, 4.5), 'olive', bx, by, a + math.pi - .5)
    pieces = list(I.P)
    I.P = pieces + I.mirrored('x') + [p for p in []]
    I.P = pieces + I.mirrored('x')
    I.P = I.P + Inlay_mirror(I.P, 'y')
    # the dove on a sprig in the middle of the top margin (and, turned, of the bottom)
    D = []
    def dv(fn, kind, x0, y0, a, **kw): D.append((fn, kind, x0, y0, a, kw))
    dx, dy = 512, 72
    sprig = bez((dx - 46, dy + 12), (dx - 4, dy + 34), (dx + 46, dy + 8))
    dv(stem(sprig, 2.2), 'white', dx - 46, dy + 14, 0)
    for (t, sg) in ((.12, -1), (.3, 1), (.7, -1), (.88, 1)):
        i = int(t * 40); x, y = sprig[i]; x2, y2 = sprig[i + 1]; a0 = math.atan2(y2 - y, x2 - x)
        a = a0 + sg * 1.0 + (math.pi if t > .5 else 0) * 0
        dv(lambda d, P, ss, x=x, y=y, a=a, sg=sg: leaf_shape(d, P, ss, x, y, a, 17, 5.5, bend=sg * 2), 'mal', x, y, a, c=(.5, 1.5 * sg), L=17)
    dv(lambda d, P, ss: dot(d, P, ss, dx + 2, dy + 22, 4.2), 'moon', dx + 2, dy + 22, 0, r=4.2)
    def body(d, P, ss):    # head, breast and tail in one piece
        pts = [(dx - 30, dy - 4), (dx - 22, dy - 12), (dx - 12, dy - 10), (dx - 2, dy - 2), (dx + 14, dy + 2), (dx + 34, dy - 6),
               (dx + 40, dy - 4), (dx + 30, dy + 4), (dx + 12, dy + 12), (dx - 6, dy + 12), (dx - 20, dy + 6), (dx - 34, dy + 0)]
        d.polygon([P(x, y) for x, y in pts], fill=255)
        cx_, cy_ = P(dx - 22, dy - 6); d.ellipse([cx_ - 8 * ss, cy_ - 8 * ss, cx_ + 8 * ss, cy_ + 8 * ss], fill=255)
    def beak(d, P, ss): d.polygon([P(dx - 29, dy - 9), P(dx - 38, dy - 5), P(dx - 29, dy - 3)], fill=255)
    def wing_far(d, P, ss):
        d.polygon([P(x, y) for x, y in ((dx - 6, dy - 4), (dx - 6, dy - 18), (dx - 1, dy - 30), (dx + 3, dy - 27), (dx + 6, dy - 31),
                                        (dx + 8, dy - 25), (dx + 12, dy - 26), (dx + 11, dy - 14), (dx + 8, dy - 6))], fill=255)
    def wing_near(d, P, ss):
        d.polygon([P(x, y) for x, y in ((dx - 8, dy - 1), (dx - 1, dy - 15), (dx + 9, dy - 27), (dx + 21, dy - 36), (dx + 25, dy - 31),
                                        (dx + 30, dy - 35), (dx + 32, dy - 29), (dx + 38, dy - 31), (dx + 36, dy - 24), (dx + 41, dy - 23),
                                        (dx + 33, dy - 14), (dx + 22, dy - 6), (dx + 10, dy + 1), (dx + 2, dy + 4))], fill=255)
    dv(wing_far, 'white', dx, dy - 20, -1.2, dim=.86)
    dv(body, 'white', dx - 30, dy, 0)
    dv(beak, 'coral', dx - 30, dy - 6, math.pi)
    dv(wing_near, 'white', dx - 6, dy, -.8)
    dv(lambda d, P, ss: dot(d, P, ss, dx - 24, dy - 8, 1.6), 'lapis', dx - 24, dy - 8, 0)
    I.P = I.P + D + Inlay_mirror(D, 'y')
    alb, m_all, hh = I.render()
    keep = (~g.inside) & (sd_poly(frame_hex(474)) < -2) & (g.dsq > 50)
    if S > 1: keep = np.kron(keep, np.ones((S, S))).astype(bool)
    return alb, m_all * keep, hh * keep


def Inlay_mirror(P, mode):
    tmp = Inlay.__new__(Inlay); tmp.P = P
    return Inlay.mirrored(tmp, mode)


def greek_key(g, bo, bi, period):
    """a running key (square spirals off a base line) along the border band, as a mask; corners left for the squares."""
    cv = Canvas(N, 3)
    Hb = bi - bo
    def fret(d, P, ss):
        lw = Hb * .14
        def seg(pts, Q):
            for (x1, y1), (x2, y2) in zip(pts, pts[1:]):
                (a1, b1), (a2, b2) = Q(x1, y1), Q(x2, y2)
                xa, xb = sorted((a1, a2)); ya, yb = sorted((b1, b2))
                d.rectangle([P(xa - lw / 2, ya - lw / 2), P(xb + lw / 2, yb + lw / 2)], fill=255)
        # local coordinates: s along the side (from the corner square), t across the band (0 = outer edge, Hb = inner)
        sides_ = [lambda s, t: (s, bo + t), lambda s, t: (N - s, N - bo - t), lambda s, t: (bo + t, N - s), lambda s, t: (N - bo - t, s)]
        L0, L1 = bi + 4, N - bi - 4
        n = int((L1 - L0) // period); pr = (L1 - L0) / n
        m = Hb * .2; top, bot = m, Hb - m           # the fret's centre lines between the gilt fillets
        hgt = bot - top
        for Q in sides_:
            seg([(L0, bot), (L1, bot)], Q)          # base line
            for k in range(n):
                x = L0 + k * pr + pr * .1
                w = pr * .78
                pts = [(x, bot), (x, top), (x + w, top), (x + w, top + hgt * .72), (x + w * .36, top + hgt * .72), (x + w * .36, top + hgt * .36),
                       (x + w * .66, top + hgt * .36)]
                seg(pts, Q)
    return cv.mask(fret, .3)


# =========================================================================================== slate (modern)
def slate():
    """the 2D page's modern slate board made a 3D slab, composed as an abstract: honed Welsh slate in two greys for the rings
    (the even rings a paler slate), every cell edge a V-groove cut through to the pale stone, a groove round the field, a
    brushed-brass hexagon let into the throne; across the whole slab planes of other finishes (a pale honed disc, a riven band,
    a polished black quarter-disc) and brass lines (an open arc, a rule, a small sun); a pale chamfer at the edge. Drawn at 2048 px (the grooves stay
    sharp); returns maps at 2048."""
    S = 2; NS = N * S; sh = (NS, NS)
    seed(404)
    yy, xx = (np.mgrid[0:NS, 0:NS].astype(float) + .5) / S          # board px
    # the hex grid, analytically (pointy-top cells, as gen_art.cell_xy)
    rr_ = (yy - CX) / (S3 / 2 * U); qq_ = (xx - CX) / U - rr_ / 2
    x3, z3 = qq_, rr_; y3 = -x3 - z3
    rx, ry, rz = np.round(x3), np.round(y3), np.round(z3)
    dxr, dyr, dzr = np.abs(rx - x3), np.abs(ry - y3), np.abs(rz - z3)
    fix_x = (dxr > dyr) & (dxr > dzr); fix_z = ~fix_x & (dzr > dyr)
    rx = np.where(fix_x, -ry - rz, rx); rz = np.where(fix_z, -rx - ry, rz)
    Q, R = rx.astype(int), rz.astype(int)
    ring = np.maximum(np.maximum(np.abs(Q), np.abs(R)), np.abs(Q + R))
    inside = ring <= 5
    cx_, cy_ = CX + (Q + R / 2) * U, CX + R * S3 / 2 * U
    ddx, ddy = np.abs(xx - cx_), np.abs(yy - cy_)
    edge = U / 2 - np.maximum(ddx, ddx / 2 + ddy * S3 / 2)            # px (board) to the cell's edge
    fout = distance_transform_edt(~inside) / S
    dsq = np.minimum(np.minimum(xx, N - xx), np.minimum(yy, N - yy))
    # the stone: honed, faint lamination, mottling, a little mica
    lam = noise(sh, 0, 1, aniso=(8, 60)) * .6 + noise(sh, 0, 1, aniso=(1.6, 12)) * .4
    mott = fbm(sh, [(180, .5), (50, .4), (12, .3), (3, .25)])
    grain = noise(sh, 1.2, 1)
    dark = mix(C('#1e2125'), C('#363b40'), np.clip(.45 + .14 * mott + .05 * lam + .06 * grain, 0, 1))
    pale = mix(C('#3d444b'), C('#59626b'), np.clip(.45 + .12 * mott + .04 * lam + .05 * grain, 0, 1))
    lightr = inside & (ring % 2 == 0) & (ring > 0)
    # an abstract composition over the whole slab (2026-12-10: "more abstract"): planes of slate in other finishes — a great
    # pale honed disc, a riven band crossing the slab, a polished black quarter-disc in a corner — and brass: an open arc round
    # the disc, a straight rule and a small solid sun. In the field the planes only shade the cells (the rings stay readable)
    def sm(d, w=1.0): return np.clip(.5 + d / w, 0, 1)          # 1 inside (d > 0), antialiased
    disc_c, disc_r = (N * .30, N * .32), N * .33
    rd = np.hypot(xx - disc_c[0], yy - disc_c[1])
    disc = sm(disc_r - rd)
    ang = math.radians(-28); nx_, ny_ = math.sin(ang), math.cos(ang)
    band_d = (xx - N * .5) * nx_ + (yy - N * .74) * ny_                # signed distance across the band
    band = sm(N * .085 - np.abs(band_d))
    qd = np.hypot(xx - N, yy - N); quart = sm(N * .2 - qd)
    riven = noise(sh, 0, 1, aniso=(1.2, 40)) * .7 + noise(sh, 3, 1) * .3
    pale_plane = mix(C('#4a525a'), C('#67707a'), np.clip(.5 + .12 * mott + .05 * grain, 0, 1))
    riven_plane = mix(C('#15181b'), C('#3a4046'), np.clip(.5 + .3 * riven, 0, 1))
    black_plane = mix(C('#0b0c0e'), C('#1b1d21'), np.clip(.5 + .2 * mott, 0, 1))
    ground = dark.copy()
    ground = mix(ground, pale_plane, disc)
    ground = mix(ground, riven_plane, band * (1 - disc * .0))
    ground = mix(ground, black_plane, quart)
    out_f = (~inside).astype(float)
    alb = mix(np.where(lightr[..., None], pale, dark), ground, out_f)
    # in the field: the planes shade the cells (pale disc lifts, riven band darkens and roughens, black corner deepens)
    shade = 1 + (.16 * disc - .14 * band - .12 * quart) * (1 - out_f)
    alb = alb * shade[..., None]
    alb = alb + riven[..., None] * 10 * band[..., None] * (1 - out_f)[..., None]
    spark = smooth(3.2, 3.6, noise(sh, .8, 1))
    alb = alb + spark[..., None] * 26
    # V-grooves: a pale floor, darker shoulders
    def vgroove(d, w):
        return np.clip(1 - np.abs(d) / w, 0, 1)
    gv = vgroove(edge, 1.35) * inside
    out1 = vgroove(fout - 8, 1.2) * (~inside)
    gall = np.clip(gv + out1, 0, 1)
    floor = gall ** 1.6
    alb = mix(alb, C('#11141a'), np.clip(gall - floor, 0, 1) * .45)
    alb = mix(alb, mix(C('#9aa1a7'), C('#c3c8cc'), np.clip(.5 + .3 * grain, 0, 1)), floor * .9)
    # the throne: a brushed-brass hexagon (the 2D board's), a fine groove round it
    th = inside & (ring == 0)
    b_in = smooth(17.0, 18.0, edge) * th
    brush = noise(sh, 0, 1, aniso=(.5, 24))
    brass = mix(C('#9c7d44'), C('#d4b574'), np.clip(.55 + .25 * brush + .08 * noise(sh, 30, 1), 0, 1))
    alb = mix(alb, brass, b_in)
    bgr = vgroove(edge - 15.0, 1.0) * th
    alb = mix(alb, C('#9aa1a7'), bgr * .8)
    # brass: an open arc round the disc (a gap where it meets the band), a rule from the top edge down to the band, a small sun
    arc_a = np.arctan2(yy - disc_c[1], xx - disc_c[0])
    arc = np.clip(1 - np.abs(rd - N * .375) / 1.1, 0, 1) * ((arc_a < .35) | (arc_a > 1.75))
    rule_x = N * .78
    rule = np.clip(1 - np.abs(xx - rule_x) / .9, 0, 1) * (band_d < -N * .085) * (yy > 14)
    sun = sm(N * .042 - np.hypot(xx - N * .87, yy - N * .16))
    hl = np.clip((arc + rule) * out_f, 0, 1)
    hl = np.maximum(hl, sun * out_f)
    alb = mix(alb, brass, hl)
    # the chamfer: cut slate reads paler
    ch = smooth(11, 3, dsq)
    alb = mix(alb, C('#5d646a') * (1 + .06 * grain)[..., None], ch * .65)
    metal = np.clip(b_in + hl, 0, 1)
    rough = .55 + .08 * mott - .12 * spark - .2 * quart - .1 * disc + .1 * band
    rough = rough * (1 - metal) + (.28 + .06 * brush) * metal
    rough = rough * (1 - floor) + .7 * floor
    h = -gall * 1.2 + grain * .04 + mott * .04 + b_in * .1 - bgr * .6 - hl * .2 + riven * .5 * band - .3 * (disc - quart)
    alb = alb * (1 - .2 * np.clip(1 - dsq / 3, 0, 1))[..., None]
    return alb, h, np.clip(rough, .1, .95), metal


# =========================================================================================== tesserae (the mosaic piece faces)
TESS_PAL = {'k': '#151110', 'w': '#efe8d6', 'y': '#d9b25a', 'r0': '#4c0c0c', 'r1': '#7e1a1a', 'r2': '#b0302a', 'r3': '#d8604c',
            'p': '#e8a090', 'p2': '#f6cfc0', 'g1': '#2c4a22', 'g2': '#4f7436', 'g3': '#86a258', 'b': '#5b3a28'}


def tess_rose(rr, a):
    """the Tunbridge rose, as the old charts drew it: a dark heart with a hint of a spiral, then three rings of petals (3, 5, 5),
    each petal a scallop darker at its foot and paler at its lip, the gaps between petals dark. rr: radius / the rose's radius."""
    if rr < .17:
        return 'r1' if ((a + rr * 26) % (2 * math.pi)) < 1.5 and rr > .07 else 'r0'
    rings = ((.17, .42, 3, .0, 'r1', 'r2'), (.42, .7, 5, .15, 'r2', 'r3'), (.7, 1.0, 5, .65, 'r3', 'p'))
    for i, (ri, ro, n, off, c_in, c_out) in enumerate(rings):
        if rr >= ro: continue
        f = ((a / (2 * math.pi)) * n + off) % 1
        edge = ri + (ro - ri) * (.62 + .38 * math.sin(math.pi * f))
        if rr <= edge:
            if i < 2 and (f < .045 or f > .955): return 'r0'
            q = (rr - ri) / max(1e-6, edge - ri)
            if i == 2 and q > .8 and .3 < f < .7: return 'p2'
            return c_out if q > .5 else c_in
        if i < 2: return rings[i + 1][4]      # a notch between petals shows the ring behind
        return None
    return None


def tess_leaf(u, v, L, W, t):
    """a pointed leaf along +u from its foot: a dark midrib, the two halves in two greens (or None)."""
    if not (0 < u < L): return None
    w = W * math.sin(math.pi * min(1, u / L) ** .85) ** .8
    if abs(v) > w: return None
    if abs(v) < t * .5 and u < L * .85: return 'g1'
    return 'g2' if v > 0 else 'g3'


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
    # every tessera exactly t × t px (t and the origin whole pixels): a 1 px line of glue on its top and left side
    pyi, pxi = (yy - .5 - y0).astype(int), (xx - .5 - x0).astype(int)
    grout = (((pyi % int(t)) == 0) | ((pxi % int(t)) == 0)).astype(float)
    col = mix(col, C('#2a1f18'), grout * .6)
    h = -grout * .35
    m = (inside & (li >= 0)).astype(float)
    return col, h, m


def chased(m, R=3.2, k=2.4):
    """the height of a cast-and-chased ornament: each separate part a rounded pillow (distance to its edge)."""
    dt = distance_transform_edt(m > .5)
    return np.clip(dt / R, 0, 1) ** .7 * k * m


# =========================================================================================== boulle
def tortoiseshell(shape, seedv, scale=1.0):
    """red tortoiseshell as Boulle laid it, read as layers seen through a clear polish (2026-12-10: "metal in front, then the
    clear part, then the pattern again and again"): a vermilion ground glowing from below; over it three layers of mottling,
    each nearer one sharper, darker and less transparent — a deep layer of broad soft clouds, a middle layer of brown
    patches, and at the surface fine dark flecks and streaks — so the pools of clear shell show depth behind depth."""
    seed(seedv)
    yy, xx = np.mgrid[0:shape[0], 0:shape[1]].astype(float)
    def layer(sc, warp, seedk, blur):
        seed(seedv * 7 + seedk)
        wy = noise(shape, 30 * scale * sc, 1) * warp * scale; wx = noise(shape, 30 * scale * sc, 1) * warp * scale
        f = noise(shape, 16 * scale * sc, 1) + .5 * noise(shape, 6 * scale * sc, 1) + .3 * noise(shape, 2.2 * scale * sc, 1)
        f = map_coordinates(f, [np.clip(yy + wy, 0, shape[0] - 1), np.clip(xx + wx, 0, shape[1] - 1)], order=1)
        return gaussian_filter(f, blur * scale) if blur else f
    ground = mix(C('#5a1606'), C('#b84a14'), np.clip(.5 + .3 * noise(shape, 40 * scale, 1), 0, 1))     # the foil under the shell
    col = ground
    # deep: broad soft clouds, translucent
    d = layer(1.6, 18, 1, 6)
    col = mix(col, C('#2a0904'), smooth(-.3, .6, d) * .7)
    # middle: brown patches, half-transparent, a softer edge
    m = layer(1.0, 14, 2, 1.8)
    col = mix(col, C('#1a0603'), smooth(0, .7, m) * .82)
    # surface: fine sharp flecks and streaks, nearly opaque
    sf = layer(.35, 6, 3, 0)
    streak = noise(shape, 0, 1, aniso=(1.2 * scale, 14 * scale))
    col = mix(col, C('#070100'), np.clip(smooth(.55, 1.0, sf) + smooth(1.4, 2.0, streak) * .6, 0, 1) * .9)
    # where all the layers leave it clear: a glow from the foil (brighter in the middle of a pool)
    clear = (1 - smooth(-.3, .6, d) * .7) * (1 - smooth(0, .7, m) * .82)
    col = col * (1 + .25 * gaussian_filter(clear, 4 * scale) ** 2)[..., None]
    return np.clip(col * .8, 0, 255)


def engraved(m, w=1.4):
    """the engraver's line just inside the edge of a cut brass shape (as on every Boulle piece): a mask of the groove."""
    dt = distance_transform_edt(m > .5)
    return smooth(.7, 0, np.abs(dt - w - 1.0)) * (m > .5)


def boulle_stamp(R, k=1.0):
    """the cell motif: a fleuron of four lily petals, each with a pair of volutes at its foot, small buds between, a ringed
    boss in the middle (the parts cut apart by fine gaps, as the saw leaves them): a mask on a (2R)² canvas."""
    cv = Canvas(2 * R, 4 if k <= 2 else 2)
    c = R
    def f(d, P, ss):
        for j in range(4):
            a = j * math.pi / 2 - math.pi / 2
            tear(d, P, ss, c + 9 * k * math.cos(a), c + 9 * k * math.sin(a), a, 22 * k, 5.6 * k)
            for s_ in (-1, 1):
                aa = a + s_ * .75
                bx, by = c + 13 * k * math.cos(aa), c + 13 * k * math.sin(aa)
                curl(d, P, ss, bx, by, 5.2 * k, aa + s_ * math.pi / 2 + math.pi, .85, 2.3 * k, s_)
            a2 = a + math.pi / 4
            tear(d, P, ss, c + 10 * k * math.cos(a2), c + 10 * k * math.sin(a2), a2, 11 * k, 2.8 * k)
        # the boss: a ring and a dot, cut free of the petals
        d.ellipse([*P(c - 9.2 * k, c - 9.2 * k), *P(c + 9.2 * k, c + 9.2 * k)], fill=0)
        d.ellipse([*P(c - 7.2 * k, c - 7.2 * k), *P(c + 7.2 * k, c + 7.2 * k)], fill=255)
        d.ellipse([*P(c - 5.0 * k, c - 5.0 * k), *P(c + 5.0 * k, c + 5.0 * k)], fill=0)
        dot(d, P, ss, c, c, 3.0 * k)
    return cv.mask(f, .3)


def rinceau(d, P, ss, A, B, amp, per, w=3.0, flip=1, leaves=True, berries=None):
    """a scrolling stem from A to B: a wave of amplitude amp and period per, a spiral curling off every crest to its outer
    side with a leaf at the fork (Bérain's rinceau, cut in brass)."""
    ax, ay = A; bx, by = B
    L = math.hypot(bx - ax, by - ay); ux, uy = (bx - ax) / L, (by - ay) / L; nx, ny = -uy, ux
    n = max(8, int(L / 3))
    pts = []
    for k in range(n + 1):
        t = k / n * L; o = amp * math.sin(2 * math.pi * t / per) * flip
        pts.append((ax + ux * t + nx * o, ay + uy * t + ny * o))
    poly_line(d, P, ss, pts, w)
    m = int(L / (per / 2))
    for j in range(m):
        t = per / 4 + j * per / 2
        if t > L - per / 6: break
        sg = (1 if j % 2 == 0 else -1) * flip
        x, y = ax + ux * t + nx * amp * sg, ay + uy * t + ny * amp * sg
        # the spiral leaves the crest going forward and curls back on the outer side
        cx_, cy_ = x + ux * per * .16 + nx * sg * per * .14, y + uy * per * .16 + ny * sg * per * .14
        a0 = math.atan2(y - cy_, x - cx_)
        curl(d, P, ss, cx_, cy_, per * .18, a0, 1.15, w * .9, -sg * (1 if True else -1))
        if leaves:
            la = math.atan2(uy, ux) + math.pi * .78 * (1 if sg > 0 else -1) * 0 + (-.9 * sg)
            tear(d, P, ss, x, y, math.atan2(-uy, -ux) - .75 * sg, per * .26, w * 1.9)
        if berries is not None: berries.append((cx_, cy_))


def boulle_arabesque(g):
    """Bérain's grotesques in cut brass on the shell. A brass strap fences the margin off (along the border and round the
    hexagon); inside it rinceaux scroll along the top, the left side and the hexagon's slanting edge out of a sunflower boss in
    each corner (shell rays in a brass disc, a pewter ring); between them a fleuron on a stand; a lambrequin under a shell fan
    in the middle of the top and bottom margins, its C-scrolls running out to the rinceaux; pewter berries in every spiral."""
    cv = Canvas(N, 3)
    x0, y0 = 92, 92
    berries = []
    hexp = frame_hex(490)          # outer edge of the strap round the hexagon
    # the hexagon's upper-left edge (from the left vertex to the top-left vertex), pushed out
    (lx_, ly_), (tx_, ty_) = hexp[3], hexp[4]
    ex, ey = tx_ - lx_, ty_ - ly_; el = math.hypot(ex, ey); enx, eny = -ey / el, ex / el   # outward normal (towards the corner)
    if enx * (40 - lx_) + eny * (40 - ly_) < 0: enx, eny = -enx, -eny
    def straps(d, P, ss):
        poly_line(d, P, ss, [(40, 40), (N - 40, 40)], 2.6)
        poly_line(d, P, ss, [(40, 40), (40, N - 40)], 2.6)
    def scrolls(d, P, ss):
        rinceau(d, P, ss, (x0 + 40, 64), (430, 64), 12, 76, 3.0, 1, berries=berries)
        rinceau(d, P, ss, (64, y0 + 40), (64, 300), 12, 76, 3.0, -1, berries=berries)
        o = 34
        A = (lx_ + ex * .30 + enx * o, ly_ + ey * .30 + eny * o); B = (lx_ + ex * .86 + enx * o, ly_ + ey * .86 + eny * o)
        rinceau(d, P, ss, A, B, 11, 70, 2.8, 1, berries=berries)
        # the fleuron on its stand between the side rinceau and the slanting one
        fx, fy = 150, 190
        for k, (L, W) in enumerate(((30, 7.5), (22, 5.5), (22, 5.5), (14, 4))):
            a = -math.pi * .75 + (0, -.55, .55, math.pi)[k]
            tear(d, P, ss, fx + 4 * math.cos(a), fy + 4 * math.sin(a), a, L, W)
        for s_ in (-1, 1):
            curl(d, P, ss, fx + s_ * 12 * .7, fy + 12 * .7, 9, math.pi / 4 + s_ * 1.2, .9, 2.6, s_)
        dot(d, P, ss, fx, fy, 5)
    def boss_disc(d, P, ss): dot(d, P, ss, x0, y0, 30)
    def boss_rays(d, P, ss):
        for k in range(16):
            a = k * math.pi / 8
            tear(d, P, ss, x0 + 10 * math.cos(a), y0 + 10 * math.sin(a), a, 17, 2.8)
    def boss_eye(d, P, ss): dot(d, P, ss, x0, y0, 8)
    def boss_ring(d, P, ss): d.ellipse([*P(x0 - 36, y0 - 36), *P(x0 + 36, y0 + 36)], outline=255, width=int(3.6 * ss))
    brass_c = cv.mask(lambda d, P, ss: (straps(d, P, ss), scrolls(d, P, ss), boss_disc(d, P, ss)), .3)
    rays_c = cv.mask(boss_rays, .3); eye_c = cv.mask(boss_eye, .3)
    pew_c = cv.mask(lambda d, P, ss: (boss_ring(d, P, ss), [dot(d, P, ss, x, y, 3.0) for x, y in berries]), .3)
    four = lambda m: np.maximum.reduce([m, m[:, ::-1], m[::-1, :], m[::-1, ::-1]])
    brass4, rays4, eye4, pew4 = four(brass_c), four(rays_c), four(eye_c), four(pew_c)
    # the lambrequin in the middle of the top margin (and, turned, the bottom)
    cv2 = Canvas(N, 3)
    lx, ly = 512, 44
    def canopy(d, P, ss):
        pts = [(lx - 66, ly), (lx + 66, ly), (lx + 66, ly + 22)]
        for k in range(5, -1, -1):
            x = lx - 66 + k * 26.4
            pts.append((x, ly + 22 + (8 if k % 2 == 0 else 0)))
        d.polygon([P(x, y) for x, y in pts], fill=255)
        for k in range(5):
            cx_ = lx - 52.8 + k * 26.4; d.ellipse([*P(cx_ - 13, ly + 16), *P(cx_ + 13, ly + 40)], fill=255)
    def canopy_in(d, P, ss):
        d.rectangle([P(lx - 58, ly + 7), P(lx + 58, ly + 21)], fill=255)
        for k in range(5):
            cx_ = lx - 52.8 + k * 26.4; d.ellipse([*P(cx_ - 8.5, ly + 21), *P(cx_ + 8.5, ly + 34)], fill=255)
    def tassels(d, P, ss):
        for k in range(5):
            cx_ = lx - 52.8 + k * 26.4; tear(d, P, ss, cx_, ly + 42, math.pi / 2, 11, 3.4); dot(d, P, ss, cx_, ly + 42, 2.6)
    def fan(d, P, ss):
        for k in range(-3, 4):
            a = -math.pi / 2 + k * .3
            tear(d, P, ss, lx + 4 * math.cos(a), ly + 21 + 4 * math.sin(a), a, 15 - abs(k) * 1.4, 3.4)
    def cscrolls(d, P, ss):
        for s_ in (-1, 1):
            pts = bez((lx + s_ * 66, ly + 6), (lx + s_ * 96, ly + 2), (lx + s_ * 122, ly + 20))
            poly_line(d, P, ss, pts, 3.2)
            curl(d, P, ss, lx + s_ * 122, ly + 20, 11, -math.pi / 2 + (0 if s_ > 0 else math.pi), 1.0, 3.2, s_)
            tear(d, P, ss, lx + s_ * 90, ly + 4, math.pi / 2 + s_ * .4, 20, 5.5)
    lm_b = cv2.mask(lambda d, P, ss: (canopy(d, P, ss), cscrolls(d, P, ss)), .3)
    lm_in = cv2.mask(canopy_in, .3); lm_p = cv2.mask(lambda d, P, ss: (fan(d, P, ss), tassels(d, P, ss)), .3)
    tb = lambda m: np.maximum(m, m[::-1, :])
    lm_b, lm_in, lm_p = tb(lm_b), tb(lm_in), tb(lm_p)
    # the strap round the hexagon (outside the frame band)
    sdh = sd_poly(frame_hex(489))
    hs = smooth(1.8, 1.0, np.abs(sdh)) * (~g.inside)
    brass = np.clip(brass4 - rays4 + lm_b - lm_in + hs, 0, 1)
    pewter = np.clip(pew4 + lm_p, 0, 1)
    brass = np.clip(brass - pewter, 0, 1)
    keep = (~g.inside) & (sdh < 1.5) & (g.dsq > 30)
    return brass * keep, pewter * keep, eye4 * keep


def boulle():
    seed(1680); g = grid(); yy, xx, dsq = g.yy, g.xx, g.dsq
    # light and dark kept apart for play (2026-12-10): the shell deep and dark (a glint of red where it is thin), the even
    # rings bright polished pewter, the throne brass
    shell = np.clip(tortoiseshell(SH, 1681) * .9, 0, 255)
    shell_c = shift_by_cell(tortoiseshell(SH, 1682), g, 31) * .85
    seed(1683)
    brass_c = mix(C('#b48a36'), C('#f2d27c'), np.clip(.55 + .15 * noise(SH, 30, 1) + .1 * noise(SH, 2, 1), 0, 1))
    pewter_c = mix(C('#b9bcb8'), C('#eceeea'), np.clip(.6 + .15 * noise(SH, 20, 1), 0, 1))
    ebony = mix(C('#0c0908'), C('#1f1712'), np.clip(.4 + .2 * noise(SH, 0, 1, aniso=(1, 40)), 0, 1))
    odd = g.inside & (g.ring % 2 == 1); even = g.inside & (g.ring % 2 == 0) & (g.ring > 0); th = g.inside & (g.ring == 0)
    # première-partie (brass in shell) on the odd rings, contre-partie (shell in brass) on the even rings: one cut, two panels
    R = 40
    st = boulle_stamp(R)
    iy = np.clip((g.dy + R).astype(int), 0, 2 * R - 1); ix = np.clip((g.dx + R).astype(int), 0, 2 * R - 1)
    mot = st[iy, ix] * g.inside * (np.abs(g.dx) < R) * (np.abs(g.dy) < R)
    brass_m = np.zeros(SH); pewter_m = np.zeros(SH)
    alb = shell.copy()
    alb = np.where(g.inside[..., None], shell_c, alb)
    brass_m = np.maximum(brass_m, mot * odd)                        # brass flowers on shell
    pewter_m = np.maximum(pewter_m, even * (1 - mot))               # pewter cells with shell flowers (Boulle used both metals)
    # the throne: brass, a sunburst of shell rays round a pewter boss
    ca = np.arctan2(g.dy, g.dx); cr = np.hypot(g.dx, g.dy)
    rays = smooth(.25, .1, np.abs(((ca / (2 * math.pi) * 24) % 1) - .5) * (1 + 6 / (cr + 1))) * smooth(10, 12, cr) * smooth(31, 28, cr)
    brass_m = np.maximum(brass_m, th * (1 - rays))
    pewter_m = np.maximum(pewter_m, th * smooth(8.5, 7.5, cr))
    # stringing: pewter lines between the rings, brass hairlines between the cells
    j1 = smooth(1.0, .35, g.edge) * g.inside
    pew = smooth(1.7, .9, g.rb) * g.inside * (g.fb > 2.5)
    pew = np.maximum(pew, smooth(2.4, 1.4, g.fb) * g.inside)
    brass_m = np.maximum(brass_m * (1 - j1), j1 * odd)            # brass between shell cells
    alb = np.where((j1 * even > .5)[..., None], shell, alb)         # a shell hairline between pewter cells
    pewter_m = pewter_m * (1 - j1 * even)
    brass_m = np.maximum(brass_m, pew); pewter_m = pewter_m * (1 - pew)        # brass between the rings
    # --- round the field: a band of brass engraved with a running guilloche of interlaced circles, pewter fillets
    out = ~g.inside
    Ro, Ri = 478, 456
    sdo, sdi = sd_poly(frame_hex(Ro)), sd_poly(frame_hex(Ri))
    band = smooth(-.6, .6, sdo) * smooth(.6, -.6, sdi) * out
    brass_m = np.maximum(brass_m, band)
    fil = (smooth(1.8, .9, np.abs(sdo + 1.2)) + smooth(1.8, .9, np.abs(sdi - 1.2))) * out
    pewter_m = np.maximum(pewter_m, np.clip(fil, 0, 1)); brass_m = brass_m * (1 - np.clip(fil, 0, 1))
    gl = smooth(1.2, .4, np.abs(g.fout - 4.0)) * out * (sdi > 3)
    brass_m = np.maximum(brass_m, gl)
    # the band engraved with a guilloche of two interlaced strands, eyes dotted, a border line either side; laid out side by side
    # (each side of the hexagon its own straight run with a whole number of repeats, mitred at the corners under a rosette)
    W_ = (Ro - Ri) * math.sqrt(3) / 2                 # the band's width across (apothems)
    c_ = sdo - W_ / 2                                 # across: 0 on the band's middle line
    phi = np.arctan2(yy - CX, xx - CX)
    k_ = np.floor(((phi % (2 * math.pi)) / (math.pi / 3))).astype(int) % 6      # the side (between vertices k and k+1)
    mid_a = k_ * math.pi / 3 + math.pi / 6
    t_ = -(xx - CX) * np.sin(mid_a) + (yy - CX) * np.cos(mid_a)                 # along the side, 0 at its middle
    Rm = (Ro + Ri) / 2; Ls = Rm                        # a side's length on the middle line
    nrep = round(Ls / 26); per_ = Ls / nrep
    u_ = (t_ + Ls / 2) / per_
    A_ = W_ * .26
    s1 = A_ * np.sin(2 * math.pi * u_)
    strands = np.minimum(np.abs(c_ - s1), np.abs(c_ + s1))
    line_s = smooth(.85, .35, strands)
    eye = np.hypot(((u_ % .5) - .25) * per_, c_)
    dots = smooth(2.0, 1.4, eye)
    border = smooth(.8, .3, np.abs(np.abs(c_) - (W_ / 2 - 2.6)))
    # the corners: a rosette (a ring of eight petals round a boss) on each vertex of the middle line
    vx = CX + Rm * np.cos(np.round(phi / (math.pi / 3)) * math.pi / 3); vy = CX + Rm * np.sin(np.round(phi / (math.pi / 3)) * math.pi / 3)
    rv = np.hypot(xx - vx, yy - vy); av = np.arctan2(yy - vy, xx - vx)
    ros = rv < W_ * .62
    pet = smooth(.8, .3, np.abs(rv - (W_ * .36 + 1.6 * np.cos(av * 8))))
    ros_eng = np.maximum(smooth(.8, .3, np.abs(rv - W_ * .6)), np.maximum(pet, smooth(2.2, 1.6, rv)))
    band_eng = np.where(ros, ros_eng, np.maximum(np.maximum(line_s, dots), border)) * band
    # --- the arabesques on the shell margin
    am, ap, ae = boulle_arabesque(g)
    brass_m = np.maximum(brass_m, am); pewter_m = np.maximum(pewter_m, ap)
    # --- the border: ebony with a brass line, a band of shell, a brass line, an ebony moulding at the edge
    bo, bi = 12, 28
    bmask = smooth(bo - .6, bo + .6, dsq) * smooth(bi + .6, bi - .6, dsq)
    alb = mix(alb, ebony, smooth(bo + .6, bo - .6, dsq))
    alb = mix(alb, ebony, bmask)
    for dd in (bo + 3, bi - 3):
        brass_m = np.maximum(brass_m, smooth(1.4, .6, np.abs(dsq - dd)))
    pewter_m = np.maximum(pewter_m, smooth(1.4, .6, np.abs(dsq - bi - 2)))
    # corner rosettes on the ebony band
    for (cxr, cyr) in ((20, 20), (N - 20, 20), (20, N - 20), (N - 20, N - 20)):
        r_ = np.hypot(xx - cxr, yy - cyr); a_ = np.arctan2(yy - cyr, xx - cxr)
        brass_m = np.maximum(brass_m, smooth(7.5 + 1.5 * np.cos(a_ * 8), 6.5 + 1.5 * np.cos(a_ * 8), r_) * (1 - smooth(2.6, 2.0, r_)))
    brass_m = np.clip(brass_m - pewter_m, 0, 1)
    # engraving on every brass and pewter shape: a line just inside its edge, and the veins of the leaves
    eng = np.clip(engraved(brass_m) * (1 - band) + band_eng + engraved(pewter_m) * .8, 0, 1)
    metal_m = np.clip(brass_m + pewter_m, 0, 1)
    # the metal lies on top of the shell: a soft shadow under it, offset, darkens the clear shell beside it
    from scipy.ndimage import shift as nd_shift
    shad = gaussian_filter(nd_shift(metal_m, (1.6, 1.2), order=1), 1.6) * (1 - metal_m)
    alb = alb * (1 - .55 * np.clip(shad, 0, 1))[..., None]
    alb = mix(alb, brass_c, brass_m); alb = mix(alb, pewter_c, pewter_m)
    alb = mix(alb, C('#2a1a0a'), eng * metal_m * .75)
    # the eye of the corner bosses: shell (already); a hair of black mastic round every cut
    cut = np.clip(np.abs(gaussian_filter(metal_m, .6) - metal_m) * 6, 0, 1)
    alb = mix(alb, C('#140804'), cut * .4)
    rough = .3 + .04 * noise(SH, 20, 1)        # the shell under the glass-like polish (models/agon.js: a flat clearcoat over it)
    rough = rough * (1 - metal_m) + (.24 + .06 * noise(SH, 3, 1)) * metal_m + eng * .2
    metal = metal_m * .95
    h = -eng * .5 - cut * .2 + noise(SH, 1, .02) + gaussian_filter(metal_m, .8) * .6     # the metal stands proud of the shell
    alb = alb * (1 - .25 * np.clip(1 - dsq / 4, 0, 1))[..., None]
    return alb, h, np.clip(rough, .06, .9), np.clip(metal, 0, 1)


# =========================================================================================== guilloché enamel
def guilloche():
    seed(1900); g = grid(); yy, xx, dsq = g.yy, g.xx, g.dsq
    X, Y = xx - CX, yy - CX
    rc = np.hypot(X, Y); ang = np.arctan2(Y, X)
    # engine turning: the ground a wavy "moiré" of concentric rings round the centre; each cell a sunburst (blue) or rings (oyster)
    gr_ground = np.zeros(SH)
    for ox, oy in [(-.25, -.25), (.25, -.25), (-.25, .25), (.25, .25)]:
        X_, Y_ = X + ox, Y + oy
        gr_ground += (.5 + .5 * np.sin(np.hypot(X_, Y_) / 2.2 + .9 * np.sin(np.arctan2(Y_, X_) * 16))) / 4
    dx, dy = g.dx, g.dy
    ca = np.arctan2(dy, dx); cr = np.hypot(dx, dy)
    # the engine's cuts are averaged over 4×4 points in each pixel. The rays stop at a plain disc in the middle of each cell,
    # ringed by one engraved circle round a small point (where the rays would crowd closer than the pixels can show), as on
    # the real dials
    offs = [(-.375 + i * .25, -.375 + j * .25) for i in range(4) for j in range(4)]
    def ssa(fn):
        acc = np.zeros(SH)
        for ox, oy in offs:
            x_, y_ = dx + ox, dy + oy
            acc += fn(np.arctan2(y_, x_), np.hypot(x_, y_))
        return acc / len(offs)
    def sun_f(a_, r_):
        ray = (.5 + .5 * np.cos(a_ * 40)) ** 1.6
        plain = .82
        ring = np.clip(1 - np.abs(r_ - 11.5) / .9, 0, 1)
        dotc = np.clip(1 - np.maximum(r_ - 1.6, 0) / .8, 0, 1)
        inner = plain * (1 - ring) * (1 - dotc)
        return np.where(r_ > 12.6, ray, inner)
    def barley_f(a_, r_):
        return .5 + .5 * np.sin(r_ / 1.5 + .7 * np.sin(a_ * 24) * smooth(6, 22, r_))
    sun = ssa(sun_f)
    rings = .5 + .5 * np.sin(cr / 1.9)
    barley = ssa(barley_f)
    # enamel colours: translucent — thicker (darker, richer) over the cuts, thinner (paler, golden) over the crests
    def enamel(light, dark, cut, gold_tint=.12):
        c = mix(C(light), C(dark), cut)
        return mix(c, C('#f1d58a'), (1 - cut) ** 4 * gold_tint)
    blue = enamel('#4b74d6', '#0e1f6e', 1 - sun * .85)
    oyster = mix(enamel('#f9f5ee', '#dcd8e2', 1 - barley * .6, .05), C('#f3e5e2'), .15 * (.5 + .5 * np.sin(cx_ := (xx + yy) / 90)))
    ruby = enamel('#d8283f', '#5c0613', 1 - ssa(lambda a_, r_: np.where(r_ > 12.6, (.5 + .5 * np.cos(a_ * 24)) ** 1.4, .8)))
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
    # slate: the riven edge of the slab — cleft layers along it, a honed pale chamfer at the top
    seed(7002)
    lay = gn(0, (.7, 90)) * .6 + gn(0, (2.5, 240)) * .4
    col = lin('#22262a', '#3a4046', np.clip(.45 + .18 * lay + .06 * gn(1.2), 0, 1))
    top = smooth(.84, .92, v)
    col = mix(col, lin('#565d63', '#666d73', .5 + .2 * gn(1)), top * .8)
    hgt = lay * .5 + gn(.8) * .15
    out['slate'] = (col, hgt, np.zeros((H, W)))
    # boulle: an ebony moulding at the top, a band of red shell between brass lines with a running brass scroll cut into it
    seed(7003)
    sh_ = tortoiseshell((H, W), 7013, .5)
    eb = lin('#0c0908', '#241a14', .4 + .15 * gn(0, (1, 40)))
    col = np.where((v > .8)[..., None] | (v < .12)[..., None], eb, sh_)
    gm = np.zeros((H, W)); hgt = np.zeros((H, W))
    for vv in (.78, .15):
        l = smooth(.03, .015, np.abs(v - vv)); gm = np.maximum(gm, l)
    # a wave scroll along the shell band: a sine stem with a curl at each crest (brass)
    yc = .465 + .17 * np.sin(xx / 64 * 2 * math.pi)
    stem = smooth(.026, .014, np.abs(v - yc))
    ph = (xx / 64) % 1
    for c0, sg in ((.25, 1), (.75, -1)):
        cxp = (np.floor(xx / 64) + c0) * 64 + 10; cyp = .465 + sg * .1
        rr = np.hypot((xx - cxp) / H, v - cyp)
        curlm = smooth(.022, .012, np.abs(rr - .07)) * (np.arctan2(v - cyp, (xx - cxp) / H) * sg > -1.2)
        gm = np.maximum(gm, curlm)
    gm = np.maximum(gm, stem * (v > .12) * (v < .8))
    hgt += np.sqrt(np.clip(1 - ((v - .9) / .1) ** 2, 0, 1)) * 2.2 * (v > .8)
    brass = lin('#b48a36', '#f2d27c', .55 + .15 * gn(1))
    col = mix(col, brass, gm)
    out['boulle'] = (col, hgt, gm)
    # guilloche (2026-12-10: richer, all gold work): from the top — a row of gold beads, a polished fillet, a chased laurel
    # garland on engine-turned gold, the blue enamel band with seed pearls between gold wires, an interlaced ribbon of two
    # strands on engine-turned gold, a polished fillet and a reeded foot. Every period divides the strip's width (no seam where it
    # wraps); the model repeats it 3× as often as the other sides (models/agon.js sideMaps), so the beads and pearls stay round
    seed(7004)
    wave = .5 + .5 * np.sin(xx / W * 2 * math.pi * 74 + 3 * np.sin(v * 9))
    gold = lambda t: lin('#9c7428', '#f8e09a', np.clip(t, 0, 1))
    col = gold(.34 + .2 * (wave - .5)); hgt = wave * .25; pol = np.zeros((H, W))      # pol: polished (raised) gold
    def put(m, t, hh):
        nonlocal col, hgt, pol
        col = mix(col, gold(t), m); hgt = hgt * (1 - m) + hh * m; pol = np.maximum(pol, m)
    # beads along the top
    bd = np.hypot((xx % 8) - 4, (v - .935) * H); bm = smooth(3.4, 2.6, bd); bh = np.sqrt(np.clip(1 - (bd / 3.4) ** 2, 0, 1))
    put(bm, .45 + .55 * bh, bh * 2.4)
    put(smooth(.016, .008, np.abs(v - .875)), .85, 1.2)
    # laurel: a stem with pairs of leaves (one period 24 px), berries between
    PL = W / 56; vc = .79; u = (xx % PL) / PL
    stem = smooth(.012, .006, np.abs(v - vc)); put(stem, .8, .8)
    for sg in (1, -1):
        lu = (u - .1) * PL; lv = (v - vc) * H * sg
        # a leaf leaning forward from the stem: an ellipse rotated 35°
        ca, sa = math.cos(.5), math.sin(.5)
        p_ = lu * ca + lv * sa; q_ = -lu * sa + lv * ca
        lf = (p_ - 6.5) ** 2 / 6.5 ** 2 + q_ ** 2 / (2.6 * np.clip(1 - ((p_ - 6.5) / 6.5) ** 2, .05, 1) ** .5) ** 2
        lm = smooth(1.0, .7, lf) * (lv > 0)
        vein = smooth(.5, .2, np.abs(q_)) * lm
        put(lm, .62 + .3 * (1 - lf), 1.4 * (1 - lf) + .4)
        col = mix(col, gold(.35), vein * .6); hgt -= vein * .5
    bry = np.hypot((u - .02) * PL, (v - vc) * H); put(smooth(2.0, 1.4, bry), .95, 1.6)
    # the enamel band with pearls, gold wires either side
    en = (v > .44) & (v < .68)
    blue = mix(C('#4b74d6'), C('#0e1f6e'), 1 - (.5 + .5 * np.cos(xx / W * 2 * math.pi * 100)) * .8)
    col = np.where(en[..., None], blue, col); hgt = np.where(en, 0, hgt); pol = np.where(en, 0, pol)
    for vw in (.44, .68): put(smooth(.022, .012, np.abs(v - vw)), .9, 1.5)
    PP = W / 80; pd = np.hypot((xx % PP) - PP / 2, (v - .56) * H)
    pr = smooth(5.2, 4.2, pd) * en
    pearl = mix(C('#efe6da'), C('#fffaf2'), np.sqrt(np.clip(1 - (pd / 5) ** 2, 0, 1)))
    col = mix(col, pearl, pr); hgt += np.sqrt(np.clip(1 - (pd / 5) ** 2, 0, 1)) * 2.2 * en
    # an interlaced ribbon: two strands crossing every 16 px, the one on top polished
    vr = .27; A = .07; ph = xx / (W / 26) * 2 * math.pi
    s1 = vr + A * np.sin(ph); s2 = vr - A * np.sin(ph)
    d1 = np.abs(v - s1) * H; d2 = np.abs(v - s2) * H
    m1 = smooth(3.4, 2.4, d1); m2 = smooth(3.4, 2.4, d2)
    top1 = np.cos(ph) > 0
    mt = np.where(top1, m1, m2); mb = np.where(top1, m2, m1) * (1 - mt)
    put(mb, .6, .9); put(mt, .95, 1.8)
    col = mix(col, gold(.12), np.clip(smooth(4.4, 3.4, np.minimum(d1, d2)) - np.maximum(m1, m2), 0, 1) * .7)   # a dark edge round the strands
    put(smooth(.016, .008, np.abs(v - .13)), .85, 1.2)
    # reeded foot
    reed = .5 + .5 * np.cos((xx % 4) / 4 * 2 * math.pi); rm = (v < .1).astype(float)
    put(rm, .5 + .35 * reed, reed * 1.0)
    gm = (~en).astype(float) * (1 - pr)
    out['guilloche'] = (col, hgt, gm); gpol = pol
    for k, (col, hgt, gm) in out.items():
        save(col, f'3d-{k}-s.webp', 90)
        gy, gx = np.gradient(gaussian_filter(hgt, .7))
        n = np.dstack([-gx, gy, np.ones_like(hgt)]); n /= np.linalg.norm(n, axis=2, keepdims=True)
        save((n * .5 + .5) * 255, f'3d-{k}-sn.webp', 92)
        rgh = {'pietra': .22, 'slate': .6, 'boulle': .3, 'guilloche': .08}[k]
        gr = .32 - .2 * gpol if k == 'guilloche' else .28      # the guilloche's raised gold polished, its ground engine-turned
        save(np.dstack([np.full_like(hgt, 255.), (rgh * (1 - gm) + gr * gm) * 255, gm * 255]), f'3d-{k}-sr.webp', 90)


BOARDS = {'pietra': pietra, 'slate': slate, 'boulle': boulle, 'guilloche': guilloche}


def board(k, preview=None):
    alb, h, rough, metal = BOARDS[k]()
    if alb.shape[0] > N:      # drawn at 2048: the colour map at that size, the normal / roughness maps at 1024
        big = alb
        dn = lambda a: gaussian_filter(a, .8)[::2, ::2]
        alb = np.dstack([dn(alb[..., c]) for c in range(3)]); h = dn(h) ; rough = dn(rough); metal = dn(metal)
        exp_maps(f'3d-{k}', alb, h, rough, metal, k=1.3)
        save(big, f'3d-{k}-c.webp', 90)
    else:
        exp_maps(f'3d-{k}', alb, h, rough, metal, k=1.3)
    if k == 'pietra':
        # the colour map at 2048 px: the board upscaled, the inlaid flowers drawn again at that size (sharp edges, fine joints)
        from scipy.ndimage import zoom
        up = np.clip(np.dstack([zoom(alb[..., c], 2, order=3) for c in range(3)]), 0, 255)
        a2, m2, _ = pietra_sprays(grid(), 2)
        up = mix(up, a2, m2)
        save(up, '3d-pietra-c.webp', 90)
        alb = up[::2, ::2]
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
