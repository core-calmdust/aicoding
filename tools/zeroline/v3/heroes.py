"""ZERO LINE v3 — ten hero concepts on one sheet (A-C from concepts.py, D-J built from options here)."""
import math
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from kit import Sprite, M
import faces
import concepts as C
from concepts import leg, fist, visor, SOLE, GUNK, STEEL, GOLD


def glowpx(S, pts, cols):
    for (x, y, c) in pts:
        S.px(x, y, cols[c])


def hero_x(o):
    S = Sprite(C.W, C.H)
    A, AD, ACC, ACCD, SU, SUD = o['armor'], o['armord'], o['acc'], o['accd'], o['suit'], o['suitd']
    G = o.get('glow', C.CY)
    back, head, sh, legs, wp = o['back'], o['head'], o['sh'], o['legs'], o['wp']
    # ---------------- behind
    if back == 'scarf':
        pts = [(44, 44), (36, 43), (28, 46), (20, 43), (12, 47)]
        S.part(S.limb(pts, 5.0, 2.0), ACC, bulge=0.8, group=3)
        S.part(S.limb([(44, 45), (37, 48), (30, 52), (24, 51)], 4.0, 1.6), ACCD, bulge=0.7, group=2)
    elif back == 'wings':
        for (p, m) in (([(40, 46), (22, 30), (18, 33), (30, 50)], AD), ([(41, 48), (20, 42), (17, 46), (33, 54)], A), ([(41, 51), (24, 54), (22, 58), (36, 57)], AD)):
            S.part(S.poly(p), m, bulge=0.8, group=3)
        glowpx(S, [(19, 32, 1), (18, 45, 1), (23, 56, 1)], G)
    elif back == 'cloak':
        S.part(S.poly([(40, 42), (50, 43), (48, 56), (40, 68), (30, 74), (26, 70), (31, 60), (33, 48)]), ACCD, bulge=1.4, group=3)
        S.crease([(40, 46), (33, 68)]); S.crease([(37, 46), (30, 64)], light=False)
    elif back == 'tanks':
        for x in (33, 37.5):
            S.part(S.limb([(x, 56), (x, 43)], 5.6), AD if x < 35 else A, bulge=1.0, group=3)
            S.part(S.limb([(x, 42), (x, 41.4)], 3.4), GUNK, bulge=0.4, group=4)
        S.part(S.limb([(37, 42), (40, 36), (44, 34)], 2.2), GUNK, bulge=0.3, group=4)
    elif back == 'bits':
        for (x, y) in ((24, 34), (30, 58)):
            S.part(S.poly([(x - 4, y), (x, y - 4), (x + 4, y), (x, y + 4)]), A, bulge=0.9, group=3)
            glowpx(S, [(x - 1, y - 1, 0), (x, y - 1, 1), (x - 1, y, 1), (x, y, 2)], G)
    elif back == 'thrust':
        S.part(S.poly([(40, 45), (33, 41), (27, 44), (28, 56), (35, 58), (41, 56)]), AD, bulge=1.2, group=3)
        S.part(S.poly([(28, 56), (35, 58), (33, 62), (27, 60)]), GUNK, bulge=0.4, group=4)
        glowpx(S, [(29, 62, 1), (30, 63, 0), (31, 62, 1), (30, 65, 2)], G)
    # ---------------- far arm, legs
    S.part(S.limb([(49, 48), (53, 54), (58, 57)], 5.0), SUD, bulge=0.8, group=40)
    if legs == 'heavy':
        leg(S, (41, 59), (37, 65), (34.5, 71.5), False, 20, SUD, AD, tw=7.6, sw=9.6, boot=10, bootm=AD)
        S.part(S.ell(44, 59.5, 7.6, 4.2), SU, bulge=0.8, group=10)
        leg(S, (47, 59.5), (52.5, 65), (52, 71.5), True, 10, SU, A, tw=8.0, sw=10.4, boot=11, cap=ACC)
    else:
        leg(S, (41, 59), (37.5, 66.5), (35, 73), False, 20, SUD, AD, bootm=AD)
        S.part(S.ell(44, 59.5, 7.0, 4.0), SU, bulge=0.8, group=10)
        leg(S, (46.5, 59.5), (52, 66), (51, 73), True, 10, SU, A, cap=ACC if legs != 'skirt' else None)
    if legs == 'skirt':
        S.part(S.poly([(38, 58), (51, 58), (55, 68), (49, 71), (45, 66), (40, 70), (35, 67)]), A, bulge=1.2, group=14, lift=0.1)
        S.part(S.poly([(49, 68.6), (54.4, 66.4), (55, 68), (49, 71)]), ACC, bulge=0.3, group=14)
        S.tones(S.line1([(45, 59), (45, 66)]), -1)
    # ---------------- torso
    if sh == 'bulk':
        S.part(S.poly([(38, 59), (51, 59), (53, 52), (36, 52)]), SU, bulge=1.0, group=50)
        S.part(S.poly([(34, 54), (54, 54), (58, 46), (55, 41), (37, 40), (32, 45)]), A, bulge=2.6, group=51, lift=0.25)
        S.part(S.poly([(45, 54), (54, 54), (57.4, 47), (51, 47.6)]), ACC, bulge=0.6, group=52)
    else:
        S.part(S.poly([(39, 59), (49.5, 59), (51, 53), (38, 53)]), SU, bulge=1.0, group=50)
        S.part(S.poly([(37, 54), (52, 54), (55, 48), (53.5, 44.5), (40, 43.5), (35.5, 47.5)]), A, bulge=2.0, group=51, lift=0.3)
        S.part(S.poly([(46, 54), (52, 54), (54.6, 48.6), (50, 49)]), ACC, bulge=0.6, group=52)
    glowpx(S, [(50, 51, 0), (51, 51, 1), (50, 52, 1), (51, 52, 2)], G)
    S.part(S.poly([(38.5, 58.2), (50, 58.2), (50, 60), (38.5, 60)]), GUNK, bulge=0.3, group=53)
    # ---------------- head
    hc = (47.5, 37.5)
    if head == 'sunk':
        hc = (48, 40)
        S.part(S.ell(48, 40, 5.6, 5.2), AD, bulge=1.4, group=900)
        S.part(S.poly([(48, 37.6), (53.4, 38.4), (53.4, 41.6), (48, 42.4)]), GUNK, bulge=0.4, group=901)
        visor(S, ["1001", ".112"], 49, 39)
        S.part(S.poly([(38, 43), (44, 36.5), (46, 41), (57, 43.5), (57, 46), (38, 46)]), A, bulge=0.9, group=902, lift=0.2)   # collar
    elif head == 'open':
        n = faces.NAIRA_N
        hx0, hy0 = 49 - n[0], 43 - n[1]
        b0 = (hx0 + 3.0, hy0 + 5.5)
        pts = [b0] + [(b0[0] - i * 3.0, b0[1] + i * 1.0 - (1.2 if i == 1 else 0) + math.sin(1 + i * 1.1) * 0.9) for i in range(1, 6)]
        S.part(S.limb(pts, 5.0, 1.2), M('#dca83e', top=6), bulge=0.9, group=905)
        S.stamp(hx0, hy0, faces.NAIRA, dict(faces.PAL), group=910, line=True)
        S.part(S.poly([(42, 45.6), (55, 44.4), (55.6, 42.6), (53, 43.6), (42, 44.2)]), ACC, bulge=0.4, group=911)
    elif head == 'dome':
        n = faces.NAIRA_N
        hx0, hy0 = 48 - n[0], 43 - n[1]
        S.stamp(hx0, hy0, faces.NAIRA, dict(faces.PAL), group=910, line=True)
        dome = S.ell(47.5, 35.5, 10.5, 10.0)
        ring = dome & ~S.ell(47.5, 35.5, 9.4, 8.9)
        S.part(ring & (S.yy < 43), M('#bfe8f4', gloss=1.0, top=6), bulge=0.4, group=915, lift=0.3)
        glowpx(S, [(41, 29, 0), (42, 28, 0), (40, 31, 0), (43, 27, 0), (53, 41, 0)], ['#ffffff'])
        S.part(S.poly([(38, 46), (57, 46), (56, 43), (39, 43)]), ACC, bulge=0.6, group=916)
    elif head == 'half':
        n = faces.NAIRA_N
        hx0, hy0 = 49 - n[0], 43 - n[1]
        S.stamp(hx0, hy0, faces.NAIRA, dict(faces.PAL), group=910, line=True)
        # armoured back shell with a fin, a glass canopy over the face
        S.part(S.poly([(36, 44), (35, 34), (39, 27.5), (46, 25.5), (47, 29), (42, 32), (41, 39), (43, 44)]), A, bulge=1.4, group=912, lift=0.2)
        S.part(S.poly([(39, 28), (30, 23), (37, 33)]), ACC, bulge=0.5, group=911)
        can = S.ell(49, 35, 10.5, 10.0) & ~S.ell(49, 35, 9.4, 8.9) & (S.xx > 45) & (S.yy < 43)
        S.part(can, M('#bfe8f4', gloss=1.0, top=6), bulge=0.4, group=915, lift=0.3)
        glowpx(S, [(55, 28, 0), (56, 29, 0), (57, 31, 0)], ['#ffffff'])
        S.part(S.poly([(37, 46.4), (58, 46.4), (57.4, 43), (38, 43)]), ACC, bulge=0.6, group=916)
    else:
        if head == 'horn':
            S.part(S.poly([(48, 32), (52, 17), (53.5, 32)]), ACC, bulge=0.6, group=899)
        if head == 'vwing':
            S.part(S.poly([(44, 36), (30, 30), (28, 33), (42, 40)]), ACC, bulge=0.6, group=899)
        if head == 'hat':
            pass
        shell = S.ell(47.5, 37.5, 7.6, 7.2) | S.poly([(48, 31), (55, 34), (56.5, 40), (53, 44.5), (45, 44.6)])
        S.part(shell, A if head != 'hood' else ACCD, bulge=2.0, group=900, lift=0.2)
        if head == 'slit':
            S.part(S.poly([(46, 36.4), (56, 36.8), (56.4, 39.2), (46, 39.6)]) & shell, GUNK, bulge=0.4, group=901)
            visor(S, ["2110011"], 49, 38)
            S.part(S.poly([(40, 33), (47.5, 30.2), (48, 32), (41, 35)]), ACC, bulge=0.3, group=902)
        elif head == 'hood':
            S.part(S.poly([(49, 33.6), (55.6, 35.6), (56, 41), (52, 43.6), (48, 40)]), M('#14101c', top=4), bulge=0.4, group=901)
            glowpx(S, [(51, 37, 1), (52, 37, 0), (54, 38, 1), (55, 38, 0)], G)
            S.part(S.poly([(40, 31), (47, 29.6), (37, 26)]), ACCD, bulge=0.5, group=902)
        elif head == 'hat':
            S.part(S.poly([(50.5, 36.6), (55.8, 37), (56.4, 40), (53.4, 42), (49.6, 41)]), GUNK, bulge=0.6, group=901)
            visor(S, ["..11", ".012"], 51, 38)
            S.part(S.poly([(31, 36), (47, 27.5), (64, 35), (64, 36.6), (31, 37.6)]), ACC, bulge=0.9, group=903, lift=0.1)
            S.part(S.poly([(44, 29), (50, 29), (48.5, 26.4), (45.5, 26.4)]), GOLD, bulge=0.4, group=904)
        else:
            S.part(S.poly([(50.5, 34.6), (55.4, 35.6), (56.4, 39.6), (53.4, 42), (49.6, 41)]), GUNK, bulge=0.6, group=901)
            visor(S, ["..01", ".011", "112."], 51, 36)
    # ---------------- weapon + near arm
    hand = (57, 56)
    if wp == 'rifle':
        C.rifle(S, (57, 55), col=A)
    elif wp == 'lance':
        gx, gy = 57, 55
        S.part(S.poly([(gx - 14, gy - 2.6), (gx + 8, gy - 3.4), (gx + 8, gy + 1.0), (gx - 14, gy + 0.6)]), A, bulge=0.7, group=61)
        S.part(S.poly([(gx + 8, gy - 4.4), (gx + 13, gy - 4.4), (gx + 31, gy - 1.2), (gx + 13, gy + 2.0), (gx + 8, gy + 2.0)]), STEEL, bulge=0.7, group=62, lift=0.1)
        S.part(S.poly([(gx + 3, gy - 4.6), (gx + 8, gy - 4.6), (gx + 8, gy + 2.2), (gx + 3, gy + 2.2)]), ACC, bulge=0.5, group=63)
        glowpx(S, [(gx + 14, gy - 2, 1), (gx + 16, gy - 2, 0), (gx + 18, gy - 2, 1), (gx + 20, gy - 2, 2)], G)
    elif wp == 'blade':
        gx, gy = 57, 56
        S.part(S.poly([(gx - 2, gy - 1.6), (gx + 3, gy - 1.6), (gx + 3, gy + 1.4), (gx - 2, gy + 1.4)]), GUNK, bulge=0.3, group=61)
        S.part(S.poly([(gx + 2.4, gy - 3.4), (gx + 4.4, gy - 3.4), (gx + 4.4, gy + 3.2), (gx + 2.4, gy + 3.2)]), GOLD, bulge=0.3, group=62)
        bl = S.poly([(gx + 4.4, gy - 1.8), (gx + 22, gy - 6.5), (gx + 27, gy - 9.5), (gx + 23, gy - 4.5), (gx + 4.4, gy + 1.2)])
        S.part(bl, M('#d6e2f4', gloss=1.0, top=6), bulge=0.5, group=63, lift=0.2)
        glowpx(S, [(gx + 10, gy - 2, 1), (gx + 15, gy - 4, 1), (gx + 20, gy - 5, 0)], G)
    elif wp == 'fist':
        hand = (51, 55)
    elif wp == 'cannon':
        gx, gy = 58, 57
        hand = (55, 58)
        S.part(S.poly([(gx - 9, gy - 4.4), (gx + 8, gy - 5), (gx + 8, gy + 3), (gx - 9, gy + 2.4)]), A, bulge=1.3, group=61, lift=0.1)
        S.part(S.poly([(gx + 8, gy - 5.8), (gx + 15, gy - 5.8), (gx + 15, gy + 3.6), (gx + 8, gy + 3.6)]), GUNK, bulge=1.0, group=62)
        S.part(S.poly([(gx + 14, gy - 6.6), (gx + 17, gy - 6.6), (gx + 17, gy + 4.4), (gx + 14, gy + 4.4)]), STEEL, bulge=0.6, group=63)
        S.part(S.poly([(gx - 5, gy - 6.2), (gx + 5, gy - 6.6), (gx + 5, gy - 4.4), (gx - 5, gy - 4.2)]), ACC, bulge=0.4, group=64)
        glowpx(S, [(gx + 16, gy - 2, 1), (gx + 16, gy - 1, 0), (gx + 16, gy, 1), (gx - 2, gy - 1, 1), (gx, gy - 1, 0), (gx + 2, gy - 1, 1)], G)
    elif wp == 'pistols':
        for (gx, gy, g) in ((62, 52, 60), (57, 56, 66)):
            S.part(S.poly([(gx - 1, gy - 3.4), (gx + 9, gy - 3.4), (gx + 9, gy - 0.2), (gx + 1.4, gy), (gx + 1.8, gy + 3.6), (gx - 1.4, gy + 3.8)]), STEEL if g == 66 else GUNK, bulge=0.6, group=g)
            S.px(gx + 8, gy - 2, G[1])
    arm_m, fore_m = SU, A
    S.part(S.limb([(43, 48), (46, 55), hand], 5.6, 5.0), arm_m, bulge=0.9, group=80)
    if wp == 'fist':
        S.part(S.poly([(50, 49.5), (62, 48.5), (67, 52.5), (67, 59.5), (62, 63), (50, 62)]), A, bulge=2.0, group=86, lift=0.2)
        S.part(S.poly([(61.4, 48.6), (67, 52.5), (67, 59.5), (62, 63), (60.4, 56)]), ACC, bulge=0.9, group=87)
        for y in (53, 56, 59):
            S.tones(S.line1([(62, y), (66.4, y)]), -1)
        S.part(S.poly([(50, 49.5), (53, 49.2), (53, 62.2), (50, 62)]), GUNK, bulge=0.4, group=88)
        glowpx(S, [(56, 54, 0), (57, 54, 1), (56, 55, 1), (57, 55, 2), (56, 57, 2), (57, 57, 3)], G)
    if wp != 'fist':
        S.part(S.limb([(50, 55.4), (56, 56)], 6.4, 6.0), fore_m, bulge=0.9, group=81, lift=0.1)
        fist(S, hand, GUNK, 82)
    if sh == 'round':
        S.part(S.ell(42.5, 47.5, 5.4, 5.0), A, bulge=1.2, group=83, lift=0.2)
        S.part(S.poly([(38, 49), (47.4, 49), (46.6, 51.4), (39.4, 51.4)]) & S.ell(42.5, 47.5, 5.4, 5.0), ACC, bulge=0.3, group=83)
    elif sh == 'bulk':
        S.part(S.ell(41, 45.5, 8.0, 7.0), A, bulge=1.8, group=83, lift=0.25)
        S.part(S.poly([(33, 47), (49, 47), (48, 50), (34, 50)]) & S.ell(41, 45.5, 8.0, 7.0), ACC, bulge=0.3, group=83)
        glowpx(S, [(40, 43, 0), (41, 43, 1), (40, 44, 1), (41, 44, 2)], G)
    elif sh == 'blade':
        S.part(S.poly([(37, 51), (38, 45), (30, 37), (44, 43), (48, 48), (45, 52)]), A, bulge=1.2, group=83, lift=0.2)
        S.part(S.poly([(30, 37), (44, 43), (43, 44.6), (33, 40.6)]), ACC, bulge=0.3, group=84)
    elif sh == 'small':
        S.part(S.ell(42.5, 47.5, 4.0, 3.8), ACC, bulge=1.0, group=83)
    return S


def pal(armor, acc, suit, glow=None, ad=None):
    def dk(h, k):
        r, g, b = int(h[1:3], 16), int(h[3:5], 16), int(h[5:7], 16)
        return '#%02x%02x%02x' % (int(r * k), int(g * k), int(b * k))
    return dict(armor=M(armor, gloss=0.6, top=6), armord=M(ad or dk(armor, 0.7), gloss=0.4, top=5), acc=M(acc, gloss=0.4, top=6),
                accd=M(dk(acc, 0.66), top=5, tex=0.03), suit=M(suit, top=5, tex=0.03), suitd=M(dk(suit, 0.7), top=4), glow=glow or C.CY)


MAG = ['#fff0ff', '#ff7ae0', '#d030a0', '#6a1460']
LIME = ['#f6ffd0', '#b6ff4a', '#5ac81e', '#22701a']
AMB = ['#fff6c0', '#ffc43a', '#f07a14', '#8a3a0a']
SPECS = [
    ('D  COMET', dict(pal('#d8322a', '#f4f0e4', '#2a2c3c', AMB), back='scarf', head='slit', sh='small', legs='slim', wp='pistols')),
    ('E  BASTION', dict(pal('#2e4a8a', '#e8b030', '#1c2030', C.CY), back='thrust', head='sunk', sh='bulk', legs='heavy', wp='fist')),
    ('F  LANCER', dict(pal('#e6e4da', '#1e9a9a', '#26303e', C.CY), back='none', head='horn', sh='blade', legs='skirt', wp='lance')),
    ('G  WING', dict(pal('#f0eee6', '#e03a3a', '#28283a', C.CY), back='wings', head='vwing', sh='round', legs='slim', wp='rifle')),
    ('H  RONIN', dict(pal('#34343e', '#f07a1c', '#1a1a22', AMB), back='cloak', head='hat', sh='none', legs='slim', wp='blade')),
    ('I  DIVER', dict(pal('#f0b82a', '#e8e6dc', '#3a2c26', C.CY), back='tanks', head='dome', sh='round', legs='heavy', wp='rifle')),
    ('J  GHOST', dict(pal('#5a4a9a', '#7a6ad0', '#1e1a30', MAG), back='bits', head='hood', sh='none', legs='skirt', wp='pistols')),
]

HEAVY = [
    ('1  TITAN', dict(pal('#e4e2d8', '#f06a1a', '#262c3c', C.CY), back='thrust', head='dome', sh='bulk', legs='heavy', wp='fist')),
    ('2  FORGE', dict(pal('#f0b82a', '#34343e', '#3a2c26', AMB), back='tanks', head='half', sh='bulk', legs='heavy', wp='cannon')),
    ('3  VANGUARD', dict(pal('#2e4a8a', '#e8b030', '#1c2030', C.CY), back='thrust', head='open', sh='bulk', legs='heavy', wp='fist')),
    ('4  RAMPART', dict(pal('#c8342c', '#f0eee4', '#24242e', C.CY), back='none', head='half', sh='bulk', legs='heavy', wp='rifle')),
]


def sheet_of(items, path, cols, Z=5, CW=92, CH=72):
    cellw = CW * Z; cellh = CH * Z * 2 + 40
    rows = (len(items) + cols - 1) // cols
    sheet = Image.new('RGBA', (cols * cellw, rows * cellh), (40, 48, 58, 255))
    d = ImageDraw.Draw(sheet)
    f = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 24)
    for i, (name, S) in enumerate(items):
        im = C.render(S)
        cx, cy = (i % cols) * cellw, (i // cols) * cellh
        d.rectangle([cx, cy + 40, cx + cellw - 3, cy + cellh - 3], fill=(74, 88, 102, 255))
        d.text((cx + 12, cy + 6), name, fill=(240, 236, 220), font=f)
        cr = (2, 12, 2 + CW, 12 + CH)
        sheet.alpha_composite(C.sil(im).crop(cr).resize((CW * Z, CH * Z), Image.NEAREST), (cx, cy + 40))
        sheet.alpha_composite(im.crop(cr).resize((CW * Z, CH * Z), Image.NEAREST), (cx, cy + 40 + CH * Z - 12))
    sheet.convert('RGB').save(path)


if __name__ == '__main__':
    import sys
    if len(sys.argv) > 1 and sys.argv[1] == 'heavy':
        sheet_of([(n, hero_x(o)) for n, o in HEAVY], '/mnt/project-files/bitbox/rungun/zeroline/v7-hero-heavy.png', 4)
        raise SystemExit

    items = [('A  HALO', C.hero_a()), ('B  ANCHOR', C.hero_b()), ('C  MANTLE', C.hero_c())] + [(n, hero_x(o)) for n, o in SPECS]
    Z, CW, CH = 4, 92, 72
    cols = 5
    cellw = CW * Z; cellh = CH * Z * 2 + 40
    sheet = Image.new('RGBA', (cols * cellw, 2 * cellh), (40, 48, 58, 255))
    d = ImageDraw.Draw(sheet)
    f = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 24)
    for i, (name, S) in enumerate(items):
        im = C.render(S)
        cx, cy = (i % cols) * cellw, (i // cols) * cellh
        d.rectangle([cx, cy + 40, cx + cellw - 3, cy + cellh - 3], fill=(74, 88, 102, 255))
        d.text((cx + 12, cy + 6), name, fill=(240, 236, 220), font=f)
        cr = (2, 12, 2 + CW, 12 + CH)
        sheet.alpha_composite(C.sil(im).crop(cr).resize((CW * Z, CH * Z), Image.NEAREST), (cx, cy + 40))
        sheet.alpha_composite(im.crop(cr).resize((CW * Z, CH * Z), Image.NEAREST), (cx, cy + 40 + CH * Z - 12))
    sheet.convert('RGB').save('/mnt/project-files/bitbox/rungun/zeroline/v6-hero-10.png')
