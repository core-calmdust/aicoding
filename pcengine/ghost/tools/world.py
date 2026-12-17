# GHOST TRAIN (PC Engine): a stage's world background as PC Engine tiles.
#   python3 pcengine/ghost/tools/world.py [stage...]   (after tools/dump-themes.js and tools/dump-track.js)
# The PC Engine has one background layer, and the track (rails, ties and the trestles down to the ground) covers the
# scenery everywhere, so the scenery cannot scroll at its own rate behind it: the far and mid strips are laid into the
# world at the track's rate (640-px period, placed where the browser shows them with the camera at the bottom of the
# world), over the sky's colour rows. The track itself is drawn into these tiles by the ROM, column by column as the
# camera brings them in (tools/track-ref.js is the same drawing), in palette entries the stage's palettes all keep for
# its colours. The sky's own colour shows through colour 0: the ROM sets the backdrop colour band by band with the
# raster interrupt, so the moon and the stars (sprites behind the background) show in the sky between the scenery.
# Output (build/w<N>.*): pal.bin (16×16 VCE words), tiles.bin (16 words a tile), map.bin (80 columns of `rows` words:
# tile number from 0 | palette << 12), bands.bin (u16 world y, u16 VCE colour; the backdrop from that row down), info.json.
import sys, json, os
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(__file__))
from pcetile import q9, vce, assign_palettes, planar
import station, scenery, rides
from palettize import palettize

B = os.path.join(os.path.dirname(__file__), '../build')
J = json.load(open(f'{B}/art/themes.json')); TH = J['themes']; PAL = J['pal']
def hex9(h): return tuple(int(x) for x in q9(np.array([int(h[1:3], 16), int(h[3:5], 16), int(h[5:7], 16)])))
def key(c): return int(c[0]) * 64 + int(c[1]) * 8 + int(c[2])
def unkey(k): return (k >> 6, (k >> 3) & 7, k & 7)
def dist(a, b):
    a, b = unkey(a), unkey(b)
    return 3 * (a[0] - b[0]) ** 2 + 4 * (a[1] - b[1]) ** 2 + 2 * (a[2] - b[2]) ** 2
MAXBANDS = 10   # backdrop colour changes the raster interrupt makes in the world (more: one colour)
TRACK_COLS = lambda T: [T['post'][0], T['post'][1], T['rail'][0], T['rail'][1], T['rail'][2], T['tie']]

# the moon's halo (tools/moon.py: rings of flat colour out to the disc's radius + HALO_R) sits on one backdrop colour:
# where the browser's sky changes colour across it (a band's edge through the halo), the sky's rows there take the
# colour of the moon's own row (こあ 2026-12-17「上下の色差」: the halo's lower half another colour, the band's last row,
# which the world draws, a dotted line through the moon). Only the round moons; the rows in the sky's own coordinates.
HALO_R = 22
HALO = {'midway': (46, 15), 'manor': (50, 15), 'carousel': (58, 13), 'lake': (44, 14), 'grave': (58, 19), 'belfry': (52, 16)}
def pce_sky(t, name='skynm'):
    """the theme's sky as the ROM draws it: the browser's, the band edges moved out of the moon's halo"""
    img = Image.open(f'{B}/art/{t}_{name}.png').convert('RGBA')
    if t not in HALO: return img
    my, r = HALO[t]; y0, y1 = max(0, my - r - HALO_R - 1), min(img.height - 1, my + r + HALO_R + 1)
    a = np.array(img); q = q9(a[:, :, :3]); k = q[:, :, 0] * 64 + q[:, :, 1] * 8 + q[:, :, 2]
    def mode(y): v, n = np.unique(k[y], return_counts=True); return int(v[n.argmax()])
    km = mode(my); px = a[my][k[my] == km][0]
    bands = set(mode(y) for y in range(a.shape[0])) - {km}     # (the sky's band colours: its stars are none of them)
    for y in range(y0, y1 + 1):
        m = np.isin(k[y], list(bands))
        a[y][m] = px
    return Image.fromarray(a)

def sky_rows(sky):
    """each sky row as an x-periodic pattern (period 4, the mode of each phase: drops the stars and the moon)"""
    q = q9(np.array(sky.convert('RGB'))); k = q[:, :, 0] * 64 + q[:, :, 1] * 8 + q[:, :, 2]
    rows = []
    for y in range(k.shape[0]):
        pat = []
        for ph in range(4):
            v, n = np.unique(k[y, ph::4], return_counts=True); pat.append(int(v[n.argmax()]))
        rows.append(pat)
    return rows

MAXPAL = 4
SKYROWS = 33   # (the most block rows a column may have: VRAM, 44 columns of them and the sprites' cells)

def specks(m, most=5):
    """the pixels of m in pieces of at most `most` pixels (8-connected): the stars"""
    seen = np.zeros(m.shape, bool); out = np.zeros(m.shape, bool); H, W = m.shape
    for y0, x0 in zip(*np.nonzero(m)):
        if seen[y0, x0]: continue
        st = [(y0, x0)]; seen[y0, x0] = True; comp = []
        while st:
            y, x = st.pop(); comp.append((y, x))
            for dy in (-1, 0, 1):
                for dx in (-1, 0, 1):
                    yy, xx = y + dy, x + dx
                    if 0 <= yy < H and 0 <= xx < W and m[yy, xx] and not seen[yy, xx]: seen[yy, xx] = True; st.append((yy, xx))
        if len(comp) <= most:
            for y, x in comp: out[y, x] = True
    return out

def reduce_block(block, limit, keep):
    """merge a tile's rarest colours into their nearest until it has at most `limit` (the backdrop 0 not counted;
    colours in `keep` are free: they have their own entries)"""
    b = block.copy()
    while True:
        v, n = np.unique(b, return_counts=True)
        cols = [(int(c), int(m)) for c, m in zip(v, n) if c >= 0 and int(c) not in keep]
        if len(cols) <= limit: return b
        # (the one whose loss shows least: few pixels and a near colour to take them)
        def near(c): return min((int(x) for x in v if x >= 0 and int(x) != c), key=lambda o: dist(o, c))
        c, _ = min(cols, key=lambda t: t[1] * dist(t[0], near(t[0])))
        b[b == c] = near(c)

def convert(n):
    info = json.load(open(f'{B}/art/track{n}.json')); t = info['theme']; H = info['H']; T = TH[t]
    # (the sky without its moon: the moon is a sprite behind the world, fixed on the screen as the browser's sky is: tools/moon.py)
    sky = pce_sky(t)
    far = Image.open(f'{B}/art/{t}_far.png').convert('RGBA')
    # (a stage with moving parts between the sky and the far strip, and over it: tools/dump-stack.js drew the sky, those
    #  parts, the far strip and what lies over it as one 640-px strip for this stage's camera: the sky's picture below)
    stk = f'{B}/art/stack{n}.png'
    stack = Image.open(stk).convert('RGB') if os.path.exists(stk) and os.environ.get('SKYART', '1') == '1' else None
    if stack is not None: far = Image.new('RGBA', far.size)
    mid = Image.open(f'{B}/art/{t}_mid.png').convert('RGBA')
    # (the still parts of what the browser draws live over its strips: tools/dump-amb.js, ambbake.json; m over the middle
    #  strip, s as the screen shows it with the camera at the world's bottom)
    bk = json.load(open(f'{B}/art/ambbake.json')) if os.path.exists(f'{B}/art/ambbake.json') else {'bake': {}}
    def bkimg(rows):
        a = np.zeros((len(rows), len(rows[0]), 4), np.uint8)
        for y, r in enumerate(rows):
            for x, ch in enumerate(r):
                if ch != '.': h = bk['pal'][ch]; a[y, x] = (int(h[1:3], 16), int(h[3:5], 16), int(h[5:7], 16), 255)
        return Image.fromarray(a, 'RGBA')
    bkt = bk['bake'].get(t, {})
    if 'm' in bkt: mid.alpha_composite(bkimg(bkt['m']))
    c = H - 212                                    # the camera's y the scenery is placed for (the bottom of the world)
    R = (H + 7) // 8; WH = R * 8
    # the scenery (far under mid), world rows
    fm = Image.new('RGBA', (640, WH))
    fm.alpha_composite(far, (0, -14 - round(c * 0.15) + c)) if True else None
    fm.alpha_composite(mid, (0, -12 - round(c * 0.35) + c))
    if 's' in bkt: fm.alpha_composite(bkimg(bkt['s']), (0, c))
    fmq = q9(np.array(fm.convert('RGB'))); fma = np.array(fm)[:, :, 3] > 0
    fmk = fmq[:, :, 0] * 64 + fmq[:, :, 1] * 8 + fmq[:, :, 2]
    # the sky behind: world row y shows sky row y - c + round(c * 0.05)
    srows = sky_rows(sky)
    img = np.zeros((WH, 640), np.int32)
    back = []                                        # the backdrop colour of each world row
    band = None
    pats = [srows[min(239, max(0, y - c + round(c * 0.05)))] for y in range(WH)]
    for y in range(WH):
        pat = pats[y]
        if band is None or band not in pat:
            v, m = np.unique(pat, return_counts=True); band = int(v[m.argmax()])
        back.append(band)
    if sum(1 for y in range(1, WH) if back[y] != back[y - 1]) > MAXBANDS - 1:
        # a sky of many colour rows (a gradient): one backdrop, the rest drawn
        v, m = np.unique(back, return_counts=True); back = [int(v[m.argmax()])] * WH
    for y in range(WH):
        row = np.array([pats[y][x & 3] for x in range(640)])
        last = y + 1 < WH and back[y + 1] != back[y]     # a band's last row: no backdrop (it changes during this row)
        img[y] = row if last else np.where(row == back[y], -1, row)       # -1: the backdrop (colour 0)
    img = np.where(fma, fmk, img)
    # the sky's own picture (its stars, panels, the clock's window: the browser's fixed sky, here at the track's rate, tiled
    # twice in the 640-px period) where the patterns stood, from the first block row with anything in it (the rows above stay
    # blank: no VRAM slots, past SKYROWS). The moon is not in it (a sprite behind the world, fixed on the screen: the
    # world's sky goes by in front of it), and along the rows of its disc the stars are left out (passing in front of the
    # disc they would show on it; the clouds and streaks stay, as in the browser; the moon goes up and down with the
    # world's sky, so these rows stay its rows)
    if os.environ.get('SKYART', '1') == '1':
        top = next((r for r in range(R) if (img[r * 8:r * 8 + 8] != -1).any()), R)
        top = min(top, max(0, R - SKYROWS))
        sq = q9(np.array(sky.convert('RGB'))); sk = sq[:, :, 0] * 64 + sq[:, :, 1] * 8 + sq[:, :, 2]
        import moon
        if t in moon.MOONS:
            _, mx, my, mr, _ = moon.MOONS[t]
            sp = np.array([[srows[y][x & 3] for x in range(320)] for y in range(240)])
            small = specks(sk != sp)
            y1 = min(my + mr + 2, moon.LOW.get(t, 240))      # (the stars' great moon: down to the cloud sea)
            for y in range(max(0, my - mr - 1), min(240, y1)): sk[y] = np.where(small[y], sp[y], sk[y])
        xs = np.arange(640) % 320
        if stack is not None:
            # (its rows under the dusty air, a soft gradient from the screen's row 80 down: dithered between the 9-bit levels)
            sa = np.array(stack).astype(np.float64); sk = scenery.keys(sa); sk[81:] = scenery.keys_dither(sa[81:])
            xs = np.arange(640)
        for y in range(top * 8, WH):
            sy = min(239, max(0, y - c + (0 if stack is not None else round(c * 0.05))))
            row = sk[sy][xs].astype(np.int32); pat = np.array([pats[y][x & 3] for x in range(640)])
            last = y + 1 < WH and back[y + 1] != back[y]
            row = row if last else np.where(row == back[y], -1, row)
            img[y] = np.where(fma[y], fmk[y], row)
    # the set pieces (tools/scenery.py): patches of the map past the 640-px period, their colours worked in below
    def strip(im, dy):
        s_ = Image.new('RGBA', (640, WH)); s_.alpha_composite(im, (0, dy)); return np.array(s_).astype(np.float64)
    pcs = scenery.patches(n, img, back, lambda y, x: pats[y][x & 3], strip(far, -14 - round(c * 0.15) + c),
                          strip(mid, -12 - round(c * 0.35) + c), c, H)
    # the rides far off (tools/rides.py): patches too, before the pieces
    pcs = rides.patches(n, img, back, strip(mid, -12 - round(c * 0.35) + c), c, pcs) + pcs
    # the track's colours (entries kept in every palette, from 15 down; one entry for colours that are the same)
    # (six entries even when two colours are the same, so the ROM draws every stage's track with the same entries:
    #  posts 15 and 14, rails 13 12 11, ties 10)
    tc = [key(hex9(PAL[x])) for x in TRACK_COLS(T)]
    tkeys = list(tc)
    free = 15 - len(tkeys)
    NW = (WH // 8) * 80                                # (the world's blocks; the pieces' after them)
    bl = [img[y:y + 8, x:x + 8] for y in range(0, WH, 8) for x in range(0, 640, 8)]
    for pc in pcs:
        k = pc['k']; bl += [k[y:y + 8, x:x + 8] for y in range(0, k.shape[0], 8) for x in range(0, k.shape[1], 8)]
    # at most MAXPAL palettes (the flashlight lights the scenery with two brighter copies of each: 3 · MAXPAL + the
    # light's own and the HUD's ≤ 16), fitted to the tiles (tools/palettize.py)
    # (as few as draw it about as well as MAXPAL: each palette more costs the flashlight's time)
    runs = []
    for P in range(1, MAXPAL + 1):
        runs.append((palettize(bl, free, P, tkeys), palettize.err))
    best = min(e for _, e in runs); px = sum(int((b >= 0).sum()) for b in bl)
    (pals, ch, blocks), _ = next(r for r in runs if r[1] <= best * 1.1 + 0.005 * px)
    pals = [set(P) for P in pals]
    pal_list = []
    for P in pals:
        P = sorted(P - set(tkeys))
        pal_list.append([-1] + P + [-1] * (free - len(P)) + list(reversed(tkeys)))
    track_entry = [15 - i for i in range(6)]                  # the same in every palette
    tiles, tidx = [tuple([0] * 16)], {tuple([0] * 16): 0}   # (tile 0 is the blank one: the ROM knows a sky tile by it)
    def tile_of(block, lut):
        w = tuple(planar(block.tolist(), lut))
        if w not in tidx: tidx[w] = len(tiles); tiles.append(w)
        return tidx[w]
    def tile(block, p):
        lut = {v: pal_list[p].index(v) for v in np.unique(block).tolist() if v >= 0}; lut[-1] = 0
        return tile_of(block, lut)
    wmap = [tile(blocks[i], ch[i]) | (ch[i] << 12) for i in range(NW)]
    # the pieces' tiles: the world's where one is the same, else their own set (bit 11, tools/scenery.py)
    ptiles, pidx = [], {}
    pcinfo, pcmap, bi = [], [], NW
    for pc in pcs:
        hh, ww = pc['k'].shape[0] // 8, pc['k'].shape[1] // 8
        words = np.zeros((ww, hh), np.uint16)
        for ty in range(hh):
            for tx in range(ww):
                b, p = blocks[bi], ch[bi]; bi += 1
                lut = {v: pal_list[p].index(v) for v in np.unique(b).tolist() if v >= 0}; lut[-1] = 0
                w = tuple(planar(b.tolist(), lut))
                if w in tidx: words[tx, ty] = tidx[w] | (p << 12)
                else:
                    if w not in pidx: pidx[w] = len(ptiles); ptiles.append(w)
                    words[tx, ty] = pidx[w] | 0x800 | (p << 12)
        # (the rows at its top that show nothing of it: left out)
        top = 0
        while top < hh - 1 and all(int(words[x, top]) == int(wmap[(pc['r0'] + top) * 80 + (pc['c0'] + x) % 80]) for x in range(ww)): top += 1
        words = words[:, top:]
        pcinfo.append({'c0': pc['c0'], 'n': ww, 'r0': pc['r0'] + top, 'nr': hh - top, 'o': sum(len(m) for m in pcmap)})
        pcmap.append(words.tobytes())
    assert len(ptiles) <= 2048, len(ptiles)
    # the station at the goal (tools/station.py): its edge tiles join the world's, its palettes are 12 and 13
    spals, st = station.patch(n, img, pal_list, tkeys, tile_of, wmap, R)
    # backdrop bands
    bands = []
    for y, k in enumerate(back):
        if not bands or bands[-1][1] != k: bands.append((y, k))
    out = f'{B}/w{n}'
    pw = []
    for p in pal_list: pw += [vce(unkey(k)) if k >= 0 else 0 for k in p]
    pw += [0] * (256 - len(pw))
    if spals:
        for i, p in enumerate(spals): pw[(station.SPAL + i) * 16:(station.SPAL + i + 1) * 16] = [vce(unkey(k)) if k >= 0 else 0 for k in p]
    open(out + '.pal.bin', 'wb').write(np.array(pw, '<u2').tobytes())
    open(out + '.pc.bin', 'wb').write(b''.join(pcmap))
    open(out + '.ptiles.bin', 'wb').write(np.array([w for tl in ptiles for w in tl], '<u2').tobytes())
    open(out + '.tiles.bin', 'wb').write(np.array([w for tl in tiles for w in tl], '<u2').tobytes())
    # (column by column: the ROM reads a column's rows in a row)
    open(out + '.map.bin', 'wb').write(np.array(wmap, '<u2').reshape(R, 80).T.copy().tobytes())
    open(out + '.bands.bin', 'wb').write(np.array([v for y, k in bands for v in (y, vce(unkey(k)))], '<u2').tobytes())
    meta = {'stage': n, 'theme': t, 'H': H, 'rows': R, 'tiles': len(tiles), 'pals': len(pal_list), 'free': free,
            'track_entry': track_entry, 'bands': len(bands), 'st': st, 'pc': pcinfo, 'ptiles': len(ptiles)}
    json.dump(meta, open(out + '.info.json', 'w'))
    return meta

if __name__ == '__main__':
    for n in (map(int, sys.argv[1:]) if len(sys.argv) > 1 else range(16)): print(convert(n))
