"""ZERO LINE v4 — TITAN, fourth pass: gun at the waist, the near arm over the stock, heavier shadow masses."""
from px4 import Canvas
from titan4 import bubble
import titan5 as T5
import titan6 as T6

W, H = 52, 48
PACK = [
    "..KKKKK..",
    ".KwWWwgK.",
    "KwWwwggGK",
    "KwwwggGGK",
    "KOOOORRRK",
    "KYOORRRDK",
    "KgggGGGDK",
    "KgKKKGGDK",
    "KgggGGGDK",
    "KGGGGGDDK",
    ".KDDDDDK.",
    "..KDcDK..",
    "..KCCCK..",
    "...KKK...",
]
PAULDRON = [
    "...KKKKKKK...",
    ".KKWWWWwwgKK.",
    "KWWWWwwwwggGK",
    "KWWwwwwwgggGK",
    "KWwwwwwggggGK",
    "KGgggggGGGDDK",
    "KYYOOOOORRRRK",
    "KOOOOORRRRRDK",
    "KggggggGGGDDK",
    ".KGGGGGGDDDK.",
    "..KKKKKKKKK..",
]
ARM = [
    "..KDDK..........",
    ".KDGDDK.........",
    ".KDDDGKKKKKK....",
    "KwWWwwwwwwwgKK..",
    "KwWwwwwwwwwgggK.",
    "KggggggggGGOOOK.",
    ".KKKKKKKKKKKKKK.",
]
TORSO = [
    "..KKKKKKKKKKK",
    ".KwWWwwwwwggK",
    ".KwWKKwwwgggK",
    "KwwKCcKwggGGK",
    "KgwKccKggGGDK",
    "KggwKKgggGGDK",
    "KGgggggGGOORK",
    "KDDGGGGGGDDK.",
    ".KKKKKKKKKK..",
]
NEARLEG = [
    ".KKKKKKKKKKKKKKKKK.......",
    "KGGGGGGGGYYGGGGGDK.......",
    "KDDDDDDDDRRDDDDDDK.......",
    ".KDDKwWWwwwwggGGKK.......",
    ".KDKwWWwwwwwgggGGK.......",
    "..KKwWwwwwwggggGGDK......",
    "...KgwwwwwgggGGGGDK......",
    "....KggggggGGGGDDDK......",
    ".....KKGGGGKKYOOORRK.....",
    ".......KKKKKYOWOOORRRK...",
    "..........KROOOOORRRRK...",
    "..........KKRRRRRRDDKK...",
    "..........KDGwwggGGK.....",
    ".........KwWWwwggGGGK....",
    "........KwWwwwwgggGGKKK..",
    ".......KwWwwwwwwggGGOOYK.",
    ".......KggggggggGGGDROOOK",
    ".......KDDDDDDDDDDDDDDDDK",
    ".......KDcDDcDDcDDcDDcDDK",
    "........KKKKKKKKKKKKKKKK.",
]
FARLEG = [
    ".......KKKKKKK.",
    "......KGgggGDDK",
    ".....KGggGGGDDK",
    "....KRRRRRRRDK.",
    "...KOORRRRRRK..",
    "...KRYORRRRRK..",
    "...KKRRRRRKK...",
    "...KDGggGGK....",
    "...KGgggGGDK...",
    "..KggggGGGDK...",
    ".KgwwwgggGGDKK.",
    "KgggggggGGDRRRK",
    "KGGGGGGGGDDROOK",
    "KDDDDDDDDDDDDDK",
    "KDcDDcDDcDDcDDK",
    ".KKKKKKKKKKKKK.",
]


def figure(close=True):
    c = Canvas(W, H, T6.WARM)
    c.stamp(6, 12, PACK)
    for y in range(8, 12):
        c.put(9, y, 'G')
    c.put(9, 7, 'O'); c.put(9, 6, 'Y')
    c.stamp(4, 31, FARLEG)
    c.stamp(14, 27, NEARLEG)
    c.stamp(19, 20, TORSO)
    c.stamp(19, 3, T6.HEAD)
    bubble(c, 28.5, 10.5, 9.8)
    c.stamp(20, 18, T6.COLLAR)
    c.stamp(14, 27, T6.BELT)
    c.stamp(20, 24, T5.GUN)
    c.stamp(45, 25, T6.MUZZLE)
    c.stamp(10, 16, PAULDRON)
    c.stamp(11, 26, ARM)
    c.stamp(27, 29, T5.GLOVE)
    c.stamp(38, 30, T5.GLOVE)
    for (x, y, ch) in ((12, 19, 'W'), (12, 20, 'G'), (19, 18, 'W'), (19, 19, 'g')):
        c.put(x, y, ch)
    if close:
        c.close()
    return c
