"""BORROWED TIME — ROOK, the dead man on borrowed time. claude/bitbox-borrowed-spec.md §Art.

Super-deformed arcade proportions (about 2.7 heads): a big head with swept-back white hair, a long charcoal trench
coat with a blood-red lining, a red scarf, chunky boots, big gloved hands and two long-barrelled revolvers. In the
middle of his chest, where the coat is open, the clockwork heart: a brass ring around a cyan glass dial whose light
falls on his coat, chin and hands.

He is a rig of layers the game stacks at the hip (facing right; the game mirrors him):
    scarf tail (behind) → far arm + off-hand gun (8 directions) → legs + coat skirt → torso + head + gun arm
so he can run, jump, crouch or slide and shoot ahead with one gun while the other one tracks a second target.
Whole-body frames for the hurt, the fall, LAST BREATH and the wind-up.
Canvas 96×84; the ground point (between the feet) at (OX, OY)."""
import math
import numpy as np
from kit import Sprite, M, Ramp, shift, hx
import heads

W, H = 96, 84
OX, OY = 44, 80

COAT = M('#b89660', tex=0.04, top=5)
COATD = M('#8a6c46', tex=0.03, top=5)          # the far side of the coat
LINING = M('#7a1c2a', top=5)
VEST = M('#3c3646', top=5, tex=0.03)
SHIRT = M('#9a96a8', top=5)
PANTS = M('#3a3e56', tex=0.03, top=5)
BOOT = M('#5e3c2c', gloss=0.55, top=6)
SOLE = M('#2a1c1a', top=4)
BUCKLE = M('#c8a040', gloss=0.8, top=6)
SCARF = M('#c02232', top=5, tex=0.05)
SKIN = M('#e2a884', top=6)
HAIR = M('#dfe2f0', top=6, cool=1.3)
GLOVE = M('#34282e', gloss=0.5, top=6)
STEEL = M('#9ca4bc', gloss=1.0, top=6)
DSTEEL = M('#5a6078', gloss=0.6, top=6)
GRIP = M('#6e3c24', gloss=0.3, top=5)
BRASS = M('#d8a43c', gloss=0.9, top=6)
BELT = M('#4a3428', gloss=0.4, top=5)
GLASS = '#5ef2ff'
HEART_LIGHT = '#48e4ff'

THIGH, SHIN = 6.2, 6.6     # v3: longer shins, smaller boots (こあ2 "足のサイズ感がかなり気になる")
TORSO = 10.0        # belt to shoulders (2026-12-13 v2: the whole man down to about 41px, Metal Slug size)
TORSO_CROUCH = 7.4  # hunched over the guns when crouching
CHEST = 1.85        # across the chest: a chunky 22-24px block (style doc §1.1: the chest 24px or more, not a thin man)


def rad(d):
    return math.radians(d)


# ============================================================ the head
def head(S, x, y, look=0, var='base', group=None, K=1.0):
    """the head with its neck point at (x, y): skull, jaw, ear, hair locks swept back, then the hand-drawn face.
    look: -1 down a little, +1 up (tilts the face). var: base, blink, grit (teeth), hurt, up, dead. K: scale"""
    g = group if group is not None else 900
    tilt = {-1: 0.12, 0: 0.0, 1: -0.18}.get(look, 0)
    def P(u, v):          # head space: u forward (right), v down, around the neck point, tilted, scaled
        c, s = math.cos(tilt), math.sin(tilt)
        return (x + (u * c - v * s) * K, y + (u * s + v * c) * K)
    def E(u, v, rx, ry):
        return S.ell(*P(u, v), rx * K, ry * K)
    # neck
    S.part(S.limb([P(0, 2), P(0.5, -3)], 5.0 * K), SKIN, bulge=0.5, group=g)
    # skull + face mass (chunky, square jaw)
    skull = E(0.4, -9.0, 7.0, 6.8)
    jaw = S.poly([P(-3.5, -6), P(5.6, -6.8), P(7.2, -4.8), P(7.0, -2.4), P(5.4, -0.6), P(1.8, 0.2), P(-2.6, -1.8)])
    nose = S.poly([P(6.0, -7.8), P(8.4, -5.2), P(6.8, -4.6)])
    S.part(skull | jaw | nose, SKIN, bulge=1.6, group=g, lift=0.22)
    # cheek shadow under the cheekbone
    S.tones(S.line1([P(2.6, -3.4), P(5.4, -2.2)]), -1)
    # the ear
    S.part(E(-1.0, -6.6, 1.7, 2.3), SKIN, bulge=0.4, group=g + 1)
    S.tones(S.line1([P(-0.9, -7.6), P(-0.9, -5.8)]), -2)
    # hair: a mass over the top and back, thick locks swept back into points
    mass = E(-1.0, -11.0, 7.4, 5.8) | S.poly([P(-7.4, -12), P(-2, -16.4), P(4.6, -16.2), P(8.0, -12.8), P(7.6, -10.4),
                                                       P(3.6, -10.8), P(0.6, -9.6), P(-1.8, -8.6), P(-3.4, -5.4), P(-6.6, -6.4)])
    locks = [
        [P(-0.5, -16.2), P(-12.0, -18.0), P(-5.4, -12.4)],
        [P(-4.6, -13.6), P(-14.0, -12.4), P(-6.6, -8.8)],
        [P(-6.0, -9.6), P(-12.4, -5.6), P(-3.8, -5.6)],
        [P(1.0, -16.8), P(-1.6, -21.0), P(4.6, -15.6)],
    ]
    hm = mass.copy()
    for lk in locks:
        hm |= S.poly(lk)
    # the forelock falling over the brow
    hm |= S.poly([P(4.0, -13.0), P(8.6, -12.4), P(7.4, -9.6), P(5.4, -10.8)])
    S.part(hm & ~E(3.8, -6.0, 4.0, 3.0), HAIR, bulge=1.8, group=g + 2)
    # strand lines between locks (kept inside the mass)
    for a, b in (((-1.5, -14.6), (-7.5, -15.2)), ((-3.6, -11.6), (-9.0, -11.2)), ((-4.2, -8.6), (-8.2, -6.8)),
                 ((2.4, -14.2), (6.0, -12.6)), ((0.2, -12.6), (3.6, -11.2))):
        S.crease([P(*a), P(*b)], depth=1)
    # the face, by hand (profile, facing right)
    face(S, P, var)


def face(S, P, var):
    def at(u, v):
        p = P(u, v); return int(round(p[0])), int(round(p[1]))
    OL = SKIN
    # brow: a heavy dark ridge
    bx, by = at(4.0, -9.4)
    for i in range(4):
        S.px(bx + i, by + (1 if i == 0 else 0), (HAIR, 1))
    ex, ey = at(5.0, -8.0)
    if var in ('blink', 'dead'):
        S.px(ex, ey, (SKIN, 1)); S.px(ex + 1, ey, (SKIN, 1)); S.px(ex + 2, ey, (SKIN, 2))
    elif var == 'hurt':
        S.px(ex, ey - 1, (SKIN, 1)); S.px(ex + 1, ey, (SKIN, 1)); S.px(ex + 2, ey - 1, (SKIN, 1))
    else:
        dy = -1 if var == 'up' else 0
        S.px(ex, ey + dy, '#f2f0f4'); S.px(ex + 1, ey + dy, GLASS); S.px(ex + 2, ey + dy, (SKIN, 2))
        S.px(ex + 1, ey + 1 + dy, (SKIN, 2))      # lower lid
    # nose tip light, nostril
    nx, ny = at(7.6, -5.6)
    S.px(nx - 1, ny, (SKIN, 2))
    # the mouth: a hard line; gritted teeth for grit/hurt
    mx, my = at(5.0, -3.0)
    if var in ('grit', 'hurt'):
        for i in range(3):
            S.px(mx + i, my, '#f0eee6'); S.px(mx + i, my + 1, (SKIN, 1))
        S.px(mx - 1, my, (SKIN, 0)); S.px(mx + 3, my, (SKIN, 0))
    else:
        S.px(mx, my, (SKIN, 1)); S.px(mx + 1, my, (SKIN, 1)); S.px(mx + 2, my - (1 if var == 'smirk' else 0), (SKIN, 1))
    # the scar across the cheek, stubble on the jaw
    sx, sy = at(2.4, -7.2)
    for i in range(4):
        S.px(sx + i, sy + i, '#b8606a' if i % 2 == 0 else '#d27e80')
    for (u, v) in ((3.6, -1.0), (5.2, -1.2), (4.4, -0.4), (6.2, -2.0), (2.8, -1.8)):
        X, Y = at(u, v)
        if S.tone[Y, X] >= 3:
            S.tone[Y, X] -= 1


# ============================================================ legs and the coat skirt
def leg_pts(hip, thigh_deg, bend_deg):
    hx_, hy_ = hip
    a = rad(thigh_deg)
    kx, ky = hx_ + math.sin(a) * THIGH, hy_ + math.cos(a) * THIGH
    b = rad(thigh_deg - bend_deg)
    ax, ay = kx + math.sin(b) * SHIN, ky + math.cos(b) * SHIN
    return (kx, ky), (ax, ay)


def draw_leg(S, hip, thigh, bend, foot_deg, near):
    knee, ank = leg_pts(hip, thigh, bend)
    g = 10 if near else 20
    pm = PANTS if near else M('#26283c', tex=0.08, top=4)
    S.part(S.limb([hip, knee], 7.0, 6.0), pm, bulge=0.8, group=g)
    S.part(S.limb([knee, ank], 6.0, 5.0), pm, bulge=0.8, group=g)
    # a fold behind the knee
    S.crease([(knee[0] - 1.5, knee[1] - 0.5), (knee[0] + 1.0, knee[1] + 1.0)])
    # the boot: tall shaft, big round toe, thick sole
    f = rad(foot_deg)
    ax, ay = ank
    d = (math.cos(f), math.sin(f)); n = (-d[1], d[0])
    def Q(u, v):
        return (ax + d[0] * u + n[0] * v, ay + 1.5 + d[1] * u + n[1] * v)
    shaft = S.poly([(ax - 2.8, ay - 3.6), (ax + 2.8, ay - 3.6), Q(3.0, -1.8), Q(5.4, -0.8), Q(6.2, 1.0), Q(5.6, 2.4), Q(-2.8, 2.4), Q(-3.0, 0)])
    bm = BOOT if near else M('#4a2e24', gloss=0.4, top=5)
    S.part(shaft, bm, bulge=0.9, group=g + 1)
    S.part(S.poly([Q(-3.0, 2.0), Q(6.2, 2.0), Q(5.8, 3.6), Q(-3.0, 3.6)]), SOLE, bulge=0.3, group=g + 1, rim=False)
    # strap + buckle round the shaft
    S.part(S.poly([(ax - 3.0, ay - 2.4), (ax + 3.0, ay - 2.6), (ax + 3.0, ay - 1.2), (ax - 3.0, ay - 1.0)]), BELT, bulge=0.3, group=g + 2)
    S.px(ax + 1, ay - 2, (BUCKLE, 6))
    # the pants tucked in: a little bloused roll over the boot top
    S.part(S.limb([(ax - 2.8, ay - 4.0), (ax + 2.8, ay - 4.2)], 2.2), pm, bulge=0.4, group=g + 3)
    return knee, ank


def ground_y(thigh, bend, foot):
    knee, ank = leg_pts((0, 0), thigh, bend)
    f = rad(foot)
    return max(ank[1] + 1.5 + math.sin(f) * 6.2 + math.cos(f) * 3.6, ank[1] + 1.5 + 3.6 * math.cos(f) - math.sin(f) * 3.0)


def coat_skirt(S, hip, near_knee, far_knee, wind=0.0, phase=0.0, front=True, crouch=False, lift=0.0):
    """the coat below the belt: back panel (flaps behind with wind), the front panel over the near thigh.
    wind < 0: thrown forward (he turned or stopped); lift > 0: the hem billowing up (falling)"""
    hx_, hy_ = hip
    L = 11.5 if not crouch else 8
    # back panel: from the back of the hips down; wind pulls the hem back and up, a ripple runs along it
    w = wind
    rip = [math.sin(phase + k * 1.3) * (0.6 + abs(w) * 1.6 + lift * 0.8) for k in range(4)]
    up = lift * 5.0
    back = [(hx_ - 7.0, hy_ - 2), (hx_ + 3.0, hy_ - 2),
            (hx_ + 2.0 - w * 3 + lift * 1.5, hy_ + L * (1 - w * 0.25) - up * 0.5),
            (hx_ - 4.5 - w * 8 + rip[0] - lift * 1.0, hy_ + L * (1 - abs(w) * 0.32) + rip[1] * 0.6 - up * 0.8),
            (hx_ - 9 - w * 13 + rip[1] - lift * 2.0, hy_ + L * (1 - abs(w) * 0.42) + rip[2] - up),
            (hx_ - 11.5 - w * 16 + rip[2] - lift * 2.5, hy_ + L * (1 - abs(w) * 0.55) - 1 + rip[3] - up * 1.1),
            (hx_ - 10 - w * 9 - lift * 1.5, hy_ + 4 - up * 0.4)]
    bm = S.poly(back)
    S.part(bm, COATD, bulge=0.9, group=30)
    # the red lining shows where the panel turns
    lin = S.poly([back[3], back[4], back[5], (back[5][0] + 2.2, back[5][1] - 2.4), (back[4][0] + 1.5, back[4][1] - 2.2)])
    S.part(lin & bm, LINING, bulge=0.4, group=30)
    for k in range(2):
        a = (hx_ - 2 - k * 3, hy_ + 2); b = (back[3 + k][0] + 1, back[3 + k][1] - 1.5)
        S.crease([a, b], depth=1)
    return back


def coat_front(S, hip, near_knee, wind=0.0, phase=0.0, crouch=False):
    """the front panel of the coat over the near thigh; in the wind it is blown back off the leg"""
    hx_, hy_ = hip
    kx, ky = near_knee
    L = 9.5 if not crouch else 6
    sw = math.sin(phase) * 0.8 * (0.3 + wind)
    w = max(0.0, wind)
    # the hem follows the knee when standing, trails behind the hip when running
    hx1 = kx + 3.0 + sw - w * (kx - hx_ + 4.0)
    hx2 = kx - 1.0 + sw - w * (kx - hx_ + 7.5)
    hy1 = min(ky + 2.5, hy_ + L) - w * 3.0
    hy2 = min(ky + 4.0, hy_ + L + 1.5) - w * 2.0
    pts = [(hx_ - 1.0, hy_ - 2), (hx_ + 6.6, hy_ - 2), (hx1 + 1, hy1), (hx2, hy2), (hx_ - 2.5 - w * 5, hy_ + L - 1 - w * 3)]
    m = S.poly(pts)
    S.part(m, COAT, bulge=1.0, group=31)
    S.crease([(hx_ + 1.5, hy_ + 1), ((hx1 + hx2) / 2, (hy1 + hy2) / 2 - 1)], depth=1)
    S.tones(S.line1([pts[2], pts[3]]), -1)


def lower(fr):
    """fr: near=(thigh,bend,foot), far=(...), lift, wind, phase, crouch → Sprite, hip"""
    S = Sprite(W, H)
    gy = max(ground_y(*fr['far']), ground_y(*fr['near']))
    hip = (OX + fr.get('hipdx', 0), OY - gy - fr.get('lift', 0))
    hf = (hip[0] - 3.2, hip[1]); hn = (hip[0] + 2.6, hip[1] + 0.5)
    fk, _ = leg_pts(hf, *fr['far'][:2])
    nk, _ = leg_pts(hn, *fr['near'][:2])
    if fr.get('crouch'):      # crouched, the back panel is pinned under him; otherwise it is its own layer (coat_back)
        coat_skirt(S, hip, nk, fk, fr.get('wind', 0.0), fr.get('phase', 0.0), crouch=True)
    draw_leg(S, hf, *fr['far'], near=False)
    # seat
    S.part(S.ell(hip[0], hip[1] + 1, 7.6, 4.2), PANTS, bulge=0.8, group=10)
    draw_leg(S, hn, *fr['near'], near=True)
    coat_front(S, hip, nk, fr.get('wind', 0.0), fr.get('phase', 0.0), crouch=fr.get('crouch'))
    S.finish()
    return S, hip


RUN = [  # (thigh, bend, foot) for 12 phases; the far leg is half a cycle behind. A long, bounding stride.
    (40, 14, 0), (28, 24, 6), (12, 30, 6), (-4, 26, 2), (-20, 18, -4), (-36, 18, -6),
    (-46, 52, 26), (-30, 96, 62), (-6, 112, 70), (20, 100, 48), (40, 64, 18), (48, 30, 4),
]
RUN_LIFT = [0, -2, 0, 2, 3, 3, 2, 0, -2, 0, 2, 2]


def run_frame(i):
    n = RUN[i % 12]; f = RUN[(i + 6) % 12]
    return dict(near=n, far=f, lift=RUN_LIFT[i % 12], wind=0.85, phase=i * math.tau / 12)


LOWER = {
    # a wide, low stance (v2): the near boot forward, the far one back, so both read apart under the coat
    'idle0': dict(near=(30, 34, 0), far=(-22, 0, 0), wind=0.05, phase=0),
    'idle1': dict(near=(31, 38, 0), far=(-22, 6, 0), wind=0.05, phase=1.0),
    'idle2': dict(near=(32, 42, 0), far=(-22, 11, 0), wind=0.08, phase=2.1),
    'idle3': dict(near=(32, 44, 0), far=(-22, 14, 0), wind=0.08, phase=3.1),
    'idle4': dict(near=(32, 42, 0), far=(-22, 11, 0), wind=0.08, phase=4.2),
    'idle5': dict(near=(31, 38, 0), far=(-22, 6, 0), wind=0.05, phase=5.2),
    'jump0': dict(near=(46, 84, 30), far=(-24, 46, 44), wind=0.5, phase=0.5),
    'jump1': dict(near=(62, 112, 40), far=(4, 96, 50), wind=0.3, phase=2.0),
    'fall0': dict(near=(24, 34, 24), far=(-26, 34, 40), wind=-0.35, phase=3.5),
    'fall1': dict(near=(10, 14, 22), far=(-36, 22, 40), wind=-0.6, phase=5.0),
    'land': dict(near=(46, 96, 0), far=(-24, 88, 0), wind=0.3, phase=1.0, lift=-1),
    # firing on the spot: the knees take the kick (shot0 on the shot, shot1 coming back up)
    'shot0': dict(near=(42, 74, 0), far=(-32, 26, 0), wind=0.15, phase=0.6, lift=-1),
    'shot1': dict(near=(36, 54, 0), far=(-27, 14, 0), wind=0.1, phase=0.3),
    'crouch': dict(near=(80, 140, 0), far=(-14, 132, 0), wind=0.05, crouch=1),
    'skid': dict(near=(42, 8, -14), far=(-22, 46, 10), wind=0.6, phase=2.2),
    'slide0': dict(near=(70, 20, -20), far=(-6, 100, 10), wind=0.9, phase=0.4),
    'slide1': dict(near=(84, 6, -30), far=(10, 128, 0), wind=1.0, phase=1.8),
    'slide2': dict(near=(84, 6, -30), far=(10, 128, 0), wind=1.0, phase=3.6),
    'kneel': dict(near=(70, 82, 0), far=(10, 140, 60), wind=0.1, phase=0.5, crouch=1),
    'hurt': dict(near=(24, 8, -12), far=(-42, 38, 30), wind=-0.9, phase=2.0, lift=3),
}
for i in range(12):
    LOWER['run%d' % i] = run_frame(i)
# the weight on the feet (こあ2 2026-12-14「歩き方がやや前のめりなので重心を意識した動きに」): the stride is lifted frame by
# frame so the foot that carries him stands exactly on the street (no sinking into it, no hovering) and the body only
# leaves the ground in the short float between steps (RUN_AIR px). The hip then drops onto the bent stance knee by
# itself, and rises as the leg straightens under him.
RUN_AIR = [0, 0, 0, 1, 2, 1, 0, 0, 0, 1, 2, 1]


def _foot_bottom(fr):
    import numpy as _np
    S, _ = lower(dict(fr, lift=0))
    a = _np.array(S.img())[..., 3]
    return int(_np.nonzero(a.any(1))[0].max())


for i in range(12):
    LOWER['run%d' % i]['lift'] = _foot_bottom(LOWER['run%d' % i]) - OY + RUN_AIR[i]
for i in range(6):
    a = math.sin(i / 6 * math.tau) * 12
    LOWER['cwalk%d' % i] = dict(near=(76 + a, 140 - abs(a), 0), far=(-4 - a, 128 - abs(a) * .5, 0), wind=0.1, phase=i, crouch=1)


# ============================================================ the guns
def revolver(S, grip, ang, near=True, fire=0, group=60):
    """a big long-barrelled revolver held at grip, pointing at ang (deg). Returns the muzzle point."""
    a = rad(ang); d = (math.cos(a), math.sin(a)); n = (-d[1], d[0])
    rk = -1.4 if fire == 1 else -0.6 if fire == 2 else 0
    def Q(u, v):
        return (grip[0] + d[0] * (u + rk) + n[0] * v, grip[1] + d[1] * (u + rk) + n[1] * v)
    st = STEEL if near else M('#808aa4', gloss=0.8, top=6)
    # grip (wood) under the hand, frame, fat cylinder, long barrel with a top rib and a front sight, hammer
    S.part(S.poly([Q(-2.8, -1.0), Q(1.2, -1.4), Q(2.0, 4.4), Q(-1.6, 5.4), Q(-3.6, 4.0)]), GRIP, bulge=0.5, group=group)
    S.part(S.poly([Q(-3.0, -3.8), Q(5.0, -3.8), Q(5.2, 1.0), Q(0.8, 1.6), Q(-3.2, 0.2)]), st, bulge=0.6, group=group + 1)
    S.part(S.poly([Q(0.2, -4.4), Q(5.0, -4.4), Q(5.0, 1.2), Q(0.2, 1.4)]), DSTEEL, bulge=0.7, group=group + 2)
    S.part(S.poly([Q(4.8, -3.6), Q(12.2, -3.6), Q(12.2, 0.0), Q(4.8, 0.4)]), st, bulge=0.6, group=group + 3)
    S.part(S.poly([Q(10.6, -4.8), Q(11.8, -4.8), Q(11.8, -3.4), Q(10.6, -3.4)]), st, flat=True, group=group + 3)
    S.part(S.poly([Q(-4.2, -4.6), Q(-2.4, -5.6), Q(-1.4, -3.4)]), DSTEEL, bulge=0.2, group=group + 1)
    S.tones(S.line1([Q(5.4, -3.0), Q(11.6, -3.0)]), +1)
    S.tones(S.line1([Q(5.4, -0.6), Q(11.6, -0.6)]), -1)
    # cylinder flutes
    S.tones(S.line1([Q(1.8, -3.8), Q(1.8, 0.8)]), -1)
    S.tones(S.line1([Q(3.6, -3.8), Q(3.6, 0.8)]), -1)
    return Q(13.2, -1.8)


def hand(S, p, ang, near=True, group=70):
    """a big gloved fist wrapped round the grip, thumb over the top"""
    gm = GLOVE if near else M('#2c2230', gloss=0.4, top=5)
    a = rad(ang); d = (math.cos(a), math.sin(a)); n = (-d[1], d[0])
    def Q(u, v):
        return (p[0] + d[0] * u + n[0] * v, p[1] + d[1] * u + n[1] * v)
    fist = S.poly([Q(-2.6, -2.2), Q(1.6, -2.6), Q(2.6, 0.2), Q(2.2, 3.4), Q(-1.6, 3.8), Q(-3.2, 1.2)])
    S.part(fist, gm, bulge=0.7, group=group)
    # fingerless: the fingers show, wrapped round the grip
    S.part(S.poly([Q(0.6, -0.6), Q(2.8, -0.2), Q(2.8, 3.2), Q(0.6, 3.4)]), SKIN, bulge=0.4, group=group + 2)
    for v in (0.6, 1.8):
        S.tones(S.line1([Q(1.0, v), Q(2.6, v)]), -2)          # finger gaps
    S.part(S.limb([Q(-1.8, -2.4), Q(1.2, -3.0)], 1.8), gm, bulge=0.3, group=group + 1, lift=0.1)   # thumb


def arm(S, sh, hnd, bend=1, near=True, group=40, w=6.4):
    """coat sleeve shoulder → elbow → wrist, the elbow pushed to one side; a cuff at the wrist"""
    dx, dy = hnd[0] - sh[0], hnd[1] - sh[1]
    dist = math.hypot(dx, dy) or 1
    up_len = max(5.6, dist / 2 + 0.2)
    mid = ((sh[0] + hnd[0]) / 2, (sh[1] + hnd[1]) / 2)
    hgt = math.sqrt(max(0, up_len ** 2 - (dist / 2) ** 2))
    nx, ny = -dy / dist * bend, dx / dist * bend
    el = (mid[0] + nx * hgt, mid[1] + ny * hgt)
    cm = COAT if near else COATD
    S.part(S.limb([sh, el], w + 0.6, w - 0.2), cm, bulge=0.9, group=group)
    S.part(S.limb([el, hnd], w - 0.2, w - 0.8), cm, bulge=0.9, group=group)
    # sleeve wrinkles at the elbow
    S.crease([(el[0] - 1.5, el[1] - 1), (el[0] + 1.2, el[1] + 0.8)])
    # turned-back cuff (lining red)
    ux, uy = (hnd[0] - el[0]) / max(1, math.hypot(hnd[0] - el[0], hnd[1] - el[1])), (hnd[1] - el[1]) / max(1, math.hypot(hnd[0] - el[0], hnd[1] - el[1]))
    c0 = (hnd[0] - ux * 2.6, hnd[1] - uy * 2.6); c1 = (hnd[0] - ux * 1.8, hnd[1] - uy * 1.8)
    S.part(S.limb([c0, c1], w + 0.2), LINING if near else M('#5a1420', top=4), bulge=0.4, group=group + 1)
    return el


# ============================================================ torso and the clock heart
def heart(S, c, t=0, bright=1.0, group=95):
    """the clockwork heart: brass bezel, glass dial glowing cyan, two hands (t: the second hand's step 0..7)"""
    cx, cy = c
    S.part(S.ell(cx, cy, 3.6, 3.6), BRASS, bulge=0.5, group=group)
    glass = S.ell(cx, cy, 2.4, 2.4)
    for (y, x) in zip(*np.nonzero(glass)):
        dd = math.hypot(x + 0.5 - cx, y + 0.5 - cy)
        if bright >= 0.5:
            S.px(x, y, '#c8fcff' if dd < 0.9 else GLASS if dd < 1.9 else '#26b8d8')
        else:
            S.px(x, y, '#3a8a98' if dd < 0.9 else '#24606e' if dd < 1.9 else '#183e4a')
    # hands: the minute hand up, the second hand ticking round
    a = t * math.tau / 8 - math.pi / 2
    S.px(cx + math.cos(a) * 1.6 - 0.5, cy + math.sin(a) * 1.6 - 0.5, '#0e3a4a')
    S.px(cx - 0.5, cy - 0.5, '#ffffff')
    S.px(cx - 0.5, cy - 2.2, '#1a5a6a')
    # rivets on the bezel
    for k in range(4):
        aa = k * math.pi / 2 + math.pi / 4
        S.px(cx + math.cos(aa) * 3.2 - 0.5, cy + math.sin(aa) * 3.2 - 0.5, (BRASS, 6))


def torso(S, hip, lean, breathe=0, t=0, glow=1.0, L=TORSO):
    """coat chest from the belt up; lean in degrees (forward +). Returns shoulders, neck, the heart point."""
    hx_, hy_ = hip
    a = rad(lean)
    up = (math.sin(a), -math.cos(a)); pp = (math.cos(a), math.sin(a))
    def P(u, v):      # u up the spine (0 belt .. 1 shoulders), v across (+ front)
        v *= CHEST
        return (hx_ + up[0] * u * L + pp[0] * v, hy_ + up[1] * u * L + pp[1] * v + (breathe * u))
    # the coat body: broad shoulders, a deep chest, tapering to the belt
    body = S.poly([P(0.0, -5.6), P(0.55, -6.6), P(0.86, -6.8), P(1.02, -5.0), P(1.08, 1.0), P(1.0, 4.6), P(0.78, 6.0),
                   P(0.45, 6.0), P(0.12, 5.2), P(-0.15, 5.6), P(-0.15, -5.8)]) | S.ell(*P(0.9, -1.4), 5.6 * 1.4, 3.6)
    S.part(body, COAT, bulge=1.8, group=50)
    # the open front: vest + shirt in the V between the lapels
    vee = S.poly([P(1.0, 1.4), P(1.0, 4.6), P(0.62, 6.0), P(0.08, 5.0), P(0.08, 2.6), P(0.55, 2.2)])
    S.part(vee & body, VEST, bulge=0.8, group=51)
    S.tones(S.line1([P(0.95, 2.6), P(0.75, 3.0)]), +2)          # a glimpse of the shirt collar
    # the near lapel: big, folded back over the chest, catching the light
    lap = S.poly([P(1.04, 0.2), P(1.04, 2.2), P(0.72, 2.6), P(0.30, 2.0), P(0.55, 0.6)])
    S.part(lap & body, COAT, bulge=0.6, group=52, lift=0.16)
    # far lapel edge with two brass buttons
    lap2 = S.poly([P(1.02, 4.4), P(0.86, 6.0), P(0.52, 5.6), P(0.66, 4.6)])
    S.part(lap2 & body, COAT, bulge=0.4, group=53, lift=0.06)
    for u in (0.42, 0.24):
        S.px(*P(u, 5.0), (BRASS, 5))
    # belt with a brass buckle at the front
    S.part(S.poly([P(0.03, -6.0), P(0.03, 5.8), P(-0.13, 5.8), P(-0.13, -6.0)]), BELT, bulge=0.4, group=54)
    bx, by = P(-0.05, 4.4)
    S.part(S.rect(bx - 1.4, by - 1.4, 3, 2.6), BUCKLE, bulge=0.3, group=55)
    # folds across the back and under the arm
    S.crease([P(0.78, -4.6), P(0.30, -3.2)])
    hc = P(0.44, 2.8)
    heart(S, hc, t, bright=glow)
    sh_near = P(0.84, -0.6); sh_far = P(0.94, -3.4)
    neck = P(1.12, 1.4)
    return sh_near, sh_far, neck, hc, P


def collar_scarf(S, neck):
    """the scarf wrapped at the neck (the tail is its own layer)"""
    nx, ny = neck
    S.part(S.ell(nx - 0.6, ny + 0.6, 5.8, 3.0), SCARF, bulge=0.7, group=96)
    S.crease([(nx - 4, ny + 0.5), (nx + 3, ny + 1.2)])
    S.crease([(nx - 3, ny - 1), (nx + 2, ny - 0.4)])


# ============================================================ upper body
AIMS = {'f': 0, 'u': -90, 'd': 90, 'fu': -45, 'fd': 45, 'heart': 90, 'wind': 0, 'fling': -150, 'low': 80}


def head_tilt(aim, crouch=False):
    """which way the head turns (heads.TILT): up to look along a gun raised up, a little for the slant, down for a
    gun pointed down, thrown back by a hit"""
    return {'u': 2, 'fu': 1, 'd': 3, 'fd': 3, 'fling': 2}.get(aim, 0)


def upper(aim='f', fire=0, breathe=0, var='base', t=0, lean=None, crouch=False, glow=1.0, kick_k=1.0):
    """torso + head + the near (gun) arm. The hip at (OX, OY-26). Returns Sprite, hip, muzzle, far shoulder."""
    S = Sprite(W, H)
    hip = (OX, OY - 26)
    ang = AIMS[aim]
    if lean is None:
        lean = {'f': 6, 'u': -4, 'd': 12, 'fu': 0, 'fd': 10, 'heart': 18, 'wind': 4, 'fling': -18, 'low': 2}[aim] + (2 if fire == 1 else 0)
    # the heart's light (falls on the arm, chin, coat)
    a = rad(lean); up = (math.sin(a), -math.cos(a))
    hc_guess = (hip[0] + up[0] * 5.0 + math.cos(a) * 2.8, hip[1] + up[1] * 5.0 + math.sin(a) * 2.8)
    if glow > 0:
        S.light(hc_guess[0], hc_guess[1], 7, 0.8 * glow, HEART_LIGHT)
    if crouch:
        lean += 12
    sh_n, sh_f, neck, hc, P = torso(S, hip, lean, breathe, t, glow, L=TORSO_CROUCH if crouch else TORSO)
    # head
    S.tilt = head_tilt(aim, crouch)
    S.head = heads.stamp(S, neck[0] + 0.5, neck[1] + 1.0, var=var, top=False, tilt=S.tilt)
    collar_scarf(S, neck)
    # the near arm and the gun
    d = (math.cos(rad(ang)), math.sin(rad(ang)))
    reach = 9.6 - (1.6 if fire == 1 else 0.6 if fire == 2 else 0)
    if aim == 'f':
        hand_p = (sh_n[0] + reach + 0.5, sh_n[1] + 4.5)
    elif aim == 'u':
        hand_p = (sh_n[0] + 12.5, sh_n[1] - 7.0)
    elif aim == 'd':
        hand_p = (sh_n[0] + 6.0, sh_n[1] + reach - 2)
    elif aim == 'fu':
        hand_p = (sh_n[0] + 11.0, sh_n[1] - 1.5)
    elif aim == 'fd':         # down on the slant (in the air, 8 ways: こあ2 2026-12-13)
        hand_p = (sh_n[0] + 9.0, sh_n[1] + reach * 0.55 + 3.0)
    elif aim == 'heart':      # clutching the clock: gun hanging from the fingers
        hand_p = (hc[0] + 1.5, hc[1] + 0.5)
    elif aim == 'wind':       # turning the key in the clock
        hand_p = (hc[0] + 5.5, hc[1] - 1.0 + (t % 2))
    elif aim == 'fling':      # thrown back by a hit: arm flung up and back
        hand_p = (sh_n[0] - 4, sh_n[1] - 11)
    elif aim == 'low':        # gun lowered at the side (cut-scenes)
        hand_p = (sh_n[0] + 4, sh_n[1] + 11)
    else:
        hand_p = (sh_n[0] + reach * 0.74 + 1, sh_n[1] + reach * 0.66)
    # the kick (こあ2 2026-12-14 メタスラの撃ちの動きを参考に): on the shot the hand snaps back and the muzzle flips up
    # (for a gun aimed up or down: back toward his shoulder), then comes down again on the next frame
    kick = {1: 1.0, 2: 0.5}.get(fire, 0.0) * kick_k if aim in ('f', 'fu', 'fd', 'u', 'd') else 0.0   # kick_k: smaller on the run
    if kick:
        dx_, dy_ = {'f': (-2.4, -4.6), 'fu': (-3.0, -2.6), 'fd': (-2.4, -4.8), 'u': (-3.4, 3.2), 'd': (-3.2, -3.8)}[aim]
        hand_p = (hand_p[0] + dx_ * kick, hand_p[1] + dy_ * kick)
        ang = ang + {'f': -34, 'fu': -28, 'fd': -32, 'u': -26, 'd': 26}[aim] * kick
    arm(S, sh_n, hand_p, bend=(1 if aim in ('u', 'fu', 'fling') else -1), near=True, group=80)
    if aim == 'wind':
        # the brass winding key, its bow catching the light
        k0 = (hc[0] + 1, hc[1] - 0.5)
        S.part(S.limb([k0, (hand_p[0] - 1, hand_p[1])], 1.6), BRASS, bulge=0.3, group=83)
        mz = hand_p
    elif aim in ('heart', 'low'):
        mz = revolver(S, (hand_p[0] - 1, hand_p[1] + 2), 100 if aim == 'heart' else 80, near=True, group=84)
    elif aim == 'fling':
        mz = revolver(S, hand_p, -150, near=True, group=84)
    else:
        mz = revolver(S, hand_p, ang, near=True, fire=fire, group=84)
    hand(S, hand_p, ang if aim not in ('heart', 'wind', 'low') else 90, near=True, group=90)
    S.finish()
    return S, hip, mz, sh_f, (neck[0] - 2.0, neck[1] + 1.0)


def coat_back(wind, phase, lift):
    """the back panel of the coat as its own layer (behind the legs), swung by the game's cloth spring.
    Anchored at the hip."""
    S = Sprite(W, H)
    hip = (OX, OY - 20)
    coat_skirt(S, hip, None, None, wind, phase, lift=lift)
    S.finish()
    return S, hip


def hair_layer(s, v, f, tilt=0):
    """the whole head of hair as its own layer; anchored at the head drawing's top-left corner. Its outline is kept
    only outside the head (inside, the face and the hair under it carry on as drawn)."""
    import numpy as _np
    from PIL import Image as _I
    rows = heads.hair_rows(s, v, f, tilt)
    S = Sprite(len(rows[0]) + 2, len(rows) + 2)
    S.stamp(1, 1, rows, dict(heads.PAL))
    S.finish()
    a = _np.array(S.img())
    hm = _np.zeros(a.shape[:2], bool)
    for j, row in enumerate(heads.head_mask_rows(tilt)):
        for i, c in enumerate(row):
            if c != '.':
                Y, X = 1 + j, 1 + i
                if 0 <= Y < hm.shape[0] and 0 <= X < hm.shape[1]:
                    hm[Y, X] = True
    hair = _np.zeros(a.shape[:2], bool)
    for j, row in enumerate(rows):
        for i, c in enumerate(row):
            if c != '.':
                hair[1 + j, 1 + i] = True
    a[hm & ~hair, 3] = 0              # the outline the layer drew over the face/scalp
    return _I.fromarray(a), (1 + heads.PAD_X, 1 + heads.PAD_Y)


FAR_DIRS = [0, -45, -90, -135, 180, 135, 90, 45]


def farm(di, fire=0):
    """the far arm with the off-hand revolver pointing at FAR_DIRS[di]; drawn on its own (it goes behind the body).
    The shoulder at (OX, OY-40). Returns Sprite, shoulder, muzzle."""
    S = Sprite(W, H)
    sh = (OX, OY - 40)
    ang = FAR_DIRS[di]
    reach = 8.4 - (1.4 if fire == 1 else 0)
    d = (math.cos(rad(ang)), math.sin(rad(ang)))
    hp = (sh[0] + d[0] * reach, sh[1] + d[1] * reach + 1.5)
    bend = -1 if d[0] >= 0 else 1
    if ang == -90:
        bend = 1
    if ang == 90:
        bend = -1
    arm(S, sh, hp, bend=bend, near=False, group=40, w=5.8)
    flip = d[0] < -0.1
    mz = revolver(S, hp, ang, near=False, fire=fire, group=44)
    hand(S, hp, ang, near=False, group=50)
    S.finish()
    return S, sh, mz


# ============================================================ the scarf tail (its own layer, behind)
def scarf_tail(phase, wind, lift=0.0):
    """from the knot at (OX, OY-38): wind 0 hangs, 1 streams back, < 0 swings forward; lift > 0 flies up (falling)"""
    S = Sprite(W, H)
    k0 = (OX - 2, OY - 38)
    pts = [k0]
    for k in range(1, 7):
        wv = math.sin(phase + k * 0.95) * (0.6 + k * 0.45) * (0.35 + abs(wind) + lift * 0.5)
        ang = rad(170 - (1 - wind) * 70 + wv * 6 + lift * (40 + k * 6))   # hanging: down-back; streaming: straight back; lifted: up-back
        step = 2.8
        x, y = pts[-1]
        pts.append((x + math.cos(ang) * step, y + math.sin(ang) * step + wv * 0.35))
    S.part(S.limb(pts[:5], 4.8, 3.6), SCARF, bulge=0.6, group=1)
    S.part(S.limb(pts[3:], 3.4, 2.4), SCARF, bulge=0.5, group=1)
    # fringe at the end
    ex, ey = pts[-1]
    for j in range(3):
        S.part(S.line1([(ex, ey - 1 + j), (ex - 2.2, ey - 1.2 + j * 1.4)]), SCARF, flat=True, group=1, lift=-0.2)
    for k in range(1, 5):
        S.crease([pts[k], (pts[k][0] - 1.0, pts[k][1] + 1.2)])
    S.finish()
    return S, k0
