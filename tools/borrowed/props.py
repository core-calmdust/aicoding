"""BORROWED TIME — the street props and the litter, drawn at the density of the style doc §6 (こあ2 2026-12-13
"車とか小物のディティールがまだ弱いのと道が綺麗すぎる…瓦礫やゴミを散乱させつつ歩行に支障がないように").

Every prop carries its own story in a handful of hand-placed pixels: chrome that catches the lamps, rust that has
run, dents, stickers, a dripping cap, garbage bulging out of a lid. The car is at the scale of a 41px man
(a 1950s sedan, about 4.7 m → 112 px, style doc §1.1). The litter is flat decoration on the pavement and in the
gutter — none of it collides, none of it stands up above the feet line — so the street reads lived-in and the run
stays clear.
"""
import numpy as np
from PIL import Image
from kit import Sprite, M, hx, mix

INK = '#100a14'


def _put(a, x, y, col):
    if 0 <= y < a.shape[0] and 0 <= x < a.shape[1]:
        a[y, x] = hx(col) if isinstance(col, str) else col


def _hole(a, x, y):
    """a bullet hole: a black pit with a torn bright lip on its lower-right"""
    _put(a, x, y, INK); _put(a, x + 1, y, '#3a3036'); _put(a, x, y + 1, '#3a3036'); _put(a, x + 1, y + 1, '#c8c0c8')


# ================================================================ the sedan (112 × 40, anchor 56,39)
CAR_W, CAR_H = 112, 40


def car(stage=0):
    """a parked '50s sedan with round fenders. stage 0 whole, 1 shot up (holes, crazed glass, a flat, a dead lamp),
    2 burnt out (black shell, no glass, tyres gone so it sits on its rims, the bonnet sprung)"""
    S = Sprite(CAR_W, CAR_H)
    burnt = stage == 2
    paint = M('#5a1e2c', gloss=0.55, top=6) if not burnt else M('#2a2024', gloss=0.1, top=4, tex=0.08)
    dark = M('#3a1420', gloss=0.4, top=5) if not burnt else M('#1c1418', top=3)
    chrome = M('#b8bcc8', gloss=1.0, top=6) if not burnt else M('#4a4248', gloss=0.2, top=4)
    glass = M('#3e5a7a', gloss=1.0, top=6)
    tyre = M('#1c1820', top=4)
    sink = 3 if burnt else 0                       # burnt: no tyres, it sits down on the rims
    fl = 1 if stage == 1 else 0                    # the shot-up one has a flat front tyre
    WR, WF = 27, 88                                # wheel centres
    wy = 32 + sink
    # under-body shadow and the exhaust
    S.part(S.rect(14, 33 + sink, 86, 3), M('#141018', top=2), bulge=0.2, flat=True, lift=-0.4)
    S.part(S.limb([(4, 33 + sink), (12, 33 + sink)], 2), M('#4a4248', gloss=0.6), bulge=0.3)
    # the body: a long slab with a rounded nose and tail, the fenders swelling over the wheels
    body = S.poly([(3, 21 + sink), (8, 17 + sink), (24, 16 + sink), (34, 15 + sink), (84, 15 + sink), (98, 16 + sink),
                   (106, 18 + sink), (110, 22 + sink), (110, 30 + sink), (2, 30 + sink)])
    body |= S.ell(WR, 23 + sink, 15, 9) | S.ell(WF, 23 + sink, 15, 9)
    body &= S.rect(0, 0, CAR_W, 31 + sink)
    S.part(body, paint, bulge=2.2, group=1)
    # cabin: rounded roof, slanted pillars
    cab = S.poly([(22, 17 + sink), (34, 5 + sink), (38, 3 + sink), (70, 3 + sink), (75, 5 + sink), (86, 16 + sink)])
    S.part(cab, paint, bulge=1.6, group=1, lift=0.05)
    # the windows (glass, or the black hole of a burnt cabin)
    rw = S.poly([(27, 15 + sink), (36, 6 + sink), (52, 6 + sink), (52, 15 + sink)])
    fw = S.poly([(56, 15 + sink), (56, 6 + sink), (70, 6 + sink), (73, 7 + sink), (81, 15 + sink)])
    if burnt:
        S.part(rw | fw, M('#0c080c', top=1), bulge=0.2, flat=True, lift=-0.5, group=2)
    else:
        S.part(rw | fw, glass, bulge=0.5, group=2)
    # the wheel wells and the wheels
    for wx in (WR, WF):
        S.part(S.ell(wx, wy - 1, 10.5, 9) & S.rect(0, wy - 8, CAR_W, 20), M('#0e0a10', top=1), bulge=0.2, flat=True, lift=-0.6, group=3)
    for wx in (WR, WF):
        if burnt:
            S.part(S.ell(wx, wy, 5, 5), M('#3a3036', gloss=0.2, top=3), bulge=0.6, group=4 + wx)
            S.part(S.ell(wx, wy, 2, 2), M('#241c22', top=2), bulge=0.3, group=4 + wx)
            continue
        flat = fl and wx == WF
        tm = S.ell(wx, wy + (1 if flat else 0), 7.5 + (0.6 if flat else 0), 7 - (1.4 if flat else 0)) & S.rect(0, 0, CAR_W, 40 - 1)
        S.part(tm, tyre, bulge=0.9, group=4 + wx)
        cy_ = wy + (1 if flat else 0)
        S.part(S.ell(wx, cy_, 4.8, 4.6 - (0.6 if flat else 0)) & ~S.ell(wx, cy_, 3.6, 3.4), M('#a8a49c', top=5), bulge=0.3, group=4 + wx, line=False)   # whitewall ring
        S.part(S.ell(wx, cy_, 3.4, 3.2), M('#24202a', top=3), bulge=0.3, group=4 + wx, line=False)
        S.part(S.ell(wx, cy_, 2.4, 2.2), chrome, bulge=0.5, group=4 + wx, line=False)                                   # hubcap
    # chrome: bumpers, the side spear, the window frames
    S.part(S.limb([(2, 27 + sink), (12, 28 + sink)], 3) | S.rect(1, 26 + sink, 4, 4), chrome, bulge=0.5, group=6)
    S.part(S.limb([(100, 28 + sink), (110, 27 + sink)], 3) | S.rect(107, 25 + sink, 4, 5), chrome, bulge=0.5, group=7)
    if not burnt:
        S.part(S.line1([(14, 21 + sink), (96, 21 + sink)]), chrome, bulge=0.2, group=8, line=False)
        # the grille and the round headlamp in its chrome bezel; the red tail lamp
        S.part(S.rect(104, 21 + sink, 6, 4), M('#2a2830', top=4), bulge=0.2, group=9)
        S.part(S.ell(105, 18.5 + sink, 2.6, 2.6), chrome, bulge=0.4, group=10)
        S.part(S.ell(105, 18.5 + sink, 1.6, 1.6), M('#ffe8a0', top=6) if stage == 0 else M('#2a2a34', top=3), bulge=0.3, group=10)
        S.part(S.rect(3, 18 + sink, 3, 3), M('#c82a2a', gloss=0.8, top=6), bulge=0.3, group=11)
        S.part(S.rect(80, 13 + sink, 4, 2), chrome, bulge=0.3, group=12)                     # the wing mirror
        S.part(S.limb([(99, 16 + sink), (102, 14 + sink)], 1.5), chrome, bulge=0.2, group=13)  # bonnet ornament
    else:
        # the bonnet sprung open: a tilted plate up off the nose
        S.part(S.poly([(86, 14 + sink), (104, 9 + sink), (106, 11 + sink), (90, 16 + sink)]), dark, bulge=0.5, group=14, lift=0.1)
    # panel lines and the door handles
    for x in (54, 82):
        S.crease([(x, 16 + sink), (x, 29 + sink)], light=True)
    S.crease([(84, 16 + sink), (102, 17 + sink)])
    S.crease([(10, 18 + sink), (22, 17 + sink)])
    # the body turns under below the spear (darker), and the fenders are drawn round the wheel arches
    S.tones(body & S.rect(0, 25 + sink, CAR_W, 6) & ~S.rect(0, 0, 2, 40), -1)
    for wx in (WR, WF):
        arc = [(wx + 12.5 * np.cos(t), 24 + sink - 9.5 * np.sin(t) + 1) for t in np.linspace(0.25, np.pi - 0.25, 9)]
        S.crease(arc, light=True)
    if stage == 1:
        S.tones(S.ell(66, 24 + sink, 4, 3), -2); S.tones(S.ell(36, 25 + sink, 3, 2), -2)
    S.finish()
    a = np.array(S.img())
    if not burnt:
        for hx_ in (60, 86):                                     # door handles
            _put(a, hx_, 19 + sink, '#e8ecf4'); _put(a, hx_ + 1, 19 + sink, '#8a8c98')
        # the lamps on the paint: a long hot reflection along the shoulder, a sparkle on the chrome
        for x in range(30, 96, 1):
            if (x // 3) % 4 != 3 and a[17 + sink, x, 3]:
                a[17 + sink, x] = hx(mix('#5a1e2c', '#f0b0a0', .55)) if stage == 0 else hx(mix('#5a1e2c', '#d09080', .4))
        for (x, y) in ((40, 4), (60, 4), (66, 4)):
            if a[y + sink, x, 3]:
                a[y + sink, x] = hx('#f0c8c0')
        # glass: a diagonal sheen, and somebody's hat on the back shelf
        for k in range(6):
            _put(a, 40 + k, 13 - k + sink, '#a8c8e0'); _put(a, 62 + k, 13 - k + sink, '#a8c8e0')
        for x in range(36, 52):                                  # the seat backs seen through the glass
            for y in (13, 14):
                if (x < 47 or x > 49):
                    _put(a, x, y + sink, '#24303e')
        for x in range(57, 70):
            for y in (13, 14):
                _put(a, x, y + sink, '#24303e')
        for (x, y) in ((30, 13), (31, 13), (32, 13), (31, 12), (33, 13), (32, 12)):
            _put(a, x, y + sink, '#1a1418')
        _put(a, 66, 11 + sink, '#1a1418'); _put(a, 67, 10 + sink, '#1a1418'); _put(a, 68, 10 + sink, '#1a1418')   # wheel rim
        # rain beads on the roof
        for x in range(40, 70, 5):
            _put(a, x, 4 + sink, '#e8b8b0')
        # rust at the sill and a scrape on the rear fender
        for x in (16, 17, 44, 45, 46, 93):
            _put(a, x, 29 + sink, '#7a3a1e')
        for k in range(5):
            _put(a, 14 + k, 24 + sink, '#8a4a44')
    if stage == 1:
        for (x, y) in ((44, 23), (48, 19), (62, 25), (70, 22), (90, 20), (20, 22), (74, 26)):
            _hole(a, x, y + sink)
        for (cx, cy) in ((44, 10), (64, 11)):                    # crazed glass
            for d in range(-5, 6):
                _put(a, cx + d, cy + d // 2 + sink, '#e0f0ff'); _put(a, cx + d, cy - d // 3 + sink, '#e0f0ff')
            _put(a, cx, cy + sink, INK)
    if burnt:
        rng = np.random.default_rng(4)
        op = a[..., 3] > 0
        for _ in range(60):                                      # blistered paint, ash, embers in the seams
            x, y = int(rng.integers(4, CAR_W - 4)), int(rng.integers(4, 30))
            if op[y, x]:
                a[y, x] = hx(['#3a3034', '#4a3a3a', '#1a1216'][int(rng.integers(0, 3))])
        for (x, y) in ((30, 21), (52, 24), (70, 20), (95, 23), (60, 28)):
            _put(a, x, y + sink, '#e06a2a'); _put(a, x + 1, y + sink, '#8a2a1a')
        for x in range(28, 52, 4):                               # seat springs in the black cabin
            _put(a, x, 12 + sink, '#3a3034'); _put(a, x + 1, 11 + sink, '#3a3034')
    return Image.fromarray(a)


# ================================================================ small props (sizes and anchors as before)
def trashcan(dent=0):
    """a ribbed zinc can, lid askew on a heap of rubbish; dent=1 is the one that has been kicked (lid gone, spilling)"""
    S = Sprite(18, 22)
    zinc = M('#7a7e90', gloss=0.6, top=6, tex=0.04)
    S.part(S.poly([(2, 7), (16, 7), (15, 22), (3, 22)]), zinc, bulge=0.9, group=1)
    # rubbish poking out of the top
    S.part(S.ell(6, 6, 3, 2.4), M('#d8ccb0', top=5), bulge=0.4, group=2)            # newspaper
    S.part(S.ell(12, 5.5, 3, 2.6), M('#4a3a2a', top=4), bulge=0.5, group=2)         # a paper sack
    S.part(S.limb([(9, 6), (10, 1)], 1.6), M('#3a6a3a', gloss=0.8, top=6), bulge=0.3, group=3)   # a bottle neck
    if not dent:
        S.part(S.poly([(1, 5), (14, 2), (17, 4), (4, 7)]), zinc, bulge=0.5, lift=0.15, group=4)   # the lid, tipped
        S.part(S.rect(8, 2, 3, 2), zinc, bulge=0.3, group=4)
    for y in (10, 15, 20):
        S.crease([(3, y), (15, y)])
    S.part(S.rect(1, 9, 2, 3) | S.rect(15, 9, 2, 3), zinc, bulge=0.2, group=5)     # handles
    if dent:
        S.tones(S.ell(11, 14, 3, 3), -2); S.tones(S.ell(6, 18, 2, 2), -1)
    S.finish()
    a = np.array(S.img())
    for y in range(11, 21):                                      # a rust run from a rivet
        if y % 3:
            _put(a, 12, y, '#7a4a2e')
    _put(a, 5, 12, '#e8ecf4'); _put(a, 5, 13, '#c8ccd8'); _put(a, 5, 17, '#c8ccd8')
    _put(a, 9, 0, '#c8f0c0')
    return Image.fromarray(a)


def hydrant():
    S = Sprite(14, 18)
    red = M('#c02a2a', gloss=0.7, top=6)
    S.part(S.ell(7, 5, 4, 3.2) | S.rect(3, 5, 8, 11), red, bulge=0.8, group=1)
    S.part(S.rect(5, 0, 4, 3), red, bulge=0.3, group=2)                               # the operating nut
    S.part(S.rect(2, 4, 10, 2), M('#9a2020', top=5), bulge=0.3, group=3)              # bonnet flange
    S.part(S.ell(1.5, 9, 1.8, 2) | S.ell(12.5, 9, 1.8, 2), M('#a8a8b0', gloss=0.8, top=6), bulge=0.3, group=4)   # caps
    S.part(S.rect(4, 8, 6, 3), red, bulge=0.5, lift=0.1, group=5)                     # the pumper nozzle
    S.part(S.rect(2, 15, 10, 3), M('#7a1a1a', top=5), bulge=0.3, group=6)
    S.finish()
    a = np.array(S.img())
    for (x, y) in ((3, 13), (4, 14), (9, 12), (10, 13), (6, 6)):  # chipped paint, rust beneath
        _put(a, x, y, '#6a3a24')
    for x in (3, 6, 9):                                           # flange bolts
        _put(a, x, 16, '#c8b0a0')
    _put(a, 2, 11, '#4a4a52'); _put(a, 2, 12, '#4a4a52'); _put(a, 3, 13, '#4a4a52')   # the cap chain
    _put(a, 5, 6, '#ffb0a0'); _put(a, 5, 7, '#f08070')
    return Image.fromarray(a)


def barrel(red=True):
    S = Sprite(18, 24)
    m = M('#a83028' if red else '#4a5a6a', gloss=0.6, top=6, tex=0.04)
    S.part(S.ell(9, 12, 8.5, 12) & S.rect(0, 2, 18, 22), m, bulge=1.2, group=1)
    S.part(S.ell(9, 2.5, 8, 2) , M('#8a2420' if red else '#3a4a5a', gloss=0.4, top=5), bulge=0.4, lift=0.1, group=2)   # the lid rim
    S.part(S.rect(12, 1, 3, 2), M('#c8c0b8', gloss=0.6, top=6), bulge=0.2, group=3)    # the bung
    for y in (8, 16):
        S.part(S.rect(0, y, 18, 2) & S.ell(9, 12, 8.5, 12), m, bulge=0.4, lift=0.12, group=4 + y)   # rolling hoops
    S.tones(S.ell(13, 19, 2.5, 2), -2)                                                          # a dent
    S.finish()
    a = np.array(S.img())
    if red:   # the hazard diamond, stencilled and scuffed
        for d in range(3):
            a[12 - d, 7 - (2 - d):7 + (3 - d)] = hx('#ffd040'); a[12 + d, 7 - (2 - d):7 + (3 - d)] = hx('#ffd040')
        a[12, 7] = hx('#1a1a1a'); a[13, 6] = hx('#a83028')
    for y in range(18, 24):                                        # rust bleeding from the bottom hoop
        if y % 2 == 0:
            _put(a, 4, y, '#6a2a1a'); _put(a, 11, y - 1, '#6a2a1a')
    _put(a, 3, 6, '#ffc0b0'); _put(a, 3, 7, '#f0a090'); _put(a, 3, 11, '#f0a090')
    return Image.fromarray(a)


def crate(w=24, h=20):
    S = Sprite(w, h)
    wd = M('#8a5a34', tex=0.08, top=5)
    for k, y in enumerate(range(0, h, 5)):                    # planks with gaps between them
        S.part(S.rect(0, y, w, 4), wd, bulge=0.4, group=1 + k, lift=0.04 * (k % 2), seed=k)
        S.part(S.rect(0, y + 4, w, 1), M('#2a180e', top=2), bulge=0.1, flat=True, lift=-0.5, group=1 + k)
    S.part(S.rect(0, 0, 3, h) | S.rect(w - 3, 0, 3, h), wd, bulge=0.4, lift=0.1, group=10)   # the frame posts
    S.part(S.limb([(3, h - 3), (w - 4, 2)], 2.4), wd, bulge=0.4, lift=0.08, group=11)        # the brace
    S.finish()
    a = np.array(S.img())
    for (x, y) in ((1, 1), (1, h - 3), (w - 2, 1), (w - 2, h - 3), (1, 9), (w - 2, 9)):   # nails
        _put(a, x, y, '#c8c0b8')
    for (x, y) in ((6, 6), (7, 6), (8, 6), (7, 7), (7, 8)):     # a stencilled arrow (THIS WAY UP)
        _put(a, x, y, '#2a1a10')
    for x in range(13, 20):                                      # a shipping label half torn off
        for y in (12, 13):
            _put(a, x, y, '#d8ccb0' if x < 18 else '#a89a80')
    _put(a, 14, 12, '#7a3a2a'); _put(a, 16, 12, '#7a3a2a')
    return Image.fromarray(a)


def dumpster():
    """a steel bin with its lid propped on bags of rubbish: casters, a stencilled number, rust, a sticker, a tag"""
    S = Sprite(56, 34)
    g = M('#3a5a4a', gloss=0.4, top=5, tex=0.05)
    # bags heaped above the rim
    for (cx, cy, rx, ry, col) in ((14, 7, 7, 5, '#2a2a30'), (26, 6, 7, 5.5, '#3a3a40'), (38, 7, 6, 4.5, '#2a2a30'), (46, 8, 5, 4, '#5a4a32')):
        S.part(S.ell(cx, cy, rx, ry), M(col, gloss=0.7 if col != '#5a4a32' else 0, top=6), bulge=0.8, group=1)
    S.part(S.poly([(2, 9), (54, 9), (52, 30), (4, 30)]), g, bulge=1.0, group=2)
    S.part(S.poly([(1, 7), (30, 1), (31, 3), (2, 10)]), M('#2a4a3a', gloss=0.4, top=5), bulge=0.4, lift=0.12, group=3)   # the lid, propped up
    S.part(S.rect(2, 9, 52, 3), g, bulge=0.3, lift=0.12, group=4)                      # the rim
    S.part(S.rect(0, 14, 3, 4) | S.rect(53, 14, 3, 4), M('#2a4a3a', top=5), bulge=0.3, group=5)   # fork pockets
    for x in (10, 44):
        S.part(S.ell(x, 31.5, 2.5, 2.5), M('#1c1820', top=3), bulge=0.4, group=6 + x)  # casters
    for x in (16, 28, 40):
        S.crease([(x, 12), (x, 29)])
    S.tones(S.ell(34, 22, 4, 3), -2)
    S.finish()
    a = np.array(S.img())
    for (x, y, ch) in ((7, 15, 'ABCD'),):
        pass
    # stencil "7" and a rust-run, a white sticker, the tag
    for (x, y) in ((20, 15), (21, 15), (22, 15), (22, 16), (21, 17), (21, 18), (20, 19)):
        _put(a, x, y, '#c8d0b8')
    for y in range(13, 29):
        if y % 3:
            _put(a, 47, y, '#6a3a24'); _put(a, 8, y + 1, '#5a3a24')
    for x in range(30, 36):
        for y in (14, 15, 16):
            _put(a, x, y, '#e8e0d0')
    _put(a, 31, 15, '#c83a3a'); _put(a, 33, 15, '#3a3a3a'); _put(a, 34, 15, '#3a3a3a')
    for (x, y) in ((10, 22), (11, 21), (12, 22), (13, 21), (14, 22), (15, 23), (12, 24), (13, 24)):
        _put(a, x, y, '#c84a8a')
    _put(a, 27, 0, '#ffffff') if a[0, 27, 3] else None
    _put(a, 22, 3, '#8a8a92'); _put(a, 24, 4, '#8a8a92')        # the sheen on the bin bags
    return Image.fromarray(a)


def newsstand():
    """a corner news kiosk: striped awning with a fringe, stacks of papers, magazines with loud covers, an EXTRA board"""
    S = Sprite(34, 32)
    grn = M('#3a6a4a', top=5, tex=0.04)
    S.part(S.rect(2, 10, 30, 22), grn, bulge=0.8, group=1)
    S.part(S.rect(5, 12, 24, 11), M('#1a1418', top=1), bulge=0.1, flat=True, lift=-0.5, group=2)     # the hatch
    S.part(S.poly([(0, 5), (34, 5), (32, 10), (2, 10)]), M('#a01a22', top=5), bulge=0.4, group=3)
    S.part(S.rect(4, 23, 26, 3), M('#d8ccb0', top=5), bulge=0.4, lift=0.1, group=4)                  # the counter of papers
    S.part(S.rect(3, 27, 9, 5), M('#e8dcc0', top=5), bulge=0.4, group=5)                              # bundles at the foot
    S.part(S.rect(22, 26, 10, 6), M('#c8b890', top=5), bulge=0.4, group=6)
    S.finish()
    a = np.array(S.img())
    for x in range(0, 34, 4):                                   # awning stripes and its scalloped fringe
        for y in range(6, 10):
            if a[y, x, 3]:
                a[y, x:x + 2] = hx('#e8dcc8')
        _put(a, x + 1, 10, '#a01a22'); _put(a, x + 2, 11, '#6a1018')
    covers = ['#e8c040', '#c83a3a', '#4a8ac8', '#e8e0d0', '#c84a8a']
    for i, x in enumerate(range(6, 28, 5)):                     # magazines pegged in the hatch
        a[13:19, x:x + 4] = hx(covers[i % len(covers)])
        a[13, x:x + 4] = hx(mix(covers[i % len(covers)], '#ffffff', .4))
        a[15, x + 1:x + 3] = hx('#2a2028'); a[17, x:x + 3] = hx(mix(covers[i % len(covers)], '#000000', .35))
    a[19:22, 7:27] = hx('#2a2028')
    for x in range(8, 26, 3):                                    # papers on the counter: headlines
        _put(a, x, 24, '#3a3a3a'); _put(a, x + 1, 24, '#3a3a3a')
    for y in (28, 30):
        a[y, 3:12] = hx('#a89a80'); a[y + 1, 22:32] = hx('#8a7a5a')
    a[29, 7] = hx('#3a2a1a'); a[28:32, 26] = hx('#4a3a2a')     # string round the bundles
    a[1:5, 12:22] = hx('#e8e0d0'); a[1, 12:22] = hx(INK); a[4, 12:22] = hx(INK)                       # EXTRA board
    for x in (13, 15, 17, 19):
        a[2:4, x] = hx('#c82a2a')
    a[0:5, 11] = hx(INK); a[0:5, 22] = hx(INK)
    return Image.fromarray(a)


def phonebooth():
    """an iron-and-glass street phone booth with a lit TELEPHONE lamp and a receiver off the hook inside"""
    S = Sprite(26, 56)
    fr = M('#3a4a48', gloss=0.5, top=6, tex=0.04)
    S.part(S.rect(1, 8, 24, 48), fr, bulge=1.0, group=1)
    S.part(S.ell(13, 7, 12, 5) & S.rect(0, 2, 26, 7), fr, bulge=0.6, lift=0.1, group=2)       # domed top
    S.part(S.rect(4, 4, 18, 5), M('#e8d8a0', top=6), bulge=0.3, flat=True, lift=0.3, group=3, line=False)   # the lit sign
    S.part(S.rect(4, 12, 18, 36), M('#4a6a7a', gloss=0.9, top=6), bulge=0.3, group=4)        # glass
    S.part(S.rect(2, 48, 22, 8), fr, bulge=0.5, group=5)
    S.finish()
    a = np.array(S.img())
    a[5, 6:20] = hx('#3a2a1a')                                   # TELEPHONE (lettering)
    for x in range(6, 20, 2):
        a[6, x] = hx('#3a2a1a')
    a[12:48, 12:14] = hx('#24302e')                              # the glazing bar
    a[30, 4:22] = hx('#24302e')
    # inside: the warm box light, the phone on the back wall, the receiver hanging on its cord
    for y in range(13, 30):
        for x in (5, 6, 15, 16):
            if (x + y) % 2 == 0:
                a[y, x] = hx('#6a8a8a')
    a[18:24, 16:21] = hx('#1a1418'); a[19, 17:20] = hx('#4a4a52'); a[21, 17:20] = hx('#c8a040')
    for y in range(24, 34):
        _put(a, 18 + (y % 2), y, '#1a1418')
    a[34:36, 17:21] = hx('#1a1418')
    a[14, 7:11] = hx('#a8c8d0'); a[15, 6:9] = hx('#a8c8d0')      # glints
    a[40:46, 6:10] = hx('#e8e0d0'); a[41, 6:10] = hx('#3a3a3a'); a[43, 7:9] = hx('#c83a3a')   # a torn bill pasted on the glass
    return Image.fromarray(a)


# ================================================================ litter (flat, on the pavement and in the gutter)
def _small(w, h, parts, after=None):
    S = Sprite(w, h)
    for (mask_fn, mat, bulge, lift) in parts:
        S.part(mask_fn(S), mat, bulge=bulge, lift=lift)
    S.finish(soft=True)
    a = np.array(S.img())
    if after:
        after(a)
    return Image.fromarray(a)


BRICK_M = M('#6e3a34', tex=0.1, top=5)
STONE_M = M('#6a5a62', tex=0.12, top=5)
PLAST_M = M('#9a8a80', tex=0.08, top=5)


def litter():
    """{name: (image, anchor_y)}: each sits with its bottom row on the ground"""
    L = {}
    L['brick'] = _small(7, 4, [(lambda S: S.poly([(0, 1), (5, 0), (6, 2), (1, 3)]), BRICK_M, 0.5, 0)])
    L['brick2'] = _small(5, 4, [(lambda S: S.poly([(0, 0), (4, 1), (4, 3), (0, 3)]), BRICK_M, 0.4, 0.05)])
    L['chunk'] = _small(6, 4, [(lambda S: S.poly([(0, 3), (2, 0), (5, 1), (5, 3)]), STONE_M, 0.5, 0)])
    L['chip'] = _small(4, 3, [(lambda S: S.poly([(0, 2), (2, 0), (3, 2)]), PLAST_M, 0.3, 0.1)])
    L['paper'] = _small(6, 3, [(lambda S: S.ell(3, 1.5, 3, 1.6), M('#d8ccb0', top=5), 0.6, 0.1)],
                        lambda a: (_put(a, 2, 1, '#8a7a6a'), _put(a, 4, 1, '#a89a88')))
    L['news'] = _small(10, 3, [(lambda S: S.poly([(0, 2), (2, 0), (9, 0), (8, 2)]), M('#d8d0bc', top=5), 0.3, 0.15)],
                       lambda a: [(_put(a, x, 1, '#4a4448')) for x in (3, 4, 6, 7)])
    L['can'] = _small(5, 3, [(lambda S: S.rect(0, 0, 5, 3), M('#b8bcc8', gloss=0.9, top=6), 0.5, 0)],
                      lambda a: (_put(a, 2, 1, '#5a6a8a'), _put(a, 3, 1, '#5a6a8a')))
    L['bottle'] = _small(8, 3, [(lambda S: S.limb([(1, 1), (5, 1)], 2.6) | S.limb([(5, 1), (7, 1)], 1.2), M('#3a6a3a', gloss=1.0, top=6), 0.4, 0)])
    L['bottle2'] = _small(8, 3, [(lambda S: S.limb([(1, 1), (5, 1)], 2.6) | S.limb([(5, 1), (7, 1)], 1.2), M('#7a4a1e', gloss=1.0, top=6), 0.4, 0)])
    L['cup'] = _small(5, 4, [(lambda S: S.poly([(0, 0), (4, 1), (4, 3), (0, 3)]), M('#e8e0d0', top=5), 0.4, 0)],
                      lambda a: _put(a, 2, 1, '#c83a3a'))
    L['sack'] = _small(7, 5, [(lambda S: S.ell(3.5, 2.8, 3.5, 2.4), M('#6a5034', top=5), 0.6, 0)],
                       lambda a: _put(a, 3, 1, '#4a3420'))
    L['bag'] = _small(10, 7, [(lambda S: S.ell(5, 4, 5, 3.2) | S.ell(4, 1.8, 1.4, 1.5), M('#2a2a32', gloss=0.8, top=6), 0.8, 0)])
    L['tyre'] = _small(9, 9, [(lambda S: S.ell(4.5, 4.5, 4.5, 4.5) & ~S.ell(4.5, 4.5, 2, 2), M('#2a2630', top=4), 0.7, 0)])
    # the bigger flat pieces a clump forms around
    L['plank'] = _small(17, 4, [(lambda S: S.poly([(0, 1), (16, 0), (16, 2), (0, 3)]), M('#6a4a30', tex=0.12, top=5), 0.4, 0.05)],
                        lambda a: (_put(a, 4, 1, '#c8c0b8'), _put(a, 12, 1, '#3a2418')))
    L['board'] = _small(12, 5, [(lambda S: S.poly([(0, 3), (3, 0), (11, 1), (9, 4), (5, 3)]), M('#5a4232', tex=0.12, top=5), 0.4, 0.05)])
    L['box'] = _small(13, 4, [(lambda S: S.poly([(0, 1), (12, 0), (12, 3), (1, 3)]), M('#8a6a44', top=5), 0.3, 0.1)],
                      lambda a: [(_put(a, x, 1, '#5a4228')) for x in (5, 6, 7)])
    L['sheet'] = _small(15, 4, [(lambda S: S.poly([(0, 2), (4, 0), (14, 1), (12, 3)]), M('#e0d8c4', top=5), 0.3, 0.15)],
                        lambda a: [(_put(a, x, 1, '#4a4448')) for x in (5, 6, 8, 9, 10)] + [(_put(a, x, 2, '#7a7270')) for x in (6, 7, 9)])
    L['tin'] = _small(14, 4, [(lambda S: S.poly([(0, 2), (2, 0), (13, 1), (12, 3)]), M('#5a5a66', gloss=0.6, top=6), 0.3, 0.05)],
                      lambda a: [(_put(a, x, 1, '#3a3a44')) for x in (3, 6, 9, 12)] + [(_put(a, x, 2, '#7a4a2e')) for x in (4, 5)])
    L['leaves'] = _small(9, 3, [(lambda S: S.ell(4.5, 1.6, 4.5, 1.5), M('#4a3a22', tex=0.2, top=4), 0.5, 0)],
                         lambda a: (_put(a, 2, 1, '#7a5a2a'), _put(a, 6, 1, '#6a4a22'), _put(a, 4, 0, '#8a6a32')))
    L.update(cans()); L.update(papers()); L.update(bricks())
    return L


def glints(a, x, y, rng, n=4):
    """broken glass: a few bright pixels that catch the lamps"""
    for _ in range(n):
        _put(a, x + int(rng.integers(-5, 6)), y + int(rng.integers(-1, 2)), '#d8eef8' if rng.random() < .6 else '#7a9aaa')


def heap(seed, w=22, h=9, kind='rubble'):
    """a pile against the wall: rubble (bricks, plaster, a beam end) or rubbish (bags, a box, a tyre)"""
    rng = np.random.default_rng(seed)
    S = Sprite(w, h + 1)
    base = S.poly([(0, h), (3, h - 3), (int(w * .35), 1), (int(w * .6), 0), (w - 4, h - 4), (w, h)])
    if kind == 'rubble':
        S.part(base, M('#4a3e44', tex=0.15, top=5), bulge=1.0, group=1)
        for _ in range(7):
            cx, cy = rng.uniform(3, w - 3), rng.uniform(2, h - 1)
            m = S.poly([(cx - 2.5, cy + 1), (cx - 1, cy - 1.5), (cx + 2.5, cy - .5), (cx + 1.5, cy + 1.5)]) & base
            S.part(m, [BRICK_M, STONE_M, PLAST_M][int(rng.integers(0, 3))], bulge=0.4, lift=0.1, group=2 + _)
        S.part(S.limb([(w * .5, 2), (w * .9, h - 5)], 2), M('#5a3a24', tex=0.1, top=5), bulge=0.3, group=20)
    else:
        S.part(S.ell(w * .3, h * .55, w * .3, h * .45), M('#2a2a32', gloss=0.8, top=6), bulge=0.9, group=1)
        S.part(S.ell(w * .62, h * .5, w * .26, h * .5), M('#3a3a42', gloss=0.8, top=6), bulge=0.9, group=2)
        S.part(S.rect(w * .7, h * .35, w * .3, h * .65), M('#8a6a44', top=5), bulge=0.4, group=3)
    S.finish(soft=True)
    a = np.array(S.img())
    if kind != 'rubble':
        _put(a, int(w * .25), 2, '#9a9aa8'); _put(a, int(w * .58), 1, '#9a9aa8')
    return Image.fromarray(a)


# ---------------------------------------------------------------- litter you can name at a glance (こあ2 2026-12-13
# "見た目でもっとゴミだとわかる方が良い。空き缶とか、積み重なってる書類、レンガ"): drawn by hand pixel by pixel,
# a touch larger than life the way the style exaggerates props, edged in their own dark tones (no black ink).
def _grid(rows, pal):
    h, w = len(rows), max(len(r) for r in rows)
    a = np.zeros((h, w, 4), np.uint8)
    for y, r in enumerate(rows):
        for x, ch in enumerate(r):
            if ch in pal:
                a[y, x] = hx(pal[ch])
    return Image.fromarray(a)


CAN_LABEL = {'red': ('#a8302c', '#e06a54', '#6a1c1c'), 'grn': ('#2e6a40', '#5aa86a', '#1a3a26'),
             'blu': ('#2e4a8a', '#5a7ac8', '#1a2a50'), 'yel': ('#b08a2a', '#e8c860', '#6a5018')}


def cans():
    """empty cans: standing (the lit rim of the top and its ring-pull), lying on their side, stamped flat"""
    out = {}
    for name, (r, R, k) in CAN_LABEL.items():
        pal = {'d': '#4a4a56', 'm': '#8a8c98', 'l': '#d8dce8', 't': '#b8bcc8', 'r': r, 'R': R, 'k': k}
        out['can_up_' + name] = _grid([
            '.dmd.',
            'dtltd',
            'mdddm',
            'lRrrk',
            'lRlrk',
            'lRrrk',
            'mmmmd',
            '.ddd.'], pal)
        out['can_side_' + name] = _grid([
            '.mmmmmmd.',
            'lRRRRRrdt',
            'lRlRrrrdl',
            'mrrrrrkdm',
            '.dddddd..'], pal)
        out['can_crush_' + name] = _grid([
            '..lmd..',
            '.lRrdm.',
            'lRrkrrd',
            'mrd.dkd',
            '.dd..d.'], pal)
    return out


def papers():
    """a stack of office files tied with string, a bundle of newspapers, a fanned spill of sheets"""
    out = {}
    pal = {'w': '#e0d8c4', 'W': '#f0ead8', 'g': '#8a8478', 'c': '#a89e88', 'y': '#c8b88a', 'Y': '#b0a070',
           's': '#7a5a3a', 'd': '#5a5248', 'b': '#7a8aa8', 'm': '#c85a4a'}
    out['files'] = _grid([
        '...WWWWWWWWW....',
        '..Wwggwgggwwc...',
        '..WwwwwswwwwwW..',
        '.cyyyyysyyyyyY..',
        '..bbbbbsbbbbbbd.',
        '.WwwwwwswwwwwwW.',
        'ccccccc.ccccccc.',
        '.Wwwmwwswwwwwwc.',
        '.dddddddddddddd.'], pal)
    out['bundle'] = _grid([
        '..wWWWWWWWWWw.',
        '.wggwgggwggwwc',
        '.wwwwwswwwwwwc',
        'cwgggwsggwgwc.',
        'cwwwwwswwwwwc.',
        '.cccccsccccccc',
        '.ddddddddddddd'], pal)
    out['spill'] = _grid([
        '......WWWW.......',
        '..WWWwggwwW..ww..',
        '.Wwgwwwwwc..wggwc',
        'cyyyyYwwwWWwwwwc.',
        '.dddcwgwgwwwcdd..',
        '.....ddddddd.....'], pal)
    return out


def bricks():
    """a toppled heap of loose bricks, and a couple of single and broken ones"""
    out = {}
    L, B, D, Mo = '#b0604a', '#8a4232', '#5e2a22', '#6a5a58'
    def pile(spots, w, h, seed):
        a = np.zeros((h, w, 4), np.uint8)
        rng = np.random.default_rng(seed)
        for (x, y, bw) in spots:                      # each brick: a lit top, the face, a dark underside and end
            for i in range(bw):
                for j, col in enumerate((L, B, B, D)):
                    X, Y = x + i, y + j
                    if 0 <= X < w and 0 <= Y < h:
                        a[Y, X] = hx(col if i < bw - 1 else (D if j else B))
            if 0 <= y + 1 < h and x + bw // 2 < w:
                a[y + 1, x + bw // 2] = hx(L) if rng.random() < .5 else hx(D)     # a chip in the face
        for _ in range(int(w * .4)):                  # crumbs of mortar and brick round the foot
            X = int(rng.integers(0, w)); a[h - 1, X] = hx(Mo if rng.random() < .5 else D)
        return Image.fromarray(a)
    out['brickpile'] = pile([(1, 7, 6), (7, 7, 6), (13, 7, 5), (4, 4, 6), (10, 4, 6), (7, 1, 6), (15, 4, 3)], 19, 12, 3)
    out['brickpile2'] = pile([(0, 5, 6), (6, 5, 6), (3, 2, 6), (10, 3, 5)], 16, 10, 5)
    out['brickhalf'] = pile([(0, 0, 4)], 5, 5, 7)
    out['brick1'] = pile([(0, 0, 6)], 7, 5, 9)
    return out


# ---------------------------------------------------------------- big rubble (こあ2 2026-12-13 "瓦礫…大きめに書いても良い"
# with a reference for the style only): slabs of broken concrete and brickwork half a man high, tipped against the
# wall, each face lit flat and hard (top bright, front mid, the far side dark), rebar bent out of the snapped edges,
# chips and dust round the foot. Kept in the street's own colour band so it sits back; never on the walking line.
CONC = M('#7a6e6c', tex=0.12, top=5)
CONC2 = M('#665a5e', tex=0.12, top=5)
BRKW = M('#6e3e36', tex=0.14, top=5)


def _slab(S, rng, x, base, w, h, lean, mat, grp):
    """one broken plate tipped against the pile: a jagged top edge, its thickness showing as a lit band along the
    top (and a dark end), the face lit by how far it leans back toward the sky, a crack or two"""
    n = int(rng.integers(3, 6))
    top = []
    for k in range(n + 1):
        tx = x + lean + w * k / n + rng.uniform(-1.5, 1.5)
        ty = base - h + (0 if 0 < k < n else rng.uniform(1, 4)) + rng.uniform(-2.5, 2.5)
        top.append((tx, ty))
    face = [(x, base)] + top + [(x + w, base)]
    th = int(rng.integers(3, 5))
    back = [(px + th, py - th * .7) for (px, py) in face]
    S.part(S.poly(back), mat, flat=True, lift=0.62, group=grp)                  # the snapped top edge, lit
    S.part(S.poly([back[-2], back[-1], face[-1], face[-2]]), mat, flat=True, lift=-0.5, group=grp)   # its end, dark
    fm = S.poly(face)
    S.part(fm, mat, flat=True, lift=0.1 - 0.06 * lean, group=grp)  # leaning back catches more light
    if mat is BRKW:                                              # brick courses on a chunk of wall
        for yy in range(int(base - h) + 3, int(base), 3):
            S.tones(fm & S.rect(0, yy, S.w, 1), -1)
    for _ in range(int(rng.integers(1, 3))):                    # cracks running down the face
        k = int(rng.integers(1, n)); cx, cy = top[k][0], top[k][1] + 2
        pts = [(cx, cy)]
        for _ in range(int(rng.integers(2, 5))):
            cx += rng.uniform(-2, 2) - lean * .2; cy += rng.uniform(2, 4); pts.append((cx, cy))
        S.crease(pts)
    return (int(top[-1][0] + th), int(top[-1][1]))              # where the rebar sticks out


def _rubble_detail(a, op, pid, rng):
    """the hand on the concrete (こあ2 2026-12-13 "陰影というか書き込み。ディテール感を増やす方向"): aggregate grain,
    pits with a lit lip, hairline cracks, chips knocked off the edges, soot and water streaks running down from the
    top, the layered section on the snapped edges, grit and dust round the foot. Every mark is a step of the pixel's
    own colour, lighter or darker, so the pile gains information without gaining ink."""
    H, W = op.shape
    rgb = a[..., :3].astype(np.int16)
    def tint(y, x, k):              # k>0 lighter, k<0 darker, in steps of the pixel's own colour
        c = rgb[y, x]
        c2 = c + (np.array([255, 240, 225]) - c) * k if k > 0 else c * (1 + k)
        a[y, x, :3] = np.clip(c2, 0, 255).astype(np.uint8)
    inside = op.copy()
    inside[1:] &= op[:-1]; inside[:-1] &= op[1:]; inside[:, 1:] &= op[:, :-1]; inside[:, :-1] &= op[:, 1:]
    ys, xs = np.nonzero(inside)
    if len(ys) == 0:
        return
    lum = rgb.sum(2)
    # aggregate stones set in the concrete: 2x2 or 2x1 clusters, lit top-left, shadowed bottom-right
    for i in rng.choice(len(ys), max(2, len(ys) // 22), replace=False):
        y, x = ys[i], xs[i]
        if y + 1 < H and x + 1 < W and inside[y + 1, x + 1] and inside[y, x + 1] and inside[y + 1, x]:
            tint(y, x, .28); tint(y, x + 1, .12)
            if rng.random() < .6:
                tint(y + 1, x, -.1); tint(y + 1, x + 1, -.32)
    # a sparse grain between them
    for i in rng.choice(len(ys), int(len(ys) * .05), replace=False):
        tint(ys[i], xs[i], .16 if rng.random() < .4 else -.22)
    # pits: a dark hole with a lit lower-right lip
    for i in rng.choice(len(ys), max(1, len(ys) // 70), replace=False):
        y, x = ys[i], xs[i]
        if y + 1 < H and x + 1 < W and inside[y + 1, x + 1]:
            tint(y, x, -.5); tint(y + 1, x + 1, .3)
    # cracks: long, wandering, branching, a dark line with a lit edge beside it
    def crack(y, x, n, depth=0):
        for k in range(n):
            if not (0 <= y < H - 1 and 0 <= x < W - 1) or not inside[y, x]:
                return
            tint(y, x, -.5)
            if inside[y, x + 1]:
                tint(y, x + 1, .2)
            if depth == 0 and k == n // 2 and rng.random() < .7:
                crack(y + 1, x + int(rng.choice([-2, 2])), n // 2, 1)
            y += 1; x += int(rng.choice([-1, 0, 0, 1]))
    for _ in range(max(3, len(ys) // 90)):
        i = rng.integers(0, len(ys))
        crack(ys[i], xs[i], int(rng.integers(5, 11)))
    # broken bricks: in a brick piece, the perpends between bricks, and a missing one here and there
    red = inside & (rgb[..., 0] > rgb[..., 2] * 1.25)
    if red.any():
        for y in range(H):
            off = 0 if (y // 3) % 2 else 3
            for x in range(off, W, 6):
                if red[y, x] and y % 3 != 0:
                    tint(y, x, -.35)
        rys, rxs = np.nonzero(red)
        for i in rng.choice(len(rys), max(1, len(rys) // 120), replace=False):
            y0, x0 = rys[i] - rys[i] % 3 + 1, rxs[i]
            for yy in (y0, y0 + 1):
                for xx in range(x0, x0 + 4):
                    if 0 <= yy < H and 0 <= xx < W and red[yy, xx]:
                        tint(yy, xx, -.55 if yy == y0 else -.4)
    # soot and rain streaks down from the upper edges of each piece
    top_edge = op & ~np.roll(op, 1, 0)
    ty, tx = np.nonzero(top_edge)
    for i in rng.choice(len(ty), max(1, len(ty) // 6), replace=False):
        y, x = ty[i] + 1, tx[i]
        L = int(rng.integers(2, 7))
        for k in range(L):
            if y + k < H and inside[y + k, x] and pid[y + k, x] == pid[ty[i], x]:
                tint(y + k, x, -.16 - .04 * (k == 0))
    # the snapped section along the lit top band: a layered line of grit
    bright = inside & (lum > np.percentile(lum[inside], 82))
    by, bx = np.nonzero(bright)
    for i in rng.choice(len(by), max(1, len(by) // 4), replace=False):
        y, x = by[i], bx[i]
        tint(y, x, -.22 if (x + y) % 3 == 0 else .12)
    # chips knocked out of the silhouette: a notch, and the fresh face inside it lit
    edge = op & ~inside
    ey, ex = np.nonzero(edge)
    for i in rng.choice(len(ey), max(1, len(ey) // 30), replace=False):
        y, x = ey[i], ex[i]
        for dy in range(2):
            for dx in range(int(rng.integers(1, 3))):
                if 0 <= y + dy < H and 0 <= x + dx < W:
                    a[y + dy, x + dx, 3] = 0 if dy == 0 else a[y + dy, x + dx, 3]
        if y + 1 < H and x + 1 < W and op[y + 1, x + 1]:
            tint(y + 1, x + 1, .3)
    # grit and dust at the foot of the pile
    for _ in range(W // 2):
        x = int(rng.integers(0, W)); y = H - 1 - int(rng.integers(0, 2))
        if a[y, x, 3] == 0 or rng.random() < .5:
            a[y, x] = (110, 96, 96, 255) if rng.random() < .5 else (62, 50, 56, 255)


def rubble(seed, w=40, h=20):
    """a pile of big broken slabs, h tall (about half a man), w wide"""
    rng = np.random.default_rng(seed)
    S = Sprite(w + 5, h + 2)
    n = 2 if w < 36 else 3
    ends = []
    order = list(range(n)); rng.shuffle(order)
    for i in order:                                   # the plates, each tipped its own way, overlapping
        sw = w / n + rng.uniform(2, 9)
        sh = h * rng.uniform(.6, 1.0)
        lean = int(rng.integers(-7, 8))
        x0 = int(1 + i * (w - sw - 6) / max(1, n - 1)) if n > 1 else 2
        mat = [CONC, CONC2, BRKW][int(rng.integers(0, 3))] if i != n // 2 else CONC
        ends.append(_slab(S, rng, x0, h + 1, int(sw), sh, lean, mat, 10 + i))
    fw = int(w * .5); fx = int(rng.integers(0, w - fw))     # a low broken piece lying in front
    _slab(S, rng, fx, h + 1, fw, 6, int(rng.integers(-3, 4)), CONC2, 20)
    # chunks and dust round the foot
    for k in range(7):
        cx, cy = rng.uniform(1, w - 2), h + rng.uniform(-1, 1.5)
        m = S.poly([(cx - 2, cy + 1), (cx - .5, cy - 1.8), (cx + 2, cy - .6), (cx + 1.2, cy + 1)])
        S.part(m, [CONC, BRKW, CONC2][k % 3], bulge=0.3, lift=0.1, group=30 + k)
    # no ink (こあ2 2026-12-13 "瓦礫、縁取りなしで陰影はしっかりで"): the forms come from the light alone —
    # each piece throws its shadow down-right onto the pieces behind it, and the pile onto the wall
    from kit import shift
    pid = S.pid
    cast = S.drawn() & ((shift(pid, 2, 1) > pid) | (shift(pid, 1, 2) > pid) | (shift(pid, 3, 1) > pid))
    S.tones(cast, -2)
    S.finish(outline=False, inner=False)
    a = np.array(S.img())
    op = a[..., 3] > 0
    wall = ~op & (shift(op, 3, 1) | shift(op, 2, 0) | shift(op, 4, 2))
    a[wall] = (18, 10, 26, 120)
    _rubble_detail(a, op & (S.pid > 0), S.pid, rng)
    rebar = hx('#3a2a26'); rust = hx('#7a4a30')
    for (ex, ey) in ends[:2]:                                    # rebar bent out of the snapped edges
        x, y = ex - 4, ey + 2
        for k in range(int(rng.integers(4, 8))):
            x += 1; y -= (1 if k % 2 == 0 else 0)
            if 0 <= y < a.shape[0] and 0 <= x < a.shape[1]:
                a[y, x] = rebar if k % 3 else rust
        x, y = ex - 6, ey + 4
        for k in range(int(rng.integers(3, 6))):
            y -= 1; x += (1 if k % 2 else 0)
            if 0 <= y < a.shape[0] and 0 <= x < a.shape[1]:
                a[y, x] = rebar
    return Image.fromarray(a)
