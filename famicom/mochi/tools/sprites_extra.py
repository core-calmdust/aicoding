# Sprites the arcade draws procedurally (particles, the gust, meters, score pops, the kine handle), drawn here as
# pixel art in the arcade's palette letters so the same converter turns them into Famicom tiles.
def _grid(w, h): return [['.'] * w for _ in range(h)]
def _rows(g): return [''.join(r) for r in g]

def burst(frame):
    # a sparkle burst replacing the arcade's ring of particles: 3 frames, spreading out and thinning
    g = _grid(16, 16); cx, cy = 7.5, 7.5
    pts = {0: [(0, 0, 'l')], 1: [], 2: []}
    import math
    if frame == 0:
        for (x, y, c) in [(7, 7, '7'), (8, 7, '7'), (7, 8, '7'), (8, 8, '7'), (7, 5, 'l'), (8, 10, 'l'), (5, 8, 'l'), (10, 7, 'l'), (7, 4, 'm'), (8, 11, 'm'), (4, 8, 'm'), (11, 7, 'm')]:
            g[y][x] = c
    else:
        r = 4.5 if frame == 1 else 6.5
        for i in range(8):
            a = i / 8 * math.pi * 2 + (0.2 if frame == 2 else 0)
            x = int(round(cx + math.cos(a) * r)); y = int(round(cy + math.sin(a) * r))
            g[y][x] = '7' if frame == 1 else 'l'
            if frame == 1:
                x2 = int(round(cx + math.cos(a) * (r - 1.5))); y2 = int(round(cy + math.sin(a) * (r - 1.5)))
                g[y2][x2] = 'm'
    return _rows(g)

def puff(frame):
    # dust kicked up at a jump / landing: 16x16 cell, the puff sits on the bottom rows (feet line = row 15)
    g = _grid(16, 16)
    shapes = [
        [(5, 14), (6, 13), (7, 14), (9, 14), (10, 13), (11, 14), (4, 15), (12, 15)],
        [(3, 13), (4, 12), (5, 13), (11, 13), (12, 12), (13, 13), (2, 14), (14, 14), (7, 14), (8, 14)],
        [(1, 12), (2, 11), (14, 11), (15, 12), (4, 13), (12, 13)],
    ]
    for (x, y) in shapes[frame]: g[y][x] = 'E' if frame < 2 else '8'
    return _rows(g)

def cloud():
    # a 24x16 moving cloud platform; its walking surface is row 8 of the picture. W = colour 2 (body), M = colour 3 (lit top)
    g = _grid(24, 16)
    def fill(x, y, w, h, ch):
        for yy in range(y, y + h):
            for xx in range(x, x + w): g[yy][xx] = ch
    fill(2, 8, 20, 6, 'W'); fill(0, 10, 24, 3, 'W'); fill(4, 6, 7, 3, 'W'); fill(12, 5, 7, 4, 'W')
    fill(4, 6, 6, 1, 'M'); fill(13, 5, 5, 1, 'M'); fill(2, 8, 2, 1, 'M'); fill(19, 8, 3, 1, 'M'); fill(11, 7, 1, 1, 'M')
    for y in range(16):
        for x in range(24):
            if g[y][x] == '.' and any(0 <= y + dy < 16 and 0 <= x + dx < 24 and g[y + dy][x + dx] in 'WM' for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))): g[y][x] = '1'
    for x in range(24): 
        if g[14][x] == 'W': g[14][x] = '1'
    # mirror-symmetric so the right third reuses the left cell flipped
    for y in range(16):
        for x in range(8): g[y][23 - x] = g[y][x]
    # its pixels are rows 4-14: move them to the top of the 8x16 sprites (drawn 4 px lower, draw_clouds) so the
    # cloud holds the hardware's 8-a-line budget on as few lines as it can (the tengu's perch is just above)
    assert all(c == '.' for r in g[:4] for c in r)
    g = g[4:] + g[:4]
    return _rows(g)

def meter(n):
    # the fan meter over Pyon's head: an 8x4 bar, n of 3 two-pixel segments lit (colour index 3 of the palette)
    g = _grid(8, 16)
    for x in range(8): g[6][x] = '1'; g[9][x] = '1'
    for y in range(6, 10): g[y][0] = '1'; g[y][7] = '1'
    for k in range(3):
        for x in (1 + 2 * k, 2 + 2 * k):
            for y in (7, 8): g[y][x] = 'M' if k < n else '1'
    return _rows(g)

DIG = {
 '0': ['###', '#.#', '#.#', '#.#', '###'], '1': ['.#.', '##.', '.#.', '.#.', '###'], '2': ['###', '..#', '###', '#..', '###'],
 '3': ['###', '..#', '.##', '..#', '###'], '4': ['#.#', '#.#', '###', '..#', '..#'], '5': ['###', '#..', '###', '..#', '###'],
 '6': ['###', '#..', '###', '#.#', '###'], '7': ['###', '..#', '.#.', '.#.', '.#.'], '8': ['###', '#.#', '###', '#.#', '###'],
 '9': ['###', '#.#', '###', '..#', '###'], 'U': ['#.#', '#.#', '#.#', '#.#', '###'], 'P': ['##.', '#.#', '##.', '#..', '#..'],
 '!': ['.#.', '.#.', '.#.', '...', '.#.'], 'F': ['###', '#..', '##.', '#..', '#..'], 'A': ['.#.', '#.#', '###', '#.#', '#.#'],
 'N': ['#.#', '###', '###', '###', '#.#'], ' ': ['...', '...', '...', '...', '...'],
 'I': ['###', '.#.', '.#.', '.#.', '###'], 'C': ['.##', '#..', '#..', '#..', '.##'], 'E': ['###', '#..', '##.', '#..', '###'],
 'M': ['#.#', '###', '###', '#.#', '#.#'], 'X': ['#.#', '#.#', '.#.', '#.#', '#.#'],
}
POP_CELLS = ['50', '00', ' 1', ' 2', ' 3', ' 4', ' 5', ' 6', ' 8', '10', '16', '20', '32', '1U', 'P!', 'FA', 'N!']
def pop(cell):
    # two 3x5 glyphs in an 8x16 cell (rows 6-10), colour index 3 with a dark drop shadow
    g = _grid(8, 16)
    for i, ch in enumerate(cell):
        x0 = 0 if i == 0 else 4
        for y, row in enumerate(DIG[ch]):
            for x, b in enumerate(row):
                if b == '#':
                    g[5 + y][x0 + x] = 'M'     # colour index 3: the palette picked at draw time colours it
    for y in range(15, 0, -1):
        for x in range(7, 0, -1):
            if g[y][x] == '.' and g[y - 1][x - 1] == 'M': g[y][x] = '1'
    return _rows(g)

def wind(frame):
    # the gust off the fan (facing right): a crescent swoosh, then lines running out and curling (24x16)
    g = _grid(16, 16)
    def put(x, y, c):
        if 0 <= x < 16 and 0 <= y < 16: g[y][x] = c
    if frame == 0:
        for y in range(2, 14):
            dx = int(round(((y - 8) / 6.0) ** 2 * 3))
            put(3 - dx, y, '7'); put(2 - dx, y, 'x')
        for x in range(4, 12): put(x, 6, 'x'); put(x, 10, 'x')
        for x in range(6, 14): put(x, 8, '7')
    else:
        lines = [(3, 2, 14), (6, 0, 16), (9, 1, 16), (12, 3, 13)]
        for (y, x0, x1) in lines:
            for x in range(x0, x1):
                f = (x - x0) / max(1, x1 - x0 - 1)
                put(x, y + (1 if (x // 5) % 2 else 0), '7' if f > 0.8 else 'x' if f > 0.25 else '5')
    return _rows(g)

def handle():
    # the kine's long wooden handle, 8x16, tiled down
    g = _grid(8, 16)
    for y in range(16):
        g[y][1] = '1'; g[y][2] = 'G'; g[y][3] = 'G'; g[y][4] = 'c'; g[y][5] = '1'
    return _rows(g)

def sym(rows):
    # mirror the left half onto the right: one tile + its H-flip draws the whole 16 px thing
    return [r[:8] + r[:8][::-1] for r in rows]

def word(text):
    # a word of 3x5 glyphs, 4 px apart, colour index 3 with a dark drop shadow (as the score pops)
    w = (len(text) * 4 + 7) // 8 * 8
    g = _grid(w, 16)
    for i, ch in enumerate(text):
        for y, row in enumerate(DIG[ch]):
            for x, b in enumerate(row):
                if b == '#': g[5 + y][i * 4 + x] = 'M'
    for y in range(15, 0, -1):
        for x in range(w - 1, 0, -1):
            if g[y][x] == '.' and g[y - 1][x - 1] == 'M': g[y][x] = '1'
    return _rows(g)

def steam(frame):
    # a wisp of steam off the zenzai, 8x16: a thin S-curve that drifts and thins out (colour 1 = white)
    g = _grid(8, 16)
    import math
    for y in range(16):
        if frame == 2 and y % 3 == 0: continue
        if frame == 1 and y in (0, 1): continue
        x = int(round(3.5 + math.sin((y + frame * 3) / 2.6) * 1.6))
        g[y][x] = '7' if (y + frame) % 5 else '8'
    return _rows(g)

def drop():
    # a drop of red-bean soup (splash), 8x16 with the drop on rows 6-8
    g = _grid(8, 16)
    for (x, y, c) in ((3, 6, 'q'), (4, 6, 'q'), (2, 7, 'q'), (3, 7, 'r'), (4, 7, 'r'), (5, 7, 'q'), (3, 8, 'q'), (4, 8, 'q')): g[y][x] = c
    return _rows(g)

# Pyon cheering (stage clear, bonus PERFECT, THE END), redrawn for the 16-px Famicom face (こあ 2026-12-11「ゴールした時の
# ニコニコ顔が崩れていて表情がよくわからない」): the arcade's ^ ^ eyes sat one pixel apart and ran together into a zigzag,
# and its mouth and cheeks came out as three pink dots in a row. Here the eyes are two ^ three pixels
# apart, a black U smile under them and pink cheeks.
PY_CHEER = [
    '.....11...11....',
    '....1771.1771...',
    '....17s1.17s1...',
    '....17s1.17s1...',
    '...1111111111...',
    '..177777777771..',
    '.17771777771771.',
    '.17717177717171.',
    '.1ss77777777ss1.',
    '.17777177717771.',
    '..177771117771..',
    '71.1pppppmp1.17.',
    '171q6777777t171.',
    '...1677777771...',
    '..11771.1771....',
    '...1111.1111....',
]

# the stage clear's banzai (こあ2 2026-12-14「手を下げたまま動かしてるように見える」→「元々の腕を大きさを変えずに上向きに」):
# PY_CHEER's face with its little arms (2 white dots each, as before) turned up and out beside the cheeks. 16 wide like
# every Pyon frame (the arcade's is 20: here the tips sit on the edge). One frame (the CHR has one bank left): the game
# hops her on it (draw.s draw_pyon).
PY_BANZAI = [
    '.....11...11....',
    '....1771.1771...',
    '....17s1.17s1...',
    '....17s1.17s1...',
    '...1111111111...',
    '..177777777771..',
    '.17771777771771.',
    '.17717177717171.',
    '11ss77777777ss11',
    '7177771777177717',
    '1717777111777171',
    '.1.1pppppmp1..1.',
    '..1q6777777t1...',
    '...1677777771...',
    '..11771.1771....',
    '...1111.1111....',
]

def extras():
    S = {}
    for f in range(3): S['burst%d' % f] = sym(burst(f))
    for f in range(3): S['puff%d' % f] = sym(puff(f))
    for n in range(1, 4): S['meter%d' % n] = meter(n)
    for i, c in enumerate(POP_CELLS): S['pop%d' % i] = pop(c)
    for f in range(2): S['wind%d' % f] = wind(f)
    S['handle'] = handle()
    S['cloud'] = cloud()
    S['b_nice'] = word('NICE!'); S['b_max'] = word('MAX!')
    for f in range(3): S['b_steam%d' % f] = steam(f)
    S['b_drop'] = drop()
    S['py_cheer'] = PY_CHEER
    S['py_banzai'] = PY_BANZAI
    return S
