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
    """a 64×168 slice of the corridor's back wall; windows are see-through.
    Human scale (claude/bitbox-rungun-style.md, こあ2「キャラのサイズ感もメタスラ準拠に」): a person is 43 px, so the
    things a person uses sit at their size — doors 32×62, lockers 16×40, a hand rail at hip height, screens at head
    height — and the wall is broken into many small parts instead of a few big ones. Ceiling walkers see the top band
    the same way (rail, small fittings)."""
    L = Layer(64, WALL_H)
    H = WALL_H
    plate(L, 0, 0, 64, H, base=3, seed=seed, rivets=False)
    # horizontal bands: a top service band, a mid band, a bottom wainscot; seams between them
    plate(L, 0, 0, 64, 20, base=4, seed=seed + 1)
    plate(L, 0, 100, 64, 68, base=3, seed=seed + 2, rivets=False)
    L.put(L.rect(0, 99, 64, 1), MET[1]); L.put(L.rect(0, 100, 64, 1), MET[5])
    for rx in (0, 60):
        L.put(L.rect(rx, 0, 4, H), MET[2]); L.put(L.rect(rx + 1, 0, 1, H), MET[4]); L.put(L.rect(rx + 3, 0, 1, H), MET[1])
        for ry in range(4, H, 8):
            L.dot(rx + 2, ry, MET[6])
    yy, xx = L.yy, L.xx
    if kind == 'win':
        x0, y0, ww, hh = 12, 40, 40, 36
        L.put(L.rect(x0 - 3, y0 - 3, ww + 6, hh + 6), MET[2])
        L.put(L.rect(x0 - 3, y0 - 3, ww + 6, 1), MET[6]); L.put(L.rect(x0 - 3, y0 + hh + 2, ww + 6, 1), MET[0])
        for bx in range(x0, x0 + ww, 8):
            L.dot(bx, y0 - 2, MET[7]); L.dot(bx, y0 + hh + 1, MET[7])
        glass = L.rect(x0, y0, ww, hh)
        L.a[glass] = (0, 0, 0, 0)
        streak = glass & (((xx - yy * 0.6 + 400) % 30) < 2)
        L.a[streak] = (190, 220, 255, 60)
        edge = glass & ((xx == x0) | (yy == y0) | (xx == x0 + ww - 1) | (yy == y0 + hh - 1))
        L.a[edge] = (120, 170, 220, 130)
        L.put(L.rect(x0 + 2, y0 + 2, 5, 1), '#e0f0ff')
        L.put(L.rect(x0 + ww // 2 - 1, y0, 2, hh), MET[3]); L.put(L.rect(x0 + ww // 2 - 1, y0, 1, hh), MET[6])
        # a sector plate under the window
        L.put(L.rect(22, 82, 20, 7), '#f0c030'); L.put(L.rect(23, 83, 18, 5), '#1c1810')
        for i, x in enumerate((25, 29, 33, 37)):
            L.put(L.rect(x, 84, 2, 3), '#f0c030' if i != 1 else '#ff8a1e')
        # wainscot: louvres
        for y in range(108, 160, 5):
            L.put(L.rect(8, y, 48, 2), MET[2]); L.put(L.rect(8, y, 48, 1), MET[5])
    elif kind == 'locker':
        # a poster at head height and three lockers a person could open
        L.put(L.rect(10, 40, 20, 28), '#e8e0c8'); L.put(L.rect(10, 40, 20, 1), '#fff8e8'); L.put(L.rect(11, 42, 18, 6), '#c84a1a')
        for k in range(4):
            L.put(L.rect(12, 51 + k * 4, 14 - (k * 5) % 7, 1), '#5a5048')
        L.put(L.ell(20, 62, 3, 3), '#3a6aa8'); L.dot(20, 62, '#e8e0c8')
        L.dot(12, 41, '#c8c0a8'); L.dot(28, 41, '#c8c0a8')
        L.put(L.rect(36, 46, 18, 12), '#2a3448'); L.put(L.rect(37, 47, 16, 10), '#3a4a64')
        for k in range(3):
            L.put(L.rect(38, 48 + k * 3, 12 - k * 3, 1), '#a8c8e8')
        for i, x in enumerate((7, 24, 41)):
            col = ['#5a6a8a', '#6a5a4a', '#5a6a8a'][i]
            L.put(L.rect(x, 110, 16, 52), MET[1])
            L.put(L.rect(x + 1, 111, 14, 50), col)
            L.put(L.rect(x + 1, 111, 14, 1), '#8a9aba' if i != 1 else '#9a8a7a'); L.put(L.rect(x + 1, 111, 1, 50), '#7a8aaa' if i != 1 else '#8a7a6a')
            for y in range(115, 125, 2):
                L.put(L.rect(x + 4, y, 8, 1), MET[1])
            L.put(L.rect(x + 12, 132, 2, 6), MET[7]); L.dot(x + 12, 132, '#ffffff')
            L.put(L.rect(x + 4, 150, 8, 4), '#d8d0b8' if i == 0 else MET[2])
        L.put(L.rect(26, 142, 5, 5), '#e8501c')    # a sticker
    elif kind == 'door':
        # a person-size hatch: frame, a small window at head height, a keypad, a status lamp over it
        L.put(L.rect(13, 100, 38, 68), MET[1]); L.put(L.rect(13, 100, 38, 1), MET[6])
        plate(L, 16, 104, 32, 64, base=5, seed=seed + 9)
        L.put(L.rect(31, 104, 2, 64), MET[2])
        L.put(L.rect(18, 110, 12, 8), MET[0]); L.put(L.rect(19, 111, 10, 6), '#2a4a6a'); L.dot(20, 112, '#a8d0f0')
        hz = L.rect(16, 150, 32, 6)
        L.put(hz, HAZ[1]); L.put(hz & (((xx + yy) // 3) % 2 == 0), HAZ[0])
        L.put(L.rect(53, 126, 6, 10), MET[1]); L.put(L.rect(54, 127, 4, 4), '#0a2a1a')
        for k in range(3):
            L.dot(54 + k % 2 * 2, 132 + k, '#c8c8d0')
        L.put(L.rect(24, 92, 16, 5), MET[1]); L.put(L.rect(25, 93, 14, 3), '#2a8a3a')
        L.put(L.rect(14, 30, 36, 36), MET[2]); plate(L, 15, 31, 34, 34, base=4, seed=seed + 12)
        for y in range(36, 62, 6):
            L.put(L.rect(18, y, 28, 2), MET[1])
    elif kind == 'panel':
        # a monitor at head height (the game draws its moving picture), a desk with switches at hand height
        L.put(L.rect(14, 40, 36, 26), MET[1]); L.put(L.rect(15, 41, 34, 24), MET[4]); L.put(L.rect(15, 41, 34, 1), MET[7])
        L.put(L.rect(17, 43, 30, 18), '#06261e')
        L.put(L.rect(30, 66, 4, 6), MET[2])
        L.put(L.rect(8, 120, 48, 4), MET[6]); L.put(L.rect(8, 120, 48, 1), MET[8])
        L.put(L.rect(10, 124, 44, 14), MET[3]); L.put(L.rect(10, 137, 44, 1), MET[1])
        for k in range(6):
            L.put(L.rect(12 + k * 7, 126, 4, 3), MET[6]); L.dot(13 + k * 7, 130, ['#ff4a3a', '#ffd040', '#3affa0'][k % 3])
        for k in range(3):
            L.put(L.rect(14 + k * 14, 132, 8, 3), MET[1]); L.put(L.rect(15 + k * 14 + (k * 3) % 5, 132, 2, 3), MET[8])
        L.put(L.rect(12, 140, 6, 26), MET[2]); L.put(L.rect(46, 140, 6, 26), MET[2])
        for k in range(3):
            L.put(L.rect(6, 76 + k * 6, 52, 2), [MET[4], '#7a3a2a', MET[5]][k])
    elif kind == 'pipe':
        # thin pipes with joints, a pressure gauge and a valve wheel at hand height, a joint that leaks steam
        for i, (py, r, col) in enumerate(((30, 3, 5), (40, 2, 6), (48, 3, 4), (58, 2, 5), (68, 3, 6))):
            L.put(L.rect(4, py - r, 56, r * 2), MET[col]); L.put(L.rect(4, py - r, 56, 1), MET[min(9, col + 3)]); L.put(L.rect(4, py + r - 1, 56, 1), MET[col - 2])
            for cx in (12 + i * 9, 50 - i * 6):
                L.put(L.rect(cx, py - r - 1, 2, r * 2 + 2), MET[col - 1]); L.put(L.rect(cx, py - r - 1, 1, r * 2 + 2), MET[col + 2])
        L.put(L.rect(30, 68, 4, 46), MET[4]); L.put(L.rect(30, 68, 1, 46), MET[7])
        L.put(L.ell(18, 116, 6, 6), MET[1]); L.put(L.ell(18, 116, 5, 5), '#e8e8d8')
        L.put(L.line1([(18, 116), (21, 113)]), '#c8281e'); L.dot(18, 116, MET[0])
        L.put(L.ell(44, 118, 7, 7), '#a8261c'); L.put(L.ell(44, 118, 5, 5), MET[3]); L.put(L.ell(44, 118, 2, 2), '#c8382a')
        L.put(L.rect(43, 111, 2, 14), '#c8382a'); L.put(L.rect(37, 117, 14, 2), '#c8382a')
        L.put(L.rect(28, 112, 8, 4), MET[6])
        for y in range(132, 162, 6):
            L.put(L.rect(8, y, 48, 3), MET[2]); L.put(L.rect(8, y, 48, 1), MET[5])
    elif kind == 'vent':
        # two small fans behind grilles (the game spins their rotors) and a fire extinguisher at hand height
        for cx in (20, 44):
            L.put(L.ell(cx, 60, 12, 12), MET[1]); L.put(L.ell(cx, 60, 11, 11), MET[0])
            L.put(L.ell(cx, 60, 12, 12) & ~L.ell(cx, 60, 11, 11), MET[5])
        L.put(L.rect(10, 78, 44, 6), '#f0c030'); L.put(L.rect(11, 79, 42, 4), '#1c1810')
        for k in range(6):
            L.put(L.rect(13 + k * 7, 80, 4, 2), '#f0c030')
        L.put(L.rect(44, 122, 12, 30), MET[1]); L.put(L.rect(45, 123, 10, 28), '#5a1418')
        L.put(L.limb([(50, 130), (50, 146)], 6), '#d8302a'); L.put(L.rect(48, 128, 4, 3), MET[6])
        L.put(L.rect(48, 133, 1, 10), '#ff8a7a'); L.put(L.rect(49, 138, 3, 3), '#f4f2ee')
        for y in range(110, 160, 5):
            L.put(L.rect(8, y, 30, 2), MET[2]); L.put(L.rect(8, y, 30, 1), MET[5])
    elif kind == 'bay':
        L.put(L.rect(6, 6, 52, 6), MET[2]); L.put(L.rect(6, 6, 52, 1), MET[6])
        for k in range(4):
            plate(L, 8, 30 + k * 26, 48, 24, base=3 + (k % 2), seed=seed + 20 + k)
            L.put(L.rect(8, 41 + k * 26, 48, 2), MET[1])
        L.put(L.rect(20, 66, 24, 10), '#c84a1a'); L.put(L.rect(22, 68, 20, 6), '#e86a2a')
        for k in range(4):
            L.put(L.rect(24 + k * 5, 69, 3, 4), '#ffd0a0')
    if kind not in ('bay', 'door'):
        # the hand rails a person walks along, on the floor side and on the ceiling side
        for ry in (H - 26, 24):
            L.put(L.rect(0, ry, 64, 2), MET[7]); L.put(L.rect(0, ry, 64, 1), MET[9]); L.put(L.rect(0, ry + 2, 64, 1), MET[1])
            for bx in (10, 54):
                L.put(L.rect(bx, ry + (2 if ry > 80 else -4), 2, 4), MET[5])
    hazard(L, 0, H - 5, 64, 5, phase=seed)
    hazard(L, 0, 0, 64, 4, phase=seed + 2)
    L.put(L.rect(0, 18, 64, 2), MET[1]); L.put(L.rect(0, 18, 64, 1), MET[5])
    for cx in range(5, 64, 7):
        L.put(L.rect(cx, 20, 1, 2 + (cx * 7 + seed) % 3), '#2a6a3a' if cx % 2 else '#7a2a2a')
    if kind in ('panel', 'pipe', 'locker'):
        lamp(L, 32, 12, '#ffe8a0', 3)
    return L.img()


def fan(k):
    """a small fan rotor (drawn over the vent tile and turned by the game: 4 frames = a 30° step of a 5-blade rotor)"""
    L = Layer(24, 24)
    yy, xx = L.yy, L.xx
    ang = np.arctan2(yy - 11.5, xx - 11.5) + k * (2 * math.pi / 5) / 4
    d = np.hypot(xx - 11.5, yy - 11.5)
    blade = (d < 10.5) & (d > 2.5) & (np.sin(ang * 5 + d * 0.12) > 0.25)
    L.put(blade, MET[4]); L.put(blade & (np.sin(ang * 5 + d * 0.12) > 0.8), MET[6])
    L.put(L.ell(11.5, 11.5, 3, 3), MET[5]); L.dot(11, 11, MET[8])
    grille = (d < 11) & ((xx % 3) == 0)
    L.a[grille] = (20, 24, 34, 255)
    return L.img()


def cargo():
    """a cargo pod hanging from the bay crane (it swings)"""
    L = Layer(36, 54)
    L.part(L.rect(17, 0, 2, 18), R('#5a6478'), s1=0, s2=1)
    L.part(L.poly([(10, 16), (26, 16), (22, 22), (14, 22)]), R('#f0c030'), s1=0, s2=1)
    L.part(L.rect(2, 22, 32, 30), R('#3a6aa8'), s1=1, s2=3)
    L.paint(L.rect(2, 30, 32, 2), '#1a3458'); L.paint(L.rect(2, 42, 32, 2), '#1a3458')
    L.paint(L.rect(6, 34, 10, 6), '#f4f2ee'); L.paint(L.rect(7, 35, 8, 1), '#c84a1a')
    hazard(L, 3, 47, 30, 4)
    L.finish()
    return L.img()


def shuttle():
    """a tiny shuttle far off in space (passes now and then)"""
    L = Layer(22, 9)
    L.put(L.poly([(0, 4), (6, 1), (18, 2), (21, 4), (18, 6), (6, 7)]), MET[7])
    L.put(L.rect(6, 2, 10, 1), MET[9]); L.put(L.rect(4, 6, 14, 1), MET[4])
    L.put(L.rect(15, 3, 2, 2), '#3a6aa8')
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


# ---------------------------------------------------------------- breaking in stages
def _shade(px, x, y, f):
    h, w = px.shape[:2]
    if 0 <= x < w and 0 <= y < h and px[y, x, 3]:
        px[y, x, :3] = np.clip(px[y, x, :3].astype(int) * f, 0, 255)


def damaged(im, stage, seed=0):
    """the same prop, hurt: 1 dented and scratched, 2 split open with a bent corner and a hanging panel"""
    rng = np.random.RandomState(seed * 7 + stage)
    px = np.array(im.convert('RGBA'))
    h, w = px.shape[:2]
    n = 2 + stage * 2
    for _ in range(n):   # dents: a dark pit with a lit lip under it
        cx, cy = rng.randint(3, w - 3), rng.randint(3, h - 3)
        for dx in (-1, 0, 1):
            _shade(px, cx + dx, cy, 0.45); _shade(px, cx + dx, cy - 1, 0.7)
            _shade(px, cx + dx, cy + 1, 1.35)
        _shade(px, cx - 2, cy, 0.75); _shade(px, cx + 2, cy, 0.75)
    for _ in range(1 + stage):   # scratches: bare metal shows through
        x, y = rng.randint(2, w - 8), rng.randint(2, h - 4)
        for k in range(rng.randint(4, 8)):
            _shade(px, x + k, y + (k >> 1), 1.6)
    if stage >= 2:
        # a crack from the top edge down, opened a pixel wide, dark inside
        x = rng.randint(w // 3, 2 * w // 3)
        for y in range(0, int(h * 0.7)):
            x += rng.choice([-1, 0, 0, 1])
            if 0 <= x < w - 1:
                px[y, x, :3] = (20, 18, 26); _shade(px, x + 1, y, 1.3)
        # the top corner bent in
        for y in range(5):
            for x in range(w - 6 + y, w):
                px[y, x, 3] = 0
        for y in range(5):
            _shade(px, w - 7 + y, y, 0.4)
        # a panel hanging loose on one side
        for y in range(h // 2, h - 2):
            _shade(px, 1, y, 0.35)
    return Image.fromarray(px, 'RGBA')


def wreck(im, seed=0):
    """what is left after it breaks: a low heap of the broken box, jagged on top"""
    rng = np.random.RandomState(seed)
    px = np.array(damaged(im, 2, seed))
    h, w = px.shape[:2]
    keep = max(5, int(h * 0.32))
    out = np.zeros((keep + 3, w + 6, 4), np.uint8)
    out[3:, 3:3 + w] = px[h - keep:]
    top = 3
    for x in range(3, 3 + w):   # jagged top edge
        cut = top + rng.randint(0, max(2, keep // 2))
        out[:cut, x] = 0
        if out[cut, x, 3]:
            out[cut, x, :3] = (28, 24, 32)
    for k in range(3):   # bent strips lying beside it
        x0 = rng.choice([0, w + 1]); y = keep + 2 - k
        for j in range(3):
            if 0 <= x0 + j < out.shape[1]:
                out[y, x0 + j] = list(px[h // 2, min(w - 1, 4 + k * 3), :3]) + [255]
    return Image.fromarray(out, 'RGBA')
