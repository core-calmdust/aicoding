"""ZERO LINE v4 — TITAN, third pass: weathered warm white, fuller hair, gear on the belt, cast shadows by hand."""
from px4 import Canvas
from titan4 import bubble
import titan5 as T

W, H = 52, 48
WARM = {'W': '#fff6e2', 'w': '#e4d8c4', 'g': '#ada08e', 'G': '#74675e', 'D': '#43383e',
        'Y': '#ffc85a', 'O': '#ea6a1c', 'R': '#9a3416'}

HEAD = [
    "......K.KK.KK.....",
    "....KKOKYYKYYK....",
    "..KKOYYKYhYYhhK...",
    ".KOYYYhYhhhhhYhK..",
    "KOYYhhhhhhhhhhhK..",
    "KRhhhRhGGGGGGKKK..",
    ".KRhRRGgggggKOOYK.",
    ".KRRhRGGGGGGKROOK.",
    "..KRRkssSSSSSKKKK.",
    "..KRksSsSSSkkkkK..",
    "...KkSkkSSSSSKSSK.",
    "...KksSkSSSSSKSSSK",
    "...KksSSSSSSSSSSsK",
    "....KssSSSSSkkkkK.",
    "....KkssSSSSSSSK..",
    ".....KKkkkkkkK....",
]
PAULDRON = [
    "...KKKKKKK...",
    ".KKWWWWwwwKK.",
    "KWWWWwwwwwggK",
    "KWWwwwwwwgggK",
    "KWwwwwwwwggGK",
    "KGgggggggGGDK",
    "KYYOOOOORRRRK",
    "KOOOOOORRRRRK",
    "KgwwwwwgggGDK",
    ".KgggggGGGDK.",
    "..KKKKKKKKK..",
]
COLLAR = [
    "..KKKKKKKKKKK",
    ".KYOOOOOOORRK",
    ".KOOOOOORRRRK",
]
BELT = [
    "KKKKKKKKKKKKKKKKKK",
    "KGgGKGGGGYYGGKGgGK",
    "KDGDKDDDDRRDDKDGDK",
    ".KKK.........KKK..",
]
MUZZLE = [
    "KKKK",
    "KgGK",
    "KwgK",
    "KggK",
    "KGGK",
    "KKKK",
]


def figure():
    c = Canvas(W, H, WARM)
    c.stamp(6, 12, T.PACK)
    for y in range(6, 12):
        c.put(9, y, 'G')
    c.put(9, 5, 'O'); c.put(9, 4, 'Y')
    c.stamp(4, 31, T.FARLEG)
    c.stamp(14, 27, T.NEARLEG)
    c.stamp(19, 20, T.TORSO)
    c.stamp(19, 3, HEAD)
    bubble(c, 28.5, 10.5, 9.8)
    c.stamp(20, 18, COLLAR)
    c.stamp(14, 27, BELT)
    c.stamp(20, 22, T.GUN)
    c.stamp(45, 23, MUZZLE)
    c.stamp(10, 16, PAULDRON)
    c.stamp(14, 24, T.ARM)
    c.stamp(27, 27, T.GLOVE)
    c.stamp(38, 28, T.GLOVE)
    # rivets and scuffs by hand
    for (x, y, ch) in ((12, 19, 'W'), (12, 20, 'G'), (19, 18, 'W'), (19, 19, 'g'), (16, 25, 'W'),
                       (28, 37, 'W'), (10, 36, 'Y'), (17, 32, 'W')):
        c.put(x, y, ch)
    c.close()
    return c
