# GHOST TRAIN (PC Engine): the station at each stage's goal (the ruined terminus the browser version bakes once,
# game.js bakeStation; tools/dump-station.js), laid into the world's background around the goal.
# The picture sits on the 8-px grid the same way in every stage (moved at most 4 px across and 4 px up or down), so its
# tiles that are all station are the same everywhere: one shared set (build/st.tiles.bin, ≤ 256 tiles, its own bank), in
# two palettes of its own (12 and 13: entries 1-9 the station's colours, 10-15 each stage's track colours, as in the
# world's palettes). The tiles at its edges, half station and half scenery, are each stage's own (world.py adds them to
# the world's tiles, in whichever palette, the world's or the station's, draws them best). The ROM's map words for the
# station's tiles have bit 11 set (cells.s: the tile from the shared bank) and come from a patch of the world map
# (rows r0 .. r0 + nr - 1 of columns c0 .. c0 + n - 1, absolute world columns: the course's x + 640, / 8).
# The flashlight leaves palettes 12 and 13 alone (beamr.s). The lights that live (glows, bulbs, lanterns, the pennant)
# are not here.
import json, os
import numpy as np
from PIL import Image
from pcetile import q9, assign_palettes, planar

B = os.path.join(os.path.dirname(__file__), '../build')
SPAL = 12                    # the station's palettes: 12, 13
NSP = 2
FREE = 9                     # their entries 1-9 (10-15: the track's)

def key(c): return int(c[0]) * 64 + int(c[1]) * 8 + int(c[2])
def unkey(k): return (k >> 6, (k >> 3) & 7, k & 7)
def dist(a, b):
    a, b = unkey(a), unkey(b)
    return 3 * (a[0] - b[0]) ** 2 + 4 * (a[1] - b[1]) ** 2 + 2 * (a[2] - b[2]) ** 2

_shared = None
def shared():
    """the station picture as colour keys (-1 clear), its shared tiles and palettes"""
    global _shared
    if _shared: return _shared
    J = json.load(open(f'{B}/art/station.json'))
    im = np.array(Image.open(f'{B}/art/station.png').convert('RGBA'))
    h, w = im.shape[:2]
    q = q9(im[:, :, :3]); k = q[:, :, 0] * 64 + q[:, :, 1] * 8 + q[:, :, 2]
    k = np.where(im[:, :, 3] > 0, k, -1).astype(np.int32)
    # (padded to whole tiles)
    H8, W8 = (h + 7) // 8 * 8, (w + 7) // 8 * 8
    pic = np.full((H8, W8), -1, np.int32); pic[:h, :w] = k
    def blocks():
        return {(ty, tx): pic[ty * 8:ty * 8 + 8, tx * 8:tx * 8 + 8] for ty in range(H8 // 8) for tx in range(W8 // 8)}
    # every tile's colours (the edges' too: they mostly keep their station colours) in two palettes of 9: the rarest
    # colours go into their nearest until they fit
    while True:
        bl = blocks()
        sets = [frozenset(int(v) for v in np.unique(b) if v >= 0) for b in bl.values()]
        sets = [s for s in sets if s]
        try:
            if any(len(s) > FREE for s in sets): raise ValueError
            pals, _ = assign_palettes(sets, FREE, NSP); break
        except ValueError:
            # the tile with the most colours loses its rarest (everywhere: the same colour stays the same colour)
            big = max(bl.values(), key=lambda b: len(set(np.unique(b).tolist()) - {-1}))
            v, n = np.unique(big[big >= 0], return_counts=True)
            if len(v) > FREE:
                c = int(v[n.argmin()]); others = [int(o) for o in v if int(o) != c]
            else:
                v, n = np.unique(pic[pic >= 0], return_counts=True); c = int(v[n.argmin()])
                others = [int(o) for o in v if int(o) != c]
            pic[pic == c] = min(others, key=lambda o: dist(o, c))
    pals = [sorted(P) for P in pals]
    while len(pals) < NSP: pals.append([])
    bl = blocks()
    tiles, tidx, full = [], {}, {}
    for (ty, tx), b in bl.items():
        if (b < 0).any(): continue
        s = set(np.unique(b).tolist())
        p = next(i for i, P in enumerate(pals) if s <= set(P))
        lut = {v: pals[p].index(v) + 1 for v in s}
        wds = tuple(planar(b.tolist(), lut))
        if wds not in tidx: tidx[wds] = len(tiles); tiles.append(wds)
        full[(ty, tx)] = tidx[wds] | 0x800 | ((SPAL + p) << 12)
    assert len(tiles) <= 256, len(tiles)
    open(f'{B}/st.tiles.bin', 'wb').write(np.array([x for t in tiles for x in t], '<u2').tobytes())
    _shared = dict(pic=pic, pals=pals, full=full, ox=J['ox'], oy=J['oy'], stages=J['stages'], ntiles=len(tiles))
    return _shared

def patch(n, img, pal_list, tkeys, tile_of, wmap, R):
    """stage n's station: its edge tiles into the world's (tile_of(block, lut) -> tile number), the patch to
    build/w<n>.st.bin; returns (the station's palettes as 16 keys each, info) or (None, None)"""
    S = shared()
    if str(n) not in S['stages']: return None, None
    gx, ry = S['stages'][str(n)]
    pic = S['pic']; ph, pw = pic.shape
    # the picture's top left in world px, on the grid (the course's x + 640)
    x0 = (gx + 640 - S['ox'] + 4) // 8 * 8
    y0 = (ry - S['oy'] + 4) // 8 * 8
    spals = [[-1] + P + [-1] * (FREE - len(P)) + list(reversed(tkeys)) for P in S['pals']]
    c0, r0 = x0 // 8, y0 // 8
    # the tiles that have any station: rows and columns
    ys, xs = np.nonzero(pic >= 0)
    ty0, ty1, tx0, tx1 = ys.min() // 8, ys.max() // 8, xs.min() // 8, xs.max() // 8
    if r0 + ty0 < 0: ty0 = -r0
    ty1 = min(ty1, R - 1 - r0)
    rows, cols = ty1 - ty0 + 1, tx1 - tx0 + 1
    WH = img.shape[0]
    out = np.zeros((cols, rows), np.uint16)
    top = None
    for j in range(cols):
        tx = tx0 + j; wc = c0 + tx                       # the absolute world column
        for i in range(rows):
            ty = ty0 + i; wr = r0 + ty
            st = pic[ty * 8:ty * 8 + 8, tx * 8:tx * 8 + 8]
            word = int(wmap[wr * 80 + wc % 80])
            if (st >= 0).all():
                word = S['full'][(ty, tx)]
            elif (st >= 0).any():
                xw = (wc % 80) * 8
                bk = img[wr * 8:wr * 8 + 8, xw:xw + 8].copy()
                bk = np.where(st >= 0, st, bk)
                # the palette that draws it best: the world's (p) or the station's (SPAL + p)
                best = None
                for pi, P in list(enumerate(pal_list)) + [(SPAL + i, P) for i, P in enumerate(spals)]:
                    cols_ = [(e, v) for e, v in enumerate(P) if v >= 0 and e > 0]
                    err, lut = 0, {-1: 0}
                    for v in np.unique(bk).tolist():
                        if v < 0: continue
                        e, c = min(cols_, key=lambda t: dist(t[1], v))
                        lut[v] = e; err += dist(c, v) * int((bk == v).sum())
                    if best is None or err < best[0]: best = (err, pi, lut)
                _, pi, lut = best
                word = tile_of(bk, lut) | (pi << 12)
            out[j, i] = word
            if top is None or wr < top:
                if word & 0x0FFF: top = wr if top is None else min(top, wr)
    open(f'{B}/w{n}.st.bin', 'wb').write(out.tobytes())       # column by column, as the world map
    return spals, {k: int(v) for k, v in {'c0': c0 + tx0, 'n': cols, 'r0': r0 + ty0, 'nr': rows, 'top': top if top is not None else R}.items()}
