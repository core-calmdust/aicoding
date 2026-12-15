# Sprite graphics for the Famicom ROM: the arcade sprites (bitbox/games/mochi/sprites.js, dumped by dump-sprites.js)
# plus sprites_extra.py, turned into 8x16 sprite tiles in four 1 KB pattern banks ($1000-$1FFF, CHR regs R4-R7).
#   R4  Pyon: her current frame in slots 0-1 (one bank per frame, switched each frame) + meters, bursts, score pops,
#       the pestle head (kine: only drawn in play, where R4 is always one of Pyon's banks)
#   R5  Kurobane's current frame in slots 0-5 (one bank per frame) + moon, fan, onibi, crow, daruma, handle and all
#       five fruits (each stage shows one; a bank per frame x fruit cost 30 banks, now 6). The pestle head is in R4.
#   R6  small enemies (hitodama, tanuki, kasa-obake) + the gust
#   R7  oni + stun stars + dust puffs
# Every 8x16 cell picks the sprite palette that fits it best (or the one forced); cells are deduplicated with H-flip.
import json, subprocess, os, sys
sys.path.insert(0, os.path.dirname(__file__))
from nespal import rgb, arc, dist
import sprites_extra

HERE = os.path.dirname(os.path.abspath(__file__))
SPAL = [[0x0F, 0x30, 0x25], [0x0F, 0x30, 0x16], [0x0F, 0x12, 0x38], [0x0F, 0x17, 0x28]]   # sprite palettes 0-3 (colours 1-3)
FORCE = {'M': 3, 'W': 2}   # pseudo-colours: palette index regardless of palette

def load():
    S = json.loads(subprocess.check_output(['node', os.path.join(HERE, 'dump-sprites.js')]))
    S.update(sprites_extra.extras())
    return S

def cells_of(rows, ox=0, oy=0):
    # split into 8x16 cells (columns of 8, rows of 16); returns [(dx, dy, rows8x16)] skipping empty ones
    h = len(rows); w = len(rows[0]); out = []
    for cx in range(0, w, 8):
        for cy in range(0, h, 16):
            c = tuple(''.join((rows[y][x] if y < h and x < w else '.') for x in range(cx, cx + 8)) for y in range(cy, cy + 16))
            if any(ch != '.' for r in c for ch in r): out.append((cx + ox, cy + oy, c))
    return out

def quantize(cell, pals):
    best = None
    for pi in pals:
        P = SPAL[pi]; err = 0; m = []
        for r in cell:
            row = []
            for ch in r:
                if ch == '.': row.append(0); continue
                if ch in FORCE: row.append(FORCE[ch]); continue
                a = arc(ch); d = [dist(a, rgb(p)) for p in P]; k = min(range(3), key=lambda i: d[i]); err += d[k]; row.append(k + 1)
            m.append(tuple(row))
        if best is None or err < best[0]: best = (err, pi, tuple(m))
    return best[1], best[2]

def chr_tile(px):   # 8x8 of indices 0-3 -> 16 bytes
    lo = bytearray(); hi = bytearray()
    for r in px:
        a = b = 0
        for x, v in enumerate(r):
            if v & 1: a |= 0x80 >> x
            if v & 2: b |= 0x80 >> x
        lo.append(a); hi.append(b)
    return bytes(lo + hi)

def cell_bytes(m):  # 8x16 cell -> 32 bytes (top tile, bottom tile)
    return chr_tile(m[:8]) + chr_tile(m[8:])

class Bank:
    def __init__(self, name, slots=32): self.name = name; self.cells = []; self.slots = slots
    def add(self, m):
        f = tuple(tuple(r[::-1]) for r in m)
        for i, c in enumerate(self.cells):
            if c == m: return i, 0
            if c == f: return i, 1
        self.cells.append(m)
        if len(self.cells) > self.slots: raise SystemExit('sprite bank %s overflows: %d cells' % (self.name, len(self.cells)))
        return len(self.cells) - 1, 0
    def data(self):
        b = bytearray()
        for c in self.cells: b += cell_bytes(c)
        return bytes(b) + bytes(1024 - len(b))

# name -> (group, palettes allowed, origin x, origin y)   origin = offset of the sprite's top-left from the actor's anchor
PY = ['py_stand', 'py_blink', 'py_run0', 'py_run1', 'py_run2', 'py_run3', 'py_jump', 'py_fall', 'py_fan', 'py_ouch', 'py_cheer', 'py_climb0', 'py_climb1', 'py_banzai']   # (py_banzai: the stage clear, 12-14)
TG = ['tg_idle0', 'tg_idle1', 'tg_throw', 'tg_angry', 'tg_fly0', 'tg_fly1']
ITEMS = ['kaki', 'momo', 'taiyaki', 'sakura', 'carrot']
R4_SHARED = ['fan_ico'] + ['meter%d' % n for n in range(1, 4)] + ['wind0', 'wind1'] + ['burst%d' % f for f in range(3)] + ['pop%d' % i for i in range(len(sprites_extra.POP_CELLS))]
R5_SHARED = ['moon', 'fan', 'onibi0', 'onibi1', 'crow0', 'crow1', 'daruma0', 'daruma_side', 'daruma_back', 'handle']
R4_MORE = ['kine']            # (R5 has no room for it beside the five fruits)
R6 = ['wisp0', 'wisp1', 'wisp_s0', 'wisp_s1', 'wisp_b0', 'wisp_b1', 'tanuki0', 'tanuki1', 'tanuki_ball', 'tanuki_s0', 'tanuki_s1', 'tanuki_b0', 'tanuki_b1', 'kasa0', 'kasa1', 'cloud']
RB = ['b_nice', 'b_max', 'b_steam0', 'b_steam1', 'b_steam2', 'b_drop']   # the bonus stage's own R6 (no small yokai there)
R7 = ['oni0', 'oni_s0', 'oni_s1', 'oni_b0', 'oni_b1', 'stars', 'puff0', 'puff1', 'puff2']
ONLY = {n: [0] for n in PY}                     # Pyon keeps her own palette everywhere
ONLY.update({n: [0] for n in R4_SHARED if n.startswith('pop')})
ONLY.update({'b_nice': [2], 'b_max': [3], 'b_steam0': [0], 'b_steam1': [0], 'b_steam2': [0], 'b_drop': [1]})
ONLY['fan_ico'] = [2, 3]; ONLY['fan'] = [2]
for n in ('daruma0', 'daruma_side', 'daruma_back'): ONLY[n] = [1]

def build():
    S = load()
    # the pestle head: 16 wide instead of 20 (the four middle columns of its body out), two sprites instead of
    # three on its lines; drawn at x + 4 so it stays centred on its hit box [x + 2, x + 22)
    S['kine'] = [r[:6] + r[10:] for r in S['kine']]
    for n in TG:      # 24 tall: 8 empty rows on top, so the 8x16 sprites' empty half is over the head (draw_tengu: y - 8)
        S[n] = ['.' * len(S[n][0])] * 8 + S[n]
    meta = {}     # name -> (width, [(dx, dy, bankslot, cell, pal, flip)])
    def put(name, bank, slot_base, b):
        rows = S[name]; w = len(rows[0]); out = []
        for (dx, dy, c) in cells_of(rows):
            pal, m = quantize(c, ONLY.get(name, [0, 1, 2, 3]))
            i, fl = b.add(m)
            out.append((dx, dy, slot_base, i, pal, fl))
        meta[name] = (w, out)
    # R4: shared part first (slots 2..31), Pyon's frame in slots 0-1 of each variant
    r4 = Bank('R4'); r4.cells = [None, None]
    for n in R4_SHARED + R4_MORE: put(n, r4, 0, r4)
    py_banks = []
    for n in PY:
        b = Bank('py'); rows = S[n]; out = []
        for k, (dx, dy, c) in enumerate(cells_of(rows)):
            pal, m = quantize(c, [0]); r4.cells[k] = m; out.append((dx, dy, 0, k, pal, 0))
        meta[n] = (len(rows[0]), out); py_banks.append(r4.data())
    # R5: the tengu's frame in slots 0-5 (one bank per frame), then the shared cells and the five fruits
    r5 = Bank('R5'); r5.cells = [None] * 6
    for n in R5_SHARED: put(n, r5, 1, r5)
    tg_frames = []
    for n in TG:
        cs = []; out = []
        for (dx, dy, c) in cells_of(S[n]):
            pal, m = quantize(c, [0, 1, 2, 3])
            f = tuple(tuple(r[::-1]) for r in m)
            if m in cs: i, fl = cs.index(m), 0
            elif f in cs: i, fl = cs.index(f), 1
            else: cs.append(m); i, fl = len(cs) - 1, 0
            out.append((dx, dy, 1, i, pal, fl))
        if len(cs) > 6: raise SystemExit('tengu frame %s needs %d cells' % (n, len(cs)))
        meta[n] = (len(S[n][0]), out); tg_frames.append(cs)
    for n in ITEMS: put(n, r5, 1, r5)
    r5_banks = []
    for cs in tg_frames:
        for k in range(6): r5.cells[k] = ((0,) * 8,) * 16
        for k, m in enumerate(cs): r5.cells[k] = m
        r5_banks.append(r5.data())
    r6 = Bank('R6')
    for n in R6: put(n, r6, 2, r6)
    # the banner panel's mask (draw.s pn_mask): a solid 8x16 in colour 1, black in every sprite palette
    mask_i, _ = r6.add(((1,) * 8,) * 16)
    r7 = Bank('R7')
    for n in R7: put(n, r7, 3, r7)
    rb = Bank('RB')
    for n in RB: put(n, rb, 2, rb)
    # the metasprite tables in their old order (the pestle head among R5's, where it was drawn from before)
    order = R4_SHARED + PY + R5_SHARED[:-1] + R4_MORE + R5_SHARED[-1:]
    meta = {n: meta[n] for n in order + [n for n in meta if n not in order]}
    return dict(mask=((2 * 32 + mask_i) << 1) | 1, meta=meta, py=py_banks, r5=r5_banks, r6=r6.data(), r7=r7.data(), rb=rb.data(), r4n=len(r4.cells), r5n=len(r5.cells), r6n=len(r6.cells), r7n=len(r7.cells))

def asm_meta(meta, order):
    # metasprite tables: .byte width, then per cell: dx, dy, tile, attr ; $80 ends
    L = ['; generated by tools/spritegfx.py — do not edit', '.segment "GAME"']
    for n in order:
        w, cells = meta[n]
        L.append('ms_%s: .byte %d' % (n, w))
        for (dx, dy, slot, i, pal, fl) in cells:
            tile = ((slot * 32 + i) << 1) | 1
            L.append('  .byte %d, %d, $%02X, $%02X' % (dx, dy, tile, pal | (0x40 if fl else 0)))
        L.append('  .byte $80')
    return L

def preview(res, path):
    from PIL import Image
    meta = res['meta']; names = list(meta.keys()); Z = 4; cw = 36 * Z; ch = 40 * Z; cols = 12
    img = Image.new('RGB', (cols * cw, ((len(names) + cols - 1) // cols) * ch), (24, 20, 48))
    banks = {}
    for i, n in enumerate(names):
        w, cells = meta[n]; bx = (i % cols) * cw + 2 * Z; by = (i // cols) * ch + 2 * Z
        for (dx, dy, slot, ci, pal, fl) in cells:
            if slot == 0: data = res['py'][PY.index(n)] if n in PY else res['py'][0]
            elif slot == 1:
                data = res['r5'][TG.index(n) if n in TG else 0]
            else: data = res['r6' if slot == 2 else 'r7']
            for y in range(16):
                t = ci * 32 + (0 if y < 8 else 16); yy = y & 7
                lo = data[t + yy]; hi = data[t + 8 + yy]
                for x in range(8):
                    v = ((lo >> (7 - x)) & 1) | (((hi >> (7 - x)) & 1) << 1)
                    if v:
                        xx = 7 - x if fl else x
                        c = rgb(SPAL[pal][v - 1])
                        for a in range(Z):
                            for b in range(Z): img.putpixel((bx + (dx + xx) * Z + a, by + (dy + y) * Z + b), c)
    img.save(path)

if __name__ == '__main__':
    r = build()
    print('cells R4 %d  R5 %d  R6 %d  R7 %d  py banks %d  r5 banks %d' % (r['r4n'], r['r5n'], r['r6n'], r['r7n'], len(r['py']), len(r['r5'])))
    preview(r, sys.argv[1] if len(sys.argv) > 1 else '/tmp/sprites.png')
