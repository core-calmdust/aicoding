"""BORROWED TIME — stage 1 ASH AVENUE laid out: the near street wall baked into one long strip, plus the rig
the game needs (fire-escape platforms where bottle throwers stand, windows a sniper can use, neon sign spots,
the El's span, the boss arena). World x runs 0..2256; the camera locks on the square at x 1936.

  A  0..816      the avenue: pawn shop, hotel, noodle bar, a vacant lot (the moon), LAST TICK bar, clock repairs
  B  816..1456   the back alley: back doors, a boarded-up block, fire escapes
  C  1456..1936  under the El: the girder span overhead (trains cross it), pillars, the hearse comes in here
  D  1936..2256  Ash Square: cobbles, the clock tower at a quarter to midnight — BLACK WING
"""
import numpy as np
from PIL import Image
import bg, amb
from kit import Sprite, M, hx

LEN = 2256
ARENA = 1936
G = bg.GROUND
TOP = G - bg.FAC_H            # facade top in world y

# (x, kind, width, floors, seed, fire escape)
BLOCKS = [
    (0, 'pawn', 144, 1, 1), (144, 'hotel', 136, 2, 2), (280, 'noodle', 128, 1, 3), (408, 'lot', 128, 0, 0),
    (536, 'bar', 136, 2, 4), (672, 'clock', 144, 1, 5),
    (816, 'back', 136, 2, 6), (952, 'back', 128, 1, 7), (1080, 'boarded', 144, 2, 8), (1224, 'back', 136, 2, 9),
    (1360, 'lot', 96, 0, 0),
    (1456, 'back', 128, 1, 10), (1584, 'boarded', 128, 1, 11), (1712, 'back', 112, 1, 12), (1824, 'lot', 112, 0, 0),
]


def el_span(w):
    """the El girder deck seen from below: a riveted box girder with lattice, 26 tall"""
    S = Sprite(w, 30)
    iron = M('#3e3448', gloss=0.4, top=5)
    S.part(S.rect(0, 2, w, 22), iron, bulge=1.0)
    S.part(S.rect(0, 0, w, 3), M('#2a2236', top=4), bulge=0.3)
    S.part(S.rect(0, 24, w, 4), M('#2a2236', top=4), bulge=0.4)
    for x in range(0, w, 16):
        S.crease([(x, 4), (x + 8, 22)]); S.crease([(x + 16, 4), (x + 8, 22)])
    S.finish()
    a = np.array(S.img())
    for x in range(4, w, 8):
        a[5, x] = hx('#8a7a9a'); a[20, x + 4 if x + 4 < w else x] = hx('#8a7a9a')
    for x in range(10, w, 37):                       # water dripping stains
        a[28:30, x] = hx('#1a1420')
    return Image.fromarray(a)


def el_pillar(h):
    S = Sprite(22, h)
    iron = M('#3a3046', gloss=0.4, top=5)
    S.part(S.rect(3, 0, 16, h), iron, bulge=0.9)
    for y in range(12, h - 8, 20):
        S.part(S.rect(1, y, 20, 3), iron, bulge=0.3, lift=0.1)
        S.crease([(4, y + 4), (18, y + 16)]); S.crease([(18, y + 4), (4, y + 16)])
    S.part(S.rect(0, h - 6, 22, 6), M('#4a4050', top=5), bulge=0.4)
    S.finish(); return S.img()


EL_Y = 34                      # deck top (world y); the deck is 30 tall


def pool(near, lamps):
    """each street lamp throws a warm pool on the wall behind it and the pavement under it, in three dithered rings
    (こあ2 2026-12-13 "陰影感が足りない（背景なども）": the street wall is lit from below, dark up under the roofs)"""
    a = np.array(near).astype(np.int16)
    h, w = a.shape[:2]
    yy, xx = np.mgrid[0:h, 0:w]
    warm = np.array(hx('#e8964a')[:3], np.int16)
    for (lx, ly) in lamps:
        x0, x1 = max(0, lx - 80), min(w, lx + 80)
        sub = a[:, x0:x1]
        dx = (xx[:, x0:x1] - lx) / 70.0; dy = (yy[:, x0:x1] - (ly + 20)) / 82.0
        d = np.sqrt(dx * dx + dy * dy)
        chk = ((xx[:, x0:x1] + yy[:, x0:x1]) % 2 == 0)
        k = np.where(d < .38, .26, np.where(d < .38 + .02 * chk + .24, .16, np.where(d < .66 + .04 * chk + .3, .07, 0)))
        k = k * (sub[..., 3] > 0)
        sub[..., :3] = (sub[..., :3] * (1 - k[..., None]) + warm * k[..., None]).astype(np.int16)
        a[:, x0:x1] = sub
    near.paste(Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), 'RGBA'))


def compose():
    near = Image.new('RGBA', (LEN, 240))
    rig = {'plat': [], 'win': [], 'neon': [], 'len': LEN, 'arena': ARENA, 'ground': G, 'el': [1456, ARENA + 64, EL_Y],
           'lamp': [], 'lit': [], 'awn': [], 'hole': [], 'pud': [], 'perch': [], 'pawn': []}
    for (x, kind, w, fl, seed) in BLOCKS:
        if kind == 'lot':
            for k in range(0, w, 64):
                near.alpha_composite(bg.lot_ground(min(64, w - k)) if w - k >= 64 else bg.lot_ground().crop((0, 0, w - k, 24)), (x + k, G - 24))
                f = bg.fence() if k == 0 else bg.fence().crop((0, 0, 64, 56))
                if w - k < 64:
                    f = f.crop((0, 0, w - k, 56))
                near.alpha_composite(f, (x + k, G - 56))
            continue
        im = bg.facade(kind, w, seed, fl)
        near.alpha_composite(im, (x, TOP))
        info = bg.FACADE_RIG.get((kind, w, seed, fl), {})
        for (px, py, pw) in info.get('plat', []):
            rig['plat'].append([x + px, TOP + py, pw])
        for (wx, wy) in info.get('win', []):
            rig['win'].append([x + wx, TOP + wy])
        for (wx, wy, kd) in info.get('lit', []):
            rig['lit'].append([x + wx, TOP + wy, kd])
        for (a0, a1, ay) in info.get('awn', []):
            rig['awn'].append([x + a0, x + a1, TOP + ay])
        if kind == 'pawn':      # the three brass balls hang off an iron bracket over the door (they swing in the game)
            br = amb.pawn_bracket().transpose(Image.FLIP_LEFT_RIGHT)
            bx, by = x + w - 34, TOP + 114
            near.alpha_composite(br, (bx - (br.width - 1 - 30), by - 6))
            rig['pawn'].append([bx, by + 1])
        if kind not in ('back', 'boarded'):
            rig['neon'].append([x + 8 + (w - 16) // 2 - 46, TOP + bg.SIGN_Y - 2, kind])
    # El: pillars behind, the deck overhead
    for px in (1500, 1680, 1860):
        p = el_pillar(G - EL_Y - 28)
        near.alpha_composite(p, (px, EL_Y + 28))
    near.alpha_composite(el_span(ARENA + 64 - 1456), (1456, EL_Y))
    # the square: the clock tower behind the arena, lamps
    ct = bg.clocktower()
    near.alpha_composite(ct, (ARENA + 160 - ct.width // 2, G - ct.height + 4))
    for lx in (ARENA + 40, ARENA + 268):
        lp = bg.lamp(); near.alpha_composite(lp, (lx, G - lp.height + 2)); rig['lamp'].append([lx + 22, G - lp.height + 17])
        rig['perch'].append([lx + 22, G - lp.height + 11])     # ravens sit on the lamp heads
    for lx in (230, 600, 1010, 1300):
        lp = bg.lamp(); near.alpha_composite(lp, (lx, G - lp.height + 2)); rig['lamp'].append([lx + 22, G - lp.height + 17])
        rig['perch'].append([lx + 22, G - lp.height + 11])
    for px in range(1480, ARENA + 40, 70):                      # and along the El's deck
        rig['perch'].append([px, EL_Y + 1])
    # ground
    for x in range(0, LEN, 64):
        t = bg.cobbles() if x >= ARENA - 32 else bg.ground_tile((x // 64) % 3)
        near.alpha_composite(t, (x, G))
        if x < ARENA - 32:
            k = (x // 64) % 3
            if k == 1:
                rig['hole'].append([x + 30, G + 30])             # steam comes up through the manholes
            pk = bg.PUDDLES[k]
            rig['pud'].append([x + pk[0], G + pk[1], pk[2]])     # rain rings on the puddles
    pool(near, rig['lamp'])
    return near, rig
