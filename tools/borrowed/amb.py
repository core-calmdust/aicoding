"""BORROWED TIME — the street's small life (spec §Art "life in the street", style doc §6: the background never stands
still). Hand-drawn, a pixel at a time, like the faces:
  a black alley cat (sits and swishes its tail on a bin or a sill; bolts when the shooting starts),
  the pawnbroker's three brass balls on their iron bracket (swing in the wind, swing hard when shot),
  people passing behind lit blinds (silhouettes, two kinds), a steam puff (4 sizes, soft-edged by dither),
  a drum fire (the gang warm their hands at it)."""
import math
import numpy as np
from PIL import Image
from kit import Sprite, M, hx, mix

CAT = {'O': '#120e16', 'o': '#2a2434', 'h': '#4a4060', 'y': '#e8d040', 'Y': '#fff6a0', 'p': '#c86a7a'}


def _rows(rows, pal):
    h = len(rows); w = max(len(r) for r in rows)
    a = np.zeros((h, w, 4), np.uint8)
    for j, r in enumerate(rows):
        for i, ch in enumerate(r):
            if ch in pal:
                a[j, i] = hx(pal[ch])
    return a


# the cat sits facing left; the tail is drawn over it per frame (a curl that sways)
CAT_SIT = [
    "..O..O..........",
    ".OhOOhO.........",
    ".OOOOOO.........",
    "OyYOOyYO........",   # eyes catch the lamp light
    ".OOOpOO.........",
    "..OOOO..........",
    "..OhOOO.........",
    ".OhOOOOO........",
    ".OhoOOOOO.......",
    ".OhoOOOOOO......",
    ".OhoOOOOOOO.....",
    "..OO.OO.OOO.....",
]
CAT_BLINK = {3: "OOOOOOOO........"}


def cat_sit(k):
    """k 0..5: the tail sways; frame 3 blinks. 16 × 12, anchor bottom-centre (8, 12)"""
    rows = list(CAT_SIT)
    if k == 3:
        rows[3] = CAT_BLINK[3]
    a = _rows(rows, CAT)
    # tail: from the rump (10, 10) out to the right and up, the tip flicking
    sw = math.sin(k / 6 * math.tau)
    pts = [(10, 10), (12, 10), (13.5, 9 - sw * 0.5), (14.5, 7.5 - sw), (14 + sw, 6 - sw * 1.4), (13 + sw * 1.6, 5 - sw)]
    for (x, y) in pts:
        xi, yi = int(round(x)), int(round(y))
        if 0 <= xi < 16 and 0 <= yi < 12:
            a[yi, xi] = hx(CAT['O'])
    xi, yi = int(round(pts[-1][0])), int(round(pts[-1][1]))
    if 0 <= xi < 16 and 0 <= yi < 12:
        a[yi, xi] = hx(CAT['o'])
    return Image.fromarray(a)


CAT_RUN = [
    [  # stretched
        "...O.O............",
        "..OhOhO...........",
        "OyOOOOOOOOOOOO..OO",
        ".OOpOhhhhoOOOOOOO.",
        "..OOOOOOOOOOOOO...",
        ".OO.........OO....",
        "OO...........OO...",
    ],
    [  # gathering
        "....O.O...........",
        "...OhOhO......OO..",
        ".OyOOOOOOOOOOOO...",
        "..OOpOhhhoOOOO....",
        "....OOOOOOOOO.....",
        "....OO.OOO........",
        "...OO...OO........",
    ],
    [  # bunched
        ".....O.O..........",
        "....OhOhO....O....",
        "..OyOOOOOOOOO.....",
        "...OOpOhhoOOO.....",
        ".....OOOOOOO......",
        "......OOOO........",
        "......O..O........",
    ],
    [  # pushing off
        "....O.O...........",
        "...OhOhO.......OO.",
        ".OyOOOOOOOOOOOOO..",
        "..OOpOhhhhoOOOO...",
        "...OOOOOOOOOOOO...",
        "..OO.......OOO....",
        ".O...........OO...",
    ],
]


def cat_run(k):
    """18 × 7 running left, anchor (9, 7)"""
    return Image.fromarray(_rows(CAT_RUN[k], CAT))


# ---- the pawnbroker's sign: an iron bracket off the wall, a chain, three brass balls
BRASS = M('#d0a038', gloss=1.0, top=6)
IRON = M('#2e2838', gloss=0.5, top=5)


def pawn_balls(ang):
    """the chain and the three balls swung by ang degrees about the pivot. 30 × 34, pivot (15, 2)"""
    S = Sprite(30, 34)
    a = math.radians(ang)
    px, py = 15, 2
    def R(u, v):        # u across, v down from the pivot, rotated
        return (px + u * math.cos(a) - v * math.sin(a), py + u * math.sin(a) + v * math.cos(a))
    S.part(S.limb([R(0, 0), R(0, 9)], 1.4), IRON, bulge=0.2, group=1)
    S.part(S.limb([R(-6, 9), R(6, 9)], 1.6), IRON, bulge=0.2, group=2)
    for k, (u, v) in enumerate(((-6, 13), (6, 13), (0, 22))):
        S.part(S.limb([R(u, 9), R(u, v - 4)], 1.0), IRON, bulge=0.1, group=3)
        cx, cy = R(u, v)
        S.part(S.ell(cx, cy, 4.4, 4.4), BRASS, bulge=1.6, group=10 + k)
    S.finish(soft=True)
    return S.img()


def pawn_bracket():
    """the iron arm the sign hangs from, with a scroll; 34 × 10, the pivot at (30, 8)"""
    S = Sprite(34, 12)
    S.part(S.rect(0, 2, 4, 8), IRON, bulge=0.4)
    S.part(S.limb([(3, 4), (31, 4)], 2.0), IRON, bulge=0.3)
    S.part(S.limb([(3, 9), (14, 5)], 1.4), IRON, bulge=0.2)
    S.part(S.ell(30, 6, 1.6, 2.4), IRON, bulge=0.2)
    S.finish(soft=True)
    return S.img()


# ---- silhouettes behind a lit blind (drawn in the game over the window, clipped to the glass)
SIL = {'O': '#2a1a1a', 'o': '#4a2e26'}
SIL_ROWS = {
    'man': ["...OOO....", "..OOOOO...", "OOOOOOOOO.", "..OOOOO...", "...OOO....", "..OOOOO...", ".OOOOOOO..", "OOOOOOOOO.",
            "OOOOOOOOOO", "OOOOOOOOOO", "OOOOOOOOOO", "OOOOOOOOOO", "OOOOOOOOOO", "OOOOOOOOOO"],     # a hat
    'woman': ["...ooo....", "..OOOOO...", ".OOOOOOO..", ".OOOOOOO..", "..OOOOOO..", "..OOOOO...", "..OOOOO...", ".OOOOOOO..",
              "OOOOOOOOO.", "OOOOOOOOOO", "OOOOOOOOOO", "OOOOOOOOOO", "OOOOOOOOOO", "OOOOOOOOOO"],   # hair up
}


def silhouette(kind):
    return Image.fromarray(_rows(SIL_ROWS[kind], SIL))


# ---- steam: a soft puff (bayer-dithered edge so it stays pixel art), 4 sizes
def steam(k):
    r = [4, 7, 10, 13][k]
    n = 2 * r + 4
    a = np.zeros((n, n, 4), np.uint8)
    yy, xx = np.mgrid[0:n, 0:n]
    c = n / 2 - 0.5
    rng = np.random.default_rng(40 + k)
    # three overlapping lobes
    d = np.full((n, n), 9.0)
    for (ox, oy, rr) in ((0, 0, r), (-r * 0.45, r * 0.25, r * 0.7), (r * 0.5, r * 0.2, r * 0.65)):
        d = np.minimum(d, np.hypot(xx - c - ox, yy - c - oy) / rr)
    bay = np.array([[0, 2], [3, 1]])[yy % 2, xx % 2] / 4.0
    core = d < 0.62
    edge = (d < 1.0) & ~core & (bay < (1.0 - d) * 2.6)
    top = (yy < c - r * 0.2)
    a[core] = hx('#c8c0d8'); a[core & top] = hx('#e8e2f0')
    a[edge] = hx('#9a90b0')
    a[..., 3] = np.where(a[..., 3] > 0, 210 - k * 34, 0)
    return Image.fromarray(a)


def build(add, meta):
    for k in range(6):
        add('a.cat.%d' % k, cat_sit(k), 8, 12)
    for k in range(4):
        add('a.catr.%d' % k, cat_run(k), 9, 7)
    for i, ang in enumerate((-16, -10, -5, 0, 5, 10, 16)):
        add('a.pawn.%d' % i, pawn_balls(ang), 15, 2)
    add('a.bracket', pawn_bracket(), 30, 6)
    for kind in SIL_ROWS:
        add('a.sil.' + kind, silhouette(kind), 5, 14)
    for k in range(4):
        im = steam(k)
        add('a.steam.%d' % k, im, im.width // 2, im.height // 2)
