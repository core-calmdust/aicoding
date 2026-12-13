"""ZERO LINE v3 — Naira and the Line troopers, built with the BORROWED TIME kit (volume-shaded parts, near-black
silhouette, hand-drawn heads). Facing right. Canvas 96×84, ground point (OX, OY)."""
import math
import numpy as np
from kit import Sprite, M
import faces

W, H = 96, 84
OX, OY = 44, 80


def rad(d):
    return math.radians(d)


def frame(o, ang):
    a = rad(ang); d = (math.cos(a), math.sin(a)); n = (-d[1], d[0])
    return lambda u, v: (o[0] + d[0] * u + n[0] * v, o[1] + d[1] * u + n[1] * v)


SKIN = M('#e4a682', top=6)
SKIND = M('#c68662', top=5)
STEEL = M('#a4acc0', gloss=1.0, top=6)
DSTEEL = M('#565c72', gloss=0.7, top=6)
GUNK = M('#3a3e4e', gloss=0.8, top=6)
ORANGE = M('#ee6a1c', top=6, gloss=0.3)
SOLE = M('#231c20', top=4)


def band(S, c, ux, uy, half, thick, mat, group, lift=0.0):
    """a strip across a limb at c (ux, uy: the limb's direction)"""
    return S.part(S.limb([(c[0] - uy * half, c[1] + ux * half), (c[0] + uy * half, c[1] - ux * half)], thick), mat, bulge=0.3, group=group, lift=lift)


class Look:
    pass


NAIRA = Look()
NAIRA.vest = M('#d6d2c4', top=6, tex=0.03)
NAIRA.vestd = M('#a8a69c', top=5)
NAIRA.shirt = M('#1f5c66', top=5, tex=0.03)
NAIRA.pants = M('#2c5266', top=5, tex=0.04)
NAIRA.pantsd = M('#1e3a4c', top=4, tex=0.04)
NAIRA.boot = M('#c2c6d2', gloss=0.7, top=6)
NAIRA.bootd = M('#8c92a4', gloss=0.4, top=5)
NAIRA.glove = M('#3c3238', gloss=0.5, top=6)
NAIRA.gloved = M('#2c2630', gloss=0.3, top=5)
NAIRA.pouch = M('#9a7a48', top=5, tex=0.04)
NAIRA.belt = M('#4c3828', gloss=0.4, top=5)
NAIRA.hair = M('#dca83e', top=6)
NAIRA.thigh, NAIRA.shin, NAIRA.torso, NAIRA.chest = 5.8, 5.2, 11.6, 1.8
NAIRA.legw = 8.0

TROOP = Look()
TROOP.vest = M('#b09458', top=5, tex=0.05)
TROOP.vestd = M('#806a40', top=5, tex=0.04)
TROOP.pants = M('#9a8250', top=5, tex=0.05)
TROOP.pantsd = M('#6c5a3a', top=4, tex=0.05)
TROOP.boot = M('#4a3428', gloss=0.5, top=6)
TROOP.bootd = M('#36261e', gloss=0.3, top=5)
TROOP.glove = M('#5a3a26', gloss=0.4, top=6)
TROOP.gloved = M('#40281c', gloss=0.3, top=5)
TROOP.pouch = M('#5e5230', top=5, tex=0.04)
TROOP.belt = M('#3a2a20', gloss=0.4, top=5)
TROOP.red = M('#c23428', top=5)
TROOP.thigh, TROOP.shin, TROOP.torso, TROOP.chest = 5.6, 5.2, 9.6, 1.9
TROOP.legw = 7.4


def leg_pts(k, hip, thigh, bend):
    a = rad(thigh)
    knee = (hip[0] + math.sin(a) * k.thigh, hip[1] + math.cos(a) * k.thigh)
    b = rad(thigh - bend)
    ank = (knee[0] + math.sin(b) * k.shin, knee[1] + math.cos(b) * k.shin)
    return knee, ank


def ground_y(k, thigh, bend, foot):
    knee, ank = leg_pts(k, (0, 0), thigh, bend)
    f = rad(foot)
    return max(ank[1] + 1.5 + math.sin(f) * 8.4 + math.cos(f) * 4.6, ank[1] + 1.5 + 4.6 * math.cos(f) - math.sin(f) * 3.8)


def leg(S, k, hip, thigh, bend, foot, near):
    knee, ank = leg_pts(k, hip, thigh, bend)
    g = 10 if near else 20
    pm = k.pants if near else k.pantsd
    w = k.legw
    # baggy fatigues: wide at the thigh, a full shin that blouses over the boot
    S.part(S.limb([hip, knee], w, w - 0.6), pm, bulge=0.9, group=g)
    S.part(S.limb([knee, ank], w - 0.4, w - 0.2), pm, bulge=0.9, group=g)
    S.crease([(knee[0] - 2.4, knee[1] - 0.4), (knee[0] + 1.6, knee[1] + 1.2)])
    S.crease([(knee[0] - 1.0, knee[1] + 2.4), (knee[0] + 2.4, knee[1] + 3.4)], light=False)
    mx, my = (hip[0] + knee[0]) / 2, (hip[1] + knee[1]) / 2
    if near:
        # cargo pocket on the thigh with a flap
        pk = S.poly([(mx - 2.6, my - 1.6), (mx + 2.2, my - 2.0), (mx + 2.6, my + 2.6), (mx - 2.2, my + 3.0)])
        S.part(pk, pm, bulge=0.5, group=g, lift=0.12)
        S.tones(S.line1([(mx - 2.4, my - 0.2), (mx + 2.4, my - 0.6)]), -1)
    f = rad(foot)
    ax, ay = ank
    d = (math.cos(f), math.sin(f)); n = (-d[1], d[0])
    def Q(u, v):
        return (ax + d[0] * u + n[0] * v, ay + 1.5 + d[1] * u + n[1] * v)
    bm = k.boot if near else k.bootd
    shaft = S.poly([(ax - 3.8, ay - 4.6), (ax + 3.8, ay - 4.6), Q(4.2, -2.6), Q(7.6, -1.4), Q(8.8, 1.4), Q(8.0, 3.4), Q(-3.8, 3.4), Q(-4.2, 0)])
    S.part(shaft, bm, bulge=1.0, group=g + 1)
    S.part(S.poly([Q(-4.0, 2.4), Q(8.6, 2.4), Q(8.2, 4.6), Q(-4.0, 4.6)]), SOLE, bulge=0.3, group=g + 1)
    if k is NAIRA:
        # magnet boots: an orange band round the ankle, a lit strip along the sole, a toe cap seam
        S.part(S.poly([(ax - 4.0, ay - 3.0), (ax + 4.0, ay - 3.2), (ax + 4.0, ay - 1.6), (ax - 4.0, ay - 1.4)]), ORANGE if near else M('#a8481a', top=4), bulge=0.3, group=g + 2)
        for u in (0.0, 3.0, 6.0):
            x, y = Q(u, 3.6)
            S.px(x, y, '#ffb648' if near else '#b86a24')
        S.tones(S.line1([Q(4.6, -1.8), Q(5.2, 2.0)]), -1)
    else:
        S.part(S.poly([(ax - 4.0, ay - 3.2), (ax + 4.0, ay - 3.4), (ax + 4.0, ay - 2.2), (ax - 4.0, ay - 2.0)]), k.belt, bulge=0.3, group=g + 2)
        S.tones(S.line1([Q(4.4, -1.6), Q(5.0, 2.0)]), -1)
    # the trouser leg bloused over the boot top
    S.part(S.limb([(ax - 3.6, ay - 5.2), (ax + 3.6, ay - 5.4)], 3.0), pm, bulge=0.4, group=g + 3)
    if near and k is NAIRA:
        # knee pad
        pass
    return knee, ank


def hand(S, k, p, ang, near, group):
    gm = k.glove if near else k.gloved
    Q = frame(p, ang)
    S.part(S.poly([Q(-2.6, -2.4), Q(1.8, -2.6), Q(2.8, 0.2), Q(2.2, 3.4), Q(-1.6, 3.8), Q(-3.2, 1.2)]), gm, bulge=0.7, group=group)
    for v in (0.4, 1.8):
        S.tones(S.line1([Q(0.8, v), Q(2.6, v)]), -1)
    S.part(S.limb([Q(-1.8, -2.4), Q(1.2, -3.0)], 1.8), gm, bulge=0.3, group=group + 1, lift=0.1)


def arm(S, k, sh, hnd, bend, near, group, bare):
    dx, dy = hnd[0] - sh[0], hnd[1] - sh[1]
    dist = math.hypot(dx, dy) or 1
    up_len = max(5.8, dist / 2 + 0.2)
    mid = ((sh[0] + hnd[0]) / 2, (sh[1] + hnd[1]) / 2)
    hgt = math.sqrt(max(0, up_len ** 2 - (dist / 2) ** 2))
    el = (mid[0] - dy / dist * bend * hgt, mid[1] + dx / dist * bend * hgt)
    ux, uy = hnd[0] - el[0], hnd[1] - el[1]
    ul = math.hypot(ux, uy) or 1
    ux, uy = ux / ul, uy / ul
    if bare:
        sm = SKIN if near else SKIND
        # bare arm: a round shoulder, the upper arm swelling at the biceps, a strong forearm
        S.part(S.limb([sh, el], 6.0, 5.0), sm, bulge=1.0, group=group, lift=0.06)
        S.part(S.limb([el, (hnd[0] - ux * 3, hnd[1] - uy * 3)], 5.0, 4.6), sm, bulge=0.9, group=group)
        # gauntlet: a long cuff with an orange edge
        c0 = (hnd[0] - ux * 4.6, hnd[1] - uy * 4.6)
        S.part(S.limb([c0, hnd], 5.8, 5.4), k.glove if near else k.gloved, bulge=0.7, group=group + 1)
        band(S, c0, ux, uy, 3.0, 1.6, ORANGE if near else M('#a8481a', top=4), group + 1)
    else:
        cm = k.vest if near else k.vestd
        S.part(S.limb([sh, el], 6.8, 6.0), cm, bulge=0.9, group=group)
        # sleeve rolled above the elbow, forearm bare
        S.part(S.limb([el, hnd], 5.4, 4.8), SKIN if near else SKIND, bulge=0.9, group=group + 1)
        band(S, (el[0] + ux * 0.6, el[1] + uy * 0.6), ux, uy, 3.2, 2.6, cm, group, lift=0.12)
        S.crease([(sh[0] * .5 + el[0] * .5 - 2, sh[1] * .5 + el[1] * .5), (sh[0] * .5 + el[0] * .5 + 2, sh[1] * .5 + el[1] * .5 + 1)])
        if near and hasattr(k, 'red'):
            a0 = (sh[0] * .7 + el[0] * .3, sh[1] * .7 + el[1] * .3)
            vx, vy = el[0] - sh[0], el[1] - sh[1]; vl = math.hypot(vx, vy) or 1
            band(S, a0, vx / vl, vy / vl, 3.4, 2.4, k.red, group)
    return el


# ---------------------------------------------------------------- weapons
def carbine(S, grip, ang, fire=0):
    """Naira's gun: a stubby heavy carbine — fat pale receiver, orange heat shield, short barrel with a muzzle brake"""
    rk = (-1.4, -0.6, 0)[(fire - 1) % 3] if fire else 0
    Q0 = frame(grip, ang)
    Q = lambda u, v: Q0(u + rk, v)
    S.part(S.poly([Q(-6.0, -3.2), Q(-2, -3.8), Q(-2, 1.0), Q(-4.5, 2.6), Q(-6.5, 2.0)]), DSTEEL, bulge=0.6, group=60)   # stock
    S.part(S.poly([Q(-2.4, -4.6), Q(9, -4.6), Q(9.6, 1.0), Q(-2.4, 1.4)]), STEEL, bulge=0.9, group=61, lift=0.1)       # receiver
    S.part(S.poly([Q(1.0, -5.4), Q(8.6, -5.4), Q(8.6, -3.2), Q(1.0, -3.2)]), ORANGE, bulge=0.5, group=62, lift=0.1)    # heat shield
    S.part(S.poly([Q(9, -3.4), Q(14.4, -3.4), Q(14.4, -0.8), Q(9, -0.6)]), DSTEEL, bulge=0.5, group=63)                # barrel
    S.part(S.poly([Q(13.6, -4.3), Q(16.2, -4.3), Q(16.2, 0.1), Q(13.6, 0.1)]), GUNK, bulge=0.5, group=64)              # brake
    S.part(S.poly([Q(4.0, 1.0), Q(7.2, 1.0), Q(6.4, 5.6), Q(4.0, 5.6)]), DSTEEL, bulge=0.5, group=65)                  # magazine
    S.part(S.poly([Q(-1.4, 0.6), Q(1.2, 0.4), Q(1.6, 4.2), Q(-1.4, 4.8)]), GUNK, bulge=0.4, group=66)                  # grip
    S.tones(S.line1([Q(-1.6, -1.0), Q(8.8, -1.0)]), -1)
    for u in (2.8, 4.6, 6.4):
        S.tones(S.line1([Q(u, -5.2), Q(u, -3.4)]), -1)
    return Q(16.8, -2.1)


def rifle(S, grip, ang, fire=0):
    """the trooper's rifle: wooden stock, long steel barrel, a boxy magazine and a bayonet lug"""
    WOOD = M('#7e4424', gloss=0.3, top=5)
    Q = frame(grip, ang)
    S.part(S.poly([Q(-10, -1.6), Q(-2, -2.2), Q(-1, 1.4), Q(-8, 3.6), Q(-11, 2.6)]), WOOD, bulge=0.5, group=60)
    S.part(S.poly([Q(-2, -2.8), Q(8, -2.8), Q(8, 0.8), Q(-2, 1.0)]), DSTEEL, bulge=0.5, group=61)
    S.part(S.poly([Q(8, -2.4), Q(17, -2.4), Q(17, -0.6), Q(8, -0.4)]), STEEL, bulge=0.4, group=62)
    S.part(S.poly([Q(4, 0.8), Q(10.5, 0.4), Q(10.5, 1.8), Q(4, 2.4)]), WOOD, bulge=0.4, group=63)
    S.part(S.poly([Q(1.2, 0.8), Q(3.6, 0.8), Q(4.2, 4.6), Q(1.8, 4.8)]), GUNK, bulge=0.4, group=64)
    S.px(*Q(16, -3.2), (DSTEEL, 2))
    return Q(18, -1.5)


# ---------------------------------------------------------------- the figure
def figure(k, pose):
    """pose: near/far=(thigh, bend, foot), lean, nh=(dx,dy) near hand from the shoulder, aim (deg, + up), fh, breathe,
    head variant, fire, tail (ponytail phase). Returns (image, muzzle)."""
    S = Sprite(W, H)
    is_n = k is NAIRA
    near, far = pose.get('near', (22, 20, 0)), pose.get('far', (-18, 2, 0))
    gy = max(ground_y(k, *far), ground_y(k, *near))
    hip = (OX + pose.get('hipdx', 0), OY - gy - pose.get('lift', 0))
    lean = pose.get('lean', 8)
    br = pose.get('breathe', 0)
    a = rad(lean)
    up = (math.sin(a), -math.cos(a)); pp = (math.cos(a), math.sin(a))
    T, C = k.torso, k.chest
    def P(u, v):
        return (hip[0] + up[0] * u * T + pp[0] * v * C, hip[1] + up[1] * u * T + pp[1] * v * C + br * u)
    sh_near, sh_far, neck = P(0.86, -3.4), (P(0.90, 1.6) if is_n else P(0.92, -4.4)), P(1.10, 1.6)
    aim = pose.get('aim', 0)
    nh = pose.get('nh', (9.0, 9.5) if is_n else (10.5, 6.0))
    nhp = (sh_near[0] + nh[0], sh_near[1] + nh[1])
    # ---- the pack on the back
    if is_n:
        # the gravity cell: a white tank slung on the back, an orange band, a lit gauge at the top
        t0, t1 = P(0.14, -7.2), P(0.96, -8.0)
        S.part(S.limb([t0, t1], 6.4), k.boot, bulge=1.0, group=5)
        mx_, my_ = (t0[0] + t1[0]) / 2, (t0[1] + t1[1]) / 2
        dx_, dy_ = t1[0] - t0[0], t1[1] - t0[1]; dl = math.hypot(dx_, dy_)
        band(S, (mx_ - dx_ / dl * 1.5, my_ - dy_ / dl * 1.5), dx_ / dl, dy_ / dl, 3.2, 2.0, ORANGE, 6)
        S.part(S.limb([t1, (t1[0] + dx_ / dl * 2.2, t1[1] + dy_ / dl * 2.2)], 3.4), GUNK, bulge=0.4, group=7)
        gx_, gy0 = (t1[0] - dx_ / dl * 2.0 - 1, t1[1] - dy_ / dl * 2.0)
        S.px(gx_, gy0, '#fff0a8'); S.px(gx_, gy0 + 1, '#ffb23a')
    else:
        # an air bottle slung across the back, a bedroll on top
        S.part(S.limb([P(0.20, -7.6), P(0.92, -8.4)], 6.0), M('#6c7c94', gloss=0.8, top=6), bulge=0.9, group=5)
        S.part(S.limb([P(0.98, -8.6), P(1.04, -8.7)], 3.4), GUNK, bulge=0.4, group=6)
        S.tones(S.line1([P(0.40, -10.4), P(0.40, -5.0)]), -1)
        S.tones(S.line1([P(0.70, -10.8), P(0.70, -5.4)]), -1)
    # ---- far arm (holds the fore-end)
    fh = pose.get('fh')
    Qg = frame(nhp, -aim)
    if fh is None:
        fhp = Qg(7.0, 2.6) if is_n else Qg(8.0, 1.6)
    else:
        fhp = (sh_far[0] + fh[0], sh_far[1] + fh[1])
    arm(S, k, sh_far, fhp, pose.get('fb', -1), False, 40, bare=is_n)
    hand(S, k, fhp, -aim, False, 44)
    # ---- legs
    hf = (hip[0] - 3.2, hip[1]); hn = (hip[0] + 2.6, hip[1] + 0.5)
    leg(S, k, hf, *far, near=False)
    S.part(S.ell(hip[0], hip[1] + 1, 8.0, 4.4), k.pants, bulge=0.8, group=10)
    leg(S, k, hn, *near, near=True)
    # ---- torso
    body = S.poly([P(0.0, -5.6), P(0.55, -6.6), P(0.88, -6.8), P(1.03, -5.0), P(1.08, 1.0), P(1.0, 4.6), P(0.78, 6.0),
                   P(0.45, 6.0), P(0.12, 5.2), P(-0.15, 5.6), P(-0.15, -5.8)]) | S.ell(*P(0.9, -1.4), 5.6 * 1.4, 3.6)
    if is_n:
        S.part(body, k.shirt, bulge=1.8, group=50)
        # the armoured vest: a chest plate with a high collar, cut away at the shoulder and above the belt
        plate = S.poly([P(0.18, -7.0), P(0.62, -7.6), P(0.96, -7.6), P(1.14, -5.0), P(1.14, 2.4), P(0.98, 5.2), P(0.70, 6.6),
                        P(0.30, 6.4), P(0.18, 6.0)])
        S.part(plate & body, k.vest, bulge=2.6, group=51, lift=0.42)
        # orange collar and shoulder strap
        S.part(S.poly([P(1.14, -1.8), P(1.14, 3.4), P(0.98, 4.6), P(0.94, 3.2), P(1.00, -1.2)]), ORANGE, bulge=0.5, group=52)
        S.part(S.limb([P(1.04, -3.0), P(0.62, -6.2)], 2.6), ORANGE, bulge=0.4, group=52)
        # plate seams: across the ribs, down the front
        S.tones(S.line1([P(0.52, -5.8), P(0.50, 6.2)]), -1)
        S.part(S.poly([P(0.86, 2.6), P(0.88, 5.0), P(0.70, 5.6), P(0.68, 2.8)]) & body, ORANGE, bulge=0.4, group=51)
        # pouches on the front, a grenade at the hip
        for (u, v) in ((0.10, 1.0), (0.10, -2.2)):
            c = P(u, v)
            S.part(S.poly([(c[0] - 1.8, c[1] - 2.2), (c[0] + 1.8, c[1] - 2.4), (c[0] + 2.0, c[1] + 1.8), (c[0] - 1.8, c[1] + 2.0)]), k.pouch, bulge=0.5, group=53)
            S.tones(S.line1([(c[0] - 1.6, c[1] - 0.8), (c[0] + 1.8, c[1] - 1.0)]), -1)
            S.px(c[0], c[1] - 0.2, (k.pouch, 5))
        # armhole: the shirt and the round of the shoulder show
    else:
        S.part(body, k.vest, bulge=1.8, group=50)
        # webbing: a strap across the chest, ammo pouches on the belt, a breast pocket
        S.part(S.limb([P(1.04, 3.6), P(0.10, -4.6)], 2.2), k.belt, bulge=0.3, group=52)
        c = P(0.66, 3.6)
        S.part(S.poly([(c[0] - 2.0, c[1] - 1.8), (c[0] + 2.0, c[1] - 2.0), (c[0] + 2.0, c[1] + 2.0), (c[0] - 2.0, c[1] + 2.2)]), k.vest, bulge=0.4, group=53, lift=0.12)
        S.tones(S.line1([(c[0] - 2.0, c[1] - 0.6), (c[0] + 2.0, c[1] - 0.8)]), -1)
        for v in (4.6, 1.8, -1.4):
            c = P(0.14, v)
            S.part(S.poly([(c[0] - 1.6, c[1] - 2.0), (c[0] + 1.6, c[1] - 2.0), (c[0] + 1.6, c[1] + 1.8), (c[0] - 1.6, c[1] + 1.8)]), k.pouch, bulge=0.5, group=55)
            S.px(c[0], c[1] - 0.6, (k.pouch, 5))
        S.crease([P(0.80, -4.4), P(0.34, -3.0)])
        S.crease([P(0.50, -1.0), P(0.28, 1.0)])
        # collar
        S.part(S.limb([P(1.06, -1.6), P(1.04, 4.0)], 2.6), k.vest, bulge=0.4, group=56, lift=0.14)
    # belt and buckle
    S.part(S.poly([P(0.04, -6.0), P(0.04, 5.8), P(-0.13, 5.8), P(-0.13, -6.0)]), k.belt, bulge=0.4, group=57)
    bx, by = P(-0.05, 4.2)
    S.part(S.rect(bx - 1.4, by - 1.4, 3, 2.6), M('#c8a040', gloss=0.8, top=6), bulge=0.3, group=58)
    # ---- head
    hd = pose.get('hd', (0, 0))
    S.part(S.limb([P(1.0, 0.8), (neck[0] + hd[0], neck[1] + hd[1] - 2)], 5.0), SKIN, bulge=0.5, group=900)
    if is_n:
        n = faces.NAIRA_N; rows = faces.rows(faces.NAIRA, faces.NAIRA_VAR, pose.get('head', 'base'))
        hx0, hy0 = int(round(neck[0] + hd[0] - n[0])), int(round(neck[1] + hd[1] - n[1]))
        # ponytail: a thick whip of hair from the back of the head
        ph = pose.get('tail', 0.0); wv = pose.get('wind', 0.2)
        b0 = (hx0 + 3.0, hy0 + 5.5)
        pts = [b0]
        for i in range(1, 6):
            pts.append((b0[0] - i * (1.6 + wv * 2.0), b0[1] + i * (2.2 - wv * 2.6) - (1.0 if i == 1 else 0) + math.sin(ph + i * 1.1) * (0.5 + wv)))
        S.part(S.limb(pts, 5.0, 1.2), k.hair, bulge=0.9, group=905)
        S.part(S.ell(b0[0] - 0.4, b0[1] - 0.2, 1.4, 1.6), ORANGE, bulge=0.3, group=906)
        S.stamp(hx0, hy0, rows, dict(faces.PAL), group=910, line=True)
    else:
        n = faces.TROOP_N; rows = faces.rows(faces.TROOP, faces.TROOP_VAR, pose.get('head', 'base'))
        hx0, hy0 = int(round(neck[0] + hd[0] - n[0])), int(round(neck[1] + hd[1] - n[1]))
        # air hose from the bottle to the side of the helmet
        S.part(S.limb([P(0.92, -7.0), (hx0 + 1.5, hy0 + 11.0), (hx0 + 3.0, hy0 + 9.0)], 2.0), GUNK, bulge=0.3, group=904)
        S.stamp(hx0, hy0, rows, dict(faces.PAL), group=910, line=True)
    # ---- near arm, weapon, hand
    mz = None
    wp = pose.get('wpn', 'carbine' if is_n else 'rifle')
    if wp == 'carbine':
        mz = carbine(S, nhp, -aim, pose.get('fire', 0))
    elif wp == 'rifle':
        mz = rifle(S, nhp, -aim, pose.get('fire', 0))
    arm(S, k, sh_near, nhp, pose.get('nb', 1), True, 80, bare=is_n)
    hand(S, k, nhp, -aim, True, 95)
    S.finish()
    return S.img(), mz


def height(im):
    a = np.array(im)[..., 3] > 0
    ys = np.nonzero(a.any(1))[0]
    return ys.max() - ys.min() + 1
