"""ZERO LINE — builds the game's art: python3 tools/zeroline/build.py
Writes bitbox/games/zeroline/art/*.png (sprite sheets and the parallax layers) and bitbox/games/zeroline/art.js
(window.ZerolineArt: the sheets, every frame's rectangle and anchor, and the rig points the game needs: Naira's hip on
each leg frame, the muzzle on each arm frame). Bump the ?v= of art.js in bitbox/js/games.js and AV in game.js after a
rebuild.
Every figure that can stand on the ceiling is drawn twice: as it is, and lit from below and turned upside down (key
+ '^'), so on the ceiling the light still comes from above."""
import json, os, sys
sys.path.insert(0, os.path.dirname(__file__))
from PIL import Image
import numpy as np
import naira as N, enemies as E, fx, bg, ui, boss
from pix import Atlas

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
OUT = os.path.join(ROOT, 'bitbox', 'games', 'zeroline', 'art')
os.makedirs(OUT, exist_ok=True)
meta = {}
UP = (-1, 1)   # light from below (before the upside-down turn)


def flipv(im):
    return im.transpose(Image.FLIP_TOP_BOTTOM)


def both(A, key, make, ax, ay, rig=None):
    """add a figure frame and its ceiling twin; make(light) → (Image, rig dict of points relative to the anchor)"""
    im, pts = make(None)
    A.add(key, im, ax, ay)
    if pts:
        meta[key] = pts
    im2, pts2 = make(UP)
    h = im2.height
    A.add(key + '^', flipv(im2), ax, h - ay)
    if pts2:
        meta[key + '^'] = {k: [v[0], -v[1]] for k, v in pts2.items()}


def char(im, k):
    """charred by a blast: everything goes to soot (a little lighter at the lit edge), embers glowing in it; the eyes
    stay as two white dots for the gag (claude/bitbox-rungun-style.md §4: 黒焦げ)"""
    a = np.array(im).astype(np.int32)
    lum = (a[..., 0] * 3 + a[..., 1] * 6 + a[..., 2]) // 10
    op = a[..., 3] > 0
    out = a.copy()
    v = 18 + lum * 26 // 100
    out[..., 0] = v + 4; out[..., 1] = v; out[..., 2] = v - 2
    rng = np.random.RandomState(7 + k)
    emb = op & (rng.rand(*lum.shape) < (0.05 if k < 4 else 0.02))
    out[emb] = (255, 120 + 40 * (k % 2), 30, 255)
    # the eye: the darkest-in-face pixel cluster sits where the head's eye is; mark white where the original was skin-dark
    eye = op & (a[..., 0] < 40) & (a[..., 1] < 30) & (np.arange(a.shape[0])[:, None] < im.height - 30)
    out[eye] = (24, 18, 16, 255)
    out[..., 3] = a[..., 3]
    return Image.fromarray(np.clip(out, 0, 255).astype(np.uint8), 'RGBA')


A = Atlas('chr', 512, ink_prefixes=('n.', 'g.', 'b.', 'c.'))
# ---------------- Naira ----------------
for k, fr in N.LOWER.items():
    def mk(light, fr=fr):
        L, hip = N.lower(fr, light=light)
        return L.img(), {'hip': [round(hip[0] - N.OX), round(hip[1] - N.OY)]}
    both(A, 'n.lo.' + k, mk, N.OX, N.OY)

for w in ('pistol', 'H', 'S', 'L'):
    for aim in ('f', 'u', 'd', 'fu', 'fd'):
        for f in range(3 if w == 'pistol' else 3):
            for var in (('base', 'blink') if (aim == 'f' and f == 0) else ('base',)):
                key = 'n.up.%s.%s.%d%s' % (w, aim, f, '' if var == 'base' else '.b')
                res = {}

                def mk(light, w=w, aim=aim, f=f, var=var):
                    L, hip, mz, ang = N.upper(w, aim, fire=f, var=var, light=light)
                    res['hip'] = hip
                    return L.img(), {'mz': [round(mz[0] - hip[0]), round(mz[1] - hip[1])]}
                im, pts = mk(None)
                hip = res['hip']
                A.add(key, im, round(hip[0]), round(hip[1])); meta[key] = pts
                im2, pts2 = mk(UP)
                A.add(key + '^', flipv(im2), round(hip[0]), im2.height - round(hip[1]))
                meta[key + '^'] = {'mz': [pts2['mz'][0], -pts2['mz'][1]]}
for kind, n in (('knife', 3), ('throw', 2), ('bored', 6), ('turn', 2)):
    for k in range(n):
        key = 'n.up.%s.%d' % (kind, k)
        L, hip, mz, ang = N.upper(kind, 'f', fire=k)
        A.add(key, L.img(), round(hip[0]), round(hip[1])); meta[key] = {'mz': [round(mz[0] - hip[0]), round(mz[1] - hip[1])]}
        L2, hip2, mz2, _ = N.upper(kind, 'f', fire=k, light=UP)
        A.add(key + '^', flipv(L2.img()), round(hip2[0]), L2.h - round(hip2[1])); meta[key + '^'] = {'mz': [round(mz2[0] - hip2[0]), -round(mz2[1] - hip2[1])]}
for k in range(8):
    both(A, 'n.flip%d' % k, lambda light, k=k: (N.body_pose('flip', k, light=light).img(), None), N.OX, N.OY)
for k in ('hurt', 'die0', 'die1', 'die2', 'die3'):
    both(A, 'n.' + k, lambda light, k=k: (N.body_pose(k, light=light).img(), None), N.OX, N.OY)
for k in (0, 1):
    both(A, 'n.win%d' % k, lambda light, k=k: (N.body_pose('win', k, light=light).img(), None), N.OX, N.OY)
hl = N.Layer(24, 24); N.head(hl, 11, 21, 'grin'); A.add('n.icon', hl.finish().img(), 11, 11)

# ---------------- the gang, the crew, drones ----------------
for p, n in E.GFRAMES.items():
    for k in range(n):
        def mk(light, p=p, k=k):
            L, mz = E.goon(p, k, light=light)
            im = L.img()
            if p == 'burn':
                im = char(im, k)
            return im, ({'mz': [round(mz[0] - N.OX), round(mz[1] - N.OY)]} if mz else None)
        both(A, 'g.%s%d' % (p, k), mk, N.OX, N.OY)
for p, n in (('idle', 2), ('walk', 8), ('fire', 2), ('hit', 1)):
    for k in range(n):
        def mk(light, p=p, k=k):
            L, mz = E.bruiser(p, k, light=light)
            return L.img(), {'mz': [round(mz[0] - N.OX), round(mz[1] - N.OY)]}
        both(A, 'b.%s%d' % (p, k), mk, N.OX, N.OY)
for p, n in (('tied', 2), ('salute', 1), ('cheer', 2), ('give', 1), ('run', 8)):
    for k in range(n):
        both(A, 'c.%s%d' % (p, k), lambda light, p=p, k=k: (E.crew(p, k, light=light).img(), None), N.OX, N.OY)
for k in range(4):
    A.add('d.%d' % k, E.drone(k).img(), 17, 12)
A.add('d.fire', E.drone(0, True).img(), 17, 12)

# ---------------- effects ----------------
for size, frames, seed, nm in ((56, 18, 2, 'boom'), (34, 12, 5, 'pop'), (80, 22, 9, 'huge')):
    for i, im in enumerate(fx.explosion(size, frames, seed)):
        A.add('x.%s%d' % (nm, i), im, size // 2, int(size * 0.62))
for k in (0, 1):
    for s in (6, 10):
        A.add('x.flash%d.%d' % (s, k), fx.flash(s, k), 0, s // 2)
        A.add('x.cflash%d.%d' % (s, k), fx.flash_c(s, k), 0, s // 2)
for b in ('bolt', 'rail', 'pellet', 'beam', 'ebolt', 'nade', 'rivet', 'mine'):
    im = fx.bullet(b); A.add('x.b.' + b, im, im.width // 2, im.height // 2)
for k in range(3):
    A.add('x.spark%d' % k, fx.spark(k), 4, 4)
for d in ('metal', 'shellc', 'cloth'):
    for k in range(4):
        A.add('x.d.%s%d' % (d, k), fx.debris(d, k), 6, 6)
for k in range(4):
    A.add('x.smoke%d' % k, fx.smoke_puff(k), 8, 8)
    A.add('x.dust%d' % k, fx.dust(k), 7, 4)
for c in ('H', 'S', 'L', 'B', 'F'):
    A.add('x.item' + c, fx.pickup(c), 9, 16)
sheet, frames = A.build()
sheet.save(os.path.join(OUT, 'chr.png'))
sheets = {'chr': 'chr.png'}
allf = {k: ['chr'] + v for k, v in frames.items()}

# ---------------- stage 1: tiles and props ----------------
B = Atlas('st1', 1024, ink_prefixes=('crate', 'canister', 'console'))
for i, k in enumerate(('win', 'panel', 'pipe', 'door', 'vent', 'bay', 'locker')):
    B.add('w.' + k, bg.wall(k, i), 0, 0)
for k in range(4):
    B.add('w.fan%d' % k, bg.fan(k), 12, 12)
B.add('cargo', bg.cargo(), 18, 0)
B.add('shuttle', bg.shuttle(), 11, 4)
for k in range(4):
    B.add('fl.in%d' % k, bg.floor_tile('in', k), 0, 0)
    B.add('ce.in%d' % k, bg.ceil_tile('in', k), 0, bg.CEIL)
for k in range(2):
    B.add('fl.out%d' % k, bg.floor_tile('out', k), 0, 0)
    B.add('ce.out%d' % k, bg.ceil_tile('out', k), 0, bg.CEIL)
B.add('edge.fl', bg.edge_tile(False), 0, 0)
B.add('edge.ce', bg.edge_tile(True), 0, 34)
for k, (w, h, kind) in enumerate(((24, 20, 0), (32, 26, 1), (28, 22, 2), (40, 30, 0))):
    im = bg.crate(w, h, kind); B.add('crate%d' % k, im, 0, im.height)
    for st in (1, 2):   # shot up: dented, then split open
        d = bg.damaged(im, st, k); B.add('crate%d.d%d' % (k, st), d, 0, d.height)
    wr = bg.wreck(im, k); B.add('crate%d.w' % k, wr, 3, wr.height)
for name, fn in (('canister', bg.canister), ('console', bg.console), ('sign', bg.sign)):
    im = fn(); B.add(name, im, 0, im.height)
    if name != 'sign':
        d = bg.damaged(im, 1, 9); B.add(name + '.d1', d, 0, d.height)
        if name == 'console':
            d = bg.damaged(im, 2, 9); B.add(name + '.d2', d, 0, d.height)
            wr = bg.wreck(im, 9); B.add(name + '.w', wr, 3, wr.height)
B.add('girder', bg.girder(bg.FLOOR - bg.CEIL), 0, 0)
for k in range(3):
    B.add('cable%d' % k, bg.cable(40 + k * 14, k), 0, 0)
sheet, frames = B.build()
sheet.save(os.path.join(OUT, 'st1.png'))
sheets['st1'] = 'st1.png'
allf.update({k: ['st1'] + v for k, v in frames.items()})

# ---------------- the boss ----------------
C = Atlas('boss', 512, ink_prefixes=('bo.',))
for key, im, ax, ay in boss.frames():
    C.add(key, im, ax, ay)
sheet, frames = C.build()
sheet.save(os.path.join(OUT, 'boss.png'))
sheets['boss'] = 'boss.png'
allf.update({k: ['boss'] + v for k, v in frames.items()})
meta['bo.body'] = boss.boss_meta()

# ---------------- screens ----------------
U = Atlas('ui', 512)
U.add('logo', ui.logo().img(), 130, 46)
sheet, frames = U.build()
sheet.save(os.path.join(OUT, 'ui.png'))
sheets['ui'] = 'ui.png'
allf.update({k: ['ui'] + v for k, v in frames.items()})

# ---------------- parallax layers ----------------
bg.space().save(os.path.join(OUT, 'space1.png'))
bg.far().save(os.path.join(OUT, 'far1.png'))
layers = {'space1': 'space1.png', 'far1': 'far1.png'}

js = ('/* ZERO LINE — generated by tools/zeroline/build.py (do not edit by hand). frames: key → [sheet, x, y, w, h, '
      'anchor x, anchor y]; meta: rig points relative to the anchor. A key ending in ^ is the ceiling twin. */\n'
      'window.ZerolineArt = ' + json.dumps({'sheets': sheets, 'layers': layers, 'frames': allf, 'meta': meta},
                                           separators=(',', ':')) + ';\n')
open(os.path.join(ROOT, 'bitbox', 'games', 'zeroline', 'art.js'), 'w').write(js)
tot = sum(os.path.getsize(os.path.join(OUT, f)) for f in os.listdir(OUT))
print('frames', len(allf), 'png bytes', tot, 'art.js', len(js))
