"""HANDS UP! — stage 1 boss: the IRON DUCHESS, Baron Hoard's armoured locomotive. Drawn facing right and mirrored
(it comes in from the right, nose to the left). Parts: the body, the driving and pony wheels (rotation frames), the
nose cannon barrel, the roof turret, the damaged body, the furnace door glow, the cowcatcher ram."""
import math
from pix import Layer, R

ARMOR = R('#8a2438')
ARMOR2 = R('#6a1a2e')
BOILER = R('#3a3a4c')
BRASS = R('#e6b23a')
STEEL = R('#8a92aa')
DSTEEL = R('#4e5268')
BLACK = R('#2a2634')
GLASS = R('#ffd86a')


def rivets(L, pts):
    for x, y in pts:
        L.dot(x, y, BRASS.cols[4]); L.dot(x + 1, y + 1, BRASS.cols[1])


def body(damaged=False):
    W, H = 232, 112
    L = Layer(W, H)
    # tender + cab at the back (left as drawn), boiler forward (right)
    L.part(L.poly([(0, 40), (52, 40), (52, 96), (4, 96), (0, 90)]), ARMOR2, s1=1, s2=3)            # tender
    L.part(L.poly([(2, 32), (50, 32), (50, 42), (2, 42)]), BLACK, s1=0, s2=2)                        # coal heap rim
    for k in range(9):
        L.part(L.ell(6 + k * 5, 32 - (k % 3), 4, 3), R('#34303e'), s1=0, s2=1, group=99)
    L.part(L.poly([(50, 14), (98, 14), (100, 96), (50, 96)]), ARMOR, s1=1, s2=4)                     # cab
    L.part(L.poly([(46, 8), (104, 8), (104, 16), (46, 16)]), ARMOR2, s1=0, s2=2)                     # cab roof
    L.put(L.rect(60, 24, 28, 22), '#1e1626')                                                          # cab window
    L.put(L.rect(62, 26, 24, 18), '#3a2a3a')
    L.put(L.rect(60, 24, 28, 2), BRASS.cols[3])
    # boiler: a long cylinder, armour bands
    L.part(L.poly([(98, 34), (206, 34), (210, 40), (210, 84), (206, 90), (98, 90)]), BOILER, s1=1, s2=6)
    for x in (114, 140, 166, 192):
        L.part(L.rect(x, 33, 6, 58), BRASS, s1=0, s2=2, group=60)
    L.part(L.poly([(98, 58), (210, 58), (210, 90), (98, 90)]), ARMOR, s1=1, s2=4)                    # skirt armour
    L.paint(L.rect(98, 58, 112, 2), BRASS.cols[3])
    rivets(L, [(102 + k * 9, 63) for k in range(12)] + [(102 + k * 9, 85) for k in range(12)])
    # the Baron's crest on the skirt: a crowned H
    L.part(L.ell(154, 74, 9, 8), BRASS, s1=0, s2=2, group=61)
    for (x, y, w, h) in ((150, 70, 2, 9), (157, 70, 2, 9), (150, 74, 9, 2)):
        L.paint(L.rect(x, y, w, h), ARMOR2.cols[1])
    L.paint(L.rect(149, 66, 11, 2), BRASS.cols[5])
    # smokebox front + headlamp
    L.part(L.poly([(206, 30), (222, 32), (224, 92), (206, 94)]), BLACK, s1=0, s2=3)
    L.part(L.ell(214, 46, 8, 8), BRASS, s1=0, s2=2)
    L.put(L.ell(215, 46, 5.5, 5.5), GLASS.cols[3]); L.put(L.ell(216, 45, 3, 3), '#fff6d0')
    # smokestack and dome, whistle
    L.part(L.poly([(176, 34), (176, 14), (172, 8), (194, 8), (190, 14), (190, 34)]), BLACK, s1=0, s2=3)
    L.paint(L.rect(172, 8, 22, 2), BRASS.cols[3])
    L.part(L.ell(140, 32, 12, 7), BRASS, s1=0, s2=3)
    L.part(L.rect(124, 22, 3, 12), BRASS, s1=0, s2=1)
    # running board, frame
    L.part(L.rect(0, 94, 228, 6), DSTEEL, s1=0, s2=2)
    L.paint(L.rect(0, 94, 228, 1), STEEL.cols[4])
    # cowcatcher ram (front)
    L.part(L.poly([(212, 96), (232, 100), (224, 110), (204, 110)]), STEEL, s1=1, s2=2)
    for k in range(4):
        L.paint(L.line1([(208 + k * 5, 110), (214 + k * 4, 97)]), STEEL.cols[1])
    if damaged:
        # armour torn open: the furnace's glow and torn edges, soot
        L.put(L.poly([(104, 60), (136, 60), (130, 78), (140, 90), (104, 90)]), '#2a1a20')
        L.put(L.poly([(108, 64), (128, 64), (124, 76), (130, 88), (108, 88)]), '#e8501c')
        L.put(L.poly([(112, 70), (122, 70), (120, 80), (112, 84)]), '#ffd23f')
        for k in range(10):
            x = 160 + (k * 13) % 50; y = 36 + (k * 7) % 20
            L.dot(x, y, '#1a1420'); L.dot(x + 1, y, '#1a1420')
        L.put(L.poly([(60, 24), (88, 24), (80, 34), (66, 46), (60, 46)]), '#1e1626')
    L.finish()
    return L.img()


def wheel(r, k, spokes=8):
    s = int(r * 2 + 3)
    L = Layer(s, s)
    c = s / 2
    L.part(L.ell(c, c, r, r), R('#a8263a'), s1=0, s2=2, light=(-1, -1))
    L.put(L.ell(c, c, r - 2, r - 2), '#5a1a2a')
    a0 = k / 4 * (math.tau / spokes)
    for i in range(spokes):
        a = a0 + i * math.tau / spokes
        L.put(L.line1([(c, c), (c + math.cos(a) * (r - 2), c + math.sin(a) * (r - 2))]), '#c8a040')
    L.put(L.ell(c, c, max(2, r * 0.28), max(2, r * 0.28)), '#e6b23a')
    L.dot(c - 1, c - 1, '#fff0b0')
    # the rim's steel tyre
    ring = L.ell(c, c, r, r) & ~L.ell(c, c, r - 1.5, r - 1.5)
    L.put(ring, '#8a92aa')
    L.put(ring & (L.yy > c + r * 0.5), '#4e5268')
    L.outline_all('#1a1420')
    return L.img()


def cannon():
    L = Layer(44, 16)
    L.part(L.poly([(0, 2), (30, 4), (30, 12), (0, 14)]), DSTEEL, s1=1, s2=3)
    L.part(L.rect(30, 2, 12, 12), BLACK, s1=0, s2=2)
    L.put(L.ell(41, 8, 2.5, 4), '#0e0a14')
    for x in (8, 20):
        L.part(L.rect(x, 1, 3, 14), BRASS, s1=0, s2=1)
    L.finish()
    return L.img()


def turret(k=0):
    """the roof turret: an armoured cupola with a twin gun; k = 0,1 recoil"""
    L = Layer(44, 30)
    L.part(L.poly([(4, 30), (6, 12), (14, 4), (30, 4), (38, 12), (40, 30)]), ARMOR, s1=1, s2=3)
    L.paint(L.rect(6, 22, 34, 2), BRASS.cols[3])
    L.put(L.rect(14, 12, 14, 4), '#1e1626')     # vision slit
    L.put(L.rect(16, 13, 4, 2), '#ff4a3a')
    for y in (14, 18):
        L.part(L.rect(36 - k * 2, y, 8, 3), DSTEEL, s1=0, s2=1)
    L.finish()
    return L.img()


def piston():
    L = Layer(40, 10)
    L.part(L.rect(0, 2, 22, 7), DSTEEL, s1=0, s2=2)
    L.part(L.rect(22, 4, 18, 3), STEEL, s1=0, s2=1)
    L.finish()
    return L.img()


def rod(n):
    L = Layer(n, 5)
    L.part(L.rect(0, 1, n, 3), STEEL, s1=0, s2=1)
    L.finish()
    return L.img()
