"""ZERO LINE v3 — NAIRA in the TITAN suit (こあ2 2026-12-13: face visible like the bubble helmet, the weight of heavy
armour). A heavy white-and-orange hardsuit: a glass bubble over her head, one huge shoulder, a giant gravity gauntlet,
big magnetic greaves, a thruster pack. A pose-driven rig (kit shading); facing right, ground point (OX, OY)."""
import math
import numpy as np
from kit import Sprite, M
import faces

W, H = 96, 84
OX, OY = 44, 80
ARM = M('#e2e0d6', gloss=0.6, top=6)          # white plate
ARMD = M('#a6a8b4', gloss=0.4, top=5)         # far side
ORA = M('#f06a1a', gloss=0.4, top=6)
ORAD = M('#aa441a', top=5)
SUIT = M('#283042', top=5, tex=0.03)
SUITD = M('#1c2232', top=4)
IRON = M('#3a3e50', gloss=0.8, top=6)
STEEL = M('#8e96ac', gloss=1.0, top=6)
GOLD = M('#e0a630', gloss=0.9, top=6)
GLASS = M('#c4ecf6', gloss=1.0, top=6)
SOLE = M('#1e1a22', top=4)
HAIR = M('#dca83e', top=6)
CY = ['#e8ffff', '#6ef0ff', '#22b4dc', '#146a94']
THIGH, SHIN = 7.0, 8.0


def rad(d):
    return math.radians(d)


def glow(S, pts):
    for (x, y, c) in pts:
        S.px(x, y, CY[c])


def leg_pts(hip, thigh, bend):
    a = rad(thigh)
    knee = (hip[0] + math.sin(a) * THIGH, hip[1] + math.cos(a) * THIGH)
    b = rad(thigh - bend)
    return knee, (knee[0] + math.sin(b) * SHIN, knee[1] + math.cos(b) * SHIN)


def ground_y(thigh, bend, foot):
    knee, ank = leg_pts((0, 0), thigh, bend)
    f = rad(foot)
    return max(ank[1] + 1.5 + math.sin(f) * 9.4 + math.cos(f) * 4.6, ank[1] + 1.5 + 4.6 * math.cos(f) - math.sin(f) * 5.0)


def leg(S, hip, thigh, bend, foot, near):
    knee, ank = leg_pts(hip, thigh, bend)
    g = 10 if near else 20
    am, sm = (ARM, SUIT) if near else (ARMD, SUITD)
    S.part(S.limb([hip, knee], 7.8, 7.0), sm, bulge=0.9, group=g)
    # ribbed joint behind the knee
    if near:
        mx, my = hip[0] * 0.5 + knee[0] * 0.5, hip[1] * 0.5 + knee[1] * 0.5
        tx, ty = knee[0] - hip[0], knee[1] - hip[1]; tl = math.hypot(tx, ty) or 1; tx, ty = tx / tl, ty / tl
        S.part(S.poly([(mx - tx * 2.6 + ty * 3.4, my - ty * 2.6 - tx * 3.4), (mx + tx * 2.0 + ty * 3.6, my + ty * 2.0 - tx * 3.6),
                       (mx + tx * 2.0 - ty * 0.6, my + ty * 2.0 + tx * 0.6), (mx - tx * 2.6 - ty * 0.2, my - ty * 2.6 + tx * 0.2)]), ARM, bulge=1.2, group=g, lift=0.4)
    # the greave: a big bell-shaped shell that widens to the boot
    ux, uy = ank[0] - knee[0], ank[1] - knee[1]; ul = math.hypot(ux, uy) or 1; ux, uy = ux / ul, uy / ul
    px_, py_ = -uy, ux
    def G(u, v):
        return (knee[0] + ux * u + px_ * v, knee[1] + uy * u + py_ * v)
    shell = S.poly([G(-2.0, -4.2), G(-2.0, 4.4), G(SHIN + 1, 6.2), G(SHIN + 1, -6.0)])
    S.part(shell, am, bulge=1.8, group=g + 1, lift=0.34 if near else 0.1)
    S.tones(S.line1([G(1.0, -3.6), G(SHIN - 0.5, -4.8)]), -1)
    S.tones(S.line1([G(SHIN - 1.0, -5.0), G(SHIN - 1.0, 5.2)]), -1)
    for v in (-2.0, 0.0, 2.0):
        x, y = G(2.2, v + 1.4)
        S.px(x, y, (am, 1)); S.px(x, y + 1, (am, 1))                                               # cooling slots
    S.px(*G(SHIN - 2.4, 4.0), (am, 6)); S.px(*G(SHIN - 2.4, -4.2), (am, 2))                       # bolts
    S.part(S.limb([G(-1.0, -4.4), G(SHIN - 1.5, -5.6)], 1.6), IRON, bulge=0.2, group=g + 1)       # piston down the calf
    f = rad(foot)
    ax, ay = ank
    d = (math.cos(f), math.sin(f)); n = (-d[1], d[0])
    def Q(u, v):
        return (ax + d[0] * u + n[0] * v, ay + 1.5 + d[1] * u + n[1] * v)
    boot = S.poly([Q(-5.6, -2.6), Q(5.6, -2.8), Q(8.0, -1.6), Q(9.6, 1.0), Q(9.2, 3.4), Q(-5.6, 3.4)])
    S.part(boot, am, bulge=1.3, group=g + 2, lift=0.15 if near else 0)
    S.part(S.poly([Q(5.6, -2.6), Q(8.0, -1.6), Q(9.6, 1.0), Q(9.2, 2.4), Q(6.0, 2.4)]), ORA if near else ORAD, bulge=0.6, group=g + 2)   # toe cap
    S.part(S.poly([Q(-5.8, 2.4), Q(9.6, 2.4), Q(9.2, 4.6), Q(-5.8, 4.6)]), SOLE, bulge=0.3, group=g + 2)
    for u in (-3, 0, 3, 6):
        x, y = Q(u, 3.6)
        S.px(x, y, CY[1] if near else CY[3])
    # ankle clamp
    S.part(S.poly([Q(-5.0, -3.4), Q(5.0, -3.6), Q(5.0, -2.2), Q(-5.0, -2.0)]), IRON, bulge=0.3, group=g + 3)
    # the knee: an angular cap that juts forward and up over the joint, a dark hinge behind it
    S.part(S.ell(knee[0] - 1.6, knee[1] + 0.4, 2.4, 2.4), IRON, bulge=0.8, group=g + 4)
    kc = S.poly([G(-4.6, -3.0), G(-3.4, -6.4), G(1.4, -7.0), G(3.6, -5.0), G(3.0, -1.6), G(-1.0, -1.0)])
    S.part(kc, ORA if near else ORAD, bulge=1.6, group=g + 5, lift=0.4 if near else 0.15)
    S.tones(S.line1([G(-1.0, -6.4), G(0.4, -1.6)]), -1)
    if near:
        S.px(*G(-2.4, -4.6), (ORA, 6)); S.px(*G(1.8, -4.4), (ORA, 2))
    return knee, ank


def figure(pose=None):
    """pose: near/far=(thigh, bend, foot), lean, breathe, head (face variant), hd, arm=(dx, dy) fist centre from the
    shoulder, aim (deg, + up), punch (0..1 pushes the fist out), flame (thruster 0..2), lift"""
    p = pose or {}
    S = Sprite(W, H)
    near, far = p.get('near', (32, 36, 0)), p.get('far', (-24, 6, 0))
    gy = max(ground_y(*far), ground_y(*near))
    hip = (OX + p.get('hipdx', 0), OY - gy - p.get('lift', 0))
    lean = p.get('lean', 6); br = p.get('breathe', 0)
    a = rad(lean)
    up = (math.sin(a), -math.cos(a)); pp = (math.cos(a), math.sin(a))
    T = 8.4
    def P(u, v):
        return (hip[0] + up[0] * u * T + pp[0] * v, hip[1] + up[1] * u * T + pp[1] * v + br * u)
    # ---------------- thruster pack (behind)
    pk = S.poly([P(0.20, -8), P(0.98, -9), P(1.10, -14), P(0.92, -17.5), P(0.30, -16.5), P(0.12, -12)])
    S.part(pk, ARMD, bulge=1.4, group=3)
    S.part(S.poly([P(0.98, -9), P(1.10, -14), P(0.92, -17.5), P(0.84, -16.4), P(0.98, -13.6), P(0.88, -9.4)]), ORAD, bulge=0.4, group=3)
    S.tones(S.line1([P(0.60, -9.4), P(0.56, -16.6)]), -1)
    S.tones(S.line1([P(0.80, -9.6), P(0.80, -16.0)]), -1)
    an = P(1.10, -15.5)
    S.part(S.limb([an, (an[0] - 1.5, an[1] - 7)], 1.2), IRON, bulge=0.2, group=2)                   # antenna
    S.px(an[0] - 1.5, an[1] - 8, '#ff5040'); S.px(an[0] - 1.5, an[1] - 7, '#a02018')
    for u in (0.44, 0.30):
        S.px(*P(u, -15.2), (ARMD, 1)); S.px(*P(u, -13.8), (ARMD, 1))                    # vents
    S.part(S.poly([P(0.16, -11), P(0.20, -16.4), P(-0.02, -17.6), P(-0.08, -11.6)]), IRON, bulge=0.6, group=4)   # nozzle
    fl = p.get('flame', 0)
    nz = P(-0.14, -14.6)
    if fl:
        for i in range(2 + fl * 2):
            S.px(nz[0] - 0.5 - (i % 2) * 0.6, nz[1] + i, CY[min(3, i // 2)])
            S.px(nz[0] + 0.5 - (i % 2) * 0.6, nz[1] + i, CY[min(3, i // 2 + 1)])
    else:
        S.px(nz[0], nz[1] + 0.4, CY[2])
    # ---------------- far arm: a plain armoured arm, the hand steadies the gauntlet
    sh_f = P(0.86, 3.5)
    arm_o = p.get('arm', (14.0, 3.0)); aim = p.get('aim', 0); pu = p.get('punch', 0) * 5
    sh_n = P(0.80, -3.0)
    aa = rad(-aim)
    fc = (sh_n[0] + arm_o[0] + math.cos(aa) * pu, sh_n[1] + arm_o[1] + math.sin(aa) * pu)
    def F(u, v):          # gauntlet space: u along the forearm, v across (down when aim=0)
        return (fc[0] + math.cos(aa) * u - math.sin(aa) * v, fc[1] + math.sin(aa) * u + math.cos(aa) * v)
    fh = F(13.4, 5.2)
    S.part(S.limb([sh_f, ((sh_f[0] + fh[0]) / 2 - 1, (sh_f[1] + fh[1]) / 2 + 2.4), fh], 5.2, 4.6), SUITD, bulge=0.8, group=40)
    S.part(S.ell(fh[0], fh[1], 3.0, 2.8), IRON, bulge=0.7, group=41)
    # ---------------- legs
    hf = (hip[0] - 3.4, hip[1]); hn = (hip[0] + 3.0, hip[1] + 0.5)
    leg(S, hf, *far, near=False)
    S.part(S.ell(hip[0], hip[1] + 1, 8.4, 4.6), SUIT, bulge=0.8, group=10)
    S.part(S.poly([(hip[0] - 2.5, hip[1] - 1), (hip[0] + 6.5, hip[1] - 1), (hip[0] + 5.0, hip[1] + 5.4), (hip[0] + 1.4, hip[1] + 6.4), (hip[0] - 1.6, hip[1] + 4.6)]), ARM, bulge=0.9, group=11, lift=0.1)   # hip plate
    S.tones(S.line1([(hip[0] + 2.0, hip[1]), (hip[0] + 2.0, hip[1] + 5.6)]), -1)
    leg(S, hn, *near, near=True)
    # ---------------- torso: ribbed belly, a deep chest plate, the core
    S.part(S.poly([P(-0.10, -6.5), P(-0.10, 6.5), P(0.42, 7.5), P(0.42, -7.5)]), SUIT, bulge=1.2, group=50)
    for u in (0.10, 0.24):
        S.tones(S.line1([P(u, -6.6), P(u, 7.0)]), -1)
    chest = S.poly([P(0.32, -9.5), P(0.36, 9.5), P(0.74, 12.2), P(1.02, 10.5), P(1.14, 4.0), P(1.14, -7.0), P(0.86, -10.5)])
    S.part(chest, ARM, bulge=2.6, group=51, lift=0.28)
    S.part(S.poly([P(0.36, 4.0), P(0.36, 9.5), P(0.74, 12.2), P(0.92, 11.2), P(0.70, 6.0)]) & chest, ORA, bulge=0.7, group=52)
    S.tones(S.line1([P(0.36, -9.0), P(0.38, 9.4)]), -1)
    S.tones(S.line1([P(0.50, 3.2), P(1.04, 3.6)]), -1)                                             # chest seam
    for u in (0.94, 0.86, 0.78):
        S.px(*P(u, 6.4), (ARM, 1)); S.px(*P(u, 7.4), (ARM, 1))                                    # intake slots
    S.px(*P(0.46, 5.0), (ARM, 2)); S.px(*P(0.46, 10.4), (ORA, 2)); S.px(*P(0.98, 9.6), (ARM, 6))
    cx, cy = P(0.62, 8.2)
    S.part(S.ell(cx, cy, 2.4, 2.4), IRON, bulge=0.4, group=53)
    glow(S, [(cx - 1, cy - 1, 0), (cx, cy - 1, 1), (cx - 1, cy, 1), (cx, cy, 2)])
    S.part(S.poly([P(-0.02, -7.0), P(-0.02, 7.2), P(-0.16, 7.2), P(-0.16, -7.0)]), IRON, bulge=0.3, group=54)
    bx, by = P(-0.09, 5.4)
    S.part(S.rect(bx - 1.6, by - 1.4, 3.2, 2.8), GOLD, bulge=0.3, group=55)
    for v in (-5.0, -1.4):
        c = P(-0.02, v)
        S.part(S.poly([(c[0] - 1.6, c[1] - 1.8), (c[0] + 1.6, c[1] - 1.8), (c[0] + 1.6, c[1] + 2.2), (c[0] - 1.6, c[1] + 2.2)]), ARMD, bulge=0.5, group=56)   # belt cells
        S.px(c[0], c[1] - 0.6, CY[2])
    # air hose from the pack up to the collar
    S.part(S.limb([P(0.90, -10.5), P(1.12, -9.0), P(1.14, -6.0)], 2.2), IRON, bulge=0.3, group=57)
    # ---------------- collar ring, head, bubble
    neck = P(1.42, 1.5)
    hd = p.get('hd', (0, 0))
    S.part(S.poly([P(1.02, -6.5), P(1.04, 8.5), P(1.28, 8.0), P(1.28, -6.0)]), ORA, bulge=0.7, group=890)
    S.tones(S.line1([P(1.10, -6.0), P(1.10, 8.2)]), -1)
    n = faces.ACE_N
    hx0, hy0 = int(round(neck[0] + hd[0] - n[0])), int(round(neck[1] + hd[1] - n[1] - 1))
    S.stamp(hx0, hy0, faces.rows(faces.ACE, faces.ACE_VAR, p.get('head', 'base')), dict(faces.PAL), group=910, line=True)
    bc = (hx0 + 9.5, hy0 + 7.5)
    dome = S.ell(bc[0], bc[1] + 1, 10.2, 9.4)
    ring = dome & ~S.ell(bc[0], bc[1] + 1, 9.1, 8.3) & (S.yy < neck[1] - 1)
    S.part(ring, GLASS, bulge=0.4, group=915, lift=0.3)
    # reflections on the glass: a long streak on the lit side, a short one opposite
    for (dx, dy) in ((-7, -4), (-6, -5), (-5, -6), (-4, -7), (-7, -2)):
        S.px(bc[0] + dx, bc[1] + dy, '#ffffff')
    for (dx, dy) in ((6, 5), (7, 4)):
        S.px(bc[0] + dx, bc[1] + dy, '#9adcec')
    # ---------------- near arm: the huge shoulder, the upper arm, the gravity gauntlet
    # the gravity cannon: long and level — rear housing, receiver with a drum, slotted shroud, barrel, muzzle ring
    rk = (0, -1.6, -0.8)[p.get('fire', 0) % 3]
    def Fk(u, v):
        return F(u + rk, v)
    S.part(S.poly([Fk(-4, -6.6), Fk(11, -6.6), Fk(11, -4.8), Fk(-4, -4.8)]), IRON, bulge=0.4, group=60)               # top rail
    S.part(S.poly([Fk(8.4, -8.0), Fk(10.0, -8.0), Fk(10.0, -6.4), Fk(8.4, -6.4)]), IRON, bulge=0.3, group=60)          # sight
    S.part(S.poly([Fk(-11, -4.6), Fk(3, -5.2), Fk(3, 4.6), Fk(-11, 4.0), Fk(-12.4, 0)]), ARM, bulge=1.8, group=61, lift=0.2)   # rear housing
    S.part(S.poly([Fk(-9.6, -4.7), Fk(-7.2, -4.8), Fk(-7.2, 4.2), Fk(-9.6, 4.1)]), ORA, bulge=0.4, group=61)
    S.part(S.poly([Fk(-5.4, -2.6), Fk(1.4, -2.8), Fk(1.4, -0.8), Fk(-5.4, -0.6)]), IRON, bulge=0.3, group=62)           # lit slit
    for i, c in enumerate((2, 1, 0, 0, 1, 2)):
        S.px(*Fk(-4.6 + i * 1.0, -1.7), CY[c])
    S.px(*Fk(-4.0, 2.6), (ARM, 2)); S.px(*Fk(0.0, 2.8), (ARM, 2)); S.px(*Fk(-6.2, 2.4), (ARM, 6))
    S.part(S.poly([Fk(3, -4.8), Fk(9, -4.8), Fk(9, 3.6), Fk(3, 4.2)]), IRON, bulge=0.9, group=63)                       # receiver
    S.tones(S.line1([Fk(6, -4.6), Fk(6, 3.6)]), +1)
    S.part(S.ell(*Fk(5.6, 5.4), 3.6, 3.4), ORA, bulge=0.9, group=64)                                                    # drum
    S.px(*Fk(5.2, 5.0), (ORA, 6)); S.tones(S.line1([Fk(3.4, 6.4), Fk(7.8, 6.2)]), -1)
    S.part(S.poly([Fk(9, -4.0), Fk(18.4, -3.6), Fk(18.4, 2.6), Fk(9, 3.0)]), ARM, bulge=1.2, group=65, lift=0.18)       # shroud
    for u in (10.8, 12.8, 14.8, 16.8):
        S.px(*Fk(u, -1.6), (ARM, 1)); S.px(*Fk(u, -0.6), (ARM, 1)); S.px(*Fk(u + 0.9, -1.6), (ARM, 6))
    S.tones(S.line1([Fk(9.4, 1.2), Fk(18, 1.0)]), -1)
    S.part(S.poly([Fk(18.4, -2.4), Fk(24, -2.2), Fk(24, 1.2), Fk(18.4, 1.4)]), STEEL, bulge=0.6, group=66)              # barrel
    S.part(S.poly([Fk(23, -3.4), Fk(25.6, -3.4), Fk(25.6, 2.4), Fk(23, 2.4)]), IRON, bulge=0.6, group=67)               # muzzle ring
    S.px(*Fk(24.6, -1.0), CY[1]); S.px(*Fk(24.6, 0.0), CY[0])
    S.part(S.poly([Fk(-2.6, 4.0), Fk(0.6, 4.0), Fk(1.0, 8.0), Fk(-2.6, 8.4)]), IRON, bulge=0.4, group=68)               # grip
    S.part(S.poly([Fk(12, 2.8), Fk(15, 2.8), Fk(14.6, 6.2), Fk(12, 6.2)]), IRON, bulge=0.4, group=69)                   # fore grip
    hn_ = F(-1.0, 6.0)
    el = (sh_n[0] * 0.5 + hn_[0] * 0.5 - 3.5, sh_n[1] * 0.5 + hn_[1] * 0.5 + 2.0)
    S.part(S.limb([sh_n, el], 6.4, 6.0), SUIT, bulge=0.9, group=80)
    S.part(S.limb([el, hn_], 6.8, 6.4), ARM, bulge=1.0, group=81, lift=0.12)                                           # forearm plate
    S.tones(S.line1([(el[0] + 1, el[1] - 2.4), (el[0] + 2.4, el[1] + 3.0)]), -1)
    S.part(S.ell(hn_[0] + 0.4, hn_[1] + 0.2, 3.6, 3.4), IRON, bulge=0.8, group=82)                                     # glove
    S.tones(S.line1([(hn_[0] + 0.8, hn_[1] - 0.6), (hn_[0] + 3.2, hn_[1] - 0.4)]), -1)
    S.tones(S.line1([(hn_[0] + 0.8, hn_[1] + 1.2), (hn_[0] + 3.0, hn_[1] + 1.4)]), -1)
    # shoulder: a great round shell with an orange band and a lamp
    sc = (sh_n[0] - 0.5, sh_n[1] - 1.0)
    shd = S.ell(sc[0], sc[1], 8.2, 7.4)
    S.part(shd, ARM, bulge=2.2, group=83, lift=0.25)
    S.part(S.poly([(sc[0] - 9, sc[1] + 2.4), (sc[0] + 9, sc[1] + 2.0), (sc[0] + 9, sc[1] + 4.6), (sc[0] - 9, sc[1] + 5.0)]) & shd, ORA, bulge=0.4, group=83)
    S.tones(S.line1([(sc[0] + 2.5, sc[1] - 7), (sc[0] + 3.5, sc[1] + 2)]), -1)
    for (dx, dy) in ((-5, 0), (5, -1), (-3, -5), (4, -5)):
        if shd[int(sc[1] + dy), int(sc[0] + dx)]:
            S.px(sc[0] + dx, sc[1] + dy, (ARM, 2)); S.px(sc[0] + dx, sc[1] + dy - 1, (ARM, 6))      # bolts
    for i in range(3):
        S.px(sc[0] - 6 + i * 2, sc[1] + 3.4, (ORA, 1))                                              # hazard ticks on the band
    S.px(sc[0] + 5, sc[1] + 3.2, '#fff6d8'); S.px(sc[0] + 6, sc[1] + 3.2, '#fff6d8')               # unit mark
    glow(S, [(sc[0] - 2, sc[1] - 2, 0), (sc[0] - 1, sc[1] - 2, 1), (sc[0] - 2, sc[1] - 1, 1), (sc[0] - 1, sc[1] - 1, 2)])
    S.finish()
    return S.img(), F(26.5, -0.5)


if __name__ == '__main__':
    from PIL import Image
    from kit import flipx
    import figs
    poses = [dict(), dict(near=(42, 16, 0), far=(-36, 20, -8), lean=14, lift=1, flame=1), dict(punch=1, lean=16, near=(40, 30, 0), far=(-34, 8, 0), head='grit'),
             dict(near=(70, 96, 20), far=(-10, 80, 40), lift=14, flame=2, lean=-4)]
    Z = 6
    ims = [figure(p)[0] for p in poses]
    out = Image.new('RGBA', (len(poses) * 74 * Z, 70 * Z), (74, 88, 102, 255))
    for i, im in enumerate(ims):
        a = np.array(im)[..., 3] > 0; ys = np.nonzero(a.any(1))[0]
        print(ys.max() - ys.min() + 1)
        c = im.crop((8, 12, 82, 82))
        out.alpha_composite(c.resize((c.width * Z, c.height * Z), Image.NEAREST), (i * 74 * Z, 0))
    out.convert('RGB').save('/mnt/project-files/bitbox/rungun/zeroline/v8-titan-poses.png')
    bg = Image.open('/tmp/zl_h3/f701.png').convert('RGBA')
    bg.alpha_composite(ims[1], (66 - OX, 223 - OY))
    bg.alpha_composite(ims[3], (150 - OX, 180 - OY))
    bg.resize((1280, 960), Image.NEAREST).convert('RGB').save('/mnt/project-files/bitbox/rungun/zeroline/v8-titan-ingame.png')
