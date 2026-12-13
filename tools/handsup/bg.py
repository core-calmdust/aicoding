"""HANDS UP! — stage 1 "Fish Market at Dawn": the parallax layers and the props the stage is built from.
Sky (still), far harbour (×0.2), the town behind (×0.5) loop horizontally; props stand on the playfield (×1).
Light: a low sun from the right (dawn over the sea), so props are lit on their right side here."""
import math
import numpy as np
from PIL import Image
from pix import Layer, R, hx, shift

GROUND = 208   # the street's surface on the screen (y)


def dith(L, mask, col, phase=0):
    yy, xx = L.yy, L.xx
    L.put(mask & ((xx + yy + phase) % 2 == 0), col)


def band_grad(L, x, y, w, h, cols):
    n = len(cols)
    for i, c in enumerate(cols):
        y0 = int(y + i * h / n); y1 = int(y + (i + 1) * h / n)
        L.put(L.rect(x, y0, w, y1 - y0), c)
        if i:
            dith(L, L.rect(x, y0, w, 1), cols[i - 1])
            dith(L, L.rect(x, y0 - 1, w, 1), c, 1)


def sky():
    L = Layer(320, 150)
    band_grad(L, 0, 0, 320, 150, ['#2a2a5a', '#3a3270', '#56408a', '#7a4c94', '#a85a96', '#d06e8e', '#ec8a84', '#f8aa80', '#ffcc8e', '#ffe2a8'])
    # the low sun to the right, banded
    for r, c in ((30, '#ffd896'), (24, '#ffe8b4'), (18, '#fff6dc')):
        L.put(L.ell(246, 142, r, r), c)
    rng = np.random.default_rng(3)
    # long streak clouds lit from below
    for (x, y, w) in ((-10, 30, 120), (120, 18, 150), (60, 56, 90), (210, 46, 120), (250, 80, 80), (20, 92, 70), (150, 100, 60)):
        L.put(L.ell(x + w / 2, y, w / 2, 4.5), '#6a4a8a' if y < 60 else '#a85a8a')
        L.put(L.ell(x + w / 2 + 6, y + 2.5, w / 2 - 8, 2.2), '#ffb08a' if y > 40 else '#e88a8a')
        L.put(L.ell(x + w / 2 + 10, y + 3.5, w / 2 - 20, 1.2), '#ffe2b0')
    for k in range(30):   # last stars in the top
        L.dot(int(rng.integers(0, 320)), int(rng.integers(0, 30)), '#c8c0f0' if k % 3 else '#ffffff')
    return L.img()


def far():
    """the sea and the far side of the harbour: freighters, cranes, the lighthouse (loops every 640)"""
    L = Layer(640, 150)
    s1, s2 = '#4a3266', '#5e3c72'
    # sea from y 118
    band_grad(L, 0, 118, 640, 32, ['#9a6a9a', '#7a5a9a', '#5a4e8e', '#44447e'])
    rng = np.random.default_rng(5)
    for k in range(260):
        x = int(rng.integers(0, 640)); y = int(rng.integers(119, 150)); l = int(rng.integers(2, 9))
        L.put(L.rect(x, y, l, 1), '#ffd8a0' if (x % 640) > 520 and y < 136 else ('#b88aaa' if y < 130 else '#6a6aa8'))
    # far shore
    L.put(L.poly([(0, 118), (0, 110), (90, 108), (180, 112), (260, 106), (380, 110), (470, 104), (640, 110), (640, 118)]), s2)
    # freighters
    for x0, w in ((40, 110), (380, 140)):
        L.put(L.poly([(x0, 118), (x0 + w, 118), (x0 + w - 8, 108), (x0 + 6, 108)]), s1)
        L.put(L.rect(x0 + w - 40, 94, 26, 14), s1); L.put(L.rect(x0 + w - 34, 84, 8, 10), s1)
        for k in range(4):
            L.put(L.rect(x0 + 14 + k * 14, 100, 12, 8), [s2, '#6a3e70', s1, '#6a3e70'][k])
        L.dot(x0 + w - 30, 88, '#ffd896'); L.dot(x0 + w - 22, 98, '#ffd896')
    # gantry cranes
    for x0 in (210, 300, 520):
        L.put(L.rect(x0, 50, 3, 60), s1); L.put(L.rect(x0 + 22, 50, 3, 60), s1)
        L.put(L.rect(x0 - 24, 48, 80, 4), s1)
        for k in range(26):
            L.dot(x0 - 22 + k * 3, 50 + (k % 2), '#6a4478')
        L.put(L.rect(x0 + 40, 52, 1, 24), s1); L.put(L.rect(x0 + 37, 76, 7, 5), s1)
        L.dot(x0 - 22, 47, '#ff6a5a')
    # lighthouse on a mole
    L.put(L.rect(600, 112, 40, 6), s1)
    L.put(L.poly([(612, 112), (626, 112), (623, 70), (615, 70)]), '#e8d0d8')
    for y in (80, 96):
        L.put(L.rect(613, y, 13, 5), '#c84a5a')
    L.put(L.rect(613, 64, 12, 6), '#ffe8a0'); L.put(L.rect(611, 62, 16, 2), s1)
    # gulls
    for gx, gy in ((150, 70), (160, 64), (450, 50), (330, 84)):
        L.dots([(gx, gy), (gx + 1, gy - 1), (gx + 2, gy), (gx + 3, gy - 1), (gx + 4, gy)], '#fff0e0')
    return L.img()


def mid():
    """the old harbour town behind the market street: roofs, chimneys, washing lines (loops every 640)"""
    L = Layer(640, 170)
    rng = np.random.default_rng(7)
    base_y = 170
    x = 0
    wall_cols = ['#7a4a6a', '#6a4466', '#845070', '#5e3e60']
    roof_cols = ['#4a2c4e', '#5a3050', '#3e2848']
    while x < 640:
        w = int(rng.integers(40, 72)); h = int(rng.integers(60, 110))
        wc = wall_cols[int(rng.integers(0, 4))]; rc = roof_cols[int(rng.integers(0, 3))]
        y0 = base_y - h
        L.put(L.rect(x, y0, w, h), wc)
        L.put(L.rect(x + w - 3, y0, 3, h), '#9a6078')     # sunlit right edge
        # roof (gable or flat)
        if rng.random() < 0.6:
            L.put(L.poly([(x - 2, y0), (x + w / 2, y0 - 16), (x + w + 2, y0)]), rc)
            L.put(L.line1([(x + w / 2, y0 - 16), (x + w + 2, y0)]), '#c86a6a')
        else:
            L.put(L.rect(x - 1, y0 - 3, w + 2, 3), rc)
        if rng.random() < 0.7:
            cx = x + int(rng.integers(6, w - 10)); L.put(L.rect(cx, y0 - 22, 6, 14), rc); L.put(L.rect(cx - 1, y0 - 23, 8, 2), '#2e1c34')
        # windows, some lit warm
        for wy in range(y0 + 8, base_y - 14, 16):
            for wx in range(x + 6, x + w - 8, 12):
                lit = rng.random() < 0.18
                L.put(L.rect(wx, wy, 6, 8), '#ffc870' if lit else '#3a2442')
                if not lit:
                    L.put(L.rect(wx, wy, 6, 1), '#8a5070')
                L.put(L.rect(wx - 1, wy + 8, 8, 1), '#9a6078')
        x += w + int(rng.integers(0, 6))
    # washing lines between the houses
    for x0 in (60, 250, 430):
        pts = [(x0 + k, 92 + 8 * math.sin(k / 50 * math.pi)) for k in range(0, 51, 2)]
        L.put(L.line1(pts), '#2e1c34')
        for k, c in enumerate(['#ffffff', '#e2343e', '#ffe08a', '#38b4a8']):
            px_ = x0 + 8 + k * 10; py_ = int(92 + 8 * math.sin((8 + k * 10) / 50 * math.pi))
            L.put(L.rect(px_, py_, 6, 8 - (k % 2) * 2), c)
    # a soft haze toward the bottom
    dith(L, L.rect(0, 150, 640, 20), '#a86a88')
    return L.img()


# ---------------- props (parallax 1) ----------------
def ground_tile():
    """64×32 tile under GROUND: wet cobbles with a kerb"""
    L = Layer(64, 32)
    L.put(L.rect(0, 0, 64, 32), '#3e3044')
    L.put(L.rect(0, 0, 64, 3), '#7a6070'); L.put(L.rect(0, 0, 64, 1), '#a8889a'); L.put(L.rect(0, 3, 64, 1), '#2a1e30')
    for j in range(7):
        for i in range(-1, 9):
            x = i * 8 + (j % 2) * 4; y = 5 + j * 4
            L.put(L.rect(x, y, 7, 3), '#5a4656' if (i * 3 + j) % 5 else '#6a5262')
            L.put(L.rect(x, y, 7, 1), '#7a6272')
    for k in range(10):
        x = (k * 23) % 64; y = 6 + (k * 11) % 24
        L.put(L.rect(x, y, 3, 1), '#ffc8a0')   # dawn glinting on the wet stones
    return L.img()


def stall(variant):
    """a fish stall: striped awning (a platform you can stand on), a counter of fish on ice, crates. 96×88."""
    L = Layer(100, 92)
    stripe = [('#e2343e', '#fff2dc'), ('#2c7ab0', '#fff2dc'), ('#38a050', '#fff2dc')][variant % 3]
    by = 92
    # posts
    for px_ in (6, 88):
        L.part(L.rect(px_, 22, 4, by - 22), R('#8a5a34'), s1=0, s2=1)
    # counter with ice and fish
    L.part(L.rect(2, by - 34, 96, 34), R('#a8703a'), s1=1, s2=2)
    for k in range(1, 4):
        L.put(L.rect(3, by - 34 + k * 8, 94, 1), '#6a4020')
    L.put(L.rect(2, by - 38, 96, 6), '#d8f0ff'); L.put(L.rect(2, by - 38, 96, 1), '#ffffff')
    fish_cols = ['#8ab0c8', '#c8a0b0', '#a8c0a0', '#e8a080']
    for k in range(9):
        x = 6 + k * 10; c = fish_cols[(k + variant) % 4]
        L.part(L.poly([(x, by - 40), (x + 3, by - 43), (x + 7, by - 43), (x + 9, by - 40), (x + 7, by - 38), (x + 3, by - 38)]), R(c), s1=0, s2=1)
        L.dot(x + 2, by - 41, '#1e1236')
    # price boards
    for k, px_ in enumerate((14, 60)):
        L.put(L.rect(px_, by - 30, 18, 10), '#f6ead0'); L.put(L.rect(px_ + 2, by - 27, 9, 1), '#3a2a2a'); L.put(L.rect(px_ + 2, by - 24, 13, 1), '#c83a3a')
    # hanging fish from the awning
    for k in range(4):
        x = 18 + k * 20
        L.put(L.rect(x, 26, 1, 6), '#3a2a2a')
        L.part(L.poly([(x - 2, 32), (x + 2, 32), (x + 3, 44), (x, 47), (x - 3, 44)]), R(fish_cols[k % 4]), s1=0, s2=1)
    # the awning: scalloped stripes
    for k in range(10):
        x = k * 10
        col = stripe[k % 2]
        L.part(L.poly([(x, 10), (x + 10, 10), (x + 10, 24), (x + 7, 27), (x + 3, 27), (x, 24)]), R(col), s1=0, s2=2, light=(1, -1))
    L.put(L.rect(0, 8, 100, 3), '#5a2e2e')
    L.finish()
    return L.img()


def crate(w, h, kind=0):
    L = Layer(w, h)
    m = L.rect(0, 0, w, h)
    L.part(m, R(['#b07a40', '#8a8a5a', '#a86a4a'][kind]), s1=1, s2=2, light=(1, -1))
    for k in range(1, 3):
        L.paint(L.rect(1, k * h // 3, w - 2, 1), '#5a3418')
    L.paint(L.line1([(2, 2), (w - 3, h - 3)]), '#6a4020')
    if kind == 1:   # FISH stencil
        L.paint(L.rect(w // 2 - 5, h // 2 - 2, 10, 4), '#e8e0b0')
    L.finish()
    return L.img()


def icebox():
    L = Layer(30, 20)
    L.part(L.rect(0, 2, 30, 18), R('#5a9ac8'), s1=1, s2=2, light=(1, -1))
    L.part(L.rect(0, 0, 30, 4), R('#d8f0ff'), s1=0, s2=1)
    L.paint(L.rect(4, 8, 22, 1), '#ffffff')
    L.finish()
    return L.img()


def barrel():
    L = Layer(18, 24)
    L.part(L.ell(9, 12, 8.5, 12), R('#8a5a34'), s1=1, s2=3, light=(1, -1))
    for y in (4, 19):
        L.paint(L.rect(0, y, 18, 2), '#4a4e64')
    L.finish()
    return L.img()


def lamp():
    L = Layer(16, 80)
    L.part(L.rect(6, 12, 4, 68), R('#3a4a5a'), s1=0, s2=1)
    L.part(L.rect(4, 72, 8, 8), R('#3a4a5a'), s1=0, s2=1)
    L.part(L.poly([(2, 4), (14, 4), (12, 14), (4, 14)]), R('#3a4a5a'), s1=0, s2=1)
    L.put(L.rect(5, 6, 6, 7), '#fff0a0')
    L.finish()
    return L.img()


def bollard():
    L = Layer(12, 14)
    L.part(L.poly([(2, 14), (10, 14), (9, 4), (11, 2), (11, 0), (1, 0), (1, 2), (3, 4)]), R('#3a3a4a'), s1=0, s2=2, light=(1, -1))
    L.finish()
    return L.img()


def warehouse(variant):
    """a brick warehouse facade 160×150 with a big sliding door and a roof eave you can run along"""
    L = Layer(160, 150)
    brick = ['#8a4a4a', '#7a4a5a', '#8a5a44'][variant % 3]
    L.part(L.rect(0, 10, 160, 140), R(brick), s1=0, s2=3, light=(1, -1), rim=False)
    for j in range(35):
        for i in range(-1, 21):
            x = i * 8 + (j % 2) * 4; y = 12 + j * 4
            L.paint(L.rect(x, y + 3, 8, 1), R(brick).cols[2])
            L.paint(L.rect(x, y, 1, 3), R(brick).cols[2])
    # the eave
    L.part(L.rect(-2, 4, 164, 8), R('#4a3a4a'), s1=0, s2=2)
    L.put(L.rect(0, 4, 160, 1), '#d8907a')
    # windows (high) with dawn on the glass
    for x in (14, 120):
        L.put(L.rect(x, 26, 26, 22), '#2e2236')
        L.put(L.rect(x + 2, 28, 22, 18), '#5a5a8a')
        dith(L, L.rect(x + 2, 28, 22, 8), '#ffb08a')
        L.put(L.rect(x + 12, 28, 1, 18), '#2e2236'); L.put(L.rect(x + 2, 37, 22, 1), '#2e2236')
    # the sliding door with a stencilled number
    L.put(L.rect(48, 58, 64, 92), '#3a2a3a')
    L.put(L.rect(50, 60, 60, 90), '#5a4250')
    for x in range(52, 110, 6):
        L.put(L.rect(x, 60, 1, 90), '#3a2a3a')
    L.put(L.rect(48, 56, 64, 3), '#2a2030')
    L.put(L.rect(66, 70, 28, 18), '#d8a858'); L.put(L.rect(67, 71, 26, 16), '#ecc470')
    # number
    for (dx, dy, ww, hh) in ((76, 74, 8, 2), (82, 74, 2, 10), (76, 79, 8, 2)):
        L.put(L.rect(dx, dy, ww, hh), '#3a2a2a')
    L.finish()
    return L.img()


def poster():
    L = Layer(20, 26)
    L.put(L.rect(0, 0, 20, 26), '#e8d4a8'); L.put(L.rect(0, 0, 20, 5), '#b8382a')
    L.put(L.ell(10, 13, 5, 5), '#c8946a'); L.put(L.ell(9, 9, 6, 3), '#a23a48'); L.put(L.ell(10, 8, 6, 2.5), '#e8b03c')
    L.put(L.rect(3, 20, 14, 1), '#6a4a3a'); L.put(L.rect(5, 23, 10, 1), '#6a4a3a')
    L.outline_all('#3a2a2a')
    return L.img()


def crane():
    """a dockside crane leg + jib section reaching over the street (foreground silhouette parts are separate)"""
    L = Layer(90, 180)
    st = R('#d8803a')
    for x in (10, 60):
        L.part(L.rect(x, 20, 8, 160), st, s1=0, s2=2, light=(1, -1))
    for y in range(30, 180, 24):
        L.part(L.limb([(14, y), (64, y + 22)], 2.4), st, s1=0, s2=1)
        L.part(L.limb([(64, y), (14, y + 22)], 2.4), st, s1=0, s2=1)
    L.part(L.rect(0, 10, 90, 12), st, s1=0, s2=2)
    L.part(L.rect(30, 0, 30, 12), R('#4a4e64'), s1=0, s2=1)
    L.finish()
    return L.img()


def track_tile():
    """32×32 rail track on gravel, under GROUND in the rail yard"""
    L = Layer(32, 32)
    L.put(L.rect(0, 0, 32, 32), '#4a3e44')
    rng = np.random.default_rng(9)
    for k in range(70):
        L.dot(int(rng.integers(0, 32)), int(rng.integers(0, 32)), ['#6a5a5e', '#3a3036', '#7a6a6a'][k % 3])
    L.put(L.rect(4, 4, 10, 6), '#5a3a2a'); L.put(L.rect(20, 4, 10, 6), '#5a3a2a')   # sleepers
    L.put(L.rect(0, 0, 32, 2), '#a8a8b8'); L.put(L.rect(0, 2, 32, 2), '#5c6278')      # the rail head
    return L.img()


def signal_post():
    L = Layer(18, 90)
    L.part(L.rect(7, 10, 4, 80), R('#3a3a4a'), s1=0, s2=1)
    L.part(L.rect(2, 0, 14, 22), R('#2a2a3a'), s1=0, s2=1)
    L.put(L.ell(9, 6, 3, 3), '#ff4a3a'); L.put(L.ell(9, 15, 3, 3), '#3a4a3a')
    L.finish()
    return L.img()


def platform_roof():
    """the rail yard's covered platform roof: a long girder you can stand on; 120×20"""
    L = Layer(120, 40)
    L.part(L.rect(0, 0, 120, 8), R('#5c6278'), s1=0, s2=2)
    for x in range(0, 120, 12):
        L.part(L.limb([(x, 8), (x + 12, 20)], 2), R('#5c6278'), s1=0, s2=1)
    L.part(L.rect(54, 8, 6, 32), R('#5c6278'), s1=0, s2=1)
    L.finish()
    return L.img()
