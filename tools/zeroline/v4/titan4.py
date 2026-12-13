"""ZERO LINE v4 — TITAN (Naira in the white/orange hardsuit), hand-pixelled, facing right, light from the upper left."""
import math
from px4 import Canvas, zoom

W, H = 58, 52

PACK = [
    "..KKKKKK..",
    ".KwwwwggK.",
    "KwWwwwggGK",
    "KwwwwggGGK",
    "KOOOOORRRK",
    "KYOOOORRRK",
    "KwwwwgggGK",
    "KwwKKgggGK",
    "KwwKKggGGK",
    "KgwwwggGGK",
    "KggggGGGDK",
    ".KGGGGGDK.",
    "..KDDDDK..",
    "..KDcDDK..",
    "...KCCK...",
    "....KK....",
]
FARLEG = [
    "....KKKKKKK...",
    "...KGgggGGDK..",
    "...KGggGGGDK..",
    "..KRRRRRRDK...",
    "..KOORRRRRK...",
    "..KROORRRRK...",
    "...KKRRRKK....",
    "...KGgggGK....",
    "..KGggggGDK...",
    "..KgggggGGDK..",
    ".KggggggGGGK..",
    "KgwwwwggGGGDKK",
    "KggggggGGOOORK",
    "KggggggGGOOORK",
    "KDDDDDDDDDDDDK",
    "KDcDDcDDcDDcDK",
    ".KKKKKKKKKKKK.",
]
NEARLEG = [
    "..KKKKKKKKKKKKKKKK.......",
    ".KGGGGGGGGYYGGGGGDK......",
    ".KDDDDDDDDRRDDDDDDK......",
    "..KDDKwwwwwwggGKDK.......",
    "..KDKwWWwwwwwggGK........",
    "...KwWwwwwwwggGGK........",
    "...KwwwwwwwwgggGGK.......",
    "...KgwwwwwwwggGGGK.......",
    "....KgggggKKKKKKKK.......",
    "....KKKKKKYOOOOORRK......",
    "........KYOOOOOORRRK.....",
    "........KOOOOORRRRRK.....",
    ".........KRRRRRRRKK......",
    ".........KwwwwggGK.......",
    ".......KKwWwwwggGGKKK....",
    "......KwwwwwwwwggGGOOOK..",
    "......KwwwwwwwwggGGOOOOK.",
    "......KDDDDDDDDDDDDDDDDK.",
    "......KDcDDcDDcDDcDDcDDK.",
    ".......KKKKKKKKKKKKKKKK..",
]
TORSO = [
    "....KKKKKKKKKKK..",
    "...KYOOOOOOOOORK.",
    "...KOOOOOOOORRRK.",
    "..KKKKKKKKKKKKKK.",
    "..KwwWWwwwwwwggGK",
    "..KwWWwwwwwwwggGK",
    "..KwWwwwKKwwwgggGK",
    "..KwwwwKCcKwgggGGK",
    "..KwwwwKccKggggGGK",
    "..KgwwwwKKgggOOGK.",
    "..KggggggggGOORK..",
    "..KKKKKKKKKKKKKK..",
    "...KDGGGGGGGDDK...",
    "...KDDGGGGGDDDK...",
    "....KKKKKKKKKK....",
]
PAULDRON = [
    "....KKKKKK....",
    "..KKWWWWwwKK..",
    ".KWWWWWwwwwgK.",
    ".KWWWwwwwwggK.",
    "KWWwwwwwwgggGK",
    "KwwwwwwwggggGK",
    "KOOOOOOORRRRRK",
    "KYYOOOOOORRRRK",
    "KggwwwwgggGGDK",
    ".KgggggggGGDK.",
    ".KKGGGGGGGDKK.",
    "...KKKKKKKK...",
]
ARM = [
    "KDDDK.........",
    "KGDDDKKK......",
    "KwWWwwwgKKK...",
    "KwWwwwwwwggKK.",
    ".KggwwwwwgOOOK",
    "..KKKGGggROOOK",
    ".....KKKKKKKK.",
]
GUN = [
    "......KKKKKKKKKKK.............",
    "..KKKKDGGGGGGGGDKKKKKKKKK.....",
    ".KwWWwwwwKDDDDDKwWWwwwwwgKKKK.",
    "KwWwwwwwwKDCCCDKwwKwKwKwgGGGGK",
    "KwwwwwwggKDcccDKwwwwwwwwgggggK",
    "KOOOOORRRKDDDDDKggggggggGDDDDK",
    ".KgggggGGKKKKKKKKKKKKKKKKKKKK.",
    "..KKKKKKKDDK.......KGGK.......",
    "........KDDK.......KGGK.......",
]
GLOVE = [
    ".KKKKK.",
    "KGgGGDK",
    "KgGGGDK",
    "KGGGDDK",
    ".KKKKK.",
]
HEAD = [
    ".....KK..K......",
    "....KYYKKYK.KK..",
    "..KKYYhYYhKKYK..",
    ".KYYYhhhhhhYhK..",
    "KYYhhhhhhhhhhK..",
    "KhhRhGGGGGGKKK..",
    "KhRRGgggggKOOYK.",
    "KRhRGGGGGGKROOK.",
    "KRRkssSSSSSKKKK.",
    "KRksSsSSSkkkkK..",
    ".KkSkkSSSSSKSSK.",
    ".KksSkSSSSSKSSSK",
    ".KksSSSSSSSSSSsK",
    "..KssSSSSSkkkkK.",
    "..KkssSSSSSSSK..",
    "...KkssssSSsK...",
    "....KKkkkkkK....",
]


def bubble(c, cx, cy, r):
    """the glass: a closed near-black ring; a pale rim on the shadow side, a white streak on the lit side"""
    for y in range(c.h):
        for x in range(c.w):
            d = math.hypot(x - cx, y - cy)
            if r - 0.5 <= d < r + 0.5:
                c.put(x, y, 'K')
    for y in range(c.h):
        for x in range(c.w):
            d = math.hypot(x - cx, y - cy)
            if r - 1.5 <= d < r - 0.5 and c.get(x, y) == '.':
                a = math.atan2(y - cy, x - cx)
                if -2.7 < a < -1.7:
                    c.put(x, y, 'W')
                elif 0.5 < a < 0.9:
                    c.put(x, y, 'C')


def figure():
    c = Canvas(W, H)
    c.stamp(8, 19, PACK)
    c.stamp(9, 34, FARLEG)
    c.stamp(16, 32, NEARLEG)
    c.stamp(20, 18, TORSO)
    c.stamp(25, 4, HEAD)
    bubble(c, 32.5, 12.0, 10.5)
    c.stamp(20, 18, TORSO[:3])
    c.stamp(25, 26, GUN)
    c.stamp(13, 17, PAULDRON)
    c.stamp(18, 27, ARM)
    c.stamp(31, 31, GLOVE)
    c.stamp(43, 32, GLOVE)
    c.close()
    return c


if __name__ == '__main__':
    import sys
    c = figure()
    print('colours', len(c.colours()), c.colours())
    im = c.img()
    out = sys.argv[1] if len(sys.argv) > 1 else '/tmp/z4/t.png'
    from PIL import Image
    bg = Image.new('RGBA', (W, H), (74, 88, 104, 255)); bg.alpha_composite(im)
    zoom(bg, 10).save(out)
