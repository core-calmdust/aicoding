# PETTANTAN! (Famicom): the picture screens — title, story panels, stage intros — composed from the arcade sprites,
# fitted to the PPU (4 background palettes, 16x16 attributes, 256 tiles per pattern table) and written as
# src/gen/pics.inc (data, in 8 KB pieces for the $C000 window) + CHR banks (through build-chr.py's alloc).
#
# A picture: up to 4 palettes, a nametable, CHR banks for the top part (one set per animation frame) and, when the
# picture is split (VRC6 scanline IRQ at split_y), a second set for the part below (the story's text box).
# Reveal entries put tiles into the nametable at given frame counts (the typed story text, choices, banners).
import os, sys, json, math, subprocess
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from nespal import rgb, arc, dist, NES
import bgart

SPR = bgart.SPR
FONT = bgart.FONT
W, H = 256, 240

def load_jp():
    src = open(os.path.join(HERE, '../../../bitbox/games/mochi/jpfont.js'), encoding='utf-8').read()
    g = {}
    import re
    for m in re.finditer(r"'(.)':'([0-9a-f]{64})'", src): g[m.group(1)] = m.group(2)
    return g
JP = load_jp()
# glyphs the browser version's lines don't use, made the same way (tools/bitbox-jpfont.py, DotGothic16 SIL OFL 1.1)
JP.update({'ほ': '00000000100017fe20102010201027fe20102010201023f02410241c23e20000',
           # the tutorial's closing line (tools/tutcap.py: モードを選んで遊ぼう！)
           'モ': '0000000000003ffc02000200020002007ffe0200020002000200020001fc0000',
           'ー': '000000000000000000000000000000003ffc0000000000000000000000000000',
           'ド': '0000101010481024101010001c00138010601018100010001000100010001000',
           '選': '000003de204213de0a10025203de00487bfe08480bff08480b860c0013ff6000',
           '遊': '00000110411027df1210022003de02427244127f1244144415981c0023ff4000'})

# The Famicom's pixels are 8:7 (a 4:3 picture stretches 256 dots ~14% wide), so a 16x16 glyph looks wide:
# take two columns out (14 wide, centred in the 16 cell) — empty edge columns first, then a column equal to its
# neighbour (the run of a horizontal stroke gets 1 shorter), then a doubled gap; never a column that alone keeps
# two strokes apart. (こあ 2026-12-11「4:3表示だと…文字を正方形状にするために調整」)
_JN = {}
def jnarrow(ch):
    if ch in _JN: return _JN[ch]
    hx = JP[ch]
    g = [[(int(hx[r * 4:r * 4 + 4], 16) >> (15 - b)) & 1 for b in range(16)] for r in range(16)]
    cols = [tuple(g[r][b] for r in range(16)) for b in range(16)]
    for _ in range(2):
        n = len(cols); best = None
        for i in range(n):
            c = cols[i]; ink = sum(c)
            if ink == 0 and (i == 0 or i == n - 1): cost = 0
            elif ink == 0 and ((i > 0 and sum(cols[i - 1]) == 0) or (i < n - 1 and sum(cols[i + 1]) == 0)): cost = 1
            elif (i > 0 and cols[i - 1] == c) or (i < n - 1 and cols[i + 1] == c): cost = 2 + ink * 0.01
            else:
                # merging the neighbours: what is lost is the column's ink not covered by either neighbour
                l = cols[i - 1] if i > 0 else (0,) * 16; rr = cols[i + 1] if i < n - 1 else (0,) * 16
                lost = sum(1 for k in range(16) if c[k] and not (l[k] or rr[k]))
                cost = 10 + lost * 3 + ink * 0.1 + (30 if ink == 0 else 0)
            if best is None or cost < best[0] or (cost == best[0] and abs(i - 7.5) > abs(best[1] - 7.5)): best = (cost, i)
        cols.pop(best[1])
    out = [[0] * 16 for _ in range(16)]
    for b, c in enumerate(cols):
        for r in range(16): out[r][b + 1] = c[r]
    _JN[ch] = out
    return out

# ---------------- an RGB canvas in arcade colours ----------------
class Pic:
    def __init__(self, bg='0'):
        self.c = np.zeros((H, W, 3), np.int16); self.c[:, :] = arc(bg)
    def px(self, x, y, col):
        x = int(x); y = int(y)
        if 0 <= x < W and 0 <= y < H: self.c[y, x] = col if isinstance(col, tuple) else arc(col)
    def rect(self, x, y, w, h, col):
        x0, y0 = max(0, int(x)), max(0, int(y)); x1, y1 = min(W, int(x + w)), min(H, int(y + h))
        if x1 > x0 and y1 > y0: self.c[y0:y1, x0:x1] = arc(col) if isinstance(col, str) else col
    def disc(self, cx, cy, r, col):
        for y in range(-r, r + 1):
            w = int(math.floor(math.sqrt(max(0, r * r - y * y + r))))
            self.rect(cx - w, cy + y, 2 * w + 1, 1, col)
    def spr(self, name, x, y, s=1, flip=False, tint=None, clip=None, remap=None):
        # remap: {arcade colour key: NES colour} for colours the nearest-colour fit would send to the wrong slot
        rows = SPR[name]; h = len(rows); w = len(rows[0])
        for j in range(h):
            for i in range(w):
                ch = rows[j][w - 1 - i if flip else i]
                if ch == '.' or ch == ' ': continue
                col = rgb(remap[ch]) if remap and ch in remap else arc(ch)
                if tint:   # the arcade's tint: multiply toward the colour
                    t = arc(tint); col = tuple(int(col[k] * 0.45 + t[k] * 0.55) for k in range(3))
                for dy in range(s):
                    for dx in range(s):
                        X, Y = x + i * s + dx, y + j * s + dy
                        if clip and not (clip[0] <= X < clip[2] and clip[1] <= Y < clip[3]): continue
                        self.px(X, Y, col)
    def text(self, s, x, y, col, scale=1, align='l'):
        w = len(s) * 8 * scale
        if align == 'c': x = x - w // 2
        if align == 'r': x = x - w
        for k, ch in enumerate(s):
            f = FONT.get(ch)
            if not f: continue
            for r in range(7):
                for q in range(7):
                    if f[r * 7 + q] == '#': self.rect(x + (k * 8 + q) * scale, y + r * scale, scale, scale, col)
        return x
    def jglyph(self, ch, x, y, col, s=1, rows=16):
        g = jnarrow(ch)
        for r in range(min(rows, 16)):
            for b in range(16):
                if g[r][b]: self.rect(x + b * s, y + r * s, s, s, col)
    def jtext(self, s, x, y, col, scale=1, align='l', layers=None):
        w = sum(8 if ord(ch) < 128 else 16 for ch in s) * scale
        if align == 'c': x = x - w // 2
        x0 = x
        for ch in s:
            if ord(ch) < 128:
                self.text(ch, x0, y + 4 * scale, col, scale); x0 += 8 * scale; continue
            for (lc, dx, dy, rws) in (layers or [(col, 0, 0, 16)]):
                self.jglyph(ch, x0 + dx, y + dy, lc, scale, rws)
            x0 += 16 * scale

# ---------------- fitting ----------------
def nearest_idx(col, pal):
    best = None
    for k, c in enumerate(pal):
        d = dist(col, rgb(c))
        if best is None or d < best[0]: best = (d, k)
    return best

def fit(frames, pals, attr_force=None):
    """frames: list of RGB arrays (same size). pals: 4 lists of 4 NES colours (pals[*][0] = the shared backdrop).
    Returns attr[15][16] (palette per 16x16 block) and idx frames (H x W of 0-3)."""
    attr = np.zeros((15, 16), np.int8); out = [np.zeros((H, W), np.int8) for _ in frames]
    cache = {}
    def q(col, pi):
        key = (tuple(int(v) for v in col), pi)
        if key not in cache: cache[key] = nearest_idx(key[0], pals[pi])
        return cache[key]
    for by in range(15):
        for bx in range(16):
            ys, xs = slice(by * 16, by * 16 + 16), slice(bx * 16, bx * 16 + 16)
            if attr_force and (bx, by) in attr_force: v = attr_force[(bx, by)]; cands = v if isinstance(v, list) else [v]
            else: cands = range(4)
            best = None
            for pi in cands:
                err = 0
                for fr in frames:
                    blk = fr[ys, xs].reshape(-1, 3)
                    for col in {tuple(int(v) for v in c) for c in blk}:
                        n = int((blk == col).all(axis=1).sum())
                        err += q(col, pi)[0] * n
                if best is None or err < best[0]: best = (err, pi)
            pi = best[1]; attr[by, bx] = pi
            for f, fr in enumerate(frames):
                blk = fr[ys, xs]
                o = out[f][ys, xs]
                for yy in range(16):
                    for xx in range(16): o[yy, xx] = q(blk[yy, xx], pi)[1]
    return attr, out

def quantize(img, attr, pals):
    out = np.zeros((H, W), np.int8)
    for by in range(15):
        for bx in range(16):
            pal = pals[attr[by, bx]]
            for yy in range(by * 16, by * 16 + 16):
                for xx in range(bx * 16, bx * 16 + 16): out[yy, xx] = nearest_idx(tuple(int(v) for v in img[yy, xx]), pal)[1]
    return out

def tile_of(idx, cx, cy):
    return tuple(int(v) for v in idx[cy * 8:cy * 8 + 8, cx * 8:cx * 8 + 8].flatten())

BLANK = tuple([0] * 64)

class TileSet:
    """tiles keyed by a tuple over frames; id 0 is blank in every frame"""
    def __init__(self, nfr, budget, first=0):
        self.nfr = nfr; self.ids = {tuple([BLANK] * nfr): 0}; self.order = [tuple([BLANK] * nfr)]; self.budget = budget
    def get(self, key):
        if key not in self.ids:
            self.ids[key] = len(self.order); self.order.append(key)
        return self.ids[key]
    def merge(self, use):
        # too many: merge the most alike (fewest differing pixels over all frames), rarely used first
        if len(self.order) <= self.budget: return list(range(len(self.order)))
        A = np.array([[p for t in k for p in t] for k in self.order], np.int8)
        alive = list(range(len(self.order))); remap = list(range(len(self.order)))
        u = np.array([use.get(i, 1) for i in range(len(self.order))], float)
        n0 = len(alive)
        while len(alive) > self.budget:
            Aa = A[alive]; best = None
            for ii, a in enumerate(alive):
                if a == 0: continue
                d = (Aa != A[a]).sum(axis=1).astype(float); d[ii] = 1e9
                d = d * (1 + 0.15 * u[a]); j = int(d.argmin())
                if best is None or d[j] < best[0]: best = (d[j], a, alive[j])
            _, a, b = best
            for k in range(len(remap)):
                if remap[k] == a: remap[k] = b
            u[b] += u[a]; alive.remove(a)
        print('    merged %d tiles down to %d' % (n0, self.budget), file=sys.stderr)
        # compact
        pos = {a: i for i, a in enumerate(alive)}
        self.order = [self.order[a] for a in alive]
        return [pos[remap[k]] for k in range(len(remap))]
    def banks(self, fr, base_id=0):
        """1 KB banks of the tiles for frame fr (ids from base_id)"""
        data = bytearray(4096)
        for i, k in enumerate(self.order):
            tid = base_id + i
            data[tid * 16:(tid + 1) * 16] = bgart.tile_bytes(list(k[fr]))
        return data

# ---------------- a picture ----------------
class Screen:
    def __init__(self, name, pals, split_row=None, font=False, kshift=4, nk=1, phases=(0,), spr_pal=None):
        self.name = name; self.pals = pals; self.split_row = split_row; self.font = font
        self.kshift = kshift; self.nk = nk; self.phases = list(phases)
        self.spr_pal = spr_pal
        self.base = []          # RGB per frame (phase * nk + k)
        self.reveal = []        # (t, row, col, w, h, RGB region source) — tiles shown at frame t
        self.attr_force = {}
        self.extra = []         # named tile cells to export: (name, cx, cy, w)
        self.tx = Pic()         # the overlay layer (text, banners) composited over the base for the final tiles
        self.tx_mask = np.zeros((H, W), bool)
        self.alts = []
        self.digit = None       # (row, col, w): the cell the ROM writes a digit into (w 1: the font, 2: glyph tiles in self.digits)
        self.full = 0           # frame count when the typing is done          # (row, col, w, h, RGB a, RGB b): two looks of a part the ROM switches (a choice)

def build_screen(sc, font_bank_tiles=None, shared_bot=None):
    """shared_bot: a TileSet(1, 256) the bottom (below split_row) takes its tiles from, shared with other pictures (the
    English story panels' text boxes, build-chr.py): their bottom banks are then the same bytes, so one set of banks
    serves them all. The bottom must not change between frames."""
    nfr = len(sc.base)
    # the final look: overlays over every frame (overlays sit on static parts)
    final = []
    for fr in sc.base:
        f = fr.copy(); f[sc.tx_mask] = sc.tx.c[sc.tx_mask]; final.append(f)
    attr, idx = fit(final, sc.pals, sc.attr_force)
    split = sc.split_row if sc.split_row is not None else 30
    hidden = set()
    for (t, r, c, w, h) in sc.reveal:
        for y in range(r, r + h):
            for x in range(c, c + w): hidden.add((x, y))
    font_top = sc.font and sc.split_row is None
    font_bot = sc.font and sc.split_row is not None
    top = TileSet(nfr, 192 if font_top else 256); bot = TileSet(nfr, 192 if font_bot else 256)
    if shared_bot is not None:
        assert not font_bot and sc.split_row is not None
        class _One:   # the shared set, keyed by the frame-0 tile (every frame must show the same)
            def __init__(self, ts): self.ts = ts; self.order = ts.order
            def get(self, key):
                assert all(k == key[0] for k in key), sc.name + ': the shared bottom changes between frames'
                return self.ts.get((key[0],))
            def merge(self, use): assert len(self.ts.order) <= 256, 'shared bottom: too many tiles'; return list(range(len(self.ts.order)))
            def banks(self, fr, base_id=0): return self.ts.banks(0, base_id)
        bot = _One(shared_bot)
    nt = [[0] * 32 for _ in range(30)]
    use_t = {}; use_b = {}
    for cy in range(30):
        for cx in range(32):
            key = tuple(tile_of(idx[f], cx, cy) for f in range(nfr))
            if cy < split: tid = top.get(key); use_t[tid] = use_t.get(tid, 0) + 1
            else: tid = bot.get(key); use_b[tid] = use_b.get(tid, 0) + 1
            nt[cy][cx] = tid
    # what the revealed cells show before their time: the picture without its overlays (mostly blank)
    under = {}
    if hidden and any(sc.tx_mask.any() for _ in [0]):
        bq = None
        for (x, y) in hidden:
            if not sc.base[0][y * 8:y * 8 + 8, x * 8:x * 8 + 8].any(): continue
            if bq is None: bq = [quantize(fr, attr, sc.pals) for fr in sc.base]
            key = tuple(tile_of(bq[f], x, y) for f in range(nfr))
            if y < split: tid = top.get(key); use_t[tid] = use_t.get(tid, 0) + 1
            else: tid = bot.get(key); use_b[tid] = use_b.get(tid, 0) + 1
            under[(x, y)] = tid
    # the alternates' tiles (in the bottom set), quantized with the blocks' palettes
    alt_keys = []
    for (r, c, w, h, ia, ib) in sc.alts:
        ks = []
        for img in (ia, ib):
            q = quantize(img, attr, sc.pals)
            ks.append([bot.get(tuple([tile_of(q, x, y)] * nfr)) for y in range(r, r + h) for x in range(c, c + w)])
        alt_keys.append(ks)
    dig_keys = []
    if getattr(sc, 'digits', None) and sc.digit:
        r0, c0, w = sc.digit
        for img in sc.digits:
            full_img = np.zeros((H, W, 3), np.int16); full_img[r0 * 8:r0 * 8 + 16, c0 * 8:c0 * 8 + 16] = img
            q = quantize(full_img, attr, sc.pals)
            ts = top if r0 < split else bot
            dig_keys.append([ts.get(tuple([tile_of(q, x, y)] * nfr)) for y in (r0, r0 + 1) for x in (c0, c0 + 1)])
    rt = top.merge(use_t); rb = bot.merge(use_b)
    for cy in range(30):
        for cx in range(32):
            nt[cy][cx] = (rt if cy < split else rb)[nt[cy][cx]]
    digs = [[(rt if sc.digit[0] < split else rb)[k] for k in ks] for ks in dig_keys]
    alts = [(r, c, w, h, [rb[k] for k in ks[0]], [rb[k] for k in ks[1]]) for (r, c, w, h, _, _), ks in zip(sc.alts, alt_keys)]
    shown = [[((rt if cy < split else rb)[under[(cx, cy)]] if (cx, cy) in under else 0) if (cx, cy) in hidden else nt[cy][cx] for cx in range(32)] for cy in range(30)]
    for (r, c, w, h) in getattr(sc, 'blank', []):     # parts the ROM writes (font text)
        for y in range(r, r + h):
            for x in range(c, c + w): shown[y][x] = 0
    entries = []
    for (t, r, c, w, h) in sorted(sc.reveal, key=lambda e: e[0]):
        cols = [x for x in range(c, c + w) if any(nt[y][x] for y in range(r, r + h))]
        if not cols: continue
        c0, c1 = min(cols), max(cols) + 1
        entries.append((t, r, c0, c1 - c0, h, [nt[y][x] for y in range(r, r + h) for x in range(c0, c1)]))
    at = bytearray(64)
    for by in range(15):
        for bx in range(16):
            a = int(attr[by, bx]); i = (by // 2) * 8 + bx // 2; sh = ((by & 1) * 2 + (bx & 1)) * 2
            at[i] |= a << sh
    def banks(ts, font):
        out = []
        for f in range(nfr):
            d = ts.banks(f)
            out.append([bytes(d[k * 1024:(k + 1) * 1024]) for k in range(3 if font else 4)])
        return out
    banks_top = banks(top, font_top)
    banks_bot = banks(bot, font_bot) if sc.split_row is not None else None
    print('  %-14s frames %d  top tiles %d  bottom tiles %d  reveal %d' % (sc.name, nfr, len(top.order), len(bot.order) if sc.split_row is not None else 0, len(entries)), file=sys.stderr)
    return dict(sc=sc, digs=digs, alts=alts, nt=shown, nt_full=nt, at=at, entries=entries, banks_top=banks_top, banks_bot=banks_bot, attr=attr, idx=idx, final=final,
                n_top=len(top.order), n_bot=len(bot.order) if sc.split_row is not None else 0)

def shift_ids(r, side, q, p):
    """move the tiles of one side's last, partly used bank (ids 64q..) p places up inside that bank (tools/chrpack.py):
    the nametable, the reveals, the alternates and the digit cells follow"""
    if not p: return
    sc = r['sc']; split = sc.split_row if sc.split_row is not None else 30
    lo = 64 * q
    def mv(t): return t + p if t >= lo else t
    def on(row): return (row < split) == (side == 'top')
    for name in ('nt', 'nt_full'):
        r[name] = [[mv(t) if on(cy) else t for t in row] for cy, row in enumerate(r[name])]
    r['entries'] = [(t, row, c, w, h, [mv(x) for x in tiles] if on(row) else tiles) for (t, row, c, w, h, tiles) in r['entries']]
    if side == 'bot': r['alts'] = [(row, c, w, h, [mv(x) for x in ta], [mv(x) for x in tb]) for (row, c, w, h, ta, tb) in r['alts']]
    if sc.digit and on(sc.digit[0]): r['digs'] = [[mv(x) for x in ks] for ks in r['digs']]
    key = 'banks_' + side
    out = []
    for ks in r[key]:
        ks = list(ks); b = ks[q]
        assert not any(b[(64 - p) * 16:]), 'shift_ids: the bank is fuller than its tile count'
        ks[q] = bytes(p * 16) + b[:(64 - p) * 16]
        out.append(ks)
    r[key] = out

def preview(r, path, frame=0, full=True):
    from PIL import Image
    sc = r['sc']; im = Image.new('RGB', (W, H))
    px = im.load()
    for y in range(H):
        for x in range(W):
            pi = r['attr'][y // 16, x // 16]; v = r['idx'][frame][y, x]
            if not full and (x // 8, y // 8) in {(c, rr) for (t, rr0, c0, w, h, _) in r['entries'] for rr in range(rr0, rr0 + h) for c in range(c0, c0 + w)}: v = 0
            px[x, y] = rgb(sc.pals[pi][v] if v else sc.pals[0][0])
    im.resize((W * 3, H * 3), Image.NEAREST).save(path)

# ---------------- RLE for the nametable ----------------
def rle(data):
    # runs: byte n (1-127: n literal bytes follow; 128+n: next byte repeated n+1 times... up to 128), 0 = end
    out = bytearray(); i = 0; lit = bytearray()
    def flush():
        nonlocal lit
        while lit:
            ch = lit[:127]; out.append(len(ch)); out.extend(ch); lit = lit[127:]
    while i < len(data):
        j = i
        while j < len(data) and data[j] == data[i] and j - i < 128: j += 1
        if j - i >= 3:
            flush(); out.append(0x80 + (j - i - 1)); out.append(data[i]); i = j
        else:
            lit.append(data[i]); i += 1
    flush(); out.append(0)
    return bytes(out)

# ---------------- choosing the palettes ----------------
NES_OK = [c for c in range(64) if (c & 15) < 13 and c not in (0x0D,)] + [0x0F]
def nes_near(col):
    best = None
    for c in NES_OK:
        d = dist(col, rgb(c))
        if best is None or d < best[0]: best = (d, c)
    return best[1]

def auto_pals(frames, bgc, fixed=None, nauto=4, rows=(0, 30), seed=1):
    """pick nauto palettes (3 colours each + the backdrop bgc) for the blocks in rows[0]..rows[1] (tile rows);
    fixed: dict palette index -> [bgc, a, b, c] kept as is. Returns 4 palettes."""
    import itertools, random
    R = random.Random(seed)
    blocks = []
    cmap = {}
    for by in range(rows[0] // 2, (rows[1] + 1) // 2):
        for bx in range(16):
            cnt = {}
            for fr in frames:
                blk = fr[by * 16:by * 16 + 16, bx * 16:bx * 16 + 16].reshape(-1, 3)
                cols, n = np.unique(blk, axis=0, return_counts=True)
                for col, k in zip(cols, n):
                    col = tuple(int(v) for v in col)
                    if col not in cmap: cmap[col] = nes_near(col)
                    cnt[col] = cnt.get(col, 0) + int(k)
            blocks.append(cnt)
    D = {}
    def err(cnt, pal):
        e = 0
        for col, n in cnt.items():
            key = (col, pal)
            if key not in D: D[key] = min(dist(col, rgb(c)) for c in pal)
            e += D[key] * n
        return e
    free = [i for i in range(4) if not (fixed and i in fixed)][:nauto]
    # candidate colours: the NES colours of the image, by area
    area = {}
    for cnt in blocks:
        for col, n in cnt.items():
            c = cmap[col]
            if c != bgc: area[c] = area.get(c, 0) + n
    cand = sorted(area, key=lambda c: -area[c])[:14]
    best_total = None
    for trial in range(6):
        pals = {}
        for i in range(4):
            if fixed and i in fixed: pals[i] = tuple(fixed[i])
        for i in free:
            pals[i] = tuple([bgc] + R.sample(cand, min(3, len(cand))) + [bgc] * max(0, 3 - len(cand)))
        for it in range(8):
            assign = [min(pals, key=lambda i: err(cnt, pals[i])) for cnt in blocks]
            changed = False
            for i in free:
                mine = [blocks[k] for k in range(len(blocks)) if assign[k] == i]
                if not mine: continue
                loc = {}
                for cnt in mine:
                    for col, n in cnt.items():
                        c = cmap[col]
                        if c != bgc: loc[c] = loc.get(c, 0) + n
                lc = sorted(loc, key=lambda c: -loc[c])[:9] or [bgc]
                best = None
                for combo in itertools.combinations(lc + [bgc] * 2, 3) if len(lc) < 3 else itertools.combinations(lc, 3):
                    p = (bgc,) + tuple(combo)
                    e = sum(err(cnt, p) for cnt in mine)
                    if best is None or e < best[0]: best = (e, p)
                if best[1] != pals[i]: pals[i] = best[1]; changed = True
            if not changed: break
        total = sum(min(err(cnt, pals[i]) for i in pals) for cnt in blocks)
        if best_total is None or total < best_total[0]: best_total = (total, dict(pals))
    return [list(best_total[1][i]) for i in range(4)]

# ---------------- emitting ----------------
def emit_pic(r, label, alloc, font_bank):
    """bytes of one picture for the ROM (see src/screens.s pic_load for the layout); alloc(bank bytes) -> CHR bank"""
    sc = r['sc']; nfr = len(sc.base)
    split = sc.split_row is not None
    spr = getattr(sc, 'sprites', None)
    flags = (1 if split else 0) | (2 if sc.font else 0) | (4 if r['alts'] else 0) | (8 if sc.digit else 0) | (16 if spr else 0)
    b = bytearray([flags, nfr, sc.kshift, sc.nk - 1, len(sc.phases)])
    for t in sc.phases[1:]: b += bytes([t & 255, t >> 8])
    for pal in sc.pals: b += bytes(pal)
    spal = [0x0F, 0x0F, 0x30, 0x25, 0x0F, 0x0F, 0x30, 0x16, 0x0F, 0x0F, 0x12, 0x21, 0x0F, 0x0F, 0x17, 0x28]
    spal = getattr(sc, 'spr_pal', None) or spal
    b += bytes(spal)
    font_top = sc.font and not split
    for f in range(nfr):
        ks = [alloc(x) for x in r['banks_top'][f]]
        if font_top: ks.append(font_bank)
        b += bytes(ks)
    if split:
        b.append(sc.split_row)
        for f in range(nfr):
            ks = [alloc(x) for x in r['banks_bot'][f]]
            if sc.font: ks.append(font_bank)
            b += bytes(ks)
    full = getattr(sc, 'full', 0)
    b += bytes([full & 255, full >> 8])
    if spr:      # still sprites over the picture (the title logo's): their R4 bank, then OAM entries (y, tile, attr, x)
        b += bytes([sc.spr_bank, len(spr)])
        for e in spr: b += bytes(e)
    flat = [v for row in r['nt'] for v in row] + list(r['at'])
    b += rle(bytes(flat))
    b.append(len(r['entries']))
    for (t, row, c, w, h, tiles) in r['entries']:
        a = 0x2000 + row * 32 + c
        b += bytes([t & 255, t >> 8, a >> 8, a & 255, w, h]) + bytes(tiles)
    if r['alts']:
        b.append(len(r['alts']))
        for (row, c, w, h, ta, tb) in r['alts']:
            a = 0x2000 + row * 32 + c
            b += bytes([a >> 8, a & 255, w, h]) + bytes(ta) + bytes(tb)
    if sc.digit:
        row, c, w = sc.digit; a = 0x2000 + row * 32 + c
        b += bytes([a >> 8, a & 255, w])
        if w == 2:
            for ks in r['digs']: b += bytes(ks)
    return bytes(b)
