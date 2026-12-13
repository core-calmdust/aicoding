"""ZERO LINE — stage 1 STATION ZERO: the backdrops and the set pieces. Dense, worn, lit metal in the arcade
run-and-gun house style: beveled plates with rivets and grime, pipes and cables, hazard stripes, lamps that throw light,
and windows that let the planet show through (the window glass is see-through: the space layer behind it scrolls
slower, so the station feels big).
Layers (the game scrolls them at different speeds): space (static-ish: stars, the sun, the Earth's limb), far (distant
station modules and the elevator ribbon), and the near set: wall tiles between the ceiling and the floor strips,
ceiling and floor tiles (interior and the open truss outside), and props."""
import math
import numpy as np
from PIL import Image
from pix import Layer, R, hx, shift

SW, SH = 320, 240
CEIL, FLOOR = 44, 212          # the two walking surfaces (feet on the ceiling at CEIL, on the floor at FLOOR)

MET = ['#0e1018', '#1a1e2c', '#262c3e', '#343c52', '#465068', '#5c6880', '#76839a', '#96a2b6', '#bcc6d4', '#e2e8f0']
WARM = ['#2a1810', '#4a2c1a', '#704424', '#9a6030', '#c88a40', '#eab45a', '#ffe08a']
HAZ = ('#f0c030', '#1c1810')
RNG = np.random.default_rng(7)


def noise(h, w, seed=0):
    return np.random.default_rng(seed).random((h, w))


def smooth(h, w, seed=0, scale=16, octaves=3):
    """value noise: coarse random grids upscaled smoothly and summed (continents, clouds), 0..1"""
    from PIL import Image as _I
    out = np.zeros((h, w), np.float32); amp = 1.0; tot = 0
    for o in range(octaves):
        sc = max(2, scale >> o)
        g = np.random.default_rng(seed + o).random((h // sc + 2, w // sc + 2)).astype(np.float32)
        im = _I.fromarray((g * 255).astype(np.uint8)).resize(((w // sc + 2) * sc, (h // sc + 2) * sc), _I.BICUBIC)
        out += np.asarray(im, np.float32)[:h, :w] / 255.0 * amp; tot += amp; amp *= 0.5
    return out / tot


def put(L, mask, col):
    L.put(mask, col)


def plate(L, x, y, w, h, base=5, seed=0, rivets=True, grime=True, bevel=True):
    """a beveled metal plate: light top/left edge, dark bottom/right, rivets in the corners, grime speckle and streaks"""
    x, y, w, h = int(x), int(y), int(w), int(h)
    L.put(L.rect(x, y, w, h), MET[base])
    if bevel:
        L.put(L.rect(x, y, w, 1), MET[min(9, base + 2)]); L.put(L.rect(x, y, 1, h), MET[min(9, base + 1)])
        L.put(L.rect(x, y + h - 1, w, 1), MET[max(0, base - 2)]); L.put(L.rect(x + w - 1, y, 1, h), MET[max(0, base - 2)])
    if grime:
        n = noise(h, w, seed)
        sub = np.zeros((L.h, L.w), bool)
        yy, xx = np.mgrid[0:h, 0:w]
        g1 = ((n < 0.025) | ((shift(n, 1, 0) < 0.025) & (n < 0.3))) & (yy > 1) & (xx > 1) & (yy < h - 1) & (xx < w - 1)
        sub[y:y + h, x:x + w] = g1
        L.put(sub & (L.a[..., 3] > 0), MET[max(0, base - 1)])
        # streaks running down from the top seam
        for i in range(max(1, w // 12)):
            sx = x + 2 + int(noise(1, 1, seed + 31 + i)[0, 0] * (w - 4))
            ln = int(h * (0.25 + noise(1, 1, seed + 77 + i)[0, 0] * 0.5))
            for j in range(ln):
                if (j * 7 + sx) % 3:
                    L.dot(sx, y + 2 + j, MET[max(0, base - 1)])
        hi = (n > 0.985) & (yy > 1) & (xx > 1)
        sub[:] = False; sub[y:y + h, x:x + w] = hi
        L.put(sub, MET[min(9, base + 1)])
    if rivets and w > 8 and h > 8:
        for rx, ry in ((x + 2, y + 2), (x + w - 3, y + 2), (x + 2, y + h - 3), (x + w - 3, y + h - 3)):
            L.dot(rx, ry, MET[min(9, base + 3)]); L.dot(rx + 1, ry + 1, MET[max(0, base - 2)])


def hazard(L, x, y, w, h, phase=0, slant=1):
    x, y, w, h = int(x), int(y), int(w), int(h)
    yy, xx = L.yy, L.xx
    box = L.rect(x, y, w, h)
    L.put(box, HAZ[1])
    L.put(box & (((xx + yy * slant + phase) // 4) % 2 == 0), HAZ[0])
    L.put(L.rect(x, y, w, 1), '#fff0a0' if h > 2 else HAZ[0])


def lamp(L, x, y, col='#ffe8a0', r=5):
    """a small wall lamp with a hot centre and a soft dithered glow"""
    yy, xx = L.yy, L.xx
    d = np.hypot(xx - x, yy - y)
    glow = (d < r * 2.6) & (((xx + yy) % 2) == 0) & (L.a[..., 3] > 0)
    a = L.a.copy()
    c = hx(col)
    for k in range(3):
        a[..., k] = np.where(glow, np.minimum(255, a[..., k].astype(np.int32) * 3 // 4 + c[k] // 4), a[..., k])
    L.a[:] = a
    L.put(L.ell(x, y, 2.5, 2.0), col); L.put(L.ell(x, y, 1.2, 1.0), '#ffffff')


# ---------------------------------------------------------------- space (the far backdrop)
def space(w=448):
    """deep space, stars, a nebula smear, the sun, and the Earth's day-side limb filling the bottom"""
    L = Layer(w, SH)
    yy, xx = L.yy, L.xx
    # deep gradient, a touch of violet near the planet
    cols = ['#05060e', '#070a16', '#0a0e1e', '#0e1228', '#131834', '#191e40']
    for i, c in enumerate(cols):
        y0 = int(i * SH / len(cols)); L.put(L.rect(0, y0, w, SH - y0), c)
    n = noise(SH, w, 3)
    # nebula: a soft violet smear, dithered
    nb = np.exp(-(((xx - w * 0.3) / 120.0) ** 2 + ((yy - 70) / 40.0) ** 2))
    L.put((nb * n > 0.35) & (((xx + yy) % 2) == 0), '#2a1a48')
    L.put((nb * n > 0.55), '#3a2460')
    # stars: many 1px of three brightness, a few big crosses
    r = RNG
    for i in range(420):
        sx, sy = int(r.random() * w), int(r.random() * SH)
        b = r.random()
        L.dot(sx, sy, '#ffffff' if b > 0.92 else '#a8b8e0' if b > 0.6 else '#5a6890')
    for i in range(10):
        sx, sy = int(r.random() * w), int(r.random() * 150)
        for d, c in ((1, '#a8c8ff'), (2, '#5a7ab8')):
            for dx, dy in ((d, 0), (-d, 0), (0, d), (0, -d)):
                L.dot(sx + dx, sy + dy, c)
        L.dot(sx, sy, '#ffffff')
    # the sun, top right, with a ring of dithered glare
    sx, sy = w - 80, 40
    d = np.hypot(xx - sx, yy - sy)
    L.put((d < 34) & (((xx + yy) % 2) == 0), '#3a3a50')
    L.put((d < 24) & (((xx + yy) % 2) == 0), '#8a8070')
    L.put(d < 15, '#ffe8b0'); L.put(d < 12, '#fff8e0'); L.put(d < 9, '#ffffff')
    L.put((abs(yy - sy) < 1) & (abs(xx - sx) < 44) & ((xx % 2) == 0), '#fff0c0')
    # the Earth: a huge disc whose top shows at the bottom of the screen
    ex, ey, er = w * 0.45, 640, 470
    de = np.hypot(xx - ex, yy - ey)
    disc = de < er
    atm = (de >= er) & (de < er + 6)
    L.put(atm & (((xx + yy) % 2) == 0), '#2a5ab8'); L.put((de >= er) & (de < er + 2.5), '#6ab0ff')
    ocean = ['#0a2a6a', '#103a8a', '#1a52a8', '#2a6ac0']
    depth = (de - (er - 120)) / 120.0
    for i, c in enumerate(ocean):
        L.put(disc & (depth > 1 - (i + 1) / 4.0), c)
    L.put(disc & (de > er - 120) & (depth <= 0.25), ocean[0])
    # land: continents from smooth noise, squashed toward the limb (seen at a grazing angle)
    sq = np.clip((de - (er - 140)) / 140.0, 0, 1)
    ln = smooth(SH, w, 11, 24, 4)
    land = disc & (ln > 0.56)
    L.put(land, '#2e6a34'); L.put(land & (ln > 0.6), '#4e7e36'); L.put(land & (ln > 0.64), '#8a8a46'); L.put(land & (ln > 0.68), '#b89a5a')
    L.put(land & (ln < 0.575) & (((xx + yy) % 2) == 0), '#2a6a8a')
    # clouds: soft bands following the curve, broken by noise
    ang = np.arctan2(yy - ey, xx - ex)
    cn = smooth(SH, w, 19, 12, 3)
    band = np.sin(ang * 90 + cn * 6) * 0.5 + 0.5
    cl = disc & (cn * 0.7 + band * 0.4 > 0.78)
    L.put(cl & (((xx + yy) % 2) == 0), '#b8cce8'); L.put(cl & (cn * 0.7 + band * 0.4 > 0.84), '#eef6ff')
    nl2 = noise(SH, w, 12)
    # the bright limb
    L.put(disc & (de > er - 2), '#a8d8ff')
    # night side: the left edge darkens, city lights
    night = disc & (xx < w * 0.12)
    L.put(night & (((xx + yy) % 2) == 0), '#06142e')
    L.put(night & (nl2 > 0.97), '#ffd070')
    return L.img()


# ---------------------------------------------------------------- the far layer: the station seen across the void
def far(w=1200):
    L = Layer(w, SH)
    r = np.random.default_rng(21)
    # the elevator ribbon far off: a thin bright line from the top to the planet, with a climber car on it
    rx = 980
    L.put(L.rect(rx, 0, 2, SH), '#3a4a6a'); L.put(L.rect(rx, 0, 1, SH), '#8ab0d8')
    L.put(L.rect(rx - 5, 150, 12, 9), '#2a3448'); L.put(L.rect(rx - 4, 151, 10, 2), '#5a6a88'); L.dot(rx + 4, 154, '#ff4a3a')
    # modules: cylinders with banding and lit windows, joined by struts, dark against space
    def module(cx, cy, ln, rad, vertical=False):
        if vertical:
            x0, y0, ww, hh = cx - rad, cy - ln // 2, rad * 2, ln
        else:
            x0, y0, ww, hh = cx - ln // 2, cy - rad, ln, rad * 2
        L.put(L.rect(x0, y0, ww, hh), MET[2])
        if vertical:
            L.put(L.rect(x0, y0, 2, hh), MET[4]); L.put(L.rect(x0 + ww - 2, y0, 2, hh), MET[1])
        else:
            L.put(L.rect(x0, y0, ww, 2), MET[4]); L.put(L.rect(x0, y0 + hh - 2, ww, 2), MET[1])
        for k in range(0, ln, 9):
            if vertical:
                L.put(L.rect(x0, y0 + k, ww, 1), MET[1])
            else:
                L.put(L.rect(x0 + k, y0, 1, hh), MET[1])
        for k in range(6):
            wx = x0 + 3 + int(r.random() * (ww - 6)); wy = y0 + 3 + int(r.random() * (hh - 6))
            L.dot(wx, wy, '#ffd070' if r.random() > 0.3 else '#6ad0ff')
    def strut(x0, y0, x1, y1):
        L.put(L.line1([(x0, y0), (x1, y1)]), MET[3])
        L.put(L.line1([(x0, y0 + 2), (x1, y1 + 2)]), MET[1])
    def panel(cx, cy, ww, hh):
        L.put(L.rect(cx, cy, ww, hh), '#1a2a5a')
        for k in range(0, ww, 4):
            L.put(L.rect(cx + k, cy, 1, hh), '#0e1838')
        L.put(L.rect(cx, cy, ww, 1), '#4a6ab0')
    for i in range(9):
        cx = 60 + i * 130 + int(r.random() * 40); cy = 50 + int(r.random() * 90)
        module(cx, cy, 40 + int(r.random() * 40), 6 + int(r.random() * 4), vertical=r.random() < 0.3)
        strut(cx, cy, cx + 60, cy + 30 - int(r.random() * 60))
        if r.random() < 0.6:
            panel(cx - 30, cy - 30 - int(r.random() * 10), 22, 10)
            panel(cx + 12, cy - 30 - int(r.random() * 10), 22, 10)
            strut(cx - 8, cy - 25, cx + 12, cy - 25)
    # a long truss running behind it all
    for x in range(0, w, 12):
        L.put(L.line1([(x, 168), (x + 12, 160)]), MET[2])
        L.put(L.line1([(x, 160), (x + 12, 168)]), MET[2])
    L.put(L.rect(0, 159, w, 2), MET[3]); L.put(L.rect(0, 168, w, 2), MET[2])
    for x in range(0, w, 48):
        L.dot(x + 5, 158, '#ff3a3a' if (x // 48) % 2 else '#3affb0')
    return L.img()


# ---------------------------------------------------------------- the near set: interior wall tiles (64 wide)
WALL_H = FLOOR - CEIL     # 168


def wall(kind, seed=0):
    """a 64×168 slice of the corridor's back wall; windows are see-through"""
    L = Layer(64, WALL_H)
    H = WALL_H
    # the frame: two big plates top and bottom, a structural rib on each side
    plate(L, 0, 0, 64, H, base=3, seed=seed, rivets=False)
    plate(L, 0, 0, 64, 26, base=4, seed=seed + 1)
    plate(L, 0, H - 30, 64, 30, base=4, seed=seed + 2)
    # ribs
    for rx in (0, 58):
        L.put(L.rect(rx, 0, 6, H), MET[2]); L.put(L.rect(rx + 1, 0, 1, H), MET[4]); L.put(L.rect(rx + 4, 0, 1, H), MET[1])
        for ry in range(4, H, 12):
            L.dot(rx + 2, ry, MET[6]); L.dot(rx + 3, ry + 1, MET[1])
    if kind == 'win':
        # a big rounded window: see-through glass, a heavy frame, bolts, reflections across the glass
        x0, y0, ww, hh = 9, 34, 46, 96
        frame = L.rect(x0 - 3, y0 - 3, ww + 6, hh + 6)
        L.put(frame, MET[2])
        L.put(L.rect(x0 - 3, y0 - 3, ww + 6, 1), MET[5]); L.put(L.rect(x0 - 3, y0 + hh + 2, ww + 6, 1), MET[0])
        for by in range(y0, y0 + hh, 10):
            L.dot(x0 - 2, by, MET[6]); L.dot(x0 + ww + 1, by, MET[6])
        glass = L.rect(x0, y0, ww, hh)
        L.a[glass] = (0, 0, 0, 0)
        # reflections: a few diagonal bright streaks and a faint tint at the edges (semi-transparent)
        yy, xx = L.yy, L.xx
        streak = glass & (((xx - yy * 0.6 + 400) % 40) < 2) & (yy < y0 + hh - 6)
        L.a[streak] = (190, 220, 255, 70)
        edge = glass & ((xx == x0) | (yy == y0) | (xx == x0 + ww - 1) | (yy == y0 + hh - 1))
        L.a[edge] = (120, 170, 220, 140)
        L.put(L.rect(x0 + 2, y0 + 2, 6, 1), '#e0f0ff'); L.put(L.rect(x0 + 2, y0 + 3, 2, 1), '#e0f0ff')
        # a crossbar
        L.put(L.rect(x0, y0 + hh // 2 - 1, ww, 3), MET[3]); L.put(L.rect(x0, y0 + hh // 2 - 1, ww, 1), MET[6])
    elif kind == 'panel':
        # control panel: screens, buttons, a dim map of the elevator
        plate(L, 10, 40, 44, 50, base=2, seed=seed + 5)
        L.put(L.rect(14, 44, 36, 22), '#06261e'); L.put(L.rect(14, 44, 36, 1), '#2a8a6a')
        for k in range(5):
            L.put(L.rect(16, 47 + k * 4, 4 + (k * 13 + seed) % 26, 1), '#3affa0')
        L.put(L.rect(30, 46, 1, 18), '#1a6a4a')
        for k in range(6):
            L.dot(16 + k * 6, 72, ['#ff4a3a', '#ffd040', '#3affa0'][k % 3]); L.dot(16 + k * 6, 73, MET[1])
        for k in range(4):
            L.put(L.rect(16 + k * 9, 78, 6, 5), MET[5]); L.put(L.rect(16 + k * 9, 78, 6, 1), MET[7])
        hazard(L, 6, H - 40, 52, 4)
        L.put(L.rect(12, 100, 40, 2), MET[1])
        for k in range(3):
            L.put(L.rect(14 + k * 13, 104, 10, 22), MET[2]); L.put(L.rect(14 + k * 13, 104, 1, 22), MET[5])
    elif kind == 'pipe':
        # bundles of pipes with valves and a leaking vent
        for i, (py, rad, col) in enumerate(((44, 5, 5), (58, 3, 6), (70, 4, 4), (110, 6, 5))):
            L.put(L.rect(6, py - rad, 52, rad * 2), MET[col]); L.put(L.rect(6, py - rad, 52, 1), MET[min(9, col + 3)])
            L.put(L.rect(6, py - rad + 1, 52, 1), MET[min(9, col + 2)]); L.put(L.rect(6, py + rad - 1, 52, 1), MET[col - 2])
            for cx in (16 + i * 7, 44 - i * 5):
                L.put(L.rect(cx, py - rad - 1, 3, rad * 2 + 2), MET[col - 1]); L.put(L.rect(cx, py - rad - 1, 1, rad * 2 + 2), MET[col + 1])
        L.put(L.ell(32, 86, 7, 7), '#a8261c'); L.put(L.ell(32, 86, 5, 5), '#e8501c'); L.put(L.ell(31, 85, 2, 2), '#ff9a6a')
        L.put(L.rect(31, 79, 2, 14), MET[1]); L.put(L.rect(25, 85, 14, 2), MET[1])
        hazard(L, 6, H - 40, 52, 4, phase=2)
        L.put(L.rect(8, 124, 48, 10), MET[1])
        for k in range(8):
            L.put(L.rect(10 + k * 6, 125, 3, 8), MET[3])
    elif kind == 'door':
        # a big sealed blast door with chevrons
        L.put(L.rect(8, 22, 48, H - 52), MET[2])
        plate(L, 10, 24, 22, H - 56, base=4, seed=seed + 9)
        plate(L, 32, 24, 22, H - 56, base=4, seed=seed + 10)
        yy, xx = L.yy, L.xx
        chev = L.rect(10, 60, 44, 20) & ((((xx - 32).__abs__() + yy) // 4) % 2 == 0)
        L.put(chev, HAZ[0]); L.put(L.rect(10, 60, 44, 20) & ~chev, HAZ[1])
        L.put(L.rect(31, 24, 2, H - 56), MET[0])
        L.put(L.rect(24, 30, 16, 8), '#3a0a10'); L.put(L.rect(26, 32, 12, 4), '#ff3a3a')
        lamp(L, 32, 12, '#ff5a3a', 3)
    elif kind == 'vent':
        # big round fan behind a grille, and a stencilled sector number
        L.put(L.ell(32, 76, 24, 24), MET[1]); L.put(L.ell(32, 76, 22, 22), MET[0])
        yy, xx = L.yy, L.xx
        ang = np.arctan2(yy - 76, xx - 32); d = np.hypot(xx - 32, yy - 76)
        blade = (d < 21) & (d > 4) & ((np.sin(ang * 5 + d * 0.08) > 0.3))
        L.put(blade, MET[3]); L.put(blade & (np.sin(ang * 5 + d * 0.08) > 0.85), MET[5])
        L.put(L.ell(32, 76, 4, 4), MET[6])
        grille = L.ell(32, 76, 22, 22) & ((xx % 3) == 0)
        L.put(grille, MET[2])
        for k, (dx, ch) in enumerate(((22, '0'), (36, '7'))):
            pass
        L.put(L.rect(18, 112, 28, 12), HAZ[0]); L.put(L.rect(20, 114, 24, 8), HAZ[1])
        L.put(L.rect(24, 115, 2, 6), HAZ[0]); L.put(L.rect(24, 115, 6, 1), HAZ[0]); L.put(L.rect(28, 115, 2, 6), HAZ[0])
        L.put(L.rect(34, 115, 6, 1), HAZ[0]); L.put(L.rect(38, 115, 2, 6), HAZ[0])
    elif kind == 'bay':
        # cargo bay wall: big ribbed doors and stencils, a crane rail
        L.put(L.rect(6, 6, 52, 6), MET[2]); L.put(L.rect(6, 6, 52, 1), MET[6])
        for k in range(4):
            plate(L, 8, 30 + k * 26, 48, 24, base=3 + (k % 2), seed=seed + 20 + k)
            L.put(L.rect(8, 41 + k * 26, 48, 2), MET[1])
        L.put(L.rect(20, 66, 24, 10), '#c84a1a'); L.put(L.rect(22, 68, 20, 6), '#e86a2a')
        for k in range(4):
            L.put(L.rect(24 + k * 5, 69, 3, 4), '#ffd0a0')
    # bottom kick plate with hazard stripes, top cable tray, lamps
    hazard(L, 0, H - 6, 64, 6, phase=seed)
    L.put(L.rect(0, 26, 64, 3), MET[1]); L.put(L.rect(0, 26, 64, 1), MET[5])
    for cx in range(4, 64, 9):
        L.put(L.rect(cx, 29, 1, 2 + (cx * 7 + seed) % 4), '#2a6a3a' if cx % 2 else '#7a2a2a')
    if kind in ('panel', 'pipe', 'bay'):
        lamp(L, 32, 18, '#ffe8a0', 4)
    return L.img()


# ---------------------------------------------------------------- ceiling and floor strips (32 wide)
def floor_tile(kind='in', k=0):
    """the floor: a deck plate with a lit lip on top, girders and grating underneath (y 0 = the walking surface)"""
    L = Layer(32, SH - FLOOR + 2)
    h = SH - FLOOR + 2
    if kind == 'in':
        plate(L, 0, 0, 32, 10, base=6, seed=40 + k, rivets=False)
        L.put(L.rect(0, 0, 32, 1), MET[9]); L.put(L.rect(0, 1, 32, 1), MET[8])
        for x in range(2, 32, 6):
            L.put(L.rect(x, 4, 3, 1), MET[4]); L.put(L.rect(x, 6, 3, 1), MET[4])
        L.put(L.rect(0, 10, 32, h - 10), MET[2])
        L.put(L.rect(0, 10, 32, 2), MET[1])
        hazard(L, 0, 12, 32, 4, phase=k * 4)
        L.put(L.rect(0, 16, 32, h - 16), MET[1])
        for x in range(0, 32, 4):
            L.put(L.rect(x, 18, 2, h - 18), MET[2])
        L.put(L.rect(15, 16, 2, h - 16), MET[3])
        if k % 2 == 0:
            L.dot(8, 20, '#3affb0'); L.dot(24, 20, '#3affb0')
    else:   # 'out': an open truss rail: a lit top beam, a lattice below, nothing solid (space shows through)
        L.put(L.rect(0, 0, 32, 6), MET[6]); L.put(L.rect(0, 0, 32, 1), MET[9]); L.put(L.rect(0, 5, 32, 1), MET[2])
        for x in range(0, 32, 8):
            L.dot(x + 3, 3, MET[8]); L.dot(x + 4, 4, MET[3])
        L.put(L.line1([(0, 6), (16, 22)]), MET[4]); L.put(L.line1([(16, 22), (32, 6)]), MET[4])
        L.put(L.line1([(1, 6), (16, 21)]), MET[6])
        L.put(L.rect(0, 22, 32, 4), MET[4]); L.put(L.rect(0, 22, 32, 1), MET[6])
        if k % 2 == 0:
            L.dot(16, 9, '#ff3a3a')
    return L.img()


def ceil_tile(kind='in', k=0):
    """the ceiling: girders, ducts and lamps above, the lit underside plate at the bottom (y = CEIL is its face)"""
    L = Layer(32, CEIL + 2)
    h = CEIL + 2
    if kind == 'in':
        L.put(L.rect(0, 0, 32, h), MET[1])
        for x in range(0, 32, 4):
            L.put(L.rect(x, 0, 2, h - 14), MET[2])
        L.put(L.rect(0, 10, 32, 8), MET[3]); L.put(L.rect(0, 10, 32, 1), MET[5]); L.put(L.rect(0, 17, 32, 1), MET[1])
        for x in range(3, 32, 8):
            L.dot(x, 13, MET[6])
        hazard(L, 0, h - 14, 32, 4, phase=k * 4)
        plate(L, 0, h - 10, 32, 10, base=6, seed=60 + k, rivets=False)
        L.put(L.rect(0, h - 1, 32, 1), MET[9]); L.put(L.rect(0, h - 2, 32, 1), MET[8])
        if k % 3 == 0:
            L.put(L.rect(10, h - 6, 12, 3), '#fff0c0'); L.put(L.rect(11, h - 5, 10, 1), '#ffffff')
    else:
        L.put(L.rect(0, h - 6, 32, 6), MET[6]); L.put(L.rect(0, h - 1, 32, 1), MET[9]); L.put(L.rect(0, h - 6, 32, 1), MET[2])
        L.put(L.line1([(0, h - 6), (16, h - 22)]), MET[4]); L.put(L.line1([(16, h - 22), (32, h - 6)]), MET[4])
        L.put(L.rect(0, h - 26, 32, 4), MET[4]); L.put(L.rect(0, h - 26, 32, 1), MET[6])
        if k % 2:
            L.dot(16, h - 9, '#3affb0')
    return L.img()


def edge_tile(top):
    """the broken end of a deck where the floor (or ceiling) stops over open space: torn plates and sparking cables"""
    L = Layer(16, 34)
    pts = [(0, 0), (12, 0), (14, 3), (11, 6), (13, 10), (9, 14), (6, 26), (0, 30)]
    L.put(L.poly(pts), MET[4])
    L.put(L.poly([(0, 0), (12, 0), (12, 2), (0, 2)]), MET[8])
    L.put(L.line1([(10, 12), (15, 20), (14, 28)]), '#c84a1a')
    L.put(L.line1([(8, 16), (11, 26), (16, 30)]), '#3a6aa8')
    L.dot(14, 28, '#fff0a0'); L.dot(15, 29, '#ffd040')
    im = L.img()
    return im if not top else im.transpose(Image.FLIP_TOP_BOTTOM)


# ---------------------------------------------------------------- props
def crate(w, h, kind=0):
    """cargo crates: 0 grey steel with an orange band, 1 olive with stencils, 2 a hazard canister crate"""
    L = Layer(w, h)
    base = R(['#7a8498', '#6e7a42', '#8a5a3a'][kind])
    L.part(L.rect(0, 0, w, h), base, s1=1, s2=2)
    L.paint(L.rect(2, 2, w - 4, 1), base.cols[4])
    L.paint(L.rect(0, h // 2 - 1, w, 2), base.cols[1])
    if kind == 0:
        L.paint(L.rect(0, h // 2 - 4, w, 3), '#e86a1a')
    elif kind == 1:
        for x in range(4, w - 4, 6):
            L.paint(L.rect(x, 4, 3, 2), base.cols[5])
    else:
        hazard(L, 1, h - 5, w - 2, 4)
    for x, y in ((2, 2), (w - 3, 2), (2, h - 3), (w - 3, h - 3)):
        L.dot(x, y, base.cols[5])
    L.finish()
    return L.img()


def canister():
    """an oxygen canister: shoot it and it blows (a fireball that takes goons with it)"""
    L = Layer(14, 22)
    L.part(L.limb([(7, 5), (7, 19)], 11), R('#d8402a'), s1=1, s2=3)
    L.part(L.rect(4, 0, 6, 4), R('#9aa2ba'), s1=0, s2=1)
    L.paint(L.rect(2, 9, 10, 3), '#f4f2ee')
    L.paint(L.rect(5, 10, 4, 1), '#2a2a3a')
    L.finish()
    return L.img()


def console():
    L = Layer(30, 26)
    L.part(L.poly([(0, 26), (0, 10), (6, 4), (30, 4), (30, 26)]), R('#4a5468'), s1=1, s2=2)
    L.paint(L.poly([(3, 12), (8, 7), (27, 7), (27, 13)]), '#0a3a2a')
    for k in range(4):
        L.paint(L.rect(10 + k * 4, 9, 2, 1), '#3affa0')
    for k in range(5):
        L.paint(L.rect(4 + k * 5, 17, 3, 2), ['#ff4a3a', '#ffd040', '#3affa0', '#6ad0ff', '#ff4a3a'][k])
    L.finish()
    return L.img()


def girder(h):
    """a vertical support column (decoration in front of the wall)"""
    L = Layer(10, h)
    L.part(L.rect(1, 0, 8, h), R('#5a6478'), s1=1, s2=2)
    for y in range(4, h, 10):
        L.paint(L.line1([(2, y), (7, y + 6)]), MET[3])
    L.finish()
    return L.img()


def cable(h, k=0):
    """loose cables hanging from the ceiling"""
    L = Layer(12, h)
    for i, col in enumerate(('#c84a1a', '#3a6aa8', '#2a2a3a')):
        pts = [(3 + i * 3 + math.sin(y / 9.0 + i + k) * 2, y) for y in range(0, h, 2)]
        L.put(L.line1(pts), col)
    L.dot(4 + k % 3, h - 1, '#fff0a0')
    return L.img()


def sign(text_kind=0):
    """a stencilled sector sign: an arrow and stripes (no words: the game prints any words it needs)"""
    L = Layer(36, 16)
    L.part(L.rect(0, 0, 36, 16), R('#f0c030'), s1=0, s2=1)
    L.paint(L.poly([(4, 8), (12, 2), (12, 5), (30, 5), (30, 11), (12, 11), (12, 14)]), '#1c1810')
    L.finish()
    return L.img()
