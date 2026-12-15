"""CLOSING TIME — THE RUSTY ANCHOR, the harbour bar the whole game happens in (one screen, 320×240), its props,
the effects and the title logo. Scale as claude/bitbox-rungun-style.md §1.1: a person 40 px ≈ 1.7 m, doors 54 px,
stools and tables at the same scale. The light is the hanging lamps' warm yellow; the night outside is blue."""
import math, os
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from pix import Layer, R, hx, shift

SW, SH = 320, 240
WALL_Y = 150          # where the back wall meets the floor
WIN = (62, 66, 52, 44)    # the back window: x, y, w, h (the bottom at y 110)
BACKDOOR = (152, 96, 30, 54)
COUNTER_X = 214
CLOCK = (126, 46)

WOOD = R('#9a5a2c'); DWOOD = R('#6a3a22'); LWOOD = R('#c88a4c'); BRASS = R('#e6b23a'); STEEL = R('#9aa2ba')
GLASS = R('#c8e0d8'); GREEN = R('#3a8a5a'); AMBER = R('#d08a2a'); RED = R('#c03a3a'); WALL = R('#5a3e4e'); PAPER = R('#e8dcc0')
TILE = R('#3e5a5a')


def bar():
    L = Layer(SW, SH)
    yy, xx = L.yy, L.xx
    # ---- the back wall: dark plaster above, wood wainscot below, a picture rail
    a = L.a
    wall = yy < WALL_Y
    a[wall] = hx('#4a3444')
    # plaster texture: soft vertical streaks and stains
    rng = np.random.default_rng(7)
    noise = rng.random((SH, SW))
    a[wall & (noise < 0.06)] = hx('#54394c')
    a[wall & (noise > 0.97)] = hx('#3e2a3a')
    for x0 in range(0, SW, 37):
        a[(yy < 104) & (xx == x0 + (yy // 9) % 2)] = hx('#41303e')
    # wainscot panels
    wain = (yy >= 104) & (yy < WALL_Y)
    a[wain] = hx('#6a3a22')
    a[wain & ((xx % 32) < 2)] = hx('#4a2416')
    a[wain & ((xx % 32) == 2)] = hx('#8a5230')
    a[(yy >= 110) & (yy < 144) & ((xx % 32) >= 6) & ((xx % 32) < 28) & wain] = hx('#7a4428')
    a[(yy == 110) & ((xx % 32) >= 6) & ((xx % 32) < 28)] = hx('#4a2416')
    a[(yy == 143) & ((xx % 32) >= 6) & ((xx % 32) < 28)] = hx('#9a6236')
    a[(yy >= 102) & (yy < 106)] = hx('#8a5230'); a[yy == 101] = hx('#2a1418'); a[yy == 106] = hx('#3a1c12')
    a[(yy >= 146) & (yy < WALL_Y)] = hx('#3a1c12')   # skirting
    # ceiling beam
    a[yy < 18] = hx('#2a1a20'); a[(yy >= 14) & (yy < 18)] = hx('#5a3424'); a[yy == 18] = hx('#1a0c10')
    for x0 in range(10, SW, 64):
        a[(yy < 14) & (xx >= x0) & (xx < x0 + 6)] = hx('#3a2228')

    # ---- the floor: planks running across, darker towards the wall, seams staggered
    fl = yy >= WALL_Y
    for y in range(WALL_Y, SH):
        k = (y - WALL_Y) / (SH - WALL_Y)
        ph = int((math.sqrt(k) * 14))   # planks get taller towards the front
        base = ['#5a3220', '#643a24', '#6e4028', '#5e3622'][ph % 4]
        a[y, :] = hx(base)
        if k > 0 and int(math.sqrt(k) * 14) != int(math.sqrt(max(0, (y - 1 - WALL_Y) / (SH - WALL_Y))) * 14):
            a[y, :] = hx('#2e1810')
            if y + 1 < SH:
                a[y + 1, :] = hx('#7a4a2e')
    for y in range(WALL_Y, SH):
        k = (y - WALL_Y) / (SH - WALL_Y)
        band = int(math.sqrt(k) * 14)
        off = (band * 47) % 90
        for x in range(off % 90 - 90, SW, 90):
            if 0 <= x < SW:
                a[y, x] = hx('#2e1810')
    # the sheen under the lamps (warm pools)
    for lx in (96, 190):
        pool = fl & (((xx - lx) / 70) ** 2 + ((yy - 196) / 26) ** 2 < 1)
        a[pool, :3] = np.minimum(255, a[pool, :3].astype(np.uint16) * 9 // 8).astype(np.uint8)

    # ---- the back window: night harbour outside, panes, sill
    wx, wy, ww, wh = WIN
    L.part(L.rect(wx - 4, wy - 4, ww + 8, wh + 10), DWOOD, s1=1, s2=2)
    sky = L.rect(wx, wy, ww, wh)
    a[sky] = hx('#1e2a5a')
    a[sky & (yy > wy + wh * 0.45)] = hx('#26346a')
    a[sky & (yy > wy + wh - 12)] = hx('#162048')   # the water
    for i, (sx, sy) in enumerate(((wx + 8, wy + 6), (wx + 30, wy + 4), (wx + 44, wy + 12), (wx + 18, wy + 14))):
        L.dot(sx, sy, '#fff6c8')
    # the moon and a lighthouse on the far pier
    L.put(L.ell(wx + 38, wy + 9, 4, 4) & sky, '#fff2c0'); L.put(L.ell(wx + 40, wy + 8, 3, 3) & sky, '#1e2a5a')
    L.put(L.rect(wx + 10, wy + 18, 4, 14) & sky, '#3a3a58'); L.put(L.rect(wx + 9, wy + 16, 6, 3), '#ffd23f')
    L.put(L.poly([(wx + 14, wy + 17), (wx + ww, wy + 10), (wx + ww, wy + 24)]) & sky & ((xx + yy) % 2 == 0), '#4a5a8a')
    for k in range(5):
        L.put(L.rect(wx + 4 + k * 10, wy + wh - 8 + (k % 2) * 3, 5, 1), '#5a6aa0')
    # mullions
    a[(xx == wx + ww // 2) & sky] = hx('#4a2416'); a[(yy == wy + wh // 2) & sky] = hx('#4a2416')
    L.put(L.rect(wx - 6, wy + wh + 2, ww + 12, 4), '#8a5230'); L.put(L.rect(wx - 6, wy + wh + 5, ww + 12, 1), '#2a1418')
    L.put(L.rect(wx - 6, wy + wh + 2, ww + 12, 1), '#b07a46')

    # ---- the back door (the back room: more customers come out of it)
    bx, by, bw, bh = BACKDOOR
    L.part(L.rect(bx - 3, by - 3, bw + 6, bh + 3), DWOOD, s1=1, s2=2)
    L.part(L.rect(bx, by, bw, bh), R('#3a5a4a'), s1=1, s2=3)
    for py in (by + 6, by + 30):
        L.paint(L.rect(bx + 4, py, bw - 8, 18), '#2e4a3c')
    L.part(L.ell(bx + bw - 6, by + 30, 2, 2), BRASS, s1=0, s2=1)
    L.put(L.rect(bx + 6, by - 12, 18, 7), '#2a1418'); L.put(L.rect(bx + 7, by - 11, 16, 5), '#e8dcc0')

    # ---- the wall's clutter: a life ring, a dartboard, a pinned notice
    L.part(L.ell(36, 58, 10, 10) & ~L.ell(36, 58, 5, 5), R('#e8e4dc'), s1=1, s2=2)
    for an in (0.6, 2.2, 3.8, 5.4):
        L.paint(L.ell(36 + math.cos(an) * 7.5, 58 + math.sin(an) * 7.5, 2.6, 2.6), '#d83a3a')
    
    L.part(L.ell(196, 66, 8, 8), R('#2a2a2a'), s1=0, s2=1)
    for r, col in ((6.5, '#e8dcc0'), (5, '#c03a3a'), (3.5, '#e8dcc0'), (1.6, '#3a8a5a')):
        L.paint(L.ell(196, 66, r, r), col)
    L.put(L.line1([(198, 63), (203, 59)]), '#e6b23a')
    L.part(L.poly([(26, 76), (44, 74), (45, 92), (27, 94)]), PAPER, s1=0, s2=2)
    for k in range(4):
        L.paint(L.rect(29, 79 + k * 3, 13 - (k % 2) * 4, 1), '#8a7a68')
    L.dot(35, 75, '#c03a3a')

    # ---- the clock (hands drawn by the game) and the neon sign (lit by the game)
    cx, cy = CLOCK
    L.part(L.ell(cx, cy, 14, 14), DWOOD, s1=1, s2=2)
    L.part(L.ell(cx, cy, 11, 11), PAPER, s1=0, s2=2, rim=False)
    for h in range(12):
        an = h / 12 * math.tau
        L.dot(cx + math.sin(an) * 9, cy - math.cos(an) * 9, '#3a2418')
    L.put(L.rect(cx - 1, cy + 14, 3, 18), '#4a2416'); L.part(L.ell(cx, cy + 34, 4, 4), BRASS, s1=0, s2=1)

    # ---- the bar: shelves of bottles, the mirror, the counter, beer taps
    L.part(L.rect(COUNTER_X - 4, 26, SW - COUNTER_X + 4, 78), DWOOD, s1=1, s2=2)
    mir = L.rect(COUNTER_X + 2, 30, SW - COUNTER_X - 4, 70)
    a[mir] = hx('#3a4a5a')
    a[mir & (((xx - yy) % 29) < 3)] = hx('#5a6a7a')
    rng2 = np.random.default_rng(3)
    for shelf_y in (52, 78, 102):
        L.part(L.rect(COUNTER_X, shelf_y, SW - COUNTER_X, 4), LWOOD, s1=1, s2=2)
        x = COUNTER_X + 4
        while x < SW - 6:
            kind = rng2.integers(0, 5)
            col = [GREEN, AMBER, RED, R('#5a7ac0'), R('#d8d0b8')][kind]
            h = int(rng2.integers(12, 19)); w = int(rng2.integers(4, 7))
            body = L.rect(x, shelf_y - h + 5, w, h - 5) | L.rect(x + w // 2 - 1, shelf_y - h, 2, 6)
            L.part(body, col, s1=0, s2=2)
            L.dot(x + 1, shelf_y - h + 7, col.cols[5])
            if kind < 3:
                L.paint(L.rect(x, shelf_y - h + 9, w, 3), '#e8dcc0')
            x += w + int(rng2.integers(1, 4))
    # the counter top and front
    ctop = L.poly([(COUNTER_X - 10, 122), (SW, 122), (SW, 130), (COUNTER_X - 14, 130)])
    L.part(ctop, LWOOD, s1=1, s2=2)
    cfront = L.rect(COUNTER_X - 12, 130, SW - COUNTER_X + 12, 22)
    L.part(cfront, WOOD, s1=1, s2=3)
    for x in range(COUNTER_X - 4, SW, 18):
        L.paint(L.rect(x, 134, 12, 14), WOOD.cols[2]); L.paint(L.rect(x, 134, 12, 1), WOOD.cols[1])
    L.put(L.rect(COUNTER_X - 12, 148, SW - COUNTER_X + 12, 2), '#b08a3a')   # the brass foot rail
    for tx in (240, 256):   # beer taps
        L.part(L.rect(tx, 108, 4, 14), BRASS, s1=0, s2=1)
        L.part(L.rect(tx - 1, 104, 6, 5), R('#2a2a30'), s1=0, s2=1)
    L.part(L.rect(288, 112, 14, 10), BRASS, s1=0, s2=1)   # the till
    L.put(L.rect(290, 114, 10, 3), '#3a2418')

    # ---- the left wall: the way out (swing doors drawn by the game) with its EXIT lamp
    L.part(L.rect(0, 92, 22, 64), DWOOD, s1=1, s2=2)
    a[(yy >= 96) & (yy < 156) & (xx < 16)] = hx('#121a34')   # the street beyond: the night
    a[(yy >= 140) & (yy < 156) & (xx < 16)] = hx('#2a2a3a')
    L.put(L.rect(0, 84, 22, 8), '#1a0c10'); L.put(L.rect(2, 85, 18, 6), '#3a0c10')
    # the hanging lamps
    for lx in (96, 190):
        L.put(L.rect(lx, 0, 1, 26), '#1a0c10')
        L.part(L.poly([(lx - 9, 34), (lx + 10, 34), (lx + 5, 26), (lx - 4, 26)]), R('#3a5a4a'), s1=1, s2=2)
        L.put(L.rect(lx - 3, 34, 7, 2), '#fff2b0')
    outline_parts(L)
    return L


def outline_parts(L):
    """on a filled backdrop finish() finds no silhouette: line every part where it meets the plain wall/floor or
    another part drawn before it"""
    pid = L.pid
    edge = np.zeros_like(pid, bool)
    for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        nb = shift(pid, dx, dy)
        edge |= (pid > 0) & (nb < pid) & (shift(L.grp, dx, dy) != L.grp)
    L.a[edge & ~L.noline] = (L.ln[edge & ~L.noline].astype(np.uint16) * 9 // 20).astype(np.uint8) | np.array([0, 0, 0, 255], np.uint8)


def stool():
    L = Layer(20, 30)
    L.part(L.ell(10, 5, 8, 3), R('#a83a2a'), s1=1, s2=2)
    for x0, x1 in ((4, 2), (16, 18)):
        L.part(L.limb([(x0, 7), (x1, 28)], 2.2), DWOOD, s1=0, s2=1)
    L.part(L.limb([(10, 7), (10, 26)], 2.2), DWOOD, s1=0, s2=1)
    L.put(L.rect(4, 20, 13, 1), '#b08a3a')
    L.finish()
    return L.img()


def table(state):
    """a round pub table: whole, or broken in two halves"""
    L = Layer(44, 34)
    if state == 'whole':
        L.part(L.ell(22, 9, 20, 6), LWOOD, s1=1, s2=3)
        L.paint(L.ell(22, 8, 16, 4) & ~L.ell(22, 8, 15, 3), LWOOD.cols[2])
        L.part(L.rect(19, 14, 6, 14), DWOOD, s1=0, s2=2)
        L.part(L.ell(22, 30, 11, 3), DWOOD, s1=0, s2=2)
        # a glass and an ashtray on it
        L.part(L.rect(10, 0, 5, 7), GLASS, s1=0, s2=1); L.paint(L.rect(11, 3, 3, 3), AMBER.cols[3])
        L.part(L.ell(30, 7, 3, 1.5), STEEL, s1=0, s2=1)
    else:
        L.part(L.poly([(2, 24), (18, 18), (22, 24), (8, 32)]), LWOOD, s1=1, s2=2)
        L.part(L.poly([(26, 26), (42, 22), (40, 30), (24, 32)]), LWOOD, s1=1, s2=2)
        L.part(L.limb([(14, 30), (34, 24)], 3), DWOOD, s1=0, s2=1)
    L.finish()
    return L.img()


def barrel():
    L = Layer(24, 30)
    L.part(L.ell(12, 15, 11, 14), WOOD, s1=1, s2=3)
    for y in (6, 24):
        L.paint(L.rect(0, y, 24, 2), '#5a5a68')
    L.paint(L.line1([(12, 2), (12, 28)]), WOOD.cols[2])
    L.finish()
    return L.img()


def door(open_k):
    """one leaf of the swing doors, seen on the left wall: 0 closed … 3 flung wide (thinner as it turns)"""
    w = [14, 10, 6, 3][open_k]
    L = Layer(16, 40)
    L.part(L.rect(0, 2, w, 34), R('#8a3a2a'), s1=1, s2=2)
    if w > 5:
        for y in (8, 16, 24):
            L.paint(L.rect(2, y, w - 4, 4), R('#8a3a2a').cols[2])
    L.part(L.rect(0, 0, w, 3), LWOOD, s1=0, s2=1)
    L.finish()
    return L.img()


def window_broken():
    """the window once a customer has gone through it: jagged glass left in the frame"""
    wx, wy, ww, wh = WIN
    L = Layer(ww, wh)
    rng = np.random.default_rng(11)
    for side in range(4):
        for k in range(6):
            t = k / 6 + rng.uniform(0, .08)
            if side == 0: base = (t * ww, 0); tip = (base[0] + rng.uniform(-4, 4), rng.uniform(4, 12))
            elif side == 1: base = (t * ww, wh); tip = (base[0] + rng.uniform(-4, 4), wh - rng.uniform(4, 12))
            elif side == 2: base = (0, t * wh); tip = (rng.uniform(4, 12), base[1] + rng.uniform(-4, 4))
            else: base = (ww, t * wh); tip = (ww - rng.uniform(4, 12), base[1] + rng.uniform(-4, 4))
            b2 = (base[0] + (6 if side < 2 else 0), base[1] + (0 if side < 2 else 6))
            L.part(L.poly([base, tip, b2]), GLASS, s1=0, s2=1)
    L.finish()
    return L.img()


def shard(i):
    L = Layer(8, 8)
    pts = [[(1, 1), (6, 3), (2, 6)], [(1, 4), (5, 1), (6, 6)], [(2, 1), (6, 2), (4, 6), (1, 5)]][i % 3]
    L.part(L.poly(pts), GLASS, s1=0, s2=1)
    L.finish()
    return L.img()


def splinter(i):
    L = Layer(10, 10)
    a = i * 0.9
    L.part(L.limb([(5 - math.cos(a) * 4, 5 - math.sin(a) * 4), (5 + math.cos(a) * 4, 5 + math.sin(a) * 4)], 2.2, 1.2), LWOOD, s1=0, s2=1)
    L.finish()
    return L.img()


def mug_frame(k):
    """the mug a slinger throws, turning over in four frames"""
    L = Layer(14, 14)
    L.part(L.rect(4, 3, 6, 8), GLASS, s1=0, s2=1)
    L.paint(L.rect(5, 5, 4, 5), AMBER.cols[3])
    L.part(L.limb([(10, 5), (12, 7), (10, 9)], 1.4), GLASS, s1=0, s2=1)
    L.finish()
    im = L.img()
    return im.rotate(-90 * k)


def star(k):
    """the dizzy stars circling a dazed head (one star, the game rings them)"""
    L = Layer(7, 7)
    pts = [(3, 0), (4, 2), (6, 3), (4, 4), (3, 6), (2, 4), (0, 3), (2, 2)]
    L.put(L.poly(pts), '#ffe066' if k == 0 else '#fff8c8')
    L.dot(3, 3, '#ffffff')
    return L.img()


def impact(k):
    """the bang where a body hits: a white burst, then yellow, then a ring"""
    s = 26
    L = Layer(s, s)
    n = 8; r0 = [5, 9, 11][k]; r1 = [11, 13, 13][k]
    pts = []
    for i in range(n * 2):
        an = i / (n * 2) * math.tau
        r = r1 if i % 2 == 0 else r0 * 0.6
        pts.append((s / 2 + math.cos(an) * r, s / 2 + math.sin(an) * r))
    col = ['#ffffff', '#ffe066', '#ff9a2a'][k]
    L.put(L.poly(pts), col)
    if k > 0:
        L.put(L.ell(s / 2, s / 2, r0 * 0.6, r0 * 0.6), '#00000000' if False else '#fff8c8')
    if k == 2:
        L.a[L.ell(s / 2, s / 2, 6, 6)] = 0
    return L.img()


def dust(k):
    L = Layer(18, 12)
    r = [3, 5, 6, 6][k]
    cols = ['#d8c8b0', '#b8a890', '#8a7a68', '#6a5a50']
    L.put(L.ell(6, 8, r, r * 0.6), cols[k]); L.put(L.ell(12, 7, r * 0.8, r * 0.5), cols[k])
    if k == 3:
        L.a[(L.xx + L.yy) % 2 == 0] = 0
    return L.img()


def heart(full):
    L = Layer(9, 8)
    m = L.ell(2.5, 2.5, 2.6, 2.6) | L.ell(6.5, 2.5, 2.6, 2.6) | L.poly([(0, 3), (9, 3), (4.5, 8)])
    L.part(m, R('#e83a52') if full else R('#4a3a4a'), s1=0, s2=1)
    if full:
        L.dot(2, 2, '#ffd0d8')
    L.finish()
    return L.img()


# ---------------- the logo: a neon sign ----------------
FONT = os.path.join(os.path.dirname(__file__), 'fonts', 'Bungee-Regular.ttf')


def text_mask(text, size, track=1):
    f = ImageFont.truetype(FONT, size)
    W = int(sum(f.getlength(ch) + track for ch in text)) + 8
    im = Image.new('L', (W, size * 2), 0); d = ImageDraw.Draw(im); d.fontmode = '1'
    x = 2
    for ch in text:
        d.text((x, 2), ch, font=f, fill=255); x += f.getlength(ch) + track
    a = np.array(im) > 127
    ys, xs = np.nonzero(a)
    return a[ys.min():ys.max() + 1, xs.min():xs.max() + 1]


def neon_word(L, m, x, y, tube, glow, core='#ffffff', lit=True):
    """letters as neon tubes: a hollow tube (the outline of the letter) with a white-hot core and a soft halo"""
    h, w = m.shape
    big = np.zeros((L.h, L.w), bool); big[y:y + h, x:x + w] = m
    inner = big & shift(big, 1, 0) & shift(big, -1, 0) & shift(big, 0, 1) & shift(big, 0, -1)
    inner2 = inner & shift(inner, 1, 0) & shift(inner, -1, 0) & shift(inner, 0, 1) & shift(inner, 0, -1)
    rim = big & ~inner2
    halo = rim.copy()
    for d in range(1, 4):
        for dx, dy in ((d, 0), (-d, 0), (0, d), (0, -d), (d - 1, d - 1), (1 - d, 1 - d), (d - 1, 1 - d), (1 - d, d - 1)):
            halo |= shift(rim, dx, dy)
    if lit:
        L.put(halo & ~big & ((L.xx + L.yy) % 2 == 0), glow)
        L.put(big & ~rim, '#1a0c18')
        L.put(rim, tube)
        L.put(rim & ~shift(rim, 0, 1) & ~shift(rim, 1, 0), core)
        L.put(rim & (shift(rim, 0, 1) & shift(rim, 0, -1)) & ((L.xx + L.yy) % 3 == 0), core)
    else:
        L.put(big & ~rim, '#1a0c18'); L.put(rim, '#4a3a4a')
    return big


def logo(lit=True):
    L = Layer(240, 92)
    # the backboard the tubes are mounted on
    L.part(L.rect(4, 4, 232, 84), R('#2a1a2a'), s1=1, s2=2)
    L.put(L.rect(8, 8, 224, 76), '#1e1220')
    for x in (12, 226):
        for y in (12, 78):
            L.part(L.ell(x, y, 2, 2), STEEL, s1=0, s2=1)
    m1 = text_mask('CLOSING', 30, 2)
    m2 = text_mask('TIME', 30, 4)
    neon_word(L, m1, 120 - m1.shape[1] // 2, 12, '#ff5a9a', '#7a1a4a', lit=lit)
    neon_word(L, m2, 120 - m2.shape[1] // 2, 48, '#5af0e0', '#145a5a', lit=lit)
    L.finish(inner=False)
    return L.img()


def last_call(lit):
    """the LAST CALL sign over the bar (it flickers when the clock is near midnight)"""
    L = Layer(96, 22)
    L.part(L.rect(0, 0, 96, 22), R('#2a1a2a'), s1=1, s2=1)
    m = text_mask('LAST CALL', 12, 1)
    neon_word(L, m, 48 - m.shape[1] // 2, 5, '#ffd23f', '#7a5a10', lit=lit)
    L.finish(inner=False)
    return L.img()


def sign_closed(k):
    """the sign hung on the door at the end of a round: OPEN turned to CLOSED"""
    L = Layer(56, 30)
    L.put(L.line1([(28, 0), (8, 10)]), '#c8a060'); L.put(L.line1([(28, 0), (48, 10)]), '#c8a060')
    L.part(L.rect(4, 10, 48, 18), R('#e8dcc0') if k else R('#3a8a5a'), s1=1, s2=2)
    m = text_mask('CLOSED' if k else 'OPEN', 10, 1)
    big = np.zeros((L.h, L.w), bool); big[14:14 + m.shape[0], 28 - m.shape[1] // 2:28 - m.shape[1] // 2 + m.shape[1]] = m
    L.put(big, '#c0303a' if k else '#e8ffe8')
    L.finish(inner=False)
    return L.img()
