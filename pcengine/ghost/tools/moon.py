# GHOST TRAIN (PC Engine): the moons of the skies as sprites behind the background.
#   python3 pcengine/ghost/tools/moon.py   (after tools/dump-themes.js and tools/world.py)
# The browser's sky stays put on the screen (it only rises with the camera at 1/20 of its speed) and its moon with it;
# the ROM's sky is part of the world (tools/world.py: the world scrolls at the track's rate), so the moon and its halo
# are left out of it (the browser's sky without its moon, <theme>_skynm.png) and drawn here as 32×32 sprites behind the
# background, fixed on the screen: they show wherever the world shows the sky's colour (colour 0), the clouds, stars
# and scenery passing in front of them as in the browser.
# The moon is drawn again here the way game.js draws it (moon(): three soft glows added with 'screen', the disc, its
# craters; the ferris crescent and its rings; the stars' great moon; the cemetery moon's ring of haze) over the sky's
# colour rows (not its stars: those are the world's), checked against the browser's own sky, then cut into 32×32
# blocks: as many as the stage's free VRAM holds (the BAT rows under its world, and some of the sprites' cells), the
# ones that show most, a block that is another's mirror image costing nothing (the halo's left half: its right half
# flipped). With the lake's moon road (road()). Output: build/moon.bin (the palettes, 16 VCE words each, in its first
# 512 bytes; the glints' tables to 1536; then the blocks, each 4 cells of 64 words (or 2, padded), 512 bytes),
# build/moon.h (each world's blocks: src/moon.c).
import sys, os, json
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(__file__))
from pcetile import q9, vce
from world import sky_rows, pce_sky, HALO_R

B = os.path.join(os.path.dirname(__file__), '../build')
J = json.load(open(f'{B}/art/themes.json')); PAL = J['pal']
def rgb(c): h = PAL[c]; return np.array([int(h[1:3], 16), int(h[3:5], 16), int(h[5:7], 16)], float) / 255

# game.js glowSpr(): a 64×64 soft disc, full in the middle third, eased to nothing at the rim (its alpha, 8 bits)
def glow_tex():
    st = []
    for i in range(13):
        u = i / 12; e = 1 if u < 0.3 else max(0, 1 - (u - 0.3) / 0.7); st.append(e * e * (3 - 2 * e))
    y, x = np.mgrid[0:64, 0:64]; d = np.hypot(x + 0.5 - 32, y + 0.5 - 32) / 32
    a = np.interp(d, [i / 12 for i in range(13)], st, right=0)
    return np.round(a * 255) / 255
GT = glow_tex()

def glow(img, x, y, R, c, ga):
    """game.js glow(): the soft disc scaled to 2R (bilinear), added with 'screen' at opacity ga"""
    H, W, _ = img.shape
    py, px = np.mgrid[0:H, 0:W]
    u = (px + 0.5 - (x - R)) * 64 / (2 * R) - 0.5; v = (py + 0.5 - (y - R)) * 64 / (2 * R) - 0.5
    inside = (u > -1) & (u < 64) & (v > -1) & (v < 64)
    u0 = np.floor(u).astype(int); v0 = np.floor(v).astype(int); fu = u - u0; fv = v - v0
    def tx(a, b): return np.where((a >= 0) & (a < 64) & (b >= 0) & (b < 64), GT[np.clip(b, 0, 63), np.clip(a, 0, 63)], 0)
    a = (tx(u0, v0) * (1 - fu) * (1 - fv) + tx(u0 + 1, v0) * fu * (1 - fv) + tx(u0, v0 + 1) * (1 - fu) * fv + tx(u0 + 1, v0 + 1) * fu * fv)
    a = np.where(inside, a, 0) * ga
    C = rgb(c)
    img += a[:, :, None] * C[None, None, :] * (1 - img)

def disc(img, x, y, r, c):
    for dy in range(-r, r + 1):
        w = int(np.floor(np.sqrt(r * r - dy * dy))); yy = int(round(y + dy))
        if 0 <= yy < img.shape[0]: img[yy, max(0, int(round(x - w))):max(0, int(round(x - w)) + 2 * w + 1)] = rgb(c)

def put(img, x, y, c):
    if 0 <= y < img.shape[0] and 0 <= x < img.shape[1]: img[y, x] = rgb(c)

def moon(img, x, y, r):
    glow(img, x, y, r + 34, '4', 0.55); glow(img, x, y, r + 14, '5', 0.5); glow(img, x, y, r + 5, '6', 0.45)
    disc(img, x, y, r, 'E'); disc(img, x - 1, y - 1, r - 1, 'D')
    for cx, cy, cr in [[-5, -4, 4], [5, 3, 3], [2, -7, 2], [-4, 6, 2]]: disc(img, x + cx, y + cy, cr, 'E')

def ring(img, x, y, r0, r1, stops):
    """a canvas radial gradient between two circles round one centre, added with 'screen' (inside r0: nothing)"""
    H, W, _ = img.shape
    py, px = np.mgrid[0:H, 0:W]; d = np.hypot(px + 0.5 - x, py + 0.5 - y); t = (d - r0) / (r1 - r0)
    ok = (t >= 0) & (t <= 1)
    for ch in range(3):
        cs = np.interp(t, [s[0] for s in stops], [rgb(s[1])[ch] for s in stops]); a = np.interp(t, [s[0] for s in stops], [s[2] for s in stops])
        img[:, :, ch] = np.where(ok, img[:, :, ch] + a * cs * (1 - img[:, :, ch]), img[:, :, ch])

def ferris(img):
    x, y, r, ox, oy = 70, 46, 12, 5, -3
    for dy in range(-r, r + 1):
        for dx in range(-r, r + 1):
            if dx * dx + dy * dy <= r * r + r and (dx - ox) ** 2 + (dy - oy) ** 2 > r * r: put(img, x + dx, y + dy, 'D')
    for k in (2, 1):
        c = '2' if k == 2 else '3'
        for dy in range(-22, 23):
            for dx in range(-22, 23):
                d = np.hypot(dx, dy)
                if 13 + (k - 1) * 4 < d < 13 + k * 5 and ((dx + dy) & 1) == 0 and np.hypot(dx - 5, dy + 3) > 12: put(img, 70 + dx, 46 + dy, c)

def great(img):
    mx, my, r = 236, 172, 46
    for k in (3, 2, 1):
        c = '2' if k == 3 else '3' if k == 2 else '4'
        for dy in range(-r - k * 7, 1):
            for dx in range(-r - k * 7, r + k * 7 + 1):
                d = np.hypot(dx, dy)
                if r + (k - 1) * 7 <= d < r + k * 7 and ((dx + dy) & 1) == 0: put(img, mx + dx, my + dy, c)
    disc(img, mx, my, r, 'E'); disc(img, mx - 2, my - 2, r - 2, 'D')
    for cx, cy, cr in [[-18, -20, 8], [10, -30, 5], [22, -10, 9], [-6, -8, 4], [-30, -4, 5], [6, -40, 3]]:
        disc(img, mx + cx, my + cy, cr, 'E'); img[my + cy - 1:my + cy + 1, mx + cx - cr + 2:mx + cx - cr + 4] = rgb('D')

# each theme's moon (game.js bakeTheme): (draw, centre x, y, the disc's radius, symmetric: its left half its right
# half flipped, apart from the middle 32 px (the craters))
def M(x, y, r, extra=None):
    def f(img):
        moon(img, x, y, r)
        if extra: extra(img)
    return f
MOONS = {
    'midway': (M(258, 46, 15), 258, 46, 15, True),
    'manor': (M(236, 50, 15), 236, 50, 15, True),
    'carousel': (M(60, 58, 13), 60, 58, 13, True),
    'lake': (M(226, 44, 14), 226, 44, 14, True),
    'grave': (M(232, 58, 19, lambda g: ring(g, 232, 58, 30, 50, [(0, 'C', 0), (0.45, 'C', 0.16), (0.6, 'B', 0.2), (1, 'C', 0)])), 232, 58, 19, True),
    'belfry': (M(250, 52, 16), 250, 52, 16, True),
    'ferris': (ferris, 70, 46, 12, False),
    'stars': (great, 236, 172, 46, False),
}

# (the stars' great moon: the sky rows its sprite goes down to, the cloud sea hiding the rest)
LOW = {'stars': 170}

def check(t, draw):
    """the drawing again over the browser's moonless sky against the browser's sky: the pixels the moon changes"""
    a = np.array(Image.open(f'{B}/art/{t}_sky.png').convert('RGB')).astype(float) / 255
    b = np.array(pce_sky(t).convert('RGB')).astype(float) / 255
    me = b.copy(); draw(me)
    # (where the browser drew over the moon afterwards, the clouds and streaks, the sky and the moonless sky agree)
    moonpx = np.abs(a - b).max(2) > 0
    err = np.abs(me - a).max(2)[moonpx] * 255
    return err.mean(), np.percentile(err, 99)

def fit(t):
    draw, mx, my, r, sym = MOONS[t]
    sky = pce_sky(t).convert('RGB')
    rows = sky_rows(sky)
    bq = np.array([[rows[y][x & 3] for x in range(320)] for y in range(240)])        # the backdrop's colour (9-bit key)
    base = np.zeros((240, 320, 3))
    # the band colours in 8 bits: the moonless sky's own pixels of each row's commonest colour
    sk = np.array(sky).astype(float) / 255; sq = q9(np.array(sky)); sqk = sq[:, :, 0] * 64 + sq[:, :, 1] * 8 + sq[:, :, 2]
    for y in range(240):
        for ph in range(4):
            xs = [x for x in range(ph, 320, 4) if sqk[y, x] == rows[y][ph]]
            base[y, ph::4] = sk[y, xs[0]] if xs else 0
    img = base.copy(); draw(img)
    diff = np.abs(img - base).max(2) * 255
    # to 9 bits, a 2×2 ordered dither (the same under a left-right flip about a pixel)
    D2 = np.array([[0.125, 0.625], [0.875, 0.375]])
    py, px = np.mgrid[0:240, 0:320]
    th = D2[py & 1, px & 1]
    # (no dither, こあ 2026-12-17「ライトの描写がほぼモザイク」: the glow in rings of flat colour, rounded to the nearest level)
    lv = np.clip(np.round(img * 7), 0, 7).astype(int)
    # (the disc, its craters, the rings: flat colours of the palette, to their nearest as the world's are, not dithered)
    flat = np.zeros((240, 320), bool)
    for c in 'DE234':
        flat |= (np.abs(img - rgb(c)[None, None, :]).max(2) < 1e-6)
    lv = np.where(flat[:, :, None], q9(np.round(img * 255).astype(np.int32)), lv)
    k = lv[:, :, 0] * 64 + lv[:, :, 1] * 8 + lv[:, :, 2]
    k = np.where((diff >= 6) & (k != bq), k, -1)          # (-1: clear, the sky shows)
    return k, diff

import math
def _i32(x):
    n = int(math.trunc(x)) % (1 << 32); return n - (1 << 32) if n >= (1 << 31) else n
def _u32(x): return int(math.trunc(x)) % (1 << 32)
def hsh(a, b):
    """game.js hsh() exactly (its products are doubles, as in JS)"""
    h = _i32(a * 374761393 + b * 668265263)
    h = float(h ^ (_u32(h) >> 13)) * 1274126177
    return _u32(_i32(h) ^ (_u32(h) >> 16)) / 4294967296

# ---- the lake's moon road (game.js drawWorld, th === 'lake'; PR 6670): a soft column of moonlight on the water under the
# moon, widening toward the shore, and 80 glints on it that swell and fade. Here: the column and the glints at their
# places (the browser's small sway left out) in 32×16 sprites behind the background under the moon (with it: fixed on the
# screen across, with the world up and down), five rows of them, four patterns (the rest are flipped copies: so the
# column's faint light only at the shore, where its block is its own); each glint
# is one of six groups, and each group's two shades (its middle row and its ends, its faint rows) are entries of the
# road's palette that the ROM sets frame by frame from a table: the glint swells and fades as the browser's (life³)
GL_N = 6
GL_COLS = ['6', 'D', '5']                         # (the tables' colours)
GL_P = [34 + 6 * g for g in range(GL_N)]          # (each group's period in frames, as the browser's 34 + (i % 7) · 6)
GL_C = [1 if g == 0 else 0 if g % 2 else 2 for g in range(GL_N)]   # (its colour: one group 'D', the odd ones '6', the rest '5')
ROAD_X, ROAD_Y0 = 226, 134                         # (the column's x; its sprites' first sky row: the glow at the shore)
ROAD_ROWS = [(134, [-16]), (150, [-32, 0]), (166, [-32, 0]), (182, [-48, -16, 16]), (198, [-48, -16, 16])]
# (which pattern each place shows, flipped across or not: pattern 0 the shore's own, 1-3 the rows' own middle ones)
ROAD_USE = [[(0, 0)], [(1, 0), (1, 1)], [(2, 1), (2, 0)], [(1, 0), (3, 0), (2, 1)], [(3, 1), (1, 1), (3, 0)]]
ROAD_SRC = {1: (150, -32), 2: (166, 0), 3: (182, -16)}

def glints():
    """the browser's 80 glints: (x, y, w, group, colour)"""
    out = []
    for i in range(80):
        y = 141 + int(math.floor(hsh(i, 61) * 98)); k = (y - 141) / 98; half = 5 + k * 27
        x = 226 + (hsh(i, 62) * 2 - 1) * half * 0.9; w = 4 + k * 16 + hsh(i, 63) * 10
        out.append((x, y, w, i % GL_N))
    return out

def streak_a(w):
    """game.js streakSpr(): the 64×3 picture scaled to w × 3 (bilinear): each pixel's alpha, from its left"""
    st = []
    for i in range(9):
        u = i / 8; e = 1 - abs(u - 0.5) * 2; st.append(e * e * (3 - 2 * e))
    src = np.interp((np.arange(64) + 0.5) / 64, [i / 8 for i in range(9)], st)
    W = int(round(w)); xs = (np.arange(W) + 0.5) * 64 / W - 0.5
    return np.interp(xs, np.arange(64), src)

def road(t, base_q):
    """the lake's road: (blocks' cell words, entries (x from ROAD_X, sky y, block, attr high byte), palette, tables)"""
    water = rgb('1')
    img = np.tile(water, (240, 320, 1)).astype(float)
    for y in range(141, 240, 6):
        k = (y - 141) / 98
        # (softBlit: the soft disc squeezed to (16 + 70k) × 9, at 0.13 - 0.06k)
        w = 16 + k * 70; h = 9; a = 0.13 - k * 0.06
        py, px = np.mgrid[0:240, 0:320]
        u = (px + 0.5 - (ROAD_X - w / 2)) * 64 / w - 0.5; v = (py + 0.5 - (y + 3 - h / 2)) * 64 / h - 0.5
        ins = (u > -1) & (u < 64) & (v > -1) & (v < 64)
        uu = np.clip(np.round(u).astype(int), 0, 63); vv = np.clip(np.round(v).astype(int), 0, 63)
        al = np.where(ins, GT[vv, uu], 0) * a
        img += al[:, :, None] * rgb('5')[None, None, :] * (1 - img)
    glow(img, ROAD_X, 141, 14, '6', 0.3)
    # the column: dithered to 9 bits; clear where it is the water's own colour
    D2 = np.array([[0.125, 0.625], [0.875, 0.375]]); py, px = np.mgrid[0:240, 0:320]
    lv = np.clip(np.floor(img * 7 + D2[py & 1, px & 1][:, :, None]), 0, 7).astype(int)
    k = lv[:, :, 0] * 64 + lv[:, :, 1] * 8 + lv[:, :, 2]
    wk = int(q9(np.round(water * 255).astype(np.int32)) @ np.array([64, 8, 1]))
    k = np.where(k != wk, k, -1)
    # (the column's soft light only round the shore, under the moon (its own block, round): the other blocks are shown in
    #  more than one place, and the faint light would show their edges; there the glints are the road)
    d = np.hypot(px + 0.5 - ROAD_X, py + 0.5 - 141)
    k = np.where((d < 12) | ((d < 15) & (D2[py & 1, px & 1] < (15 - d) / 3)), k, -1)
    # the glints: each pixel its group's entry, its middle row and middle half the bright one
    g = np.full((240, 320), -1)
    for (x, y, w, grp) in glints():
        a = streak_a(w); x0 = int(round(x - w / 2))
        for dy, m in ((-1, 0.22), (0, 1), (1, 0.22)):
            for j, aa in enumerate(a):
                s_ = aa * m
                if s_ < 0.12: continue
                X, Y = x0 + j, y + dy
                if 0 <= X < 320 and 0 <= Y < 240: g[Y, X] = max(g[Y, X], grp * 2 + (0 if s_ >= 0.45 else 1))
    sv = sorted(set(int(q) for q in k[k >= 0]))
    while len(sv) > 15 - 2 * GL_N:      # (the column's own colours: what the glints leave)
        v_, m_ = np.unique(k[k >= 0], return_counts=True); q = int(v_[m_.argmin()]); k[k == q] = -1; sv.remove(q)
    lut = {q: i + 1 for i, q in enumerate(sv)}; E0 = len(sv) + 1
    pix = np.where(g >= 0, E0 + g, np.vectorize(lambda q: lut.get(int(q), 0))(k))
    def cells(x0, y0):
        words = []
        for cx in (0, 16):
            for plane in range(4):
                for yy in range(16):
                    val = 0
                    for xx in range(16):
                        X = x0 + cx + xx; Y = y0 + yy
                        e = pix[Y, X] if 0 <= X < 320 and 0 <= Y < 240 else 0
                        if (e >> plane) & 1: val |= 0x8000 >> xx
                    words.append(val)
        return words
    pats = [cells(ROAD_X - 16, ROAD_ROWS[0][0])] + [cells(ROAD_X + ROAD_SRC[i][1], ROAD_SRC[i][0]) for i in (1, 2, 3)]
    ent = []
    for (y0, xs), use in zip(ROAD_ROWS, ROAD_USE):
        for x, (pt, fl) in zip(xs, use): ent.append((x, y0, pt, 0x01 | (0x08 if fl else 0)))
    pal = [0] + [vce(tuple(int(z) for z in ((q >> 6), (q >> 3) & 7, q & 7))) for q in sv] + [0] * (2 * GL_N) + [0] * (15 - len(sv) - 2 * GL_N)
    pal = pal[:16]
    # the tables: for each colour and shade, 64 steps of a period: the water with the glint added ('screen')
    tabs = []
    for c in GL_COLS:
        for lvl in (0, 1):
            row = []
            for j in range(64):
                life = math.sin(j / 64 * 2 * math.pi); a = life ** 3 if life > 0.15 else 0
                col = water.copy(); m = 1.0 if lvl == 0 else 0.3
                col = col + 0.9 * a * m * rgb(c) * (1 - col)
                if lvl == 0 and a > 0.45: col = col + min(1, (a - 0.45) * 1.4) * rgb('6' if c != 'D' else 'D') * (1 - col)
                q = q9(np.round(col * 255).astype(np.int32)); row.append(vce(tuple(int(z) for z in q)))
            tabs.append(row)
    return pats, ent, pal, E0, tabs

def main():
    info = {}
    for n in list(range(16)) + [22]:
        i = json.load(open(f'{B}/w{n}.info.json')); info[n] = (i['theme'], i['rows'])
    out = bytearray(); h = ['/* generated by tools/moon.py */', '#pragma once',
                            'typedef struct { s8 x; s16 y; u8 b, a, p; } MoonBlk;   /* (x, y: from the moon\'s centre (y in the sky\'s rows); b: its block; a: its attributes\' high byte (size, flip); p: its palette) */']
    W = []; blks = []; pals = []; road_tabs = []; road_blk = set()
    for n in sorted(info):
        t, rows = info[n]
        if t not in MOONS: W.append('{0,0,0,0,0,0,0,255,0,0}'); continue
        draw, mx, my, r, sym = MOONS[t]
        e = check(t, draw); print(t, 'against the browser: mean %.1f, 99%% %.1f (of 255)' % e)
        k, diff = fit(t)
        # the stage's budget: the BAT rows under its world in blocks of 4, and some of the sprites' cells
        bat = (52 - ((rows + 3) & ~3)) // 4
        tile = 3 if rows <= 27 else 2 if rows <= 33 else 1 if t != 'stars' else 3
        budget = bat + tile
        # the scenery passing in front (far, mid at the track's rate): a pixel seen less often weighs less
        far = np.array(Image.open(f'{B}/art/{t}_far.png').convert('RGBA'))[:, :, 3] > 0
        mid = np.array(Image.open(f'{B}/art/{t}_mid.png').convert('RGBA'))[:, :, 3] > 0
        c = max(0, json.load(open(f'{B}/art/track{n}.json'))['H'] - 212)
        seen = np.ones(240)
        for s in range(240):
            fr = s + 14 + round(c * 0.15) - round(c * 0.05); mr_ = s + 12 + round(c * 0.35) - round(c * 0.05)
            cov = np.zeros(640, bool)
            if 0 <= fr < 240: cov |= far[fr]
            if 0 <= mr_ < 240: cov |= mid[mr_]
            seen[s] = 1 - cov.mean()
        wgt = np.where(k >= 0, diff, 0) * seen[:, None]
        # the blocks: columns about the centre (the middle one x-16..x+15, then 32 px further each way: a left one is the
        # mirror image about pixel x of its right one, -c - 31; it overlaps the middle one by a pixel), rows of 32
        cols = [-16] + [16 + 32 * j for j in range(3)] + [-47 - 32 * j for j in range(3)]
        best = None
        for oy in range(0, 32, 8):
            cand = {}
            for cxo in cols:
                for y0 in range(my - 96 + oy, my + 97, 32):
                    if y0 + 32 <= 0 or y0 >= 240 or mx + cxo + 32 <= 0 or mx + cxo >= 320: continue
                    sl = (slice(max(0, y0), min(240, y0 + 32)), slice(max(0, mx + cxo), min(320, mx + cxo + 32)))
                    w = wgt[sl].sum()
                    if w > 0.004 * wgt.sum(): cand[(cxo, y0)] = w     # (not for a few faint pixels: a block costs the line's sprites)
            # mirrored pairs cost one (symmetric moons): the right one carries the cells, the left shows it flipped
            pick = []; cost = 0
            order = sorted(cand, key=lambda q: -cand[q] - (cand.get((-q[0] - 31, q[1]), 0) if sym and q[0] != -16 else 0))
            for q in order:
                if q in pick: continue
                if sym and q[0] != -16:
                    rq = q if q[0] > -16 else (-q[0] - 31, q[1]); lq = (-rq[0] - 31, rq[1])
                    if cost + 1 > budget: continue
                    pick += [p for p in (rq, lq) if p in cand or p == rq]; cost += 1
                else:
                    if cost + 1 > budget: continue
                    pick.append(q); cost += 1
            tot = sum(cand.get(p, 0) for p in pick)
            if best is None or tot > best[0]: best = (tot, pick)
        pick = best[1]
        cover = np.zeros((240, 320), bool)
        for (cxo, y0) in pick: cover[max(0, y0):y0 + 32, max(0, mx + cxo):mx + cxo + 32] = True
        # a soft edge where the halo goes on past the blocks: thinned out (2×2 dither) over the last 4 px inside
        def grow(m, n):     # (m spread n px, the 4 neighbours a step)
            for _ in range(n):
                g = m.copy(); g[1:] |= m[:-1]; g[:-1] |= m[1:]; g[:, 1:] |= m[:, :-1]; g[:, :-1] |= m[:, 1:]; m = g
            return m
        D2i = np.array([[0, 2], [3, 1]]); py, px = np.mgrid[0:240, 0:320]
        beyond = (k >= 0) & ~cover
        if sym:
            # a round moon: its halo cut round, at the nearest of it the blocks leave out, thinned over the last 8 px
            d = np.hypot(px - mx, py - my)
            rc = min(d[beyond].min() if beyond.any() else 999, r + HALO_R + 0.5)
            keep = d < rc - 0.5   # (a clean round edge, not thinned out with a dither)
            kk = np.where(cover & keep, k, -1)
        else:
            # thinned over the last FADE px of the blocks where it goes on past them (the stars' great moon sinks into
            # its cloud sea)
            F = 12 if t == 'stars' else 4
            dd = np.full((240, 320), 99)
            for i in range(F + 1, 0, -1): dd[~grow(~cover, i - 1) & cover] = i
            thin = np.zeros_like(cover)   # (no thinning out with a dither: a clean edge)
            kk = np.where(cover & ~(thin & grow(beyond, F + 1)), k, -1)
        if sym:   # (exactly symmetric outside the middle column, about pixel mx)
            for x in range(0, mx - 16):
                xr = 2 * mx - x
                if xr < 320: kk[:, x] = kk[:, xr]
        # the palette: at most 12 colours (the rarest merged into their nearest; 13-15 are the light's on the sky, cone.c)
        def unkey(q): return np.array([q >> 6, (q >> 3) & 7, q & 7])
        while True:
            v, m = np.unique(kk[kk >= 0], return_counts=True)
            if len(v) <= 12: break
            def dist(a, b): a, b = unkey(a), unkey(b); return 3 * (a[0] - b[0]) ** 2 + 4 * (a[1] - b[1]) ** 2 + 2 * (a[2] - b[2]) ** 2
            costs = [(m[i] * min(dist(v[i], v[j]) for j in range(len(v)) if j != i), i) for i in range(len(v))]
            _, i = min(costs); j = min((j for j in range(len(v)) if j != i), key=lambda j: dist(v[i], v[j]))
            kk[kk == v[i]] = v[j]
        v = sorted(set(int(q) for q in kk[kk >= 0])); lut = {q: i + 1 for i, q in enumerate(v)}
        pal = [0] + [vce(tuple(int(z) for z in unkey(q))) for q in v] + [0] * (15 - len(v))
        # the blocks' cells
        def cells(x0, y0, flip):
            words = []
            for cy in (0, 16):
                for cx in (0, 16):
                    for plane in range(4):
                        for yy in range(16):
                            val = 0
                            for xx in range(16):
                                X = x0 + cx + xx; Y = y0 + cy + yy
                                q = kk[Y, X] if 0 <= X < 320 and 0 <= Y < 240 else -1
                                if q >= 0 and (lut[int(q)] >> plane) & 1: val |= 0x8000 >> xx
                            words.append(val)
            return words
        b0 = len(blks); ent = []
        # (the middle column first: on a line with too many sprites, the last entries go, the halo's edge before the disc)
        for (cxo, y0) in sorted(pick, key=lambda q: (abs(q[0] + 16) > 0, -wgt[max(0, q[1]):q[1] + 32, max(0, mx + q[0]):mx + q[0] + 32].sum())):
            flip = sym and cxo < -16
            src = (-cxo - 31, y0) if flip else (cxo, y0)
            wd = cells(mx + src[0], src[1], False)
            if not any(wd): continue
            if wd in blks[b0:]: bi = blks.index(wd, b0)
            else: bi = len(blks); blks.append(wd)
            ent.append((cxo, y0 - my, bi - b0, 0x11 | (0x08 if flip else 0), 14))
        nu = len(blks) - b0
        # the lake's moon road: its 32×16 blocks after the moon's (padded to 512 bytes), its palette after the moon's
        nu2 = 0; rpal = 255; ge0 = 0
        if t == 'lake':
            pats, rent, rp, ge0, tabs = road(t, None)
            for pw in pats: road_blk.add(len(blks)); blks.append(pw + [0] * 128)
            nu2 = len(pats); rpal = len(pals) + 1
            for (x, y0, pt, a) in rent: ent.append((x + ROAD_X - mx, y0 - my, nu + pt, a, 13))
            road_tabs[:] = tabs
            print(t, 'road', len(rent), 'sprites,', nu2 * 2, 'cells, glints from entry', ge0)
        assert nu <= budget, (t, nu, budget)
        print(t, 'world', n, 'rows', rows, 'blocks', len(ent), 'cells', nu * 4, 'budget', budget * 4, 'colours', len(v),
              'covered %.0f%%' % (100 * best[0] / max(1, wgt.sum())))
        h.append('static const MoonBlk MOONB%d[%d] = {' % (n, len(ent)) + ', '.join('{%d,%d,%d,%d,%d}' % e_ for e_ in ent) + '};')
        # (its world row: the world's sky is the browser's as seen with the camera at the bottom, c; the moon goes up and
        #  down with it, as the world's sky colours and stars do)
        W.append('{%d,%d,%d,%d,%d,%d,%d,%d,%d,MOONB%d}' % (len(ent), nu, nu2, b0, mx, my + c - round(c * 0.05), len(pals), rpal, ge0, n))
        pals.append(pal)
        if nu2: pals.append(rp)
        # (a picture of it, for looking at: build/moon_<theme>.png)
        pv = np.zeros((240, 320, 3), np.uint8)
        for y in range(240):
            for x in range(320):
                q = kk[y, x]
                pv[y, x] = (unkey(int(q)) * 255 // 7) if q >= 0 else (0, 0, 0)
        Image.fromarray(pv).save(f'{B}/moon_{t}.png')
    # (the palettes first, 32 bytes each, in the first 512; then the blocks, 512 bytes each: none across a bank)
    for pal in pals: out += np.array(pal, '<u2').tobytes()
    assert len(out) <= 512; out += bytes(512 - len(out))
    # (then the glints' tables: colour c, shade l (0 bright, 1 faint): 64 VCE words from 512 + (c · 2 + l) · 128)
    for row in road_tabs: out += np.array(row, '<u2').tobytes()
    out += bytes(1536 - len(out))
    for wd in blks: out += np.array(wd, '<u2').tobytes()
    open(f'{B}/moon.bin', 'wb').write(bytes(out))
    # (each block's words that are its own, not the padding: tools/moonpack.js packs those)
    json.dump([128 if k in road_blk else 256 for k in range(len(blks))], open(f'{B}/moon.len.json', 'w'))
    h.append('typedef struct { u8 n, nu4, nu2; u16 b0; s16 x, y; u8 pal, rpal, ge0; const MoonBlk *e; } MoonDef;   /* (nu4, nu2: its 32×32 blocks, then its 32×16 ones; x: on the screen; y: its world row; b0: its first block in moon.bin, after the palettes and tables; pal: the moon\'s palette, rpal: the road\'s (255: none), ge0: the road\'s first glint entry) */')
    h.append('#define GL_N %d   /* the glints\' groups: entries ge0 + 2g (bright), + 1 (faint) */' % GL_N)
    h.append('static const u16 GL_STEP[%d] = {%s};   /* (8.8: 64 steps a period) */' % (GL_N, ','.join(str(round(64 * 256 / P)) for P in GL_P)))
    h.append('static const u8 GL_COL[%d] = {%s};' % (GL_N, ','.join(str(c) for c in GL_C)))
    h.append('static const u8 GL_PH0[%d] = {%s};' % (GL_N, ','.join(str(int(hsh(61, g) * 64)) for g in range(GL_N))))
    h.append('static const MoonDef MOON[17] = {' + ', '.join(W) + '};   /* (the worlds w0..w15, w22) */')
    open(f'{B}/moon.h', 'w').write('\n'.join(h) + '\n')
    assert len(out) <= 65536, 'moon.bin over 64 KB (moon.c offsets are 16-bit)'
    print('moon.bin', len(out), 'bytes')

if __name__ == '__main__': main()
