"""BORROWED TIME — the title logo and the pieces of the screens around the play (spec §Screens):
the logo, the old squad photo (Rook and the five who shot him; CROW's face is the only one you can make out),
the big pocket watch (the mode select dial, the GAME OVER close-up), its winding key, and the ravens of CONTINUE?."""
import math
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from kit import Sprite, M, Ramp, hx, mix
import bg
from boss import CROW_HEAD, CPAL

FONT = bg.FONT


def _outline(m, r=1):
    o = m.copy()
    for dy in range(-r, r + 1):
        for dx in range(-r, r + 1):
            o |= np.roll(np.roll(m, dy, 0), dx, 1)
    return o


def logo():
    """BORROWED in cream over TIME in big red, a pocket watch behind; 240 × 92"""
    W, H = 248, 96
    c = bg.C(W, H)
    # the watch behind TIME
    cx, cy, r = 196, 56, 30
    c.mask(c.ell(cx, cy, r + 4, r + 4), '#1a0e10'); c.mask(c.ell(cx, cy, r + 2, r + 2), '#a07828'); c.mask(c.ell(cx - 1, cy - 1, r + 1, r + 1) & ~c.ell(cx + 1, cy + 1, r, r), '#e8c860')
    c.mask(c.ell(cx, cy, r - 1, r - 1), '#e8e0c8'); c.mask(c.ell(cx + 2, cy + 2, r - 3, r - 3) & ~c.ell(cx - 2, cy - 2, r - 3, r - 3), '#c8bca0')
    for k in range(12):
        a = k * math.pi / 6
        c.rect(cx + math.cos(a) * (r - 5) - (1 if k % 3 == 0 else 0), cy + math.sin(a) * (r - 5) - (1 if k % 3 == 0 else 0), 2 if k % 3 == 0 else 1, 2 if k % 3 == 0 else 1, '#3a2a1a')
    c.line([(cx, cy), (cx, cy - r + 7)], '#1a1010', 2); c.line([(cx, cy), (cx + 12, cy - 10)], '#c02232', 1)
    c.rect(cx - 3, cy - r - 9, 6, 6, '#a07828'); c.rect(cx - 2, cy - r - 9, 4, 2, '#e8c860')
    c.mask(c.ell(cx, cy - r - 12, 5, 4) & ~c.ell(cx, cy - r - 12, 3, 2), '#a07828')
    # the words
    def word(s, x, y, size, fill, hi, shade, sh):
        im = Image.new('L', (W, H)); d = ImageDraw.Draw(im); d.fontmode = '1'
        d.text((x, y), s, font=ImageFont.truetype(FONT, size), fill=255)
        m = np.array(im) > 127
        out = _outline(m, 2)
        shadow = np.roll(np.roll(out, sh, 0), sh, 1)
        c.mask(shadow & ~out, '#3a0810')
        c.mask(out & ~m, '#140608')
        c.mask(m, fill)
        ys = np.nonzero(m)[0]
        if len(ys):
            y0, y1 = ys.min(), ys.max()
            c.mask(m & (c.yy < y0 + (y1 - y0) * 0.35), hi)
            c.mask(m & (c.yy > y0 + (y1 - y0) * 0.72), shade)
        return m
    word('BORROWED', 8, 2, 26, '#f0e4c8', '#fff8e8', '#c8b088', 2)
    m = word('TIME', 12, 30, 52, '#d8283a', '#ff6a5a', '#8a1424', 3)
    # rain streaks across the red (a cut of light)
    c.mask(m & ((c.xx + c.yy) % 11 == 0), '#ff8a7a')
    return c.img()


def photo():
    """the squad photo, 132 × 84: sepia, a white border, Rook at the left (torn edge), the five in hats, CROW in the middle"""
    W, H = 132, 84
    c = bg.C(W, H)
    c.rect(0, 0, W, H, '#e8e0cc'); c.rect(1, 1, W - 2, H - 2, '#f4ecd8')
    c.rect(5, 5, W - 10, H - 18, '#7a6448')
    for y in range(5, H - 13):
        c.rect(5, y, W - 10, 1, mix('#5a4834', '#9a8462', (y - 5) / (H - 18)))
    # a brick wall behind them
    for y in range(8, 50, 4):
        for x in range(5 + (y // 4 % 2) * 4, W - 5, 8):
            c.rect(x, y, 7, 3, '#806a4e')
    rng = np.random.default_rng(4)
    figs = [  # x, height, hat, width
        (20, 50, 'fedora', 15), (40, 54, 'bowler', 20), (62, 56, 'crow', 15), (82, 50, 'cloche', 13), (100, 58, 'top', 13), (116, 46, 'cap', 13)]
    for i, (x, hgt, hat, w) in enumerate(figs):
        base = H - 13
        top = base - hgt
        col = '#2a2018' if i else '#3a3024'
        c.mask(c.poly([(x - w // 2, base), (x - w // 2 + 2, top + 16), (x + w // 2 - 2, top + 16), (x + w // 2, base)]), col)
        c.mask(c.ell(x, top + 10, 5, 6), '#4a3a2a' if hat != 'crow' else '#b08a6a')
        if hat == 'fedora':
            c.rect(x - 7, top + 4, 14, 2, col); c.rect(x - 4, top, 8, 4, col)
        elif hat == 'bowler':
            c.rect(x - 7, top + 4, 14, 2, col); c.mask(c.ell(x, top + 3, 5, 4), col)
        elif hat == 'cloche':
            c.mask(c.ell(x, top + 6, 6, 5) & (c.yy < top + 8), col)
        elif hat == 'top':
            c.rect(x - 6, top + 4, 12, 2, col); c.rect(x - 4, top - 6, 8, 10, col)
        elif hat == 'cap':
            c.rect(x - 5, top + 2, 10, 4, col); c.rect(x - 7, top + 5, 6, 1, col)
        if hat == 'crow':
            # the only face you can make out — the swept-back hair and round red lenses, a thin smile
            a = c.a
            for j, row in enumerate(CROW_HEAD[:13]):
                for k, ch in enumerate(row):
                    if ch in CPAL:
                        col2 = CPAL[ch]
                        r_, g_, b_, _ = hx(col2)
                        lum = int(0.3 * r_ + 0.59 * g_ + 0.11 * b_)
                        tone = mix('#1a140e', '#f0e0c0', lum / 255)
                        if ch in 'GH':
                            tone = '#c02a2a' if ch == 'G' else '#ff5a4a'
                        c.px(x - 8 + k, top + j - 1, tone)
    # Rook at the left, half torn off: his white hair and the scarf
    c.mask(c.poly([(5, 5), (13, 5), (11, 20), (14, 34), (9, 52), (12, 71), (5, 71)]), '#5a4834')
    c.rect(5, 18, 6, 4, '#e8e0d0'); c.rect(5, 26, 7, 3, '#a03028')
    # the torn edge
    for y in range(5, 72, 2):
        c.rect(12 + (y * 7 % 5) - 2, y, 2, 2, '#f4ecd8')
    # grain and a fold
    for _ in range(140):
        x, y = int(rng.integers(5, W - 5)), int(rng.integers(5, H - 13))
        c.px(x, y, '#a08a68' if rng.random() < .5 else '#4a3a2a')
    c.rect(66, 5, 1, H - 18, '#c8b898')
    # a caption pencilled on the border
    c.text("THE ASH AVE BOYS  '49", W // 2, H - 11, 8, '#5a4a3a', anchor='ma')
    return c.img()


def watch_big():
    """the big pocket watch: 104 × 124 (face 96 round), crown and bow on top; anchor = the centre"""
    W, H = 108, 128
    c = bg.C(W, H)
    cx, cy, r = 54, 74, 48
    c.mask(c.ell(cx, cy - r - 14, 9, 8) & ~c.ell(cx, cy - r - 14, 6, 5), '#8a6420')
    c.mask(c.ell(cx - 1, cy - r - 15, 8, 7) & ~c.ell(cx, cy - r - 14, 6, 5) & (c.yy < cy - r - 16), '#e8c860')
    c.rect(cx - 5, cy - r - 8, 10, 8, '#8a6420'); c.rect(cx - 4, cy - r - 8, 8, 3, '#e8c860')
    for x in range(cx - 4, cx + 5, 2):
        c.rect(x, cy - r - 8, 1, 8, '#5a3c10')
    c.mask(c.ell(cx, cy, r + 4, r + 4), '#2a1808')
    c.mask(c.ell(cx, cy, r + 3, r + 3), '#8a6420')
    c.mask(c.ell(cx - 1, cy - 1, r + 2, r + 2) & ~c.ell(cx + 2, cy + 2, r + 1, r + 1), '#e8c860')
    c.mask(c.ell(cx + 1, cy + 1, r + 2, r + 2) & ~c.ell(cx - 2, cy - 2, r + 1, r + 1), '#5a3c10')
    c.mask(c.ell(cx, cy, r, r), '#3a2410')
    c.mask(c.ell(cx, cy, r - 2, r - 2), '#ece4cc')
    c.mask(c.ell(cx + 3, cy + 3, r - 4, r - 4) & ~c.ell(cx - 3, cy - 3, r - 4, r - 4), '#cfc4a6')
    c.mask(c.ell(cx, cy, r - 12, r - 12) & ~c.ell(cx, cy, r - 13, r - 13), '#b8ac90')
    for k in range(60):
        a = k * math.pi / 30
        rr = r - 6
        if k % 5:
            c.px(cx + math.cos(a) * rr, cy + math.sin(a) * rr, '#7a6a52')
    nums = ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI']
    for k in range(12):
        a = k * math.pi / 6 - math.pi / 2
        x, y = cx + math.cos(a) * (r - 7), cy + math.sin(a) * (r - 7)
        c.rect(x - 1, y - 1, 3, 3, '#2a1a10')
    # the small seconds dial
    c.mask(c.ell(cx, cy + 22, 9, 9) & ~c.ell(cx, cy + 22, 8, 8), '#8a7a62')
    # a hot glint on the glass (upper left)
    c.mask(c.poly([(cx - 34, cy - 18), (cx - 26, cy - 32), (cx - 22, cy - 30), (cx - 30, cy - 15)]), '#fffaf0')
    c.mask(c.poly([(cx - 20, cy - 36), (cx - 14, cy - 40), (cx - 12, cy - 38), (cx - 18, cy - 34)]), '#fffaf0')
    return c.img(), (cx, cy)


def crack():
    """a crack across the watch glass (GAME OVER)"""
    c = bg.C(96, 96)
    pts = [(10, 30), (30, 38), (44, 46), (58, 44), (74, 58), (90, 64)]
    c.line(pts, '#2a2a30'); c.line([(44, 46), (40, 66), (46, 84)], '#2a2a30'); c.line([(58, 44), (64, 20), (60, 6)], '#2a2a30')
    c.line([(p[0] + 1, p[1] - 1) for p in pts], '#ffffff')
    return c.img()


def raven(k):
    """a raven: 0 standing, 1 head down, 2/3 flapping; 14 × 12, facing left"""
    rows = {
        0: ["......OO......", ".....OOOO.....", "....OwOOO.....", "..OOOOOOO.....", "....OOOOOO....", "....OOOOOOO...", "....OOOOOOOO..",
            ".....OOOOOOOO.", "......OOOOO.OO", "......O..O....", ".....OO.OO....", ".............."],
        1: ["..............", "..............", "..............", "....OOOOO.....", "..OOwOOOOO....", "OOOOOOOOOOO...", "....OOOOOOOO..",
            ".....OOOOOOOO.", "......OOOOO.OO", "......O..O....", ".....OO.OO....", ".............."],
        2: ["OO..........OO", ".OO........OO.", "..OOO....OOO..", "...OOOOOOOO...", "..OOwOOOOO....", "OOOOOOOOOO....", "....OOOOOOO...",
            ".....OOOOOOO..", "......OOOO.OO.", "..............", "..............", ".............."],
        3: ["..............", "..............", "..............", ".....OOOO.....", "..OOwOOOOO....", "OOOOOOOOOOO...", "...OOOOOOOOO..",
            "..OOOOOOOOOOO.", ".OO..OOOO..OOO", "OO..........OO", "..............", ".............."],
    }[k]
    a = np.zeros((12, 14, 4), np.uint8)
    for j, r in enumerate(rows):
        for i, ch in enumerate(r):
            if ch == 'O':
                a[j, i] = hx('#141018' if (i + j) % 5 else '#2a2436')
            elif ch == 'w':
                a[j, i] = hx('#e8d8a0')
    # a blue sheen on the back
    for j in range(4, 8):
        for i in range(6, 12):
            if a[j, i, 3] and (i + j) % 3 == 0:
                a[j, i] = hx('#3a3a5a')
    return Image.fromarray(a)


def key():
    """the winding key (brass), 20 × 12, anchor at the shaft end"""
    S = Sprite(22, 14)
    brass = M('#c8a040', gloss=0.9, top=6)
    S.part(S.ell(6, 7, 5.5, 5.5), brass, bulge=0.7)
    S.part(S.ell(6, 7, 2, 2), Ramp(['#000000'] * 7), flat=True)
    S.part(S.rect(11, 5, 10, 4), brass, bulge=0.4)
    S.finish(); return S.img()


def build(add, meta):
    add('ui.logo', logo(), 124, 48)
    add('ui.photo', photo(), 66, 42)
    im, (cx, cy) = watch_big(); add('ui.watch', im, cx, cy)
    add('ui.crack', crack(), 48, 48)
    for k in range(4):
        add('ui.raven.%d' % k, raven(k), 7, 11)
    add('ui.key', key(), 20, 7)
    meta['ui.photo'] = {'crow': [62 - 66, 18 - 42], 'faces': [[20 - 66, 22 - 42], [40 - 66, 18 - 42], [62 - 66, 16 - 42], [82 - 66, 22 - 42], [100 - 66, 14 - 42], [116 - 66, 26 - 42]]}
