# PETTANTAN! (Famicom): the mode select's own sprite bank (R4 while the select shows) and its metasprites.
# Tsukimi's poses for the cursor and the window's scenes (the game's R4 has one pose per bank, switched each frame:
# here the cursor and a scene need two at once), the washi's seal (its stars per level, the tutorial's book), the
# GO seal, the sheen across the washi, sparks, the twinkling stars, the dango, the scenes' z / ! and the A button.
# The other actors of the scenes are the game's own banks: Kurobane R5, wisp / tanuki / kasa-obake R6, the oni R7.
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import spritegfx as sg

PY = ['py_stand', 'py_blink', 'py_run0', 'py_run1', 'py_run2', 'py_run3', 'py_jump', 'py_cheer']

# drawn here in sprite colour indices (0 none, 1-3) with their palette: (pal, rows)
def _seal(kind):
    g = [[3] * 16 for _ in range(16)]
    for i in range(16): g[0][i] = g[15][i] = g[i][0] = g[i][15] = 1
    for i in range(1, 15): g[1][i] = g[14][i] = g[i][1] = g[i][14] = 2
    star = ['..2..', '.222.', '22222', '.222.', '.2.2.']
    def put(x, y, pic):
        for yy, r in enumerate(pic):
            for xx, ch in enumerate(r):
                if ch != '.': g[y + yy][x + xx] = int(ch)
    if kind == 1: put(5, 5, star)
    elif kind == 2: put(2, 5, star); put(9, 5, star)
    elif kind == 3: put(2, 3, star); put(9, 3, star); put(5, 8, star)
    elif kind == 'book':
        put(3, 4, ['222.222', '2.2.2.2', '222.222', '2.2.2.2', '2222222', '...2...'][:6]); put(3, 10, ['.22222.'])
    elif kind == 'go':
        G = ['.22.', '2...', '2.22', '2..2', '.22.']; O = ['.22.', '2..2', '2..2', '2..2', '.22.']
        put(3, 5, G); put(9, 5, O)
    return g

def _cell(rows):
    return tuple(tuple(r) + (0,) * (8 - len(r)) for r in rows) + tuple(((0,) * 8,) * (16 - len(rows)))

def _pic(s):            # strings of '0123.' -> rows of ints
    return [[0 if ch == '.' else int(ch) for ch in r] for r in s]

SHEEN = [[2 if (15 - y) // 2 <= x <= (15 - y) // 2 + 1 else 0 for x in range(8)] for y in range(16)]
SPARK = _pic(['...2....', '...2....', '.22322..', '...2....', '...2....'])
TW0 = _pic(['........', '........', '...2....', '..232...', '...2....'])
TW1 = _pic(['...2....', '...2....', '..232...', '2233322.', '..232...', '...2....', '...2....'])
ZZ = _pic(['2222', '..2.', '.2..', '2222'])
EX = _pic(['.11.', '.33.', '.33.', '.33.', '.33.', '.11.', '.33.', '.11.'])
ABTN = _pic(['..1111..', '.133331.', '13322331', '13233231', '13222231', '13233231', '.133331.', '..1111..'])

def build():
    S = sg.load()
    b = sg.Bank('select R4')
    meta = {}
    def add_rows(name, rows, pals, ox=0, oy=0):
        out = []
        for (dx, dy, c) in sg.cells_of(rows):
            pal, m = sg.quantize(c, pals)
            i, fl = b.add(m)
            out.append((dx + ox, dy + oy, i, pal, fl))
        meta[name] = out
    for n in PY: add_rows(n, S[n], [0])
    add_rows('dango', S['dango_p'], [0])
    def add_idx(name, g, pal, ox=0, oy=0):     # g: rows of indices, cut into 8x16 cells
        h, w = len(g), len(g[0]); out = []
        for cx in range(0, w, 8):
            for cy in range(0, h, 16):
                c = [[(g[y][x] if y < h and x < w else 0) for x in range(cx, cx + 8)] for y in range(cy, cy + 16)]
                if not any(v for r in c for v in r): continue
                m = tuple(tuple(r) for r in c)
                i, fl = b.add(m)
                out.append((cx + ox, cy + oy, i, pal, fl))
        meta[name] = out
    for k in (1, 2, 3): add_idx('seal%d' % k, _seal(k), 1)
    add_idx('seal0', _seal('book'), 1)
    add_idx('go', _seal('go'), 1)
    add_idx('sheen', SHEEN, 1)
    add_idx('spark', SPARK, 2)
    add_idx('tw0', TW0, 2)
    add_idx('tw1', TW1, 2)
    add_idx('zz', ZZ, 0)
    add_idx('ex', EX, 1)
    add_idx('abtn', ABTN, 2)
    meta['abtn1'] = [(dx, dy, i, 1, fl) for (dx, dy, i, pal, fl) in meta['abtn']]   # lit
    return b.data(), meta, len(b.cells)

def asm(meta):
    L = []
    for n, cells in meta.items():
        L.append('mss_%s: .byte %d' % (n, max(dx for (dx, dy, i, pal, fl) in cells) + 8))
        for (dx, dy, i, pal, fl) in cells:
            L.append('  .byte %d, %d, $%02X, $%02X' % (dx & 255, dy & 255, ((i << 1) | 1), pal | (0x40 if fl else 0)))
        L.append('  .byte $80')
    return L

if __name__ == '__main__':
    d, meta, n = build()
    print('select sprite cells: %d of 32' % n)
    for k, v in meta.items(): print(k, v)
