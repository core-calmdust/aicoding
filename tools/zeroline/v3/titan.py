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
THIGH, SHIN = 5.0, 5.4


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
    S.crease([(knee[0] - 2.4, knee[1] - 1.4), (knee[0] + 1.0, knee[1] - 0.4)], light=False)
    # the greave: a big bell-shaped shell that widens to the boot
    ux, uy = ank[0] - knee[0], ank[1] - knee[1]; ul = math.hypot(ux, uy) or 1; ux, uy = ux / ul, uy / ul
    px_, py_ = -uy, ux
    def G(u, v):
        return (knee[0] + ux * u + px_ * v, knee[1] + uy * u + py_ * v)
    shell = S.poly([G(-2.0, -4.2), G(-2.0, 4.4), G(SHIN + 1, 6.2), G(SHIN + 1, -6.0)])
    S.part(shell, am, bulge=1.4, group=g + 1, lift=0.12 if near else 0)
    S.tones(S.line1([G(1.0, -3.6), G(SHIN - 0.5, -4.8)]), -1)
    S.tones(S.line1([G(SHIN - 1.0, -5.0), G(SHIN - 1.0, 5.2)]), -1)
    f = rad(foot)
    ax, ay = ank
    d = (math.cos(f), math.sin(f)); n = (-d[1], d[0])
    def Q(u, v):
        return (ax + d[0] * u + n[0] * v, ay + 1.5 + d[1] * u + n[1] * v)
    boot = S.poly([Q(-5.6, -2.6), Q(5.6, -2.8), Q(8.0, -1.6), Q(9.6, 1.0), Q(9.2, 3.4), Q(-5.6, 3.4)])
    S.part(boot, am, bulge=1.1, group=g + 2)
    S.part(S.poly([Q(5.6, -2.6), Q(8.0, -1.6), Q(9.6, 1.0), Q(9.2, 2.4), Q(6.0, 2.4)]), ORA if near else ORAD, bulge=0.6, group=g + 2)   # toe cap
    S.part(S.poly([Q(-5.8, 2.4), Q(9.6, 2.4), Q(9.2, 4.6), Q(-5.8, 4.6)]), SOLE, bulge=0.3, group=g + 2)
    for u in (-3, 0, 3, 6):
        x, y = Q(u, 3.6)
        S.px(x, y, CY[1] if near else CY[3])
    # ankle clamp
    S.part(S.poly([Q(-5.0, -3.4), Q(5.0, -3.6), Q(5.0, -2.2), Q(-5.0, -2.0)]), IRON, bulge=0.3, group=g + 3)
    # knee cap
    S.part(S.ell(knee[0] + 1.0, knee[1] - 0.2, 3.2, 3.2), ORA if near else ORAD, bulge=0.9, group=g + 4)
    if near:
        S.px(knee[0] + 0.4, knee[1] - 1.2, (ORA, 6))
    return knee, ank


def figure(pose=None):
    """pose: near/far=(thigh, bend, foot), lean, breathe, head (face variant), hd, arm=(dx, dy) fist centre from the
    shoulder, aim (deg, + up), punch (0..1 pushes the fist out), flame (thruster 0..2), lift"""
    p = pose or {}
    S = Sprite(W, H)
    near, far = p.get('near', (24, 22, 0)), p.get('far', (-22, 6, 0))
    gy = max(ground_y(*far), ground_y(*near))
    hip = (OX + p.get('hipdx', 0), OY - gy - p.get('lift', 0))
    lean = p.get('lean', 6); br = p.get('breathe', 0)
    a = rad(lean)
    up = (math.sin(a), -math.cos(a)); pp = (math.cos(a), math.sin(a))
    T = 10.0
    def P(u, v):
        return (hip[0] + up[0] * u * T + pp[0] * v, hip[1] + up[1] * u * T + pp[1] * v + br * u)
    # ---------------- thruster pack (behind)
    pk = S.poly([P(0.20, -8), P(0.98, -9), P(1.10, -14), P(0.92, -17.5), P(0.30, -16.5), P(0.12, -12)])
    S.part(pk, ARMD, bulge=1.4, group=3)
    S.part(S.poly([P(0.98, -9), P(1.10, -14), P(0.92, -17.5), P(0.84, -16.4), P(0.98, -13.6), P(0.88, -9.4)]), ORAD, bulge=0.4, group=3)
    S.tones(S.line1([P(0.60, -9.4), P(0.56, -16.6)]), -1)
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
    arm_o = p.get('arm', (13.5, 8.5)); aim = p.get('aim', 0); pu = p.get('punch', 0) * 5
    sh_n = P(0.80, -3.0)
    aa = rad(-aim)
    fc = (sh_n[0] + arm_o[0] + math.cos(aa) * pu, sh_n[1] + arm_o[1] + math.sin(aa) * pu)
    def F(u, v):          # gauntlet space: u along the forearm, v across (down when aim=0)
        return (fc[0] + math.cos(aa) * u - math.sin(aa) * v, fc[1] + math.sin(aa) * u + math.cos(aa) * v)
    fh = F(-2.0, 5.6)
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
    cx, cy = P(0.62, 8.2)
    S.part(S.ell(cx, cy, 2.4, 2.4), IRON, bulge=0.4, group=53)
    glow(S, [(cx - 1, cy - 1, 0), (cx, cy - 1, 1), (cx - 1, cy, 1), (cx, cy, 2)])
    S.part(S.poly([P(-0.02, -7.0), P(-0.02, 7.2), P(-0.16, 7.2), P(-0.16, -7.0)]), IRON, bulge=0.3, group=54)
    bx, by = P(-0.09, 5.4)
    S.part(S.rect(bx - 1.6, by - 1.4, 3.2, 2.8), GOLD, bulge=0.3, group=55)
    # ---------------- collar ring, head, bubble
    neck = P(1.16, 1.5)
    hd = p.get('hd', (0, 0))
    S.part(S.poly([P(1.02, -6.5), P(1.04, 8.5), P(1.28, 8.0), P(1.28, -6.0)]), ORA, bulge=0.7, group=890)
    S.tones(S.line1([P(1.10, -6.0), P(1.10, 8.2)]), -1)
    n = faces.NAIRA_N
    hx0, hy0 = int(round(neck[0] + hd[0] - n[0])), int(round(neck[1] + hd[1] - n[1] - 1))
    S.stamp(hx0, hy0, faces.rows(faces.NAIRA, faces.NAIRA_VAR, p.get('head', 'base')), dict(faces.PAL), group=910, line=True)
    bc = (hx0 + 9.5, hy0 + 7.5)
    dome = S.ell(bc[0], bc[1], 11.0, 10.4)
    ring = dome & ~S.ell(bc[0], bc[1], 9.9, 9.3) & (S.yy < neck[1] - 1)
    S.part(ring, GLASS, bulge=0.4, group=915, lift=0.3)
    # reflections on the glass: a long streak on the lit side, a short one opposite
    for (dx, dy) in ((-7, -4), (-6, -5), (-5, -6), (-4, -7), (-7, -2)):
        S.px(bc[0] + dx, bc[1] + dy, '#ffffff')
    for (dx, dy) in ((6, 5), (7, 4)):
        S.px(bc[0] + dx, bc[1] + dy, '#9adcec')
    # ---------------- near arm: the huge shoulder, the upper arm, the gravity gauntlet
    el = F(-9.5, -0.5)
    S.part(S.limb([sh_n, el], 6.4, 6.0), SUIT, bulge=0.9, group=80)
    g0 = S.poly([F(-8.5, -6.0), F(3.5, -7.0), F(8.5, -3.0), F(8.5, 4.0), F(3.5, 7.4), F(-8.5, 6.4)])
    S.part(g0, ARM, bulge=2.4, group=86, lift=0.22)
    S.part(S.poly([F(-8.5, -6.0), F(-5.5, -6.3), F(-5.5, 6.7), F(-8.5, 6.4)]), IRON, bulge=0.5, group=87)        # cuff ring
    S.part(S.poly([F(2.6, -7.0), F(3.5, -7.0), F(8.5, -3.0), F(8.5, 4.0), F(3.5, 7.4), F(2.6, 7.4), F(4.2, 0)]), ORA, bulge=1.0, group=88)   # knuckle block
    for v in (-3.4, -0.2, 3.0):
        S.tones(S.line1([F(4.6, v), F(8.2, v)]), -1)
    S.tones(S.line1([F(-5.0, 2.4), F(2.4, 2.6)]), -1)
    S.part(S.poly([F(-4.2, -4.4), F(1.4, -4.8), F(1.4, -2.6), F(-4.2, -2.4)]), IRON, bulge=0.3, group=89)        # the gravity slit
    for i, c in enumerate((2, 1, 0, 0, 1)):
        S.px(*F(-3.4 + i * 1.0, -3.6), CY[c])
    S.px(*F(-3.0, 4.6), (ARM, 2)); S.px(*F(0.0, 4.8), (ARM, 2))                                                    # bolts
    # shoulder: a great round shell with an orange band and a lamp
    sc = (sh_n[0] - 0.5, sh_n[1] - 1.0)
    shd = S.ell(sc[0], sc[1], 8.2, 7.4)
    S.part(shd, ARM, bulge=2.2, group=83, lift=0.25)
    S.part(S.poly([(sc[0] - 9, sc[1] + 2.4), (sc[0] + 9, sc[1] + 2.0), (sc[0] + 9, sc[1] + 4.6), (sc[0] - 9, sc[1] + 5.0)]) & shd, ORA, bulge=0.4, group=83)
    S.tones(S.line1([(sc[0] + 2.5, sc[1] - 7), (sc[0] + 3.5, sc[1] + 2)]), -1)
    glow(S, [(sc[0] - 2, sc[1] - 2, 0), (sc[0] - 1, sc[1] - 2, 1), (sc[0] - 2, sc[1] - 1, 1), (sc[0] - 1, sc[1] - 1, 2)])
    S.finish()
    return S.img(), F(9.5, 0.5)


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
