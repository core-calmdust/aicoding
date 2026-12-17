# GHOST TRAIN (PC Engine): the browser version's sprites (bitbox/games/ghost/sprites.js) as PC Engine sprite cells.
#   python3 pcengine/ghost/tools/sprites.py  -> build/spr.pat.bin (16×16 cells, 64 words each), build/spr.pal.bin
#   (16 palettes × 16 VCE words), build/spr.h (the sprites: their parts)
# A sprite is cut into 16×16 cells from its top-left (a part per cell that has pixels); each part has its own palette
# (entry 0 transparent), so a sprite may use more than 15 colours as long as each cell keeps to 15.
import json, subprocess, os, sys
import numpy as np
sys.path.insert(0, os.path.dirname(__file__))
from pcetile import q9, vce, assign_palettes
D = os.path.dirname(__file__); B = D + '/../build'
d = json.loads(subprocess.run(['node', D + '/spritedump.js'], capture_output=True, text=True, check=True).stdout)
PAL, S = d['PAL'], d['S']
def key9(ch):
    h = PAL[ch]; c = q9(np.array([int(h[1:3], 16), int(h[3:5], 16), int(h[5:7], 16)]))
    return int(c[0]) * 64 + int(c[1]) * 8 + int(c[2])
# the screens' own sprites (tools/dump-card.js; palettes of their own after the ride's and the sign's, so the ride's can be
# dimmed under them): the chain also cut at each row from the top (its top cell, clipped where the play area begins)
CJ = json.load(open(B + '/art/card.json'))
UI = {k: v[2] for k, v in CJ['ui'].items() if k != 'chain'}
ch = CJ['ui']['chain'][2][16:32]
for n in range(16): UI['chainc%d' % n] = ['.' * 3] * n + ch[n:]
ANCHOR = {k: (v[0], v[1]) for k, v in CJ['ui'].items()}
S.update(UI)
names = list(S.keys())
cells = []   # (name, cx, cy, 16×16 array of keys (-1 clear))
for nm in names:
    rows = S[nm]; h = len(rows); w = len(rows[0])
    for cy in range(0, h, 16):
        for cx in range(0, w, 16):
            a = np.full((16, 16), -1, np.int32)
            for y in range(16):
                for x in range(16):
                    if cy + y < h and cx + x < w and rows[cy + y][cx + x] != '.': a[y, x] = key9(rows[cy + y][cx + x])
            # (a cell with more than 15 colours: the closest two become one, the rarer taking the commoner)
            while len(np.unique(a[a >= 0])) > 15:
                v, n = np.unique(a[a >= 0], return_counts=True); cnt = dict(zip(v.tolist(), n.tolist()))
                c3 = lambda k: np.array([k >> 6, (k >> 3) & 7, k & 7])
                _, p, q = min((int(((c3(x) - c3(y)) ** 2).sum()), x, y) for x in cnt for y in cnt if x < y)
                r, keep = (p, q) if cnt[p] < cnt[q] else (q, p)
                print('  %s cell %d,%d: colour %03o -> %03o' % (nm, cx, cy, r, keep)); a[a == r] = keep
            if (a >= 0).any(): cells.append((nm, cx, cy, a))
# the BIG JUMP sign's bulbs (dump-shots.js 'dash'): its two rows of 14 lit in turn (game.js: bulb i lit when
# ((frame >> 2) + i) % 5 == 0) by colour, not by sprites: each bulb's pixels become entry DASH_BULB + i % 5 of a palette of
# their own (view2.c writes those five each 4 frames); the cells with bulbs take that palette
BULB = 512                    # (keys from 512: the five bulb entries, shown as the unlit colour in the ROM's palette)
for i, (nm, cx, cy, a) in enumerate(cells):
    if nm != 'dash': continue
    for b in range(14):
        for (bx, by) in ((2 + b * 5, 1), (3 + b * 5, 1), (2 + b * 5, 29), (3 + b * 5, 29)):
            if cx <= bx < cx + 16 and cy <= by < cy + 16: a[by - cy, bx - cx] = BULB + b % 5
sets = [frozenset(int(v) for v in np.unique(a[a >= 0])) for (_, _, _, a) in cells]
g3 = [i for i, c in enumerate(cells) if any(k >= BULB for k in sets[i])]
# (THE MANOR's own pictures, mn*: on two palettes of their own, sprite palettes MN_SPAL.. — the last two that the boss
#  lends for his fight, tools/boss.py NPAL — loaded by manor.c from after the 16 in spr.pal.bin: the world's 8 are full)
MN_SPAL = 11
g4 = [i for i, c in enumerate(cells) if c[0].startswith('mn') and c[0] not in UI and i not in g3]
# (what moves in the backdrops, tools/dump-amb.js: a palette of each theme's own, after THE MANOR's in spr.pal.bin, loaded
#  into sprite palette AMB_SPAL (the lake's AMB_SPAL_LAKE: its moon road has 13) by amb.c at the stage's start)
AMBTH = json.load(open(B + '/art/ambth.json')) if os.path.exists(B + '/art/ambth.json') else {}
g5 = [i for i, c in enumerate(cells) if c[0] in AMBTH and i not in g3]
g4 = [i for i in g4 if i not in g5]
g1 = [i for i, c in enumerate(cells) if c[0] not in UI and i not in g3 and i not in g4 and i not in g5]; g2 = [i for i, c in enumerate(cells) if c[0] in UI]
pals1, ch1 = assign_palettes([sets[i] for i in g1], 15, 8)
NSIGN = 3                     # the bulb sign's palettes (tools/sign.py): lit, dim, hot
pals2, ch2 = assign_palettes([sets[i] for i in g2], 15, 15 - len(pals1) - NSIGN - 1)   # (15: the words and sparks, SPAL_TEXT)
pals3, ch3 = assign_palettes([sets[i] for i in g3], 15, 1)
pals4, ch4 = assign_palettes([sets[i] for i in g4], 15, 16 - MN_SPAL - 3) if g4 else ([], [])
NTH = 16
pals5 = [set() for _ in range(NTH)]
for i in g5: pals5[AMBTH[cells[i][0]]] |= sets[i]
# (the rain's sheets, tools/dump-amb.js ambraw.json: raw 32 × 64 sprites of their theme's palette, written out whole for
#  amb2.c, build/ambraw.h: 8 cells, left then right, top row first)
RAWA = json.load(open(B + '/art/ambraw.json')) if os.path.exists(B + '/art/ambraw.json') else {}
TH16 = ['midway', 'carousel', 'mirror', 'circus', 'lake', 'tunnel', 'clock', 'belfry', 'ferris', 'stars', 'pier', 'storm', 'grave', 'halls', 'attic', 'manor']
for nm, r in RAWA.items():
    for row in r['rows']:
        for ch in row:
            if ch != '.': pals5[TH16.index(r['th'])].add(key9(ch))
for t, p in enumerate(pals5): assert len(p) <= 15, 'the backdrop things of theme %d: %d colours' % (t, len(p))
AMB_SPAL, AMB_SPAL_LAKE = 13, 12
choice = [0] * len(cells)
for j, i in enumerate(g1): choice[i] = ch1[j]
for j, i in enumerate(g2): choice[i] = len(pals1) + NSIGN + ch2[j]
DASH_PAL = len(pals1) + NSIGN + len(pals2)
for j, i in enumerate(g3): choice[i] = DASH_PAL
pals = pals1 + [set()] * NSIGN + pals2 + pals3
NP = len(pals); pals += pals4
for j, i in enumerate(g4): choice[i] = NP + ch4[j]
DASH_BULB = 1 + sorted(pals3[0]).index(BULB)
MKEY = key9('m')
g4s = set(g4); g5s = set(g5)
lut = [{k: i + 1 for i, k in enumerate(sorted(p))} for p in pals]
lut5 = [{k: i + 1 for i, k in enumerate(sorted(p))} for p in pals5]
rawh = ['/* generated by tools/sprites.py: the rain\'s sheets (amb2.c; its bank 34) */', '#pragma once']
for nm, r in RAWA.items():
    L = lut5[TH16.index(r['th'])]; rows = r['rows']; words = []
    for cy in range(0, len(rows), 16):
        for cx in range(0, len(rows[0]), 16):
            for plane in range(4):
                for y in range(16):
                    v = 0
                    for x in range(16):
                        ch = rows[cy + y][cx + x]
                        if ch != '.' and (L[key9(ch)] >> plane) & 1: v |= 0x8000 >> x
                    words.append(v)
    rawh.append('AMB2SEC static const u16 AR_%s[%d] = { %s };' % (nm.upper(), len(words), ', '.join(map(str, words))))
open(B + '/ambraw.h', 'w').write('\n'.join(rawh) + '\n')
pat = []; patidx = {}; parts = []
for i, (nm, cx, cy, a) in enumerate(cells):
    L = lut5[AMBTH[nm]] if i in g5s else lut[choice[i]]; words = []
    for plane in range(4):
        for y in range(16):
            v = 0
            for x in range(16):
                k = a[y, x]
                if k >= 0 and (L[int(k)] >> plane) & 1: v |= 0x8000 >> x
            words.append(v)
    t = tuple(words)
    if t not in patidx: patidx[t] = len(pat); pat.append(t)
    parts.append((nm, cx, cy, patidx[t], (AMB_SPAL_LAKE if AMBTH[nm] == 4 else AMB_SPAL) if i in g5s else MN_SPAL + choice[i] - NP if i in g4s else choice[i]))
# (THE MANOR's composites, drawn by manorv.c with spr_puta from tables in its own bank 28 (build/mnspr.h), one call
#  each in place of several: the chimney's smoke, its four puffs game.js draws t, t + 12, t + 24, t + 36 frames old, by
#  the frames mod 12 and whether it runs (MNC 0-23, from the house's anchor + MNSMK_X, _Y; the puffs' pictures are no
#  sprites of their own); the wheels' spokes, q 0-3, with the dust they throw up while it runs, p 0-4 (both wheels have
#  the same, 60 px apart), 5 none (MNC 24 + q · 6 + p, from the anchor + (-7, 82)); an open window with its shutters
#  (MNC 48, 49 lit), from the window's middle + (-15, -9))
MNC = []
def take(nm):
    ps = [q for q in parts if q[0] == nm]; assert ps, nm; return ps
def comp(pieces):
    out = []
    for (nm, dx, dy) in pieces:
        for (_, cx, cy, c, pl) in take(nm): assert 0 <= cx + dx < 256 and 0 <= cy + dy < 256; out.append((cx + dx, cy + dy, c, pl))
    MNC.append(out)
SMK = {nm: take(nm) for nm in sorted(set(q[0] for q in parts)) if nm.startswith('mnsmoke')}
def puff(run, t): return (70 - (t - (t >> 3) + (t >> 5) if run else (t >> 2) + (t >> 5) + (t >> 6)) - 8, -6 - (t >> 1) - 8)
MNSMK_X = min(puff(r, t)[0] for r in (0, 1) for t in range(48)); MNSMK_Y = min(puff(r, t)[1] for r in (0, 1) for t in range(48))
for run in (0, 1):
    for ph in range(12):
        comp([('mnsmoke%d%d' % (run, (ph + 12 * k) >> 3), puff(run, ph + 12 * k)[0] - MNSMK_X, puff(run, ph + 12 * k)[1] - MNSMK_Y) for k in range(4)])
for q in range(4):
    for p in range(6): comp([('mnspk%d' % q, 17, 0), ('mnspk%d' % q, 77, 0)] + ([('mndust%d' % p, 0, 7), ('mndust%d' % p, 60, 7)] if p < 5 else []))
for o in ('mnwino', 'mnwinoh'): comp([(o, 7, 1), ('mnshut', 0, 0), ('mnshut', 25, 0)])
# (what moves in the backdrops: no sprite ids of their own (spr_put's 512 are taken), but tables in bank 33 for amb.c,
#  drawn with spra.s spr_puta: AS_<NAME>, its parts from AS_O, AS_N of them, its width AS_W)
AMBN = [nm for nm in names if nm in AMBTH]; ao = []; o = 0
for nm in AMBN: ao.append(o); o += 5 * len(take(nm))
open(B + '/ambspr.h', 'w').write('\n'.join([
    '/* generated by tools/sprites.py: the backdrops\' moving things (amb.c only; its bank 33) */', '#pragma once'] +
    ['#define AS_%s %d' % (nm.upper(), i) for i, nm in enumerate(AMBN)] + [
    'AMBSEC static const u16 AS_O[%d] = { %s };' % (max(1, len(AMBN)), ', '.join(map(str, ao)) or '0'),
    'AMBSEC static const u8 AS_N[%d] = { %s };' % (max(1, len(AMBN)), ', '.join(str(len(take(nm))) for nm in AMBN) or '0'),
    'AMBSEC static const u8 AS_W[%d] = { %s };' % (max(1, len(AMBN)), ', '.join(str(len(S[nm][0])) for nm in AMBN) or '0'),
    'AMBSEC static const u8 AS_P[%d] = {' % max(1, o)] + ['  %d, %d, %d, %d, %d,' % (cx, cy, c & 255, c >> 8, pl) for nm in AMBN for (_, cx, cy, c, pl) in take(nm)] + (['0'] if not o else []) + ['};']) + '\n')
gone = set(SMK) | {'mnspk%d' % q for q in range(4)} | {'mndust%d' % p for p in range(5)} | set(AMBN)
parts = [q for q in parts if q[0] not in gone]; names = [nm for nm in names if nm not in gone]
mo = []; o = 0
for c in MNC: mo.append(o); o += 5 * len(c)
open(B + '/mnspr.h', 'w').write('\n'.join([
    '/* generated by tools/sprites.py: THE MANOR\'s composites (manorv.c only; its bank 28) */', '#pragma once',
    '#define MNSMK_X %d\n#define MNSMK_Y %d' % (MNSMK_X, MNSMK_Y), '#define MNC_WHEEL 24\n#define MNC_WINO 48',
    'static const u16 MNC_O[%d] TABSEC = { %s };' % (len(MNC), ', '.join(map(str, mo))),
    'static const u8 MNC_N[%d] TABSEC = { %s };' % (len(MNC), ', '.join(str(len(c)) for c in MNC)),
    'static const u8 MNC_P[%d] TABSEC = {' % o] + ['  %d, %d, %d, %d, %d,' % (x, y, c & 255, c >> 8, pl) for cc in MNC for (x, y, c, pl) in cc] + ['};']) + '\n')
# the cells packed (src/spra.s spr_unz): a cell's 64 words as items, each one byte then its words:
#   0x01-0x40  n words as they are (a block transfer);  0x81-0xC0  n words 0;  0x00  the end.
# The parse: the fewest cycles (spr_unz: about 74 + 12 a word as they are, 30 + 10 a word of 0s) + 8 a byte. The file:
# u16 per cell, its offset / 2 (cells at even offsets: its bank from the file's first, << 12 | the offset there / 2);
# then the cells, none across a bank
def unz(w):
    n = len(w); cost = [0] * (n + 1); how = [None] * (n + 1)
    for i in range(n - 1, -1, -1):
        cost[i] = 1 << 30
        for l in range(1, min(64, n - i) + 1):
            if w[i + l - 1] != 0: break
            c = 30 + 10 * l + 8 + cost[i + l]
            if c < cost[i]: cost[i] = c; how[i] = (1, l)
        for l in range(1, min(64, n - i) + 1):
            c = 74 + 12 * l + 8 * (1 + 2 * l) + cost[i + l]
            if c < cost[i]: cost[i] = c; how[i] = (0, l)
    out = bytearray(); i = 0
    while i < n:
        z, l = how[i]; out.append(0x80 + l if z else l)
        if not z:
            for v in w[i:i + l]: out += bytes((v & 255, v >> 8))
        i += l
    out.append(0)
    assert len(out) <= 255
    return bytes(out)
def unz_check(b, w):
    o = 0; r = []
    while b[o]:
        c = b[o]; o += 1
        if c & 0x80: r += [0] * (c & 0x7F)
        else: r += [b[o + 2 * j] | b[o + 2 * j + 1] << 8 for j in range(c)]; o += 2 * c
    assert r == list(w) and o == len(b) - 1
packed = [unz([int(v) for v in p]) for p in pat]
for b, p in zip(packed, pat): unz_check(b, [int(v) for v in p])
data = bytearray(2 * len(packed)); tab = []
for b in packed:
    data += bytes(len(data) & 1); o = len(data)
    if (o >> 13) != ((o + len(b) - 1) >> 13): data += bytes(8192 - (o & 8191)); o = len(data)
    tab.append(o >> 1); data += b
assert len(data) <= 1 << 17
for i, e in enumerate(tab): data[2 * i:2 * i + 2] = bytes((e & 255, e >> 8))
assert len(tab) * 2 <= 8192
open(B + '/spr.pat.bin', 'wb').write(bytes(data))
pw = []
for p in pals[:NP]: pw += [0] + [vce(((k >> 6), (k >> 3) & 7, k & 7)) for k in (MKEY if k >= BULB else k for k in sorted(p))] + [0] * (15 - len(p))
pw += [0] * (256 - len(pw))
for p in pals4: pw += [0] + [vce(((k >> 6), (k >> 3) & 7, k & 7)) for k in sorted(p)] + [0] * (15 - len(p))   # (THE MANOR's: after the 16)
AMB_PAL0 = len(pw) // 16
for p in pals5: pw += [0] + [vce(((k >> 6), (k >> 3) & 7, k & 7)) for k in sorted(p)] + [0] * (15 - len(p))   # (each theme's backdrop things: after THE MANOR's)
open(B + '/spr.pal.bin', 'wb').write(np.array(pw, '<u2').tobytes())
# the header: SP_<NAME> ids, SPR[id] = { w, h, n, first }, SPART[] = { dx, dy, cell, pal }
cid = lambda nm: 'SP_' + nm.upper()
out = ['/* generated by tools/sprites.py from bitbox/games/ghost/sprites.js: do not edit */', '#pragma once', '#include "../src/hw.h"',
       'typedef struct { u8 w, h, n; u16 first; } SprDef;', 'typedef struct { u8 dx, dy; u16 cell; u8 pal; } SprPart;',
       '#define SPR_CELLS %d' % len(pat), '#define SPR_PALS %d' % NP, '#define MN_SPAL %d   /* THE MANOR\'s pictures\' palettes (MN_NPAL), after the 16 in spr.pal.bin */' % MN_SPAL, '#define MN_NPAL %d' % len(pals4), '#define AMB_PAL0 %d   /* the themes\' backdrop things\' palettes (16, amb.c) in spr.pal.bin */' % AMB_PAL0, '#define AMB_SPAL %d\n#define AMB_SPAL_LAKE %d' % (AMB_SPAL, AMB_SPAL_LAKE), '#define SPR_WPALS %d   /* the ride\'s (dimmed at the station) */' % len(pals1),
       '#define SIGN_PAL %d   /* the bulb sign\'s three (tools/sign.py) */' % len(pals1),
       '#define DASH_PAL %d   /* the BIG JUMP sign\'s bulbs: entries DASH_BULB .. +4 (view2.c) */' % DASH_PAL, '#define DASH_BULB %d' % DASH_BULB,
       '#define DASH_ON 0x%03X   /* (lit, unlit: VCE words) */' % vce(((key9('7') >> 6), (key9('7') >> 3) & 7, key9('7') & 7)),
       '#define DASH_OFF 0x%03X' % vce(((MKEY >> 6), (MKEY >> 3) & 7, MKEY & 7))]
out += ['#define CA_%s_X %d\n#define CA_%s_Y %d' % (k.upper(), a[0], k.upper(), a[1]) for k, a in ANCHOR.items()]
out += ['enum {']
out += ['  %s,' % cid(nm) for nm in names] + ['  SP_COUNT', '};', '/* (the tables live in overlay bank 25: spr_put maps it at 0x8000 while it reads them) */', '#define SPR_TAB_BANK 25   /* (spra.s spr_put has it too) */']
first = 0; defs = []
for nm in names:
    ps = [p for p in parts if p[0] == nm]
    defs.append((len(S[nm][0]), len(ps), first * 5, nm)); first += len(ps)

# (a sprite of one cell: its ROM cell | palette << 12, for drawing it many times a frame from one look-up, spr.c cell_of)
for nm in names:
    ps = [p for p in parts if p[0] == nm]
    if len(ps) == 1 and ps[0][1] == 0 and ps[0][2] == 0: assert ps[0][3] < 4096; out.append('#define SP1_%s 0x%04X' % (nm.upper(), ps[0][3] | (ps[0][4] << 12)))
# (the tables, for spra.s spr_put: by the sprite, a table each of its width, its parts' count and the offset of its
#  first part in spr_tparts, low and high byte; spr.c alone defines them)
SEC = '__attribute__((section(".rom_bank25.rodata"), used))'
out += ['#ifdef SPR_TABLES']
for nmv, k in (('spr_tw', 0), ('spr_tn', 1)): out += ['const u8 %s[SP_COUNT] %s = { %s };' % (nmv, SEC, ', '.join(str(d[k]) for d in defs))]
out += ['const u8 spr_tol[SP_COUNT] %s = { %s };' % (SEC, ', '.join(str(d[2] & 255) for d in defs))]
out += ['const u8 spr_toh[SP_COUNT] %s = { %s };' % (SEC, ', '.join(str(d[2] >> 8) for d in defs))]
out += ['const SprPart spr_tparts[%d] %s = {' % (len(parts), SEC)]
out += ['  { %d, %d, %d, %d },' % (cx, cy, c, pl) for (_, cx, cy, c, pl) in parts] + ['};', '#endif']
assert len(defs) <= 512
open(B + '/spr.h', 'w').write('\n'.join(out) + '\n')
print('sprites', len(names), 'parts', len(parts), 'cells', len(pat), 'palettes', NP, '+ manor', len(pals4))
