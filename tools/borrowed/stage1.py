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
import bg, amb, props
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
    S.finish(soft=True)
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
    S.finish(soft=True); return S.img()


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


def scatter(near):
    """rubble and rubbish everywhere, all of it flat on the ground (こあ2 2026-12-13 "道が綺麗すぎる…瓦礫やゴミを散乱させつつ
    歩行に支障がないように"): nothing collides and nothing stands above the feet line, so the run is never in doubt.
    Heaps lean against the alley walls (clear of the doors); paper, cans and glass on the pavement; the gutter is
    choked; a little has blown out onto the road."""
    rng = np.random.default_rng(1313)
    L = props.litter()
    a = np.array(near)
    def sink(im, k):
        """pull a piece toward the street's own dark so it lies in the ground, not on top of it"""
        q = np.array(im).astype(np.float32)
        q[..., :3] = q[..., :3] * (1 - k) + np.array(hx('#2a1e28')[:3], np.float32) * k
        return Image.fromarray(q.astype(np.uint8), 'RGBA')
    named = ('can_', 'files', 'bundle', 'spill', 'brick')      # the things you can name keep more of their colour
    L = {n: sink(im, .14 if n.startswith(named) else .3) for n, im in L.items()}
    def drop(name, x, ybot):
        im = L[name]
        if rng.random() < .5:
            im = im.transpose(Image.FLIP_LEFT_RIGHT)
        near.alpha_composite(im, (int(x), int(ybot - im.height + 1)))
    cans = ['can_up_red', 'can_side_grn', 'can_crush_blu', 'can_side_red', 'can_up_yel', 'can_crush_red', 'can_side_blu', 'can_up_grn']
    pave = cans + ['spill', 'paper', 'news', 'cup', 'brickhalf', 'brick1', 'chip', 'bottle', 'bottle2']
    gutter = cans[:3] + ['paper', 'news', 'bottle', 'sack', 'cup', 'spill', 'leaves']
    road = ['brickhalf', 'brick1', 'news', 'paper', 'can_side_red', 'can_crush_grn', 'spill']
    # big broken slabs against the walls of the back alley, the boarded blocks and in front of the lots' fences
    # (half a man high, style only from こあ2's reference), clear of the doors; rubbish by the shop piers
    def slab(x0, wmin, wmax):
        w = int(rng.integers(wmin, wmax)); h = int(rng.integers(18, 28))
        im = sink(props.rubble(int(x0) * 7 + 1, w, h), .05)
        near.alpha_composite(im, (int(x0), G + 4 - im.height))
        return w
    for (x, kind, w, fl, seed) in BLOCKS:
        if kind in ('back', 'boarded'):
            door = (22 + (seed % 3) * 20 - 4, 22 + (seed % 3) * 20 + 30) if kind == 'back' else (-1, -1)
            hx_ = int(rng.integers(0, 12))
            while hx_ < w - 30:
                ww = int(rng.integers(30, 50))
                if not (hx_ + ww > door[0] and hx_ < door[1]):
                    slab(x + hx_, ww, ww + 1)
                    hx_ += ww + int(rng.integers(14, 40))
                else:
                    hx_ = door[1] + 2
        elif kind == 'lot':
            slab(x + 2, 40, 54); slab(x + w - 50, 36, 48)
        else:
            if rng.random() < .7:
                hp = props.heap(seed * 17, 14, 7, 'rubbish')
                near.alpha_composite(sink(hp, .2), (x + w - 16, G + 3 - hp.height))
    # the El: concrete fallen off the deck lies under it
    for hx_ in range(1470, ARENA - 40, 70):
        slab(hx_ + int(rng.integers(0, 20)), 34, 52)
    big = ['files', 'bundle', 'brickpile', 'brickpile2', 'files', 'brickpile', 'bag', 'box', 'plank', 'tyre', 'tin', 'sack']
    x = 10
    while x < LEN - 30:                                     # clumps on the pavement: one big piece and its strays
        sq = x >= ARENA - 32
        nm = big[int(rng.integers(0, len(big) - (3 if sq else 0)))]
        yb = G + max(int(rng.integers(5, 12)), L[nm].height + 1)
        drop(nm, x, yb)
        for _ in range(int(rng.integers(3, 7))):
            drop(pave[int(rng.integers(0, len(pave)))], x + int(rng.integers(-10, 18)), min(G + 12, max(G + 4, yb + int(rng.integers(-3, 3)))))
        x += int(rng.integers(30, 64)) * (2 if sq else 1)
    for x in range(4, LEN - 8, 1):
        sq = x >= ARENA - 32
        if not sq and rng.random() < 0.05:                  # the gutter, choked
            drop((gutter + ['leaves', 'leaves'])[int(rng.integers(0, len(gutter) + 2))], x, G + 19)
        if rng.random() < (0.008 if sq else 0.014):        # blown onto the road
            drop(road[int(rng.integers(0, len(road)))], x, G + int(rng.integers(23, 38)))
        if rng.random() < 0.012:                            # broken glass catching the light
            b = np.array(near.crop((x - 6, G, x + 6, G + 40)))
            props.glints(b, 6, int(rng.integers(5, 36)), rng, 4)
            near.paste(Image.fromarray(b), (x - 6, G))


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
    scatter(near)
    pool(near, rig['lamp'])
    return near, rig
