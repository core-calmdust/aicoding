"""ZERO LINE — Naira, the orbital trooper. Drawn as a rig at 1x in the arcade run-and-gun proportions: a big glass-domed
head (heads.py, by hand), a short chunky body, heavy magnetic boots, an oversized gun. Legs (lower body) and torso/
head/arms/weapon (upper body) are separate frames joined at the hip in the game, so she runs, jumps or crouches while
aiming any way with either kind of gun (spec §Art). Whole-body frames for the flip somersault, hurt/death, the win pose.
Facing right; the game mirrors her. Canvas W×H, the ground point (between the boots) at (OX, OY).
light=(-1, 1) draws her lit from below — the game flips the ceiling-walking frames upside down, so she is still lit from
above when she stands on the ceiling (build.py makes both)."""
import math
from pix import Layer, R, hx
import heads

W, H = 72, 68
OX, OY = 32, 62

SUIT = R('#e6e2da', cool=0.10, warm=0.06)
SUIT2 = R('#c8c4c0', cool=0.10, warm=0.06)      # the far limbs, a touch darker
JOINT = R('#5a5c74')                             # the ribbed joints (knees, elbows, waist)
PAD = R('#ff7a1a')                               # orange armour pads
BOOT = R('#7c86a4')
BOOT2 = R('#626a88')
SOLE = R('#2e3248')
MAG = R('#3ce0ff', glow=True)                    # the magnetic soles' glow
PACK = R('#b8b4b0', cool=0.10)
TANK = R('#ff7a1a')
GLOVE = R('#5a5c74')
GUN = R('#3c4058')
GUN2 = R('#6c7290')
COIL = R('#3ce0ff', glow=True)
BELT = R('#4a4c64')
POUCH = R('#7a7c92')
RED = R('#e8343e')

THIGH, SHIN = 5.2, 4.8


def rad(d):
    return math.radians(d)


def up_(deg):
    return (math.sin(rad(deg)), -math.cos(rad(deg)))


def leg_pts(hip, thigh_deg, bend_deg):
    """hip → knee → ankle; angles from straight down, + is forward (right)"""
    a = rad(thigh_deg)
    kx, ky = hip[0] + math.sin(a) * THIGH, hip[1] + math.cos(a) * THIGH
    b = rad(thigh_deg - bend_deg)
    return (kx, ky), (kx + math.sin(b) * SHIN, ky + math.cos(b) * SHIN)


def boot_pts(ank, foot_deg):
    f = rad(foot_deg)
    d = (math.cos(f), math.sin(f)); n = (-d[1], d[0])     # along the sole (toe), and towards the ground
    ax, ay = ank

    def Q(u, v):  # u along the foot from the ankle (+ toe), v down (sole side)
        return (ax + d[0] * u + n[0] * v, ay + d[1] * u + n[1] * v)
    return Q


def draw_leg(L, hip, thigh, bend, foot, near):
    knee, ank = leg_pts(hip, thigh, bend)
    suit = SUIT if near else SUIT2
    g = 10 if near else 11
    L.part(L.limb([hip, knee], 7.2, 6.4), suit, s1=1, s2=2, group=g)
    L.part(L.limb([knee, ank], 6.4, 6.0), suit, s1=1, s2=2, group=g)
    # knee pad
    kp = (knee[0] + math.sin(rad(thigh)) * 0.4 + 1.2, knee[1] - 0.2)
    if near:
        L.part(L.ell(kp[0], kp[1], 2.2, 2.0), PAD, s1=0, s2=1, group=g + 2)
    # the boot: a tall chunky shaft and a broad foot with a thick sole
    Q = boot_pts(ank, foot)
    b = BOOT if near else BOOT2
    L.part(L.poly([Q(-3.4, -2.6), Q(2.4, -3.0), Q(3.2, 0.0), Q(5.6, 0.6), Q(6.2, 2.8), Q(-3.8, 2.8), Q(-4.0, 0.4)]), b, s1=1, s2=2, group=g + 4)
    L.part(L.poly([Q(-3.6, -3.2), Q(2.6, -3.6), Q(2.6, -2.0), Q(-3.6, -1.6)]), JOINT, s1=0, s2=1, rim=False, group=g + 4)
    L.part(L.poly([Q(-4.2, 2.6), Q(6.6, 2.6), Q(6.6, 4.2), Q(-4.2, 4.2)]), SOLE, s1=0, s2=1, rim=False, group=g + 6)
    L.put(L.line1([Q(-3.4, 4.6), Q(5.8, 4.6)]), MAG.cols[3] if near else MAG.cols[2])
    return knee, ank


def ground_y(thigh, bend, foot):
    knee, ank = leg_pts((0, 0), thigh, bend)
    Q = boot_pts(ank, foot)
    return max(Q(-4.2, 4.8)[1], Q(6.6, 4.8)[1])


def lower(frame, light=None):
    """frame: dict(far=(thigh,bend,foot), near=(...), hipdx, lift) → Layer, hip point"""
    L = Layer(W, H)
    if light:
        L.LIGHT = light
    gy = max(ground_y(*frame['far']), ground_y(*frame['near']))
    hip = (OX + frame.get('hipdx', 0), OY - gy - frame.get('lift', 0))
    draw_leg(L, (hip[0] - 2, hip[1]), *frame['far'], near=False)
    draw_leg(L, (hip[0] + 2, hip[1] + 0.5), *frame['near'], near=True)
    # the seat: a block the torso's belt will cover
    L.part(L.ell(hip[0], hip[1], 5.8, 3.6), SUIT, s1=1, s2=2, group=10)
    L.finish()
    return L, hip


# the run: 12 phases (claude/bitbox-rungun-style.md §3), big strides with the boots flung back; the far leg half a cycle
# behind. Key poses every 30° of the cycle, filled in between.
_RUNKEY = [  # thigh, bend, foot at phase 0, 1/6, 2/6 ... (contact, down, pass, push-off, kick-back, swing)
    (42, 16, 4), (16, 36, 8), (-14, 22, 0), (-38, 30, 14), (-20, 100, 56), (26, 84, 26),
]


def _runpose(t):
    t %= 1.0
    f = t * 6; i = int(f); u = f - i
    a, b = _RUNKEY[i % 6], _RUNKEY[(i + 1) % 6]
    return tuple(a[k] + (b[k] - a[k]) * u for k in range(3))


NRUN = 12
RUNBOB = [0, 1, 2, 1, 0, -1, 0, 1, 2, 1, 0, -1]   # the hip rises and dips twice a cycle (down on contact)


def run_frame(i):
    t = i / NRUN
    return dict(near=_runpose(t), far=_runpose(t + 0.5), lift=-RUNBOB[i % NRUN] * 0.8)


LOWER = {
    'idle0': dict(near=(14, 18, 0), far=(-12, 14, 0)),
    'idle1': dict(near=(14, 22, 0), far=(-12, 18, 0)),
    'idle2': dict(near=(14, 26, 0), far=(-12, 22, 0)),
    'crouch0': dict(near=(50, 80, 0), far=(-10, 70, 0)),
    'jump0': dict(near=(52, 84, 30), far=(-14, 40, 30)),       # rising: knee up
    'jump1': dict(near=(64, 110, 40), far=(10, 90, 50)),       # tuck at the top
    'fall0': dict(near=(24, 34, 18), far=(-20, 30, 30)),       # legs down, ready to land
    'land': dict(near=(40, 74, 0), far=(-26, 56, 0)),
    'land1': dict(near=(30, 50, 0), far=(-20, 40, 0)),
    'jump2': dict(near=(70, 120, 30), far=(30, 110, 50)),
    'fall1': dict(near=(14, 20, 24), far=(-26, 22, 36)),
    'crouch': dict(near=(78, 140, 0), far=(-4, 128, 0)),
}
for i in range(NRUN):
    LOWER['run%d' % i] = run_frame(i)
for i in range(6):   # crouch-walk: small shuffles
    a = math.sin(i / 6 * math.tau) * 12
    LOWER['cwalk%d' % i] = dict(near=(78 + a, 140 - abs(a), 0), far=(-4 - a, 128 - abs(a), 0))


# ---------------- upper body ----------------
def rot_rows(rows, k):
    """turn a hand drawing by k quarter turns clockwise (lossless); returns rows and a point mapper"""
    rows = [r for r in rows]
    h, w = len(rows), max(len(r) for r in rows)
    rows = [r.ljust(w, '.') for r in rows]
    k %= 4
    if k == 0:
        return rows, (lambda x, y: (x, y))
    if k == 1:
        return ([''.join(rows[h - 1 - j][i] for j in range(h)) for i in range(w)], (lambda x, y: (h - 1 - y, x)))
    if k == 2:
        return ([r[::-1] for r in rows[::-1]], (lambda x, y: (w - 1 - x, h - 1 - y)))
    return ([''.join(rows[j][w - 1 - i] for j in range(h)) for i in range(w)], (lambda x, y: (y, w - 1 - x)))


def head(L, x, y, var='base', group=None, rot=0):
    """paste the hand-drawn helmeted head with its neck point at (x, y); rot (degrees) turns it to the nearest quarter"""
    rows, mp = rot_rows(heads.HEADS[var], int(round(rot / 90.0)))
    nx, ny = mp(heads.NX, heads.NY)
    return L.stamp(int(round(x - nx)), int(round(y - ny)), rows, heads.KEY, group=group)


def torso(L, hip, lean, breathe=0):
    """the suit's torso from the hip up, with the life-support pack on the back; lean in degrees (forward +).
    Returns the shoulder point, the neck point and the body-space mapper P(u, v)."""
    a = rad(lean)
    up = (math.sin(a), -math.cos(a)); perp = (math.cos(a), math.sin(a))
    TL = 9.0

    def P(u, v):   # u along the spine from the hip (1 = shoulders), v across (+ = front)
        return (hip[0] + up[0] * u * TL + perp[0] * v, hip[1] + up[1] * u * TL + perp[1] * v + (breathe if u > .5 else 0))
    # the pack on the back: an orange oxygen tank strapped to a grey frame, a stubby antenna
    L.part(L.poly([P(0.1, -4.6), P(1.2, -5.2), P(1.25, -8.0), P(0.1, -8.2)]), PACK, s1=1, s2=2, group=19)
    L.part(L.limb([P(0.3, -8.6), P(1.15, -8.8)], 5.2), TANK, s1=1, s2=2, dith=False, group=18)
    L.paint(L.line1([P(0.62, -6.4), P(0.62, -11.0)]), PACK.cols[3])
    L.paint(L.line1([P(0.95, -6.4), P(0.95, -11.0)]), PACK.cols[2])
    L.put(L.line1([P(1.25, -8.6), P(1.85, -9.8)]), JOINT.cols[2])
    L.dot(*P(1.9, -9.9), RED.cols[4])
    # the body: broad chest, narrow waist, the belt
    body = L.poly([P(1.1, -5.6), P(1.1, 5.0), P(0.75, 6.0), P(0.3, 4.8), P(-0.05, 4.8), P(-0.05, -5.2), P(0.4, -5.6)])
    L.part(body, SUIT, s1=1, s2=3, group=21)
    # chest unit: an orange-trimmed box with lights
    cu = L.poly([P(0.82, 1.4), P(0.82, 5.4), P(0.48, 5.2), P(0.48, 1.4)])
    L.part(cu, JOINT, s1=0, s2=1, group=22)
    L.paint(L.rect(*[int(round(c)) for c in P(0.68, 2.6)], 1, 1), RED.cols[4])
    L.paint(L.rect(*[int(round(c)) for c in P(0.68, 4.0)], 1, 1), COIL.cols[3])
    L.paint(L.line1([P(0.95, -4.6), P(0.3, -4.6)]), PAD.cols[3])
    # the belt with pouches
    L.part(L.poly([P(0.12, -5.6), P(0.12, 5.2), P(-0.12, 5.2), P(-0.12, -5.6)]), BELT, s1=0, s2=1, rim=False, group=23)
    L.part(L.poly([P(0.18, 1.0), P(0.18, 4.2), P(-0.22, 4.4), P(-0.22, 1.0)]), POUCH, s1=0, s2=1, group=24)
    L.part(L.poly([P(0.18, -3.4), P(0.18, -0.6), P(-0.22, -0.6), P(-0.22, -3.4)]), POUCH, s1=0, s2=1, group=25)
    neck = P(1.08, 0.6)
    return P(1.0, 0.0), neck, P


def shoulder_pad(L, sh, near=True):
    L.part(L.ell(sh[0] + 0.5, sh[1] - 0.2, 3.0, 2.6), PAD if near else R('#d8601a'), s1=1, s2=2, group=33 if near else 29)


def arm(L, sh, hand, mat=SUIT, bend_out=1, glove=True, group=30, w=5.0, up_len=5.0, lo_len=5.0):
    """shoulder → elbow → hand; the elbow pushed out to one side (bend_out ±1)"""
    dx, dy = hand[0] - sh[0], hand[1] - sh[1]
    dist = math.hypot(dx, dy) or 1
    mid = ((sh[0] + hand[0]) / 2, (sh[1] + hand[1]) / 2)
    h = math.sqrt(max(0, up_len ** 2 - (dist / 2) ** 2))
    nx, ny = -dy / dist * bend_out, dx / dist * bend_out
    el = (mid[0] + nx * h, mid[1] + ny * h)
    L.part(L.limb([sh, el], w, w - 0.4), mat, s1=1, s2=2, group=group)
    L.part(L.limb([el, hand], w - 0.4, w - 0.6), mat, s1=1, s2=2, group=group)
    if glove:
        L.part(L.ell(hand[0], hand[1], 2.8, 2.6), GLOVE, s1=0, s2=1, group=group + 1)
    return el


def _frame(grip, ang):
    a = rad(ang); d = (math.cos(a), math.sin(a)); n = (-d[1], d[0])

    def Q(u, v):
        return (grip[0] + d[0] * u + n[0] * v, grip[1] + d[1] * u + n[1] * v)
    return Q


def gun_pistol(L, grip, ang, fire):
    """the BLASTER she starts with: a stubby sci-fi sidearm with a glowing cell; returns the muzzle"""
    Q = _frame(grip, ang)
    L.part(L.poly([Q(-2.4, -3.2), Q(8.6, -3.2), Q(9.4, -2.0), Q(9.4, 0.6), Q(3.2, 0.8), Q(2.4, 4.4), Q(-1.2, 4.6), Q(-0.8, 0.8), Q(-2.4, 0.4)]),
           GUN, s1=1, s2=1, group=40)
    L.paint(L.line1([Q(-1.6, -2.4), Q(8.2, -2.4)]), GUN.cols[4])
    L.part(L.poly([Q(4.0, -2.0), Q(7.4, -2.0), Q(7.4, -0.4), Q(4.0, -0.4)]), COIL, s1=0, s2=1, rim=False, group=41)
    L.part(L.poly([Q(9.0, -2.6), Q(10.6, -2.6), Q(10.6, 0.2), Q(9.0, 0.2)]), GUN2, s1=0, s2=1, group=42)
    return Q(11.5, -1.2)


def gun_big(L, grip, ang, fire, kind='H'):
    """the heavy guns picked up from the crew's supply pods: H (HEAVY RAIL), S (SCATTER), L (LANCE) share the pose"""
    Q = _frame(grip, ang)
    body = GUN if kind != 'L' else R('#4a3c68')
    # stock against the hip, receiver, the long shroud, the muzzle
    L.part(L.poly([Q(-9.0, -1.6), Q(-2.0, -3.0), Q(-1.4, 1.6), Q(-8.6, 3.2), Q(-9.6, 2.0)]), GUN2, s1=1, s2=1, group=40)
    L.part(L.poly([Q(-2.6, -4.2), Q(9.0, -4.2), Q(10.0, -2.8), Q(10.0, 1.8), Q(-2.6, 1.8)]), body, s1=1, s2=2, group=41)
    if kind == 'H':      # a drum magazine under, a vented barrel shroud
        L.part(L.ell(*Q(2.6, 3.4), 3.4, 3.0), PAD, s1=1, s2=1, group=42)
        L.part(L.poly([Q(9.6, -3.4), Q(17.6, -3.0), Q(17.6, 0.8), Q(9.6, 1.0)]), GUN2, s1=1, s2=1, group=43)
        for u in (11.5, 13.5, 15.5):
            L.paint(L.line1([Q(u, -2.6), Q(u, 0.4)]), GUN.cols[1])
        mz = Q(19, -1.2)
    elif kind == 'S':    # twin fat barrels, a pump grip
        L.part(L.poly([Q(9.6, -4.0), Q(16.4, -4.0), Q(16.4, 1.4), Q(9.6, 1.4)]), GUN2, s1=1, s2=1, group=43)
        L.paint(L.line1([Q(10, -1.3), Q(16, -1.3)]), GUN.cols[0])
        L.part(L.poly([Q(6.0, 1.4), Q(10.6, 1.4), Q(10.6, 3.6), Q(6.0, 3.6)]), PAD, s1=0, s2=1, group=44)
        mz = Q(17.4, -1.3)
    else:                # LANCE: a long emitter with glowing coils
        L.part(L.poly([Q(9.6, -2.8), Q(19.6, -2.4), Q(19.6, 0.2), Q(9.6, 0.6)]), GUN2, s1=1, s2=1, group=43)
        for u in (11.0, 13.6, 16.2):
            L.part(L.poly([Q(u, -3.6), Q(u + 1.4, -3.6), Q(u + 1.4, 1.4), Q(u, 1.4)]), COIL, s1=0, s2=1, rim=False, group=44)
        mz = Q(20.6, -1.1)
    L.paint(L.line1([Q(-1.8, -3.4), Q(8.6, -3.4)]), body.cols[4])
    L.dot(*Q(5.0, -1.4), RED.cols[4] if kind != 'L' else COIL.cols[4])
    return mz


AIM = {'f': 0, 'u': -90, 'd': 90, 'fu': -45, 'fd': 45}   # fu/fd: the diagonals (fd only in the air)


def upper(weapon, aim, fire=0, var='base', bob=0, lean=None, light=None, breathe=0):
    """torso, head, arms and the weapon, the hip at (OX, OY-16) of a fresh canvas; returns Layer, hip, muzzle, angle.
    weapon: 'pistol' or one of 'H' 'S' 'L'."""
    L = Layer(W, H)
    if light:
        L.LIGHT = light
    hip = (OX, OY - 16 + bob)
    ang = AIM[aim]
    if weapon in ('knife', 'throw'):
        return _swing(L, hip, weapon, fire)
    if weapon in ('bored', 'turn'):
        return _idle(L, hip, weapon, fire)
    big = weapon != 'pistol'
    if lean is None:
        lean = {'f': 6, 'u': -4, 'd': 10, 'fu': 1, 'fd': 10}[aim] + (4 if big and aim == 'f' else 0)
    recoil = (0, -2.2, -1.0)[fire] if not big else (0, -1.8, -0.8)[fire]
    a = rad(lean); up = (math.sin(a), -math.cos(a))
    shp = (hip[0] + up[0] * 10, hip[1] + up[1] * 10)
    back_sh = (shp[0] - 3.4, shp[1] + 1.2)
    front_sh = (shp[0] + 1.2, shp[1] + 1.6)
    d = (math.cos(rad(ang)), math.sin(rad(ang)))
    if not big:
        reach = 11.0 + recoil
        off = {'f': (0, 1), 'u': (7, 3), 'd': (5, -2), 'fu': (3, 2), 'fd': (2, -1)}[aim]
        kick = (0, -2.0, -0.8)[fire]   # the arm jumps up with the shot
        hand_f = (front_sh[0] + d[0] * reach + off[0] + (d[1] * kick * -1 if aim != 'f' else 0), front_sh[1] + d[1] * reach + off[1] + (kick if aim == 'f' else 0))
        hand_b = (back_sh[0] - 1.5, back_sh[1] + 8.5) if aim == 'f' else (hand_f[0] - d[0] * 2 - 2, hand_f[1] - d[1] * 2 + 2)
        grip = hand_f
    else:
        if aim == 'u':
            grip = (front_sh[0] + 5, front_sh[1] + 4 + (1 if fire else 0))
        elif aim == 'd':
            grip = (front_sh[0] + 4, front_sh[1] + 3)
        elif aim == 'fu':
            grip = (front_sh[0] + 4 + recoil * 0.7, front_sh[1] + 5 + (0.7 if fire else 0) - recoil * 0.7)
        elif aim == 'fd':
            grip = (front_sh[0] + 3 + recoil * 0.7, front_sh[1] + 5 + recoil * 0.7)
        else:
            grip = (front_sh[0] + 2 + recoil, front_sh[1] + 6)
        hand_f = (grip[0] - d[0] * 1 + d[1] * 1, grip[1] - d[1] * 1 + 1.5)
        hand_b = (grip[0] + d[0] * 7 - d[1] * 3.2, grip[1] + d[1] * 7 + d[0] * 3.2)
    # the far arm first (behind the body)
    arm(L, back_sh, hand_b, mat=SUIT2, bend_out=-1, group=30)
    shoulder_pad(L, back_sh, near=False)
    sh, neck, P = torso(L, hip, lean, breathe)
    hv = {'u': 'up', 'd': 'down', 'fu': 'up', 'fd': 'down'}.get(aim, 'base') if var == 'base' else var
    head(L, neck[0], neck[1] + 3, hv, group=50)
    muzzle = gun_pistol(L, grip, ang, fire) if not big else gun_big(L, grip, ang, fire, weapon)
    arm(L, front_sh, hand_f, bend_out=1 if aim != 'u' else -1, group=32)
    shoulder_pad(L, front_sh)
    L.finish()
    return L, hip, muzzle, ang


def _idle(L, hip, kind, k):
    """left alone she gets bored (k 0..5: gun down, look up, look down, tap the dome, tap again, a grin), and the
    turn (k 0..1): the torso square to the camera for a beat, the blaster across her chest"""
    if kind == 'bored':
        lean = [0, -6, 8, -2, -2, 0][k]
        hv = ['base', 'up', 'down', 'blink', 'base', 'grin'][k]
    else:
        lean = 2
        hv = 'base' if k == 0 else 'blink'
    a = rad(lean); up = (math.sin(a), -math.cos(a))
    shp = (hip[0] + up[0] * 10, hip[1] + up[1] * 10)
    back_sh = (shp[0] - 3.4, shp[1] + 1.2); front_sh = (shp[0] + 1.2, shp[1] + 1.6)
    if kind == 'bored':
        grip = (front_sh[0] + 4, front_sh[1] + 9)
        hb = [(back_sh[0] + 1, back_sh[1] + 8), (back_sh[0] + 1, back_sh[1] + 8), (back_sh[0] + 1, back_sh[1] + 8),
              (shp[0] + 1, shp[1] - 13), (shp[0] + 2, shp[1] - 12), (back_sh[0] + 1, back_sh[1] + 8)][k]
        ang = 70
    else:
        grip = (front_sh[0] + 1 - k, front_sh[1] + 5)
        hb = (grip[0] + 5, grip[1] - 2)
        ang = -30 if k == 0 else -40
    arm(L, back_sh, hb, mat=SUIT2, bend_out=-1 if kind == 'turn' or k < 3 or k == 5 else 1, group=30)
    shoulder_pad(L, back_sh, near=False)
    sh, neck, P = torso(L, hip, lean)
    head(L, neck[0], neck[1] + 3, hv, group=50)
    if kind == 'bored' and k in (3, 4):
        # the far hand over the dome (drawn again in front of the head so it shows)
        L.part(L.ell(hb[0], hb[1], 3.0, 2.8), GLOVE, s1=0, s2=1, group=34)
    mz = gun_pistol(L, grip, ang, 0)
    arm(L, front_sh, grip, bend_out=1, group=32)
    shoulder_pad(L, front_sh)
    L.finish()
    return L, hip, mz, ang


def _swing(L, hip, kind, k):
    """the knife slash (k 0..2: wind-up, slash, follow-through) and the grenade throw (k 0..1)"""
    lean = {('knife', 0): -6, ('knife', 1): 10, ('knife', 2): 16, ('throw', 0): -10, ('throw', 1): 14}[(kind, k)]
    a = rad(lean); up = (math.sin(a), -math.cos(a))
    shp = (hip[0] + up[0] * 10, hip[1] + up[1] * 10)
    back_sh = (shp[0] - 3.4, shp[1] + 1.2); front_sh = (shp[0] + 1.2, shp[1] + 1.6)
    if kind == 'knife':
        hand = [(front_sh[0] - 3, front_sh[1] - 8), (front_sh[0] + 9, front_sh[1] - 3), (front_sh[0] + 8, front_sh[1] + 6)][k]
        bdir = [(-0.3, -1), (1, -0.25), (0.6, 0.8)][k]
        hb = (back_sh[0] + 4, back_sh[1] + 7)
    else:
        hand = [(front_sh[0] - 7, front_sh[1] - 6), (front_sh[0] + 9, front_sh[1] - 2)][k]
        hb = (back_sh[0] + 5, back_sh[1] + 2)
    arm(L, back_sh, hb, mat=SUIT2, bend_out=-1, group=30)
    shoulder_pad(L, back_sh, near=False)
    sh, neck, P = torso(L, hip, lean)
    head(L, neck[0], neck[1] + 2, 'shout' if k == 1 else 'base', group=50)
    arm(L, front_sh, hand, bend_out=1 if kind == 'throw' and k == 0 else -1, group=32)
    shoulder_pad(L, front_sh)
    if kind == 'knife':
        tip = (hand[0] + bdir[0] * 10, hand[1] + bdir[1] * 10)
        L.part(L.limb([(hand[0] + bdir[0] * 2, hand[1] + bdir[1] * 2), tip], 2.4, 1.2), COIL, s1=0, s2=1, rim=False, group=60)
        L.put(L.line1([(hand[0] + bdir[0] * 3, hand[1] + bdir[1] * 3), tip]), '#ffffff')
        if k == 1:   # the swoosh
            for i in range(9):
                t = i / 8.0; ang = -1.9 + t * 2.2
                L.put(L.limb([(front_sh[0] + 2 + math.cos(ang) * 15, front_sh[1] + math.sin(ang) * 15),
                              (front_sh[0] + 2 + math.cos(ang + 0.25) * 15, front_sh[1] + math.sin(ang + 0.25) * 15)], 2.2 - t), '#bff6ff')
    else:
        g = (hand[0], hand[1] - 2)
        L.part(L.ell(g[0], g[1], 2.6, 2.6), R('#5a6a3a'), s1=0, s2=1, group=61)
    L.finish()
    mz = (hand[0] + 8, hand[1]) if kind == 'knife' else hand
    return L, hip, mz, 0


def body_pose(kind, k=0, light=None):
    """whole-body frames: 'flip' k=0..7 (the somersault), 'hurt', 'die0'..'die3', 'win0'..'win1'"""
    L = Layer(W, H)
    if light:
        L.LIGHT = light
    if kind == 'flip':
        # tucked ball turning a full circle around the middle of the body
        rot = k * 45
        c = (OX, OY - 20)
        r = rad(rot)

        def T(x, y):   # rotate a point of the tucked pose (made about c) by rot
            dx, dy = x - c[0], y - c[1]
            return (c[0] + dx * math.cos(r) - dy * math.sin(r), c[1] + dx * math.sin(r) + dy * math.cos(r))
        hip = T(c[0] - 1, c[1] + 4)
        # legs tucked to the chest
        for near, (th, bd) in ((False, (100, 150)), (True, (90, 140))):
            hh = (hip[0] + (1.5 if near else -1.5), hip[1])
            kn = (hh[0] + math.cos(rad(rot + th - 90)) * THIGH, hh[1] + math.sin(rad(rot + th - 90)) * THIGH)
            an = (kn[0] + math.cos(rad(rot + th - 90 + bd)) * SHIN, kn[1] + math.sin(rad(rot + th - 90 + bd)) * SHIN)
            suit = SUIT if near else SUIT2
            L.part(L.limb([hh, kn], 7.0, 6.4), suit, s1=1, s2=2, group=10 if near else 11)
            L.part(L.limb([kn, an], 6.2, 6.0), suit, s1=1, s2=2, group=10 if near else 11)
            Q = boot_pts(an, rot + th - 90 + bd - 90)
            L.part(L.poly([Q(-3.6, -3.0), Q(2.6, -3.4), Q(3.6, 0.0), Q(6.8, 0.6), Q(7.4, 3.2), Q(-4.2, 3.2)]), BOOT if near else BOOT2, s1=1, s2=2, group=14 if near else 15)
            L.put(L.line1([Q(-3.8, 4.2), Q(6.8, 4.2)]), MAG.cols[3])
        sh, neck, P = torso(L, hip, rot + 30)
        head(L, neck[0] + up_(rot + 30)[0] * 2, neck[1] + up_(rot + 30)[1] * 2, 'shout' if k < 4 else 'base', group=50, rot=rot + 30)
        arm(L, sh, T(c[0] + 6, c[1] + 2), bend_out=1, group=32)
        shoulder_pad(L, sh)
        L.finish()
        return L
    if kind == 'win':
        lo = dict(near=(12, 4, 0), far=(-12, 4, 0))
        gy = max(ground_y(*lo['far']), ground_y(*lo['near']))
        hip = (OX, OY - gy)
        draw_leg(L, (hip[0] - 2, hip[1]), *lo['far'], near=False)
        draw_leg(L, (hip[0] + 2, hip[1] + .5), *lo['near'], near=True)
        L.part(L.ell(hip[0], hip[1], 5.8, 3.6), SUIT, s1=1, s2=2, group=10)
        bsh = (hip[0] - 3.4, hip[1] - 9); fsh = (hip[0] + 1.2, hip[1] - 8.5)
        arm(L, bsh, (bsh[0] - 3, bsh[1] + 8), mat=SUIT2, bend_out=-1, group=30)
        shoulder_pad(L, bsh, near=False)
        sh, neck, P = torso(L, hip, -2)
        head(L, neck[0], neck[1] + 2, 'grin', group=50)
        hand = (fsh[0] + 5, fsh[1] - 9 - k)     # thumbs up / fist raised
        arm(L, fsh, hand, bend_out=-1, group=32)
        shoulder_pad(L, fsh)
        L.finish()
        return L
    # hurt / dying: thrown back, tumbling
    i = 0 if kind == 'hurt' else int(kind[3:])
    rot = [-24, -60, -100, -92][i]
    lo = [dict(near=(44, 60, 30), far=(24, 70, 30)), dict(near=(70, 50, 30), far=(46, 76, 40)),
          dict(near=(84, 10, 0), far=(72, 20, 0)), dict(near=(88, 6, 0), far=(78, 12, 0))][i]
    hip = (OX, OY - 16 + i * 4) if i < 2 else (OX - 4, OY - 5)
    draw_leg(L, (hip[0] - 2, hip[1]), *lo['far'], near=False)
    draw_leg(L, (hip[0] + 2, hip[1] + .5), *lo['near'], near=True)
    L.part(L.ell(hip[0], hip[1], 5.8, 3.6), SUIT, s1=1, s2=2, group=10)
    a = rad(rot); up = (math.sin(a), -math.cos(a))
    shp = (hip[0] + up[0] * 10, hip[1] + up[1] * 10)
    arm(L, (shp[0] - 1, shp[1]), (shp[0] - 2 + up[0] * 6 - 5, shp[1] + up[1] * 6 - 3), mat=SUIT2, bend_out=1, group=30)
    sh, neck, P = torso(L, hip, rot)
    head(L, neck[0] + up[0] * 2, neck[1] + up[1] * 2, 'hurt', group=50, rot=rot)
    arm(L, (shp[0] + 1, shp[1] + 1), (shp[0] + up[0] * 7 + 5, shp[1] + up[1] * 7 - 4), bend_out=-1, group=32)
    shoulder_pad(L, (shp[0] + 1, shp[1] + 1))
    L.finish()
    return L
