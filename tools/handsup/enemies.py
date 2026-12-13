"""HANDS UP! — Baron Hoard's private army (the Hoard Guard): tall shakos with brass plates, crimson coats, white
cross-belts, big moustaches. They are proud of their weapons, so losing one to a pickpocket is the end of them: the
"stolen!" double-take, then HANDS UP! (they surrender, shaking), then the cuffs. Same rig as Nico (nico.py).
Three kinds in stage 1: the musketeer (blunderbuss), the heavy (gatling), the grenadier (rocket tube)."""
import math
from pix import Layer, R
import nico
from nico import W, H, OX, OY, draw_leg, ground_y, arm, rad

COAT = R('#b02a3c')
COAT_D = R('#8a1e30')
WHITE = R('#ece6d6')
BLACK = R('#3a3448')
TROUS = R('#3c3a5a')
BRASS = nico.BRASS

HKEY = {
    'o': '#22121e', 'R': '#e0506a', 'r': '#b02a3c', 'q': '#701628',
    'B': '#ffe08a', 'b': '#c89030', 'W': '#ffffff', 'w': '#c8c4d8',
    'K': '#3a3448', 'k': '#d89878', 's': '#f0bc98', 'S': '#ffe0c8', 'm': '#5a3020', 'M': '#8a5030', 'e': '#1e1236',
    'x': '#ffffff', 'p': '#c03040',
}
HEAD = [
    "......ow.......",
    ".....owWo......",
    ".....oWWo......",
    "....ooWwoo.....",
    "...orrrrrro....",
    "..oRRrrrrrqo...",
    "..oRrrBBrrqo...",
    "..oRrBbbBrqo...",
    "..oRrrBBrrqo...",
    "..oRrrrrrrqo...",
    "..oKKKKKKKKoo..",
    "..oKKKKKKKKKKo.",
    "..okkkkkkkkkko.",
    "..okssssseksSo.",
    "..okssssseSSSo.",
    "..oksssMMMMMMo.",
    "..okssmmmmmmmmo",
    "...okssssso....",
    "....okkkko.....",
]
NX, NY = 7, 19


def head_var(v):
    """the run-and-gun face (claude/bitbox-rungun-style.md): a plain dark dash for an eye in the shako's shadow,
    a big nose and the moustache do the work; the comic faces are the exceptions (bug eyes, bawling)"""
    rows = [list(r) for r in HEAD]
    if v == 'shock':      # the double-take: bug eyes, jaw dropped under the moustache
        rows[12][8] = 'k'; rows[13][7] = 'x'; rows[13][8] = 'x'; rows[13][9] = 'x'
        rows[14][7] = 'x'; rows[14][8] = 'x'; rows[14][9] = 'e'
        rows[17] = list("...okspppso....")
        rows[18] = list("....okppko.....")
    elif v == 'cry':      # surrendered: eyes squeezed shut, tears flying
        rows[13][9] = 's'; rows[14][8] = 'e'; rows[14][9] = 'e'; rows[13][7] = 'e'
        rows[12][14] = 'W'; rows[13][14] = 'W'; rows[15][2] = 'W'
        rows[17] = list("...okspsso....")
    elif v == 'angry':    # brow slammed down into the eye
        rows[12][8] = 'm'; rows[12][9] = 'm'; rows[12][10] = 'm'; rows[13][9] = 'e'
    return [''.join(r) for r in rows]


def shead(L, x, y, v='base'):
    rows = HEAD if v == 'base' else head_var(v)
    return L.stamp(int(round(x - NX)), int(round(y - NY)), rows, HKEY, group=50)


def body(L, hip, lean, big=1.0):
    a = rad(lean); up = (math.sin(a), -math.cos(a)); perp = (math.cos(a), math.sin(a))
    hl = 9.5 * big
    def P(u, v):
        return (hip[0] + up[0] * u * hl + perp[0] * v * big * 1.4, hip[1] + up[1] * u * hl + perp[1] * v * big * 1.4)
    # coat tails behind
    L.part(L.poly([P(0.2, -4.5), P(0.1, -1), P(-0.55, -3.5), P(-0.6, -7.5)]), COAT_D, s1=1, s2=2, group=21)
    L.part(L.poly([P(1.05, -5.0), P(1.05, 4.6), P(0.5, 5.4 if big > 1 else 4.8), P(-0.15, 5.2), P(-0.2, -5.4), P(0.5, -5.6)]), COAT, s1=1, s2=3, group=21)
    # cross-belts and the belt with its brass buckle
    L.paint(L.limb([P(0.98, -3.5), P(0.05, 3.5)], 1.6), WHITE.cols[3])
    L.paint(L.line1([P(0.98, -3.5), P(0.05, 3.5)]), WHITE.cols[4])
    L.paint(L.limb([P(-0.05, -5.4), P(-0.05, 5.2)], 1.8), WHITE.cols[2])
    bx, by = P(-0.05, 3.2)
    L.paint(L.rect(int(bx - 1), int(by - 1), 3, 3), BRASS.cols[3])
    L.dot(bx, by - 1, BRASS.cols[5])
    for u in (0.75, 0.5, 0.25):
        x, y = P(u, 4.0)
        L.dot(x, y, BRASS.cols[4])
    # epaulette with fringe
    ex, ey = P(1.0, -0.8)
    L.part(L.ell(ex, ey, 3.6 * big, 1.8), BRASS, s1=0, s2=1, group=22)
    for k in range(4):
        L.put(L.rect(int(ex - 3 * big + k * 2), int(ey + 1), 1, 2), BRASS.cols[2])
    sh = P(1.0, 0.5)
    neck = P(1.08, 1.2)
    return sh, neck, P


def soldier(kind, pose, t=0):
    """kind: musket | heavy | grenadier; pose: walk0-5, aim, fire, shock, up0, up1, cuffed, fly0-2, dead, crouch"""
    L = Layer(W, H)
    big = 1.25 if kind == 'heavy' else 1.0
    legw = 1.55 if kind == 'heavy' else 1.3
    lo = dict(near=(6, 6, 0), far=(-6, 4, 0))
    lean = 4
    if pose.startswith('walk'):
        i = int(pose[4:])
        ph = i / 6 * math.tau
        A = 26 if kind != 'heavy' else 18
        lo = dict(near=(math.sin(ph) * A, 14 + 18 * max(0, math.sin(ph + 1.6)), 6 * max(0, -math.sin(ph))),
                  far=(math.sin(ph + math.pi) * A, 14 + 18 * max(0, math.sin(ph + math.pi + 1.6)), 6 * max(0, -math.sin(ph + math.pi))))
    elif pose == 'crouch' or pose == 'fire_c':
        lo = dict(near=(70, 130, 0), far=(-5, 120, 0))
    elif pose in ('up0', 'up1', 'shock'):
        lo = dict(near=(12, 0, -6), far=(-12, 0, -6)) if pose != 'shock' else dict(near=(20, 30, 0), far=(-16, 10, 0))
        lean = -6 if pose == 'shock' else 0
    elif pose == 'cuffed':
        lo = dict(near=(70, 130, 0), far=(10, 140, 0))
        lean = 18
    elif pose.startswith('fly'):
        i = int(pose[3:])
        lo = dict(near=(40 + i * 10, 60 - i * 6, 30), far=(10 + i * 14, 80 - i * 8, 40))
        lean = -24 - i * 16
    elif pose.startswith('down'):
        j = int(pose[4:])
        lo = dict(near=(88, 20 + j * 30, 10 + j * 20), far=(82, 6, 0))
        lean = -96
    gy = max(ground_y((0, 0), *lo['far']), ground_y((0, 0), *lo['near']))
    hip = (OX, OY - gy - (6 if pose.startswith('fly') else 0)) if not pose.startswith('down') else (OX - 2, OY - 4)
    pants = TROUS
    boots = R('#2e2a3a')
    draw_leg(L, (hip[0] - 1.5, hip[1]), *lo['far'], near=False, pants=pants, boot=boots, cuff='#ece6d6', w=legw)
    draw_leg(L, (hip[0] + 1.5, hip[1] + .5), *lo['near'], near=True, pants=pants, boot=boots, cuff='#ece6d6', w=legw)
    L.part(L.ell(hip[0], hip[1] + .5, 4.6 * legw, 3.4), pants, s1=1, s2=2, group=10)
    a = rad(lean); up = (math.sin(a), -math.cos(a))
    hl = 9.5 * big
    shp = (hip[0] + up[0] * hl, hip[1] + up[1] * hl)
    bsh = (shp[0] - 3.5 * big, shp[1] + 1); fsh = (shp[0] + 1.6, shp[1] + 1.5)
    hv = 'shock' if pose.startswith('fly') else 'cry' if pose.startswith('down') else None
    hv = hv or {'shock': 'shock', 'up0': 'cry', 'up1': 'cry', 'cuffed': 'cry', 'dead': 'shock', 'fire': 'angry'}.get(pose, 'base')
    weapon = pose not in ('shock', 'up0', 'up1', 'cuffed') and not pose.startswith('fly') and not pose.startswith('down') and pose != 'dead'
    recoil = -2 if pose in ('fire', 'fire_c') else 0
    mz = None
    if pose in ('up0', 'up1'):
        j = 1 if pose == 'up1' else 0
        hb = (bsh[0] - 3, bsh[1] - 10 - j); hf = (fsh[0] + 4, fsh[1] - 10 + j)
        arm(L, bsh, hb, mat_up=COAT_D, bend_out=1, glove=False, group=30, w=5.6 * big)
        L.part(L.ell(hb[0], hb[1] - 1, 2.4, 2.6), WHITE, s1=0, s2=1, group=31)
        sh, neck, P = body(L, hip, lean, big)
        shead(L, neck[0], neck[1], hv)
        arm(L, fsh, hf, mat_up=COAT, bend_out=-1, glove=False, group=32, w=5.6 * big)
        L.part(L.ell(hf[0], hf[1] - 1, 2.4, 2.6), WHITE, s1=0, s2=1, group=33)
    elif pose == 'shock':
        hb = (bsh[0] - 6, bsh[1] + 2); hf = (fsh[0] + 7, fsh[1] - 4)
        arm(L, bsh, hb, mat_up=COAT_D, bend_out=1, glove=False, group=30, w=5.6 * big)
        L.part(L.ell(hb[0], hb[1], 2.4, 2.4), WHITE, s1=0, s2=1, group=31)
        sh, neck, P = body(L, hip, lean, big)
        shead(L, neck[0], neck[1], hv)
        arm(L, fsh, hf, mat_up=COAT, bend_out=1, glove=False, group=32, w=5.6 * big)
        L.part(L.ell(hf[0], hf[1], 2.4, 2.4), WHITE, s1=0, s2=1, group=33)
    elif pose == 'cuffed':
        hb = (hip[0] - 4, hip[1] - 2); hf = (hip[0] - 3, hip[1] - 1)
        arm(L, bsh, hb, mat_up=COAT_D, bend_out=-1, glove=False, group=30, w=5.6 * big)
        sh, neck, P = body(L, hip, lean, big)
        shead(L, neck[0], neck[1], hv)
        arm(L, fsh, hf, mat_up=COAT, bend_out=-1, glove=False, group=32, w=5.6 * big)
        L.part(L.ell(hf[0] - 1, hf[1], 3.0, 2.0), R('#c8ccd8'), s1=0, s2=1, group=34)
    elif not weapon:
        hb = (bsh[0] - 7, bsh[1] - 5); hf = (fsh[0] + 2, fsh[1] - 9)
        arm(L, bsh, hb, mat_up=COAT_D, bend_out=1, glove=False, group=30, w=5.6 * big)
        sh, neck, P = body(L, hip, lean, big)
        shead(L, neck[0], neck[1], hv)
        arm(L, fsh, hf, mat_up=COAT, bend_out=-1, glove=False, group=32, w=5.6 * big)
    else:
        sh, neck, P = None, None, None
        if kind == 'musket':
            grip = (fsh[0] + 4 + recoil, fsh[1] + 5)
            hf = (grip[0] - 1, grip[1] + 1); hb = (grip[0] + 7, grip[1] + 1)
            arm(L, bsh, hb, mat_up=COAT_D, bend_out=-1, glove=False, group=30, w=5.6)
            L.part(L.ell(hb[0], hb[1], 2.2, 2.0), WHITE, s1=0, s2=1, group=31)
            sh, neck, P = body(L, hip, lean, big)
            shead(L, neck[0], neck[1], hv)
            mz = nico.gun_blunder(L, grip, 0, 0)
        elif kind == 'heavy':
            grip = (fsh[0] + 3 + recoil, fsh[1] + 8)
            hf = (grip[0] - 2, grip[1] + 1); hb = (grip[0] + 6, grip[1] - 1)
            arm(L, bsh, hb, mat_up=COAT_D, bend_out=-1, glove=False, group=30, w=6.6)
            sh, neck, P = body(L, hip, lean, big)
            shead(L, neck[0], neck[1], hv)
            mz = nico.gun_gatling(L, grip, 0, 0, t)
        else:
            grip = (fsh[0] + 2 + recoil, fsh[1] + 2)
            hf = (grip[0] + 1, grip[1] + 2); hb = (grip[0] + 9, grip[1] + 2)
            arm(L, bsh, hb, mat_up=COAT_D, bend_out=-1, glove=False, group=30, w=5.6)
            sh, neck, P = body(L, hip, lean, big)
            shead(L, neck[0], neck[1], hv)
            mz = nico.gun_rocket(L, grip, 0, 0)
        arm(L, fsh, hf, mat_up=COAT, bend_out=1, glove=False, group=32, w=5.6 * big)
        L.part(L.ell(hf[0], hf[1], 2.2, 2.0), WHITE, s1=0, s2=1, group=33)
    L.finish()
    return L, mz


POSES = ['walk%d' % i for i in range(6)] + ['aim', 'fire', 'crouch', 'fire_c', 'shock', 'up0', 'up1', 'cuffed'] + ['fly%d' % i for i in range(6)] + ['down0', 'down1']
KINDS = ['musket', 'heavy', 'grenadier']
