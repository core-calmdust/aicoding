"""HANDS UP! — Nico, the ex-pickpocket. Drawn as a rig at 1x: legs (lower body) and torso/head/arms/weapon (upper
body) are separate frames joined at the hip in the game, so she can run, jump or crouch while aiming any way with any
stolen weapon (spec §Art). Whole-body frames for the snatch, the hurt/death fall and the win pose.
Facing right; the game mirrors her. Canvas 80×72, the ground point (between the feet) at (OX, OY)."""
import math
import numpy as np
from pix import Layer, R, hx
import heads

W, H = 80, 72
OX, OY = 34, 66

JACKET = R('#2c9a90')
JACKET2 = R('#38b4a8')
PANTS = R('#3a468a')
BOOT = R('#7c4628')
SOLE = R('#3a2216')
SCARF = R('#e2343e')
GLOVE = R('#e0602a')
BELT = R('#c8963c')
SKIN = R('#f6c4a0')
STEEL = R('#9aa2ba')
DSTEEL = R('#5c6278')
BRASS = R('#e6b23a')
WOOD = R('#9a5a2c')
SPRING = R('#b8c2d6')
GUN = R('#4a4e64')

THIGH, SHIN = 7.6, 7.0
TL = 9.5   # hip to shoulder


def rad(d):
    return math.radians(d)


def leg_pts(hip, thigh_deg, bend_deg):
    """hip → knee → ankle; angles from straight down, + is forward (right)"""
    hx_, hy_ = hip
    a = rad(thigh_deg)
    kx, ky = hx_ + math.sin(a) * THIGH, hy_ + math.cos(a) * THIGH
    b = rad(thigh_deg - bend_deg)
    ax, ay = kx + math.sin(b) * SHIN, ky + math.cos(b) * SHIN
    return (kx, ky), (ax, ay)


def draw_leg(L, hip, thigh, bend, foot_deg, near, pants=None, boot=None, cuff='#c89070', w=1.0):
    knee, ank = leg_pts(hip, thigh, bend)
    shade = pants or PANTS
    BOOT = boot or globals()['BOOT']
    L.part(L.limb([hip, knee], 7.2 * w, 6.4 * w), shade, s1=1, s2=3, group=10 if near else 11)
    L.part(L.limb([knee, ank], 6.4 * w, 5.8 * w), shade, s1=1, s2=3, group=10 if near else 11)
    # the boot: a shaft up the shin and a foot pointing at foot_deg (0 = flat forward, + toe down)
    f = rad(foot_deg)
    ax, ay = ank
    tx, ty = ax + math.cos(f) * 7.5, ay + 2.5 + math.sin(f) * 7.5
    hx0, hy0 = ax - math.cos(f) * 3.0, ay + 2.5 - math.sin(f) * 3.0
    nx, ny = -math.sin(f), math.cos(f)   # the sole side
    boot = L.poly([(ax - 3.4, ay - 3.6), (ax + 3.2, ay - 3.6), (tx + nx * -2.6, ty + ny * -2.6), (tx + 1, ty), (tx + nx * 1.6, ty + ny * 1.6),
                   (hx0 + nx * 1.8, hy0 + ny * 1.8), (hx0 - nx * 2.2, hy0 - ny * 2.2)])
    L.part(boot, BOOT, s1=1, s2=3, group=12 if near else 13)
    sole = L.limb([(hx0 + nx * 1.8, hy0 + ny * 1.8), (tx + nx * 1.6, ty + ny * 1.6)], 2.0)
    L.part(sole & ~L.rect(0, 0, 0, 0), SOLE, s1=0, s2=1, rim=False, group=12 if near else 13)
    # boot cuff
    L.part(L.limb([(ax - 3.2, ay - 3.4), (ax + 3.0, ay - 3.4)], 2.0), R(cuff), s1=0, s2=1, rim=False, group=12 if near else 13)
    return knee, ank


def ground_y(hip, thigh, bend, foot):
    knee, ank = leg_pts(hip, thigh, bend)
    f = rad(foot)
    return max(ank[1] + 2.5 + math.sin(f) * 7.5 + 1.6, ank[1] + 2.5 - math.sin(f) * 3.0 + 1.8)


def lower(frame):
    """frame: dict(far=(thigh,bend,foot), near=(thigh,bend,foot), hipdx, lift) → Layer, hip point"""
    L = Layer(W, H)
    hip = [OX + frame.get('hipdx', 0), 0]
    # put the lowest foot on the ground, minus lift (jumps)
    gy = max(ground_y((0, 0), *frame['far']), ground_y((0, 0), *frame['near']))
    hip[1] = OY - gy - frame.get('lift', 0)
    hip = tuple(hip)
    hf = (hip[0] - 1.5, hip[1]); hn = (hip[0] + 1.5, hip[1] + 0.5)
    draw_leg(L, hf, *frame['far'], near=False)
    draw_leg(L, hn, *frame['near'], near=True)
    # the hips/seat: a block the jacket hem will cover
    L.part(L.ell(hip[0], hip[1] + 0.5, 4.6, 3.4), PANTS, s1=1, s2=2, group=10)
    L.finish()
    return L, hip


RUN = [  # (thigh, bend, foot) per phase; the far leg is half a cycle behind
    (34, 12, 0), (16, 30, 8), (-6, 26, 4), (-30, 10, -4),
    (-42, 50, 30), (-14, 104, 60), (30, 96, 40), (52, 42, 10),
]


def run_pose(ph):
    """the run cycle at phase ph (0..8, wraps): the 8 keys blended"""
    i = int(ph) % 8; j = (i + 1) % 8; t = ph - int(ph)
    return tuple(RUN[i][k] * (1 - t) + RUN[j][k] * t for k in range(3))


def run_frame(i, n=12):
    ph = i * 8 / n
    return dict(near=run_pose(ph), far=run_pose(ph + 4))


LOWER = {

    'jump0': dict(near=(40, 70, 30), far=(-20, 40, 40), lift=0),        # rising: knee up
    'jump1': dict(near=(55, 95, 40), far=(-5, 80, 50), lift=0),         # tuck at the top
    'fall0': dict(near=(20, 30, 20), far=(-25, 30, 35), lift=0),        # legs down, ready to land
    'land': dict(near=(30, 60, 0), far=(-22, 50, 0)),
    'crouch': dict(near=(70, 130, 0), far=(-5, 120, 0)),
    'skid': dict(near=(38, 6, -10), far=(-18, 40, 10)),
}
for i in range(12):
    LOWER['run%d' % i] = run_frame(i)
for i in range(6):   # breathing: the knees give a little, the hip sinks a pixel and comes back
    b = (1 - math.cos(i / 6 * math.tau)) / 2
    LOWER['idle%d' % i] = dict(near=(10, 6 + 16 * b, 0), far=(-10, 4 + 16 * b, 0))
LOWER['fall1'] = dict(near=(10, 14, 10), far=(-14, 20, 20))
LOWER['land1'] = dict(near=(24, 40, 0), far=(-16, 34, 0))
for i in range(4):   # crouch-walk: small shuffles
    a = math.sin(i / 4 * math.tau) * 10
    LOWER['cwalk%d' % i] = dict(near=(70 + a, 130 - abs(a), 0), far=(-5 - a, 120 - abs(a), 0))


# ---------------- upper body ----------------
def head(L, x, y, var='base', group=None):
    """paste a hand-drawn head with its neck point at (x, y)"""
    rows = heads.HEADS[var]
    key = heads.KEY
    return L.stamp(int(round(x - heads.NX)), int(round(y - heads.NY)), rows, key, group=group)


def torso(L, hip, lean, scarf_t, breathe=0):
    """jacket from the hip up; lean in degrees (forward +). Returns the shoulder point and the neck."""
    hx_, hy_ = hip
    a = rad(lean)
    up = (math.sin(a), -math.cos(a))
    sh = (hx_ + up[0] * TL, hy_ + up[1] * TL + breathe)
    neck = (sh[0] + up[0] * 1.5 + 0.5, sh[1] + up[1] * 1.5)
    # scarf tail streaming behind
    t = scarf_t
    wav = [math.sin(t + k * 0.9) * (1.2 + k * 0.6) for k in range(5)]
    pts = [(neck[0] - 2 - k * 3.6, neck[1] + 1 + k * 0.9 + wav[k]) for k in range(5)]
    L.part(L.limb(pts, 3.6, 2.4), SCARF, s1=1, s2=2, group=20)
    tip = pts[-1]
    L.part(L.poly([(tip[0] + 1, tip[1] - 1.5), (tip[0] - 3, tip[1] - 0.5 + wav[-1] * .5), (tip[0] - 2, tip[1] + 2.5), (tip[0] + 1, tip[1] + 1.5)]), SCARF, s1=0, s2=1, group=20)
    # the jacket: shoulders wide, waist, hem flaring over the hips
    perp = (math.cos(a), math.sin(a))
    def P(u, v):   # u along the spine from the hip (0..1 = shoulder), v across (+ = front)
        return (hx_ + up[0] * u * TL + perp[0] * v, hy_ + up[1] * u * TL + perp[1] * v + (breathe if u > .5 else 0))
    body = L.poly([P(1.08, -5.4), P(1.08, 4.8), P(0.6, 5.8), P(0.2, 5.4), P(-0.3, 6.6), P(-0.36, -0.5), P(-0.26, -6.6), P(0.3, -5.8), P(0.75, -6.0)])
    L.part(body, JACKET, s1=1, s2=4, group=21)
    # zip and pocket, belt peeking
    L.paint(L.line1([P(0.95, 1.6), P(-0.25, 2.2)]), JACKET.cols[1])
    L.paint(L.line1([P(0.35, 2.8), P(0.35, 4.4)]), JACKET.cols[1])
    L.paint(L.rect(*[int(round(c)) for c in P(0.5, -3.5)], 1, 1), JACKET.cols[4])
    L.paint(L.line1([P(-0.05, -4.6), P(-0.05, 4.4)]), BELT.cols[2])
    # collar + scarf knot
    L.part(L.ell(neck[0] + 0.5, neck[1] + 1.2, 3.6, 2.4), SCARF, s1=1, s2=2, group=20)
    return sh, neck, P


def gun_pistol(L, grip, ang, fire):
    """the cap-pistol she starts with: a stubby revolver; returns the muzzle"""
    a = rad(ang); d = (math.cos(a), math.sin(a)); n = (-d[1], d[0])
    g = grip
    def Q(u, v):
        return (g[0] + d[0] * u + n[0] * v, g[1] + d[1] * u + n[1] * v)
    L.part(L.poly([Q(-1.5, -3.2), Q(11, -3.2), Q(11, 0.4), Q(4, 0.8), Q(2.6, 4.8), Q(-1.8, 5.0), Q(-0.6, 0.6)]), GUN, s1=1, s2=2, group=40)
    L.paint(L.line1([Q(0, -2.2), Q(10.5, -2.2)]), GUN.cols[4])
    L.paint(L.line1([Q(5, -0.4), Q(10.5, -0.4)]), GUN.cols[1])
    L.part(L.ell(*Q(3.6, -1.2), 2.2, 2.2), BRASS, s1=0, s2=1, group=40)
    return Q(12, -1.4)


def gun_gatling(L, grip, ang, fire, spin):
    a = rad(ang); d = (math.cos(a), math.sin(a)); n = (-d[1], d[0])
    g = grip
    def Q(u, v):
        return (g[0] + d[0] * u + n[0] * v, g[1] + d[1] * u + n[1] * v)
    # brass drum, barrels (spinning bands), crank handle
    L.part(L.poly([Q(-6, -4.5), Q(4, -4.5), Q(4, 3.5), Q(-6, 3.5)]), BRASS, s1=1, s2=2, group=40)
    L.paint(L.line1([Q(-3, -4.4), Q(-3, 3.4)]), BRASS.cols[1])
    L.part(L.poly([Q(4, -3.4), Q(17, -2.8), Q(17, 2.0), Q(4, 2.6)]), STEEL, s1=1, s2=2, group=41)
    for k in range(3):
        v = -2.4 + ((k * 1.7 + spin * 0.57) % 5.1)
        L.paint(L.line1([Q(5, v), Q(16.5, v * 0.85)]), STEEL.cols[1])
    for u in (8, 15):
        L.part(L.poly([Q(u - 1, -3.6), Q(u + 1, -3.6), Q(u + 1, 2.8), Q(u - 1, 2.8)]), BRASS, s1=0, s2=1, group=42)
    L.part(L.ell(*Q(17.5, -0.4), 1.4, 2.6), DSTEEL, s1=0, s2=1, group=43)
    L.part(L.limb([Q(-4, 3.5), Q(-3, 6.5), Q(0, 7)], 1.8), WOOD, s1=0, s2=1, group=44)
    return Q(19, -0.4)


def gun_blunder(L, grip, ang, fire):
    a = rad(ang); d = (math.cos(a), math.sin(a)); n = (-d[1], d[0])
    g = grip
    def Q(u, v):
        return (g[0] + d[0] * u + n[0] * v, g[1] + d[1] * u + n[1] * v)
    L.part(L.poly([Q(-7, -1), Q(-1, -2.2), Q(0, 1.6), Q(-6, 3.4), Q(-8, 2.4)]), WOOD, s1=1, s2=1, group=40)
    L.part(L.poly([Q(-1, -2.4), Q(12, -2.0), Q(16, -4.0), Q(16.5, 2.2), Q(12, 0.6), Q(-1, 0.6)]), BRASS, s1=1, s2=1, group=41)
    L.paint(L.line1([Q(0, -1.6), Q(12, -1.4)]), BRASS.cols[5])
    return Q(17, -0.9)


def gun_rocket(L, grip, ang, fire):
    a = rad(ang); d = (math.cos(a), math.sin(a)); n = (-d[1], d[0])
    g = grip
    def Q(u, v):
        return (g[0] + d[0] * u + n[0] * v, g[1] + d[1] * u + n[1] * v)
    L.part(L.poly([Q(-10, -6.5), Q(14, -6.5), Q(14, -0.5), Q(-10, -0.5)]), R('#6a7a3a'), s1=1, s2=2, group=40)
    L.part(L.poly([Q(14, -7.4), Q(17, -7.6), Q(17, 0.6), Q(14, 0.4)]), DSTEEL, s1=0, s2=1, group=41)
    L.part(L.poly([Q(-12, -7.2), Q(-9, -7.0), Q(-9, 0), Q(-12, 0.4)]), DSTEEL, s1=0, s2=1, group=41)
    L.paint(L.line1([Q(-6, -5.6), Q(12, -5.6)]), R('#6a7a3a').cols[4])
    L.paint(L.rect(*[int(round(c)) for c in Q(2, -4)], 3, 2), '#e8d070')
    L.part(L.poly([Q(0, -0.5), Q(3, -0.5), Q(2, 4), Q(0, 4)]), GUN, s1=0, s2=1, group=42)
    return Q(18, -3.5)


GUNS = {'pistol': gun_pistol, 'gatling': gun_gatling, 'blunder': gun_blunder, 'rocket': gun_rocket}


def arm(L, sh, hand, mat_up=JACKET, bend_out=1, glove=True, group=30, w=5.4):
    """shoulder → elbow → hand; the elbow pushed out to one side (bend_out ±1)"""
    dx, dy = hand[0] - sh[0], hand[1] - sh[1]
    dist = math.hypot(dx, dy) or 1
    up_len, lo_len = 5.2, 5.2
    mid = ((sh[0] + hand[0]) / 2, (sh[1] + hand[1]) / 2)
    h = math.sqrt(max(0, (up_len ** 2) - (dist / 2) ** 2))
    nx, ny = -dy / dist * bend_out, dx / dist * bend_out
    el = (mid[0] + nx * h, mid[1] + ny * h)
    L.part(L.limb([sh, el], w, w - 0.4), mat_up, s1=1, s2=2, group=group)
    L.part(L.limb([el, hand], w - 0.4, w - 0.8), mat_up, s1=1, s2=2, group=group)
    if glove:
        L.part(L.ell(hand[0], hand[1], 3.4, 3.2), GLOVE, s1=1, s2=2, group=group + 1)
    return el


AIM = {'f': 0, 'u': -90, 'd': 90, 'fu': -45}


def upper(weapon, aim, fire=0, var='base', bob=0, scarf_t=0.0, lean=None, spin=0):
    """torso, head, arms and the weapon, the hip at (OX, OY-24) of a fresh canvas; returns Layer, hip, muzzle, angle"""
    L = Layer(W, H)
    hip = (OX, OY - 24 + bob)
    ang = AIM[aim]
    heavy = weapon in ('gatling', 'rocket', 'blunder')
    if lean is None:
        lean = {'f': 8, 'u': -2, 'd': 12, 'fu': 4}[aim] + (4 if heavy and aim == 'f' else 0)
    recoil = -1.5 if fire else 0
    # back arm first (behind the body)
    sh, neck, P = None, None, None
    # we need shoulder positions before drawing the back arm: compute like torso() does
    a = rad(lean); up = (math.sin(a), -math.cos(a))
    shp = (hip[0] + up[0] * TL, hip[1] + up[1] * TL)
    back_sh = (shp[0] - 2.5, shp[1] + 1)
    front_sh = (shp[0] + 1.0, shp[1] + 1.5)
    # where the hands go
    d = (math.cos(rad(ang)), math.sin(rad(ang)))
    if weapon == 'pistol':
        reach = 12 + recoil * (1.6 if fire == 1 else 0.8)
        off = {'f': (0, 1), 'u': (5, 1), 'd': (4, -2), 'fu': (1, 0)}[aim]
        hand_f = (front_sh[0] + d[0] * reach + off[0], front_sh[1] + d[1] * reach + off[1])
        hand_b = (hand_f[0] - d[0] * 1.5 - 1.5, hand_f[1] - d[1] * 1.5 + 1.2)
        grip = hand_f
    elif weapon == 'rocket':
        # on the shoulder: tube along the aim through the shoulder
        if aim == 'u':
            grip = (front_sh[0] + 1, front_sh[1] - 4 + (1 if fire else 0))
        elif aim == 'd':
            grip = (front_sh[0] + 3, front_sh[1] + 6)
        else:
            grip = (front_sh[0] + 2 + recoil, front_sh[1] + 2)
        hand_f = (grip[0] + d[0] * 1 - d[1] * 2, grip[1] + d[1] * 1 + d[0] * 2)
        hand_b = (grip[0] + d[0] * 9 - d[1] * 2, grip[1] + d[1] * 9 + d[0] * 2)
    else:
        # held low at the hip/chest with both hands
        if aim == 'u':
            grip = (front_sh[0] + 6, front_sh[1] + 3)
        elif aim == 'd':
            grip = (front_sh[0] + 5, front_sh[1] + 3)
        else:
            grip = (front_sh[0] + 3 + recoil, front_sh[1] + 6)
        hand_f = (grip[0] - d[0] * 2, grip[1] - d[1] * 2 + 1)
        hand_b = (grip[0] + d[0] * 7 - d[1] * 2.5, grip[1] + d[1] * 7 + d[0] * 2.5)
    # the far arm (goes to hand_b); drawn first
    arm(L, back_sh, hand_b, mat_up=R('#23807a'), bend_out=-1, group=30)
    sh, neck, P = torso(L, hip, lean, scarf_t)
    hv = 'up' if aim == 'u' and var == 'base' else var
    head(L, neck[0], neck[1] + 1, hv, group=50)
    muzzle = GUNS[weapon](L, grip, ang, fire) if weapon != 'gatling' else gun_gatling(L, grip, ang, fire, spin)
    arm(L, front_sh, hand_f, bend_out=1 if aim != 'u' else -1, group=32)
    L.finish()
    return L, hip, muzzle, ang


def snatch(reach, closed=False, var='shout'):
    """the snatch: a lunge with the spring-loaded glove shooting out (reach in px from the shoulder)"""
    lo = dict(near=(46, 40, 0), far=(-34, 6, -6))
    L = Layer(W + 40, H)
    # legs (drawn into this wider canvas)
    gy = max(ground_y((0, 0), *lo['far']), ground_y((0, 0), *lo['near']))
    hip = (OX, OY - gy)
    draw_leg(L, (hip[0] - 1.5, hip[1]), *lo['far'], near=False)
    draw_leg(L, (hip[0] + 1.5, hip[1] + .5), *lo['near'], near=True)
    L.part(L.ell(hip[0], hip[1] + .5, 5.6, 3.8), PANTS, s1=1, s2=2, group=10)
    lean = 22
    a = rad(lean); up = (math.sin(a), -math.cos(a))
    shp = (hip[0] + up[0] * TL, hip[1] + up[1] * TL)
    bsh = (shp[0] - 2.5, shp[1] + 1); fsh = (shp[0] + 1, shp[1] + 1.5)
    arm(L, bsh, (bsh[0] - 8, bsh[1] + 3), mat_up=R('#23807a'), bend_out=1, group=30)
    sh, neck, P = torso(L, hip, lean, 2.0)
    head(L, neck[0], neck[1] + 1, var, group=50)
    # the arm: forearm ends in the bracer that holds the spring
    br = (fsh[0] + 8, fsh[1] + 1)
    arm(L, fsh, br, bend_out=1, glove=False, group=32)
    L.part(L.limb([(br[0] - 2, br[1]), (br[0] + 2, br[1])], 5), STEEL, s1=0, s2=1, group=34)
    gx = br[0] + 3 + reach
    if reach > 0:
        n = max(2, int(reach / 3))
        for i in range(n):
            x0 = br[0] + 3 + reach * i / n
            L.part(L.limb([(x0, br[1] - 2.6), (x0 + 2, br[1] + 2.6)], 1.6), SPRING, s1=0, s2=1, dith=False, group=35)
        L.put(L.line1([(br[0] + 3, br[1]), (gx, br[1])]), SPRING.cols[1])
    # the glove: open (fingers spread) or closed (a fist)
    if closed:
        L.part(L.ell(gx + 2, br[1], 4.2, 3.8), GLOVE, s1=1, s2=2, group=36)
        L.paint(L.line1([(gx + 1, br[1] - 3), (gx + 1, br[1] + 3)]), GLOVE.cols[1])
    else:
        L.part(L.ell(gx + 1, br[1], 3.6, 3.6), GLOVE, s1=1, s2=2, group=36)
        for dy, dx in ((-4, 5), (-1.5, 6.5), (1.5, 6.5), (4, 4.5)):
            L.part(L.limb([(gx + 2, br[1] + dy * 0.6), (gx + dx, br[1] + dy)], 2.0, 1.6), GLOVE, s1=0, s2=1, group=36)
    L.finish()
    return L, (gx + 3, br[1])


def body_pose(kind, k=0):
    """whole-body frames: hurt, die0..3, win0..1"""
    L = Layer(W, H)
    if kind == 'win':
        lo = dict(near=(10, 0, 0), far=(-10, 0, 0))
        gy = max(ground_y((0, 0), *lo['far']), ground_y((0, 0), *lo['near']))
        hip = (OX, OY - gy)
        draw_leg(L, (hip[0] - 1.5, hip[1]), *lo['far'], near=False)
        draw_leg(L, (hip[0] + 1.5, hip[1] + .5), *lo['near'], near=True)
        L.part(L.ell(hip[0], hip[1] + .5, 5.6, 3.8), PANTS, s1=1, s2=2, group=10)
        bsh = (hip[0] - 2.5, hip[1] - 10); fsh = (hip[0] + 1, hip[1] - 9.5)
        arm(L, bsh, (bsh[0] - 4, bsh[1] + 9), mat_up=R('#23807a'), bend_out=-1, group=30)
        sh, neck, P = torso(L, hip, -2, k * 1.4)
        head(L, neck[0], neck[1] + 1, 'grin', group=50)
        hand = (fsh[0] + 4, fsh[1] - 11 - k)
        arm(L, fsh, hand, bend_out=-1, group=32)
        # a stolen pocket watch dangling from her fingers
        L.put(L.line1([(hand[0], hand[1] - 2), (hand[0] + 2 - k * 2, hand[1] - 7)]), BRASS.cols[3])
        L.part(L.ell(hand[0] + 2 - k * 2, hand[1] - 9, 2.8, 2.8), BRASS, s1=0, s2=1, group=60)
        L.finish()
        return L
    if kind == 'hurt' or kind.startswith('die'):
        i = 0 if kind == 'hurt' else int(kind[3:])
        rot = [-20, -50, -100, -90][i]
        lo = [dict(near=(40, 50, 30), far=(20, 60, 30)), dict(near=(70, 40, 30), far=(40, 70, 40)),
              dict(near=(80, 10, 0), far=(70, 20, 0)), dict(near=(85, 6, 0), far=(75, 12, 0))][i]
        hip = (OX, OY - 22 + i * 4) if i < 2 else (OX - 4, OY - 4)
        draw_leg(L, (hip[0] - 1.5, hip[1]), *lo['far'], near=False)
        draw_leg(L, (hip[0] + 1.5, hip[1] + .5), *lo['near'], near=True)
        L.part(L.ell(hip[0], hip[1] + .5, 5.6, 3.8), PANTS, s1=1, s2=2, group=10)
        lean = rot
        a = rad(lean); up = (math.sin(a), -math.cos(a))
        shp = (hip[0] + up[0] * TL, hip[1] + up[1] * TL)
        arm(L, (shp[0] - 1, shp[1]), (shp[0] - 2 + up[0] * 6 - 4, shp[1] + up[1] * 6 - 3), mat_up=R('#23807a'), bend_out=1, group=30)
        sh, neck, P = torso(L, hip, lean, i)
        head(L, neck[0] + up[0] * 1, neck[1] + 1, 'hurt', group=50)
        arm(L, (shp[0] + 1, shp[1] + 1), (shp[0] + up[0] * 7 + 4, shp[1] + up[1] * 7 - 4), bend_out=-1, group=32)
        L.finish()
        return L
