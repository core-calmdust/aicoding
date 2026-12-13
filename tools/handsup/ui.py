"""HANDS UP! — title logo and screen props (the wanted poster for the stage card). The logo's letters come from
Bungee (SIL OFL, fonts/OFL-Bungee.txt), rendered without anti-aliasing and painted as pixel art."""
import os
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from pix import Layer, R, hx, shift
import nico

FONT = os.path.join(os.path.dirname(__file__), 'fonts', 'Bungee-Regular.ttf')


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
    L = Layer(250, 84)
    m1 = text_mask('HANDS', 30)
    m2 = text_mask('UP!', 40)
    paint_word(L, m1, 10, 8, ['#fff2b0', '#ffd23f', '#ffb020', '#f08a1a', '#d85a14'], '#3a1406', '#fff4dc', '#2a0c16')
    paint_word(L, m2, 128, 28, ['#bff8f0', '#5ee0d0', '#2cb4a8', '#1e8a86', '#146a70'], '#06242a', '#fff4dc', '#2a0c16')
    # the spring glove snatching the '!' (Nico's mark)
    sn, g = nico.snatch(22, True, 'grin')
    return L


def poster():
    """WANTED: Nico's face on a torn poster (the stage card)"""
    L = Layer(96, 120)
    L.put(L.poly([(2, 3), (94, 0), (95, 116), (60, 119), (40, 116), (1, 118)]), '#e8d4a8')
    L.put(L.poly([(2, 3), (94, 0), (94, 4), (2, 7)]), '#f6e8c8')
    yy, xx = L.yy, L.xx
    paper = L.a[..., 3] > 0
    L.put(paper & ((xx * 7 + yy * 13) % 31 == 0), '#c8b088')
    L.put(L.rect(8, 8, 80, 18), '#b8382a')
    m = text_mask('WANTED', 15)
    big = np.zeros((L.h, L.w), bool); big[9:9 + m.shape[0], 48 - m.shape[1] // 2:48 - m.shape[1] // 2 + m.shape[1]] = m
    L.put(big, '#fff4dc')
    L.put(L.rect(18, 30, 60, 52), '#c8b896')
    L.put(L.rect(20, 32, 56, 48), '#d8c8a4')
    L.outline_all('#3a2a2a')
    return L
