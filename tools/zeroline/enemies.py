"""ZERO LINE — the Skyjack gang and the people around them, drawn as rigs at 1x (facing right, the game mirrors them).
- goon: the rank and file. Khaki suit, olive vest, a carbine. Comic: a lazy grin when idle, a jump and "!?" when he
  spots Naira, screaming and flailing when the gravity flips under him, x-eyes when he lands flat.
- bruiser: a big man in magnetic boots (they glow red): the flip does not move him. A rotary cannon on his arm.
- crew: the station engineer the gang tied up; cut him loose and he gives you a supply pod, salutes and runs.
Every figure is posed in its own body space and then turned by `rot` about its middle, so tumbling and spinning
frames come out of the same rig. Canvas W×H, the ground point at (OX, OY) (as Naira's)."""
import math
from pix import Layer, R
from naira import W, H, OX, OY, rot_rows
import gheads

KHAKI = R('#d0b070'); KHAKI2 = R('#a88c56')
VEST = R('#6e7e36')
GBOOT = R('#6a4a34'); GBOOT2 = R('#523828'); GSOLE = R('#2a1c16')
GLOVE = R('#4a3a2c')
RIFLE = R('#3e3a40'); RIFLE2 = R('#6a6470'); STOCK = R('#7a5a3a')
RED = R('#e2343e')
HEAVY = R('#7a3a3a'); HEAVY2 = R('#5c2a2c')       # the bruiser's armour (maroon)
HPLATE = R('#9a9aa8')
MAGR = R('#ff3a2a', glow=True)
CANNON = R('#4a4a58'); CANNON2 = R('#7c7c8e')
ORANGE = R('#ff8a1e'); ORANGE2 = R('#c86414')
CBOOT = R('#5a5a6a')
ROPE = R('#d8c890')


def rad(d):
    return math.radians(d)


class Fig:
    """a figure being drawn: points are given in body space and turned by rot about the centre c"""
    def __init__(self, rot=0, cy=20, light=None):
        self.L = Layer(W, H)
        if light:
            self.L.LIGHT = light
        self.rot = rot
        self.c = (OX, OY - cy)
        self.ca, self.sa = math.cos(rad(rot)), math.sin(rad(rot))

    def T(self, p):
        dx, dy = p[0] - self.c[0], p[1] - self.c[1]
        return (self.c[0] + dx * self.ca - dy * self.sa, self.c[1] + dx * self.sa + dy * self.ca)

    def limb(self, pts, w0, w1=None):
        return self.L.limb([self.T(p) for p in pts], w0, w1)

    def poly(self, pts):
        return self.L.poly([self.T(p) for p in pts])

    def ell(self, cx, cy, rx, ry):
        x, y = self.T((cx, cy))
        if abs(self.sa) > 0.7:
            rx, ry = ry, rx
        return self.L.ell(x, y, rx, ry)

    def line(self, pts):
        return self.L.line1([self.T(p) for p in pts])

    def stamp_head(self, heads, key, nx, ny, var, neck, group=50, extra_rot=0):
        rows, mp = rot_rows(heads[var], int(round((self.rot + extra_rot) / 90.0)))
        hx_, hy_ = mp(nx, ny)
        x, y = self.T(neck)
        return self.L.stamp(int(round(x - hx_)), int(round(y - hy_)), rows, key, group=group)


def leg(F, hip, thigh, bend, foot, near, mats, w=(6.8, 6.0, 5.6)):
    suit, boot, sole, glow = mats
    a = rad(thigh)
    knee = (hip[0] + math.sin(a) * 6.0, hip[1] + math.cos(a) * 6.0)
    b = rad(thigh - bend)
    ank = (knee[0] + math.sin(b) * 5.6, knee[1] + math.cos(b) * 5.6)
    g = 10 if near else 11
    F.L.part(F.limb([hip, knee], w[0], w[1]), suit, s1=1, s2=2, group=g)
    F.L.part(F.limb([knee, ank], w[1], w[2]), suit, s1=1, s2=2, group=g)
    f = rad(foot); d = (math.cos(f), math.sin(f)); n = (-d[1], d[0])

    def Q(u, v):
        return (ank[0] + d[0] * u + n[0] * v, ank[1] + d[1] * u + n[1] * v)
    F.L.part(F.poly([Q(-3.2, -2.6), Q(2.4, -3.0), Q(3.2, 0), Q(6.2, 0.6), Q(6.6, 2.8), Q(-3.8, 2.8), Q(-4.0, 0.4)]), boot, s1=1, s2=2, group=g + 4)
    F.L.part(F.poly([Q(-4.2, 2.6), Q(6.8, 2.6), Q(6.8, 4.2), Q(-4.2, 4.2)]), sole, s1=0, s2=1, rim=False, group=g + 6)
    if glow is not None:
        F.L.put(F.line([Q(-3.4, 4.6), Q(6.0, 4.6)]), glow.cols[3])
    return knee, ank


def ground(thigh, bend, foot):
    a = rad(thigh)
    knee = (math.sin(a) * 6.0, math.cos(a) * 6.0)
    b = rad(thigh - bend)
    ank = (knee[0] + math.sin(b) * 5.6, knee[1] + math.cos(b) * 5.6)
    f = rad(foot); d = (math.cos(f), math.sin(f)); n = (-d[1], d[0])
    return max(ank[1] + d[1] * u + n[1] * 4.4 for u in (-4.2, 6.8))


def arm(F, sh, hand, mat, bend_out=1, glove=GLOVE, group=30, w=4.8, ln=5.0, gl=2.6):
    dx, dy = hand[0] - sh[0], hand[1] - sh[1]
    dist = math.hypot(dx, dy) or 1
    mid = ((sh[0] + hand[0]) / 2, (sh[1] + hand[1]) / 2)
    h = math.sqrt(max(0, ln ** 2 - (dist / 2) ** 2))
    el = (mid[0] - dy / dist * bend_out * h, mid[1] + dx / dist * bend_out * h)
    F.L.part(F.limb([sh, el], w, w - 0.4), mat, s1=1, s2=2, group=group)
    F.L.part(F.limb([el, hand], w - 0.4, w - 0.6), mat, s1=1, s2=2, group=group)
    if glove is not None:
        F.L.part(F.ell(hand[0], hand[1], gl, gl * 0.92), glove, s1=0, s2=1, group=group + 1)
    return el


def carbine(F, grip, ang, group=40):
    a = rad(ang); d = (math.cos(a), math.sin(a)); n = (-d[1], d[0])

    def Q(u, v):
        return (grip[0] + d[0] * u + n[0] * v, grip[1] + d[1] * u + n[1] * v)
    F.L.part(F.poly([Q(-8, -1.2), Q(-2, -2.6), Q(-1.6, 1.4), Q(-7.6, 2.8)]), STOCK, s1=1, s2=1, group=group)
    F.L.part(F.poly([Q(-2.4, -3.4), Q(8.0, -3.4), Q(8.0, 1.2), Q(2.4, 1.2), Q(1.6, 4.4), Q(-0.6, 4.4), Q(-0.8, 1.2), Q(-2.4, 1.2)]), RIFLE, s1=1, s2=1, group=group + 1)
    F.L.part(F.poly([Q(8.0, -2.4), Q(14.4, -2.4), Q(14.4, -0.4), Q(8.0, -0.4)]), RIFLE2, s1=0, s2=1, group=group + 2)
    F.L.part(F.poly([Q(3.4, 1.2), Q(5.6, 1.2), Q(6.4, 5.0), Q(4.2, 5.0)]), RIFLE, s1=0, s2=1, group=group + 3)
    F.L.paint(F.line([Q(-1.6, -2.6), Q(7.4, -2.6)]), RIFLE.cols[4])
    return Q(15, -1.4)


# ---------------- the goon ----------------
# a pose: lean, near/far legs (thigh, bend, foot), the arms (relative hand targets or 'gun'), head var, rot, lift
def goon(pose='idle', k=0, light=None):
    P = GPOSES[pose](k)
    F = Fig(P.get('rot', 0), light=light)
    mats_n = (KHAKI, GBOOT, GSOLE, None); mats_f = (KHAKI2, GBOOT2, GSOLE, None)
    near, far = P['near'], P['far']
    gy = max(ground(*far), ground(*near)) if P.get('feet', True) else 12
    hip = (OX + P.get('dx', 0), OY - gy - P.get('lift', 0))
    lean = P.get('lean', 4)
    a = rad(lean); up = (math.sin(a), -math.cos(a)); perp = (math.cos(a), math.sin(a))

    def B(u, v):   # body space: u up the spine (1 = shoulders, 10 px), v across (+ front)
        return (hip[0] + up[0] * u * 10 + perp[0] * v, hip[1] + up[1] * u * 10 + perp[1] * v)
    sh_f, sh_b = B(0.92, 1.8), B(0.92, -3.8)
    GW = (8.2, 7.4, 6.4)   # baggy trousers (claude/bitbox-rungun-style.md: thick limbs, a low wide stance)
    # far arm
    ha = P.get('far_hand'); hb = P.get('near_hand')
    gun = P.get('gun')
    if gun is not None:
        ang = gun
        d = (math.cos(rad(ang)), math.sin(rad(ang)))
        grip = (sh_f[0] + 3 + d[0] * 3 + P.get('recoil', 0), sh_f[1] + 5 + d[1] * 3)
        hb = (grip[0] - d[0] + d[1], grip[1] - d[1] + 1.5)
        ha = (grip[0] + d[0] * 6 - d[1] * 3, grip[1] + d[1] * 6 + d[0] * 3)
        ha = (ha[0] - sh_b[0], ha[1] - sh_b[1]); hb = (hb[0] - sh_f[0], hb[1] - sh_f[1])
    arm(F, sh_b, (sh_b[0] + ha[0], sh_b[1] + ha[1]), KHAKI2, bend_out=P.get('fb', -1), group=30, w=5.6, gl=3.0)
    leg(F, (hip[0] - 2.5, hip[1]), *far, near=False, mats=mats_f, w=GW)
    leg(F, (hip[0] + 2.5, hip[1] + .5), *near, near=True, mats=mats_n, w=GW)
    F.L.part(F.ell(hip[0], hip[1], 7.0, 3.8), KHAKI, s1=1, s2=2, group=10)
    # torso: a pot belly under the vest, the vest with pouches and a red armband on the near arm
    body = F.poly([B(1.08, -6.2), B(1.08, 5.2), B(0.6, 7.6), B(0.15, 6.8), B(-0.12, 5.6), B(-0.12, -6.2), B(0.5, -6.8)])
    F.L.part(body, KHAKI, s1=1, s2=3, group=21)
    vest = F.poly([B(1.02, -5.8), B(1.02, 4.4), B(0.55, 6.6), B(0.2, 5.8), B(0.2, -6.0)])
    F.L.part(vest, VEST, s1=1, s2=2, group=22)
    F.L.paint(F.line([B(0.7, 1.0), B(0.25, 1.4)]), VEST.cols[1])
    F.L.part(F.poly([B(0.52, 2.2), B(0.52, 5.6), B(0.22, 5.6), B(0.22, 2.2)]), VEST, s1=0, s2=1, group=23)
    F.L.part(F.poly([B(0.52, -2.6), B(0.52, 0.6), B(0.24, 0.6), B(0.24, -2.6)]), VEST, s1=0, s2=1, group=25)
    F.L.part(F.poly([B(0.12, -6.6), B(0.12, 6.4), B(-0.12, 6.4), B(-0.12, -6.6)]), GSOLE, s1=0, s2=1, rim=False, group=24)
    F.L.dot(*F.T(B(0.0, 1.0)), '#d8c060')
    neck = B(1.02, 0.4)
    F.stamp_head(gheads.GHEADS, gheads.GKEY, gheads.GNX, gheads.GNY, P.get('head', 'base'), (neck[0], neck[1] + 2), extra_rot=P.get('hrot', 0))
    if gun is not None:
        mz = carbine(F, grip, ang)
    else:
        mz = None
        if P.get('nade'):
            g = (sh_f[0] + hb[0], sh_f[1] + hb[1])
            F.L.part(F.ell(g[0], g[1] - 2, 2.4, 2.4), RIFLE2, s1=0, s2=1, group=45)
            F.L.dot(*F.T((g[0] + 1, g[1] - 4)), RED.cols[4])
    arm(F, sh_f, (sh_f[0] + hb[0], sh_f[1] + hb[1]), KHAKI, bend_out=P.get('nb', 1), group=32, w=5.6, gl=3.0)
    if P.get('wrench'):   # cleaning the carbine: a rag in the near hand
        h = (sh_f[0] + hb[0], sh_f[1] + hb[1])
        F.L.put(F.ell(h[0] + 1, h[1] - 2, 2.2, 1.6), '#e8e0d0')
    F.L.finish()
    return F.L, (F.T(mz) if mz else None)


def _walk(k):
    cyc = [(30, 20, 0), (14, 36, 8), (-4, 30, 4), (-22, 18, -4), (-30, 40, 20), (-10, 80, 44), (16, 74, 30), (32, 40, 6)]
    return dict(near=cyc[k % 8], far=cyc[(k + 4) % 8], gun=8 + (k % 2), lean=6)


def _flee(k):
    cyc = [(36, 22, 0), (14, 44, 8), (-8, 34, 4), (-30, 18, -4), (-36, 48, 24), (-12, 92, 50), (18, 86, 34), (40, 44, 6)]
    return dict(near=cyc[k % 8], far=cyc[(k + 4) % 8], lean=14, head='shout',
                far_hand=(-6 + (k % 2) * 4, -10), near_hand=(7 - (k % 2) * 4, -11), nb=-1, fb=1)


def _kdie(k):
    # stabbed: clutch the belly, double over, drop to the knees, fall on the face
    return [dict(near=(20, 24, 0), far=(-14, 20, 0), lean=-14, head='hurt', far_hand=(4, 6), near_hand=(5, 7), nb=-1),
            dict(near=(24, 40, 0), far=(-10, 36, 0), lean=26, head='hurt', far_hand=(5, 7), near_hand=(6, 8), nb=-1),
            dict(near=(70, 120, 10), far=(60, 116, 10), lean=34, head='hurt', far_hand=(6, 6), near_hand=(7, 7), nb=-1, lift=-7),
            dict(near=(80, 110, 10), far=(74, 108, 10), lean=60, head='hurt', far_hand=(8, 2), near_hand=(9, 3), nb=-1, lift=-10, feet=False),
            dict(near=(92, 20, 0), far=(88, 26, 0), lean=92, head='hurt', far_hand=(9, -1), near_hand=(10, 0), nb=-1, lift=-8, feet=False, dx=4),
            dict(near=(92, 40, 0), far=(88, 10, 0), lean=92, head='hurt', far_hand=(9, -1), near_hand=(10, 1), nb=-1, lift=-8, feet=False, dx=4)][k]


def _burn(k):
    # caught in a blast: stiff and smoking, shaking, then crumbling to a heap of ash (the game tints it charcoal)
    base = dict(near=(14, 10, 0), far=(-12, 8, 0), lean=-4, head='hurt', far_hand=(-6, -4), near_hand=(6, -5), nb=-1, fb=1)
    if k < 3:
        base['dx'] = (0, -1, 1)[k]
        return base
    return [dict(near=(40, 70, 10), far=(-10, 60, 10), lean=10, head='hurt', far_hand=(-4, 4), near_hand=(5, 3), nb=-1, lift=-3),
            dict(near=(70, 120, 10), far=(60, 116, 10), lean=30, head='hurt', far_hand=(4, 6), near_hand=(6, 6), nb=-1, lift=-8),
            dict(near=(86, 4, 0), far=(80, 10, 0), lean=-96, head='hurt', feet=False, lift=-6, dx=-4, far_hand=(-5, -3), near_hand=(4, -5), nb=-1)][k - 3]


GPOSES = {
    'idle': lambda k: dict(near=(16, 10 + k * 4, 0), far=(-14, 8 + k * 4, 0), lean=-2, head='smug',
                           far_hand=(-1, 9), near_hand=(2, 9), nb=-1),
    'walk': _walk,
    'aim': lambda k: dict(near=(20, 16, 0), far=(-18, 12, 0), gun=0, lean=8, head='base'),
    'fire': lambda k: dict(near=(20, 16, 0), far=(-18, 12, 0), gun=-2, lean=4, recoil=-1.6, head='base'),
    'alert': lambda k: dict(near=(30, 60, 20), far=(-10, 50, 30), lift=4 + k * 2, lean=-10, head='alert',
                            far_hand=(-6, -6), near_hand=(6, -7), nb=-1, fb=1),
    'panic': lambda k: dict(near=(50 - k * 40, 70, 30), far=(-30 + k * 40, 60, 30), lean=-6, head='shout', feet=False,
                            far_hand=(-7 + k * 3, -8 + k * 2), near_hand=(6 - k * 2, -9 + k * 3), nb=-1, fb=1, rot=(-8, 8)[k]),
    'flat': lambda k: dict(near=(86, 4 + k * 30, 0), far=(80, 10, k * 20), lean=-96, head='hurt', feet=False, lift=-6, dx=-4,
                           far_hand=(-5, -3 - k), near_hand=(4, -5 + k), nb=-1),
    'throw': lambda k: dict(near=(20, 18, 0), far=(-18, 14, 0), lean=(-10, 12)[k], head=('alert', 'base')[k], nade=1,
                            far_hand=((6, 4), (8, 6))[k], near_hand=((-7, -6), (8, -2))[k], nb=(-1, 1)[k]),
    'fly': lambda k: dict(near=(60 - (k % 2) * 30, 40 + (k % 2) * 30, 20), far=(20 + (k % 2) * 30, 60, 30), lean=-20, head=('hurt', 'shout')[k % 2], feet=False,
                          far_hand=(-8, -5 - (k % 2) * 4), near_hand=(7, -8 + (k % 2) * 4), nb=-1, fb=1, rot=-k * 45, lift=8),
    'hit': lambda k: dict(near=(30, 40, 10), far=(-10, 30, 10), lean=-24, head='hurt', far_hand=(-8, -2), near_hand=(6, -6), nb=-1),
    # lounging: the comedy before he notices her
    'yawn': lambda k: dict(near=(14, 8, 0), far=(-12, 6, 0), lean=(-10, -14)[k], head='yawn', lift=k,
                           far_hand=((-4, -12), (-5, -14))[k], near_hand=((5, -13), (6, -15))[k], nb=-1, fb=1),
    'chat': lambda k: dict(near=(16, 10, 0), far=(-14, 8, 0), lean=-2, head=('smug', 'base')[k],
                           far_hand=(-1, 9), near_hand=((7, -2), (8, -7))[k], nb=1),
    'sleep': lambda k: dict(near=(14, 14, 0), far=(-12, 12, 0), lean=12 + k * 2, head='sleep', lift=-1 - k,
                            far_hand=(0, 10), near_hand=(2, 10), nb=-1, hrot=0),
    'clean': lambda k: dict(near=(16, 12, 0), far=(-14, 10, 0), lean=6, head='smug', gun=(36, 30)[k], wrench=1),
    'flee': _flee,
    'kdie': _kdie,
    'burn': _burn,
}
GFRAMES = {'idle': 2, 'walk': 8, 'aim': 1, 'fire': 1, 'alert': 2, 'panic': 2, 'flat': 2, 'throw': 2, 'fly': 8, 'hit': 1,
           'yawn': 2, 'chat': 2, 'sleep': 2, 'clean': 2, 'flee': 8, 'kdie': 6, 'burn': 6}


# ---------------- the bruiser (magnetic boots) ----------------
def bruiser(pose='idle', k=0, light=None):
    F = Fig(0, cy=24, light=light)
    cyc = [(24, 16, 0), (10, 30, 6), (-6, 26, 2), (-20, 14, -2), (-24, 34, 14), (-8, 64, 30), (12, 60, 20), (26, 30, 4)]
    if pose == 'walk':
        near, far = cyc[k % 8], cyc[(k + 4) % 8]
    elif pose == 'hit':
        near, far = (24, 30, 0), (-14, 20, 0)
    else:
        near, far = (16, 14 + k * 3, 0), (-14, 10 + k * 3, 0)
    W8 = (9.0, 8.0, 7.6)
    gy = max(ground(*far), ground(*near))
    hip = (OX, OY - gy)
    lean = 10 if pose != 'hit' else -10
    a = rad(lean); up = (math.sin(a), -math.cos(a)); perp = (math.cos(a), math.sin(a))

    def B(u, v):
        return (hip[0] + up[0] * u * 14 + perp[0] * v, hip[1] + up[1] * u * 14 + perp[1] * v)
    sh_b, sh_f = B(0.9, -6), B(0.9, 2.5)
    arm(F, sh_b, (sh_b[0] + 2, sh_b[1] + 11), HEAVY2, bend_out=-1, group=30, w=7, ln=6.5)
    leg(F, (hip[0] - 3, hip[1]), *far, near=False, mats=(HEAVY2, HPLATE, CANNON, MAGR), w=W8)
    leg(F, (hip[0] + 3, hip[1] + .5), *near, near=True, mats=(HEAVY, HPLATE, CANNON, MAGR), w=W8)
    F.L.part(F.ell(hip[0], hip[1], 8, 4.4), HEAVY, s1=1, s2=2, group=10)
    body = F.poly([B(1.1, -8.0), B(1.1, 6.6), B(0.6, 8.6), B(0.0, 7.6), B(-0.1, -8.0)])
    F.L.part(body, HEAVY, s1=1, s2=3, group=21)
    F.L.part(F.poly([B(1.05, -1.0), B(1.05, 6.0), B(0.45, 7.6), B(0.3, -1.0)]), HPLATE, s1=1, s2=2, group=22)
    for u in (0.85, 0.65):
        F.L.paint(F.line([B(u, 0), B(u, 6.4)]), HPLATE.cols[1])
    F.L.part(F.poly([B(0.1, -8.4), B(0.1, 7.8), B(-0.12, 7.8), B(-0.12, -8.4)]), GSOLE, s1=0, s2=1, rim=False, group=24)
    neck = B(1.06, 0.8)
    F.stamp_head(gheads.GHEADS, gheads.GKEY, gheads.GNX, gheads.GNY, 'shades_hurt' if pose == 'hit' else ('shades_shout' if pose == 'fire' else 'shades'), (neck[0], neck[1] + 3))
    # the arm cannon: a fat rotary barrel cluster in place of a forearm
    g = (sh_f[0] + 6, sh_f[1] + 7 + (1 if pose == 'fire' else 0))
    arm(F, sh_f, g, HEAVY, bend_out=1, glove=None, group=32, w=7, ln=5.5)
    rec = -2 if pose == 'fire' else 0
    F.L.part(F.poly([(g[0] - 4 + rec, g[1] - 5), (g[0] + 6 + rec, g[1] - 5), (g[0] + 6 + rec, g[1] + 5), (g[0] - 4 + rec, g[1] + 5)]), CANNON2, s1=1, s2=2, group=40)
    F.L.part(F.poly([(g[0] + 6 + rec, g[1] - 4), (g[0] + 18 + rec, g[1] - 3.4), (g[0] + 18 + rec, g[1] + 3.4), (g[0] + 6 + rec, g[1] + 4)]), CANNON, s1=1, s2=2, group=41)
    for j in range(3):
        v = -2.4 + ((j * 2.4 + k * 0.8) % 7.2) - 1.0
        F.L.paint(F.line([(g[0] + 7 + rec, g[1] + v), (g[0] + 17 + rec, g[1] + v * 0.9)]), CANNON.cols[1])
    F.L.part(F.ell(sh_f[0] + 1, sh_f[1], 4.4, 3.6), HPLATE, s1=1, s2=2, group=34)
    F.L.finish()
    return F.L, (g[0] + 19 + rec, g[1])


# ---------------- the crewman ----------------
def crew(pose='tied', k=0, light=None):
    F = Fig(0, light=light)
    if pose == 'tied':        # sitting against the wall, roped, rocking
        near, far = (80, 90, 0), (70, 96, 0)
        hip = (OX, OY - 4)
    elif pose == 'run':
        cyc = [(34, 22, 0), (14, 40, 8), (-8, 30, 4), (-28, 16, -4), (-36, 46, 24), (-12, 92, 50), (18, 86, 34), (38, 44, 6)]
        near, far = cyc[k % 8], cyc[(k + 4) % 8]
        hip = (OX, OY - max(ground(*far), ground(*near)))
    else:                     # 'salute' / 'cheer' / 'give'
        near, far = (8, 6, 0), (-8, 6, 0)
        hip = (OX, OY - max(ground(*far), ground(*near)) - (3 if pose == 'cheer' and k else 0))
    lean = {'tied': -14 + k * 4, 'run': 12}.get(pose, -2)
    a = rad(lean); up = (math.sin(a), -math.cos(a)); perp = (math.cos(a), math.sin(a))

    def B(u, v):
        return (hip[0] + up[0] * u * 10 + perp[0] * v, hip[1] + up[1] * u * 10 + perp[1] * v)
    sh_b, sh_f = B(0.9, -3.4), B(0.9, 1.6)
    hands = {'tied': ((-3, 6), (-2, 7)), 'run': ((-6 + k % 2 * 10, 5), (6 - k % 2 * 10, 4)),
             'salute': ((-1, 9), (5, -7)), 'cheer': ((-5, -8 + k), (5, -8 - k)), 'give': ((-1, 9), (9, 2))}[pose]
    arm(F, sh_b, (sh_b[0] + hands[0][0], sh_b[1] + hands[0][1]), ORANGE2, bend_out=-1, group=30)
    leg(F, (hip[0] - 2, hip[1]), *far, near=False, mats=(ORANGE2, CBOOT, GSOLE, None))
    leg(F, (hip[0] + 2, hip[1] + .5), *near, near=True, mats=(ORANGE, CBOOT, GSOLE, None))
    F.L.part(F.ell(hip[0], hip[1], 5.8, 3.6), ORANGE, s1=1, s2=2, group=10)
    body = F.poly([B(1.05, -5.0), B(1.05, 4.6), B(0.55, 7.0), B(0.1, 6.0), B(-0.1, 5.0), B(-0.1, -5.0)])
    F.L.part(body, ORANGE, s1=1, s2=3, group=21)
    F.L.paint(F.line([B(1.0, 0.8), B(0.0, 1.6)]), ORANGE.cols[1])
    F.L.part(F.poly([B(0.75, -1.6), B(0.75, 1.0), B(0.45, 1.0), B(0.45, -1.6)]), R('#e8e8f0'), s1=0, s2=1, group=23)
    neck = B(1.02, 0.6)
    var = {'tied': 'worry', 'cheer': 'cheer', 'salute': 'base', 'give': 'cheer', 'run': 'cheer'}[pose]
    F.stamp_head(gheads.CHEADS, gheads.CKEY, gheads.CNX, gheads.CNY, var, (neck[0], neck[1] + 2))
    arm(F, sh_f, (sh_f[0] + hands[1][0], sh_f[1] + hands[1][1]), ORANGE, bend_out=1 if pose != 'salute' else -1, group=32)
    if pose == 'tied':        # loops of rope round the chest and the arms
        for u in (0.35, 0.62):
            F.L.part(F.limb([B(u, -6.4), B(u + 0.04, 6.0)], 2.0), ROPE, s1=0, s2=1, rim=False, group=60)
        F.L.part(F.limb([B(0.5, 6.2), B(0.2, 9.0 + k)], 1.6), ROPE, s1=0, s2=1, rim=False, group=61)
    F.L.finish()
    return F.L


# ---------------- the spider drone ----------------
DRONE = R('#2e3040'); DRONE2 = R('#4a4e64'); EYE = R('#ff3a2a', glow=True)


def drone(k=0, fire=False, light=None):
    """a black spider drone: a pod with one red eye and four jointed legs that paddle (k = 0..3)"""
    L = Layer(34, 30)
    if light:
        L.LIGHT = light
    cx, cy = 17, 12
    for side in (-1, 1):
        for j, ph in enumerate((0.0, 1.6)):
            a = math.sin(k * math.pi / 2 + ph + (side > 0) * 0.8) * 0.35
            hip = (cx + side * 6, cy + 3)
            knee = (hip[0] + side * (7 + 2 * j), hip[1] + 2 - 6 * math.cos(a))
            foot = (knee[0] + side * (2 + j), knee[1] + 9 + 3 * math.sin(a))
            m = DRONE2 if j else DRONE
            L.part(L.limb([hip, knee], 2.4, 2.0), m, s1=0, s2=1, group=10 + j)
            L.part(L.limb([knee, foot], 2.0, 1.4), m, s1=0, s2=1, group=10 + j)
    L.part(L.ell(cx, cy, 9, 7), DRONE, s1=1, s2=3)
    L.part(L.ell(cx, cy - 3, 6, 3), DRONE2, s1=0, s2=1)
    L.part(L.ell(cx + 1, cy + 1, 3.4, 3.0), R('#ffb0a0') if fire else EYE, s1=0, s2=1, rim=False)
    L.finish()
    L.dot(cx + 2, cy, '#ffffff')
    for x in (cx - 6, cx + 6):
        L.dot(x, cy - 5, '#3ae0ff')
    return L
