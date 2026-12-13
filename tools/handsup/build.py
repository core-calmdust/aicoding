"""HANDS UP! — builds the game's art: python3 tools/handsup/build.py
Writes bitbox/games/handsup/art/*.png (sprite sheets and the parallax layers) and bitbox/games/handsup/art.js
(window.HandsupArt: the sheets, every frame's rectangle and anchor, and the rig points the game needs: Nico's hip on
each leg frame, the muzzle on each arm frame). Bump the ?v= of art.js in bitbox/js/games.js after a rebuild."""
import json, os, sys
sys.path.insert(0, os.path.dirname(__file__))
from PIL import Image
import nico, enemies, fx, bg, boss, ui, heads
import bg_more as bgm
import numpy as np
from pix import Atlas, flipx

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
OUT = os.path.join(ROOT, 'bitbox', 'games', 'handsup', 'art')
os.makedirs(OUT, exist_ok=True)
meta = {}

# ---------------- characters: Nico, the guards, effects ----------------
A = Atlas('chr', 512)
for k, fr in nico.LOWER.items():
    L, hip = nico.lower(fr)
    A.add('n.lo.' + k, L.img(), nico.OX, nico.OY)
    meta['n.lo.' + k] = {'hip': [round(hip[0] - nico.OX), round(hip[1] - nico.OY)]}
for w in nico.GUNS:
    for aim in ('f', 'u', 'd'):
        for f in range(3):
            fire = f if w != 'gatling' else 0
            for var in ('base', 'blink') if (aim == 'f' and f == 0) else ('base',):
                L, hip, mz, ang = nico.upper(w, aim, fire=fire, var=var, spin=f)
                key = 'n.up.%s.%s.%d%s' % (w, aim, f, '' if var == 'base' else '.b')
                A.add(key, L.img(), round(hip[0]), round(hip[1]))
                meta[key] = {'mz': [round(mz[0] - hip[0]), round(mz[1] - hip[1])]}
# the scarf flutters: the forward pistol upper with 4 scarf phases is enough for idle/run (the rest reuse 0)
for s in range(4):
    for w in nico.GUNS:
        L, hip, mz, ang = nico.upper(w, 'f', scarf_t=s * 1.57)
        key = 'n.up.%s.f.s%d' % (w, s)
        A.add(key, L.img(), round(hip[0]), round(hip[1]))
        meta[key] = {'mz': [round(mz[0] - hip[0]), round(mz[1] - hip[1])]}
for i, (r, c) in enumerate(((0, 0), (10, 0), (22, 0), (34, 0), (34, 1), (20, 1), (8, 1))):
    L, g = nico.snatch(r, c)
    A.add('n.sn%d' % i, L.img(), nico.OX, nico.OY)
    meta['n.sn%d' % i] = {'hand': [round(g[0] - nico.OX), round(g[1] - nico.OY)]}
for k in ('hurt', 'die0', 'die1', 'die2', 'die3'):
    A.add('n.' + k, nico.body_pose(k).img(), nico.OX, nico.OY)
hl = nico.Layer(24, 24); nico.head(hl, 11, 19, 'grin'); A.add('n.icon', hl.finish().img(), 10, 10)
for k in (0, 1):
    A.add('n.win%d' % k, nico.body_pose('win', k).img(), nico.OX, nico.OY)

for kind in enemies.KINDS:
    for p in enemies.POSES:
        L, mz = enemies.soldier(kind, p, t=1 if p == 'fire' else 0)
        key = 'e.%s.%s' % (kind, p)
        A.add(key, L.img(), nico.OX, nico.OY)
        if mz:
            meta[key] = {'mz': [round(mz[0] - nico.OX), round(mz[1] - nico.OY)]}

for i, im in enumerate(fx.explosion(56, 18, 2)):
    A.add('x.boom%d' % i, im, 28, 36)
for i, im in enumerate(fx.explosion(30, 11, 5)):
    A.add('x.pop%d' % i, im, 15, 19)
for k in (0, 1):
    for s in (6, 10):
        A.add('x.flash%d.%d' % (s, k), fx.flash(s, k), 0, s // 2)
for b in ('pistol', 'tracer', 'pellet', 'enemy', 'rocket', 'shell', 'coal'):
    im = fx.bullet(b); A.add('x.b.' + b, im, im.width // 2, im.height // 2)
for k in range(3):
    A.add('x.spark%d' % k, fx.spark(k), 4, 4)
for d in ('wood', 'fish', 'ice', 'metal', 'crab', 'brick', 'cloth', 'shellc'):
    for k in range(4):
        A.add('x.d.%s%d' % (d, k), fx.debris(d, k), 6, 6)
for k in range(4):
    A.add('x.smoke%d' % k, fx.smoke_puff(k), 8, 8)
    A.add('x.dust%d' % k, fx.dust(k), 7, 7)
A.add('x.cuffs', fx.cuffs(), 6, 3)
sheet, frames = A.build()
sheet.save(os.path.join(OUT, 'chr.png'))
sheets = {'chr': 'chr.png'}
allf = {k: ['chr'] + v for k, v in frames.items()}

# ---------------- stage 1 props ----------------
B = Atlas('st1', 1024)
_g = bgm.ground_tile()
B.add('ground0', _g.crop((0, 0, 64, 32)), 0, 0)
B.add('ground1', _g.crop((64, 0, 128, 32)), 0, 0)
B.add('track', bg.track_tile(), 0, 0)
for v in range(3):
    im = bg.stall(v); B.add('stall%d' % v, im, 0, im.height)
    im = bg.warehouse(v); B.add('ware%d' % v, im, 0, im.height)
for k, (w, h, kind) in enumerate(((24, 20, 0), (32, 24, 1), (20, 16, 2), (40, 28, 1))):
    im = bg.crate(w, h, kind); B.add('crate%d' % k, im, 0, im.height)
for name, fn in (('icebox', bg.icebox), ('barrel', bg.barrel), ('lamp', bg.lamp), ('bollard', bg.bollard),
                 ('poster', bg.poster), ('crane', bg.crane), ('signal', bg.signal_post), ('roof', bg.platform_roof)):
    im = fn(); B.add(name, im, 0, im.height)
for k in range(2):
    im = bgm.basket(k); B.add('basket%d' % k, im, 0, im.height)
    im = bgm.sign(k); B.add('sign%d' % k, im, 0, 0)
    im = bgm.lanterns(k); B.add('lant%d' % k, im, 0, 0)
for v in range(3):
    im = bgm.shopfront(v); B.add('shop%d' % v, im, 0, im.height)
for k in range(2):
    im = bgm.wagon(k); B.add('wagon%d' % k, im, 0, im.height)
for name, fn in (('coal', bgm.coal), ('tower', bgm.tower), ('sleepers', bgm.sleepers), ('boat', bgm.boat), ('rope', bgm.rope), ('pallet', bgm.pallet), ('bucket', bgm.bucket), ('net', bgm.net_rack)):
    im = fn(); B.add(name, im, 0, im.height)
for k in range(4):
    im = bgm.hook(k); B.add('hook%d' % k, im, 15, 0)
    im = bgm.steam(k); B.add('steam%d' % k, im, 0, im.height)
for k in range(4):
    im = bgm.gull_fly(k); B.add('x.gfly%d' % k, im, 10, 7)
for k in range(5):
    im = bgm.gull(k); B.add('gull%d' % k, im, 8, im.height)
sheet, frames = B.build()
sheet.save(os.path.join(OUT, 'st1.png'))
sheets['st1'] = 'st1.png'
allf.update({k: ['st1'] + v for k, v in frames.items()})

# ---------------- the boss ----------------
C = Atlas('boss', 512)
C.add('b.body', flipx(boss.body(False)), 232, 112)
C.add('b.bodyx', flipx(boss.body(True)), 232, 112)
for k in range(4):
    im = boss.wheel(15, k); C.add('b.wheel%d' % k, flipx(im), im.width // 2, im.height // 2)
    im = boss.wheel(8, k, 6); C.add('b.pony%d' % k, flipx(im), im.width // 2, im.height // 2)
im = boss.cannon(); C.add('b.cannon', flipx(im), im.width, im.height // 2)
for k in range(2):
    im = boss.turret(k); C.add('b.turret%d' % k, flipx(im), im.width // 2, im.height)
im = boss.piston(); C.add('b.piston', flipx(im), im.width, im.height // 2)
im = boss.rod(48); C.add('b.rod', im, 0, 2)
sheet, frames = C.build()
sheet.save(os.path.join(OUT, 'boss.png'))
sheets['boss'] = 'boss.png'
allf.update({k: ['boss'] + v for k, v in frames.items()})

# ---------------- screens: logo, the wanted poster ----------------
U = Atlas('ui', 512)
U.add('logo', ui.logo().img(), 125, 42)
pl = ui.poster(); pim = pl.img()
hl = nico.Layer(20, 20); nico.head(hl, 10, 18, 'grin'); h = hl.img().crop((0, 0, 20, 20)).resize((40, 40), Image.NEAREST)
a = np.array(h).astype(np.int32); lum = (a[..., 0] * 3 + a[..., 1] * 5 + a[..., 2] * 2) // 10
sep = np.stack([np.clip(lum * 0.85 + 30, 0, 255), np.clip(lum * 0.68 + 18, 0, 255), np.clip(lum * 0.48 + 10, 0, 255), a[..., 3]], -1).astype(np.uint8)
pim.alpha_composite(Image.fromarray(sep, 'RGBA'), (28, 37))
U.add('wanted', pim, 48, 60)
sheet, frames = U.build()
sheet.save(os.path.join(OUT, 'ui.png'))
sheets['ui'] = 'ui.png'
allf.update({k: ['ui'] + v for k, v in frames.items()})

# ---------------- parallax layers ----------------
bg.sky().save(os.path.join(OUT, 'sky1.png'))
bg.far().save(os.path.join(OUT, 'far1.png'))
bg.mid().save(os.path.join(OUT, 'mid1.png'))
layers = {'sky1': 'sky1.png', 'far1': 'far1.png', 'mid1': 'mid1.png'}

js = ('/* HANDS UP! — generated by tools/handsup/build.py (do not edit by hand). frames: key → [sheet, x, y, w, h, '
      'anchor x, anchor y]; meta: rig points relative to the anchor. */\n'
      'window.HandsupArt = ' + json.dumps({'sheets': sheets, 'layers': layers, 'frames': allf, 'meta': meta},
                                          separators=(',', ':')) + ';\n')
open(os.path.join(ROOT, 'bitbox', 'games', 'handsup', 'art.js'), 'w').write(js)
tot = sum(os.path.getsize(os.path.join(OUT, f)) for f in os.listdir(OUT))
print('frames', len(allf), 'png bytes', tot, 'art.js', len(js))
