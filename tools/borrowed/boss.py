"""BORROWED TIME — stage 1 boss: the gunship BLACK WING and the traitor CROW who rides it.

Side view, nose to the left (it faces Rook, who comes in from the left). The gang's beaked mask is painted on the nose:
a bone-white beak with a red goggle for an eye, so the machine itself looks like one of the MURDER.
Pieces drawn separately so the game can animate and break them: the hull (whole / shot up / tail lost),
the main rotor (4 blur frames), the tail rotor (4), the chin gun (5 angles), the rocket pod, the broken-off tail
(falls when half its hp is gone), the searchlight lamp, and CROW leaning out of the door with his long rifle.
"""
import math
import numpy as np
from PIL import Image
from kit import Sprite, M, Ramp, hx, mix

HULL = M('#4e4c62', gloss=0.7, top=6)
HULLD = M('#3a384c', gloss=0.6, top=5)
BONE = M('#d8ccb0', top=6, gloss=0.3)
GLASS = Ramp(['#0a0a14', '#1a2030', '#2a3448', '#3e5068', '#5a7290', '#8aa8c0', '#d8eef8'], gloss=1.0)
STEEL = M('#8a8a9a', gloss=1.0, top=6)
GUNM = M('#3a3a44', gloss=0.9, top=6)
RED = M('#c02a2a', top=6, gloss=0.5)
W, H = 196, 100
NOSE = (18, 56)


def hull(state=0):
    """state 0 whole, 1 shot up (holes, a torn panel, the beak chipped), 2 tail lost (the boom ends in a jagged stump)"""
    S = Sprite(W, H)
    tail_end = 182 if state < 2 else 136
    # tail boom (behind the body), its fin and stabiliser
    S.part(S.limb([(112, 50), (tail_end, 42)], 16, 7), HULLD, bulge=0.9, group=1)
    if state < 2:
        S.part(S.poly([(170, 42), (176, 14), (186, 12), (188, 44)]), HULLD, bulge=0.6, group=1)
        S.part(S.poly([(160, 47), (184, 45), (182, 50), (162, 51)]), HULLD, bulge=0.4, group=1)
        S.part(S.ell(181, 40, 3, 3), STEEL, bulge=0.3, group=1)
    else:
        S.part(S.poly([(130, 40), (139, 37), (135, 42), (141, 45), (134, 48), (138, 52), (130, 52)]), HULLD, bulge=0.5, group=1)
    # engine housing on top with an exhaust
    S.part(S.poly([(58, 34), (64, 22), (110, 20), (122, 30), (120, 36)]), HULL, bulge=1.0, group=2)
    S.part(S.ell(121, 28, 5, 6), GUNM, bulge=0.6, group=2)
    S.part(S.rect(80, 12, 8, 10), GUNM, bulge=0.6, group=2)                 # rotor mast
    S.part(S.ell(84, 12, 9, 3), STEEL, bulge=0.5, group=2)
    # the main body and the bulb nose
    body = S.poly([(28, 44), (48, 32), (112, 32), (124, 44), (122, 64), (100, 76), (44, 78), (24, 68)])
    S.part(body, HULL, bulge=2.4, group=3)
    nose = S.ell(30, 56, 20, 19)
    S.part(nose, HULL, bulge=2.2, group=3)
    # canopy glass on the nose (the pilot is a dark shape; a red instrument glow)
    can = S.poly([(16, 52), (22, 40), (36, 34), (52, 34), (52, 52)]) & S.ell(32, 54, 21, 21)
    S.part(can, GLASS, bulge=1.0, group=4)
    S.tones(S.ell(42, 46, 6, 6) & can, -2)
    # the beak painted on the nose (bone white), with the red goggle above it
    beak = S.poly([(36, 53), (16, 56), (4, 60), (0, 64), (10, 65), (22, 66), (36, 71), (44, 64)])
    S.part(beak, BONE, bulge=0.6, group=5, lift=0.05)
    S.crease([(2, 63), (34, 63)])
    S.part(S.ell(26, 52, 5, 4) , Ramp(['#1a0608']*7), flat=True, group=6)
    S.part(S.ell(24, 52, 4, 3.5), RED, bulge=0.4, group=6, lift=0.1)
    # the open side door (dark, a red cabin light) — CROW leans out here
    S.part(S.rect(64, 38, 24, 26), Ramp(['#0a0608', '#1a0c10', '#2a1218', '#3a1820', '#4a2028', '#6a2a30', '#8a3a3a']), flat=True, group=7, lift=-0.1)
    S.part(S.rect(64, 38, 24, 2), HULLD, bulge=0.3, group=8)
    # panel lines, rivets, a stencilled number
    for x in (56, 92, 104):
        S.crease([(x, 34), (x, 74)])
    S.crease([(30, 42), (120, 42)])
    # stub wing and the rocket pod (the pod is its own sprite so it can fire / flash)
    S.part(S.poly([(70, 64), (100, 64), (104, 70), (66, 70)]), HULLD, bulge=0.5, group=9)
    # skids
    for x0 in (42, 96):
        S.part(S.limb([(x0, 76), (x0 - 4, 88)], 3), GUNM, bulge=0.3, group=10)
    S.part(S.limb([(26, 88), (112, 88)], 3), STEEL, bulge=0.3, group=10)
    S.part(S.limb([(26, 88), (20, 84)], 3), STEEL, bulge=0.3, group=10)
    # searchlight housing under the belly
    S.part(S.ell(58, 80, 6, 4), GUNM, bulge=0.5, group=11)
    if state >= 1:
        rng = np.random.default_rng(4)
        for (x, y) in ((50, 46), (100, 54), (112, 40), (76, 26), (40, 66), (140, 46)):
            if state < 2 and x > 136:
                continue
            S.tones(S.ell(x, y, 2.2, 2.2) & S.drawn(), -9)
        S.tones(S.poly([(94, 58), (110, 56), (114, 66), (98, 70)]) & S.drawn(), -1)
        S.tones(S.poly([(6, 63), (12, 62), (10, 66)]) & S.drawn(), -9)                # beak chipped
    S.finish()
    im = S.img(); a = np.array(im)
    # three claw slashes on the boom: the MURDER's mark
    for k in range(3):
        for t in range(9):
            x, y = 144 + k * 6 + t // 2, 38 + t
            if a[y, x, 3] and x < tail_end - 4:
                a[y, x] = hx('#c8bca0' if t < 7 else '#8a8070')
    for x in range(34, 120, 6):          # rivets along the belt line
        if a[43, x, 3]:
            a[43, x] = hx('#9a98b0')
    # exhaust glow and the red belly beacon
    a[26:31, 124:126] = hx('#ff9a40'); a[27:30, 125] = hx('#fff0a0')
    a[80, 80:82] = hx('#ff3030')
    if state >= 1:   # hot orange inside the torn panel
        for (x, y) in ((100, 60), (104, 62), (101, 64), (106, 60)):
            a[y, x] = hx('#ff8a30')
    return Image.fromarray(a)


def rotor(k):
    """main rotor blur, 4 frames, anchor at the hub (98, 6)"""
    c = np.zeros((14, 196, 4), np.uint8)
    L = 94
    phase = k * math.pi / 4
    for b in range(2):
        a = phase + b * math.pi
        x = math.cos(a) * L
        x0, x1 = sorted((98, 98 + x))
        col = hx('#2a2a36') if b == 0 else hx('#3a3a4a')
        c[5:7, int(x0):int(x1) + 1] = col
        c[4, int(x0):int(x1) + 1] = hx('#6a6a80')
    # the blur disc: a thin translucent band
    band = np.zeros((14, 196), bool); band[5, 4:192] = True
    c[band & (c[..., 3] == 0)] = (60, 60, 80, 110)
    c[4:8, 94:103] = hx('#5a5a6e'); c[4, 95:102] = hx('#9a9ab0')
    return Image.fromarray(c)


def tail_rotor(k):
    S = Sprite(24, 24)
    a = k * math.pi / 4
    for b in range(2):
        aa = a + b * math.pi / 2
        S.part(S.limb([(12 - math.cos(aa) * 10, 12 - math.sin(aa) * 10), (12 + math.cos(aa) * 10, 12 + math.sin(aa) * 10)], 2.5), GUNM, bulge=0.3)
    S.part(S.ell(12, 12, 3, 3), STEEL, bulge=0.4)
    S.finish()
    im = S.img(); a2 = np.array(im)
    m = Sprite(24, 24).ell(12, 12, 11, 11) & (a2[..., 3] == 0)
    a2[m] = (60, 60, 80, 70)
    return Image.fromarray(a2)


def chin_gun(ai, fire=0):
    """the chin turret, angle index 0..4 = 180° (straight ahead/left), 157, 135, 112, 90 (straight down).
    anchor (12, 8) = the pivot; returns (image, muzzle)"""
    S = Sprite(40, 40)
    ang = math.radians([180, 157.5, 135, 112.5, 90][ai])
    px, py = 20, 12
    S.part(S.ell(px, py, 8, 7), GUNM, bulge=0.8)
    ex, ey = px + math.cos(ang) * 18, py + math.sin(ang) * 18
    S.part(S.limb([(px + math.cos(ang) * 4, py + math.sin(ang) * 4), (ex, ey)], 4.5, 3.5), STEEL, bulge=0.6)
    S.part(S.limb([(px + math.cos(ang) * 6, py + math.sin(ang) * 6 + 2), (px + math.cos(ang) * 14, py + math.sin(ang) * 14 + 2)], 3), GUNM, bulge=0.4)
    S.finish()
    mz = (px + math.cos(ang) * 20, py + math.sin(ang) * 20)
    return S.img(), (px, py), mz


def pod(fire=0):
    """the rocket pod under the stub wing: 4 tubes, red-tipped rockets inside"""
    S = Sprite(40, 16)
    S.part(S.limb([(4, 8), (34, 8)], 11), GUNM, bulge=1.0)
    S.part(S.ell(4, 8, 3, 5.5), Ramp(['#0a0a0c', '#141418', '#1e1e24', '#2a2a32', '#36363e', '#46464e', '#5a5a64']), flat=True)
    S.finish()
    im = S.img(); a = np.array(im)
    for y in (6, 10):
        a[y, 3:5] = hx('#c02a2a') if not fire else hx('#fff0a0')
    return Image.fromarray(a)


def tail_piece():
    """the boom section that breaks away (falls, spinning, and explodes on the cobbles)"""
    S = Sprite(64, 44)
    S.part(S.limb([(4, 34), (52, 28)], 10, 7), HULLD, bulge=0.8)
    S.part(S.poly([(40, 28), (46, 2), (56, 0), (58, 30)]), HULLD, bulge=0.6)
    S.part(S.poly([(30, 33), (54, 31), (52, 36), (32, 37)]), HULLD, bulge=0.4)
    S.part(S.poly([(0, 26), (6, 28), (2, 32), (7, 35), (1, 40)]), HULLD, bulge=0.3)
    S.finish(); return S.img()


def searchlight_lamp(on=True):
    c = np.zeros((6, 8, 4), np.uint8)
    c[1:5, 1:7] = hx('#fff4c0' if on else '#5a5040'); c[2:4, 2:6] = hx('#ffffff' if on else '#7a7060')
    return Image.fromarray(c)


# ---------------- CROW (the first traitor) ----------------
CPAL = {'O': '#0c0a10', '1': '#1a1622', '2': '#2a2436', '3': '#3e3650', '4': '#5a5070',
        'k': '#3a2220', 'a': '#9a5a44', 'b': '#c8805e', 'c': '#e0a07a', 'd': '#f0c4a0',
        'G': '#c02020', 'H': '#ff5a4a', 'g': '#5a0c10', 'm': '#5a1a1a', 'w': '#ffffff'}
# 15 × 15, facing left; slicked black hair swept back into feather points, hooked nose, red round lenses, a thin smile
CROW_HEAD = [
    "....OOOOOO.....",
    "..OO3443221OO..",
    ".O3443322211OO.",
    "O34433222111O1O",
    "O3332222111O.OO",
    ".kdd221211O....",
    "kdccd2GHg1O....",
    "kccdkGGGg1O....",
    ".kbcc1gg1O.....",
    "kbbcccc21O.....",
    "kabmmmcc1O.....",
    ".kabbbbb1O.....",
    "..kaaab1O......",
    "...kkkkO.......",
    "...............",
]
CROW_SHOT = {6: "kdccd2GHg1O....", 7: "kccdkwGGg1O...."}   # the glint when he fires


def crow(pose='lean', fire=0):
    """CROW leaning out of the door, gripping the frame, long rifle levelled (waist up), 56 × 44.
    pose lean (aim ahead-down), duck (pulled back), hit (thrown back, lenses cracked)"""
    S = Sprite(64, 48)
    COAT = M('#2a2436', top=5, tex=0.02)
    FEATH = M('#1e1a28', top=4)
    RIFLE = M('#5a3a26', top=5)
    lean = {'lean': 0, 'duck': 8, 'hit': 10}[pose]
    bx = 34 + lean
    # body: a long black coat, the feather collar
    S.part(S.limb([(bx + 6, 46), (bx + 2, 30), (bx - 2, 22)], 13, 11), COAT, bulge=1.4, group=1)
    S.part(S.poly([(bx - 9, 20), (bx + 8, 16), (bx + 10, 26), (bx - 6, 28)]), FEATH, bulge=0.6, group=2)
    for k in range(5):     # feather points
        S.part(S.poly([(bx - 9 + k * 4, 24), (bx - 8 + k * 4, 30 + (k % 2) * 2), (bx - 5 + k * 4, 26)]), FEATH, bulge=0.3, group=2)
    # far hand on the door frame
    S.part(S.ell(bx + 12, 18, 3, 3), M('#2a2a30', top=5), bulge=0.5, group=3)
    if pose != 'duck':
        # the rifle: long barrel to the left, stock at the shoulder
        rx = bx - 6
        ang = math.radians(196 if pose == 'lean' else 160)
        ex, ey = rx + math.cos(ang) * 34, 26 + math.sin(ang) * 34
        S.part(S.limb([(rx + 6, 27), (rx - 6, 28)], 5), RIFLE, bulge=0.6, group=4)
        S.part(S.limb([(rx - 4, 27), (ex, ey)], 2.5), STEEL, bulge=0.4, group=4)
        S.part(S.limb([(rx - 6, 25), (rx - 14, 24)], 3.5), GUNM, bulge=0.5, group=4)   # scope
        S.part(S.ell(rx - 8, 30, 3, 3), M('#2a2a30', top=5), bulge=0.5, group=5)       # near hand on the stock
    S.finish()
    rows = [r for r in CROW_HEAD]
    if fire:
        for j, r in CROW_SHOT.items():
            rows[j] = r
    if pose == 'hit':
        rows[6] = "kdccd2GwG1O...."; rows[10] = "kabmOmcc1O....."
    hx0, hy0 = bx - 12, 4 + (2 if pose == 'duck' else 0)
    im = S.img(); a = np.array(im)
    for j, r in enumerate(rows):
        for i, ch in enumerate(r):
            if ch in CPAL and 0 <= hy0 + j < 48 and 0 <= hx0 + i < 64:
                a[hy0 + j, hx0 + i] = hx(CPAL[ch])
    mz = None
    if pose != 'duck':
        mz = (bx - 6 + math.cos(math.radians(196 if pose == 'lean' else 160)) * 36, 26 + math.sin(math.radians(196 if pose == 'lean' else 160)) * 36)
    return Image.fromarray(a), mz


def build(add, meta):
    for st in range(3):
        add('b.hull.%d' % st, hull(st), 98, 50)
    for k in range(4):
        add('b.rotor.%d' % k, rotor(k), 98, 6)
        add('b.trot.%d' % k, tail_rotor(k), 12, 12)
    for ai in range(5):
        im, pv, mz = chin_gun(ai)
        add('b.gun.%d' % ai, im, pv[0], pv[1])
        meta['b.gun.%d' % ai] = {'mz': [round(mz[0] - pv[0]), round(mz[1] - pv[1])]}
    for f in range(2):
        add('b.pod.%d' % f, pod(f), 4, 8)
    add('b.tail', tail_piece(), 32, 30)
    add('b.lamp', searchlight_lamp(True), 4, 3)
    for pose in ('lean', 'duck', 'hit'):
        for f in ((0, 1) if pose == 'lean' else (0,)):
            im, mz = crow(pose, f)
            key = 'b.crow.%s%s' % (pose, f if pose == 'lean' else '')
            add(key, im, 40, 46)
            if mz:
                meta[key] = {'mz': [round(mz[0] - 40), round(mz[1] - 46)]}
    # where the pieces sit on the hull (relative to the hull anchor 98,50)
    meta['b.hull.0'] = {'rotor': [-14, -40], 'trot': [83, -10], 'gun': [-68, 22], 'pod': [-28, 16], 'lamp': [-40, 34],
                        'door': [-22, 14], 'tail': [56, -12], 'nose': [-90, 12], 'rope': [-16, 14]}


# ---------------- the mid-boss: the MURDER's hearse with a coffin gun on the roof ----------------
def hearse(state=0):
    """128 × 52, facing left. state 0 whole, 1 shot up, 2 burning wreck. anchor (64, 50) = the ground under its middle"""
    S = Sprite(132, 54)
    body = M('#2e2a38', gloss=0.35, top=5) if state < 2 else M('#1e1416', gloss=0.2, top=4)
    chrome = M('#b8bcc8', gloss=1.0, top=6)
    glass = Ramp(['#0a0a14', '#141a26', '#1e2838', '#2a384c', '#3a4c64', '#5a7090', '#a8c8e0'], gloss=1.0)
    cur = Ramp(['#1a0608', '#3a0c12', '#5a1420', '#7a1c2a', '#9a2836', '#b83a44', '#d85a5a'])
    # the long body: low hood in front (left), tall rear cabin
    S.part(S.poly([(4, 34), (10, 28), (30, 26), (40, 14), (124, 12), (128, 20), (128, 44), (2, 44)]), body, bulge=2.0, group=1)
    if state < 2:
        S.part(S.poly([(42, 16), (58, 16), (58, 27), (34, 27)]), glass, bulge=0.5, group=2)
        S.part(S.rect(62, 16, 22, 11), glass, bulge=0.5, group=2)
        S.part(S.rect(88, 16, 34, 11), cur, bulge=0.6, group=3)          # the curtained back
        for x in range(90, 122, 4):
            S.crease([(x, 17), (x, 26)])
    # landau bars (the S-shaped chrome on the rear quarter)
    S.part(S.limb([(96, 30), (104, 33), (112, 30), (118, 34)], 2), chrome, bulge=0.3, group=4)
    S.part(S.rect(2, 38, 126, 3), chrome, bulge=0.3, group=5)              # the chrome belt
    S.part(S.rect(0, 30, 6, 8), chrome, bulge=0.5, group=6)                # grille
    S.part(S.rect(2, 31, 3, 3), M('#ffe8a0', top=6) if state < 2 else M('#3a2a2a', top=3), bulge=0.2, group=7)
    for wx in (22, 106):
        S.part(S.ell(wx, 45, 8, 8), M('#18141c', top=4), bulge=0.8, group=8)
        S.part(S.ell(wx, 45, 4, 4), chrome, bulge=0.4, group=9)
    S.crease([(60, 14), (60, 40)]); S.crease([(86, 14), (86, 40)])
    if state >= 1:
        for (x, y) in ((50, 34), (74, 22), (100, 36), (116, 20), (30, 32)):
            S.tones(S.ell(x, y, 2, 2) & S.drawn(), -9)
    S.finish()
    a = np.array(S.img())
    if state == 1:
        for (x, y) in ((48, 20), (70, 21)):
            for d in range(-4, 5):
                if 0 <= y + d // 2 < 54 and 0 <= x + d < 132:
                    a[y + d // 2, x + d] = hx('#d8f0ff')
    return Image.fromarray(a)


def coffin(k=0, fire=0):
    """the coffin strapped on the roof: k 0 shut, 1 lid lifting, 2 open with the gatling out (fire 0/1 spins it).
    anchor (26, 50) = where it sits on the roof"""
    O = 20
    S = Sprite(52, 52)
    wood = M('#5a2a1e', gloss=0.5, top=6)
    brass = M('#c8a040', gloss=0.9, top=6)
    S.part(S.poly([(4, 22 + O), (10, 16 + O), (44, 16 + O), (48, 22 + O), (44, 30 + O), (10, 30 + O)]), wood, bulge=1.0, group=1)
    for x in (16, 36):
        S.part(S.rect(x, 16 + O, 2, 14), brass, bulge=0.3, group=2)
    if k == 0:
        S.part(S.poly([(6, 18 + O), (12, 12 + O), (42, 12 + O), (46, 18 + O)]), wood, bulge=0.6, group=3, lift=0.1)
        S.part(S.ell(26, 15 + O, 3, 2), brass, bulge=0.3, group=4)
    else:
        ang = 0.45 if k == 1 else 1.15
        hx0, hy0 = 46, 16 + O
        dx, dy = -math.cos(ang), -math.sin(ang)
        nx, ny = dy, -dx
        if ny > 0:
            nx, ny = -nx, -ny
        pts = [(hx0, hy0), (hx0 + dx * 38, hy0 + dy * 38), (hx0 + dx * 38 + nx * 6, hy0 + dy * 38 + ny * 6), (hx0 + nx * 6, hy0 + ny * 6)]
        S.part(S.poly(pts), wood, bulge=0.5, group=3)
        if k == 2:
            S.part(S.ell(30, 16 + O, 7, 6), M('#3a3a44', gloss=0.9, top=6), bulge=0.7, group=5)
            S.part(S.limb([(26, 15 + O), (4, 18 + O)], 7, 6), M('#7a7a8a', gloss=1.0, top=6), bulge=0.7, group=6)
            for j in range(3):
                S.crease([(26, 13 + j * 2 + fire + O), (6, 16 + j * 2 + fire + O)])
    S.finish(); im = S.img()
    mz = (2, 18 + O) if k == 2 else None
    return im, mz


def build_mid(add, meta):
    for st in range(3):
        add('h.body.%d' % st, hearse(st), 64, 52)
    for k in range(3):
        for f in ((0, 1) if k == 2 else (0,)):
            im, mz = coffin(k, f)
            key = 'h.coffin.%d%s' % (k, f if k == 2 else '')
            add(key, im, 26, 50)
            if mz:
                meta[key] = {'mz': [mz[0] - 26, mz[1] - 50]}
    meta['h.body.0'] = {'coffin': [30, -40], 'door': [52, -24]}
