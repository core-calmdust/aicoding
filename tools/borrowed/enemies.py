"""BORROWED TIME — the MURDER, Crow's gang (stage 1). claude/bitbox-borrowed-spec.md §Art, bitbox-rungun-style.md §4.

Crow's men wear slate raincoats, black fedoras and bone-white beaked masks with red goggles — the masks are the
gang's sign, and they come off. Each kind is drawn with body.py (same 2.6 heads as Rook) and a hand-drawn head:
  grunt  — drum-fed submachine gun, the common man: idle (adjusting his mask, a yawn), walk, aim/fire, crouch-fire,
           the double-take (!), panic run, three deaths (shot and flung, blown up and charred, the long fall)
  brute  — twice as wide, double-barrel shotgun
  jack   — Jackdaw: light, no coat tails, a knife, runs and leaps
  thrower— lobs fire bottles from the balconies
Facing right; the game mirrors them."""
import math
from body import Kit, body
import body as B

HPAL = {
    'O': '#1c1a28', '1': '#33344a', '2': '#4c4e68', '3': '#686c8a',   # fedora
    'q': '#3e2c26', 'x': '#9c8c7a', 'y': '#cbbca6', 'z': '#e8dcc6', 'Z': '#fffaf0',   # bone mask
    'r': '#a01a22', 'R': '#ff3a3a', 'g': '#ffd0c0',   # goggle
    'h': '#5a1a22', 'H': '#8a2a30', 'B': '#c8a040', 'j': '#7a6a5a',   # hat band, brass rim, stitching
    'k': '#3e1a16', 'a': '#9a5240', 'b': '#c47658', 'c': '#e6a47e', 'd': '#f8c8a2',   # skin (no mask)
    'm': '#4a1418', 'w': '#f6f2ee', 't': '#c8e8ff', 'S': '#8ad0ff',    # mouth, white, tear/sweat
}
MASK = [
    # 0123456789012345
    ".....OOOOO......",   # 0
    "....O2O321O.....",   # 1 the pinched crown
    "...OhHHhhhhO....",   # 2 the hat band
    ".OOO1222221OOOO.",   # 3 brim
    "OO1111111111111O",   # 4
    ".OOqqqqqqqqqqOO.",   # 5
    "..qyjzZZZzjq....",   # 6 stitches where the mask is laced
    ".qyzzBqqqBzzq...",   # 7 the brass goggle rim
    ".qxyzqrRgqzzZq..",   # 8 goggle
    ".qxyzqrrrqzZZzq.",   # 9 beak starts
    ".qxyyzqBqzqZqZzq",   # 10 breathing holes in the beak
    ".qxjyyzzzzyjyyqq",   # 11
    "..qxxyyyyyqqqq..",   # 12
    "...qqxxyyq......",   # 13
    ".....qqqq.......",   # 14
]
MNX, MNY = 7, 14
MVAR = {
    'base': {},
    'shock': {7: ".qyzzqqqqqzzq...", 8: ".qxyqRRRgRqzZq..", 9: ".qxyqRRRRRqZZzq."},
    'hit': {8: ".qxyzqRRRqzzZq..", 9: ".qxyzqRRRqzZZzq."},
}
# no mask: the bald thug under it, screaming (deaths) or terrified (panic)
FACE = [
    # 0123456789012345
    "................",
    "................",
    "................",
    "................",
    "......kkkkk.....",   # 4
    "....kkcdddcck...",   # 5
    "...kccddddccbk..",   # 6
    "...kbcddcccccbk.",   # 7
    "..kbcccwkcwkcbk.",   # 8 eyes popping
    "..kabccwwcwwcbbk",   # 9
    "..kabbccccccbbk.",   # 10 nose
    "...kabcmmmmmbk..",   # 11 mouth
    "...kabbmwwmbbk..",   # 12
    "....kkabmmbak...",   # 13
    "......kkkkk.....",   # 14
]


def mhead(var):
    rows = list(MASK)
    for k, v in MVAR.get(var, {}).items():
        rows[k] = v
    return rows


def rot_ccw(rows, ax, ay):
    w = max(len(r) for r in rows); rows = [r.ljust(w, '.') for r in rows]; h = len(rows)
    out = [''.join(rows[y][w - 1 - x] for y in range(h)) for x in range(w)]
    return out, ay, w - 1 - ax


def head_fn(scale_hat=0):
    def f(S, x, y, var, rot):
        if var == 'none':
            return
        rows = FACE if var == 'face' else mhead(var)
        ax, ay = MNX, MNY
        q = int(round(-rot / 90.0)) % 4          # quarter turns counter-clockwise (falling back = -rot)
        for _ in range(q):
            rows, ax, ay = rot_ccw(rows, ax, ay)
        S.stamp(int(round(x - ax)), int(round(y - ay)), rows, dict(HPAL), group=900)
        if var == 'shock':      # sweat drops flying off
            for (dx, dy) in ((-3, -14), (10, -15), (12, -11)):
                S.px(x + dx, y + dy, '#cfeeff'); S.px(x + dx, y + dy + 1, '#7ec8f0')
    return f


GRUNT = Kit('#5a6884', '#46526c', '#363a4c', '#4a3226', '#2a262c', head=head_fn(), lining='#6a1a24', gear=('pouches',))
BRUTE = Kit('#6a5a78', '#544662', '#3a364c', '#3e2a22', '#2a262c', head=head_fn(), wide=1.45, torso=10.2, thigh=6.2, gear=('bandolier',))
JACK = Kit('#7a3a40', '#5e2a32', '#2e3044', '#3a2a22', '#2a262c', head=head_fn(), skirt=3.0, gear=('scarf',))
THROWER = Kit('#5c6a5a', '#4a5648', '#363a4c', '#4a3226', '#2a262c', head=head_fn(), gear=('satchel',))

KITS = {'grunt': GRUNT, 'brute': BRUTE, 'jack': JACK, 'thrower': THROWER}
GUN = {'grunt': 'tommy', 'brute': 'shotgun', 'jack': 'knife', 'thrower': 'bottle'}


def walk_legs(i, n=8, amp=1.0):
    p = i / n * math.tau
    a = math.sin(p) * 26 * amp
    return dict(near=(a, 14 + max(0, -math.cos(p)) * 30 * amp, 0), far=(-a, 14 + max(0, math.cos(p)) * 30 * amp, 0),
                air=abs(math.sin(p)) * 1.2, phase=p)


def run_legs(i, n=6):
    p = i / n * math.tau
    a = math.sin(p) * 44
    return dict(near=(a, 20 + max(0, -math.cos(p)) * 70, 10), far=(-a, 20 + max(0, math.cos(p)) * 70, 10),
                air=abs(math.sin(p)) * 2.5, phase=p, wind=0.8, lean=16)


def poses(kind):
    g = GUN[kind]
    hold = dict(nh=(4, 7), wpn=(g, 10), fh=(8, 6), fb=-1)          # gun at the hip, ready
    aim = dict(nh=(9, 3), wpn=(g, 0), fh=(12, 4))
    if kind == 'brute':
        hold = dict(nh=(5, 6), wpn=(g, 8), fh=(11, 6)); aim = dict(nh=(8, 3), wpn=(g, 0), fh=(14, 3))
    if kind == 'jack':
        hold = dict(nh=(6, 5), wpn=(g, -30), fh=(-2, 8)); aim = dict(nh=(10, -2), wpn=(g, -60), fh=(-3, 7))
    if kind == 'thrower':
        hold = dict(nh=(3, 8), wpn=(g, -80), fh=(6, 7)); aim = dict(nh=(-6, -9), wpn=(g, -150), fh=(9, 2))
    P = {}
    stand = dict(near=(14, 14, 0), far=(-12, 10, 0))
    for i in range(6):        # idle: breathing, the gun shifting
        b = [0, 0, 1, 1, 1, 0][i]
        P['idle%d' % i] = dict(stand, **hold, hd=(0, b), lean=6 + b, phase=i)
    # idle fidget: pushing the mask up / scratching (6 frames) — grunt only uses it
    for i in range(6):
        P['fidget%d' % i] = dict(stand, nh=(6 + [0, 2, 4, 4, 2, 0][i], -2 - [0, 4, 7, 7, 4, 0][i]), wpn=('none', 0), fh=(4, 8),
                                fw=(g, 70), head='base', lean=4)
    for i in range(8):
        P['walk%d' % i] = dict(walk_legs(i), **hold, lean=8)
    P['aim0'] = dict(stand, **aim, lean=8)
    P['aim1'] = dict(stand, **aim, lean=4, hd=(0, 1))
    # firing (こあ2 2026-12-14 メタスラの雑兵を参考に「撃つ時などダイナミックに体を動かしている」): the kick throws the arms
    # back and the muzzle up, the torso rocks back, the head snaps back, the knees brace wide; then it recovers and
    # overshoots forward before settling. 4 frames, restarted on every shot of a burst.
    wa = aim['wpn'][1]
    brace = dict(near=(28, 44, 0), far=(-22, 22, 0))
    KICK = [(-5.5, -2.5, -30, -11, (-2, 0), brace), (-4.0, -1.5, -16, -5, (-1, 0), brace),
            (-1.5, 0.0, -5, 2, (0, 0), stand), (0.5, 0.5, 1, 8, (0, 1), stand)]
    for i, (dx_, dy_, da, ln, hd_, legs) in enumerate(KICK):
        a = dict(aim)
        a['nh'] = (aim['nh'][0] + dx_, aim['nh'][1] + dy_)
        a['fh'] = (aim['fh'][0] + dx_, aim['fh'][1] + dy_ * 0.6)
        a['wpn'] = (aim['wpn'][0], wa + da)
        P['fire%d' % i] = dict(legs, **a, lean=ln, hd=hd_)
    crouch = dict(near=(80, 140, 0), far=(-4, 128, 0))
    for i, (dx_, dy_, da, ln, hd_, legs) in enumerate(KICK):
        P['cfire%d' % i] = dict(crouch, nh=(aim['nh'][0] + dx_, aim['nh'][1] + dy_ * 0.6), wpn=(aim['wpn'][0], wa + da * 0.8),
                                fh=(aim['fh'][0] + dx_, aim['fh'][1]), lean=10 + ln * 0.6, hd=hd_)
    # the double-take: jumps, arms up, goggles wide, sweat
    P['shock0'] = dict(near=(30, 60, 20), far=(-20, 50, 30), nh=(2, -12), wpn=(g, -100), fh=(-4, -11), head='shock', air=5, lean=-8, nb=1, fb=1)
    P['shock1'] = dict(near=(10, 20, 0), far=(-14, 14, 0), nh=(3, -10), wpn=(g, -90), fh=(-3, -9), head='shock', lean=-6, nb=1, fb=1)
    # panic: running off, arms flailing, mask gone
    for i in range(6):
        fl = math.sin(i / 6 * math.tau)
        P['panic%d' % i] = dict(run_legs(i), nh=(4 + fl * 4, -9 - fl * 2), wpn=('none', 0), fh=(-6 - fl * 3, -8 + fl * 2), head='shock', nb=1, fb=1)
    # death A — shot and flung back: hit, airborne spin, crash, bounce, lie, twitch
    seq = [(-20, 'hit', 0, (30, 30, 10), (-10, 40, 20), (-4, -8), (-8, -6)),
           (-40, 'face', 10, (50, 60, 30), (10, 80, 40), (-8, -10), (-10, -4)),
           (-75, 'face', 16, (70, 40, 20), (40, 70, 40), (-10, -8), (-12, -2)),
           (-110, 'face', 14, (80, 20, 10), (60, 40, 20), (-6, -12), (-12, -6)),
           (-90, 'face', 6, (90, 30, 0), (70, 50, 20), (-4, -10), (-10, -8)),
           (-90, 'face', 0, (90, 10, 0), (80, 30, 20), (-2, -8), (-8, -9)),
           (-90, 'face', 2, (100, 40, 0), (80, 60, 20), (-4, -10), (-10, -8)),
           (-90, 'face', 0, (90, 10, 0), (80, 30, 10), (2, -6), (-6, -9)),
           (-90, 'face', 0, (95, 20, 30), (80, 30, 10), (2, -6), (-6, -9)),
           (-90, 'face', 0, (90, 10, 0), (80, 30, 10), (2, -6), (-6, -9))]
    for i, (rot, hv, air, nr, fr, nh, fh) in enumerate(seq):
        P['die%d' % i] = dict(near=nr, far=fr, rot=rot, head=hv, air=air, nh=nh, wpn=('none', 0), fh=fh, nb=1, fb=1, lean=0, wind=0.5)

    # ---- what they do before they see Rook (the style doc's "soldiers with a life": every idle group is busy) ----
    wide = dict(near=(18, 18, 0), far=(-16, 12, 0))
    for i in range(6):        # warming the hands over a burning drum: lean in, rub, the gun slung on the back
        r = [0, 1, 0, -1, 0, 1][i]
        P['warm%d' % i] = dict(wide, nh=(11 + r, 7), wpn=('none', 0), fh=(14 - r, 6 + (i & 1)),
                               lean=16 + (i & 1), hd=(0, i & 1), phase=i)
    for i in range(6):        # laughing at a joke: head thrown back, a hand on the belly, the other slapping the knee
        sh_ = [0, 1, 0, 1, 0, 1][i]
        P['laugh%d' % i] = dict(stand, nh=(3, 8 + sh_), wpn=('none', 0), fh=(8, 12 - sh_ * 3), fw=(g, 80) if g != 'bottle' else None,
                                lean=-8 + sh_ * 3, hd=(-1, -1 + sh_), phase=i)
    for i in range(8):        # shooting dice, crouched: shake, shake, throw, look
        hx_ = [8, 9, 8, 9, 14, 15, 13, 10][i]; hy_ = [2, 0, 2, 0, 8, 9, 9, 7][i]
        P['dice%d' % i] = dict(near=(80, 140, 0), far=(-4, 128, 0), nh=(hx_, hy_), wpn=('none', 0), fh=(6, 7),
                               fw=(g, 60) if g != 'bottle' else None, lean=22 + (2 if i >= 4 else 0), hd=(1 if i >= 4 else 0, 1 if i >= 4 else 0))
    for i in range(6):        # talking with his hands: the free hand points, waves, shrugs
        nh_ = [(12, -2), (13, -4), (10, 0), (8, -6), (6, -8), (10, -3)][i]
        P['talk%d' % i] = dict(stand, nh=nh_, wpn=('none', 0), fh=(5, 9), fw=(g, 70) if g != 'bottle' else None,
                               lean=4 + (i % 3), hd=(0, i & 1), phase=i)
    # death B — gut-shot: doubles over, the knees go, falls on his face, a last twitch
    seq2 = [(0, 28, 'hit', (14, 24, 0), (-10, 20, 0), (3, 7), (2, 8)),
            (0, 34, 'hit', (40, 80, 0), (-4, 90, 0), (4, 8), (3, 9)),
            (0, 40, 'face', (70, 120, 0), (10, 140, 30), (6, 10), (2, 10)),
            (30, 20, 'face', (70, 110, 0), (10, 130, 30), (8, 6), (4, 8)),
            (60, 10, 'face', (50, 80, 0), (10, 100, 30), (10, 2), (6, 4)),
            (90, 0, 'face', (20, 30, 20), (0, 40, 30), (12, 0), (8, 2)),
            (90, 0, 'face', (20, 20, 30), (0, 30, 40), (12, 0), (8, 2)),
            (90, 0, 'face', (24, 40, 10), (-4, 30, 40), (12, 0), (8, 2))]
    for i, (rot, ln, hv, nr, fr, nh, fh) in enumerate(seq2):
        P['crum%d' % i] = dict(near=nr, far=fr, rot=rot, head=hv, nh=nh, wpn=('none', 0), fh=fh, nb=-1, fb=-1, lean=ln, wind=0.2)
    # death C — blown up: spread-eagled and cartwheeling through the air (the game moves him on an arc)
    for i in range(4):
        P['fly%d' % i] = dict(near=(34, 20, 10), far=(-30, 30, 20), nh=(-6, -12), wpn=('none', 0), fh=(9, -12), head='face',
                              rot=[-20, -110, -200, -290][i], nb=1, fb=1, lean=0, wind=0.7)
    return P


CHAR_PAL = ['#141018', '#2a1a1a', '#3a2622', '#5a3a2a']


def charred(im, k):
    """the burnt version: everything to soot, the goggles still glowing (death B)"""
    import numpy as np
    from PIL import Image
    a = np.array(im).astype(np.int32)
    op = a[..., 3] > 0
    lum = (a[..., 0] * 3 + a[..., 1] * 5 + a[..., 2] * 2) // 10
    red = (a[..., 0] > 200) & (a[..., 1] < 90)
    out = a.copy()
    lv = np.clip(lum // 64, 0, 3)
    pal = np.array([[int(c[1:3], 16), int(c[3:5], 16), int(c[5:7], 16)] for c in CHAR_PAL])
    out[..., :3] = pal[lv]
    out[red & op, :3] = (255, 120, 40)
    if k > 0:   # crumbling: drop pixels from the top down
        h = a.shape[0]; ys = np.nonzero(op.any(1))[0]
        if len(ys):
            cut = ys.min() + (ys.max() - ys.min()) * k // 4
            rng = np.random.default_rng(k)
            gone = (np.arange(h)[:, None] < cut) & (rng.random(op.shape) < 0.85)
            out[gone, 3] = 0
    out[~op, 3] = 0
    return Image.fromarray(out.astype(np.uint8), 'RGBA')


def build(add, meta, OX=44, OY=82):
    for kind, kit in KITS.items():
        P = poses(kind)
        names = list(P)
        if kind != 'grunt':
            names = [n for n in names if not n.startswith('fidget')]
        if kind == 'jack':
            names = [n for n in names if not n.startswith('cfire')]
        if kind not in ('grunt', 'brute'):     # only the street gang stands about in groups
            names = [n for n in names if not n.startswith(('warm', 'laugh', 'dice', 'talk'))]
        for n in names:
            im, mz = body(kit, P[n])
            key = 'e.%s.%s' % (kind, n)
            add(key, im, OX, OY)
            if mz:
                meta[key] = {'mz': [round(mz[0] - OX), round(mz[1] - OY)]}
        # charred flight (from die1/die2 poses) and the crumble
        for i, src in enumerate(('die1', 'die3', 'die5', 'die5', 'die5', 'die5')):
            im, _ = body(kit, P[src])
            add('e.%s.burn%d' % (kind, i), charred(im, max(0, i - 2)), OX, OY)
        if kind == 'jack':
            for i in range(6):
                im, mz = body(kit, dict(run_legs(i), nh=(9, -1), wpn=('knife', -10), fh=(-6, 6)))
                add('e.jack.run%d' % i, im, OX, OY)
            im, _ = body(kit, dict(near=(70, 100, 20), far=(-50, 30, 30), nh=(10, -4), wpn=('knife', -20), fh=(-8, -2), air=10, wind=0.6, lean=20))
            add('e.jack.leap0', im, OX, OY)
            im, _ = body(kit, dict(near=(40, 30, 10), far=(-30, 60, 30), nh=(12, 2), wpn=('knife', 20), fh=(-8, -6), air=6, wind=0.4, lean=24))
            add('e.jack.leap1', im, OX, OY)
