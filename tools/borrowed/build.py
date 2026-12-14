"""BORROWED TIME — builds the game's art: python3 tools/borrowed/build.py
Writes bitbox/games/borrowed/art/*.png (sprite sheets and the parallax layers) and bitbox/games/borrowed/art.js
(window.BorrowedArt: the sheets, every frame's rectangle and anchor, and the rig points the game needs: Rook's hip
on each leg frame; the muzzle, far shoulder and scarf knot on each upper frame; the muzzle on each far-arm frame).
Bump the ?v= of art.js in bitbox/js/games.js and AV in game.js after a rebuild. Spec: claude/bitbox-borrowed-spec.md §Art."""
import json, os, sys
sys.path.insert(0, os.path.dirname(__file__))
from PIL import Image
from kit import Atlas, flipx
import rook
import heads, enemies, fx, boss, bg, stage1, ui, amb, props, debris, fire
import hand
from kit import trim

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
OUT = os.path.join(ROOT, 'bitbox', 'games', 'borrowed', 'art')
os.makedirs(OUT, exist_ok=True)
ONLY = set(sys.argv[1:])
meta = {}
sheets = {}
allf = {}


# frames redrawn by hand in the dot editor (tools/borrowed/hand/, hand.py) stand in for the generated ones
HAND, HAND_USED, HAND_STALE = hand.overrides(), set(), []
_atlas_add = Atlas.add


def _add_hand(self, key, im, ax, ay):
    h = HAND.get(key)
    if not h:
        return _atlas_add(self, key, im, ax, ay)
    t, x0, y0 = trim(im)
    g = {'w': t.width, 'h': t.height, 'ax': round(ax - x0), 'ay': round(ay - y0), 'hash': hand.phash(t)}
    e = h[3]
    if not e.get('gen'):
        e['gen'] = g
    elif any(e['gen'].get(k) != g[k] for k in g):
        HAND_STALE.append(key)
    HAND_USED.add(key)
    return _atlas_add(self, key, h[0], h[1], h[2])


Atlas.add = _add_hand


def rel(p, o):
    return [round(p[0] - o[0]), round(p[1] - o[1])]


def sheet(atlas, name):
    sh, frames = atlas.build()
    sh.save(os.path.join(OUT, name + '.png'))
    sheets[name] = name + '.png'
    allf.update({k: [name] + v for k, v in frames.items()})


# ---------------- Rook ----------------
RECOIL = {0: 0, 1: -14, 2: -6}
RECOIL_RUN = {0: 0, 1: -6, 2: -2}                 # on the run the stride carries him: a smaller kick (こあ2 12-14「歩きながら打つと嘘っぽい」)                     # the torso thrown back by the shot, then recovering
CLOTH_WIND = (-0.4, 0.0, 0.25, 0.5, 0.75, 1.0)   # game.js CLOTH_W must match
CLOTH_LIFT = (0.0, 0.5, 1.0)


def build_rook():
    A = Atlas('rook', 1024)
    for k, fr in rook.LOWER.items():
        S, hip = rook.lower(fr)
        A.add('r.lo.' + k, S.img(), rook.OX, rook.OY)
        meta['r.lo.' + k] = {'hip': rel(hip, (rook.OX, rook.OY))}
        if not fr.get('crouch'):
            meta['r.lo.' + k]['ct'] = 1          # the coat's back panel is the r.ct layer

    def up(key, **kw):
        S, hip, mz, shf, knot = rook.upper(**kw)
        A.add(key, S.img(), round(hip[0]), round(hip[1]))
        meta[key] = {'mz': rel(mz, hip), 'sh': rel(shf, hip), 'kn': rel(knot, hip), 'hd': rel(S.head, (round(hip[0]), round(hip[1])))}
        if S.tilt:
            meta[key]['ht'] = S.tilt              # the head is turned: the hair layer r.hr.*.<ht> turns with it

    def fv(f):        # the jaw clenches on every shot (こあ2 2026-12-14 "表情作るのに専念")
        return 'grit' if f else 'base'

    for aim in ('f', 'u', 'd', 'fu', 'fd'):
        base = {'f': 16, 'u': 2, 'd': 18, 'fu': 8, 'fd': 18}[aim]
        for pose, dl in (('s', 0), ('r', 13)) if aim != 'fd' else (('s', 0),):   # fd only in the air (pose s)
            for f in range(3):
                up('r.up.%s.%s.%d' % (aim, pose, f), aim=aim, fire=f, lean=base + dl + (RECOIL_RUN if pose == 'r' else RECOIL)[f], t=f, var=fv(f), kick_k=0.45 if pose == 'r' else 1.0)
    for f in range(3):
        up('r.up.f.c.%d' % f, aim='f', fire=f, lean=16 + RECOIL[f], crouch=True, var=fv(f))
    up('r.up.f.s.0.b', aim='f', var='blink', lean=16)
    up('r.up.f.s.0.br', aim='f', breathe=1, lean=17, t=3)
    up('r.up.f.s.0.g', aim='f', var='grit', lean=17)                  # the last seconds: jaw set
    up('r.up.f.s.0.gb', aim='f', var='grit', breathe=1, lean=18, t=3)
    up('r.up.slide', aim='f', lean=-12)
    for f in (1, 2):
        up('r.up.slide.%d' % f, aim='f', fire=f, lean=-10, var='grit')
    up('r.up.heart', aim='heart', var='grit')
    up('r.up.heartd', aim='heart', var='hurt', glow=0.2)
    for k in range(2):
        up('r.up.wind%d' % k, aim='wind', t=k, var=('grit', 'shout')[k])
    up('r.up.fling', aim='fling', var='hurt', lean=-18)
    up('r.up.low', aim='low', var='smirk')
    for di in range(8):
        for f in range(2):
            S, sh, mz = rook.farm(di, f)
            key = 'r.fa.%d.%d' % (di, f)
            A.add(key, S.img(), round(sh[0]), round(sh[1]))
            meta[key] = {'mz': rel(mz, sh)}
    import math
    # cloth and hair swung by the game's springs (こあ2 2026-12-14 "もっと髪が動く感じ"・"服も物理的に自然な揺れ"):
    # the scarf and the coat's back panel by wind level × lift × 6 phases of the ripple, the spikes by rake × lift × flutter
    for wi, wind in enumerate(CLOTH_WIND):
        for li, lift in enumerate(CLOTH_LIFT):
            for i in range(6):
                S, k0 = rook.scarf_tail(i * math.tau / 6, wind, lift)
                A.add('r.sc.%d.%d.%d' % (wi, li, i), S.img(), round(k0[0]), round(k0[1]))
                S, hp = rook.coat_back(wind * 0.95, i * math.tau / 6, lift)
                A.add('r.ct.%d.%d.%d' % (wi, li, i), S.img(), round(hp[0]), round(hp[1]))
    for s in heads.HAIR_S:
        for v in heads.HAIR_V:
            for f in heads.HAIR_F:
                for t in heads.TILT:
                    im, an = rook.hair_layer(s, v, f, t)
                    A.add('r.hr.%d.%d.%d' % (s, v, f) + ('.%d' % t if t else ''), im, an[0], an[1])
    sheet(A, 'rook')




def build_chr():
    A = Atlas('chr', 1024)
    enemies.build(A.add, meta)
    sheet(A, 'chr')


def build_fx():
    A = Atlas('fx', 512)
    for name, size, n, seed in (('xb', 64, 20, 3), ('xm', 40, 14, 7), ('xs', 24, 10, 11)):
        for i, im in enumerate(fx.explosion(size, n, seed)):
            A.add('x.%s.%d' % (name, i), im, size // 2, round(size * 0.62))
    for k in range(3):
        im = fx.flash(10, k); A.add('f.flash.%d' % k, im, 0, im.height // 2)
    for b in ('rook', 'enemy', 'pellet', 'bottle', 'heavy', 'rocket'):
        im = fx.bullet(b); A.add('f.b.' + b, im, im.width // 2, im.height // 2)
    for k in range(4):
        for nm, fn in (('spark', fx.spark), ('casing', fx.casing)):
            im = fn(k); A.add('f.%s.%d' % (nm, k), im, im.width // 2, im.height // 2)
        im = fx.puff(k); A.add('f.puff.%d' % k, im, im.width // 2, im.height // 2)
        im = fx.puff(k, fx.DUST, 12); A.add('f.dust.%d' % k, im, im.width // 2, im.height - 2)
    for d in fx.DEB:
        for k in range(4):
            im = fx.debris(d, k * 2); A.add('f.deb.%s.%d' % (d, k), im, 6, 6)
    for k in range(6):
        im = fx.flame(k); A.add('f.flame.%d' % k, im, im.width // 2, im.height - 1)
        im = fx.watch(k); A.add('f.watch.%d' % k, im, im.width // 2, im.height // 2)
    for k in range(2):
        im = fx.laser(k); A.add('f.laser.%d' % k, im, im.width // 2, im.height // 2)
    sheet(A, 'fx')
    D = Atlas('deb', 512)                 # the tumbling debris (debris.py)
    meta['deb'] = debris.build(D.add)
    sheet(D, 'deb')
    F = Atlas('fire', 1024)               # flames, smoke, the burning car's heat, scorch marks (fire.py)
    fire.build(F.add, props.car(2), props.CAR_W, props.CAR_H)
    sheet(F, 'fire')


def build_boss():
    A = Atlas('boss', 1024)
    boss.build(A.add, meta)
    boss.build_mid(A.add, meta)
    ui.build(A.add, meta)
    sheet(A, 'boss')


def build_stage():
    near, rig = stage1.compose()
    near.save(os.path.join(OUT, 'st1near.png'))
    bg.sky().save(os.path.join(OUT, 'st1sky.png'))
    bg.far().save(os.path.join(OUT, 'st1far.png'))
    bg.mid().save(os.path.join(OUT, 'st1mid.png'))
    for n in ('near', 'sky', 'far', 'mid'):
        sheets['st1' + n] = 'st1%s.png' % n
    meta['st1'] = rig
    A = Atlas('st1', 1024)
    for st in range(3):
        A.add('p.car.%d' % st, props.car(st), props.CAR_W // 2, props.CAR_H - 1)
    for d in range(2):
        A.add('p.can.%d' % d, props.trashcan(d), 9, 21)
    A.add('p.hydrant', props.hydrant(), 7, 17)
    A.add('p.barrel', props.barrel(True), 9, 23)
    A.add('p.crate', props.crate(), 12, 19)
    A.add('p.dumpster', props.dumpster(), 28, 33)
    A.add('p.news', props.newsstand(), 17, 31)
    A.add('p.booth', props.phonebooth(), 13, 55)
    for kind in bg.NEON:
        for on in (0, 1):
            A.add('p.neon.%s.%d' % (kind, on), bg.neon(kind, on), 0, 0)
    for k in range(2):
        A.add('p.train.%d' % k, bg.el_car(k), 0, 63)
    A.add('p.fence', bg.fence(), 0, 56)
    amb.build(A.add, meta)
    sheet(A, 'st1')


ALL = {'rook': build_rook, 'chr': build_chr, 'fx': build_fx, 'boss': build_boss, 'st1': build_stage}
for name, fn in ALL.items():
    if not ONLY or name in ONLY:
        fn()

js = ('/* BORROWED TIME — generated by tools/borrowed/build.py (do not edit by hand). frames: key → [sheet, x, y, w, h, '
      'anchor x, anchor y]; meta: rig points relative to the anchor. */\n'
      'window.BorrowedArt = ' + json.dumps({'sheets': sheets, 'frames': allf, 'meta': meta}, separators=(',', ':')) + ';\n')
open(os.path.join(ROOT, 'bitbox', 'games', 'borrowed', 'art.js'), 'w').write(js)
tot = sum(os.path.getsize(os.path.join(OUT, f)) for f in os.listdir(OUT))
print('frames', len(allf), 'png bytes', tot, 'art.js', len(js))
if HAND:
    m = hand.load()
    for k, h in HAND.items():
        if k in m and not m[k].get('gen') and h[3].get('gen'):
            m[k]['gen'] = h[3]['gen']
    hand.save(m)
    print('hand-drawn frames used:', len(HAND_USED), '/', len(HAND))
    for k in sorted(set(HAND) - HAND_USED):
        if not ONLY:
            print('  ! no such frame any more (hand.py drop %s):' % k, k)
    for k in HAND_STALE:
        print('  ! the generator has changed this frame since it was hand-drawn (the hand-drawn one is kept):', k)
