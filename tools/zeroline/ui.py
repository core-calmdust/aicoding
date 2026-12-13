"""ZERO LINE — the title logo. The logo's letters come from
Bungee (SIL OFL, fonts/OFL-Bungee.txt), rendered without anti-aliasing and painted as pixel art."""
import os
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from pix import Layer, R, hx, shift

FONT = os.path.join(os.path.dirname(__file__), '..', 'handsup', 'fonts', 'Bungee-Regular.ttf')   # SIL OFL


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


def paint_word(L, m, x, y, bands, ol1, ol2, shadow, italic=3):
    h, w = m.shape
    if italic:
        mm = np.zeros((h, w + h // italic + 1), bool)
        for j in range(h):
            off = (h - 1 - j) // italic; mm[j, off:off + w] = m[j]
        m = mm; h, w = m.shape
    big = np.zeros((L.h, L.w), bool); big[y:y + h, x:x + w] = m
    o1 = big.copy()
    for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1), (1, 1), (-1, -1), (1, -1), (-1, 1)):
        o1 |= shift(big, dx, dy)
    o2 = o1.copy()
    for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1), (2, 0), (-2, 0), (0, 2), (0, -2), (1, 1), (-1, -1), (1, -1), (-1, 1)):
        o2 |= shift(o1, dx, dy)
    sd = (shift(o2, 3, 4) | shift(o2, 2, 3) | shift(o2, 1, 2)) & ~o2
    L.put(sd, shadow); L.put(o2 & ~o1, ol2); L.put(o1 & ~big, ol1)
    n = len(bands)
    for i, col in enumerate(bands):
        y0 = y + int(i * h / n); y1 = y + int((i + 1) * h / n)
        L.put(big & L.rect(0, y0, L.w, y1 - y0), col)
    top = big & ~shift(big, 0, 1)
    L.put(shift(top, 0, 1) & big, '#ffffff')
    # a sheen stripe running diagonally
    yy, xx = L.yy, L.xx
    L.put(big & (((xx + yy) % 23) == 0), '#fffbe6')
    return big


def logo():
    """ZERO LINE: ZERO in ice-blue bands over LINE in orange, a gravity arrow pair between (the flip)"""
    L = Layer(260, 92)
    m1 = text_mask('ZERO', 40)
    m2 = text_mask('LINE', 40)
    paint_word(L, m1, 8, 6, ['#ffffff', '#cdeeff', '#8ad0ff', '#4aa0f0', '#2a6ad0', '#1a44a0'], '#04122e', '#e8f6ff', '#000818')
    # LINE hangs upside-down-ready: it is painted with the bands reversed (lit from below), the flip in the name
    paint_word(L, m2, 118, 44, ['#a83a10', '#e05a14', '#ff8a1e', '#ffb050', '#ffe0a0', '#fff6e0'], '#2a0c04', '#fff4dc', '#000818')
    return L
