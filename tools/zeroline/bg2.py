"""ZERO LINE — the corridor's back wall, painted the arcade run-and-gun way (claude/bitbox-zeroline-spec.md §8).

こあ2 (12-13): 「背景は建物がかっちりしすぎ。メタスラは遠景が柔らかく、建物もデフォルメが効いていてアートスタイルを感じる」.
So nothing here is a clean rectangle: the wall is a field of uneven steel plates, each a lump with its own lean, a chipped
corner now and then, a lit lip on the top and left (broken in places), a two-step shade on the bottom and right, dents,
rivets that weep grime. Fittings (windows, lockers, doors, monitors, pipes, fans) are lumps of the same kind, a pixel off
square, bulging, dented. Light falls in stepped pools under the lamps and the wall darkens toward the decks. Every tile
index gets its own seed, so no two neighbours repeat. The anchors the game animates over (fans, monitor, locker screen,
door lamp, keypad, gauge, steam joint, lamp) stay where game.js expects them."""
import math
import numpy as np
from PIL import Image, ImageDraw

WALL_H = 168
W = 64


def hx(h):
    h = h.lstrip('#')
    return np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)] + [255], np.int32)


def ramp(*cols):
    return [hx(c) for c in cols]


# steel: shade → light, the shadows lean violet, the lights warm
STEEL = ramp('#100e18', '#1c1a28', '#28263a', '#36334a', '#454159', '#55526a', '#6a677c', '#88848f', '#aea69e', '#d8ccbc')
def tint(rp, col, k):
    c = hx(col)
    return [np.array([int(v[i] * (1 - k) + c[i] * k) for i in range(3)] + [255], np.int32) for v in rp]


# faded paint on some plates (same steps as STEEL so the light can move along them)
TEAL = tint(STEEL, '#3a7a80', 0.22)
OLIVE = tint(STEEL, '#7a7040', 0.2)
RAMPS = None
RUST = ramp('#2a140e', '#4a2214', '#6e3418', '#94501e', '#b8722a')
PAINT_Y = ramp('#3a2a08', '#6a4c0e', '#a87a14', '#e0a822', '#ffd860')
PAINT_R = ramp('#3a0c10', '#6a1418', '#a0221e', '#d03a26', '#f87050')
PAINT_B = ramp('#0e1a30', '#1a3050', '#2a4a74', '#3c6a9a', '#68a0c8')
SCREEN = ramp('#021410', '#06261e', '#0c3a2c')
GLOW_W = hx('#ffe8b0')


class Wall:
    def __init__(self, seed, w=W, h=WALL_H):
        self.w, self.h = w, h
        self.a = np.zeros((h, w, 4), np.int32)
        self.r = np.random.default_rng(seed)
        self.yy, self.xx = np.mgrid[0:h, 0:w]

    def mask(self, pts):
        m = Image.new('L', (self.w, self.h), 0)
        ImageDraw.Draw(m).polygon([tuple(p) for p in pts], fill=1)
        return np.array(m) > 0

    def ell(self, cx, cy, rx, ry):
        return ((self.xx - cx) / rx) ** 2 + ((self.yy - cy) / ry) ** 2 <= 1

    def put(self, m, c):
        self.a[m] = c

    def dot(self, x, y, c):
        if 0 <= x < self.w and 0 <= y < self.h:
            self.a[y, x] = c

    def img(self):
        return Image.fromarray(np.clip(self.a, 0, 255).astype(np.uint8), 'RGBA')


def sh(m, dx, dy):
    o = np.zeros_like(m)
    h, w = m.shape
    o[max(0, dy):h + min(0, dy), max(0, dx):w + min(0, dx)] = m[max(0, -dy):h + min(0, -dy), max(0, -dx):w + min(0, -dx)]
    return o


def lump(Wl, pts, rp, tone, chip=0.5, rivets=False, dents=0, lit=2, shade=2, grime=True):
    """an uneven solid: corners jittered a pixel, maybe one chipped off, painted in cel steps from the ramp rp"""
    r = Wl.r
    pts = [(x + int(r.integers(-1, 2)), y + int(r.integers(-1, 2))) for x, y in pts]
    if chip and r.random() < chip and len(pts) == 4:
        k = int(r.integers(0, 4)); c = int(r.integers(2, 5))
        px, py = pts[k]
        nx, ny = pts[(k + 1) % 4]; bx, by = pts[(k - 1) % 4]
        def toward(a, b, d):
            L = max(1, math.hypot(b[0] - a[0], b[1] - a[1]))
            return (round(a[0] + (b[0] - a[0]) * d / L), round(a[1] + (b[1] - a[1]) * d / L))
        pts = pts[:k] + [toward((px, py), (bx, by), c), toward((px, py), (nx, ny), c)] + pts[k + 1:]
    m = Wl.mask(pts)
    n = len(rp)
    T = lambda d: rp[max(0, min(n - 1, tone + d))]
    Wl.put(m, T(0))
    top = m & ~sh(m, 0, 1); left = m & ~sh(m, 1, 0)
    bot = m & ~sh(m, 0, -1); right = m & ~sh(m, -1, 0)
    brk = r.random(m.shape) < 0.82
    Wl.put((top | left) & brk, T(lit))
    if lit > 1:
        Wl.put(sh(top, 0, 1) & m & ~bot & (r.random(m.shape) < 0.35), T(1))
    Wl.put(bot | right, T(-shade))
    if shade > 1:
        Wl.put((sh(bot, 0, -1) | sh(right, -1, 0)) & m & ~top & ~left, T(-1))
    ys, xs = np.nonzero(m)
    if len(xs) == 0:
        return m
    x0, x1, y0, y1 = xs.min(), xs.max(), ys.min(), ys.max()
    for _ in range(dents):
        if x1 - x0 < 10 or y1 - y0 < 8:
            break
        cx = int(r.integers(x0 + 4, x1 - 4)); cy = int(r.integers(y0 + 3, y1 - 3))
        d = ((Wl.xx - cx) / 3.2) ** 2 + ((Wl.yy - cy) / 2.0) ** 2
        Wl.put(m & (d < 1) & (Wl.yy < cy), T(-2)); Wl.put(m & (d < 1) & (Wl.yy >= cy), T(1))
        Wl.put(m & (d >= 1) & (d < 1.5) & (Wl.yy > cy), T(2))
    if rivets:
        for rx, ry in ((x0 + 3, y0 + 3), (x1 - 3, y0 + 3), (x0 + 3, y1 - 4), (x1 - 3, y1 - 4)):
            if r.random() < 0.8 and m[min(Wl.h - 1, ry), min(Wl.w - 1, max(0, rx))]:
                Wl.dot(rx, ry, T(3)); Wl.dot(rx, ry + 1, T(-2)); Wl.dot(rx + 1, ry + 1, T(-3))
                if grime:
                    for k in range(2, int(r.integers(3, 10))):
                        if ry + k < Wl.h and m[ry + k, rx] and r.random() < 0.8:
                            Wl.dot(rx, ry + k, T(-1))
    return m


def plates(Wl, courses, base=3):
    """the plate field: courses (y0, y1) of plates of uneven widths, seams forced at the tile edges"""
    r = Wl.r
    Wl.put(np.ones((WALL_H, W), bool), STEEL[1])
    for (y0, y1) in courses:
        x = 0
        while x < W:
            w = int(r.integers(18, 40))
            if W - (x + w) < 14:
                w = W - x
            t = base + int(r.integers(-1, 2))
            lean = int(r.integers(-1, 2))
            rp = STEEL if r.random() < 0.7 else (TEAL if r.random() < 0.6 else OLIVE)
            lump(Wl, [(x + 1 + lean, y0 + 1), (x + w - 1 + lean, y0 + 1), (x + w - 1, y1 - 1), (x + 1, y1 - 1)], rp, t,
                 rivets=True, dents=int(r.random() < 0.35))
            x += w


def light_pool(Wl, cx, cy, rx, ry, strength=1):
    """a stepped pool of lamp light: each step lifts the wall a tone (dithered at the edge)"""
    d = ((Wl.xx - cx) / rx) ** 2 + ((Wl.yy - cy) / ry) ** 2
    lift = (d < 0.35) * 2 + ((d >= 0.35) & (d < 1.0)) * 1 + ((d >= 1.0) & (d < 1.4) & (((Wl.xx + Wl.yy) % 2) == 0)) * 1
    lift *= strength
    _relight(Wl, lift, warm=True)


def _relight(Wl, lift, warm=False):
    """move every pixel up (or down) its ramp by lift steps (pixels of STEEL, TEAL or OLIVE); warm light leans gold"""
    a = Wl.a
    flat = a[..., :3].reshape(-1, 3)
    for rp in (STEEL, TEAL, OLIVE):
        S = np.array(rp)[:, :3]
        idx = np.full(flat.shape[0], -1)
        for i, c in enumerate(S):
            idx[(flat == c).all(1)] = i
        idx = idx.reshape(Wl.h, Wl.w)
        ok = (idx >= 0) & (lift != 0)
        ni = np.clip(idx + lift, 0, len(S) - 1)
        new = S[ni[ok]].astype(np.int32)
        if warm:
            up = (lift[ok] > 0)[:, None]
            new = np.where(up, np.clip(new + np.array([14, 8, -6]), 0, 255), new)
        a[ok, :3] = new


def depth_dark(Wl):
    """the wall darkens toward the decks (the light is in the middle of the room)"""
    y = Wl.yy
    lift = -(((y < 10) | (y > WALL_H - 12)) * 1) - (((y < 4) | (y > WALL_H - 6)) & (((Wl.xx + y) % 2) == 0)) * 1
    _relight(Wl, lift)


def grime(Wl, n=6):
    r = Wl.r
    for _ in range(n):   # streaks running down from seams
        x = int(r.integers(1, W - 1)); y = int(r.integers(10, WALL_H - 40)); L = int(r.integers(6, 26))
        for k in range(L):
            if r.random() < 0.7 - k / (L * 1.6):
                yy = y + k
                if yy < WALL_H and Wl.a[yy, x, 3]:
                    Wl.a[yy, x, :3] = (Wl.a[yy, x, :3] * 0.78).astype(np.int32)
    for _ in range(int(r.random() < 0.4)):   # a rust patch, dithered at its edge
        cx, cy = int(r.integers(4, W - 4)), int(r.integers(24, WALL_H - 20))
        rx, ry = r.integers(3, 7), r.integers(2, 5)
        d = ((Wl.xx - cx) / rx) ** 2 + ((Wl.yy - cy) / ry) ** 2
        m = (d < 1) & (Wl.a[..., 3] > 0) & (r.random(d.shape) < 0.85)
        Wl.put(m & (d < 0.4), RUST[2]); Wl.put(m & (d >= 0.4) & (((Wl.xx + Wl.yy) % 2) == 0), RUST[1])


def hazard_band(Wl, y0, h, phase=0):
    """a worn yellow/black band: the stripes chipped and scuffed"""
    r = Wl.r
    for y in range(y0, y0 + h):
        for x in range(W):
            on = ((x + y + phase) // 4) % 2 == 0
            c = PAINT_Y[3] if on else STEEL[1]
            if on and r.random() < 0.12:
                c = PAINT_Y[2]
            if y == y0:
                c = PAINT_Y[4] if on else STEEL[3]
            if y == y0 + h - 1:
                c = PAINT_Y[1] if on else STEEL[0]
            Wl.a[y, x] = c


def rail(Wl, y):
    """the hand rail: a round bar (lit top, dark under) on brackets, sagging a pixel between them"""
    for x in range(W):
        s = 1 if 20 < x < 44 else 0
        Wl.dot(x, y + s, STEEL[9]); Wl.dot(x, y + 1 + s, STEEL[7]); Wl.dot(x, y + 2 + s, STEEL[3])
        Wl.dot(x, y + 3 + s, STEEL[0])
    for bx in (10, 54):
        lump(Wl, [(bx, y + 3), (bx + 3, y + 3), (bx + 3, y + 8), (bx, y + 8)], STEEL, 5, chip=0)


def lamp(Wl, cx, cy):
    lump(Wl, [(cx - 6, cy - 3), (cx + 6, cy - 3), (cx + 5, cy + 3), (cx - 5, cy + 3)], STEEL, 3, chip=0)
    Wl.put(Wl.ell(cx, cy + 1, 4, 1.6), hx('#fff4d0'))
    Wl.put(Wl.ell(cx, cy + 1, 2, 1), hx('#ffffff'))
    light_pool(Wl, cx, cy + 26, 30, 40, 1)
    light_pool(Wl, cx, cy + 14, 16, 18, 1)


def window(Wl):
    """a porthole-ish window, the frame a heavy bolted lump a pixel off true; the glass is see-through"""
    r = Wl.r
    x0, y0, x1, y1 = 9, 36, 55, 80
    lump(Wl, [(x0 - 1, y0), (x1 + 1, y0 + 1), (x1, y1 + 1), (x0, y1)], STEEL, 2, chip=0.3, lit=1)
    frame = Wl.mask([(x0 + 1, y0 + 2), (x1 - 1, y0 + 3), (x1 - 2, y1 - 1), (x0 + 2, y1 - 2)])
    rim = frame & ~(sh(frame, 1, 0) & sh(frame, -1, 0) & sh(frame, 0, 1) & sh(frame, 0, -1))
    glass = frame & ~rim
    Wl.put(rim, STEEL[6])
    Wl.put(rim & sh(rim, 0, -1) & (Wl.yy > (y0 + y1) / 2), STEEL[3])
    # round the glass corners
    for cx, cy in ((x0 + 3, y0 + 4), (x1 - 3, y0 + 5), (x1 - 4, y1 - 3), (x0 + 4, y1 - 4)):
        c = Wl.ell(cx, cy, 2.2, 2.2)
        Wl.put(glass & ~c & (abs(Wl.xx - cx) <= 2) & (abs(Wl.yy - cy) <= 2) & (((Wl.xx < cx) == (cx < 32)) & ((Wl.yy < cy) == (cy < 58))), STEEL[6])
    glass = glass & ~((Wl.a[..., :3] == STEEL[6][:3]).all(-1))
    Wl.a[glass] = (0, 0, 0, 0)
    streak = glass & (((Wl.xx - Wl.yy * 0.7 + 400) % 26) < 2)
    Wl.a[streak] = (200, 225, 255, 55)
    # mullion, slightly bent, and bolts round the frame
    for y in range(y0 + 3, y1 - 1):
        x = 31 + (1 if y > 60 else 0)
        Wl.dot(x, y, STEEL[4]); Wl.dot(x + 1, y, STEEL[2])
    for k in range(7):
        bx = x0 + 3 + k * 7
        Wl.dot(bx, y0 + 1, STEEL[8]); Wl.dot(bx, y1, STEEL[8])
    Wl.dot(x0 + 4, y0 + 5, hx('#e0f0ff')); Wl.dot(x0 + 5, y0 + 5, hx('#e0f0ff')); Wl.dot(x0 + 4, y0 + 6, hx('#a0c0e0'))
    # a sector plate under it, worn yellow
    lump(Wl, [(21, 83), (43, 84), (42, 90), (22, 89)], PAINT_Y, 3, chip=0.4)
    for i, x in enumerate((25, 29, 33, 37)):
        Wl.put(Wl.mask([(x, 85), (x + 2, 85), (x + 2, 88), (x, 88)]), PAINT_Y[0] if i != 1 else PAINT_R[3])


def louvres(Wl, x0, x1, y0, y1, step=5):
    for y in range(y0, y1, step):
        lump(Wl, [(x0, y), (x1, y + (1 if (y // step) % 3 == 0 else 0)), (x1, y + 2), (x0, y + 2)], STEEL, 3, chip=0, lit=2, shade=1)


def lockers(Wl):
    r = Wl.r
    # a poster at head height, curling at a corner
    lump(Wl, [(10, 40), (29, 39), (30, 67), (11, 68)], ramp('#6a6050', '#9a8e74', '#c8bca0', '#e8dcc0', '#fff4dc'), 3, chip=0.7)
    Wl.put(Wl.mask([(12, 42), (28, 41), (28, 47), (12, 48)]), PAINT_R[3])
    for k in range(4):
        Wl.put(Wl.mask([(12, 51 + k * 4), (24 - (k * 5) % 7, 51 + k * 4), (24 - (k * 5) % 7, 52 + k * 4), (12, 52 + k * 4)]), hx('#5a5048'))
    Wl.put(Wl.ell(20, 62, 3, 3), PAINT_B[3])
    # the locker screen (the game scrolls text on it)
    lump(Wl, [(35, 45), (54, 45), (54, 58), (35, 58)], STEEL, 2, chip=0)
    Wl.put(Wl.mask([(37, 47), (52, 47), (52, 56), (37, 56)]), PAINT_B[1])
    # three lockers, one dented in, one door ajar
    for i, x in enumerate((7, 24, 41)):
        rp = [PAINT_B, ramp('#2a1a12', '#4a3020', '#6e4a30', '#8e6644', '#b08860'), PAINT_B][i]
        lean = (0, 1, -1)[i]
        lump(Wl, [(x + lean, 110), (x + 16 + lean, 110), (x + 16, 162), (x, 162)], rp, 3, chip=0.3, dents=1 + (i == 1))
        for y in range(115, 125, 2):
            Wl.put(Wl.mask([(x + 4 + lean, y), (x + 12 + lean, y), (x + 12 + lean, y), (x + 4 + lean, y)]), rp[0])
            Wl.dot(x + 4 + lean, y, rp[0])
            for xx in range(x + 4 + lean, x + 12 + lean):
                Wl.dot(xx, y, rp[0])
        Wl.dot(x + 12, 132, STEEL[9]); Wl.dot(x + 12, 133, STEEL[6]); Wl.dot(x + 12, 134, STEEL[6])
        if i == 2:   # ajar: a dark gap down its hinge side
            for y in range(112, 161):
                Wl.dot(x + 1, y, STEEL[0]); Wl.dot(x + 2, y, STEEL[1])
    lump(Wl, [(26, 141), (31, 141), (31, 146), (26, 146)], PAINT_R, 3, chip=0)


def door(Wl):
    lump(Wl, [(12, 99), (52, 98), (52, 168), (12, 168)], STEEL, 2, chip=0.2, lit=1)
    lump(Wl, [(16, 104), (32, 103), (32, 168), (16, 168)], STEEL, 5, rivets=True, dents=1)
    lump(Wl, [(32, 103), (48, 104), (48, 168), (32, 168)], STEEL, 4, rivets=True, dents=1)
    for y in range(104, 168):
        Wl.dot(32, y, STEEL[1])
    lump(Wl, [(18, 109), (30, 109), (30, 118), (18, 118)], STEEL, 1, chip=0)
    Wl.put(Wl.mask([(19, 111), (28, 111), (28, 116), (19, 116)]), PAINT_B[2]); Wl.dot(20, 112, hx('#a8d0f0'))
    for y in range(150, 156):
        for x in range(16, 48):
            on = ((x + y) // 3) % 2 == 0
            Wl.dot(x, y, PAINT_Y[3] if on and Wl.r.random() > 0.1 else STEEL[1])
    lump(Wl, [(52, 125), (59, 125), (59, 137), (52, 137)], STEEL, 2, chip=0)
    Wl.put(Wl.mask([(54, 127), (57, 127), (57, 130), (54, 130)]), SCREEN[1])
    for k in range(3):
        Wl.dot(54 + k % 2 * 2, 132 + k, STEEL[8])
    lump(Wl, [(23, 91), (41, 91), (41, 97), (23, 97)], STEEL, 2, chip=0)
    Wl.put(Wl.mask([(25, 93), (38, 93), (38, 95), (25, 95)]), hx('#1a6a2a'))
    # a vent grille above the door, bent
    lump(Wl, [(14, 30), (50, 31), (49, 66), (14, 65)], STEEL, 3, chip=0.5)
    louvres(Wl, 17, 46, 35, 62, 6)


def monitor(Wl):
    lump(Wl, [(13, 39), (51, 40), (50, 67), (14, 66)], STEEL, 4, chip=0.3, rivets=True)
    Wl.put(Wl.mask([(17, 43), (46, 43), (46, 60), (17, 60)]), SCREEN[1])
    Wl.put(Wl.mask([(17, 43), (46, 43), (46, 43), (17, 43)]), SCREEN[2])
    lump(Wl, [(29, 66), (34, 66), (34, 73), (29, 73)], STEEL, 3, chip=0)
    # the desk with switches at hand height
    lump(Wl, [(6, 119), (58, 118), (58, 124), (6, 124)], STEEL, 7, chip=0.3)
    lump(Wl, [(9, 124), (55, 124), (54, 139), (10, 139)], STEEL, 3, chip=0.2, dents=1)
    for k in range(6):
        lump(Wl, [(12 + k * 7, 126), (16 + k * 7, 126), (16 + k * 7, 129), (12 + k * 7, 129)], STEEL, 6, chip=0)
        Wl.dot(13 + k * 7, 131, [PAINT_R[4], PAINT_Y[4], hx('#3affa0')][k % 3])
    for k in range(3):
        lump(Wl, [(14 + k * 14, 132), (22 + k * 14, 132), (22 + k * 14, 135), (14 + k * 14, 135)], STEEL, 1, chip=0)
    for x in (12, 46):
        lump(Wl, [(x, 139), (x + 6, 139), (x + 6, 166), (x, 166)], STEEL, 2, chip=0)
    # cables slung under the screen, sagging
    for k, c in enumerate((STEEL[4], RUST[2], STEEL[5])):
        for x in range(4, 60):
            y = 76 + k * 5 + int(3 * math.sin((x - 4) / 56 * math.pi))
            Wl.dot(x, y, c); Wl.dot(x, y + 1, STEEL[1])


def pipes(Wl):
    r = Wl.r
    for i, (py, rad) in enumerate(((30, 4), (41, 3), (50, 4), (60, 3), (70, 4))):
        # a fat pipe, bowing a pixel; collars at its joints
        for x in range(2, 62):
            bow = int(round(math.sin(x / 64 * math.pi + i) * 1.2))
            for k in range(-rad, rad):
                t = 5 + (2 if k == -rad else 1 if k == -rad + 1 else -2 if k == rad - 1 else -1 if k >= rad - 2 else 0)
                Wl.dot(x, py + k + bow, STEEL[max(0, min(9, t + (i % 2)))])
        for cx in (12 + i * 9, 50 - i * 6):
            bow = int(round(math.sin(cx / 64 * math.pi + i) * 1.2))
            lump(Wl, [(cx, py - rad - 1 + bow), (cx + 3, py - rad - 1 + bow), (cx + 3, py + rad + bow), (cx, py + rad + bow)], STEEL, 6, chip=0, lit=2)
    # a down pipe to the valve, the steam joint at (32, 110)
    for y in range(72, 114):
        Wl.dot(30, y, STEEL[8]); Wl.dot(31, y, STEEL[6]); Wl.dot(32, y, STEEL[5]); Wl.dot(33, y, STEEL[3])
    lump(Wl, [(27, 110), (36, 110), (36, 115), (27, 115)], STEEL, 6, chip=0.3, dents=0)
    # gauge at (18, 116) — the game draws the needle
    Wl.put(Wl.ell(18, 116, 6.4, 6.4), STEEL[1]); Wl.put(Wl.ell(18, 116, 5.2, 5.2), hx('#e8e4d4'))
    Wl.put(Wl.ell(18, 116, 5.2, 5.2) & (Wl.yy > 117) & (Wl.xx > 18), hx('#b8b4a4'))
    Wl.dot(18, 116, STEEL[0]); Wl.dot(14, 113, STEEL[9])
    # the valve wheel, red, a little off round
    Wl.put(Wl.ell(44, 118, 7.2, 6.6) & ~Wl.ell(44, 118, 5.2, 4.8), PAINT_R[3])
    Wl.put(Wl.ell(44, 118, 7.2, 6.6) & ~Wl.ell(44, 118, 5.2, 4.8) & (Wl.yy > 119), PAINT_R[1])
    Wl.put(Wl.ell(44, 118, 7.2, 6.6) & ~Wl.ell(44, 118, 6.2, 5.6) & (Wl.yy < 116), PAINT_R[4])
    for x in range(38, 51):
        Wl.dot(x, 118, PAINT_R[2])
    for y in range(112, 125):
        Wl.dot(44, y, PAINT_R[2])
    Wl.put(Wl.ell(44, 118, 1.6, 1.6), STEEL[6])
    louvres(Wl, 8, 56, 132, 162, 6)


def vent(Wl):
    for cx in (20, 44):   # fan housings (the game spins the rotors), rings a little squashed
        Wl.put(Wl.ell(cx, 60, 12.5, 12), STEEL[1])
        Wl.put(Wl.ell(cx, 60, 12.5, 12) & ~Wl.ell(cx, 60, 11.2, 10.8) & (Wl.yy < 60), STEEL[6])
        Wl.put(Wl.ell(cx, 60, 12.5, 12) & ~Wl.ell(cx, 60, 11.2, 10.8) & (Wl.yy >= 60), STEEL[3])
        Wl.put(Wl.ell(cx, 60, 11, 10.6), STEEL[0])
        for k in range(4):
            a = k * math.pi / 2 + 0.6
            Wl.dot(int(cx + math.cos(a) * 11.6), int(60 + math.sin(a) * 11.2), STEEL[8])
    lump(Wl, [(10, 77), (54, 78), (54, 84), (10, 83)], PAINT_Y, 3, chip=0.4)
    for k in range(6):
        Wl.put(Wl.mask([(13 + k * 7, 80), (16 + k * 7, 80), (16 + k * 7, 81), (13 + k * 7, 81)]), PAINT_Y[0])
    # the extinguisher in its cabinet
    lump(Wl, [(43, 121), (56, 122), (56, 153), (43, 152)], STEEL, 2, chip=0)
    Wl.put(Wl.mask([(45, 123), (54, 123), (54, 150), (45, 150)]), PAINT_R[0])
    Wl.put(Wl.ell(50, 138, 3.4, 9), PAINT_R[3]); Wl.put(Wl.ell(49, 136, 1.2, 6), PAINT_R[4])
    Wl.put(Wl.ell(51.5, 140, 1.4, 6), PAINT_R[1])
    lump(Wl, [(48, 127), (52, 127), (52, 130), (48, 130)], STEEL, 6, chip=0)
    Wl.put(Wl.mask([(49, 137), (51, 137), (51, 140), (49, 140)]), hx('#f4f2ee'))
    louvres(Wl, 8, 37, 110, 160, 5)


def bay(Wl):
    lump(Wl, [(5, 5), (59, 6), (59, 12), (5, 12)], STEEL, 3, chip=0.3)
    for k in range(4):
        lump(Wl, [(7, 29 + k * 26), (57, 30 + k * 26), (56, 53 + k * 26), (8, 52 + k * 26)], STEEL, 3 + (k % 2), rivets=True, dents=1)
    lump(Wl, [(19, 65), (45, 66), (44, 77), (20, 76)], PAINT_R, 3, chip=0.5)
    for k in range(4):
        Wl.put(Wl.mask([(24 + k * 5, 69), (26 + k * 5, 69), (26 + k * 5, 73), (24 + k * 5, 73)]), PAINT_Y[4])


COURSES = [(0, 20), (20, 58), (58, 104), (104, 168)]


def wall(kind, seed=0):
    Wl = Wall(1000 + seed * 17 + hash(kind) % 97)
    plates(Wl, COURSES)
    {'win': window, 'locker': lockers, 'door': door, 'panel': monitor, 'pipe': pipes, 'vent': vent, 'bay': bay}[kind](Wl)
    if kind not in ('bay', 'door'):
        rail(Wl, WALL_H - 27)
        rail(Wl, 23)
    if kind in ('panel', 'pipe', 'locker'):
        lamp(Wl, 32, 12)
    grime(Wl, 7)
    depth_dark(Wl)
    hazard_band(Wl, WALL_H - 5, 5, phase=seed)
    hazard_band(Wl, 0, 4, phase=seed + 2)
    # a run of small coloured cable ends under the top band
    for cx in range(5, 64, 7):
        for k in range(2 + (cx * 7 + seed) % 3):
            Wl.dot(cx, 20 + k, hx('#2a6a3a') if cx % 2 else hx('#7a2a2a'))
    return Wl.img()


def haze(im, col=(64, 78, 118), k=0.42, soft=0.35):
    """far things, the arcade way: pushed toward a cool haze, their contrast lowered, their edges softened"""
    a = np.array(im.convert('RGBA')).astype(np.float32)
    rgb = a[..., :3]
    mean = rgb.mean(axis=(0, 1), keepdims=True)
    rgb = mean + (rgb - mean) * 0.8
    rgb = rgb * (1 - k) + np.array(col, np.float32) * k
    if soft:
        s = rgb.copy()
        s[:, 1:] = s[:, 1:] * 0.5 + rgb[:, :-1] * 0.5
        s[1:, :] = s[1:, :] * 0.5 + rgb[:-1, :] * 0.5
        rgb = rgb * (1 - soft) + s * soft
    # back to a small set of colours (posterise) so it stays pixel art, not a blur
    rgb = np.round(rgb / 6) * 6
    a[..., :3] = np.clip(rgb, 0, 255)
    return Image.fromarray(a.astype(np.uint8), 'RGBA')


def deck(top, k=0, w=32):
    """the deck you walk on (top=False: the floor, y 0 is the surface; top=True: the ceiling, its face at the bottom):
    a heavy lipped plate, scuffed and dented, bolted onto a girder, grating and shadow behind"""
    h = (240 - 212 + 2) if not top else (44 + 2)
    Wl = Wall(500 + k * 31 + (7 if top else 0), w, h)
    Wl.put(np.ones((h, w), bool), STEEL[0])
    def Y(y):   # floor coordinates (0 = surface) → this tile's rows
        return y if not top else h - 1 - y
    # grating and girder below the deck
    for x in range(0, w, 4):
        for y in range(15, h if not top else h):
            yy = Y(y)
            if 0 <= yy < h:
                Wl.dot(x, yy, STEEL[2]); Wl.dot(x + 1, yy, STEEL[1])
    gy0, gy1 = sorted((Y(10), Y(15)))
    lump(Wl, [(-1, gy0), (w, gy0), (w, gy1), (-1, gy1)], STEEL, 2, chip=0, lit=1, shade=1)
    for x in range(1, w, 8):
        Wl.dot(x + (k % 3), (gy0 + gy1) // 2, STEEL[6])
    # the deck plate: two lumps per tile, uneven seam, a bright lip on the walking face
    y0, y1 = sorted((Y(0), Y(9)))
    cut = 12 + int(Wl.r.integers(0, 9))
    for (a, b) in ((0, cut), (cut, w)):
        lump(Wl, [(a, y0), (b, y0), (b, y1), (a, y1)], STEEL, 6 + int(Wl.r.integers(-1, 1)), chip=0.25, dents=int(Wl.r.random() < 0.5), lit=2, shade=2)
    face = Y(0)
    for x in range(w):
        Wl.dot(x, face, STEEL[9] if Wl.r.random() > 0.08 else STEEL[7])
        Wl.dot(x, Y(1), STEEL[8])
    # treads: little raised studs, scuffed
    for x in range(3 + (k % 2) * 2, w - 2, 6):
        if Wl.r.random() < 0.85:
            Wl.dot(x, Y(4), STEEL[8]); Wl.dot(x + 1, Y(4), STEEL[7]); Wl.dot(x, Y(5), STEEL[3]); Wl.dot(x + 1, Y(5), STEEL[3])
    # a worn hazard edge just under the plate
    for x in range(w):
        for j, yy in enumerate(range(10, 14)):
            on = ((x + yy + k * 4) // 4) % 2 == 0
            c = (PAINT_Y[3] if Wl.r.random() > 0.12 else PAINT_Y[2]) if on else STEEL[1]
            Wl.dot(x, Y(yy), c if 0 < j < 3 else (PAINT_Y[4] if on else STEEL[3]) if j == 0 else (PAINT_Y[1] if on else STEEL[0]))
    if k % 2 == 0:
        Wl.dot(8, Y(20), hx('#3affb0')); Wl.dot(24, Y(20), hx('#3affb0'))
    if top and k % 3 == 0:
        Wl.put(Wl.mask([(10, Y(5)), (22, Y(5)), (22, Y(3)), (10, Y(3))]), hx('#fff0c0'))
    return Wl.img()
