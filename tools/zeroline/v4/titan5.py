"""ZERO LINE v4 — TITAN, second pass: 46px tall, the head in a tight bubble sunk between the shoulders."""
import math
from px4 import Canvas, zoom
from titan4 import bubble

W, H = 50, 48
PACK = [
    "..KKKKK..",
    ".KwWWwgK.",
    "KwWwwwggK",
    "KwwwwwgGK",
    "KOOOOORRK",
    "KYOOORRRK",
    "KwwwggGGK",
    "KwKKKgGGK",
    "KgwwwgGGK",
    "KggggGGDK",
    ".KGGGGDK.",
    "..KDcDK..",
    "..KCCCK..",
    "...KKK...",
]
PAULDRON = [
    "...KKKKKK....",
    ".KKWWWWwwKK..",
    "KWWWWWwwwwgK.",
    "KWWwwwwwwggGK",
    "KWwwwwwwwggGK",
    "KOOOOOORRRRRK",
    "KYYOOOOORRRRK",
    "KgwwwwwggGGDK",
    ".KggggggGGDK.",
    ".KKGGGGGGDKK.",
    "...KKKKKKK...",
]
COLLAR = [
    "..KKKKKKKKKK.",
    ".KYOOOOOOORK.",
    ".KOOOOOORRRK.",
]
TORSO = [
    "..KKKKKKKKKKK",
    ".KwWWwwwwwggK",
    ".KwWwwwKKwgGK",
    "KwwwwwKCcKgGK",
    "KgwwwwKccKgGK",
    "KggwwwwKKgGDK",
    "KGgggggggOORK",
    "KDDGGGGGGDDK.",
    ".KKKKKKKKKK..",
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
    "...KKkkkkkkK....",
]
ARM = [
    "KDDDK.........",
    "KGDDDKKK......",
    "KwWWwwwgKKK...",
    ".KgwwwwwwgOOK.",
    "..KKKGggROOOK.",
    ".....KKKKKKK..",
]
GUN = [
    "......KKKKKKKKKK.............",
    "...KKKDGGGGGGGGDKKKKKKKKKKK..",
    "..KwWWwwwKDDDDDKwWWwwwwwwgKKK",
    ".KwWwwwwwKDCCCDKwwKwKwKwKgGGK",
    "KwwwwwwwgKDcccDKwwwwwwwwwgggK",
    "KOOOOOORRKDDDDDKOOOOOOORRGDDK",
    "KRRRRRRRRKDDDDDKggggggggGGKK.",
    ".KKKKKKKKKKKKKKKKKKKKKKKKKK..",
    ".........KDDK......KGGK......",
    "..........KK.......KKK.......",
]
GLOVE = [
    ".KKKKK.",
    "KGgGGDK",
    "KgGGGDK",
    "KGGGDDK",
    ".KKKKK.",
]
NEARLEG = [
    ".KKKKKKKKKKKKKKKKK.......",
    "KGGGGGGGGYYGGGGGDK.......",
    "KDDDDDDDDRRDDDDDDK.......",
    ".KDDKwwwwwwwggGKDK.......",
    ".KDKwWWWwwwwwggGK........",
    "..KKwWwwwwwwwggGGK.......",
    "...KgwwwwwwwwggGGK.......",
    "....KggwwwwwggGGGDK......",
    ".....KKggggKKYOOOORK.....",
    ".......KKKKKYOOOOOORRK...",
    "..........KROOOOORRRRK...",
    "..........KKRRRRRRRKK....",
    "..........KDGwwwgGK......",
    ".........KwwWwwwgGGK.....",
    "........KwWwwwwwggGGKKK..",
    ".......KwwwwwwwwwgGGOOOK.",
    ".......KwwwwwwwwggGGOOOOK",
    ".......KDDDDDDDDDDDDDDDDK",
    ".......KDcDDcDDcDDcDDcDDK",
    "........KKKKKKKKKKKKKKKK.",
]
FARLEG = [
    ".......KKKKKKK",
    "......KGgggGGDK",
    ".....KGggggGGDK",
    "....KRRRRRRRDK.",
    "...KOORRRRRRK..",
    "...KROORRRRRK..",
    "...KKRRRRRKK...",
    "...KDGgggGK....",
    "...KGggggGDK...",
    "..KggggggGGK...",
    ".KgwwwwggGGDKK.",
    "KgggggggGGOOORK",
    "KgggggggGGOOORK",
    "KDDDDDDDDDDDDDK",
    "KDcDDcDDcDDcDDK",
    ".KKKKKKKKKKKKK.",
]


def figure():
    c = Canvas(W, H)
    c.stamp(6, 12, PACK)
    c.stamp(4, 31, FARLEG)
    c.stamp(14, 27, NEARLEG)
    c.stamp(19, 19, TORSO)
    c.stamp(20, 3, HEAD)
    bubble(c, 28.0, 10.5, 9.6)
    c.stamp(20, 17, COLLAR)
    c.stamp(20, 22, GUN)
    c.stamp(10, 15, PAULDRON)
    c.stamp(14, 24, ARM)
    c.stamp(27, 27, GLOVE)
    c.stamp(38, 28, GLOVE)
    c.close()
    return c
