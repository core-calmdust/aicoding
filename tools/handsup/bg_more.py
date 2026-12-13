"""HANDS UP! — stage 1 dressing (claude/bitbox-rungun-style.md §6): the small things that make the fish market dense
and alive. Street clutter (baskets, rope, pallets, nets, puddles, buckets), hanging signs and lantern strings, a
crane hook that swings, gulls that bob and peck, and a richer cobble street. Light from the right (dawn over the sea)."""
import math
import numpy as np
from pix import Layer, R

FISH = ['#8ab0c8', '#c8a0b0', '#a8c0a0', '#e8a080']


def ground_tile():
    """128×32 under the street: kerb, wet cobbles of varied size, a gutter, a drain grate, fish scales, dawn glints"""
    L = Layer(128, 32)
    rng = np.random.default_rng(21)
    L.put(L.rect(0, 0, 128, 32), '#34283a')
    # kerb stones
    for i in range(8):
        x = i * 16
        L.put(L.rect(x, 0, 15, 5), '#7a6070'); L.put(L.rect(x, 0, 15, 1), '#b896a6'); L.put(L.rect(x + 14, 0, 1, 5), '#5a4656')
        L.put(L.rect(x, 4, 15, 1), '#4e3c4e')
    L.put(L.rect(0, 5, 128, 2), '#22182a')      # the gutter shadow
    L.put(L.rect(0, 6, 128, 1), '#5a5a8a')      # water in the gutter, catching the sky
    for k in range(6):
        L.put(L.rect(int(rng.integers(0, 120)), 6, int(rng.integers(3, 9)), 1), '#ffb89a')
    # cobbles, rows getting larger toward the viewer
    y = 8
    for j, hgt in enumerate((3, 3, 4, 4, 5, 5)):
        x = -int(rng.integers(0, 6))
        while x < 128:
            w = int(rng.integers(5, 9)) + j
            c = ['#5a4656', '#624c5e', '#544052', '#6a5262'][int(rng.integers(0, 4))]
            L.put(L.rect(x, y, w - 1, hgt - 1), c)
            L.put(L.rect(x, y, w - 1, 1), '#7e6676')                 # top lit
            L.put(L.rect(x + w - 2, y + 1, 1, hgt - 2), '#8a7080')   # right lit (sun from the right)
            L.put(L.rect(x, y + hgt - 2, w - 2, 1), '#46364a')
            if rng.random() < 0.12:
                L.dot(x + 1, y + 1, '#ffd0a8')
            x += w
        y += hgt
    # the drain grate
    L.put(L.rect(84, 12, 18, 9), '#1e1626'); L.put(L.rect(85, 13, 16, 7), '#3a3446')
    for k in range(4):
        L.put(L.rect(86 + k * 4, 13, 2, 7), '#14101c')
    L.put(L.rect(85, 13, 16, 1), '#6a6478')
    # a shallow puddle mirroring the sky
    L.put(L.ell(30, 24, 14, 3.2), '#5a4e8e'); L.put(L.ell(30, 23.4, 11, 2), '#a86a96'); L.put(L.ell(33, 23, 6, 1), '#ffc89a')
    L.put(L.rect(20, 26, 22, 1), '#2e2236')
    # scattered fish scales and a dropped sprat
    for k in range(14):
        L.dot(int(rng.integers(0, 128)), int(rng.integers(10, 31)), ['#c8d8e8', '#e8f0ff', '#a8b8d0'][k % 3])
    L.put(L.poly([(62, 27), (66, 25), (70, 26), (72, 24), (72, 28), (70, 27), (66, 28)]), '#9ab8cc')
    L.dot(64, 26, '#1e1236'); L.put(L.rect(64, 28, 6, 1), '#2a2032')
    return L.img()


def basket(kind=0):
    """a wicker basket heaped with fish (kind 0) or crabs (1); 26×18"""
    L = Layer(26, 20)
    wick = R('#b88a4a')
    L.part(L.poly([(1, 7), (25, 7), (22, 20), (4, 20)]), wick, s1=1, s2=2, light=(1, -1))
    for y in range(9, 20, 3):
        for x in range(2, 25, 4):
            L.paint(L.rect(x + (y // 3) % 2 * 2, y, 2, 1), wick.cols[1])
    L.paint(L.rect(1, 7, 24, 2), wick.cols[4])
    if kind == 0:
        for k in range(7):
            x = 3 + k * 3; yy = 3 + (k % 3)
            L.part(L.poly([(x, yy + 4), (x + 2, yy), (x + 5, yy), (x + 6, yy + 3), (x + 4, yy + 5)]), R(FISH[k % 4]), s1=0, s2=1)
            L.dot(x + 3, yy + 1, '#1e1236')
    else:
        for k in range(4):
            cx = 5 + k * 5.5; cy = 5 - (k % 2)
            L.part(L.ell(cx, cy, 3.2, 2.4), R('#d8503a'), s1=0, s2=1)
            L.dot(cx - 1, cy - 2, '#1e1236'); L.dot(cx + 1, cy - 2, '#1e1236')
    L.finish()
    return L.img()


def rope():
    """a coil of mooring rope; 22×10"""
    L = Layer(22, 10)
    rp = R('#c8a46a')
    L.part(L.ell(11, 6, 10.5, 4), rp, s1=1, s2=2, light=(1, -1))
    for r in (7.5, 5, 2.5):
        L.paint(L.ell(11, 6, r, r * 0.4) & ~L.ell(11, 6, r - 1, r * 0.4 - 0.6), rp.cols[1])
    L.paint(L.limb([(19, 7), (22, 9)], 1.4), rp.cols[2])
    L.finish()
    return L.img()


def pallet():
    """a pallet with a tarp-covered load; 40×22"""
    L = Layer(40, 24)
    wd = R('#9a6a3a')
    L.part(L.rect(0, 19, 40, 5), wd, s1=1, s2=1)
    for x in (2, 18, 34):
        L.paint(L.rect(x, 20, 4, 4), wd.cols[1])
    tarp = R('#3a6a5a')
    L.part(L.poly([(2, 19), (38, 19), (37, 6), (30, 2), (8, 2), (3, 7)]), tarp, s1=1, s2=3, light=(1, -1))
    L.paint(L.limb([(10, 2), (8, 19)], 1), tarp.cols[1]); L.paint(L.limb([(28, 2), (31, 19)], 1), tarp.cols[1])
    L.paint(L.line1([(3, 11), (37, 11)]), '#e8d8a8')
    L.finish()
    return L.img()


def bucket():
    L = Layer(12, 12)
    L.part(L.poly([(0, 2), (12, 2), (10, 12), (2, 12)]), R('#6a8aa0'), s1=1, s2=2, light=(1, -1))
    L.paint(L.rect(0, 2, 12, 1), '#d8f0ff'); L.paint(L.rect(1, 3, 10, 1), '#3a5a8a')
    L.paint(L.rect(0, 6, 12, 1), '#4a5a6a')
    L.finish()
    return L.img()


def net_rack():
    """a drying rack with a fishing net and floats; 60×56 (back)"""
    L = Layer(60, 56)
    wd = R('#7a5434')
    for x in (3, 54):
        L.part(L.rect(x, 4, 3, 52), wd, s1=0, s2=1)
    L.part(L.rect(0, 3, 60, 3), wd, s1=0, s2=1)
    net = L.poly([(4, 6), (56, 6), (52, 40), (44, 46), (34, 42), (24, 48), (12, 42), (6, 36)])
    yy, xx = L.yy, L.xx
    mesh = net & (((xx + yy) % 5 == 0) | ((xx - yy) % 5 == 0))
    L.put(mesh, '#5a4a5a')
    L.put(mesh & (xx > 30), '#7a6a7a')
    for k, x in enumerate((10, 20, 30, 40, 50)):
        L.part(L.ell(x, 7 + (k % 2), 2.4, 1.8), R('#e8743a' if k % 2 else '#f0e0b0'), s1=0, s2=1)
    L.finish()
    return L.img()


def sign(k=0):
    """a hanging shop sign on a bracket: a fish, or a crab; 34×30"""
    L = Layer(34, 30)
    L.part(L.rect(0, 0, 34, 3), R('#3a3446'), s1=0, s2=1)
    L.paint(L.line1([(6, 3), (6, 8)]), '#2a2030'); L.paint(L.line1([(28, 3), (28, 8)]), '#2a2030')
    bd = R('#c89a5a')
    L.part(L.rect(2, 8, 30, 20), bd, s1=1, s2=2, light=(1, -1))
    L.paint(L.rect(4, 10, 26, 16), bd.cols[1])
    if k == 0:
        L.part(L.poly([(7, 18), (12, 13), (22, 13), (26, 17), (30, 13), (30, 23), (26, 19), (22, 23), (12, 23)]), R('#4a8ab0'), s1=0, s2=1, light=(1, -1))
        L.dot(11, 17, '#1e1236'); L.dot(11, 16, '#ffffff')
    else:
        L.part(L.ell(17, 19, 7, 4.5), R('#d8503a'), s1=0, s2=1, light=(1, -1))
        L.part(L.ell(8, 14, 2.5, 2), R('#d8503a'), s1=0, s2=1); L.part(L.ell(26, 14, 2.5, 2), R('#d8503a'), s1=0, s2=1)
        L.dot(15, 16, '#1e1236'); L.dot(19, 16, '#1e1236')
    L.finish()
    return L.img()


def lanterns(f):
    """a string of paper lanterns across the street, swaying (2 frames); 120×26"""
    L = Layer(120, 26)
    sw = (0, 1)[f]
    pts = [(x, 2 + 8 * math.sin(x / 120 * math.pi)) for x in range(0, 121, 2)]
    L.put(L.line1(pts), '#2a1e30')
    for k, x in enumerate(range(12, 120, 20)):
        y = 2 + 8 * math.sin(x / 120 * math.pi)
        dx = sw if k % 2 else -sw
        L.put(L.line1([(x, y), (x + dx, y + 3)]), '#2a1e30')
        L.part(L.ell(x + dx, y + 8, 4, 5), R(['#e2343e', '#ffb03a'][k % 2], glow=True), s1=0, s2=2, light=(1, -1))
        L.paint(L.rect(int(x + dx - 3), int(y + 3), 7, 1), '#3a2a2a'); L.paint(L.rect(int(x + dx - 3), int(y + 12), 7, 1), '#3a2a2a')
        L.dot(x + dx - 1, y + 7, '#fff6c8')
    L.finish()
    return L.img()


def hook(f):
    """the crane's hook block on its cable, swinging (4 frames); hangs 100 px, 30 wide, anchor top centre"""
    L = Layer(30, 104)
    a = math.sin(f / 4 * math.tau) * 0.08
    bx = 15 + math.sin(a) * 96; by = 4 + math.cos(a) * 96
    L.put(L.line1([(14, 0), (bx - 1, by - 8)]), '#2a2a36'); L.put(L.line1([(16, 0), (bx + 1, by - 8)]), '#4a4a5a')
    L.part(L.rect(int(bx - 5), int(by - 10), 10, 8), R('#e8b03a'), s1=1, s2=2, light=(1, -1))
    L.paint(L.rect(int(bx - 5), int(by - 7), 10, 1), '#2a2030')
    L.part(L.limb([(bx, by - 2), (bx, by + 2), (bx - 3, by + 5), (bx - 5, by + 3)], 2.2), R('#5a5e70'), s1=0, s2=1)
    L.finish()
    return L.img()


def gull(f):
    """a gull on a post or crate: bob, bob, peck, peck, look (5 frames); 16×14, anchor feet"""
    L = Layer(16, 14)
    dy = (0, 1, 0, 0, 0)[f]
    peck = f in (2, 3)
    W = R('#f4f0ec'); G = R('#9aa0b4')
    L.part(L.ell(8, 8 + dy, 5, 3.4), W, s1=1, s2=2, light=(1, -1))                 # body
    L.part(L.poly([(3, 7 + dy), (10, 6 + dy), (8, 10 + dy), (2, 10 + dy)]), G, s1=1, s2=1, light=(1, -1))   # wing
    L.paint(L.poly([(1, 8 + dy), (4, 8 + dy), (3, 10 + dy), (0, 10 + dy)]), '#2a2a36')  # wingtip
    hx_, hy = (13, 7 + dy) if peck else ((12, 4 + dy) if f != 4 else (11, 3))
    L.part(L.ell(hx_, hy, 2.6, 2.4), W, s1=0, s2=1, light=(1, -1))
    bk = [(hx_ + 2, hy), (hx_ + 5, hy + (2 if peck else 0.5)), (hx_ + 2, hy + 1)] if f != 4 else [(hx_ - 2, hy), (hx_ - 5, hy + 0.5), (hx_ - 2, hy + 1)]
    L.put(L.poly(bk), '#ffb03a')
    L.dot(hx_ + (1 if f != 4 else -1), hy - 1, '#1e1236')
    L.put(L.rect(7, 11 + dy, 1, 3 - dy), '#ff9a4a'); L.put(L.rect(9, 11 + dy, 1, 3 - dy), '#ff9a4a')
    L.finish()
    return L.img()


def steam(f):
    """steam rising from a fish-soup kettle on a brazier (4 frames); 24×44"""
    L = Layer(24, 44)
    L.part(L.poly([(4, 36), (20, 36), (18, 44), (6, 44)]), R('#4a4e5a'), s1=1, s2=1)
    L.put(L.rect(7, 37, 10, 2), '#ff7a3a'); L.put(L.rect(9, 37, 6, 1), '#ffe08a')
    L.part(L.ell(12, 31, 8, 5), R('#5a6070'), s1=1, s2=2, light=(1, -1))
    L.paint(L.rect(4, 26, 16, 2), '#2a2a36')
    for k in range(4):
        t = (f + k) % 4
        y = 22 - t * 6; x = 12 + math.sin((k + f) * 1.3) * 3
        r = 2.5 + t * 1.1
        L.put(L.ell(x, y, r, r * 0.8), ['#f8f0f0', '#e8dce8', '#d0c0d4', '#b8a8c4'][t])
    L.finish()
    return L.img()


def shopfront(v):
    """the ground floor of a market-street house behind the stalls: shutters, a door, a sign board; 110×64 (back)"""
    L = Layer(110, 64)
    wall = R(['#b88a6a', '#a87a8a', '#9a8a6a'][v % 3])
    L.part(L.rect(0, 0, 110, 64), wall, s1=0, s2=3, light=(1, -1), rim=False)
    rng = np.random.default_rng(40 + v)
    for k in range(40):            # cracked plaster and bare bricks
        x = int(rng.integers(0, 104)); y = int(rng.integers(0, 60))
        if rng.random() < 0.25:
            L.paint(L.rect(x, y, 6, 2), wall.cols[1]); L.paint(L.rect(x, y + 2, 6, 1), wall.cols[0])
        else:
            L.dot(x, y, wall.cols[1])
    L.part(L.rect(0, 0, 110, 10), R(['#3a5a7a', '#6a3a4a', '#3a6a4a'][v % 3]), s1=0, s2=1)       # sign board
    for k in range(6):
        L.paint(L.rect(10 + k * 15, 3, 9, 4), '#f0e0b8')
    for x0 in (6, 66):              # shuttered windows
        L.part(L.rect(x0, 18, 34, 30), R('#5a7a6a'), s1=1, s2=2, light=(1, -1))
        for y in range(20, 47, 3):
            L.paint(L.rect(x0 + 1, y, 32, 1), '#3a5a4a')
        L.paint(L.rect(x0 + 16, 18, 2, 30), '#2a3a34')
        L.part(L.rect(x0 - 2, 48, 38, 3), R('#8a6a5a'), s1=0, s2=1)
    L.part(L.rect(44, 16, 18, 48), R('#5a3a2a'), s1=1, s2=2, light=(1, -1))                       # door
    L.paint(L.rect(46, 18, 14, 18), '#ffc870'); L.paint(L.rect(52, 18, 1, 18), '#5a3a2a')
    L.paint(L.rect(57, 42, 2, 2), '#e8b03a')
    L.part(L.rect(102, 0, 4, 64), R('#4a4e5a'), s1=0, s2=1)                                       # drainpipe
    for y in (12, 34, 56):
        L.paint(L.rect(101, y, 6, 2), '#2a2e3a')
    L.finish()
    return L.img()


def gull_fly(f):
    """a gull flapping away (4 frames: up, level, down, level); 20×12, anchor centre"""
    L = Layer(20, 14)
    W = R('#f4f0ec'); G = R('#9aa0b4')
    wy = (-5, 0, 4, 0)[f]
    L.part(L.ell(10, 7, 5, 2.6), W, s1=1, s2=1, light=(1, -1))
    for sx in (-1, 1):
        L.part(L.poly([(10, 6), (10 + sx * 3, 6), (10 + sx * 9, 7 + wy), (10 + sx * 6, 8)]), G, s1=0, s2=1, light=(1, -1))
        L.put(L.rect(int(10 + sx * 9 - (1 if sx > 0 else 0)), int(7 + wy), 2, 1), '#2a2a36')
    L.part(L.ell(15, 6, 2.2, 2), W, s1=0, s2=1)
    L.put(L.poly([(17, 6), (19, 6.5), (17, 7)]), '#ffb03a')
    L.finish()
    return L.img()


def wagon(v):
    """a goods wagon parked on the back siding; 124×64"""
    L = Layer(124, 66)
    body = R(['#7a3a3a', '#3a5a6a'][v % 2])
    L.part(L.rect(2, 6, 120, 46), body, s1=1, s2=3, light=(1, -1))
    for x in range(8, 120, 10):
        L.paint(L.rect(x, 8, 1, 42), body.cols[1])
    L.part(L.rect(0, 2, 124, 6), R('#3a3446'), s1=0, s2=1)
    L.part(L.rect(44, 12, 36, 38), body, s1=1, s2=2, light=(1, -1))
    L.paint(L.line1([(46, 14), (78, 48)]), body.cols[4]); L.paint(L.line1([(78, 14), (46, 48)]), body.cols[4])
    L.paint(L.rect(10, 16, 26, 9), '#e8d8a8'); L.paint(L.rect(12, 18, 22, 5), body.cols[2])
    L.paint(L.rect(88, 16, 26, 9), '#e8d8a8'); L.paint(L.rect(90, 18, 22, 5), body.cols[2])
    L.part(L.rect(4, 52, 116, 4), R('#2a2a36'), s1=0, s2=1)
    for cx in (22, 40, 84, 102):
        L.part(L.ell(cx, 58, 7.5, 7.5), R('#3a3a4a'), s1=1, s2=2, light=(1, -1))
        L.put(L.ell(cx, 58, 2, 2), '#8a8a9a')
    L.finish()
    return L.img()


def coal():
    """a heap of coal with a shovel in it; 56×22"""
    L = Layer(56, 24)
    rng = np.random.default_rng(31)
    L.part(L.poly([(0, 24), (8, 12), (20, 4), (32, 2), (44, 8), (56, 24)]), R('#3a3444'), s1=1, s2=3, light=(1, -1))
    for k in range(60):
        x = int(rng.integers(4, 52)); y = int(rng.integers(6, 23))
        L.paint(L.rect(x, y, 2, 1), ['#5a5468', '#6e6880', '#22202c'][k % 3])
    L.part(L.limb([(40, 0), (34, 12)], 1.6), R('#8a5a34'), s1=0, s2=1)
    L.part(L.poly([(31, 11), (37, 11), (36, 17), (32, 17)]), R('#6a6e80'), s1=0, s2=1)
    L.finish()
    return L.img()


def tower():
    """the rail yard's water tower; 58×130"""
    L = Layer(58, 132)
    wd = R('#5a4a4a')
    for x in (6, 46):
        L.part(L.rect(x, 50, 5, 82), wd, s1=0, s2=1)
    L.part(L.limb([(8, 60), (48, 120)], 2), wd, s1=0, s2=1); L.part(L.limb([(48, 60), (8, 120)], 2), wd, s1=0, s2=1)
    tank = R('#8a5a3a')
    L.part(L.rect(2, 14, 54, 38), tank, s1=1, s2=3, light=(1, -1))
    for y in (20, 32, 44):
        L.paint(L.rect(2, y, 54, 2), '#3a3446')
    L.part(L.poly([(0, 14), (29, 0), (58, 14)]), R('#4a4e5a'), s1=0, s2=2, light=(1, -1))
    L.part(L.limb([(52, 40), (58, 52), (58, 70)], 3), R('#3a3a4a'), s1=0, s2=1)
    L.finish()
    return L.img()


def sleepers():
    """a stack of spare sleepers; 48×16"""
    L = Layer(48, 16)
    wd = R('#6a4a34')
    for j, (x0, w) in enumerate(((0, 48), (3, 42), (8, 32))):
        L.part(L.rect(x0, 11 - j * 5, w, 5), wd, s1=1, s2=1, light=(1, -1))
        L.paint(L.rect(x0 + 2, 13 - j * 5, w - 4, 1), wd.cols[1])
    L.finish()
    return L.img()


def boat():
    """a fishing boat moored behind the quay; 150×80 (back)"""
    L = Layer(150, 84)
    hull = R('#2c5a8a')
    L.part(L.poly([(0, 46), (150, 40), (140, 70), (14, 72)]), hull, s1=1, s2=3, light=(1, -1))
    L.paint(L.rect(0, 50, 150, 3), '#f0e8d8'); L.paint(L.rect(10, 62, 132, 2), '#c8343e')
    L.part(L.rect(80, 22, 40, 22), R('#e8e0d0'), s1=1, s2=2, light=(1, -1))
    for x in (84, 96, 108):
        L.paint(L.rect(x, 27, 8, 7), '#3a5a7a'); L.paint(L.rect(x, 27, 8, 2), '#ffc89a')
    L.part(L.rect(78, 18, 44, 5), R('#c8343e'), s1=0, s2=1)
    L.part(L.rect(40, 0, 3, 46), R('#7a5434'), s1=0, s2=1)
    L.put(L.line1([(41, 2), (4, 44)]), '#2a1e30'); L.put(L.line1([(42, 2), (78, 20)]), '#2a1e30')
    for k in range(6):
        L.part(L.ell(10 + k * 6, 44 - k * 6.5 + 2, 1.6, 1.6), R('#f0e0b0' if k % 2 else '#e8743a'), s1=0, s2=1)
    L.part(L.rect(130, 30, 4, 12), R('#3a3a4a'), s1=0, s2=1)
    L.finish()
    return L.img()
