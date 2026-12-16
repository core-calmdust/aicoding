# PETTANTAN! (Famicom): the throne's 10 s clock (こあ 2026-12-16「契約書を破るかどうか → 10秒の時限制に」), one 1 KB
# sprite bank (CHR_CLOCK, R4 while the throne's choice is up; src/screens.s ec_clock). The arcade's clock
# (bitbox/js/modesel.js clock: a bevelled box, TIME, the seconds at 2x, the bar running down) cut into 8x16 sprites
# that never put more than 6 on a line: the box's black is the picture's blank tile (the cells under it are blanked),
# its dark outline and lower edge (BB '1', black on the Famicom) are left out. Box x, y = 216, 12 (37 x 30).
#   pairs 0-4   the top: the light edge (colour 1), the left edge and TIME (colour 2), drawn at (x + 8c, y - 5)
#   pair  5     the left edge below it, 16 lines (drawn twice: y + 11 and y + 14)
#   pairs 6-8   the bar on line 0 (colour 3): 8, 4 and 1 dots wide
#   pairs 9-28  the digits at 2x (colour 3), 0-9: the left 8 dots then the right 6
# Colours: 1 the light edge, 2 TIME, 3 the digits / the bar; the palettes (screens.s) make 2 and 3 red over the last 5 s.
import json, os
HERE = os.path.dirname(os.path.abspath(__file__))
FONT = json.load(open(os.path.join(HERE, 'font7.json')))
BW, BH = 37, 30


def pair(px):   # px: 16 rows of 8 values -> the two tiles of an 8x16 sprite
    out = bytearray()
    for half in (0, 1):
        lo = bytearray(8); hi = bytearray(8)
        for y in range(8):
            for x in range(8):
                v = px[half * 8 + y][x]
                if v & 1: lo[y] |= 0x80 >> x
                if v & 2: hi[y] |= 0x80 >> x
        out += lo + hi
    return out


def blank(): return [[0] * 8 for _ in range(16)]


def glyph(ch, img, x0, y0, s, c):
    f = FONT[ch]
    for r in range(7):
        for q in range(7):
            if f[r * 7 + q] == '#':
                for dy in range(s):
                    for dx in range(s):
                        X, Y = x0 + q * s + dx, y0 + r * s + dy
                        img[(Y, X)] = c


def build():
    pairs = []
    # the top, in box coordinates (0, 0 = the box's corner), sprites from y - 5
    img = {}
    for X in range(BW): img[(0, X)] = 1
    for Y in range(0, 11): img[(Y, 0)] = 1
    cx = BW // 2 + 1; x0 = int(cx - (4 * 8 - 1) / 2 + 0.5)   # (D.text 'c': Math.round(cx - w / 2), 4)
    for i, ch in enumerate('TIME'): glyph(ch, img, x0 + 8 * i, 3, 1, 2)
    for c in range(5):
        px = blank()
        for (Y, X), v in img.items():
            r, q = Y + 5, X - 8 * c
            if 0 <= r < 16 and 0 <= q < 8: px[r][q] = v
        pairs.append(px)
    px = blank()
    for r in range(16): px[r][0] = 1
    pairs.append(px)
    for w in (8, 4, 1):
        px = blank()
        for q in range(w): px[0][q] = 3
        pairs.append(px)
    for d in '0123456789':
        img = {}; glyph(d, img, 0, 0, 2, 3)
        for half in (0, 1):
            px = blank()
            for (Y, X), v in img.items():
                q = X - 8 * half
                if 0 <= q < 8: px[Y][q] = v
            pairs.append(px)
    assert len(pairs) <= 32
    data = b''.join(pair(p) for p in pairs)
    return data + bytes(1024 - len(data))


if __name__ == '__main__':
    print(len(build()))
