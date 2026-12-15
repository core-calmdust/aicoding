"""CLOSING TIME — the people: Belle the bouncer and the customers she throws out.
One rig draws everyone standing up, at 1x, facing right, the ground point (between the feet) at (OX, OY):
legs (thigh, bend, foot per leg, as in tools/handsup/nico.py), a short wide torso, two arms reaching for given
hand points, and a head built from parts with the face put in pixel by pixel (dot eyes, a 2-px mouth).
The lying and flying frames are the same drawings turned a quarter (build.py), so a body keeps its look in the air.
The scale and the lines follow claude/bitbox-rungun-style.md (standing 40–42 px, closed near-black outline)."""
import math
from pix import Layer, R, hx

W, H = 76, 76
OX, OY = 38, 70
THIGH, SHIN = 7.0, 6.6
TL = 9.0


def rad(d):
    return math.radians(d)


# ---------------- who is who ----------------
SKIN = R('#f6c4a0'); SKIN2 = R('#e0a07a'); SKIN3 = R('#b87a56')
P = {
    'belle': dict(skin=SKIN, shirt=R('#efe6d2'), vest=R('#3c3450'), pants=R('#7a2a40'), boot=R('#7c4628'), sole=R('#3a2216'),
                  hair=R('#2c2c5c'), band=R('#e2343e'), glove=R('#2e2a36'), w=1.0, sleeve='short'),
    'sot': dict(skin=SKIN2, shirt=R('#e8ecf4'), stripe='#3a58a8', pants=R('#2c3a6a'), boot=R('#4a3428'), sole=R('#241812'),
                hair=R('#a87a3c'), cap=R('#f2f2f6'), nose='#e05a58', w=1.12, belly=1, sleeve='long'),
    'rowdy': dict(skin=SKIN3, shirt=R('#4a8a3a'), pants=R('#6a4a2c'), boot=R('#3a2a20'), sole=R('#1e1410'),
                  hair=R('#2a1a14'), stache=R('#2a1a14'), w=1.12, bald=1, sleeve='tank', tattoo='#3a5a8a'),
    'slinger': dict(skin=SKIN, shirt=R('#d8d0b8'), vest=R('#a83a2a'), check='#6a1e18', pants=R('#4a4450'), boot=R('#2a2028'), sole=R('#141014'),
                    hair=R('#5a3a20'), bowler=R('#3a3038'), stache=R('#5a3a20'), w=1.0, sleeve='long'),
    'lug': dict(skin=SKIN2, shirt=R('#c0303a'), plaid='#6a1420', pants=R('#3a4a5a'), boot=R('#4a3020'), sole=R('#20140e'),
                hair=R('#6a3a1c'), beanie=R('#3a7a8a'), beard=R('#6a3a1c'), w=1.55, belly=1, sleeve='long'),
    'mo': dict(skin=SKIN2, shirt=R('#d8d4cc'), vest=R('#f4f0e6'), pants=R('#3a3440'), boot=R('#2a2028'), sole=R('#141014'),
               hair=R('#b8b4c0'), stache=R('#b8b4c0'), w=1.15, belly=1, sleeve='long'),
}
GLASS = R('#c8e0d8'); BEER = R('#f0b030'); FOAM = R('#fffaf0'); WOOD = R('#9a5a2c')


def leg_pts(hip, thigh_deg, bend_deg):
    hx_, hy_ = hip
    a = rad(thigh_deg)
    kx, ky = hx_ + math.sin(a) * THIGH, hy_ + math.cos(a) * THIGH
    b = rad(thigh_deg - bend_deg)
    ax, ay = kx + math.sin(b) * SHIN, ky + math.cos(b) * SHIN
    return (kx, ky), (ax, ay)


def ground_y(thigh, bend, foot):
    knee, ank = leg_pts((0, 0), thigh, bend)
    f = rad(foot)
    return max(ank[1] + 2.5 + math.sin(f) * 7.5 + 1.6, ank[1] + 2.5 - math.sin(f) * 3.0 + 1.8)


def draw_leg(L, c, hip, thigh, bend, foot, near, w):
    knee, ank = leg_pts(hip, thigh, bend)
    g = 10 if near else 11
    L.part(L.limb([hip, knee], 7.4 * w, 6.6 * w), c['pants'], s1=1, s2=3, group=g)
    L.part(L.limb([knee, ank], 6.6 * w, 6.0 * w), c['pants'], s1=1, s2=3, group=g)
    f = rad(foot)
    ax, ay = ank
    bl = 7.8 + (w - 1) * 3
    tx, ty = ax + math.cos(f) * bl, ay + 2.5 + math.sin(f) * bl
    hx0, hy0 = ax - math.cos(f) * 3.2, ay + 2.5 - math.sin(f) * 3.2
    nx, ny = -math.sin(f), math.cos(f)
    boot = L.poly([(ax - 3.4 * w, ay - 3.2), (ax + 3.2 * w, ay - 3.2), (tx + nx * -2.8, ty + ny * -2.8), (tx + 1, ty),
                   (tx + nx * 1.6, ty + ny * 1.6), (hx0 + nx * 1.8, hy0 + ny * 1.8), (hx0 - nx * 2.4, hy0 - ny * 2.4)])
    L.part(boot, c['boot'], s1=1, s2=3, group=g + 2)
    L.part(L.limb([(hx0 + nx * 1.8, hy0 + ny * 1.8), (tx + nx * 1.6, ty + ny * 1.6)], 2.0), c['sole'], s1=0, s2=1, rim=False, group=g + 2)


def arm(L, c, sh, hand, bend_out=1, group=30, back=False, fist=True, w=1.0):
    dx, dy = hand[0] - sh[0], hand[1] - sh[1]
    dist = math.hypot(dx, dy) or 1
    seg = 6.0 * (1 + (w - 1) * 0.4)
    if dist > seg * 2 - 0.2:   # stretched: keep the hand where it was asked, the arm straight
        el = ((sh[0] + hand[0]) / 2, (sh[1] + hand[1]) / 2)
    else:
        h = math.sqrt(max(0, seg ** 2 - (dist / 2) ** 2))
        nx, ny = -dy / dist * bend_out, dx / dist * bend_out
        el = ((sh[0] + hand[0]) / 2 + nx * h, (sh[1] + hand[1]) / 2 + ny * h)
    up = c['shirt'] if c['sleeve'] != 'tank' else c['skin']
    aw = 6.2 * w
    if c['sleeve'] == 'long':
        L.part(L.limb([sh, el], aw, aw - 0.4), up, s1=1, s2=2, group=group)
        L.part(L.limb([el, hand], aw - 0.4, aw - 1.0), up, s1=1, s2=2, group=group)
    else:
        if c['sleeve'] == 'short':
            mid = (sh[0] + (el[0] - sh[0]) * 0.55, sh[1] + (el[1] - sh[1]) * 0.55)
            L.part(L.limb([sh, el], aw - 0.4, aw - 0.8), c['skin'], s1=1, s2=2, group=group)
            L.part(L.limb([sh, mid], aw + 0.6), c['shirt'], s1=1, s2=2, group=group)
        else:
            L.part(L.limb([sh, el], aw, aw - 0.6), c['skin'], s1=1, s2=2, group=group)
            if c.get('tattoo') and not back:
                m = ((sh[0] + el[0]) / 2, (sh[1] + el[1]) / 2)
                L.paint(L.rect(round(m[0]) - 1, round(m[1]) - 1, 2, 2), c['tattoo'])
        L.part(L.limb([el, hand], aw - 0.6, aw - 1.0), c['skin'], s1=1, s2=2, group=group)
    hm = c.get('glove') or c['skin']
    L.part(L.ell(hand[0], hand[1], 3.4 * (1 + (w - 1) * .5), 3.2 * (1 + (w - 1) * .5)), hm, s1=1, s2=2, group=group + 1)
    if not fist:
        L.part(L.limb([(hand[0], hand[1]), (hand[0] + 3.5, hand[1] - 1.5)], 2.2), hm, s1=0, s2=1, group=group + 1)
    return el


def torso(L, c, hip, lean):
    a = rad(lean)
    up = (math.sin(a), -math.cos(a)); perp = (math.cos(a), math.sin(a))
    w = c['w']

    def Pt(u, v):
        return (hip[0] + up[0] * u * TL + perp[0] * v, hip[1] + up[1] * u * TL + perp[1] * v)
    fb = 6.8 * w + (2.4 if c.get('belly') else 0)
    body = L.poly([Pt(1.12, -7.0 * w), Pt(1.12, 6.0 * w), Pt(0.6, fb), Pt(0.15, fb - 0.4), Pt(-0.32, 6.2 * w), Pt(-0.32, -6.4 * w), Pt(0.4, -7.2 * w)])
    L.part(body, c['shirt'], s1=1, s2=4, group=21)
    if c.get('stripe'):
        for u in (0.85, 0.55, 0.25, -0.05):
            L.paint(L.line1([Pt(u, -7 * w), Pt(u, 7 * w + 3)]), c['stripe'])
    if c.get('plaid'):
        for u in (0.8, 0.35):
            L.paint(L.line1([Pt(u, -8 * w), Pt(u, 9 * w)]), c['plaid'])
        for v in (-4, 0, 4):
            L.paint(L.line1([Pt(1.1, v * w), Pt(-0.3, v * w)]), c['plaid'])
    if c.get('vest'):
        vest = L.poly([Pt(1.15, -7.4 * w), Pt(1.15, 1.6), Pt(0.35, 2.6), Pt(-0.3, 3.0), Pt(-0.34, -6.6 * w), Pt(0.4, -7.4 * w)])
        L.part(vest & body, c['vest'], s1=1, s2=3, group=22)
        if c.get('check'):
            L.paint(vest & body & (((L.xx // 2) + (L.yy // 2)) % 2 == 0), c['check'])
        L.paint(L.line1([Pt(0.9, 2.4), Pt(-0.25, 3.6)]), c['shirt'].cols[1])
    # belt
    L.paint(L.line1([Pt(-0.12, -6 * w), Pt(-0.12, fb)]), '#3a2418')
    L.paint(L.rect(round(Pt(-0.12, 2.5)[0]), round(Pt(-0.12, 2.5)[1]) - 1, 2, 2), '#e6b23a')
    sh = Pt(1.0, 0)
    neck = (sh[0] + up[0] * 1.6 + 0.5, sh[1] + up[1] * 1.6)
    return sh, neck, Pt


def head(L, c, kind, neck, var='base', group=50, tilt=0):
    """head from parts; face put in by hand: dot eyes, 2-px mouth (rungun-style §2.5)"""
    cx, cy = neck[0] + 0.8, neck[1] - 7.4
    w = 1.0 + (c['w'] - 1) * 0.35
    sk = c['skin']
    # the back of the head / hair mass first
    hair = c['hair']
    if not c.get('bald'):
        L.part(L.ell(cx - 1.4, cy - 0.8, 6.8 * w, 7.0), hair, s1=1, s2=3, group=group + 1)
    L.part(L.ell(cx + 0.6, cy + 0.4, 6.2 * w, 6.8), sk, s1=1, s2=3, group=group)
    # nose and jaw
    L.part(L.ell(cx + 6.2 * w, cy + 1.2, 1.6, 1.8), sk, s1=0, s2=1, group=group)
    L.part(L.ell(cx + 2.2, cy + 4.6, 4.4 * w, 2.6), sk, s1=1, s2=2, group=group)
    ex, ey = round(cx + 3.4 * w), round(cy)
    if kind == 'belle':
        # bob: hair over the back half, a fringe; the red bandana band
        L.part(L.poly([(cx - 7, cy - 4), (cx + 5, cy - 7.5), (cx + 6.5, cy - 3), (cx + 2, cy - 3.4), (cx - 1, cy - 1), (cx - 2, cy + 5), (cx - 7.8, cy + 6.5), (cx - 8, cy)]), hair, s1=1, s2=3, group=group + 1)
        L.part(L.limb([(cx - 7.2, cy - 2.6), (cx + 5.8, cy - 5.4)], 2.8), c['band'], s1=0, s2=1, group=group + 2)
        L.part(L.limb([(cx - 7.4, cy - 2.4), (cx - 10.5, cy + 1.6)], 2.0, 1.4), c['band'], s1=0, s2=1, group=group + 2)
        L.part(L.limb([(cx - 7.4, cy - 2.0), (cx - 9.5, cy + 3.8)], 1.8, 1.2), c['band'], s1=0, s2=1, group=group + 2)
    elif kind == 'sot':
        L.part(L.poly([(cx - 6.5, cy - 3), (cx + 6, cy - 4.2), (cx + 6.4, cy - 6.4), (cx - 5.8, cy - 6)]), c['cap'], s1=1, s2=2, group=group + 2)
        L.part(L.ell(cx - 0.2, cy - 6.8, 6.2, 2.6), c['cap'], s1=1, s2=2, group=group + 2)
        L.paint(L.line1([(cx - 6.4, cy - 4.2), (cx + 6, cy - 5.2)]), '#3a58a8')
    elif kind == 'rowdy':
        L.part(L.ell(cx + 4.4, cy + 2.8, 3.2, 1.6), c['stache'], s1=0, s2=1, group=group + 2)
        L.part(L.limb([(cx + 2, cy + 3), (cx - 0.5, cy + 5.5)], 1.8, 1.2), c['stache'], s1=0, s2=1, group=group + 2)
        L.dot(cx - 1, cy - 4, sk.cols[5]); L.dot(cx, cy - 4.6, sk.cols[5])
        L.part(L.ell(cx - 5.4, cy + 0.6, 1.4, 2.0), sk, s1=0, s2=1, group=group + 3)   # ear
    elif kind == 'slinger':
        L.part(L.ell(cx + 0.2, cy - 5.2, 6.4, 3.8), c['bowler'], s1=1, s2=2, group=group + 2)
        L.part(L.limb([(cx - 8, cy - 2.6), (cx + 7.6, cy - 3.6)], 1.8), c['bowler'], s1=0, s2=1, group=group + 2)
        L.paint(L.line1([(cx - 5.6, cy - 3.6), (cx + 6, cy - 4.4)]), '#8a2a2a')
        L.part(L.limb([(cx + 3, cy + 2.8), (cx + 6.4, cy + 2.4)], 1.2), c['stache'], s1=0, s2=1, group=group + 3)
    elif kind == 'lug':
        L.part(L.ell(cx - 0.6, cy - 4.8, 7.0 * w, 4.4), c['beanie'], s1=1, s2=2, group=group + 2)
        L.part(L.limb([(cx - 7.4, cy - 2.4), (cx + 6.8, cy - 3.0)], 2.6), c['beanie'], s1=0, s2=1, group=group + 2)
        L.part(L.poly([(cx - 1.5, cy + 2.4), (cx + 6.8, cy + 2.2), (cx + 5.6, cy + 7.4), (cx + 0.5, cy + 9.4), (cx - 3, cy + 6)]), c['beard'], s1=1, s2=2, group=group + 3)
    elif kind == 'mo':
        L.part(L.ell(cx + 4.2, cy + 2.8, 3.0, 1.6), c['stache'], s1=0, s2=1, group=group + 2)
    # the face, by hand
    line = '#1a0c10'
    if var in ('base', 'angry', 'dazed', 'grin', 'swear'):
        L.put(L.rect(ex, ey, 1, 2), line)
        if var == 'angry':
            L.put(L.line1([(ex - 2, ey - 2), (ex + 1, ey - 1)]), line)
        else:
            L.put(L.rect(ex - 1, ey - 2, 3, 1), sk.cols[1])
    elif var == 'shock':   # the double take: white, round eyes, sweat
        L.put(L.rect(ex - 1, ey - 1, 3, 3), '#ffffff'); L.dot(ex, ey, line)
        L.put(L.rect(ex - 1, ey - 2, 3, 1), line)
        L.dot(cx - 3, cy - 6, '#a8e8ff'); L.dot(cx - 4, cy - 5, '#a8e8ff')
    elif var == 'hurt':   # > < squeezed shut
        L.put(L.line1([(ex - 1, ey - 1), (ex + 1, ey), (ex - 1, ey + 1)]), line)
    elif var == 'ko':     # x eyes
        L.put(L.line1([(ex - 1, ey - 1), (ex + 1, ey + 1)]), line); L.put(L.line1([(ex - 1, ey + 1), (ex + 1, ey - 1)]), line)
    my = round(cy + 4.2)
    mx = round(cx + 4.0 * w)
    if var in ('shock', 'hurt', 'swear', 'angry') or var == 'grin':
        if var == 'grin':
            L.put(L.line1([(mx - 2, my - 1), (mx, my), (mx + 1, my - 1)]), sk.cols[0])
        else:
            L.put(L.rect(mx - 1, my - 1, 3, 3), '#7a1828'); L.put(L.rect(mx - 1, my - 1, 3, 1), line)
    elif not c.get('stache') and not c.get('beard'):
        L.put(L.rect(mx - 1, my, 2, 1), sk.cols[1])
    if var == 'dazed':
        L.put(L.rect(ex - 1, ey - 2, 3, 1), sk.cols[1])
    if c.get('nose'):
        L.dot(cx + 6.4 * w, cy + 1.4, c['nose']); L.dot(cx + 6.4 * w, cy + 0.4, c['nose'])
    L.dot(cx + 5.2 * w, cy + 2.6, sk.cols[5])   # the white glint on the cheekbone
    return cx, cy


def person(kind, pose):
    """pose: legs near/far (thigh, bend, foot), lift, lean, hands f/b (offsets from the shoulder), face, extra props"""
    c = P[kind]; w = c['w']
    L = Layer(W, H)
    near, far = pose['near'], pose['far']
    gy = max(ground_y(*far), ground_y(*near))
    hip = (OX + pose.get('hipdx', 0), OY - gy - pose.get('lift', 0))
    lean = pose.get('lean', 6)
    a = rad(lean); up = (math.sin(a), -math.cos(a))
    shp = (hip[0] + up[0] * TL, hip[1] + up[1] * TL)
    bsh = (shp[0] - 4.0 * w, shp[1] + 1.4); fsh = (shp[0] + 2.6 * w, shp[1] + 1.8)
    hb = pose.get('hb', (-2, 9)); hf = pose.get('hf', (2, 9))
    hand_b = (bsh[0] + hb[0] * (1 + (w - 1) * .3), bsh[1] + hb[1]); hand_f = (fsh[0] + hf[0] * (1 + (w - 1) * .3), fsh[1] + hf[1])
    arm(L, c, bsh, hand_b, bend_out=pose.get('bb', -1), group=30, back=True, w=w)
    draw_leg(L, c, (hip[0] - 2.4 * w, hip[1]), *far, near=False, w=w)
    draw_leg(L, c, (hip[0] + 2.4 * w, hip[1] + 0.5), *near, near=True, w=w)
    L.part(L.ell(hip[0], hip[1] + 0.5, 6.2 * w, 3.8), c['pants'], s1=1, s2=2, group=10)
    sh, neck, Pt = torso(L, c, hip, lean)
    hx_, hy_ = head(L, c, kind, (neck[0] + pose.get('hdx', 0), neck[1] + 1 + pose.get('hdy', 0)), pose.get('face', 'base'))
    if pose.get('mug') == 'b':
        mug(L, hand_b)
    arm(L, c, fsh, hand_f, bend_out=pose.get('fb', 1), group=32, fist=pose.get('fist', True), w=w)
    if pose.get('mug') == 'f':
        mug(L, hand_f)
    L.finish()
    return L, dict(hf=(hand_f[0] - OX, hand_f[1] - OY), hb=(hand_b[0] - OX, hand_b[1] - OY), head=(hx_ - OX, hy_ - OY), hip=(hip[0] - OX, hip[1] - OY))


def mug(L, at):
    x, y = at[0] + 1, at[1] - 4
    L.part(L.rect(x - 2.5, y - 3, 6, 8), GLASS, s1=0, s2=1, group=70)
    L.paint(L.rect(x - 2, y - 1, 5, 5), BEER.cols[3]); L.paint(L.rect(x - 2, y - 1, 1, 5), BEER.cols[4])
    L.part(L.ell(x + 0.5, y - 3.2, 3.4, 1.6), FOAM, s1=0, s2=1, rim=False, group=71)
    L.part(L.limb([(x + 3.8, y - 1), (x + 5.2, y + 1), (x + 3.8, y + 3)], 1.4), GLASS, s1=0, s2=1, group=70)


# ---------------- the poses ----------------
WALK = [(26, 10, 0), (8, 22, 4), (-10, 18, 2), (-26, 12, -4), (-30, 44, 24), (-6, 74, 40), (20, 60, 24), (32, 26, 6)]


def walk_pose(ph):
    i = int(ph) % 8; j = (i + 1) % 8; t = ph - int(ph)
    return tuple(WALK[i][k] * (1 - t) + WALK[j][k] * t for k in range(3))


STAND = dict(near=(12, 8, 0), far=(-12, 6, 0))


def poses_belle():
    out = {}
    for i in range(4):
        b = (1 - math.cos(i / 4 * math.tau)) / 2
        out['idle%d' % i] = dict(near=(14, 10 + 14 * b, 0), far=(-14, 8 + 14 * b, 0), lean=8, hf=(3, 8 - b), hb=(-1, 8 - b))
    for i in range(8):
        ph = i
        sw = math.sin(i / 8 * math.tau)
        out['walk%d' % i] = dict(near=walk_pose(ph), far=walk_pose(ph + 4), lean=12, hf=(2 - sw * 4, 8), hb=(-2 + sw * 4, 8), lift=abs(sw) * 1.0)
    # carry: arms straight up, the body under the weight (knees give)
    for i in range(6):
        ph = i * 8 / 6
        out['cwalk%d' % i] = dict(near=walk_pose(ph), far=walk_pose(ph + 4), lean=0, hf=(6, -14), hb=(-3, -14), fb=-1, bb=-1)
    out['carry'] = dict(near=(16, 22, 0), far=(-16, 20, 0), lean=0, hf=(6, -14), hb=(-3, -14), fb=-1, bb=-1)
    out['carry1'] = dict(near=(18, 30, 0), far=(-18, 28, 0), lean=0, hf=(6, -13), hb=(-3, -13), fb=-1, bb=-1)
    out['grab'] = dict(near=(40, 40, 0), far=(-24, 10, 0), lean=26, hf=(9, 4), hb=(7, 4), fist=False, face='angry')
    out['lift'] = dict(near=(20, 40, 0), far=(-18, 36, 0), lean=2, hf=(4, -6), hb=(3, -6), fb=-1, bb=-1, face='angry')
    out['throw0'] = dict(near=(24, 30, 0), far=(-20, 24, 0), lean=-14, hf=(-4, -14), hb=(-5, -13), fb=-1, bb=-1, face='angry')
    out['throw1'] = dict(near=(46, 34, 0), far=(-34, 8, -6), lean=26, hf=(10, -2), hb=(9, -1), face='swear')
    out['shove0'] = dict(near=(20, 26, 0), far=(-22, 20, 0), lean=4, hf=(0, 5), hb=(-2, 6), face='angry')
    out['shove1'] = dict(near=(48, 40, 0), far=(-36, 6, -6), lean=24, hf=(12, 1), hb=(11, 3), fist=False, face='swear')
    out['hurt'] = dict(near=(-10, 30, 10), far=(-30, 20, 10), lean=-20, hf=(-6, 4), hb=(-8, 2), face='hurt', hdx=-1)
    out['win0'] = dict(near=(12, 4, 0), far=(-12, 4, 0), lean=0, hf=(-1, 12), hb=(-3, 12), face='grin')
    out['win1'] = dict(near=(12, 4, 0), far=(-12, 4, 0), lean=0, hf=(4, -12), hb=(-3, 12), fb=-1, face='grin')
    out['dust0'] = dict(near=(12, 6, 0), far=(-12, 6, 0), lean=4, hf=(5, 3), hb=(4, 5), face='grin')
    out['dust1'] = dict(near=(12, 6, 0), far=(-12, 6, 0), lean=4, hf=(4, 5), hb=(5, 3), face='grin')
    out['sit'] = dict(near=(80, 80, 0), far=(70, 70, 0), lift=-10, lean=-6, hf=(5, 6), hb=(-6, 6), face='dazed')
    return out


def poses_customer(kind):
    out = {}
    drunk = kind == 'sot'
    for i in range(6):
        ph = i * 8 / 6
        sw = math.sin(i / 6 * math.tau)
        out['walk%d' % i] = dict(near=walk_pose(ph), far=walk_pose(ph + 4), lean=6 + (sw * 6 if drunk else 0),
                                 hf=(2 - sw * 3, 9), hb=(-2 + sw * 3, 9), mug='f' if kind in ('sot', 'slinger') else None, hdx=sw if drunk else 0)
    for i in range(2):
        out['idle%d' % i] = dict(near=(12, 6 + 8 * i, 0), far=(-12, 6 + 8 * i, 0), lean=4 + (i * 4 if drunk else 0),
                                 hf=(4, 3 - i), hb=(-2, 9), mug='f' if kind != 'rowdy' else None, face='dazed' if drunk else 'base')
    # the double take: she has him — hands go up (HANDS UP!'s surrender beat)
    out['shock'] = dict(near=(10, 20, 0), far=(-16, 14, 0), lean=-12, hf=(3, -12), hb=(-3, -12), fb=-1, bb=-1, face='shock', fist=False)
    out['punch0'] = dict(near=(18, 26, 0), far=(-22, 20, 0), lean=-8, hf=(-6, 2), hb=(4, 4), face='angry')
    out['punch1'] = dict(near=(44, 36, 0), far=(-32, 6, -6), lean=22, hf=(13, -1), hb=(-6, 6), face='swear')
    out['toss0'] = dict(near=(16, 20, 0), far=(-20, 16, 0), lean=-14, hf=(-6, -12), hb=(4, 6), fb=-1, mug='f', face='angry')
    out['toss1'] = dict(near=(38, 30, 0), far=(-28, 8, -4), lean=18, hf=(12, -6), hb=(-4, 6), face='swear')
    out['hit'] = dict(near=(-14, 30, 10), far=(-30, 24, 10), lean=-22, hf=(-8, 0), hb=(-9, -2), face='hurt', fist=False)
    # held overhead / flying: arms and legs flailing (turned a quarter by build.py)
    out['held0'] = dict(near=(30, 60, 20), far=(-20, 40, 20), lean=0, hf=(8, -6), hb=(-6, -8), face='shock', fist=False)
    out['held1'] = dict(near=(10, 50, 20), far=(-34, 20, 20), lean=0, hf=(4, -12), hb=(-9, -4), face='shock', fist=False)
    out['fly'] = dict(near=(20, 10, 30), far=(-20, 10, 30), lean=0, hf=(6, -13), hb=(-4, -13), fb=-1, bb=-1, face='hurt', fist=False)
    out['down'] = dict(near=(10, 4, 0), far=(-6, 4, 0), lean=0, hf=(4, -12), hb=(-4, 12), fb=-1, face='ko', fist=False)
    out['sit0'] = dict(near=(80, 80, 0), far=(70, 70, 0), lift=-10, lean=-8, hf=(5, 6), hb=(-6, 6), face='dazed')
    out['sit1'] = dict(near=(80, 80, 0), far=(70, 70, 0), lift=-10, lean=2, hf=(5, 5), hb=(-6, 7), face='dazed', hdx=1)
    return out


def poses_mo():
    return {'mo0': dict(near=(10, 4, 0), far=(-10, 4, 0), lean=4, hf=(6, 2), hb=(4, 4), mug='f'),
            'mo1': dict(near=(10, 4, 0), far=(-10, 4, 0), lean=4, hf=(5, 3), hb=(5, 1), mug='f'),
            'mo2': dict(near=(10, 4, 0), far=(-10, 4, 0), lean=-4, hf=(5, -12), hb=(-3, 9), fb=-1, face='grin', fist=False)}


KINDS = ['sot', 'rowdy', 'slinger', 'lug']
