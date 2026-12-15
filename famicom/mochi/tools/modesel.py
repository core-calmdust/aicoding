# PETTANTAN! (Famicom): the mode select screen as the arcade version draws it since 12-13 (bitbox/games/mochi/select.js
# + bitbox/js/modesel.js, PR #6259), fitted to the Famicom (こあ2 2026-12-13「コンソール版：難易度選択をアーケード基準に
# 容量的に可能であったら」). The pictures come from tools/modesel-art.js (the arcade helpers drawing at this layout);
# here they become a picture for pics.s (nametable, palettes, CHR banks above / below a split) and the tables of
# src/select.s (the parts it rewrites: each plaque's washi look, the ribbon under the window, the shoji's steps).
#
# Palettes (the window's inside is colour 0, everything else 1-3, so the scenes' sprites, drawn behind the background,
# show only inside the circle: the browser clips them to it):
#   P0 lacquer (a plaque not chosen)  P1 washi (the chosen one; same tiles for the name and first line, only the
#   palette and its wave strip / second line / seal square change)  P2 warm (ring, title, veranda, BEST)
#   P3 moon (the moon, the hill, the shoji)
# CHR: R0-R1 are the same two banks above and below the split, R2-R3 each part's own (6 banks). The rows next to
# the split use only the shared banks, so the moment the IRQ lands in its line does not matter.
import os, sys, json, subprocess
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from nespal import arc, dist
import bgart, spritegfx

SPLIT = int(os.environ.get('MS_SPLIT', 15))
BG = 0x0F
NIGHT = int(os.environ.get('MS_NIGHT', '04'), 16)    # colour 1 of every palette: the night shows through all of them
LAQ = int(os.environ.get('MS_LAQ', '00'), 16)
RING = int(os.environ.get('MS_RING', '27'), 16)
PALS = [[BG, NIGHT, LAQ, 0x10], [BG, NIGHT, 0x38, 0x16], [BG, NIGHT, 0x07, 0x27], [BG, NIGHT, RING, 0x38]]
# arcade letters -> colour index, per palette (anything else: the nearest of 1-3). '1' is the night everywhere,
# '0' black (the dark of the sky's top, shadows)
ROLE = [
    {'1': 1, '0': 1, 'f': 0, 'I': 2, 'H': 3, 'v': 2, '8': 3, '9': 3, 'F': 3, '7': 3, '3': 3, '5': 3, 'E': 3},
    {'1': 1, '0': 0, 'f': 0, 'H': 0, 'F': 0, 'r': 3, 'D': 2, '7': 2, 'E': 2, 'q': 3, 'p': 3, 's': 3, 'm': 3},
    {'1': 1, '0': 0, 'I': 2, '9': 3, 'f': 2, 'e': 3, 'd': 3, 'F': 3, 'r': 2, 'm': 3, 'n': 3, 'l': 3, 'o': 2, '7': 3, 'E': 3, 'D': 3},
    {'1': 1, '0': 0, 'f': 0, 'k': 0, 'j': 2, 'I': 1, 'e': 2, 'd': 2, 'F': 2, 'E': 2, 'n': 3, 'o': 2, 'r': 2,
     'D': 3, '7': 3, 'l': 3, 'm': 0, '9': 3},
]
SITE = None

def site_pal():
    global SITE
    if SITE is None:
        js = ("global.window=global;require(%r);const fs=require('fs');const b=new Uint8Array(16+32768+8192);b.set([0x4E,0x45,0x53,0x1A,2,1]);const n=new RetroNES(b);"
              "const p=n.palette,o=[];for(let i=0;i<64;i++){const v=p[i];o.push([v&255,(v>>8)&255,(v>>16)&255]);}"
              "process.stdout.write(JSON.stringify(o));") % os.path.join(HERE, '../../../arcade/retro/nes/nes.js')
        try: SITE = json.loads(subprocess.check_output(['node', '-e', js], stderr=subprocess.DEVNULL))
        except Exception: SITE = None
    return SITE

_idx = {}
def cidx(ch, p):
    if ch == '2' or ch == '.': return 0
    k = (ch, p)
    if k not in _idx:
        r = ROLE[p].get(ch)
        if r is None:
            from nespal import rgb
            c = arc(ch); r = min(range(1, 4), key=lambda i: dist(c, rgb(PALS[p][i])))
        _idx[k] = r
    return _idx[k]

def load_art():
    J = json.loads(subprocess.check_output(['node', os.path.join(HERE, 'modesel-art.js')]))
    W, H = J['W'], J['H']
    L = {k: v for k, v in J['layers'].items()}
    return J['geo'], L, W, H

def build():
    geo, L, W, H = load_art()
    def comp(names):
        g = ['.'] * (W * H)
        for n in names:
            s = L[n]
            for i, ch in enumerate(s):
                if ch != '.': g[i] = ch
        return g
    PLR = [(geo['Y0'] + i * geo['PITCH']) // 8 for i in range(4)]       # each plaque's first row
    def plq(cy):
        for i, r0 in enumerate(PLR):
            if r0 - 1 <= cy <= r0 + 5: return i, cy - r0
        return None
    # the cells a plaque's washi look rewrites: its top row, its bottom row, the seal square
    def washi_cell(cx, cy):
        q = plq(cy)
        if not q or cx > 21: return False
        i, dr = q
        return dr == 0 or dr == 4      # (the seal is sprites)
    base = comp(['base00'] + ['pl%da' % i for i in range(4)])
    # attributes: the plaques' blocks lacquer (the chosen one's swapped to washi by the ROM); under the window: the
    # ribbon's rows washi, the best line warm; the rest the best fit
    attr = [[0] * 16 for _ in range(15)]
    pblocks = [[] for _ in range(4)]
    for by in range(15):
        for bx in range(16):
            x0, y0 = bx * 16, by * 16
            hit = [i for i in range(4) if x0 < geo['X0'] + geo['CW'] and geo['Y0'] + i * geo['PITCH'] <= y0 + 15 and y0 <= geo['Y0'] + i * geo['PITCH'] + geo['CH']]
            if hit:
                attr[by][bx] = 0; pblocks[hit[0]].append((bx, by)); continue
            if x0 >= 176 and by == geo['RIB_Y'] // 16: attr[by][bx] = 1; continue
            if x0 >= 176 and by in (geo['BEST_Y'] // 16, geo['CONT_Y'] // 16): attr[by][bx] = 2; continue
            # the moon window (ring, inside, shoji): P3; the title, the veranda and the hint: P2; the night: P0
            near = ((max(x0, min(geo['CX'], x0 + 15)) - geo['CX']) ** 2 + (max(y0, min(geo['CY'], y0 + 15)) - geo['CY']) ** 2) ** 0.5
            if near <= geo['R'] + geo['RW']: attr[by][bx] = 3; continue
            if by <= 1 or y0 + 15 >= geo['VER_Y'] - 14: attr[by][bx] = 2; continue
            attr[by][bx] = 0
    def cell(g, cx, cy, p):
        return tuple(cidx(g[(cy * 8 + y) * W + cx * 8 + x], p) for y in range(8) for x in range(8))
    def pal_at(cx, cy): return attr[cy // 2][cx // 2]
    # ---- the base nametable (all plaques lacquer, nothing under the window but the night)
    nt = [[cell(base, cx, cy, pal_at(cx, cy)) for cx in range(32)] for cy in range(30)]
    # ---- the plaques' washi looks: cells (row, col) -> tile
    washi = []
    for i in range(4):
        g = comp(['base00'] + ['pl%d%s' % (k, 'b' if k == i else 'a') for k in range(4)])
        cells = {}
        for cy in range(30):
            for cx in range(32):
                if washi_cell(cx, cy) and plq(cy)[0] == i:
                    t = cell(g, cx, cy, 1)
                    if t != nt[cy][cx]: cells[(cy, cx)] = t
        washi.append(cells)
    # ---- under the window, per mode: rows of the ribbon and the best line (cols 21-31)
    UR0, UR1, UR2 = geo['RIB_Y'] // 8, geo['BEST_Y'] // 8, geo['CONT_Y'] // 8
    under = []
    for i in range(4):
        layers = ['base00', 'rib%d' % i] + (['new0'] if i == 3 else ['crown', 'cont'])   # (row UR2: the continues, 2026-12-15)
        g = comp(layers + ['pl%da' % k for k in range(4)])
        under.append({(cy, cx): cell(g, cx, cy, pal_at(cx, cy)) for cy in list(range(UR0, UR1 + 1)) + [UR2] for cx in range(21, 32)})
    newl = [{(UR1, cx): cell(comp(['base00', n]), cx, UR1, pal_at(cx, UR1)) for cx in range(21, 32)} for n in ('new0', 'new1', 'cleared')]
    # the six digits of the best score, written by the ROM after the crown (row UR1)
    dg = comp(['digits'])
    digits = []
    for d in range(10):
        g = ['1'] * (W * H)
        for y in range(8):
            for x in range(8):
                ch = dg[y * W + d * 8 + x]
                if ch != '.': g[(UR1 * 8 + y) * W + x] = ch
        digits.append(cell(g, 0, UR1, 2))
    # ---- the shoji's steps over the window (rows / cols of the window's inside)
    shoji = []
    for j in range(1, len(geo['SHO_STEPS'])):
        g = comp(['base00', 'sho%d' % j] + ['pl%da' % k for k in range(4)])
        cs = {}
        for cy in range(7, 18):
            for cx in range(22, 32):
                t = cell(g, cx, cy, pal_at(cx, cy))
                if t != nt[cy][cx]: cs[(cy, cx)] = t
        shoji.append(cs)
    # ---- the hint's arrows nudged a dot outwards (every 16 frames, modesel.js hint)
    g = comp(['base01'] + ['pl%da' % k for k in range(4)])
    nudge = {(cy, cx): cell(g, cx, cy, pal_at(cx, cy)) for cy in range(geo['VER_Y'] // 8, 30) for cx in range(32)}
    nudge = {k: t for k, t in nudge.items() if t != nt[k[0]][k[1]]}
    # ---- the tiles of each part (above / below the split), and which must be in the shared banks
    top, bot = set(), set()
    def add(cy, t):
        (top if cy < SPLIT else bot).add(t)
    for cy in range(30):
        for cx in range(32): add(cy, nt[cy][cx])
    for d in washi + under + newl + shoji + [nudge]:
        for (cy, cx), t in d.items(): add(cy, t)
    for t in digits: bot.add(t)
    must = (top & bot)
    for cy in (SPLIT - 1, SPLIT):
        for cx in range(32): must.add(nt[cy][cx])
        for d in washi + under + newl + shoji + [nudge]:
            for (r, c), t in d.items():
                if r == cy: must.add(t)
    blank = tuple([0] * 64)
    must.discard(blank)
    t_own = sorted(top - must - {blank}); b_own = sorted(bot - must - {blank})
    shared = [blank] + sorted(must)
    # fill the shared banks up from the bigger side's own tiles
    while len(shared) < 128 and (len(t_own) > 128 or len(b_own) > 128):
        if len(t_own) > 128: shared.append(t_own.pop())
        else: shared.append(b_own.pop())
    stat = 'select: tiles above %d, below %d, shared %d (of 128), own above %d, below %d (of 128 each)' % (len(top), len(bot), len(shared), len(t_own), len(b_own))
    print(stat, file=sys.stderr)
    if not os.environ.get('MS_NOFIT') and (len(shared) > 128 or len(t_own) > 128 or len(b_own) > 128): raise SystemExit('the mode select does not fit its CHR banks: ' + stat)
    tid_top, tid_bot = {}, {}
    for i, t in enumerate(shared): tid_top[t] = tid_bot[t] = i
    for i, t in enumerate(t_own): tid_top[t] = 128 + i
    for i, t in enumerate(b_own): tid_bot[t] = 128 + i
    def tid(cy, t): return (tid_top if cy < SPLIT else tid_bot)[t]
    def bank(tiles):
        b = bytearray(1024)
        for i, t in enumerate(tiles[:64]): b[i * 16:(i + 1) * 16] = bgart.tile_bytes(list(t))
        return bytes(b)
    banks_top = [bank(shared[:64]), bank(shared[64:128]), bank(t_own[:64]), bank(t_own[64:128])]
    banks_bot = [banks_top[0], banks_top[1], bank(b_own[:64]), bank(b_own[64:128])]
    ntid = [[tid(cy, nt[cy][cx]) for cx in range(32)] for cy in range(30)]
    at = bytearray(64)
    for by in range(15):
        for bx in range(16):
            a = attr[by][bx]; i = (by // 2) * 8 + bx // 2; sh = ((by & 1) * 2 + (bx & 1)) * 2
            at[i] |= a << sh
    def runs(d):          # {(row, col): tile} -> [(row, col, [tile ids])] of consecutive cells
        out = []
        for (cy, cx) in sorted(d):
            if out and out[-1][0] == cy and out[-1][1] + len(out[-1][2]) == cx: out[-1][2].append(tid(cy, d[(cy, cx)]))
            else: out.append((cy, cx, [tid(cy, d[(cy, cx)])]))
        return out
    shu = sorted({k for d in shoji for k in d})
    def atr_runs(sel):    # the plaques' attribute bytes with plaque sel washi: as runs in rows 30-31 ($23C0 + i)
        a = [row[:] for row in attr]
        for (bx, by) in pblocks[sel]: a[by][bx] = 1
        d = {}
        for ay in range(8):
            for ax in range(8):
                blocks = [(ax * 2 + i, ay * 2 + j) for j in (0, 1) for i in (0, 1)]
                if not any(b in pb for pb in pblocks for b in blocks): continue
                v = 0
                for (bx, by) in blocks:
                    if by < 15: v |= a[by][bx] << (((by & 1) * 2 + (bx & 1)) * 2)
                i = ay * 8 + ax; d[(30 + i // 32, i % 32)] = v
        out = []
        for (r, c) in sorted(d):
            if out and out[-1][0] == r and out[-1][1] + len(out[-1][2]) == c: out[-1][2].append(d[(r, c)])
            else: out.append((r, c, [d[(r, c)]]))
        return out
    res = dict(geo=geo, nt=ntid, at=at, banks_top=banks_top, banks_bot=banks_bot, attr=attr, pblocks=pblocks,
               washi=[runs(d) for d in washi], washi_base=[runs({k: nt[k[0]][k[1]] for k in d}) for d in washi],
               under=[runs(d) for d in under], newl=[runs(d) for d in newl], digits=[tid_bot[t] for t in digits],
               shoji=[runs({k: d.get(k, nt[k[0]][k[1]]) for k in shu}) for d in [{}] + shoji],   # each state whole: 0 open
               atr=[atr_runs(s) for s in range(4)],
               nudge=[runs({k: nt[k[0]][k[1]] for k in nudge}), runs(nudge)],
               split=SPLIT, stat=stat)
    res['preview'] = (nt, attr, washi, under, shoji)
    return res

def emit_pic(r, alloc):
    """the picture's bytes for pics.s (the layout of screens.emit_pic: split, no font, one frame)"""
    from screens import rle
    b = bytearray([1, 1, 0, 0, 1])
    for p in PALS: b += bytes(p)
    sp = []
    for q in spritegfx.SPAL: sp += [0x0F] + list(q)
    b += bytes(sp)
    b += bytes(alloc(x) for x in r['banks_top'])
    b.append(r['split'])
    b += bytes(alloc(x) for x in r['banks_bot'])
    b += bytes([0, 0])
    b += rle(bytes([v for row in r['nt'] for v in row] + list(r['at'])))
    b.append(0)
    return bytes(b)

def asm(r, spr_bank, spr_meta):
    """src/gen/modesel.inc: the select's tables for src/select.s (SCREENS bank)"""
    import modesel_spr
    g = r['geo']
    L = ['; generated by tools/build-chr.py (tools/modesel.py) — do not edit']
    for k in ('CX', 'CY', 'R', 'X0', 'Y0', 'CW', 'CH', 'PITCH', 'GY', 'BEST_Y'):
        L.append('MS_%s = %d' % (k, g[k]))
    L.append('MS_DIGR = %d   ; the best score digits: row, first column' % (g['BEST_Y'] // 8))
    L.append('MS_DIGC = %d' % (g['BEST_X'] // 8 + 1))
    L.append('CHR_SELSPR = %d' % spr_bank)
    L.append('.segment "SCREENS"')
    # coming in (select.js / modesel.js): the title drops 30 dots over frames 0-16, each plaque slides in from 220 dots
    # left (176 here, the screen's 4:5) over 16 frames from frame 4 + 5 i, both eased out (cubic). The title's offset
    # skips 1: a split one line above the first plaque's would come too close to its own.
    out = lambda k: 1 - (1 - k) ** 3
    drop = [round((1 - out(t / 16)) * 30) for t in range(17)]
    drop = [0 if v == 1 else v for v in drop]
    L.append('ms_tdrop: .byte ' + ', '.join(map(str, drop)))
    L.append('ms_slide: .byte ' + ', '.join(str(round((1 - out(u / 16)) * 176)) for u in range(17)))
    lists = []
    def lst(name, rs):
        lists.append((name, rs)); return name
    groups = {
        'washi': [lst('msr_w%d' % i, x) for i, x in enumerate(r['washi'])],
        'lacq': [lst('msr_l%d' % i, x) for i, x in enumerate(r['washi_base'])],
        'under': [lst('msr_u%d' % i, x) for i, x in enumerate(r['under'])],
        'newl': [lst('msr_n%d' % i, x) for i, x in enumerate(r['newl'])],
        'atr': [lst('msr_a%d' % i, x) for i, x in enumerate(r['atr'])],
        'sho': [lst('msr_s%d' % i, x) for i, x in enumerate(r['shoji'])],
        'nud': [lst('msr_h%d' % i, x) for i, x in enumerate(r['nudge'])],
    }
    for gname, names in groups.items():
        L.append('ms_%s_lo: .byte %s' % (gname, ', '.join('<' + n for n in names)))
        L.append('ms_%s_hi: .byte %s' % (gname, ', '.join('>' + n for n in names)))
    L.append('ms_dig: .byte ' + ', '.join(map(str, r['digits'])))
    import math
    R = g['R']
    L.append('ms_hw: .byte ' + ', '.join(str(int(math.sqrt(R * R - d * d))) for d in range(R)) + '   ; the window inside: half width per dy')
    def tab(name, vals, note=''): L.append('%s: .byte %s%s' % (name, ', '.join(str(v & 255) for v in vals), ('   ; ' + note) if note else ''))
    tab('ms_hop', [round(math.sin(i / 8 * math.pi) * 7) for i in range(8)], 'the cursor hops to its plaque')
    tab('ms_gj', [round(math.sin(i / 10 * math.pi) * 9) if i < 10 else 0 for i in range(16)], 'her jumps of joy on GO')
    tab('ms_bob', [round(3 + 3 * math.sin(i / 32 * 2 * math.pi)) for i in range(32)])
    tab('ms_jn', [round(math.sin(i / 18 * math.pi) * 12) for i in range(18)], 'NORMAL: her jump over the hill')
    tab('ms_jt', [round(math.sin(i / 24 * math.pi) * 16) for i in range(24)], 'TUTORIAL: her practice jump')
    tab('ms_kh', [round(abs(math.sin(i * 9 / 28 * math.pi / 9)) * 14) for i in range(28)], 'ARCADE: the kasa-obake hops')
    # the GO seal's sparks: 6 rays for 10 frames, from the seal's centre, as offsets of the spark cell's top-left
    ray = []
    for f in range(10):
        rr = 10 + f * 2
        for k in range(6):
            a = k / 6 * 2 * math.pi - math.pi / 2
            ray += [round(math.cos(a) * rr) + 8 - 3, round(math.sin(a) * rr) + 8 - 2]
    tab('ms_ray', ray, 'dx, dy from the seal')
    for name, rs in lists:
        L.append('%s:   ; row, column, n, tiles ... $FF' % name)
        for (cy, cx, ids) in rs: L.append('  .byte %d, %d, %d, %s' % (cy, cx, len(ids), ', '.join(map(str, ids))))
        L.append('  .byte $FF')
    L += modesel_spr.asm(spr_meta)
    # the game's actors in the scenes (their tables are in the GAME bank): copies here
    gm = spritegfx.build()['meta']
    L += [l.replace('ms_', 'msg_', 1) for l in spritegfx.asm_meta(gm, GAME_ACTORS)[2:]]
    return L
GAME_ACTORS = ['tg_idle0', 'tg_idle1', 'tg_fly0', 'tg_fly1', 'wisp0', 'wisp1', 'tanuki0', 'tanuki1', 'kasa0', 'kasa1', 'oni0']

def preview(r, path, sel=1, mode=1, sho=0):
    from PIL import Image
    P = site_pal()
    from nespal import rgb
    col = (lambda c: tuple(P[c])) if P else rgb
    nt, attr, washi, under, shoji = r['preview']
    g = [row[:] for row in nt]
    for (cy, cx), t in washi[sel].items(): g[cy][cx] = t
    for (cy, cx), t in under[mode].items(): g[cy][cx] = t
    if sho:
        for (cy, cx), t in shoji[sho - 1].items(): g[cy][cx] = t   # (diffs from the open window)
    im = Image.new('RGB', (256, 240)); px = im.load()
    for cy in range(30):
        for cx in range(32):
            p = attr[cy // 2][cx // 2]
            if p == 0 and (cx // 2, cy // 2) in r['pblocks'][sel]: p = 1
            t = g[cy][cx]
            for y in range(8):
                for x in range(8): px[cx * 8 + x, cy * 8 + y] = col(PALS[p][t[y * 8 + x]])
    im.resize((768, 720), Image.NEAREST).save(path)

if __name__ == '__main__':
    r = build()
    preview(r, sys.argv[1] if len(sys.argv) > 1 else '/tmp/modesel.png', *[int(v) for v in sys.argv[2:5]])
