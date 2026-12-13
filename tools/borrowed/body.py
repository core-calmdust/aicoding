"""BORROWED TIME — a generic arcade-format body for the gang (claude/bitbox-rungun-style.md: same 2.5-2.8 heads as
Rook, big hands and boots, closed dark outlines, light from the upper left). A pose is a dict; the body is drawn
around a hip point in a big canvas and then set down so the lowest pixel stands on the ground (unless 'air').

pose keys:
  near, far: (thigh, bend, foot) for the legs (angles from straight down, + forward)
  rot:       turn the whole body (deg, + leans forward / - falls back) — for flying, falling and lying
  lean:      torso lean on top of rot
  nh, fh:    near / far hand positions relative to the near / far shoulder (in body space, before rot)
  wpn:       (kind, angle) the weapon in the near hand ; fw: in the far hand
  head:      head variant ; hd: head offset
  wind:      coat flap 0..1 ; air: lift above the ground (px) ; fx: extra callables(S, P) drawn last
"""
import math
import numpy as np
from kit import Sprite, M


def rad(d):
    return math.radians(d)


class Kit:
    """the look of one kind of gang member"""
    def __init__(self, coat, coatd, pants, boot, glove, sole='#221818', belt='#3a2a22', head=None, wide=1.0,
                 thigh=6.0, shin=6.2, torso=9.6, skirt=8.0, lining=None, chest=1.8, gear=()):
        self.coat, self.coatd, self.pants = M(coat, tex=0.03), M(coatd, tex=0.03), M(pants, tex=0.03)
        self.pantsd = M(pants, tex=0.03, top=4)
        self.boot, self.bootd = M(boot, gloss=0.5, top=6), M(boot, gloss=0.3, top=5)
        self.glove, self.gloved = M(glove, gloss=0.4, top=6), M(glove, gloss=0.3, top=5)
        self.sole, self.belt = M(sole, top=4), M(belt, gloss=0.3)
        self.lining = M(lining) if lining else None
        self.head = head
        self.wide, self.thigh, self.shin, self.torso, self.skirt = wide, thigh, shin, torso, skirt
        self.chest = chest * wide   # across the chest (style doc §1.1: 24px or more — a chunky block, not a thin man)
        self.gear = gear            # extra kit drawn on the torso: 'bandolier', 'scarf', 'satchel', 'pouches'


BRASS = M('#c8a040', gloss=0.8, top=6)
SHELL = M('#b83a2a', gloss=0.5, top=6)
SCARF = M('#d8c89a', tex=0.04, top=6)     # a cream silk neckerchief (shows against the red coat)
BAG = M('#6a4a2e', tex=0.08, top=5)
GLASS = M('#4a8a4a', gloss=1.0, top=6)


def leg(S, k, hip, thigh, bend, foot, near, rot):
    a = rad(thigh - rot)
    knee = (hip[0] + math.sin(a) * k.thigh, hip[1] + math.cos(a) * k.thigh)
    b = rad(thigh - rot - bend)
    ank = (knee[0] + math.sin(b) * k.shin, knee[1] + math.cos(b) * k.shin)
    g = 10 if near else 20
    pm = k.pants if near else k.pantsd
    w = k.wide
    S.part(S.limb([hip, knee], 6.8 * w, 6.2 * w), pm, bulge=0.8, group=g)
    S.part(S.limb([knee, ank], 6.2 * w, 5.6 * w), pm, bulge=0.8, group=g)
    # the pressed crease down the trouser front and a wrinkle behind the knee
    S.crease([(hip[0] + 1.5, hip[1] + 1.5), (knee[0] + 1.6, knee[1])], light=True)
    S.crease([(knee[0] - 1.4, knee[1] - 0.4), (knee[0] + 0.6, knee[1] + 1.2)])
    f = rad(foot - rot)
    d = (math.cos(f), math.sin(f)); n = (-d[1], d[0])
    ax, ay = ank
    def Q(u, v):
        return (ax + d[0] * u + n[0] * v, ay + 1.0 + d[1] * u + n[1] * v)
    up = (math.sin(b), math.cos(b))
    top0 = (ax - up[0] * 3.2 - up[1] * 2.8, ay - up[1] * 3.2 + up[0] * 2.8)
    top1 = (ax - up[0] * 3.2 + up[1] * 2.8, ay - up[1] * 3.2 - up[0] * 2.8)
    bm = k.boot if near else k.bootd
    # v3 (こあ2 2026-12-13 "足のサイズ感"): a smaller boot under a longer shin, the trouser hem over it, laces
    shaft = S.poly([top0, top1, Q(3.0, -1.8), Q(5.2, -0.8), Q(6.0, 1.0), Q(5.4, 2.4), Q(-2.8, 2.4), Q(-3.0, 0)])
    S.part(shaft, bm, bulge=0.9, group=g + 1)
    S.part(S.poly([Q(-3.0, 1.8), Q(6.0, 1.8), Q(5.6, 3.4), Q(-3.0, 3.4)]), k.sole, bulge=0.3, group=g + 1)
    S.part(S.limb([top0, top1], 2.2), pm, bulge=0.4, group=g + 2)
    if near:
        for u in (1.0, 2.6):
            X, Y = Q(u, -1.4 + u * 0.2)
            S.px(X, Y, (k.sole, 5))
    return knee, ank


def arm(S, k, sh, hnd, bend, near, group, w=5.8):
    dx, dy = hnd[0] - sh[0], hnd[1] - sh[1]
    dist = math.hypot(dx, dy) or 1
    up_len = max(5.4, dist / 2 + 0.2)
    mid = ((sh[0] + hnd[0]) / 2, (sh[1] + hnd[1]) / 2)
    hgt = math.sqrt(max(0, up_len ** 2 - (dist / 2) ** 2))
    el = (mid[0] - dy / dist * bend * hgt, mid[1] + dx / dist * bend * hgt)
    cm = k.coat if near else k.coatd
    w *= k.wide ** 0.5
    S.part(S.limb([sh, el], w + 0.4, w - 0.2), cm, bulge=0.9, group=group)
    S.part(S.limb([el, hnd], w - 0.2, w - 0.8), cm, bulge=0.9, group=group)
    # the cuff turned back above the glove, and the creases bunching at the elbow
    cx, cy = hnd[0] - (hnd[0] - el[0]) * 0.32, hnd[1] - (hnd[1] - el[1]) * 0.32
    S.part(S.limb([(cx, cy), (hnd[0] - (hnd[0] - el[0]) * 0.18, hnd[1] - (hnd[1] - el[1]) * 0.18)], w - 0.4), k.coatd, bulge=0.4, lift=0.06, group=group + 1)
    S.crease([(el[0] - 1.2, el[1] - 0.8), (el[0] + 0.8, el[1] + 0.6)])
    if near:
        S.crease([((sh[0] + el[0]) / 2 - 0.8, (sh[1] + el[1]) / 2), ((sh[0] + el[0]) / 2 + 1.0, (sh[1] + el[1]) / 2 + 1.0)])
    gm = k.glove if near else k.gloved
    S.part(S.ell(hnd[0] + 0.3, hnd[1] + 0.4, 3.0, 2.8), gm, bulge=0.6, group=group + 2)
    return el


def torso(S, k, hip, ang):
    """ang: torso direction (deg from up, + forward). Returns P(u, v)"""
    a = rad(ang)
    up = (math.sin(a), -math.cos(a)); pp = (math.cos(a), math.sin(a))
    T, w = k.torso, k.chest
    def P(u, v):
        return (hip[0] + up[0] * u * T + pp[0] * v * w, hip[1] + up[1] * u * T + pp[1] * v * w)
    body = S.poly([P(0, -5.4), P(0.55, -6.4), P(0.9, -6.4), P(1.04, -4.6), P(1.06, 1.6), P(0.95, 4.8), P(0.6, 5.8),
                   P(0.2, 5.2), P(-0.12, 5.4), P(-0.12, -5.6)]) | S.ell(*P(0.88, -1.2), 5.6 * w * 0.78, 3.4)
    S.part(body, k.coat, bulge=1.8, group=50)
    # belt
    S.part(S.poly([P(0.04, -5.8), P(0.04, 5.6), P(-0.12, 5.6), P(-0.12, -5.8)]), k.belt, bulge=0.4, group=51)
    # coat front edge and a fold
    S.tones(S.line1([P(1.0, 3.2), P(0.05, 3.6)]), -1)
    S.crease([P(0.75, -4.4), P(0.3, -3.0)])
    # v3 detail (こあ2 2026-12-13 "敵キャラももっとディティール高めて"): the turned-up collar, a row of buttons down the
    # double-breasted front, a pocket flap, the belt buckle, a shoulder strap — and each kind's own gear
    S.part(S.poly([P(1.02, -1.0), P(1.16, 0.4), P(1.12, 3.0), P(0.92, 2.4), P(0.94, 0.0)]), k.coat, bulge=0.5, lift=0.12, group=52)
    S.crease([P(1.0, 0.2), P(0.92, 2.2)])
    for u in (0.78, 0.56, 0.34):
        X, Y = P(u, 2.4)
        S.px(X, Y, (k.belt, 2)); S.px(X, Y - 1, (BRASS, 6))
    S.crease([P(0.5, -3.2), P(0.5, -1.0)], light=True)            # pocket flap
    X, Y = P(-0.04, 2.6); S.px(X, Y, (BRASS, 6)); S.px(X + 1, Y, (BRASS, 4)); S.px(X, Y + 1, (BRASS, 3))
    S.part(S.limb([P(0.98, -4.6), P(0.98, -1.6)], 1.6), k.coatd, bulge=0.3, lift=0.1, group=53)   # shoulder strap
    if 'bandolier' in k.gear:                                    # shotgun shells across the chest
        S.part(S.limb([P(0.95, -4.4), P(0.08, 3.6)], 2.6), k.belt, bulge=0.4, group=54)
        for t in np.linspace(0.12, 0.88, 6):
            X = P(0.95, -4.4)[0] + (P(0.08, 3.6)[0] - P(0.95, -4.4)[0]) * t
            Y = P(0.95, -4.4)[1] + (P(0.08, 3.6)[1] - P(0.95, -4.4)[1]) * t
            S.px(X, Y, (SHELL, 5)); S.px(X, Y + 1, (SHELL, 3)); S.px(X, Y - 1, (BRASS, 6))
    if 'scarf' in k.gear:                                        # a knotted red neckerchief, the ends flying
        S.part(S.limb([P(1.04, -0.6), P(1.04, 2.6)], 2.4), SCARF, bulge=0.4, group=55)
        S.part(S.limb([P(0.98, 2.4), P(0.7, 3.6)], 1.8), SCARF, bulge=0.3, group=55)
    if 'satchel' in k.gear:                                      # a strap over the shoulder, the bottle bag at the hip
        S.part(S.limb([P(0.98, 0.8), P(0.1, -4.6)], 1.6), k.belt, bulge=0.3, group=56)
        S.part(S.poly([P(0.28, -6.6), P(0.28, -3.6), P(-0.3, -3.8), P(-0.3, -6.4)]), BAG, bulge=0.6, group=57)
        for v in (-6.0, -5.0, -4.2):
            X, Y = P(0.36, v); S.px(X, Y, (GLASS, 5)); S.px(X, Y - 1, (GLASS, 3))
    if 'pouches' in k.gear:                                      # magazine pouches on the belt
        for v in (-1.0, 1.0):
            S.part(S.poly([P(0.1, v - 0.8), P(0.1, v + 0.8), P(-0.28, v + 0.8), P(-0.28, v - 0.8)]), k.belt, bulge=0.4, lift=0.08, group=58)
    return P


def skirt(S, k, hip, ang, wind, phase):
    a = rad(ang)
    L = k.skirt
    w = wind
    rip = [math.sin(phase + j * 1.3) * (0.5 + w * 1.4) for j in range(3)]
    d = (math.sin(a + math.pi), -math.cos(a + math.pi))   # down the body
    bx, by = hip
    def B(u, v):     # u down the skirt, v across (+ front)
        return (bx + d[0] * u + math.cos(a) * v, by + d[1] * u + math.sin(a) * v)
    pts = [B(-1.5, -5.0 * k.chest * 0.75), B(-1.5, 5.0 * k.chest * 0.75), B(L * (1 - w * 0.3), 4.2 * k.chest * 0.75 - w * 3),
           B(L * (1 - w * 0.35) + rip[0], -1 - w * 7 + rip[1]), B(L * (1 - w * 0.5) - 1 + rip[1], -6.5 * k.chest * 0.75 - w * 10 + rip[2]),
           B(2, -6.0 * k.chest * 0.75 - w * 5)]
    S.part(S.poly(pts), k.coatd, bulge=0.9, group=30)
    S.crease([B(0.5, -1.5), B(L * 0.8, -2.5 - w * 4)])


def body(k, pose, W=96, H=88, OX=44, OY=82):
    S = Sprite(W, H)
    rot = pose.get('rot', 0)
    lean = pose.get('lean', 6) + rot
    hip = (OX, OY - 32)
    near, far = pose.get('near', (10, 10, 0)), pose.get('far', (-10, 8, 0))
    skirt(S, k, hip, rot, pose.get('wind', 0.1), pose.get('phase', 0.0))
    # far hand / weapon behind the body
    P0 = None
    a = rad(lean); up = (math.sin(a), -math.cos(a)); pp = (math.cos(a), math.sin(a))
    def BP(u, v):
        return (hip[0] + up[0] * u * k.torso + pp[0] * v * k.chest, hip[1] + up[1] * u * k.torso + pp[1] * v * k.chest)
    shf = BP(0.92, -3.0); shn = BP(0.88, 0.0)
    def rot_off(off):
        ox, oy = off
        c, s = math.cos(rad(rot)), math.sin(rad(rot))
        return (ox * c - oy * s, ox * s + oy * c)
    fh = pose.get('fh')
    if fh is not None:
        o = rot_off(fh)
        fhp = (shf[0] + o[0], shf[1] + o[1])
        if pose.get('fw'):
            kind, ang = pose['fw']
            WEAPONS[kind](S, fhp, ang + rot, False)
        arm(S, k, shf, fhp, pose.get('fb', -1), False, 40)
    leg(S, k, (hip[0] - 3.0, hip[1]), *far, near=False, rot=rot)
    S.part(S.ell(hip[0], hip[1] + 1, 7.4 * k.wide, 3.8), k.pants, bulge=0.8, group=10)
    leg(S, k, (hip[0] + 2.6, hip[1] + 0.5), *near, near=True, rot=rot)
    P = torso(S, k, hip, lean)
    # head
    hd = pose.get('hd', (0, 0))
    neck = P(1.1, 1.0)
    if k.head:
        k.head(S, neck[0] + hd[0], neck[1] + hd[1], pose.get('head', 'base'), rot)
    # near arm and weapon
    nh = pose.get('nh')
    mz = None
    if nh is not None:
        o = rot_off(nh)
        nhp = (shn[0] + o[0], shn[1] + o[1])
        arm(S, k, shn, nhp, pose.get('nb', -1), True, 80)
        if pose.get('wpn'):
            kind, ang = pose['wpn']
            mz = WEAPONS[kind](S, nhp, ang + rot, True)
            S.part(S.ell(nhp[0] + 0.3, nhp[1] + 0.4, 3.0, 2.8), k.glove, bulge=0.6, group=95)
    for f in pose.get('fx', []):
        f(S, P)
    S.finish()
    # set it down
    im = S.img()
    a = np.array(im)[..., 3] > 0
    if a.any() and not pose.get('keep'):
        ys = np.nonzero(a.any(1))[0]
        dy = OY - 1 - ys.max() - int(pose.get('air', 0))
        if dy:
            from PIL import Image
            n = Image.new('RGBA', im.size, (0, 0, 0, 0)); n.paste(im, (0, dy))
            im = n
            if mz:
                mz = (mz[0], mz[1] + dy)
    return im, mz


# ---------------- weapons (drawn at the hand, pointing at ang) ----------------
GUNM = M('#5c6070', gloss=0.8, top=6)
WOOD = M('#8a4a26', gloss=0.3, top=5)
BLADE = M('#c8d0dc', gloss=1.0, top=6)
DRUM = M('#3e4250', gloss=0.6, top=6)


def _frame(grip, ang):
    a = rad(ang); d = (math.cos(a), math.sin(a)); n = (-d[1], d[0])
    def Q(u, v):
        return (grip[0] + d[0] * u + n[0] * v, grip[1] + d[1] * u + n[1] * v)
    return Q


def tommy(S, grip, ang, near):
    """a drum-fed submachine gun: wooden stock, drum, finned barrel"""
    Q = _frame(grip, ang)
    S.part(S.poly([Q(-10, -2.4), Q(-3, -2.0), Q(-3, 1.6), Q(-9, 3.4), Q(-11, 2.4)]), WOOD, bulge=0.5, group=60)
    S.part(S.poly([Q(-3, -3.0), Q(7, -3.0), Q(7, 0.6), Q(-3, 0.8)]), GUNM, bulge=0.5, group=61)
    S.part(S.ell(*Q(2.4, 3.0), 3.4, 3.2), DRUM, bulge=0.7, group=62)
    S.part(S.poly([Q(7, -2.6), Q(14, -2.6), Q(14, -0.2), Q(7, 0.0)]), GUNM, bulge=0.4, group=63)
    for u in (8.5, 10.5, 12.5):
        S.tones(S.line1([Q(u, -2.6), Q(u, -0.2)]), -1)
    S.part(S.poly([Q(4, 0.4), Q(6.4, 0.4), Q(6, 4.2), Q(4.2, 4.2)]), WOOD, bulge=0.4, group=64)   # fore grip
    return Q(15, -1.4)


def shotgun(S, grip, ang, near):
    Q = _frame(grip, ang)
    S.part(S.poly([Q(-11, -2.0), Q(-2, -2.4), Q(-1, 1.4), Q(-9, 3.6), Q(-12, 2.6)]), WOOD, bulge=0.5, group=60)
    S.part(S.poly([Q(-2, -2.8), Q(17, -2.8), Q(17, 0.8), Q(-2, 1.0)]), GUNM, bulge=0.5, group=61)
    S.tones(S.line1([Q(0, -1.0), Q(17, -1.0)]), -1)
    S.part(S.poly([Q(5, 0.8), Q(11, 0.8), Q(11, 2.8), Q(5, 2.8)]), WOOD, bulge=0.4, group=62)
    return Q(18, -1.0)


def knife(S, grip, ang, near):
    Q = _frame(grip, ang)
    S.part(S.poly([Q(-1, -1.2), Q(2, -1.2), Q(2, 1.2), Q(-1, 1.2)]), WOOD, bulge=0.3, group=60)
    S.part(S.poly([Q(2, -1.8), Q(10, -1.0), Q(12, 0.4), Q(2, 1.4)]), BLADE, bulge=0.4, group=61)
    return Q(12, 0)


def bottle(S, grip, ang, near, lit=True):
    Q = _frame(grip, ang)
    S.part(S.poly([Q(-3, -2.4), Q(3, -2.4), Q(3, 2.4), Q(-3, 2.4)]), M('#3a7a3a', gloss=0.9, top=6), bulge=0.6, group=60)
    S.part(S.poly([Q(3, -1.0), Q(6, -1.0), Q(6, 1.0), Q(3, 1.0)]), M('#3a7a3a', gloss=0.9, top=6), bulge=0.3, group=61)
    S.part(S.poly([Q(6, -1.2), Q(8, -1.6), Q(8, 1.4), Q(6, 1.0)]), M('#d8c8a0', top=5), bulge=0.3, group=62)
    if lit:
        x, y = Q(9.5, 0)
        S.px(x, y, '#fff2a0'); S.px(x + 1, y - 1, '#ffb030'); S.px(x, y - 2, '#ff6a20'); S.px(x - 1, y - 1, '#ffd060')
    return Q(9, 0)


def none(S, grip, ang, near):
    return grip


WEAPONS = {'tommy': tommy, 'shotgun': shotgun, 'knife': knife, 'bottle': bottle, 'none': none}
