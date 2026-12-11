# PETTANTAN! (Famicom): the stage backgrounds. Paints each stage at 256x240 in NES colours (after the arcade's
# drawBackdrop in bitbox/games/mochi/game.js, redrawn for the Famicom), then fits it to the PPU:
#   * 4 background palettes per stage: 0 = dango (forced where a dango stands), 1 = floor, 2 = scenery, 3 = HUD/text
#   * attributes per 16x16 block — the nametable is drawn one row lower than the screen (scroll y = 8), so every
#     floor row (odd screen row) starts an attribute block and a dango's two tiles share one block above it
#   * tiles 0-127 + 136-191 static, 128-135 the dango (4 phase groups x top/bottom, 8 bob variants of bank R2),
#     192-255 font / HUD / conveyor / moon-glass (8 variants of bank R3: conveyor phase x glass on/off)
import json, os, subprocess, sys, math, random
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from nespal import NES, rgb, dist

W, H = 256, 240
T_E, T_SOLID, T_PLAT, T_LTOP, T_LAD, T_POLE, T_CONVL, T_CONVR, T_STICKY, T_BLINK, T_SPIKE = range(11)
LV = json.loads(subprocess.check_output(['node', os.path.join(HERE, 'dump-levels.js')]))
SPR = json.loads(subprocess.check_output(['node', os.path.join(HERE, 'dump-sprites.js')]))
FONT = json.load(open(os.path.join(HERE, 'font7.json')))

# ---- fixed tile ids
TID_DANGO = 128           # + group * 2 (+1 = bottom half)
R3 = 192
FONT_CHARS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ!?-.>:/\''
TID_FONT = {ch: R3 + i for i, ch in enumerate(FONT_CHARS)}       # 192..235
TID_LIFE = R3 + len(FONT_CHARS)                                  # 236
TID_METER = TID_LIFE + 1                                         # 237..245: 0..8 px of the fan meter
TID_FANICO = TID_METER + 9                                       # 246
TID_CONVL = TID_FANICO + 1                                       # 247
TID_CONVR = TID_CONVL + 1                                        # 248
TID_BLINK = TID_CONVR + 1                                        # 249
TID_BOX = TID_BLINK + 1                                          # 250..255: banner frame: top, bottom, left, right, corners?
assert TID_BOX + 6 <= 256
STATIC_IDS = list(range(0, 128)) + list(range(136, 192))         # 184 tiles

# ---------------- canvas ----------------
class Cv:
    def __init__(self, bg):
        self.bg = bg
        self.p = np.full((H, W), bg, np.int16)
        self.keep = np.zeros((H, W), np.int8)    # 2 = sky only (dango cell, HUD band), 1 = dango-palette colours only
        self.allowed = set()
    def px(self, x, y, c, force=False):
        x = int(x); y = int(y)
        if not (0 <= x < W and 0 <= y < H): return
        if not force:
            k = self.keep[y, x]
            if k == 2: return
            if k == 1 and c not in self.allowed: return
        self.p[y, x] = c
    def rect(self, x, y, w, h, c, force=False):
        for yy in range(int(y), int(y) + int(h)):
            for xx in range(int(x), int(x) + int(w)): self.px(xx, yy, c, force)
    def disc(self, cx, cy, r, c, force=False):
        for y in range(-r, r + 1):
            w = int(math.floor(math.sqrt(r * r - y * y)))
            for x in range(-w, w + 1): self.px(cx + x, cy + y, c, force)
    def line(self, x0, y0, x1, y1, c):
        n = max(abs(x1 - x0), abs(y1 - y0), 1)
        for i in range(n + 1): self.px(round(x0 + (x1 - x0) * i / n), round(y0 + (y1 - y0) * i / n), c)
    def spr(self, name, x, y, cmap, force=True):
        rows = SPR[name]
        for j, row in enumerate(rows):
            for i, ch in enumerate(row):
                if ch == '.': continue
                c = cmap.get(ch, cmap.get('*'))
                if c is None: continue
                self.px(x + i, y + j, c, force)

def grid_at(L, c, r):
    if r < 0: return T_E
    if r >= 28: return T_SOLID
    return L['g'][r * 32 + (c & 31)]

# ---------------- per-theme palettes ----------------
# [dango, floor, scenery, hud]; index 0 of each is the stage's universal backdrop colour
PALS = {
    'bamboo':   [[0x0F, 0x25, 0x30, 0x2A], [0x0F, 0x0A, 0x1A, 0x2A], [0x0F, 0x0B, 0x17, 0x27], [0x0F, 0x10, 0x30, 0x38]],
    'shrine':   [[0x0F, 0x25, 0x30, 0x2A], [0x0F, 0x06, 0x16, 0x27], [0x0F, 0x01, 0x16, 0x26], [0x0F, 0x00, 0x30, 0x38]],
    # a dark wooden hall: red-brown walls (the backdrop), a faint black lattice, warm lanterns
    'workshop': [[0x07, 0x25, 0x30, 0x2A], [0x07, 0x08, 0x17, 0x27], [0x07, 0x0F, 0x27, 0x38], [0x07, 0x27, 0x30, 0x38]],
    # dusk: an indigo sky (the backdrop colour), the keep in black, a red sun with orange light
    'castle':   [[0x01, 0x25, 0x30, 0x2A], [0x01, 0x0F, 0x1B, 0x2B], [0x01, 0x0F, 0x16, 0x27], [0x01, 0x00, 0x30, 0x38]],
    'moon':     [[0x0F, 0x25, 0x30, 0x2A], [0x0F, 0x17, 0x28, 0x30], [0x0F, 0x00, 0x11, 0x1A], [0x0F, 0x10, 0x30, 0x38]],
    # the bonus stage: 0 dango + the sakura cushion, 1 lacquer bowls / sanbo stands, 2 the yomogi cushion,
    # 3 HUD (digits colour 1, letters 3), the plain cushion, the moon and the hills
    'night':    [[0x0F, 0x25, 0x30, 0x2A], [0x0F, 0x06, 0x16, 0x30], [0x0F, 0x2A, 0x30, 0x1A], [0x0F, 0x30, 0x13, 0x38]],
}

# ---------------- grid tiles (floors, ladders, poles ...) ----------------
def draw_grid(cv, L, th, P):
    F = P[1]; S = P[2]; Hh = P[3]
    dk, md, lt = F[1], F[2], F[3]
    for r in range(28):
        for c in range(32):
            v = grid_at(L, c, r); x = c * 8; y = r * 8
            if v in (T_PLAT, T_LTOP, T_SOLID, T_CONVL, T_CONVR, T_BLINK):
                if v == T_SOLID: ground_tile(cv, x, y, c, r, th, P)
                elif v in (T_CONVL, T_CONVR): conv_tile(cv, x, y, v, 0, F, True)
                elif v == T_BLINK: blink_tile(cv, x, y, True, P, True)
                else: plat_tile(cv, x, y, c, th, P)
            elif v == T_STICKY: sticky_tile(cv, x, y, c, P)
            elif v == T_SPIKE: spike_tile(cv, x, y, P)
            if v in (T_LAD, T_LTOP): ladder_tile(cv, x, y, th, P, v == T_LTOP)
    for p in L.get('poles', []):
        for r in range(p['r0'], p['r1'] + 1): pole_tile(cv, p['c'] * 8, r * 8, r, th, P)
    # the ground below the bottom floor (screen rows 28-29)
    for r in (28, 29):
        for c in range(32): ground_tile(cv, c * 8, r * 8, c, r, th, P)

def plat_tile(cv, x, y, c, th, P):
    F = P[1]; dk, md, lt = F[1], F[2], F[3]
    if th == 'bamboo':     # a bamboo pole lying flat: light top, body, dark underside; a node every other tile
        rows = [lt, lt, md, md, md, md, dk, cv.bg]
        for i, k in enumerate(rows): cv.rect(x, y + i, 8, 1, k, True)
        if c & 1 == 0: cv.rect(x + 7, y + 1, 1, 5, dk, True); cv.px(x + 6, y + 1, lt, True)
    elif th == 'shrine':   # red lacquer beam with a gold-orange top edge
        rows = [lt, md, md, md, md, dk, dk, cv.bg]
        for i, k in enumerate(rows): cv.rect(x, y + i, 8, 1, k, True)
        if c % 4 == 0: cv.rect(x, y + 1, 1, 4, dk, True)
    elif th == 'workshop': # planks
        rows = [lt, md, md, md, dk, md, dk, cv.bg]
        for i, k in enumerate(rows): cv.rect(x, y + i, 8, 1, k, True)
        if c % 3 == 0: cv.rect(x + 7, y + 1, 1, 5, dk, True)
        if c % 3 == 1: cv.px(x + 3, y + 2, dk, True)
    elif th == 'castle':   # kawara: rounded tile ends
        rows = [lt, md, md, md, md, md, dk, cv.bg]
        for i, k in enumerate(rows): cv.rect(x, y + i, 8, 1, k, True)
        for k in (0, 4): cv.rect(x + k, y + 1, 1, 4, dk, True); cv.rect(x + k + 1, y + 1, 1, 2, lt, True)
        cv.rect(x + 3, y + 6, 2, 1, cv.bg, True); cv.px(x + 7, y + 6, cv.bg, True)
    elif th == 'moon':     # white jade with a gold rail
        rows = [lt, lt, lt, lt, md, md, dk, cv.bg]
        for i, k in enumerate(rows): cv.rect(x, y + i, 8, 1, k, True)
        if c & 1 == 0: cv.rect(x + 2, y + 2, 2, 1, md, True); cv.rect(x + 4, y + 3, 2, 1, md, True)
        else: cv.rect(x + 7, y + 1, 1, 3, md, True)
    else:
        for i, k in enumerate([lt, md, md, dk, dk, cv.bg, cv.bg, cv.bg]): cv.rect(x, y + i, 8, 1, k, True)

def ground_tile(cv, x, y, c, r, th, P):
    F = P[1]; dk, md, lt = F[1], F[2], F[3]
    if th == 'bamboo':     # dark earth with roots; the top row is grass
        base = 0x07; cv.rect(x, y, 8, 8, 0x08, True)
        if r == 27: cv.rect(x, y, 8, 2, md, True); cv.rect(x, y + 2, 8, 1, dk, True); cv.px(x + (c * 3) % 8, y + 2, md, True)
        else:
            if (c * 7 + r * 3) % 4 == 0: cv.rect(x + 2, y + 3, 3, 1, 0x07, True)
            if (c * 5 + r) % 5 == 1: cv.px(x + 5, y + 5, 0x07, True)
    elif th == 'shrine':   # grey flagstones
        cv.rect(x, y, 8, 8, 0x00, True)
        if r == 27: cv.rect(x, y, 8, 1, 0x10, True); cv.rect(x, y + 7, 8, 1, 0x0F, True); cv.rect(x + (0 if c & 1 else 7), y, 1, 8, 0x0F, True)
        else: cv.rect(x, y + 7, 8, 1, 0x0F, True); cv.rect(x + ((r & 1) * 4), y, 1, 8, 0x0F, True)
    elif th == 'workshop':
        cv.rect(x, y, 8, 8, dk, True)
        if r == 27: cv.rect(x, y, 8, 1, lt, True); cv.rect(x, y + 1, 8, 2, md, True)
        else: cv.rect(x, y + (r & 1) * 4, 8, 1, 0x0F, True)
        if c % 4 == 0: cv.rect(x, y, 1, 8, 0x0F, True)
    elif th == 'castle':   # ishigaki: dressed stones
        cv.rect(x, y, 8, 8, 0x00, True)
        off = (r & 1) * 4
        cv.rect(x, y + 7, 8, 1, 0x0F, True); cv.rect(x + ((off + 3) & 7), y, 1, 7, 0x0F, True)
        cv.rect(x, y, 8, 1, 0x30 if r == 27 else 0x00, True)
        if r == 27: cv.rect(x, y, 8, 1, 0x30, True)
    elif th == 'moon':     # grey regolith with craters
        cv.rect(x, y, 8, 8, 0x00, True)
        if r == 27: cv.rect(x, y, 8, 1, 0x10, True)
        if (c * 7 + r * 3) % 5 == 0: cv.rect(x + 2, y + 3, 3, 2, 0x0F, True); cv.rect(x + 2, y + 2, 3, 1, 0x10, True)
    else:
        cv.rect(x, y, 8, 8, dk, True)

def ladder_tile(cv, x, y, th, P, top):
    S = P[2]; F = P[1]
    rail, rung = {'bamboo': (S[2], S[3]), 'shrine': (F[2], F[3]), 'workshop': (F[2], F[3]), 'castle': (0x17, 0x27), 'moon': (F[1], F[2])}.get(th, (F[2], F[3]))
    for yy in range(8):
        if top and yy < 8 and grid_at_tile(cv, x, y): pass
    cv.rect(x + 1, y, 1, 8, rail, True); cv.rect(x + 6, y, 1, 8, rail, True)
    for i in (2, 6): cv.rect(x + 2, y + i, 4, 1, rung, True)

def grid_at_tile(cv, x, y): return False

def pole_tile(cv, x, y, r, th, P):
    Hh = P[3]; F = P[1]
    a, b = {'bamboo': (0x2A, 0x1A), 'shrine': (0x30, 0x10), 'workshop': (0x30, 0x10)}.get(th, (0x30, 0x10))
    cv.rect(x + 2, y, 4, 8, b, True); cv.rect(x + 3, y, 2, 8, a, True)
    if r % 2 == 0: cv.rect(x + 2, y + 3, 4, 1, b, True)

def conv_tile(cv, x, y, v, ph, F, force=True):
    dk, md, lt = F[1], F[2], F[3]
    cv.rect(x, y, 8, 8, cv.bg, True)
    cv.rect(x, y, 8, 6, dk, True); cv.rect(x, y, 8, 1, md, True)
    for i in (0, 4):
        xx = (i + (ph if v == T_CONVR else -ph)) & 7
        for (dx, dy) in ((0, 2), (1 if v == T_CONVR else -1, 3), (0, 4)):
            cv.rect(x + ((xx + dx) & 7), y + dy, 2 if ((xx + dx) & 7) < 7 else 1, 1, lt, True)
    cv.rect(x + 3, y + 6, 2, 1, dk, True)

def blink_tile(cv, x, y, on, P, force=True):
    F = P[1]; dk, md, lt = F[1], F[2], F[3]
    cv.rect(x, y, 8, 8, cv.bg, True)
    if on:
        for i, k in enumerate([lt, lt, md, md, md, dk, cv.bg, cv.bg]): cv.rect(x, y + i, 8, 1, k, True)
        cv.px(x + 2, y + 1, 0x30 if 0x30 in F else lt, True)
    else:
        cv.rect(x, y, 8, 1, dk, True); cv.rect(x, y + 2, 8, 1, dk, True); cv.px(x, y + 1, dk, True); cv.px(x + 7, y + 1, dk, True)

def sticky_tile(cv, x, y, c, P):
    Hh = P[3]
    rows = [0x30, 0x30, 0x38, 0x38, 0x30, 0x38, 0x30, Hh[1]]
    for i, k in enumerate(rows): cv.rect(x, y + i, 8, 1, k, True)
    if c % 3 == 0: cv.rect(x + 2, y + 8, 2, 2, 0x30, True); cv.px(x + 2, y + 10, 0x30, True)

def spike_tile(cv, x, y, P):
    for i in (0, 4):
        cv.rect(x + i + 1, y + 4, 2, 4, 0x10, True); cv.rect(x + i + 1, y + 2, 2, 2, 0x30, True); cv.px(x + i + 1, y + 1, 0x30, True)

# ---------------- backdrops ----------------
def stars(cv, R, n, ymax, cols):
    for i in range(n):
        x = int(R.random() * W); y = 24 + int(R.random() * (ymax - 24))
        cv.px(x, y, cols[0] if R.random() < 0.3 else cols[1])

def paint_bamboo(cv, L, P):
    R = random.Random(11)
    stars(cv, R, 40, 150, [0x30, 0x10])
    # the moon, upper right
    cx, cy = 214, 44
    cv.disc(cx, cy, 22, 0x38); cv.disc(cx, cy, 20, 0x30)
    for (dx, dy, r) in ((-7, -5, 4), (6, 6, 3), (3, -9, 2), (-3, 8, 2)): cv.disc(cx + dx, cy + dy, r, 0x10)
    # bamboo stalks in two depths
    for i in range(12):
        far = i % 2; x = (i * 23 + (9 if far else 0) + 4) % W; w = 3 if far else 4; c = 0x0B if far else 0x0A
        for y in range(24, 216): cv.rect(x, y, w, 1, c)
        for y in range(24 + (i * 17) % 30, 216, 30): cv.rect(x - 1, y, w + 2, 1, 0x0F)
        for y in range(40 + (i * 11) % 40, 210, 46):
            cv.rect(x + w, y, 5, 1, c); cv.rect(x + w + 3, y - 1, 4, 1, c)

def paint_shrine(cv, L, P):
    R = random.Random(23)
    stars(cv, R, 30, 120, [0x30, 0x00])
    cv.disc(44, 44, 16, 0x38); cv.disc(44, 44, 14, 0x30)
    # seigaiha waves near the bottom
    for y in range(150, 216, 8):
        for x in range(((y // 8) % 2) * 8 - 8, W, 16):
            for r in (7, 5, 3):
                for a in range(16):
                    t = math.pi + a / 15 * math.pi
                    cv.px(round(x + 8 + math.cos(t) * r), round(y + 8 + math.sin(t) * r), 0x01)
    # the great torii behind the perch
    for px in (88, 160):
        for y in range(30, 216):
            ex = round((y - 30) / 186 * 1.5); x0 = px - ex; w = 9 + ex * 2
            cv.rect(x0, y, w, 1, 0x16); cv.rect(x0 + 2, y, 2, 1, 0x26); cv.rect(x0 + w - 3, y, 2, 1, 0x06)
    cv.rect(78, 50, 100, 7, 0x16); cv.rect(78, 50, 100, 1, 0x26); cv.rect(78, 55, 100, 2, 0x06)
    cv.rect(123, 32, 8, 18, 0x16); cv.rect(120, 34, 14, 12, 0x0F); cv.rect(122, 36, 10, 8, 0x06)
    cv.rect(72, 24, 112, 7, 0x16); cv.rect(72, 24, 112, 1, 0x26); cv.rect(72, 29, 112, 2, 0x06)
    for x in range(64, 192):
        e = max(0, abs(x - 128) - 44); lift = round(e * e / 60); y = 15 - lift
        cv.rect(x, y, 1, 2, 0x00); cv.rect(x, y + 2, 1, 6, 0x0F)
    # stone lanterns at the sides
    for x in (20, 226):
        cv.rect(x, 186, 10, 4, 0x00); cv.rect(x + 2, 178, 6, 8, 0x00); cv.rect(x + 3, 180, 4, 4, 0x27); cv.rect(x - 2, 174, 14, 4, 0x00); cv.rect(x + 3, 190, 4, 26, 0x00)

def paint_workshop(cv, L, P):
    # asanoha lattice on the walls, dotted black so it stays faint; dark posts and a beam; hanging paper lanterns
    for y in range(24, 216, 16):
        for x in range(0, W, 16):
            for i in range(0, 16, 2):
                cv.px(x + i, y + i, 0x0F); cv.px(x + 15 - i, y + i, 0x0F)
            for i in range(0, 16, 4): cv.px(x + 8, y + i, 0x0F)
    for x in range(0, W, 64): cv.rect(x, 24, 5, 192, 0x0F)
    cv.rect(0, 24, W, 4, 0x0F)
    for (x, y) in ((28, 36), (120, 30), (216, 38), (76, 120), (184, 118)):
        cv.rect(x + 3, 24, 1, y - 24, 0x0F)
        cv.disc(x + 4, y + 8, 7, 0x27); cv.disc(x + 4, y + 8, 5, 0x38)
        for k in (4, 8, 12): cv.rect(x - 1, y + k, 11, 1, 0x27)          # the ribs of the paper
        cv.rect(x, y + 1, 9, 2, 0x0F); cv.rect(x, y + 14, 9, 2, 0x0F)

def paint_castle(cv, L, P):
    R = random.Random(41)
    # the setting sun, half under the horizon below the keep, cut by bands of the indigo sky; its top lit orange
    cx, cy, r = 128, 198, 38
    for y in range(-r, 0):
        for x in range(-r, r + 1):
            if x * x + y * y > r * r: continue
            band = y > -18 and ((y + 18) % 6) >= 4 - (y + 18) // 8   # the stripes widen towards the horizon
            if band: continue
            c = 0x27 if (x * x + (y + 8) ** 2 > (r - 3) ** 2 and y < -10) else 0x16
            cv.px(cx + x, cy + y, c)
    cv.rect(cx - 52, 197, 104, 1, 0x16); cv.rect(cx - 30, 198, 60, 1, 0x27)
    # long thin bands of cloud across the dusk
    for (y, x0, w) in ((34, 150, 90), (46, 0, 60), (70, 176, 80), (118, 0, 40), (126, 120, 70), (190, 0, 120)):
        cv.rect(x0 + 4, y, w - 8, 1, 0x0F); cv.rect(x0, y + 1, w, 1, 0x0F); cv.rect(x0 + 10, y + 2, w - 24, 1, 0x0F)
    # the oni keep in the middle, black against the dusk, its windows burning (its stone base is behind the floors)
    kx = 104
    def roof(x, y, w):
        for k in range(5): cv.rect(x - k, y + k, w + k * 2, 1, 0x0F)
        cv.rect(x - 7, y + 3, 2, 1, 0x0F); cv.rect(x + w + 5, y + 3, 2, 1, 0x0F)
        cv.px(x - 7, y + 2, 0x0F); cv.px(x + w + 6, y + 2, 0x0F)            # upturned eaves
    cv.rect(kx, 100, 48, 40, 0x0F); roof(kx - 4, 94, 56)
    cv.rect(kx + 8, 70, 32, 26, 0x0F); roof(kx + 4, 64, 40)
    cv.rect(kx + 14, 44, 20, 22, 0x0F); roof(kx + 10, 38, 28)
    cv.rect(kx + 22, 30, 4, 8, 0x0F); cv.px(kx + 21, 30, 0x27); cv.px(kx + 26, 30, 0x27)   # shachihoko
    for (x, y) in ((kx + 12, 76), (kx + 22, 76), (kx + 32, 76), (kx + 6, 108), (kx + 18, 108), (kx + 28, 108), (kx + 40, 108), (kx + 22, 50)):
        cv.rect(x, y, 3, 5, 0x16); cv.rect(x + 1, y + 1, 1, 3, 0x27)
    # embers drifting up
    for i in range(18): cv.px(int(R.random() * W), 40 + int(R.random() * 160), 0x27 if i % 3 else 0x16)

def paint_moon(cv, L, P):
    R = random.Random(53)
    stars(cv, R, 70, 190, [0x30, 0x00])
    # the Earth, half in shadow
    ex, ey, er = 46, 44, 18
    cv.disc(ex, ey, er, 0x11)
    for (x, y, r) in ((-6, -5, 6), (-2, 2, 5), (5, -8, 4), (7, 5, 5), (-10, 7, 3)): cv.disc(ex + x, ey + y, r, 0x1A)
    for (x, y, w) in ((-12, -12, 10), (-2, -2, 8), (-12, 10, 12)): cv.rect(ex + x, ey + y, w, 2, 0x30)
    for y in range(-er, er + 1):
        for x in range(-er, er + 1):
            if x * x + y * y > er * er: continue
            if (x - 12) ** 2 + y * y < 15 * 15: cv.px(ex + x, ey + y, 0x0F if (x - 12) ** 2 + y * y < 13 * 13 else 0x00)
    # the Mochi King's palace, far behind
    p0 = 150
    def groof(x, y, w):
        for k in range(4): cv.rect(x - k, y + k, w + k * 2, 1, 0x28 if k == 0 else 0x17)
    cv.rect(p0, 124, 96, 92, 0x00)
    for x in range(p0 + 6, p0 + 94, 12): cv.rect(x, 128, 2, 88, 0x06)
    groof(p0 - 4, 118, 104)
    cv.rect(p0 + 20, 88, 56, 30, 0x00); groof(p0 + 16, 82, 64)
    cv.rect(p0 + 34, 60, 28, 22, 0x00); cv.rect(p0 + 44, 66, 8, 10, 0x28); groof(p0 + 30, 54, 36)
    cv.rect(p0 + 47, 42, 2, 12, 0x28); cv.disc(p0 + 48, 40, 2, 0x28)

def paint_night(cv, L, P):
    # MOCHI BOUNCE: a clear night, a big full moon rising behind low hills (palette 3), stars
    R = random.Random(71)
    for i in range(60):
        x = int(R.random() * W); y = 26 + int(R.random() * 150)
        cv.px(x, y, 0x30)
        if R.random() < 0.12 and cv.keep[y, x] == 0:          # a few twinkling crosses
            for (dx, dy) in ((1, 0), (-1, 0), (0, 1), (0, -1)): cv.px(x + dx, y + dy, 0x13)
    # the moon: cream with a white rim on its lit side, soft purple maria
    mx, my, mr = MOON
    for y in range(-mr, mr + 1):
        for x in range(-mr, mr + 1):
            d2 = x * x + y * y
            if d2 > mr * mr: continue
            lit = (x - 2) ** 2 + (y - 2) ** 2 > (mr - 1) ** 2
            cv.px(mx + x, my + y, 0x30 if lit else 0x38)
    for (dx, dy, r) in ((-9, -5, 4), (7, -11, 3), (8, 3, 5), (-3, 9, 3)):
        for y in range(-r, r + 1):
            for x in range(-r, r + 1):
                if x * x + y * y > r * r: continue
                xx, yy = dx + x, dy + y
                if xx * xx + yy * yy >= (mr - 2) ** 2: continue
                if (mx + xx + my + yy) % 2 == 0: cv.px(mx + xx, my + yy, 0x13)
    # low hills: the far row purple, the near row black with a purple ridge, a village's lights between them
    for x in range(W):
        h1 = 160 + math.sin(x / 26.0 + 1.3) * 7 + math.sin(x / 11.0) * 1.5
        h2 = 172 + math.sin(x / 37.0 + 4.0) * 5 + math.sin(x / 13.0 + 2) * 1
        for y in range(int(h1), 184): cv.px(x, y, 0x13 if y < int(h2) else 0x0F)
        if int(h2) < 184: cv.px(x, int(h2), 0x13)
    for x in (22, 41, 150, 171, 236):
        y = int(172 + math.sin(x / 37.0 + 4.0) * 5 + math.sin(x / 13.0 + 2)) - 2
        cv.px(x, y, 0x38)

PAINT_UNUSED = None
PAINT = {'bamboo': paint_bamboo, 'shrine': paint_shrine, 'workshop': paint_workshop, 'castle': paint_castle, 'moon': paint_moon, 'night': paint_night}

# ---------------- dango / fixed pictures ----------------
def dango_cells(bob):
    # 8x16 dango in the dango palette (indices): outline = backdrop; bob = 1 px down
    cmap = {'1': 0, 's': 1, 't': 1, 'a': 2, '7': 2, 'D': 2, 'E': 2, 'g': 3, 'h': 3, 'F': 3}
    g = [[0] * 8 for _ in range(16)]
    for j, row in enumerate(SPR['dango_p']):
        for i, ch in enumerate(row):
            if ch == '.': continue
            y = j + bob
            if y < 16: g[y][i] = cmap.get(ch, 0)
    return g[:8], g[8:]

def font_tile(ch, idx):
    t = [[0] * 8 for _ in range(8)]
    f = FONT.get(ch)
    if f:
        for r in range(7):
            for q in range(7):
                if f[r * 7 + q] == '#': t[r][q] = idx
    return t

# ---------------- fitting to the PPU ----------------
# The nametable sits one row lower than the screen (scroll_y = 8, the HUD in rows 1-2 = NT rows 2-3). A dango is
# 2 rows tall and must fill one 16x16 attribute block on its own, or the floor under it falls into the dango's
# palette (pink floors). Floors 5 rows apart alternate in parity, so the stage is cut into bands: each band shows
# the nametable one row further down (a scanline IRQ moves v in the hblank above the band's first row), so that
# every dango pair starts on an even NT row. NT rows 30+ live in the second nametable ($2800, horizontal mirroring).
CUR_RM = None
def nt_row(screen_row):
    if CUR_RM is None: return (screen_row + 1) % 30
    return screen_row + CUR_RM[screen_row]

def row_offsets(L, dango):
    """per screen row the NT offset (1 at the top, +1 at each band start), chosen so that the most dango pairs
    sit on (even, odd) NT rows"""
    need = {}
    for (c, r) in dango:
        g = grid_at(L, c, r)
        w = 10 if g in (T_PLAT, T_LTOP, T_SOLID, T_CONVL, T_CONVR, T_BLINK, T_STICKY) else 3
        need.setdefault(r - 1, []).append((r - 2, w))
    OMAX = 7
    INF = 1e9
    best = {1: (0.0, [1])}
    for sr in range(1, 30):
        nb = {}
        for o, (cst, path) in best.items():
            for o2 in (o, o + 1):
                if o2 > OMAX: continue
                if sr <= 2 and o2 != 1: continue
                cc = cst + (0.01 if o2 != o else 0)
                for (a, w) in need.get(sr, []):
                    # the pair (a, sr): both rows in one band and (a + o) even
                    if o2 != o or (a + o) % 2: cc += w
                if o2 not in nb or cc < nb[o2][0]: nb[o2] = (cc, path + [o2])
        best = nb
    cst, path = min(best.values(), key=lambda v: v[0])
    return path, cst

def build_stage(si):
    global CUR_RM
    L = LV[si]; th = L['theme']; P = PALS[th]
    CUR_RM = None
    cv = Cv(P[0][0]); cv.allowed = set(P[0])
    is_bonus = th == 'night'
    # protected areas: the HUD band and every dango cell (+ the rest of its attribute block: dango colours only)
    cv.keep[0:24, :] = 2
    dango = []
    if is_bonus:
        B = L['bonus']
        for row in B['rows']:
            y = row[0]
            for x in row[1:]: dango.append(((x - 4) // 8, y // 8))
    else:
        dango = [(d['c'], d['r']) for d in L['dango']]
    rm = None
    if not is_bonus:
        rm, rcost = row_offsets(L, dango)
        CUR_RM = rm
        print('  %s: bands %s (misfit %.2f)' % (L['name'], [(k, rm[k]) for k in range(30) if k == 0 or rm[k] != rm[k - 1]], rcost), file=sys.stderr)
    inv = {nt_row(sr): sr for sr in range(30)}
    forced = {}
    for (c, r) in dango:
        cv.keep[(r - 2) * 8:r * 8, c * 8:c * 8 + 8] = 2
        for sr in (r - 2, r - 1):
            nr = nt_row(sr); bx, by = c // 2, nr // 2
            forced[(bx, by)] = 0
            # the rest of that block: dango colours only
            for yy in range(by * 2, by * 2 + 2):
                if yy not in inv: continue
                s = inv[yy]
                for xx in range(bx * 2, bx * 2 + 2):
                    ys = s * 8
                    blk = cv.keep[ys:ys + 8, xx * 8:xx * 8 + 8]
                    blk[blk == 0] = 1
    for bx in range(16): forced[(bx, 1)] = 3        # HUD band (NT rows 2-3)
    if is_bonus:
        cv.keep[184:240, :] = 2                      # below the split: the cushions and bowls (bonus_banks)
        for bx in range(16):
            for by in (12, 13, 14, 0): forced[(bx, by)] = bonus_attr(bx, by)
    PAINT[th](cv, L, P)
    if not is_bonus:
        draw_grid(cv, L, th, P)
        extras = stage_extras(cv, L, th, P)
    else:
        extras = {'tiles': []}
    # conveyor / glass cells: forced to the floor palette, their tiles live in R3
    dyn = {}
    if not is_bonus:
        for r in range(28):
            for c in range(32):
                v = grid_at(L, c, r)
                if v in (T_CONVL, T_CONVR, T_BLINK):
                    dyn[(c, r)] = {T_CONVL: TID_CONVL, T_CONVR: TID_CONVR, T_BLINK: TID_BLINK}[v]
                    forced.setdefault((c // 2, nt_row(r) // 2), 1)
    # ---- palettes per block
    pal_rgb = [[rgb(c) for c in p] for p in P]
    img = cv.p
    attr = {}
    for by in range(30):
        for bx in range(16):
            if (bx, by) in forced: attr[(bx, by)] = forced[(bx, by)]; continue
            best = None
            for pi in (1, 2, 3, 0):
                e = 0
                for yy in range(by * 2, by * 2 + 2):
                    if yy not in inv: continue
                    sr = inv[yy]
                    for y in range(sr * 8, sr * 8 + 8):
                        for x in range(bx * 16, bx * 16 + 16):
                            cc = rgb(img[y, x]); e += min(dist(cc, q) for q in pal_rgb[pi])
                if best is None or e < best[0]: best = (e, pi)
            attr[(bx, by)] = best[1]
    # ---- tiles
    idx = np.zeros((H, W), np.int8)
    for y in range(H):
        sr = y // 8; by = nt_row(sr) // 2
        for x in range(W):
            pi = attr[(x // 16, by)]
            cc = rgb(img[y, x]); ds = [dist(cc, q) for q in pal_rgb[pi]]
            idx[y, x] = ds.index(min(ds))
    nt = [[0] * 32 for _ in range(60)]
    tiles = {}            # tuple(64) -> id (static set)
    order = []
    def tid_of(t):
        if t not in tiles: tiles[t] = len(order); order.append(t)
        return tiles[t]
    tid_of(tuple([0] * 64))      # tile 0: blank
    dset = {(c, r - 2): ('t', i) for i, (c, r) in enumerate(dango)}
    dset.update({(c, r - 1): ('b', i) for i, (c, r) in enumerate(dango)})
    # a dango over something (a pole): its own tiles in R2 from 136 up, eaten = the tile under it
    special = []
    for i, (c, r) in enumerate(dango):
        if (idx[(r - 2) * 8:r * 8, c * 8:c * 8 + 8] != 0).any():
            under = [tuple(int(v) for v in idx[sr * 8:sr * 8 + 8, c * 8:c * 8 + 8].flatten()) for sr in (r - 2, r - 1)]
            special.append((i, under))
    sp_id = {i: 136 + k * 2 for k, (i, _) in enumerate(special)}
    under_of = {}
    cells = {}
    for sr in range(30):
        for c in range(32):
            key = (c, sr)
            if key in dset:
                k, i = dset[key]; g = i % 4
                if i in sp_id: cells[key] = ('fixed', sp_id[i] + (1 if k == 'b' else 0)); continue
                cells[key] = ('fixed', TID_DANGO + g * 2 + (1 if k == 'b' else 0)); continue
            if key in dyn: cells[key] = ('fixed', dyn[key]); continue
            if is_bonus and (sr >= 23 or key in BONUS_HUD): cells[key] = ('fixed', bonus_cell(c, sr)); continue
            t = tuple(int(v) for v in idx[sr * 8:sr * 8 + 8, c * 8:c * 8 + 8].flatten())
            cells[key] = ('st', tid_of(t))
    for (name, t) in extras['tiles']: extras.setdefault('ids', {})[name] = tid_of(t)
    alts = []
    def cell_idx(pix, c, sr):
        nr = nt_row(sr); pi = attr[(c // 2, nr // 2)]; out = []
        for y in range(sr * 8, sr * 8 + 8):
            for x in range(c * 8, c * 8 + 8):
                cc = rgb(pix[y, x]); ds = [dist(cc, q) for q in pal_rgb[pi]]; out.append(ds.index(min(ds)))
        return tuple(out)
    if not is_bonus:
        for k, sp in enumerate(L['springs']):
            cv2 = Cv(cv.bg); cv2.p = cv.p.copy(); draw_spring(cv2, sp['x'], sp['y'], 2, P)
            c0 = sp['x'] // 8; sr = sp['y'] // 8 - 1
            alts.append(('spring', [(c0 + i, sr) for i in range(2)], [tid_of(cell_idx(cv2.p, c0 + i, sr)) for i in range(2)]))
        for k, m in enumerate(L['mallets']):
            cv2 = Cv(cv.bg); cv2.p = cv.p.copy()
            cv2.rect(m['x'], m['y'] - 16, 24, 6, cv.bg, True)
            cv2.spr('usu', m['x'], m['y'] - 13, {'1': 0x0F, 'b': P[1][3], 'c': P[1][2], 'd': P[1][1], 'e': P[1][1]})
            cv2.spr('usu_mochi_flat', m['x'] + 3, m['y'] - 15, {'1': 0x0F, '7': 0x30, 'D': 0x30, 'E': 0x38})
            c0 = m['x'] // 8; sr = m['y'] // 8 - 2
            alts.append(('usu', [(c0 + i, sr) for i in range(3)], [tid_of(cell_idx(cv2.p, c0 + i, sr)) for i in range(3)]))
        protect_alts = [t for a in alts for t in a[2]]
    else:
        protect_alts = []
    for (i, under) in special:
        extras.setdefault('ids', {})['under%d_t' % i] = tid_of(under[0]); extras['ids']['under%d_b' % i] = tid_of(under[1])
    n_static = len(order)
    # reduce to the static budget by merging the most alike tiles
    static_ids = [t for t in STATIC_IDS if not (136 <= t < 136 + 2 * len(special))]
    budget = len(static_ids)
    remap = list(range(n_static))
    if n_static > budget:
        A = np.array(order, np.int8)
        alive = list(range(n_static))
        use = np.zeros(n_static);
        for v in cells.values():
            if v[0] == 'st': use[v[1]] += 1
        protect = {0} | set(extras.get('ids', {}).values()) | set(protect_alts)
        while len(alive) > budget:
            best = None
            Aa = A[alive]
            for ii, a in enumerate(alive):
                if a in protect: continue
                d = (Aa != A[a]).sum(axis=1).astype(float)
                d[ii] = 1e9
                d = d * (1 + 0.15 * use[a])
                j = int(d.argmin())
                if best is None or d[j] < best[0]: best = (d[j], a, alive[j])
            _, a, b = best
            for k in range(n_static):
                if remap[k] == a: remap[k] = b
            use[b] += use[a]; alive.remove(a)
        print('  %s: %d tiles merged down to %d' % (L['name'], n_static, budget), file=sys.stderr)
    else:
        alive = list(range(n_static))
    slot = {a: static_ids[i] for i, a in enumerate(alive)}
    for sr in range(30):
        for c in range(32):
            k, v = cells[(c, sr)]
            nt[nt_row(sr)][c] = v if k == 'fixed' else slot[remap[v]]
    ids = {n: slot[remap[v]] for n, v in extras.get('ids', {}).items()}
    alt_out = [(kind, cl, [nt[nt_row(sr)][c] for (c, sr) in cl], [slot[remap[t]] for t in tl]) for (kind, cl, tl) in alts]
    # CHR: static part
    chr_static = {}
    for a in alive: chr_static[slot[a]] = order[a]
    # attributes
    at = bytearray(128)           # NT0's attribute table, then NT2's
    for by in range(30):
        for bx in range(16):
            v = attr[(bx, by)]
            b2 = by % 15
            ai = (by // 15) * 64 + (b2 // 2) * 8 + bx // 2; sh = ((b2 & 1) * 2 + (bx & 1)) * 2
            at[ai] |= v << sh
    eaten = []
    for i in range(len(dango)):
        eaten.append((ids['under%d_t' % i], ids['under%d_b' % i]) if i in sp_id else (0, 0))
    spec = [(sp_id[i], [list(u) for u in under]) for (i, under) in special]
    rows = [nt_row(sr) for sr in range(30)]
    CUR_RM = None
    return dict(rows=rows, alts=alt_out, eaten=eaten, special=spec, name=L['name'], theme=th, P=P, nt=nt, at=at, chr=chr_static, n_static=n_static, ids=ids, dango=dango, attr=attr, cv=cv, extras=extras)

def cell_tiles(cv, x, y, w, h):
    return [(x + i * 8, y + j * 8) for j in range(h) for i in range(w)]

def stage_extras(cv, L, th, P):
    # springs (base drawn here; their squashed look is a pair of extra tiles), mortars with their mochi
    out = {'tiles': [], 'springs': [], 'usu': []}
    F = P[1]
    for s in L['springs']:
        x, y = s['x'], s['y']
        draw_spring(cv, x, y, 0, P)
    for m in L['mallets']:
        x, y = m['x'], m['y']
        cmap = {'1': 0x0F, 'b': F[3], 'c': F[2], 'd': F[1], 'e': F[1]}
        cv.spr('usu', x, y - 13, cmap)
        cv.spr('usu_mochi', x + 3, y - 16, {'1': 0x0F, '7': 0x30, 'D': 0x30, 'E': 0x38})
    return out

def draw_spring(cv, x, y, sq, P):
    F = P[1]
    cv.rect(x, y - 8, 16, 8, cv.bg, True)
    cv.rect(x + 1, y - 6 + sq, 14, 6 - sq, 0x16, True); cv.rect(x + 1, y - 6 + sq, 14, 1, 0x30, True); cv.rect(x + 1, y - 1, 14, 1, 0x06, True)
    cv.rect(x + 4, y - 4 + sq, 8, 2, 0x28, True)

# ---------------- the bonus stage: below the split ----------------
MOON = (80, 154, 24)
PAD_C0 = (0, 12, 24); BOWL_C0 = (8, 20)
def bonus_attr(bx, by):
    if by in (14, 0): return 1
    if bx < 4: return 3
    if bx < 6: return 1
    if bx < 10: return 0
    if bx < 12: return 1
    return 2
def bonus_cell(c, sr):
    if (c, sr) in BONUS_HUD: return BONUS_HUD[(c, sr)]
    if sr in (23, 29): return 0
    for k, c0 in enumerate(PAD_C0):
        if c0 <= c < c0 + 8: return k * 64 + (sr - 24) * 8 + (c - c0)
    for k, c0 in enumerate(BOWL_C0):
        if c0 <= c < c0 + 4: return 192 + k * 20 + (sr - 24) * 4 + (c - c0)
    raise ValueError((c, sr))
def _hud():
    h = {}
    def text(c, sr, t):
        for i, ch in enumerate(t):
            if ch != ' ': h[(c + i, sr)] = TID_FONT[ch]
    text(1, 1, '1UP'); text(11, 1, 'BONUS STAGE'); text(27, 1, 'TIME')
    text(16, 2, '/%d' % sum(len(r) - 1 for r in LV[5]['bonus']['rows']))
    return h
BONUS_HUD = _hud()
TID_BAR = TID_METER + 4      # bonus R3: 4 bounce bars off (241..244), on (245..248); '=' at 239

def pad_bank(kind, d):
    # one cushion (kind 0 plain: colour 1 white, colour 3 cream underside; else colour 1 body, colour 2 shine) and its
    # sanbo stand, drawn in pattern indices on a 64x40 cell block (x 0..63 around the cushion centre 32, y 192..231)
    g = np.zeros((40, 64), np.int8)
    top = 196 + d - 192; half = 24 + max(0, d) * 0.6; cx = 32
    n = 24 - top - 1; hd = n - 2                       # rows of body (her feet rest on the first)
    for r in range(0, n + 1):
        y = top + r
        f = (r + 0.5) / (hd * 0.7)
        ww = round(half * (1 - (1 - min(1, f)) ** 3) ** (1 / 3))
        if r == n: ww -= 3
        elif r == n - 1: ww -= 1
        col = 1
        if kind == 0 and r >= n * 0.72: col = 3
        g[y, cx - ww:cx + ww] = col
    if kind != 0:
        y = top + 3; w = int(half * 0.55); x0 = int(cx - half * 0.6); g[y, x0:x0 + w] = 2
        y = top + 4; w = int(half * 0.25); x0 = int(cx - half * 0.5); g[y, x0:x0 + w] = 2
    # the stand (palette 1: 1 dark red, 2 red, 3 white): a red lacquer sanbo, a white-and-red cord round its tray
    S = g[24:40]
    S[0, 7:57] = 2; S[1, 7:57] = 2
    for x in range(8, 56): S[2, x] = 3 if (x // 2) % 2 else 1
    S[3, 7:57] = 2; S[4, 8:56] = 1
    S[6, 13:51] = 2; S[7:15, 14:50] = 1; S[7:15, 14] = 2; S[7:15, 49] = 2
    for k in (-1, 1):                                  # the stand's two cut-outs (low arches)
        wx = cx + k * 11
        S[10:15, wx - 4:wx + 4] = 0; S[9, wx - 3:wx + 3] = 0
    S[15, :] = 0
    assert not g[0:8, 0:8].any(), 'pad tile 0 must stay blank'
    return g

def bowl_cells(ph):
    # a lacquer bowl of zenzai (32x40 at x 64 / 160, y 192): the soup seen over the rim, shiratama bobbing, a bubble
    g = np.zeros((40, 32), np.int8)
    g[7, 4:28] = 2; g[8, 2:30] = 2                                         # the far rim
    g[9:12, 1:31] = 1; g[9:12, 0] = 2; g[9:12, 31] = 2                       # the soup
    for b in range(7): g[9 + (b % 3), 3 + (b * 9 + 2) % 26] = 2              # beans
    g[12, 0:32] = 2                                                         # the near rim
    for y in range(13, 30):
        k = (y - 13) / 17; ins = round(k * k * 8)
        g[y, ins:32 - ins] = 1
        if y < 26: g[y, ins + 2] = 2
    g[17, 5:27] = 2
    g[30:32, 10:22] = 1; g[30, 10:22] = 2
    for m, x in enumerate((6, 20)):                                         # shiratama on the soup
        y = 9 + ((ph + m * 2) // 2) % 2
        g[y, x:x + 5] = 3; g[y - 1, x + 1:x + 4] = 3; g[y + 1, x + 1:x + 4] = 1
    bx = (13, 26, 4, 16)[ph]
    if ph & 1 == 0: g[8, bx] = 3; g[8, bx + 1] = 3
    else: g[7, bx] = 3
    return g

def cells_to_tiles(g, cols, rows):
    out = []
    for r in range(rows):
        for c in range(cols):
            out.append([int(v) for v in g[r * 8:r * 8 + 8, c * 8:c * 8 + 8].flatten()])
    return out

def bonus_banks():
    # 13 depth states (d -4..8) for the plain cushion (bank R0 below the split) and for the sakura / yomogi ones
    # (R1, R2 share theirs), then 4 phases of the bowls (R3)
    plain, other = [], []
    for d in range(-4, 9):
        for (lst, kind) in ((plain, 0), (other, 1)):
            b = bytearray(1024)
            for i, t in enumerate(cells_to_tiles(pad_bank(kind, d), 8, 5)): b[i * 16:(i + 1) * 16] = tile_bytes(t)
            lst.append(bytes(b))
    bowls = []
    for ph in range(4):
        b = bytearray(1024)
        for k in range(2):
            for i, t in enumerate(cells_to_tiles(bowl_cells((ph + k * 2) % 4), 4, 5)): b[(k * 20 + i) * 16:(k * 20 + i + 1) * 16] = tile_bytes(t)
        bowls.append(bytes(b))
    return plain, other, bowls

def bonus_r3():
    r3 = bytearray(1024)
    def put(tid, t): r3[(tid - 192) * 16:(tid - 191) * 16] = tile_bytes(t)
    for ch, tid in TID_FONT.items(): put(tid, font_tile(ch, 1 if ch.isdigit() else 3))
    life = [[0] * 8 for _ in range(8)]
    for j, row in enumerate(SPR['life'][:8]):
        for i, ch in enumerate(row[:8]):
            if ch in '7': life[j][i] = 1
            elif ch in 's6': life[j][i] = 3
    put(TID_LIFE, life)
    put(TID_METER + 2, font_tile('=', 3))          # '=' where the picture font has it (TX)
    for i in range(4):
        for on in (0, 1):
            t = [[0] * 8 for _ in range(8)]; h = 2 + 2 * i
            for y in range(8 - h, 8):
                for x in range(1, 7):
                    edge = y == 8 - h or y == 7 or x in (1, 6)
                    t[y][x] = 2 if edge else ((3 if i == 3 else 1) if on else 0)
            put(TID_BAR + i + on * 4, t)
    box = [[[1] * 8] + [[0] * 8] * 7, [[0] * 8] * 7 + [[1] * 8], [[1] + [0] * 7 for _ in range(8)], [[0] * 7 + [1] for _ in range(8)], [[0] * 8 for _ in range(8)], [[3] * 8 for _ in range(8)]]
    for i, t in enumerate(box): put(TID_BOX + i, t)
    return bytes(r3)

# ---------------- R2 / R3 banks ----------------
def tile_bytes(t):
    lo = bytearray(8); hi = bytearray(8)
    for y in range(8):
        for x in range(8):
            v = t[y * 8 + x] if len(t) == 64 else t[y][x]
            if v & 1: lo[y] |= 0x80 >> x
            if v & 2: hi[y] |= 0x80 >> x
    return bytes(lo + hi)

BOB_STEPS = 8
def dango_bob(step, g):
    # dango of group g are 1 px lower for about a third of an 88-frame cycle, groups a quarter apart
    t = (step / BOB_STEPS + g / 4) % 1
    return 1 if math.sin(t * 2 * math.pi) > 0.6 else 0

def build_banks(st):
    P = st['P']; th = st['theme']
    banks = []
    base = bytearray(4096)
    for tid, t in st['chr'].items(): base[tid * 16:(tid + 1) * 16] = tile_bytes(t)
    banks.append(bytes(base[0:1024])); banks.append(bytes(base[1024:2048]))
    for step in range(BOB_STEPS):
        b = bytearray(base[2048:3072])
        for (tid0, under) in st['special']:
            top, bot = dango_cells(dango_bob(step, 0))
            for k, (dd, uu) in enumerate(((top, under[0]), (bot, under[1]))):
                t = [dd[y][x] if dd[y][x] else uu[y * 8 + x] for y in range(8) for x in range(8)]
                tid = tid0 + k - 128
                b[tid * 16:(tid + 1) * 16] = tile_bytes(t)
        for g in range(4):
            top, bot = dango_cells(dango_bob(step, g))
            for k, tt in enumerate((top, bot)):
                tid = TID_DANGO + g * 2 + k - 128
                b[tid * 16:(tid + 1) * 16] = tile_bytes(tt)
        banks.append(bytes(b))
    if th == 'night':
        return banks + [bonus_r3()] * 8
    # R3: font + HUD bits, then conveyor phase (4) x glass on/off (2)
    r3 = bytearray(1024)
    def put(tid, t): r3[(tid - 192) * 16:(tid - 191) * 16] = tile_bytes(t)
    for ch, tid in TID_FONT.items(): put(tid, font_tile(ch, 2 if ch.isdigit() else 3))
    # life icon: Pyon's head in white / yellow
    life = [[0] * 8 for _ in range(8)]
    for j, row in enumerate(SPR['life'][:8]):
        for i, ch in enumerate(row[:8]):
            if ch in '7': life[j][i] = 2
            elif ch in 's6': life[j][i] = 3
    put(TID_LIFE, life)
    for n in range(9):
        t = [[0] * 8 for _ in range(8)]
        for x in range(8):
            t[2][x] = 1; t[6][x] = 1
            for y in (3, 4, 5): t[y][x] = 3 if x < n else 1
        put(TID_METER + n, t)
    fi = [[0] * 8 for _ in range(8)]
    for j, row in enumerate(SPR['fan_ico'][:8]):
        for i, ch in enumerate(row[:8]):
            if ch != '.': fi[j][i] = 1 if ch == '1' else 3 if ch in 'mnlo' else 2
    put(TID_FANICO, fi)
    box = [
        [[1] * 8] + [[0] * 8] * 7,                     # top edge
        [[0] * 8] * 7 + [[1] * 8],                     # bottom edge
        [[1] + [0] * 7 for _ in range(8)],            # left
        [[0] * 7 + [1] for _ in range(8)],            # right
        [[0] * 8 for _ in range(8)],                  # black fill
        [[3] * 8 for _ in range(8)],                  # solid yellow
    ]
    for i, t in enumerate(box): put(TID_BOX + i, t)
    F = P[1]
    out = []
    for ph in range(4):
        for on in (1, 0):
            b = bytearray(r3)
            for (tid, v) in ((TID_CONVL, T_CONVL), (TID_CONVR, T_CONVR)):
                cv = Cv(P[0][0]); conv_tile(cv, 0, 0, v, ph, F); b[(tid - 192) * 16:(tid - 191) * 16] = tile_bytes(cv_idx(cv, F))
            cv = Cv(P[0][0]); blink_tile(cv, 0, 0, on, P); b[(TID_BLINK - 192) * 16:(TID_BLINK - 191) * 16] = tile_bytes(cv_idx(cv, F))
            out.append(bytes(b))
    banks += out
    return banks

def cv_idx(cv, pal):
    t = []
    pr = [rgb(c) for c in pal]
    for y in range(8):
        for x in range(8):
            cc = rgb(cv.p[y, x]); ds = [dist(cc, q) for q in pr]; t.append(ds.index(min(ds)))
    return t

def preview(st, banks, path, z=2, ds=(0, 0, 0)):
    BB = bonus_banks() if st['theme'] == 'night' else None
    from PIL import Image
    img = Image.new('RGB', (256, 240))
    P = st['P']
    for sr in range(30):
        nr = st['rows'][sr]
        for c in range(32):
            tid = st['nt'][nr][c]
            bank = banks[tid // 64] if tid < 128 else banks[2] if tid < 192 else banks[2 + BOB_STEPS]
            if st['theme'] == 'night' and sr >= 23:
                pl, ot, bw = BB
                bank = [pl[ds[0] + 4], ot[ds[1] + 4], ot[ds[2] + 4], bw[0]][tid // 64]
            off = (tid % 64) * 16
            pi = st['attr'][(c // 2, nr // 2)]
            for y in range(8):
                lo = bank[off + y]; hi = bank[off + 8 + y]
                for x in range(8):
                    v = ((lo >> (7 - x)) & 1) | (((hi >> (7 - x)) & 1) << 1)
                    img.putpixel((c * 8 + x, sr * 8 + y), rgb(P[pi][v]))
    img = img.resize((256 * z, 240 * z), Image.NEAREST)
    img.save(path)

def emit(stages):
    # src/gen/bg.inc: per stage palettes, nametable + attributes, dango eaten tiles, spring / mortar alternates
    L = ['; generated by tools/bgart.py — do not edit', '.segment "SCRDATA"']
    L.append('TID_DANGO = %d' % TID_DANGO)
    for ch, t in TID_FONT.items():
        nm = {'!': 'EXCL', '?': 'QUES', '-': 'DASH', '.': 'DOT', '>': 'GT', ':': 'COLON', '/': 'SLASH', "'": 'APOS'}.get(ch, ch)
        L.append('TID_%s = %d' % (nm if not ch.isdigit() else 'D' + ch, t))
    for n in ('LIFE', 'METER', 'FANICO', 'CONVL', 'CONVR', 'BLINK', 'BOX'): L.append('TID_%s = %d' % (n, globals()['TID_' + n]))
    for si, st in enumerate(stages):
        L.append('bg%d_pal:' % si)
        L.append('  .byte ' + ', '.join('$%02X' % c for p in st['P'] for c in p))
        L.append('bg%d_banks:   ; R0, R1, 8 x R2 (dango bob), 8 x R3 (conveyor phase x glass)' % si)
        L.append('  .byte ' + ', '.join(map(str, st['banks'])))
        L.append('bg%d_nt:' % si)
        flat = [v for row in st['nt'][:30] for v in row] + list(st['at'][:64])
        for i in range(0, 1024, 32): L.append('  .byte ' + ','.join(str(v) for v in flat[i:i + 32]))
        L.append('bg%d_nt2:   ; the second nametable ($2800): rows 0-7, then its first 16 attribute bytes' % si)
        flat = [v for row in st['nt'][30:38] for v in row] + list(st['at'][64:80])
        for i in range(0, len(flat), 32): L.append('  .byte ' + ','.join(str(v) for v in flat[i:i + 32]))
        rows = st['rows']
        sp = [k for k in range(1, 30) if rows[k] != rows[k - 1] + 1] if st['theme'] != 'night' else []
        L.append('bg%d_rows:   ; per screen row its NT row (30+ = the second nametable)' % si)
        L.append('  .byte ' + ', '.join(map(str, rows)))
        L.append('bg%d_sp:   ; band starts: n, then per band its screen row' % si)
        L.append('  .byte %d%s' % (len(sp), ''.join(', %d' % k for k in sp)))
        L.append('bg%d_eat:   ; per dango: tile left when eaten (top, bottom)' % si)
        L.append('  .byte ' + (', '.join('%d,%d' % e for e in st['eaten']) if st['eaten'] else '0'))
        L.append('bg%d_alt:   ; n, then per entry: kind (0 spring, 1 mortar), cells, NT hi, NT lo, normal tiles, other tiles' % si)
        L.append('  .byte %d' % len(st['alts']))
        for (kind, cl, norm, other) in st['alts']:
            c, sr = cl[0]; nr = st['rows'][sr]; a = (0x2000 + nr * 32 if nr < 30 else 0x2800 + (nr - 30) * 32) + c
            L.append('  .byte %d, %d, $%02X, $%02X, %s, %s' % (0 if kind == 'spring' else 1, len(cl), a >> 8, a & 255, ', '.join(map(str, norm)), ', '.join(map(str, other))))
    for t in ('pal', 'banks', 'nt', 'nt2', 'rows', 'sp', 'eat', 'alt'):
        L.append('bg_%s_lo: .byte %s' % (t, ', '.join('<bg%d_%s' % (i, t) for i in range(len(stages)))))
        L.append('bg_%s_hi: .byte %s' % (t, ', '.join('>bg%d_%s' % (i, t) for i in range(len(stages)))))
    return L

if __name__ == '__main__':
    which = [int(a) for a in sys.argv[1:]] or range(len(LV))
    for si in which:
        st = build_stage(si); banks = build_banks(st)
        print(st['name'], 'static tiles', st['n_static'])
        preview(st, banks, '/tmp/bg%d.png' % si)
        if st['theme'] == 'night': preview(st, banks, '/tmp/bg%db.png' % si, 3, (-4, 8, 3))
