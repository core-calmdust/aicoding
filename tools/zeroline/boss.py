"""ZERO LINE — the stage 1 boss: THE CLAMP, a station maintenance walker the gang turned into a fortress. A hull wedged
between the floor and the ceiling on four telescoping legs (two clamp feet up, two down), a glass cockpit with the gang's
pilot in it, a searchlight eye, a rivet gun under the chin and mine racks on the back. It faces left (towards Naira).
Damage peels it: the armour plates blow off (body → body2) and the reactor core shows.
The legs are built in the game from pieces: sleeve (on the hull), rod (a tile repeated to any length), foot."""
import math
from PIL import Image
from pix import Layer, R, hx
from naira import rot_rows
import gheads

HULL = R('#d8a838')            # station-yellow paint, scuffed
HULL2 = R('#a87c2c')
STEEL = R('#8490a8')
CHROME = R('#b8c4d8')
DARK = R('#3e4258')
DARK2 = R('#2a2c3c')
CORE = R('#3ae0ff', glow=True)
RED = R('#e8343e')
MINE = R('#d83a30')
HAZ = ('#f0c030', '#1c1810')
BW, BH = 184, 124              # the hull's box; anchor at its middle
# rig points (hull space, facing left): where the legs, the gun, the cockpit and the core are. The game reads these
# from art.js meta (relative to the anchor).
PTS = {
    'legs': [(62, 8), (132, 8), (62, 116), (132, 116)],   # top two go to the ceiling, bottom two to the floor
    'gun': (14, 96),                                      # rivet gun muzzle
    'cockpit': (40, 54),
    'core': (100, 62),
    'eye': (64, 20),
    'rack': (164, 60),
}


def _stripes(L, mask, ph=0, w=4):
    yy, xx = L.yy, L.xx
    L.paint(mask & (((xx + yy + ph) // w) % 2 == 0), HAZ[1])


def _grime(L, mask, n, seed, col):
    import random
    rnd = random.Random(seed)
    ys, xs = mask.nonzero()
    if not len(xs):
        return
    for _ in range(n):
        i = rnd.randrange(len(xs)); x, y = xs[i], ys[i]
        ln = rnd.randint(2, 7)
        for k in range(ln):
            if 0 <= y + k < L.h and mask[y + k, x] and L.a[y + k, x, 3]:
                L.a[y + k, x] = hx(col)


def body(stage=0):
    """the hull, facing left. stage 0: armoured; 1: plates gone, the reactor core bare, wires sparking"""
    L = Layer(BW, BH)
    # sleeves of the legs (behind the hull) — the game draws the telescoping rods out of them
    for (x, y) in PTS['legs']:
        top = y < BH / 2
        L.part(L.poly([(x - 11, y - 8 if top else y - 18), (x + 11, y - 8 if top else y - 18), (x + 9, y + 18 if top else y + 8), (x - 9, y + 18 if top else y + 8)]), DARK, s1=1, s2=3, group=5)
        for k in range(3):
            yy = (y - 4 + k * 6) if top else (y - 14 + k * 6)
            L.paint(L.rect(x - 9, yy, 18, 1), DARK.cols[1])
    # the rear: engine block and the mine drum
    L.part(L.poly([(140, 26), (176, 30), (182, 92), (142, 100)]), DARK, s1=1, s2=4, group=10)
    for k in range(4):
        cy = 38 + k * 16
        L.part(L.ell(168, cy, 9, 7), STEEL, s1=0, s2=2, group=11 + k)
        L.part(L.ell(166, cy, 5, 4), MINE, s1=0, s2=1, group=20 + k)
        L.dot(164, cy - 2, '#ffd0c0')
    # exhaust vents with heat glow
    for k in range(3):
        L.part(L.rect(146, 34 + k * 9, 10, 5), DARK2, s1=0, s2=1, group=25)
        L.put(L.rect(147, 36 + k * 9, 8, 1), '#ff7a2a')
    # the main hull: a fat rounded pod, nose to the left
    hull = L.poly([(16, 40), (28, 18), (48, 8), (128, 6), (150, 16), (156, 40), (156, 92), (146, 112), (120, 120), (44, 120), (22, 108), (12, 84)])
    L.part(hull, HULL if stage == 0 else DARK, s1=2, s2=6, group=30)
    if stage == 0:
        # armour plates with seams and rivets, dents, the hazard chin, the stencil
        plates = ((52, 12, 92, 40), (94, 10, 146, 38), (96, 80, 150, 112), (50, 84, 94, 116), (100, 42, 150, 78))
        for i, (x0, y0, x1, y1) in enumerate(plates):
            pl = L.poly([(x0, y0), (x1, y0 + 1), (x1 - 1, y1), (x0 + 1, y1)])
            L.part(pl, HULL, s1=1, s2=3, group=40 + i)
            for rx in range(x0 + 3, x1 - 2, 6):
                L.dot(rx, y0 + 2, HULL.cols[5]); L.dot(rx, y1 - 3, HULL.cols[1])
            _grime(L, pl, 10, i, HULL.cols[2])
        chin = L.poly([(16, 86), (40, 100), (92, 104), (92, 118), (44, 118), (22, 106)])
        L.part(chin, HULL, s1=0, s2=2, group=50)
        _stripes(L, chin, w=5)
        # stencil number 07 on the side plate
        for (x, y) in [(108, 50), (109, 50), (110, 50), (108, 51), (110, 51), (108, 52), (110, 52), (108, 53), (110, 53), (108, 54), (109, 54), (110, 54),
                       (113, 50), (114, 50), (115, 50), (115, 51), (115, 52), (114, 53), (114, 54)]:
            L.dot(x, y, HULL.cols[0])
        L.paint(L.rect(104, 58, 40, 2), HULL.cols[1])
        L.paint(L.rect(104, 64, 40, 1), HULL.cols[2])
        # dents (a dark arc and a light lip)
        for (cx, cy) in ((70, 26), (128, 96), (118, 24)):
            L.paint(L.ell(cx, cy, 3, 2) & ~L.ell(cx + 1, cy + 1, 3, 2), HULL.cols[1])
            L.dot(cx + 2, cy + 2, HULL.cols[5])
        # the gang's flag on a mast
        L.part(L.rect(120, 0, 2, 10), STEEL, s1=0, s2=1, group=55)
    else:
        # torn edges, exposed ribs, wires and the glowing reactor
        for x in range(50, 150, 10):
            L.part(L.limb([(x, 12), (x + 3, 114)], 4), STEEL, s1=0, s2=1, group=60)
        L.part(L.ell(PTS['core'][0], PTS['core'][1], 24, 24), DARK2, s1=1, s2=3, group=64)
        L.part(L.ell(PTS['core'][0], PTS['core'][1], 17, 17), CORE, s1=1, s2=3, group=65)
        cx, cy = PTS['core']
        L.put(L.ell(cx - 3, cy - 3, 8, 8), '#bff8ff'); L.put(L.ell(cx - 5, cy - 5, 3, 3), '#ffffff')
        for k in range(8):
            import math as _m
            a = k * _m.pi / 4
            L.put(L.line1([(cx + _m.cos(a) * 18, cy + _m.sin(a) * 18), (cx + _m.cos(a) * 23, cy + _m.sin(a) * 23)]), '#7ae8ff')
        for pts, c in (([(56, 22), (72, 34), (66, 52), (76, 70)], '#ff8a1e'), ([(130, 96), (142, 84), (138, 70)], '#e8343e'), ([(60, 96), (70, 108)], '#ffd040')):
            L.put(L.line1(pts), c)
        # leftover plate stubs
        for (x0, y0, x1, y1) in ((52, 12, 70, 22), (130, 10, 146, 22), (128, 100, 150, 112)):
            L.part(L.poly([(x0, y0), (x1, y0), (x1 - 3, y1), (x0 + 2, y1 - 2)]), HULL, s1=1, s2=2, group=66)
    # the cockpit: a glass bubble on the nose (the pilot is drawn by the game inside it)
    cx, cy = PTS['cockpit']
    L.part(L.ell(cx, cy, 24, 21), DARK, s1=1, s2=3, group=70)
    gl = L.ell(cx - 1, cy, 19, 16)
    L.a[gl] = (0, 0, 0, 0); L.pid[gl] = 0
    L.put(L.ell(cx - 1, cy, 20, 17) & ~gl, STEEL.cols[4])
    for a in range(0, 360, 30):
        import math as _m
        L.dot(cx - 1 + _m.cos(_m.radians(a)) * 22, cy + _m.sin(_m.radians(a)) * 19, STEEL.cols[5])
    # the searchlight eye on the brow
    ex, ey = PTS['eye']
    L.part(L.ell(ex, ey, 10, 8), DARK2, s1=1, s2=2, group=71)
    L.put(L.ell(ex - 1, ey, 6.5, 5.5), '#fff0b0'); L.put(L.ell(ex - 3, ey - 2, 2.5, 2), '#ffffff')
    L.part(L.rect(ex - 10, ey - 9, 20, 3), STEEL, s1=0, s2=1, group=72)
    # the rivet gun under the chin: a three-barrel rotary
    gx, gy = PTS['gun']
    L.part(L.ell(gx + 22, gy, 11, 10), DARK, s1=1, s2=2, group=73)
    for k in (-4, 0, 4):
        L.part(L.rect(gx, gy + k - 1, 22, 3), CHROME, s1=0, s2=1, group=74)
    L.part(L.rect(gx - 2, gy - 7, 5, 14), STEEL, s1=0, s2=1, group=75)
    L.finish()
    # glass: a faint tint and glints (after the lines so they stay soft)
    L.a[gl] = (90, 150, 200, 64)
    for (x, y) in ((cx - 13, cy - 10), (cx - 12, cy - 11), (cx - 11, cy - 12), (cx - 14, cy - 9), (cx - 10, cy - 12), (cx - 15, cy - 7)):
        L.a[y, x] = (230, 248, 255, 230)
    if stage == 0:
        # the flag (no lines: cloth)
        for y in range(1, 8):
            for x in range(122, 122 + 12 - (y % 2)):
                L.a[y, x] = hx('#c8282e') if y not in (4,) else hx('#f4f0e0')
    return L.img()


def sleeve():
    L = Layer(18, 22)
    L.part(L.poly([(0, 0), (18, 0), (16, 22), (2, 22)]), DARK, s1=1, s2=2)
    L.paint(L.rect(2, 4, 14, 2), STEEL.cols[2])
    L.paint(L.rect(2, 14, 14, 2), STEEL.cols[2])
    L.finish()
    return L.img()


def rod():
    """a telescoping leg tile (vertical, repeated): chrome tube with a light band, the vertical highlight"""
    L = Layer(12, 8)
    L.part(L.rect(0, 0, 12, 8), CHROME, s1=1, s2=4, rim=False)
    L.put(L.rect(3, 0, 1, 8), CHROME.cols[5]); L.put(L.rect(4, 0, 1, 8), CHROME.cols[4])
    L.put(L.rect(0, 0, 1, 8), CHROME.cols[0]); L.put(L.rect(11, 0, 1, 8), CHROME.cols[0])
    return L.img()


def collar():
    L = Layer(16, 6)
    L.part(L.rect(0, 0, 16, 6), STEEL, s1=1, s2=2)
    L.paint(L.rect(1, 2, 14, 1), HAZ[0])
    L.finish()
    return L.img()


def foot(k=0):
    """a clamp foot (floor version; the ceiling one is this turned upside down): k 0 clamped, 1 lifted (claws open)"""
    L = Layer(44, 20)
    L.part(L.poly([(13, 0), (31, 0), (35, 10), (9, 10)]), DARK, s1=1, s2=2)
    sole = L.poly([(2, 10), (42, 10), (44, 18), (0, 18)])
    L.part(sole, HULL, s1=1, s2=2)
    _stripes(L, sole)
    if k:
        L.part(L.poly([(0, 12), (5, 12), (0, 20)]), STEEL, s1=0, s2=1)
        L.part(L.poly([(39, 12), (44, 12), (44, 20)]), STEEL, s1=0, s2=1)
    L.finish()
    L.put(L.rect(4, 19, 36, 1), '#3ce0ff' if not k else '#2a6a8a')
    return L.img()


def pilot(var):
    """the gang's pilot in the cockpit: a goon's head (smug / alert / shout / hurt), a little bigger shoulders"""
    L = Layer(26, 26)
    L.part(L.ell(13, 24, 11, 6), R('#6e7e36'), s1=0, s2=2)
    # the pilot wears the officers' dark glasses; they only come off when he is hurt
    rows = gheads.GHEADS[{'smug': 'shades', 'alert': 'shades', 'shout': 'shades_shout'}.get(var, var)]
    rows = [r[::-1] for r in rows]   # facing left
    L.stamp(3, 1, rows, gheads.GKEY)
    L.finish()
    return L.img()


def plate(k):
    """armour plates that blow off (they tumble in the game)"""
    L = Layer(26, 20)
    pts = [[(1, 2), (24, 0), (22, 18), (3, 19)], [(2, 1), (20, 3), (24, 16), (0, 14)], [(4, 0), (22, 4), (18, 19), (1, 15)]][k]
    L.part(L.poly(pts), HULL, s1=1, s2=2)
    L.finish()
    return L.img()


def frames():
    out = []
    meta = {k: (v if k != 'legs' else v) for k, v in PTS.items()}
    for st, key in ((0, 'bo.body'), (1, 'bo.body2')):
        out.append((key, body(st), BW // 2, BH // 2))
    out.append(('bo.rod', rod(), 6, 0))
    out.append(('bo.collar', collar(), 8, 3))
    for k in (0, 1):
        f = foot(k)
        out.append(('bo.foot%d' % k, f, 22, 20))
        out.append(('bo.foot%d^' % k, f.transpose(Image.FLIP_TOP_BOTTOM), 22, 0))
    for v in ('smug', 'alert', 'shout', 'hurt'):
        out.append(('bo.pilot.' + v, pilot(v), 13, 13))
    for k in range(3):
        out.append(('bo.plate%d' % k, plate(k), 13, 10))
    return out


def boss_meta():
    """rig points relative to the hull's anchor (its middle)"""
    ax, ay = BW // 2, BH // 2
    m = {k: [v[0] - ax, v[1] - ay] for k, v in PTS.items() if k != 'legs'}
    m['legs'] = [[x - ax, y - ay] for x, y in PTS['legs']]
    m['w'] = BW; m['h'] = BH
    return m
