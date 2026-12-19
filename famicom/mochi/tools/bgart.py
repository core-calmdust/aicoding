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
TID_ONE = TID_METER                                              # 237: the HUD's 1UP '1' in the letters' red (こあ 2026-12-11; the HUD meter is gone)
TID_CONVL = TID_FANICO + 1                                       # 247
TID_CONVR = TID_CONVL + 1                                        # 248
TID_BLINK = TID_CONVR + 1                                        # 249
TID_BOX = TID_BLINK + 1                                          # 250..255: banner frame: top, bottom, left, right, corners?
assert TID_BOX + 6 <= 256
# the HUD's stage name in white (こあ 2026-12-11「STAGE の下のステージ名、色を別の色に」): each stage's R3 holds the
# letters of its own name in the digits' colour (2, white) in the slots the stage screens never use: the old fan
# meter (238-245), the fan icon (246), then Z Q X J (no banner or HUD word on a stage spells them)
NAME_SLOTS = list(range(TID_METER + 1, TID_FANICO + 1)) + [TID_FONT[c] for c in 'ZQXJ']
def name_tids(name):
    out = {}
    for ch in name:
        if ch != ' ' and ch not in out: out[ch] = NAME_SLOTS[len(out)]
    return out
STATIC_IDS = list(range(0, 128)) + list(range(136, 192))         # 184 tiles

# ---------------- canvas ----------------
REC_META = [None]
# the swaying pieces of the scenery (こあ2 2026-12-13「これらの演出も移植3作に可能な限り」, after the arcade's
# scenery.js): each painter records the pixels of a piece as it paints it; anim_objects turns them into 8 steps of the
# background's life (R2), the piece shifted sideways by shift(x, y, meta, a) for each of the 8 amplitudes a
SWAYS = []
def rec_piece(cv, paint, shift, amps):
    cv.rec = []
    try: paint()
    finally: recs, cv.rec = cv.rec, None
    if recs: SWAYS.append((recs, shift, amps))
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
        if self.rec is not None: self.rec.append((x, y, int(self.p[y, x]), c, REC_META[0]))
        self.p[y, x] = c
    rec = None    # a list while a swaying piece is painted (rec_piece): (x, y, the pixel before, the colour, REC_META)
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
    # night grove under an indigo sky (as the arcade's): far stalks 0B, near stalks 0A lit 1A; the moon and stars in
    # the HUD's
    'bamboo':   [[0x0F, 0x25, 0x30, 0x2A], [0x0F, 0x0A, 0x1A, 0x2A], [0x0F, 0x0B, 0x0A, 0x1A], [0x0F, 0x27, 0x30, 0x16]],
    # a black night (こあ: the blue was too strong), the torii, dark-red seigaiha waves, grey stone lanterns and flagstones
    'shrine':   [[0x0F, 0x25, 0x30, 0x2A], [0x0F, 0x06, 0x16, 0x27], [0x0F, 0x00, 0x16, 0x06], [0x0F, 0x00, 0x30, 0x16]],
    # a dim wooden hall: red-brown walls (the backdrop) under a black kumiko lattice, black beams, warm lanterns
    # (its HUD palette's colour 1 is black: no scenery uses it, and it is the banner panel's opaque black — the backdrop
    # is the wall's brown here)
    'workshop': [[0x07, 0x25, 0x30, 0x2A], [0x07, 0x0F, 0x17, 0x38], [0x07, 0x0F, 0x17, 0x27], [0x07, 0x0F, 0x30, 0x16]],
    # a blood-red dusk: an indigo sky (the backdrop), the keep in black, a dim deep-red sun and maroon smoke
    # (the arcade toned its sun down: こあ「4面がちょっとギラギラしてて見づらい」), grey ishigaki in the HUD's
    'castle':   [[0x0F, 0x25, 0x30, 0x2A], [0x0F, 0x08, 0x18, 0x28], [0x0F, 0x08, 0x18, 0x16], [0x0F, 0x00, 0x30, 0x16]],
    # the moon: white-jade floors with gold over grey; the palace in jade-grey, red and gold; the Earth's crescent,
    # stars and grey regolith in the HUD's
    'moon':     [[0x0F, 0x25, 0x30, 0x2A], [0x0F, 0x00, 0x28, 0x30], [0x0F, 0x00, 0x10, 0x30], [0x0F, 0x00, 0x30, 0x16]],
    # the bonus stage: 0 dango + the sakura cushion, 1 lacquer bowls / sanbo stands, 2 the yomogi cushion,
    # 3 HUD (digits colour 1, letters 3), the plain cushion, the moon and the hills
    'night':    [[0x0F, 0x25, 0x30, 0x2A], [0x0F, 0x06, 0x16, 0x30], [0x0F, 0x2A, 0x30, 0x1A], [0x0F, 0x30, 0x13, 0x16]],
}

# conveyors: workshop's are black belts with cream chevrons in the scenery palette (2)
CONV_PAL = {'workshop': 2}

# ---------------- grid tiles (floors, ladders, poles ...) ----------------
def draw_grid(cv, L, th, P):
    F = P[1]; S = P[2]; Hh = P[3]
    dk, md, lt = F[1], F[2], F[3]
    for r in range(28):
        for c in range(32):
            v = grid_at(L, c, r); x = c * 8; y = r * 8
            if v in (T_PLAT, T_LTOP, T_SOLID, T_CONVL, T_CONVR, T_BLINK):
                # a solid block above the ground (the tutorial's steps): the bamboo's earth is black, so planks there
                if v == T_SOLID and r < 27 and th == 'bamboo': plat_tile(cv, x, y, c, th, P)
                elif v == T_SOLID: ground_tile(cv, x, y, c, r, th, P)
                elif v in (T_CONVL, T_CONVR): conv_tile(cv, x, y, v, 0, P[CONV_PAL.get(th, 1)], True)
                elif v == T_BLINK: blink_tile(cv, x, y, True, P, True)
                else: plat_tile(cv, x, y, c, th, P)
            elif v == T_STICKY: sticky_tile(cv, x, y, c, r, L, P)
            elif v == T_SPIKE: spike_tile(cv, x, y, P)
            if v in (T_LAD, T_LTOP): ladder_tile(cv, x, y, th, P, v == T_LTOP)
            if v == T_LTOP and grid_at(L, c ^ 1, r) == T_STICKY:
                # a ladder's top sharing an attribute block with the goo (dango palette): a plain white slab, the
                # ladder in pink, so it still reads as floor and not as a hole in the goo
                cv.rect(x, y, 8, 7, P[0][2], True); cv.rect(x, y + 7, 8, 1, cv.bg, True)
                cv.rect(x + 1, y, 1, 8, P[0][1], True); cv.rect(x + 6, y, 1, 8, P[0][1], True)
                for i in (2, 5): cv.rect(x + 2, y + i, 4, 1, P[0][1], True)
    # floor spans: the structure hanging under each floor (the row under a floor is in the floor's attribute block)
    # and the spans' ends
    FL = (T_PLAT, T_LTOP)
    for r in range(27):
        for c in range(32):
            if grid_at(L, c, r) not in FL: continue
            x = c * 8; y = r * 8
            lend = c == 0 or grid_at(L, c - 1, r) not in FL
            rend = c == 31 or grid_at(L, c + 1, r) not in FL
            if lend and c > 0: end_cap(cv, x, y, th, P, -1)
            if rend and c < 31: end_cap(cv, x, y, th, P, 1)
            if r + 1 < 27 and grid_at(L, c, r + 1) == T_E:
                under_tile(cv, x, y + 8, c, th, P, lend and c > 0, rend and c < 31)
    for p in L.get('poles', []):
        for r in range(p['r0'], p['r1'] + 1): pole_tile(cv, p['c'] * 8, r * 8, r, th, P)
    # the ground below the bottom floor (screen rows 28-29)
    for r in (28, 29):
        for c in range(32): ground_tile(cv, c * 8, r * 8, c, r, th, P)

def plat_tile(cv, x, y, c, th, P):
    F = P[1]; dk, md, lt = F[1], F[2], F[3]; bg = cv.bg
    def rows(ks):
        for i, k in enumerate(ks): cv.rect(x, y + i, 8, 1, k, True)
    if th == 'bamboo':     # a thick pole lying flat, lit from above: a long shine, a node ridge every other tile,
        rows([lt, lt, md, md, md, dk, dk, bg])          # a rope lashing every fourth
        cv.rect(x + (0 if c & 1 else 1), y + 2, 4 if c & 1 else 3, 1, lt, True)
        if c & 1 == 0:
            cv.rect(x + 6, y, 1, 6, lt, True); cv.rect(x + 7, y, 1, 7, dk, True); cv.px(x + 6, y + 5, md, True)
        if c % 4 == 3:                                  # the lashing: three wraps of rope
            for k in (1, 3, 5):
                cv.rect(x + k, y, 1, 7, md, True); cv.px(x + k, y + 1, lt, True); cv.px(x + k, y + 5, dk, True)
    elif th == 'shrine':   # a red lacquer beam: a gold edge, a lit face, gold fittings
        rows([lt, md, md, md, md, dk, dk, bg])
        if c % 4 == 0:                                  # kanagu: a gold plate with a rivet and a shadow
            cv.rect(x + 1, y + 1, 5, 4, lt, True); cv.rect(x + 2, y + 5, 5, 1, dk, True); cv.rect(x + 6, y + 2, 1, 3, dk, True)
            cv.px(x + 3, y + 2, md, True)
        else:
            cv.rect(x + (c * 3) % 6, y + 1, 2, 1, lt, True)   # a glint on the lacquer
    elif th == 'workshop': # planks: a lit edge, grain, joints and nail heads
        rows([lt, md, md, md, dk, md, dk, bg])
        if c % 3 == 0: cv.rect(x + 7, y + 1, 1, 5, dk, True); cv.px(x + 6, y + 2, lt, True)
        if c % 3 == 1: cv.px(x + 3, y + 2, dk, True); cv.rect(x + 1, y + 3, 3, 1, dk, True)
        if c % 3 == 2: cv.rect(x + 2, y + 5, 4, 1, lt, True)
    elif th == 'castle':   # kawara: a lit ridge over channels of round tiles
        rows([lt, lt, md, md, md, md, dk, bg])
        for k in (0, 4):
            cv.rect(x + k, y + 2, 1, 4, dk, True); cv.rect(x + k + 1, y + 2, 1, 4, lt, True)
        if c % 4 == 0: cv.rect(x + 3, y, 2, 2, md, True)
    elif th == 'moon':     # white jade with a gold inlay and a navy underside
        rows([lt, lt, md, lt, lt, dk, dk, bg])
        if c & 1 == 0: cv.rect(x + 3, y + 1, 2, 3, md, True); cv.px(x + 3, y + 2, lt, True)
        else: cv.px(x + 6, y + 4, md, True)
    else:
        for i, k in enumerate([lt, md, md, dk, dk, bg, bg, bg]): cv.rect(x, y + i, 8, 1, k, True)

def end_cap(cv, x, y, th, P, side):
    # the end of a floor span (side -1 left, 1 right), inside the end tile
    F = P[1]; dk, md, lt = F[1], F[2], F[3]; bg = cv.bg
    ex = x if side < 0 else x + 7          # the outermost column
    inn = 1 if side < 0 else -1
    if th == 'bamboo':     # the pole's cut end: a pale ring around the hollow
        cv.rect(ex, y, 1, 7, dk, True); cv.rect(ex + inn, y, 1, 7, lt, True)
        cv.rect(ex + inn * 2, y + 2, 1, 3, dk, True)
    elif th == 'shrine':   # kibana: a gold-capped beam end
        cv.rect(min(ex, ex + inn * 2), y, 3, 7, lt, True); cv.rect(ex, y + 5, 1, 2, dk, True)
        cv.px(ex + inn, y + 3, dk, True)
    elif th == 'castle':   # onigawara: a dark end tile with a lit rim
        cv.rect(min(ex, ex + inn * 3), y, 4, 7, dk, True); cv.rect(min(ex, ex + inn * 3), y, 4, 1, lt, True)
        cv.px(ex + inn, y + 2, lt, True); cv.px(ex + inn * 2, y + 3, md, True)
    elif th == 'workshop': # end grain
        cv.rect(ex, y, 1, 7, dk, True); cv.px(ex + inn, y + 2, lt, True); cv.px(ex + inn, y + 4, dk, True)
    elif th == 'moon':     # a gold cap
        cv.rect(min(ex, ex + inn), y, 2, 7, md, True); cv.px(ex, y, lt, True)

def under_tile(cv, x, y, c, th, P, lend, rend):
    # the row under a floor (same attribute block, so the floor's palette); drawn only into empty cells
    F = P[1]; dk, md, lt = F[1], F[2], F[3]
    if th == 'bamboo':     # a second, thinner pole lashed under the first
        for i, k in enumerate([dk, lt, md, md, dk]): cv.rect(x, y + i, 8, 1, k)
        if c & 1: cv.rect(x + 3, y + 1, 1, 3, dk); cv.px(x + 4, y + 1, lt)
        if c % 4 == 2:
            for i in range(5):
                cv.px(x + 2 + (i & 1), y + i, lt if i & 1 else dk); cv.px(x + 4 - (i & 1), y + i, dk if i & 1 else lt)
        if lend: cv.rect(x, y, 2, 5, cv.bg)
        if rend: cv.rect(x + 6, y, 2, 5, cv.bg)
    elif th == 'shrine':   # the underside: a dark board, rafter ends and, here and there, a hanging lantern
        cv.rect(x, y, 8, 1, dk)
        for k in (1, 5): cv.rect(x + k, y + 1, 2, 2, md); cv.px(x + k, y + 1, lt)
        if c % 6 == 3:
            cv.rect(x + 3, y + 1, 1, 1, dk)
            cv.rect(x + 1, y + 2, 5, 1, dk); cv.rect(x, y + 3, 7, 3, lt); cv.rect(x + 1, y + 6, 5, 1, dk)
            cv.rect(x + 1, y + 3, 5, 1, md); cv.px(x + 3, y + 4, md)
            cv.rect(x + 3, y + 7, 1, 1, lt)
    elif th == 'castle':   # the eave's front: a row of round tile ends, each lit at its top-left
        for k in (0, 4):
            cv.rect(x + k + 1, y, 2, 1, md); cv.rect(x + k, y + 1, 4, 2, md); cv.rect(x + k + 1, y + 3, 2, 1, dk)
            cv.px(x + k + 1, y + 1, lt); cv.px(x + k + 2, y + 2, dk)
    elif th == 'workshop': # a black joist with a lit lower edge
        cv.rect(x, y, 8, 3, dk); cv.rect(x, y + 3, 8, 1, md)
        if c % 4 == 0: cv.px(x + 3, y + 1, md)
    elif th == 'moon':     # the eave: a dark board, round tile ends lit white at the top-left, a gold fringe
        cv.rect(x, y, 8, 1, dk)
        for k in (0, 4):
            cv.rect(x + k, y + 1, 4, 3, dk); cv.px(x + k + 1, y + 1, lt); cv.px(x + k + 2, y + 1, md if False else lt)
            cv.px(x + k + 1, y + 2, md)
        cv.rect(x, y + 4, 8, 1, dk)
        cv.rect(x, y + 5, 8, 1, md); cv.px(x + 1, y + 6, md); cv.px(x + 5, y + 6, md)
        cv.px(x + 3, y + 7, md)

def ground_tile(cv, x, y, c, r, th, P):
    F = P[1]; dk, md, lt = F[1], F[2], F[3]
    if th == 'bamboo':     # the top row: lit grass over black earth; below: roots and pebbles
        cv.rect(x, y, 8, 8, cv.bg, True)
        if r == 27:
            cv.rect(x, y, 8, 1, lt, True); cv.rect(x, y + 1, 8, 2, md, True); cv.rect(x, y + 3, 8, 1, dk, True)
            for k in range(4):            # grass blades hanging over the edge, a lit tip on some
                bx = (c * 5 + k * 2) % 8; cv.rect(x + bx, y + 3, 1, 1 + (k + c) % 2 * 2, md if k % 2 else dk, True)
            cv.px(x + (c * 3) % 4 * 2, y + 1, lt, True)
        else:
            k = (c * 3 + r * 5) % 8
            if k == 0: cv.rect(x + 2, y + 2, 3, 2, dk, True); cv.px(x + 2, y + 2, md, True)          # a pebble
            elif k == 5: cv.rect(x + 5, y + 5, 2, 1, dk, True); cv.px(x + 5, y + 5, md, True)
            elif k in (2, 3):                                                                        # a root
                for j in range(8): cv.px(x + j, y + 4 + (j // 3) % 2, dk, True)
    elif th == 'shrine':   # grey flagstones, navy joints, a lit top edge
        cv.rect(x, y, 8, 8, 0x00, True)
        if r == 27: cv.rect(x, y, 8, 1, 0x30, True); cv.rect(x, y + 7, 8, 1, cv.bg, True); cv.rect(x + (0 if c & 1 else 7), y + 1, 1, 6, cv.bg, True)
        else: cv.rect(x, y + 7, 8, 1, cv.bg, True); cv.rect(x + ((r & 1) * 4), y, 1, 7, cv.bg, True)
    elif th == 'workshop': # the hall's floorboards: a lit edge, then dark boards with black joints
        cv.rect(x, y, 8, 8, cv.bg, True)
        if r == 27:
            cv.rect(x, y, 8, 1, lt, True); cv.rect(x, y + 1, 8, 2, md, True); cv.rect(x, y + 3, 8, 1, dk, True)
            if c % 4 == 0: cv.rect(x, y + 1, 1, 3, dk, True)
        else:
            cv.rect(x, y + 3, 8, 1, 0x0F, True); cv.rect(x, y + 7, 8, 1, 0x0F, True)
            cv.rect(x + ((c * 3 + r) % 4) * 2, y + (r & 1) * 4, 1, 3, 0x0F, True)
    elif th == 'castle':   # ishigaki: dressed grey stones, lit top-left edges, indigo joints (palette 3)
        cv.rect(x, y, 8, 8, 0x00, True)
        off = (r & 1) * 4
        cv.rect(x, y + 7, 8, 1, cv.bg, True); cv.rect(x + ((off + 3) & 7), y, 1, 7, cv.bg, True)
        cv.rect(x, y, 8, 1, 0x30, True) if r == 27 else cv.rect(x + ((off + 4) & 7), y, 3, 1, 0x30, True)
        cv.px(x + ((off + 4) & 7), y + 1, 0x30, True)
        if (c * 5 + r * 3) % 7 == 0: cv.px(x + ((off + 6) & 7), y + 4, 0x30, True)
    elif th == 'moon':     # grey regolith with craters (lit rims), a pale top edge
        cv.rect(x, y, 8, 8, 0x00, True)
        if r == 27: cv.rect(x, y, 8, 1, 0x30, True); cv.px(x + (c * 5) % 8, y + 1, 0x30, True)
        k = (c * 7 + r * 3) % 5
        if k == 0: cv.rect(x + 2, y + 3, 4, 2, 0x0F, True); cv.rect(x + 2, y + 5, 4, 1, 0x30, True)
        elif k == 2: cv.px(x + 5, y + 4, 0x0F, True); cv.px(x + 6, y + 5, 0x30, True)
    else:
        cv.rect(x, y, 8, 8, dk, True)

def ladder_tile(cv, x, y, th, P, top):
    S = P[2]; F = P[1]
    # in the floor's colours: the row under a floor shares its attribute block with the floor (palette 1)
    rail, rung, shade = {'bamboo': (F[2], F[3], F[1]), 'shrine': (F[2], F[3], F[1]), 'workshop': (F[2], F[3], F[1]),
                         'castle': (F[3], F[2], F[1]), 'moon': (F[2], F[3], F[1])}.get(th, (F[2], F[3], F[1]))
    cv.rect(x + 1, y, 1, 8, rail, True); cv.rect(x + 6, y, 1, 8, rail, True)
    for i in (2, 6):
        cv.rect(x + 2, y + i, 4, 1, rung, True); cv.rect(x + 2, y + i + 1, 4, 1, shade, True)
    if th == 'bamboo':     # bamboo rails: a node every tile
        cv.px(x + 1, y + 4, shade, True); cv.px(x + 6, y + 4, shade, True)

def grid_at_tile(cv, x, y): return False

def pole_tile(cv, x, y, r, th, P):
    Hh = P[3]; F = P[1]
    a, b = {'bamboo': (0x2A, 0x1A), 'shrine': (0x30, 0x00), 'workshop': (0x27, 0x0F)}.get(th, (0x30, 0x00))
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

def sticky_tile(cv, x, y, c, r, L, P):
    # sticky mochi in the dango palette (0: sakura pink 25, white 30), as the arcade's pink goo (こあ 2026-12-11
    # 「5面の遅くなる床の色が普通の床とあまり変わらない」): a white gloss, air pockets, a dithered underside and pink
    # drips hanging into the row below. build_stage forces these blocks to palette 0 (a run must start on an even column).
    bg = cv.bg; K, Wt = P[0][1], P[0][2]
    lend = grid_at(L, c - 1, r) != T_STICKY; rend = grid_at(L, c + 1, r) != T_STICKY
    cv.rect(x, y, 8, 8, K, True)
    cv.rect(x + 1 + (c * 3) % 4, y + 1, 3, 1, Wt, True); cv.px(x + (c * 5) % 7, y, Wt, True)
    if c & 1: cv.px(x + 2, y + 3, Wt, True); cv.px(x + 2, y + 4, bg, True)
    else: cv.px(x + 5, y + 4, Wt, True); cv.px(x + 5, y + 5, bg, True)
    for xx in range(8):
        if (xx + c) & 1: cv.px(x + xx, y + 6, bg, True)
    if lend: cv.px(x, y, bg, True); cv.px(x, y + 7, bg, True)
    if rend: cv.px(x + 7, y, bg, True); cv.px(x + 7, y + 7, bg, True)
    # the row below: drips of mochi, one or two to a tile, of different lengths
    if r + 1 < 27 and grid_at(L, c, r + 1) == T_E:
        cv.rect(x, y + 8, 8, 8, bg, True)
        for (dx, n) in (((1 + c * 3) % 6, 2 + (c * 7) % 4), ((5 + c * 5) % 7, 1 + (c * 3) % 3)):
            if lend and dx == 0 or rend and dx == 7: continue
            cv.rect(x + dx, y + 8, 2 if n > 2 else 1, 1, K, True)
            cv.rect(x + dx, y + 9, 1, n - 1, K, True)
            if n > 3: cv.px(x + dx, y + 8 + n, K, True)

def spike_tile(cv, x, y, P):
    for i in (0, 4):
        cv.rect(x + i + 1, y + 4, 2, 4, 0x10, True); cv.rect(x + i + 1, y + 2, 2, 2, 0x30, True); cv.px(x + i + 1, y + 1, 0x30, True)

# ---------------- backdrops ----------------
def stars(cv, R, n, ymax, cols):
    for i in range(n):
        x = int(R.random() * W); y = 24 + int(R.random() * (ymax - 24))
        cv.px(x, y, cols[0] if R.random() < 0.3 else cols[1])

# ---------------- accents (こあ 2026-12-11「モノトーンの階調…差し色を入れたらリッチに」) ----------------
def grid_clear(L, c0, r0, w, h):
    # no floor, ladder or pole in these cells, nor a floor just above (its under-row structure)
    FLR = (T_PLAT, T_LTOP, T_CONVL, T_CONVR, T_BLINK, T_STICKY, T_SOLID)
    for r in range(r0, r0 + h):
        for c in range(c0, c0 + w):
            if grid_at(L, c, r) != T_E or grid_at(L, c, r - 1) in FLR: return False
    for p in L.get('poles', []):
        if c0 <= p['c'] < c0 + w and p['r0'] <= r0 + h - 1 and p['r1'] >= r0: return False
    return True

def plain_blocks(cv, L, y0, y1):
    """16x16 attribute blocks (in screen pixels) between y0 and y1 holding only the backdrop and nothing kept"""
    out = []
    for sr in range(y0 // 8, y1 // 8):
        if nt_row(sr) % 2 or nt_row(sr + 1) != nt_row(sr) + 1: continue
        y = sr * 8
        for bx in range(16):
            x = bx * 16
            if (cv.p[y:y + 16, x:x + 16] == cv.bg).all() and not cv.keep[y:y + 16, x:x + 16].any() and grid_clear(L, bx * 2, sr, 2, 2): out.append((x, y))
    return out

LANTERNS = []
def accent_lanterns(cv, L, n):
    # paper lanterns in the HUD's palette ($27 body, $38 glow, $30 shine), each alone in its block: in plain sky,
    # or in front of a far stalk that the lantern's body hides
    if 'key' in L: LANTERNS[:] = []; return       # (a lesson: no floor to hang them under, they only float)
    got = []
    cand = []
    for sr in range(32 // 8, 200 // 8):
        if nt_row(sr) % 2 or nt_row(sr + 1) != nt_row(sr) + 1: continue
        y = sr * 8
        for bx in range(16):
            x = bx * 16
            blk = cv.p[y:y + 16, x:x + 16]
            if cv.keep[y:y + 16, x:x + 16].any() or not grid_clear(L, bx * 2, sr, 2, 2): continue
            ys, xs = np.nonzero(blk != cv.bg)
            if len(xs) and (not (blk[blk != cv.bg] == 0x0B).all() or xs.min() < 3 or xs.max() > 11): continue
            cand.append((x, y))
    for (x, y) in sorted(cand, key=lambda b: ((b[0] * 7 + b[1] * 3) % 17)):
        if any(abs(x - q) < 40 and abs(y - r) < 60 for q, r in got): continue
        got.append((x, y))
        if len(got) == n: break
    LANTERNS[:] = got
    for i, (x, y) in enumerate(got):
        cv.rect(x, y, 16, 16, cv.bg)
        def body(x=x, y=y):
            cv.rect(x + 7, y, 1, 3, 0x27)
            cv.rect(x + 5, y + 3, 5, 1, 0x27)
            cv.rect(x + 3, y + 4, 9, 9, 0x27); cv.rect(x + 4, y + 4, 7, 1, 0x16); cv.rect(x + 4, y + 12, 7, 1, 0x16)
            cv.rect(x + 2, y + 6, 11, 5, 0x27)
            cv.rect(x + 6, y + 5, 3, 7, 0x30); cv.px(x + 7, y + 7, 0x30); cv.px(x + 7, y + 8, 0x30)
            for yy in (y + 6, y + 9): cv.rect(x + 3, yy, 3, 1, cv.bg); cv.rect(x + 9, yy, 3, 1, cv.bg)
            cv.rect(x + 5, y + 13, 5, 1, 0x27); cv.rect(x + 7, y + 14, 1, 2, 0x16)
        # it swings a pixel each way on its short cord (the cord's top stays)
        rec_piece(cv, body, lambda x_, y_, m, a, y0=y: a if y_ >= y0 + 3 else 0, [(0, 0, 1, 1, 0, 0, -1, -1)[(s_ + i * 3) % 8] for s_ in range(8)])

def accent_sakura(cv, L, n, R, y0=32, y1=200):
    # cherry blossoms in the dango's palette ($25 pink, $30 white), a cluster of two or three five-petal flowers
    # alone in a block of plain sky (no green, so nothing reads as a dango)
    blocks = plain_blocks(cv, L, y0, y1)
    R.shuffle(blocks)
    got = []
    for (x, y) in blocks:
        if any(abs(x - q) < 32 and abs(y - r) < 32 for q, r in got): continue
        got.append((x, y))
        if len(got) == n: break
    def flower(fx, fy):
        for (dx, dy) in ((0, -2), (-2, -1), (2, -1), (-1, 2), (1, 2)):
            cv.rect(fx + dx - (1 if dx < 0 else 0), fy + dy, 2 if dx else 1, 1, 0x25)
            cv.px(fx + dx, fy + dy + (1 if dy < 0 else -1), 0x25)
        cv.rect(fx - 1, fy - 1, 3, 3, 0x25); cv.px(fx, fy, 0x30)
    for (x, y) in got:
        flower(x + 5 + R.randrange(6), y + 5 + R.randrange(6))

def paint_bamboo(cv, L, P):
    R = random.Random(11)
    # the moon, upper right
    cx, cy = 204, 44
    cv.disc(cx, cy, 22, 0x27); cv.disc(cx, cy, 20, 0x30)   # a warm rim of glow
    for (dx, dy, r) in ((-7, -5, 4), (6, 6, 3), (3, -9, 2), (-3, 8, 2)): [cv.px(cx + dx + i, cy + dy + j, 0x27) for i in range(-r, r + 1) for j in range(-r, r + 1) if i * i + j * j <= r * r and (i + j) % 2 == 0]
    # bamboo stalks in two depths, placed where the dango blocks cut them least (a dango's 16x16 block can only
    # hold the dango's colours: a stalk through it shows a gap)
    def cut(x, w):
        moon = 1000 if x + w + 8 >= cx - 24 and x - 8 <= cx + 24 else 0      # not across the moon (twigs too)
        return moon + int((cv.keep[24:216, max(0, x):min(W, x + w)] > 0).any(axis=1).sum())
    picks = []
    for far in (0, 1):
        # stalks sit at a fixed place in their tile column and nodes on a fixed tile row, so their tiles repeat
        # (the stage has 184 static tiles)
        w = 3 if far else 5; n = 5 if not far else 6; sub = 3 if far else 1
        cand = sorted(range(sub, W - 6, 8), key=lambda x: (cut(x, w), (x * 37) % 11))
        got = 0
        for x in cand:
            if cut(x, w) < 1000 and all(abs(x - q) >= 13 for q, _ in picks):
                picks.append((x, far)); got += 1
                if got == n: break
    # the row under a floor is in the floor's attribute block: no 0B there (0A instead)
    under = {r + 1 for r in range(28) for c in range(32) if grid_at(L, c, r) in (T_PLAT, T_LTOP, T_CONVL, T_CONVR, T_BLINK, T_STICKY)}
    def put(x, y, col):
        cv.px(x, y, 0x0A if (col == 0x0B and (y // 8) in under) else col)
    for i, (x, far) in enumerate(sorted(picks, key=lambda t: -t[1])):   # far ones first
        w = 3 if far else 5; c = 0x0B if far else 0x0A
        for y in range(24, 216):
            for k in range(w): put(x + k, y, c)
            if not far: put(x + 1, y, 0x1A); put(x + 4, y, 0x0B)      # lit from the moon's side, a dark edge
        ph = 5 if far else 1
        for y in range(24 + ph * 8 + 6, 216, 48 if far else 40):   # nodes: a ridge and its shadow
            if far:
                for k in range(-1, w + 1): put(x + k, y, 0x0A)
            else:
                for k in range(-1, w + 1): put(x + k, y, 0x1A)
                for k in range(w): put(x + k, y + 1, 0x0B)
            # a twig with leaves off some nodes
            if (y // 8 + i) % 3 == 0:
                d = 1 if (i + y // 8) % 2 else -1; bx = x + w if d > 0 else x - 1
                for j in range(6): put(bx + d * j, y - j // 2, c)
                for (lx, ly) in ((5, -3), (7, -2), (6, -4), (3, -1)):
                    put(bx + d * lx, y + ly, c); put(bx + d * (lx + 1), y + ly, c)
    # the canopy: sprays of narrow leaves hanging from the top of the screen, far ones dark, near ones lit along
    # one edge; not across the moon
    def leaf(x0, y0, d, ln, c, hi):
        for j in range(ln):
            xx = x0 + d * j; yy = y0 + j // 2 + (j * j) // 24
            put(xx, yy, c); put(xx, yy + 1, c)
            if hi and j % 2 == 0 and j < ln - 1: put(xx, yy, hi)
    def leaf_rec(x0, y0, d, ln, c, hi):   # (each pixel knows how far along its leaf it is: the tips sway the most)
        for j in range(ln):
            REC_META[0] = (j + 1) / ln
            xx = x0 + d * j; yy = y0 + j // 2 + (j * j) // 24
            put(xx, yy, c); put(xx, yy + 1, c)
            if hi and j % 2 == 0 and j < ln - 1: put(xx, yy, hi)
        REC_META[0] = None
    SWAYS[:] = []
    for (x, far) in picks:
        top = 24 + (x * 7) % 9
        c, hi = (0x0B, None) if far else (0x0A, 0x1A)
        def spray(x=x, far=far, top=top, c=c, hi=hi):
            for k in range(4 if far else 6):
                d = 1 if k % 2 else -1
                sx = x + (5 if d > 0 else 0) if not far else x + (3 if d > 0 else 0)
                sy = top + k * 4 + (k % 3)
                if abs(sx - cx) < 34 and sy < cy + 28: continue
                (leaf if far else leaf_rec)(sx, sy, d, 7 + (k % 3) * 2, c, hi)
        if far: spray()
        else:   # the near stalks' leaves sway in the wind, the tips 2 px, each stalk a little after the one to its left
            ph = x / 48.0
            rec_piece(cv, spray, lambda x_, y_, m, a: int(round(a * m)) if m else 0, [2 * math.sin(2 * math.pi * (s_ - ph) / 8) for s_ in range(8)])
    # stars (the HUD's palette) only in blocks of plain sky: a star in a stalk's block would turn the stalk grey
    for i in range(70):
        x = int(R.random() * W); y = 24 + int(R.random() * 150)
        bx, by = x & ~15, y & ~15
        if (cv.p[by:by + 16, bx:bx + 16] != cv.bg).any() or cv.keep[by:by + 16, bx:bx + 16].any(): continue
        cv.px(x, y, 0x30 if R.random() < 0.3 else 0x27)
    accent_lanterns(cv, L, 3)

def paint_shrine(cv, L, P):
    R = random.Random(23)
    stars(cv, R, 36, 140, [0x30, 0x00])
    cv.disc(40, 44, 16, 0x00); cv.disc(40, 44, 14, 0x30)
    for (dx, dy, r) in ((-4, -3, 3), (5, 4, 2), (2, -7, 1)): [cv.px(40 + dx + i, 44 + dy + j, 0x00) for i in range(-r, r + 1) for j in range(-r, r + 1) if i * i + j * j <= r * r and (i + j) % 2 == 0]
    # seigaiha waves (black on the navy) near the bottom; not in the row under a floor (it shares the floor's block)
    under = {r + 1 for r in range(28) for c in range(32) if grid_at(L, c, r) in (T_PLAT, T_LTOP, T_CONVL, T_CONVR, T_BLINK, T_STICKY)}
    for y in range(144, 216, 8):
        for x in range(((y // 8) % 2) * 8 - 8, W, 16):
            for r in (7, 4):      # the outer arc whole, the inner one dotted: a texture, not a pattern
                for a in range(24):
                    if r == 4 and a % 2: continue
                    t = math.pi + a / 23 * math.pi
                    px, py = round(x + 8 + math.cos(t) * r), round(y + 8 + math.sin(t) * r)
                    if 144 <= py < 216 and (py // 8) not in under: cv.px(px, py, 0x06)
    # the great torii behind the perch: pillars (with the kamebara base), nuki, shimaki, kasagi
    for px in (88, 160):
        for y in range(36, 216):
            ex = round((y - 36) / 180 * 1.5); x0 = px - ex; w = 9 + ex * 2
            cv.rect(x0, y, w, 1, 0x16); cv.rect(x0 + w - 3, y, 2, 1, 0x06); cv.px(x0 + 1, y, 0x06)
        cv.rect(px - 3, 204, 15, 12, 0x06); cv.rect(px - 3, 204, 15, 1, 0x16); cv.rect(px - 3, 209, 15, 1, 0x00)
    cv.rect(76, 46, 104, 6, 0x16); cv.rect(76, 51, 104, 1, 0x06)                     # nuki
    cv.rect(122, 36, 12, 12, 0x06); cv.rect(123, 37, 10, 10, 0x00); cv.rect(125, 39, 6, 6, 0x16); cv.rect(127, 40, 2, 4, 0x06)   # gakuzuka plaque
    cv.rect(68, 32, 120, 4, 0x16); cv.rect(68, 35, 120, 1, 0x06)                     # shimaki
    for x in range(56, 200):                                                         # kasagi: black, upswept ends
        e = max(0, abs(x - 128) - 50); lift = min(2, round(e * e / 70))
        cv.rect(x, 26 - lift, 1, 6, 0x06, True); cv.px(x, 26 - lift, 0x16, True); cv.px(x, 31 - lift, 0x00, True)
    # stone lanterns at the sides (dim, behind the poles)
    for x in (20, 226):
        cv.rect(x - 2, 174, 14, 3, 0x00); cv.rect(x - 1, 173, 12, 1, 0x00); cv.rect(x + 4, 171, 2, 2, 0x00)
        cv.rect(x + 1, 177, 8, 7, 0x00); cv.rect(x + 3, 178, 4, 5, 0x16); cv.rect(x + 4, 179, 2, 3, 0x06)
        cv.rect(x, 184, 10, 3, 0x00); cv.rect(x + 3, 187, 4, 29, 0x00); cv.rect(x + 1, 212, 8, 4, 0x00)
    accent_sakura(cv, L, 7, random.Random(5))

def paint_workshop(cv, L, P):
    # a timber-framed hall: red-brown plaster panels (the backdrop), black posts placed clear of the dango (a
    # dango's block has only the dango's colours), a black beam with a lit edge under every floor (the row under a
    # floor is in the floor's block), a lintel under the ceiling, paper lanterns on cords
    beams = [(c, r + 1) for r in range(28) for c in range(32) if grid_at(L, c, r) in (T_PLAT, T_LTOP)]
    def cut(x, w): return int((cv.keep[24:216, max(0, x):min(W, x + w)] > 0).any(axis=1).sum())
    posts = []
    for x in sorted(range(0, W - 8, 8), key=lambda x: (cut(x, 8), abs(((x + 32) % 64) - 32))):
        if all(abs(x - q) >= 48 for q in posts): posts.append(x)
        if len(posts) == 5: break
    for x in posts:
        cv.rect(x + 1, 24, 6, 192, 0x0F); cv.rect(x + 2, 24, 1, 192, 0x17)
        for y in range(40, 216, 32): cv.rect(x + 1, y, 6, 1, 0x27)          # iron bands
    for (c, r) in beams:            # under wooden floors only (a belt's or the mochi floor's row is in other colours)
        y = r * 8
        if y >= 216: continue
        cv.rect(c * 8, y, 8, 4, 0x0F); cv.rect(c * 8, y + 3, 8, 1, 0x17)
        for yy in range(y + 4, y + 8):                      # a ranma: kumiko lattice in the transom below
            for xx in range(c * 8, c * 8 + 8):
                if (xx + yy) % 4 == 0 or (xx - yy) % 4 == 0: cv.px(xx, yy, 0x0F)
        cv.rect(c * 8, y + 7, 8, 1, 0x0F)
    cv.rect(0, 24, W, 5, 0x0F); cv.rect(0, 28, W, 1, 0x17)
    # under each wooden floor's beam (its own 8px strip, clear of the dango; see paint_moon): a paper transom lit
    # from behind, its kumiko bars dark, the glow falling off in ordered dither to the dark wall where the dango sit
    for (c, r) in beams:
        y = (r + 1) * 8
        if y >= 216 or grid_at(L, c, r + 1) != T_E: continue
        for j in range(8):
            for i in range(8):
                x = c * 8 + i
                if j == 0: k = 0x0F
                elif j in (1, 2, 3): k = 0x0F if i % 4 == 3 else (0x27 if j == 2 or i % 4 == 1 else 0x17)
                elif j == 4: k = 0x0F
                elif j == 5: k = 0x17 if (i + j) & 1 else 0x0F
                elif j == 6: k = 0x17 if i % 4 == 0 else cv.bg
                else: k = 0x17 if i % 4 == 2 else cv.bg
                if k != cv.bg: cv.px(x, y + j, k)
    # two paper lanterns on cords in the top corners (the floors' palette: brown paper, a cream glow, black caps)
    # (they swing on the long cords in the warm air: the cord leans, the lantern moves a pixel each way)
    SWAYS[:] = []
    for i, (x, y) in enumerate(((10, 34), (232, 38))):
        def lantern(x=x, y=y):
            cv.rect(x + 4, 24, 1, y - 24, 0x0F)
            cv.rect(x + 1, y, 7, 2, 0x0F)                                     # cap
            cv.disc(x + 4, y + 9, 7, 0x17); cv.rect(x + 1, y + 4, 7, 10, 0x38); cv.rect(x + 3, y + 3, 3, 12, 0x38)
            for k in (5, 9, 13): cv.rect(x - 2, y + k, 13, 1, 0x17)            # ribs
            cv.rect(x + 1, y + 16, 7, 2, 0x0F); cv.px(x + 4, y + 18, 0x17)    # bottom cap and tassel
        rec_piece(cv, lantern, lambda x_, y_, m, a, y0=y: int(round(a * (y_ - 24) / (y0 - 24))) if y_ < y0 else a, [(0, 1, 1, 1, 0, -1, -1, -1)[(s_ + i * 4) % 8] for s_ in range(8)])

def workshop_seams(cv, P):
    # board seams over the wall, last (after the floors and props): only in blocks whose colours a palette with
    # black can show
    for by in range(24, 216, 8):
        for x in range(4, W, 16):
            bx = x // 16 * 16
            ys = (by // 8) * 8
            sr = ys // 8; mate = sr + 1 if nt_row(sr) % 2 == 0 else sr - 1
            if nt_row(mate) // 2 != nt_row(sr) // 2: mate = sr
            y0, y1 = min(sr, mate) * 8, max(sr, mate) * 8 + 8
            blk = set(np.unique(cv.p[y0:y1, bx:bx + 16]).tolist()) | {0x0F}
            if cv.keep[y0:y1, bx:bx + 16].any(): continue
            if not any(blk <= set(P[k]) for k in (1, 2)): continue
            for y in range(max(30, ys), ys + 8):
                if cv.p[y, x] == cv.bg: cv.px(x, y, 0x0F)
                g = x + 7 + (y // 24) % 2 * 2
                if (y % 24) in (5, 6, 7, 17, 18) and cv.p[y, g] == cv.bg and (blk | {0x17}) <= set(P[2]) | set(P[1]): cv.px(g, y, 0x17)

def eave_glow(cv, L, hi, md, lo=None, ok=None):
    """the 8px strip under each floor's under-row (clear of the dango, see paint_moon): light falling off in ordered
    dither from hi through md to the backdrop; only into the backdrop"""
    for r in range(28):
        for c in range(32):
            if grid_at(L, c, r) not in (T_PLAT, T_LTOP, T_CONVL, T_CONVR, T_BLINK, T_STICKY): continue
            y = (r + 2) * 8
            if y >= 216 or grid_at(L, c, r + 2) != T_E or grid_at(L, c, r + 1) not in (T_E, T_LAD): continue
            for j in range(8):
                for i in range(8):
                    x = c * 8 + i
                    if cv.p[y + j, x] != cv.bg: continue
                    if j == 0: k = hi
                    elif j == 1: k = hi if (i + j) & 1 else md
                    elif j == 2: k = md
                    elif j == 3: k = md if (i + j) & 1 else (lo or cv.bg)
                    elif j == 4: k = md if i % 4 == 0 else (lo or cv.bg)
                    elif j == 5: k = md if i % 4 == 2 else cv.bg
                    elif j == 6: k = (lo or md) if i % 8 == 0 else cv.bg
                    else: k = cv.bg
                    if k != cv.bg: cv.px(x, y + j, k)

def paint_castle(cv, L, P):
    R = random.Random(41)
    # a blood-red moon low behind the keep's top: a red face in a maroon rim, maroon cloud bands across it
    cx, cy, r = 128, 46, 30
    for y in range(-r, r + 1):
        for x in range(-r, r + 1):
            d = x * x + y * y
            if d > r * r: continue
            band = (y + 4) % 9 >= 7 and y > -12
            cv.px(cx + x, cy + y, 0x08 if (band or d > (r - 3) ** 2) else 0x16)
    for (x, y) in ((-12, -14), (8, -6), (-4, 10), (14, 14)):                    # maria, darker
        cv.disc(cx + x, cy + y, 3, 0x08)
    # the oni keep, stepped to the stage's roofs (the floors are its eaves): black walls with grey edges and posts,
    # grey tiled roofs, every window burning
    def wall(x, y, w, h, wins):
        cv.rect(x, y, w, h, 0x0F); cv.rect(x, y, 1, h, 0x18); cv.rect(x + w - 1, y, 1, h, 0x18)
        for xx in range(x + 8, x + w - 4, 8): cv.rect(xx, y, 1, h, 0x18)       # posts
        for (wx, wy) in wins:
            cv.rect(wx - 1, wy - 1, 6, 8, 0x0F); cv.rect(wx, wy, 4, 6, 0x08); cv.rect(wx + 1, wy + 1, 2, 4, 0x16)
            cv.rect(wx, wy + 3, 4, 1, 0x08)
    def roof(x0, x1, y0, y1, xb0, xb1):     # a hip roof: top edge x0..x1 at y0 out to xb0..xb1 at y1
        for y in range(y0, y1):
            t = (y - y0) / max(1, y1 - y0 - 1)
            a = round(x0 + (xb0 - x0) * t); b = round(x1 + (xb1 - x1) * t)
            cv.rect(a, y, b - a, 1, 0x18 if (y - y0) % 2 == 0 else 0x0F)
            cv.px(a, y, 0x18); cv.px(b - 1, y, 0x18)
            if (y - y0) % 2:
                for xx in range(a + 2, b - 2, 3): cv.px(xx, y, 0x18)
    # the top storey against the moon, its roof running out into the top floor (row 7)
    wall(118, 36, 20, 14, [(126, 40)])
    roof(122, 134, 28, 36, 112, 144)
    cv.rect(122, 26, 12, 2, 0x18)                                                # the ridge
    for (sx, d) in ((120, -1), (134, 1)):                                        # shachihoko, tails up
        cv.rect(sx, 20, 2, 4, 0x0F); cv.px(sx + d, 19, 0x0F); cv.px(sx + d * 2, 18, 0x0F); cv.px(sx, 20, 0x18)
    roof(104, 152, 50, 56, 92, 164)
    # the second storey, between the ladders, its roof meeting the row-12 floors
    wall(104, 72, 48, 18, [(112, 76), (126, 76), (140, 76)])
    roof(100, 156, 90, 96, 96, 160)
    cv.rect(96, 96, 64, 8, 0x0F); cv.rect(96, 96, 64, 1, 0x08)                  # the eave's lit lip
    # the third storey
    wall(88, 104, 80, 30, [(98, 112), (114, 112), (138, 112), (154, 112)])
    # the base below the row-17 roof: a gate in the ishigaki
    for y in range(152, 216):
        t = (y - 152) / 63
        a = round(84 - 8 * t); b = round(172 + 8 * t)
        for x in range(a, b):     # dark dressed stones, their top-left edges catching the light
            k = ((x - (y // 6) % 2 * 6) % 12 == 0) or y % 6 == 0
            cv.px(x, y, 0x0F if k else 0x08)
        cv.px(a, y, 0x18 if y % 6 else 0x0F)
    cv.rect(112, 176, 32, 40, 0x0F)                                              # the gate
    cv.rect(110, 172, 36, 4, 0x08); cv.rect(110, 172, 36, 1, 0x18)
    for xx in range(114, 144, 6): cv.rect(xx, 180, 1, 36, 0x16)                  # its studded doors, glowing through
    # crows far off, lit from below
    for (x, y) in ((40, 30), (50, 36), (62, 28), (214, 60), (226, 54)):
        for (dx, dy) in ((0, 0), (1, 1), (2, 0), (-1, -1), (3, -1)): cv.px(x + dx, y + dy, 0x08)
    # embers drifting up
    for i in range(16): cv.px(int(R.random() * W), 40 + int(R.random() * 160), 0x16)
    eave_glow(cv, L, 0x18, 0x08)

def paint_moon(cv, L, P):
    # (こあ「洗練されたグラデ表現・タイル分割の工夫」) The stage's rows fall into fixed strips: each floor and the row
    # under it share the floors' blocks; the next row is an 8px strip of its own (the IRQ skips its partner NT row)
    # that no dango touches; then the dango's 16px strip. So every storey is drawn into those strips: an eave of round
    # tile ends under the floor (under_tile), then a frieze in the scenery greys whose light falls off in ordered
    # dither to black, where the dango sit. The patterns repeat every 8px: a handful of tiles. Above the top floor,
    # the top hall between the King's dango; the Earth shaded in four greys.
    R = random.Random(53)
    for i in range(34):
        x = int(R.random() * W); y = 24 + int(R.random() * 64)
        cv.px(x, y, 0x30 if R.random() < 0.3 else 0x00)
    # the Earth: a sphere lit from the left, its terminator dithered through the greys
    ex, ey, er = 54, 40, 15
    for y in range(-er, er + 1):
        for x in range(-er, er + 1):
            if x * x + y * y > er * er: continue
            l = (-x * 0.8 - y * 0.35) / er + 0.25          # lighting, -1..1
            if x * x + y * y > (er - 1) ** 2: l -= 0.25    # the limb darkens
            b = (x + y) & 1; q = ((x & 1) << 1) | (y & 1)
            if l > 0.62: c = 0x30
            elif l > 0.45: c = 0x30 if b else 0x10
            elif l > 0.22: c = 0x10
            elif l > 0.05: c = 0x10 if b else 0x00
            elif l > -0.15: c = 0x00
            elif l > -0.32: c = 0x00 if q == 0 else cv.bg
            else: c = cv.bg
            cv.px(ex + x, ey + y, c)
    # the top hall, between the King's dango (columns 14-17), on the highest floor
    x0, x1 = 112, 144
    for y in range(30, 40):                                # its roof: a white ridge, the tiles shading down
        k = y - 30; hw = 6 + k * 2 if k < 6 else 16
        for x in range(128 - hw, 128 + hw):
            if not (x0 <= x < x1): continue
            if k == 0: c = 0x30
            elif k < 3: c = 0x10
            elif k < 5: c = 0x10 if (x + y) & 1 else 0x00
            elif k < 8: c = 0x00
            else: c = 0x30 if (x % 4 == 1 and k == 8) else 0x00
            cv.px(x, y, c)
    cv.rect(127, 24, 2, 6, 0x30); cv.px(126, 26, 0x10); cv.px(129, 26, 0x10)
    for y in range(40, 56):                                # pillars, shaded round, a glowing door
        for x in range(x0 + 2, x1 - 2):
            u = (x - x0 - 2) % 7
            c = (0x00, 0x30, 0x10, 0x00)[u] if u < 4 else (0x0F if (y - 40) < 2 else (0x00 if (x + y) & 1 and y < 44 else 0x0F))
            cv.px(x, y, c)
    for y in range(44, 56):
        for x in range(124, 132): cv.px(x, y, 0x30 if 126 <= x < 130 and y > 46 else 0x10)
    # the friezes under the floors' eaves
    floors = [(c, r) for r in range(28) for c in range(32) if grid_at(L, c, r) in (T_PLAT, T_LTOP, T_CONVL, T_CONVR, T_BLINK, T_STICKY)]
    for (c, r) in floors:
        y = (r + 2) * 8
        if y >= 216 or grid_at(L, c, r + 2) != T_E or grid_at(L, c, r + 1) not in (T_E, T_LAD): continue
        for j in range(8):
            for i in range(8):
                x = c * 8 + i
                if j == 0: k = 0x10
                elif j == 1: k = 0x30 if i % 4 == 1 else 0x10
                elif j == 2: k = 0x10 if (i + j) & 1 else 0x00
                elif j == 3: k = 0x00
                elif j == 4: k = 0x00 if (i + j) & 1 else cv.bg
                elif j == 5: k = 0x00 if i % 4 == 0 else cv.bg
                elif j == 6: k = 0x00 if i % 4 == 2 else cv.bg
                else: k = cv.bg
                if k != cv.bg: cv.px(x, y + j, k)

# ---------------- the background's life (こあ 2026-12-12「星がキラキラしたりと背景にも動きをつけられますか」) ----------------
# Twinkling stars, flickering lantern light, burning windows: cells whose tiles change with the dango bob's 8 steps of
# bank R2 (every 11 frames). They take R2 slots from 191 down, so they cost no CHR bank and no CPU: bg_anim already
# switches R2. An object is 8 lists of pixel changes (one per step) over the finished picture.
SHARED_ANIM = {}
EXACT = (0x2A, 0x1A)    # firefly colours: only where the block's palette has them (no nearest colour)
def _phase(i): return (i * 5) % 8
def anim_twinkle(cv, n, ymax, arm, seed, min_d=28):
    """n stars that sparkle in turn: a cross of four arms for one step, bright, then out and dim"""
    cand = []
    for y in range(26, ymax):
        if y % 8 in (0, 7): continue
        for x in range(1, W - 1):
            if x % 8 in (0, 7) or cv.p[y, x] == cv.bg or cv.p[y, x] not in (0x30, 0x00, 0x27): continue
            cy0, cx0 = y // 8 * 8, x // 8 * 8
            if (cv.p[y - 1:y + 2, x - 1:x + 2] != cv.bg).sum() != 1 or cv.keep[cy0:cy0 + 8, cx0:cx0 + 8].any(): continue
            cand.append((x, y))
    R = random.Random(seed); R.shuffle(cand)
    got = []
    for (x, y) in cand:
        if any(abs(x - q) < min_d and abs(y - r) < min_d for q, r in got): continue
        got.append((x, y))
        if len(got) == n: break
    objs = []
    for i, (x, y) in enumerate(got):
        p = _phase(i); steps = []
        for s in range(8):
            k = (s + p) % 8
            if k == 0: steps.append([(x, y, 0x30), (x - 1, y, arm), (x + 1, y, arm), (x, y - 1, arm), (x, y + 1, arm)])
            elif k == 1: steps.append([(x, y, 0x30)])
            elif k == 4: steps.append([(x, y, cv.bg)])
            elif k == 5: steps.append([(x, y, arm)])
            else: steps.append([])
        objs.append(steps)
    return objs
def anim_fireflies(cv, n, y0, y1, seed, core=0x2A, glow=0x1A):
    """fireflies in the dark between the stalks: each lights up, drifts a few pixels, and fades, in turn;
    a firefly stays inside one empty cell (a tile of the bob banks)"""
    cand = []
    for sr in range(y0 // 8, y1 // 8):
        for c in range(1, 31):
            y, x = sr * 8, c * 8
            if (cv.p[y:y + 8, x:x + 8] != cv.bg).any() or cv.keep[y:y + 8, x:x + 8].any(): continue
            cand.append((x, y))
    R = random.Random(seed); R.shuffle(cand)
    got = []
    for (x, y) in cand:
        if any(abs(x - q) < 40 and abs(y - r) < 24 for q, r in got): continue
        got.append((x, y))
        if len(got) == n: break
    objs = []
    for i, (x, y) in enumerate(got):
        d = 1 if R.random() < 0.5 else -1; sx = x + (2 if d > 0 else 5); sy = y + 5
        p = _phase(i); steps = []
        path = [(sx, sy), (sx + d, sy - 1), (sx + d, sy - 2), (sx + 2 * d, sy - 3)]
        for s in range(8):
            k = (s + p) % 8
            if k == 0: steps.append([(path[0][0], path[0][1], glow)])
            elif k in (1, 2):
                px_, py_ = path[k]
                steps.append([(px_, py_, core)] + [(px_ + a, py_ + b, glow) for (a, b) in ((1, 0), (-1, 0), (0, 1), (0, -1))])
            elif k == 3: steps.append([(path[3][0], path[3][1], glow)])
            else: steps.append([])
        objs.append(steps)
    return objs
def anim_flicker(pix, seed, dim):
    """a light: pix = (x, y, colour when dimmed); dims two steps of eight, a different part each time"""
    R = random.Random(seed); steps = []
    for s in range(8):
        if s in (2, 3, 6): steps.append([(x, y, d) for (x, y, d) in pix if R.random() < dim])
        else: steps.append([])
    return [steps]
SWAY_SPARE = {}   # R2 slots a theme keeps back from its swaying pieces (for its static tiles)
def anim_objects(cv, th, P):
    objs = []
    if th == 'bamboo':
        objs += anim_twinkle(cv, 5, 170, 0x27, 3)
        objs += anim_fireflies(cv, 16, 32, 200, 9)
        for i, (x, y) in enumerate(LANTERNS):     # the shine in each paper lantern narrows and drops
            pix = [(x + 6, yy, 0x27) for yy in range(y + 5, y + 12)] + [(x + 7, y + 5, 0x27), (x + 7, y + 6, 0x27)]
            objs += anim_flicker(pix, 10 + i, 0.6)
    elif th == 'shrine':
        objs += anim_twinkle(cv, 8, 140, 0x00, 5)
        for i, x in enumerate((20, 226)):          # the stone lanterns' fire
            objs += anim_flicker([(xx, yy, 0x06) for xx in range(x + 3, x + 7) for yy in range(178, 183) if cv.p[yy, xx] == 0x16], 20 + i, 0.5)
    elif th == 'workshop':
        for i, (x, y) in enumerate(((10, 34), (232, 38))):   # the paper lanterns' glow
            objs += anim_flicker([(xx, yy, 0x17) for xx in range(x + 1, x + 8) for yy in range(y + 3, y + 16) if cv.p[yy, xx] == 0x38 and (xx in (x + 1, x + 7) or yy in (y + 3, y + 4, y + 14))], 30 + i, 0.7)
    elif th == 'castle':
        wins = [(126, 40), (112, 76), (126, 76), (140, 76), (98, 112), (114, 112), (138, 112), (154, 112)]
        for i, (wx, wy) in enumerate(wins):        # every window burning, unsteadily
            objs += anim_flicker([(xx, yy, 0x08) for xx in (wx + 1, wx + 2) for yy in range(wy + 1, wy + 5) if cv.p[yy, xx] == 0x16], 40 + i, 0.5)
    elif th == 'moon':
        objs += anim_twinkle(cv, 10, 88, 0x00, 7)
    for (recs, shift, amps) in SWAYS:
        o = anim_sway(cv, recs, shift, amps); OPTIONAL.add(id(o)); objs.append(o)
    SWAYS[:] = []
    return objs
OPTIONAL = set()   # the swaying pieces: taken while R2 has room (build_stage)
def anim_sway(cv, recs, shift, amps):
    """a recorded piece moved sideways: for each step, the pixels that differ from the finished picture"""
    P = cv.p; under = {}
    for (x, y, prev, new, meta) in reversed(recs): under[(x, y)] = prev     # the picture before the piece
    steps = []
    for a in amps:
        img = dict(under)
        for (x, y, prev, new, meta) in recs:
            x2 = x + shift(x, y, meta, a)
            if not (0 <= x2 < W): continue
            k = cv.keep[y, x2]
            if k == 2 or (k == 1 and new not in cv.allowed): continue
            img[(x2, y)] = new
        steps.append([(x, y, c) for (x, y), c in img.items() if c != P[y, x]])
    return steps

def paint_night(cv, L, P):
    # MOCHI BOUNCE: a clear night, a big full moon rising behind low hills (palette 3), stars.
    # From round 2 each row of dango sways on its own (bonus.s bn_bands: the band of NT rows it sits in is scrolled
    # sideways by the scanline IRQ), so nothing else may sit in those rows: the stars keep out of them, and the moon
    # rises below the lowest row (こあ2 2026-12-19「2周目以降のボーナスステージ：団子が動くように」).
    bands = set()
    for row in L['bonus']['rows']: bands.update(range(row[0] - 16, row[0]))
    R = random.Random(71)
    n = 0
    while n < 44:
        x = int(R.random() * W); y = 26 + int(R.random() * 126)
        if any(yy in bands for yy in range(y - 1, y + 2)): continue
        n += 1
        cv.px(x, y, 0x30)
        if R.random() < 0.12 and cv.keep[y, x] == 0:          # a few twinkling crosses
            for (dx, dy) in ((1, 0), (-1, 0), (0, 1), (0, -1)): cv.px(x + dx, y + dy, 0x13)
    # the moon: cream with a white rim on its lit side, soft purple maria
    mx, my, mr = MOON
    for y in range(-mr, mr + 1):
        for x in range(-mr, mr + 1):
            d2 = x * x + y * y
            if d2 > mr * mr or my + y < 152: continue
            cv.px(mx + x, my + y, 0x30)
    for (dx, dy, r) in ((-11, -16, 4), (8, -22, 3), (13, -11, 5), (-2, -9, 3), (-20, -6, 3)):
        for y in range(-r, r + 1):
            for x in range(-r, r + 1):
                if x * x + y * y > r * r: continue
                xx, yy = dx + x, dy + y
                if xx * xx + yy * yy >= (mr - 2) ** 2: continue
                if (mx + xx + my + yy) % 2 == 0: cv.px(mx + xx, my + yy, 0x13)
    # low hills: the far row purple, the near row black with a purple ridge, a village's lights between them
    for x in range(W):
        h1 = 175 + math.sin(x / 26.0 + 1.3) * 3 + math.sin(x / 11.0) * 1
        h2 = 180 + math.sin(x / 37.0 + 4.0) * 1.5 + math.sin(x / 13.0 + 2) * 0.5
        for y in range(int(h1), 184): cv.px(x, y, 0x13 if y < int(h2) else 0x0F)
        if int(h2) < 184: cv.px(x, int(h2), 0x13)
    for x in (22, 41, 150, 171, 236):
        y = int(180 + math.sin(x / 37.0 + 4.0) * 1.5 + math.sin(x / 13.0 + 2) * 0.5) - 2
        cv.px(x, y, 0x16)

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

def row_offsets(L, dango, cap=0):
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
                if sr <= max(2, cap) and o2 != 1: continue     # (cap: the tutorial's caption band ends at row cap)
                cc = cst + (0.01 if o2 != o else 0)
                for (a, w) in need.get(sr, []):
                    # the pair (a, sr): both rows in one band and (a + o) even
                    if o2 != o or (a + o) % 2: cc += w
                if o2 not in nb or cc < nb[o2][0]: nb[o2] = (cc, path + [o2])
        best = nb
    cst, path = min(best.values(), key=lambda v: v[0])
    return path, cst

def build_stage(si, lib=None, cap=0):
    """lib (a tutorial lesson): the theme stage's tiles to build it from (chr, anim, anim_cells) — each cell takes the
    library tile nearest the painting, so the lesson shows in that stage's CHR banks. cap: the caption band (screen rows
    3 .. cap - 1, palette 3, written by the ROM) and the first split at row cap"""
    SWAYS[:] = []
    global CUR_RM
    L = LV[si]; th = L['theme']; P = PALS[th]
    CUR_RM = None
    cv = Cv(P[0][0]); cv.allowed = set(P[0])
    is_bonus = th == 'night'
    # protected areas: the HUD band and every dango cell (+ the rest of its attribute block: dango colours only)
    cv.keep[0:max(24, cap * 8), :] = 2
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
        rm, rcost = row_offsets(L, dango, cap)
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
    for by in range(2, (cap + 1) // 2):              # the caption band (screen rows 3 .. cap - 1 = NT rows 4 .. cap)
        for bx in range(16): forced[(bx, by)] = 3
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
    aobjs = anim_objects(cv, th, P) if not is_bonus and lib is None else []
    # conveyor / glass cells: forced to the floor palette, their tiles live in R3
    dyn = {}
    if not is_bonus:
        for r in range(28):
            for c in range(32):
                v = grid_at(L, c, r)
                if v == T_STICKY: forced[(c // 2, nt_row(r) // 2)] = 0      # sticky mochi: the dango palette
                if v in (T_CONVL, T_CONVR, T_BLINK):
                    dyn[(c, r)] = {T_CONVL: TID_CONVL, T_CONVR: TID_CONVR, T_BLINK: TID_BLINK}[v]
                    forced.setdefault((c // 2, nt_row(r) // 2), CONV_PAL.get(th, 1) if v != T_BLINK else 1)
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
    # ---- painted colours the block's palette does not have (python3 tools/bgart.py: /tmp/bgNm.png)
    miss = np.zeros((H, W), bool)
    for y in range(H):
        sr = y // 8; by = nt_row(sr) // 2
        for x in range(W):
            if img[y, x] not in P[attr[(x // 16, by)]]: miss[y, x] = True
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
    # the background's life (anim_objects): the cells it touches get R2 slots of their own, from 191 down
    anim, anim_tid = {}, {}
    def pix_idx(x, y, col):
        pi = attr[(x // 16, nt_row(y // 8) // 2)]
        if col in P[pi]: return P[pi].index(col)
        cc = rgb(col); ds = [dist(cc, q) for q in pal_rgb[pi]]; return ds.index(min(ds))
    ok = []
    for o in aobjs:
        good = True
        for st_ in o:
            for (x, y, col) in st_:
                cl = (x // 8, y // 8)
                # (a colour the block's palette lacks takes its nearest, as the painting does; never the backdrop)
                if (col != cv.bg and pix_idx(x, y, col) == 0) or cl in dset or cl in dyn or y < 24: good = False
                if col in EXACT and col not in P[attr[(x // 16, nt_row(y // 8) // 2)]]: good = False
        if good: ok.append(o)
    afree = [t for t in range(191, 135, -1) if not (136 <= t < 136 + 2 * len(special))]
    # the swaying pieces only while R2 has room (each cell of theirs is also a static tile fewer)
    used, ok2 = set(), []
    for o in ok:
        cs = {(x // 8, y // 8) for st_ in o for (x, y, _) in st_}
        if id(o) in OPTIONAL and len(used | cs) > len(afree) - SWAY_SPARE.get(th, 0): continue
        used |= cs; ok2.append(o)
    ok = ok2
    acells = sorted({(x // 8, y // 8) for o in ok for st_ in o for (x, y, _) in st_})
    anim_tid = {cl: afree[i] for i, cl in enumerate(acells)}
    for step in range(8):
        img2 = cv.p.copy()
        for o in ok:
            for (x, y, col) in o[step]: img2[y, x] = col
        for (c, sr) in acells:
            anim.setdefault(anim_tid[(c, sr)], []).append(tuple(pix_idx(x, y, img2[y, x]) for y in range(sr * 8, sr * 8 + 8) for x in range(c * 8, c * 8 + 8)))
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
            if key in anim_tid: cells[key] = ('fixed', anim_tid[key]); continue
            if is_bonus and (sr >= 23 or key in BONUS_HUD): cells[key] = ('fixed', bonus_cell(c, sr)); continue
            t = tuple(int(v) for v in idx[sr * 8:sr * 8 + 8, c * 8:c * 8 + 8].flatten())
            cells[key] = ('st', tid_of(t))
    for (name, t) in extras['tiles']: extras.setdefault('ids', {})[name] = tid_of(t)
    if lib is not None:
        return lesson_finish(L, th, P, cv, attr, idx, cells, order, dango, special, lib, cap)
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
            cv2.spr('usu', m['x'], m['y'] - 13, {'1': 0x0F, 'b': P[1][3], 'c': P[1][2], 'd': P[1][2], 'e': cv.bg} if th == 'workshop' else {'1': 0x0F, 'b': P[1][3], 'c': P[1][2], 'd': P[1][1], 'e': P[1][1]})
            cv2.spr('usu_mochi_flat', m['x'] + 3, m['y'] - 15, {'1': 0x0F, '7': 0x30, 'D': 0x30, 'E': 0x00})
            c0 = m['x'] // 8; sr = m['y'] // 8 - 2
            alts.append(('usu', [(c0 + i, sr) for i in range(3)], [tid_of(cell_idx(cv2.p, c0 + i, sr)) for i in range(3)]))
        protect_alts = [t for a in alts for t in a[2]]
    else:
        protect_alts = []
    for (i, under) in special:
        extras.setdefault('ids', {})['under%d_t' % i] = tid_of(under[0]); extras['ids']['under%d_b' % i] = tid_of(under[1])
    n_static = len(order)
    # reduce to the static budget by merging the most alike tiles
    static_ids = [t for t in STATIC_IDS if not (136 <= t < 136 + 2 * len(special)) and t not in anim]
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
    if th == 'moon': SHARED_ANIM.update(anim)
    if is_bonus: anim = dict(SHARED_ANIM)    # (its R2 banks are the moon's: the same tiles keep them one set of 8)
    print('  %s: %d background cells move (%d objects)' % (L['name'], len(acells), len(ok)), file=sys.stderr)
    return dict(miss=miss, rows=rows, alts=alt_out, eaten=eaten, special=spec, name=L['name'], theme=th, P=P, nt=nt, at=at, chr=chr_static, n_static=n_static, ids=ids, dango=dango, attr=attr, cv=cv, extras=extras, anim=anim, anim_cells=dict(anim_tid))

# ---------------- the tutorial's lessons ----------------
# Each lesson is painted by its theme's painter like a stage, then every cell takes the tile of the theme stage (static
# tiles, and a background-life tile where that stage animates the same cell with the same picture) nearest the
# painting: the lesson borrows the stage's CHR banks whole and costs no CHR (こあ 2026-12-12 チュートリアル).
TUT_BASE = {'bamboo': 0, 'shrine': 1, 'workshop': 2, 'castle': 3, 'moon': 4}
def lesson_finish(L, th, P, cv, attr, idx, cells, order, dango, special, lib, cap):
    assert not special, '%s: a dango over scenery (no special tiles in a lesson)' % L.get('key')
    pal_rgb = [np.array([rgb(c) for c in p], float) for p in P]
    tids = sorted(lib['chr']); A = np.array([lib['chr'][t] for t in tids], np.int16)
    img = cv.p
    def best(pix, c, sr):
        nr = nt_row(sr); pi = attr[(c // 2, nr // 2)]
        crgb = np.array([rgb(v) for v in pix], float)
        d = ((crgb[:, None, :] - pal_rgb[pi][None, :, :]) ** 2).sum(axis=2)       # 64 x 4: each pixel in each colour
        an = lib['anim_cells'].get((c, sr))
        if an is not None and tuple(int(v) for v in idx[sr * 8:sr * 8 + 8, c * 8:c * 8 + 8].flatten()) == tuple(lib['anim'][an][0]):
            return an                                                            # the stage's own life, in place
        cost = d[np.arange(64)[None, :], A].sum(axis=1)
        return tids[int(cost.argmin())]
    nt = [[0] * 32 for _ in range(60)]
    for sr in range(30):
        for c in range(32):
            k, v = cells[(c, sr)]
            if k == 'fixed': nt[nt_row(sr)][c] = v; continue
            if sr < cap or sr < 3: nt[nt_row(sr)][c] = 0; continue                   # HUD, caption: the ROM writes them
            nt[nt_row(sr)][c] = best(img[sr * 8:sr * 8 + 8, c * 8:c * 8 + 8].flatten(), c, sr)
    alt_out = []
    for sp in L['springs']:
        cv2 = Cv(cv.bg); cv2.p = cv.p.copy(); draw_spring(cv2, sp['x'], sp['y'], 2, P)
        c0 = sp['x'] // 8; sr = sp['y'] // 8 - 1
        cl = [(c0 + i, sr) for i in range(2)]
        alt_out.append(('spring', cl, [nt[nt_row(r)][c] for (c, r) in cl], [best(cv2.p[r * 8:r * 8 + 8, c * 8:c * 8 + 8].flatten(), c, r) for (c, r) in cl]))
    assert not L['mallets']
    at = bytearray(128)
    for by in range(30):
        for bx in range(16):
            v = attr[(bx, by)]; b2 = by % 15
            ai = (by // 15) * 64 + (b2 // 2) * 8 + bx // 2; sh = ((b2 & 1) * 2 + (bx & 1)) * 2
            at[ai] |= v << sh
    rows = [nt_row(sr) for sr in range(30)]
    return dict(rows=rows, alts=alt_out, eaten=[(0, 0)] * len(dango), special=[], name=L['name'], key=L['key'], theme=th, P=P, nt=nt, at=at, dango=dango, attr=attr, cv=cv)

def build_lesson(i, base, cap):
    """lesson i (0-9) from base = the built theme stage (build_stage's dict, with its 'banks')"""
    lib = {'chr': dict(base['chr']), 'anim': base['anim'], 'anim_cells': base['anim_cells']}
    st = build_stage(6 + i, lib=lib, cap=cap)
    global CUR_RM
    CUR_RM = None
    st['banks'] = base['banks']
    return st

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
        cmap = {'1': 0x0F, 'b': F[3], 'c': F[2], 'd': F[2], 'e': cv.bg} if th == 'workshop' else {'1': 0x0F, 'b': F[3], 'c': F[2], 'd': F[1], 'e': F[1]}
        cv.spr('usu', x, y - 13, cmap)
        cv.spr('usu_mochi', x + 3, y - 16, {'1': 0x0F, '7': F[3], 'D': F[3], 'E': F[3]} if th == 'workshop' else {'1': 0x0F, '7': 0x30, 'D': 0x30, 'E': 0x00})
    return out

def draw_spring(cv, x, y, sq, P):
    F = P[1]
    cv.rect(x, y - 8, 16, 8, cv.bg, True)
    cv.rect(x + 1, y - 6 + sq, 14, 6 - sq, 0x16, True); cv.rect(x + 1, y - 6 + sq, 14, 1, 0x30, True); cv.rect(x + 1, y - 1, 14, 1, 0x06, True)
    cv.rect(x + 4, y - 4 + sq, 8, 2, 0x28, True)

# ---------------- the bonus stage: below the split ----------------
MOON = (80, 183, 29)      # (its top at 154: under the lowest row of dango, which sways from round 2)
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
    for k, c0 in enumerate(PAD_C0):     # (the sakura / yomogi cushions: their top three rows at 40-63, bonus_banks)
        if c0 <= c < c0 + 8: return k * 64 + (sr - 24) * 8 + (c - c0) + (PAD_OTHER if k and sr < 27 else 0)
    for k, c0 in enumerate(BOWL_C0):
        if c0 <= c < c0 + 4: return 192 + k * 20 + (sr - 24) * 4 + (c - c0)
    raise ValueError((c, sr))
def _hud():
    h = {}
    def text(c, sr, t):
        for i, ch in enumerate(t):
            if ch != ' ': h[(c + i, sr)] = TID_FONT[ch]
    text(1, 1, '1UP'); h[(1, 1)] = TID_ONE; text(11, 1, 'BONUS STAGE'); text(27, 1, 'TIME')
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

PAD_OTHER = 40       # where the sakura / yomogi cushion's rows start in a depth bank (after the plain one and the stand)
def bonus_banks():
    # 13 depth states (d -4..8), each bank both kinds of cushion: tiles 0-23 the plain one's three rows (bank R0
    # below the split), 24-39 the sanbo stand (the same for every kind and depth), 40-63 the sakura / yomogi one's
    # rows (R1, R2): 13 banks where a bank per kind took 26. Then 4 phases of the bowls (R3)
    plain = []
    for d in range(-4, 9):
        b = bytearray(1024)
        g0, g1 = pad_bank(0, d), pad_bank(1, d)
        assert (g0[24:] == g1[24:]).all() and not g1[0:8, 0:8].any()
        for i, t in enumerate(cells_to_tiles(g0, 8, 5)): b[i * 16:(i + 1) * 16] = tile_bytes(t)
        for i, t in enumerate(cells_to_tiles(g1, 8, 3)): b[(PAD_OTHER + i) * 16:(PAD_OTHER + i + 1) * 16] = tile_bytes(t)
        plain.append(bytes(b))
    other = plain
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
    put(TID_ONE, font_tile('1', 3))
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

# ---------------- the banner panel (READY!, STAGE CLEAR! ... over the play field) ----------------
# A banner is a black panel with red letters and white digits (the HUD's colours) between two red rules, as the arcade's
# black box with its frame (こあ 2026-12-12「黒い札の赤白文字の方がいい」). The black is the backdrop (colour 0) where the
# backdrop is black; on the workshop (a brown backdrop) it is the HUD palette's colour 1, black there. Sprites that cross
# the panel are covered by black mask sprites (draw.s pn_mask), so nothing shows through it.
# A line of text spans two rows, the letters 4 px down, so that it sits in the middle of its 16 px: each character is an
# upper half (glyph rows 0-3 at tile rows 4-7) and a lower half (rows 4-6 at 0-2). The play field's R3 holds only these
# halves, the panel's tiles and the conveyor / glass tiles; the HUD keeps the font in its own R3 (the last entry of
# bgN_banks), switched back at each NMI.
PANEL_CHARS = 'READY!HURPSGMOVTCLBN0123456789I?>'
TID_PANEL = TID_BOX                                                 # 250: plain black
def _panel_slots():
    up, lo, order, slots = {}, {}, [], [t for t in range(192, 256) if t not in (TID_CONVL, TID_CONVR, TID_BLINK, TID_PANEL)]
    keys = {}
    def key(ch, half):
        f = FONT[ch]; g = [f[r * 7:r * 7 + 7] for r in range(7)]
        rows = g[0:4] if half == 0 else g[4:7]
        k = (tuple(rows), half, ch.isdigit())
        if k not in keys: keys[k] = slots[len(keys)]; order.append(k)
        return keys[k]
    for ch in dict.fromkeys(PANEL_CHARS):
        up[ch] = key(ch, 0); lo[ch] = key(ch, 1)
    n = len(keys)
    return up, lo, keys, slots[n], n + 1
PANEL_UP, PANEL_LO, PANEL_KEYS, TID_RULE, _PN = _panel_slots()
assert _PN <= 60, _PN
def panel_bank(bg):
    # bg: the panel's black (0 the backdrop, 1 the workshop's)
    r3 = bytearray(1024)
    def put(tid, t): r3[(tid - 192) * 16:(tid - 191) * 16] = tile_bytes(t)
    for k, tid in PANEL_KEYS.items():
        rows, half, dig = k; t = [[bg] * 8 for _ in range(8)]; y0 = 4 if half == 0 else 0
        for j, r in enumerate(rows):
            for q in range(7):
                if r[q] == '#': t[y0 + j][q] = 2 if dig else 3
        put(tid, t)
    put(TID_PANEL, [[bg] * 8 for _ in range(8)])
    put(TID_RULE, [[3 if y == 3 else bg] * 8 for y in range(8)])         # the rules (the row above / below a line): 8 px off
    return bytes(r3)
def panel_tables():
    # pn_up / pn_lo: font TID - 192 (what TX writes) → the panel's upper / lower half; a space or anything else → plain
    inv = {t: ch for ch, t in TID_FONT.items()}
    U = [PANEL_UP.get(inv.get(192 + i), TID_PANEL) for i in range(64)]
    L = [PANEL_LO.get(inv.get(192 + i), TID_PANEL) for i in range(64)]
    return ['.segment "FIXED"', 'TID_PANEL = %d' % TID_PANEL, 'TID_RULE = %d' % TID_RULE,
            'pn_up: .byte ' + ','.join(map(str, U)), 'pn_lo: .byte ' + ','.join(map(str, L))]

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
        for tid, tl in st.get('anim', {}).items():
            b[(tid - 128) * 16:(tid - 127) * 16] = tile_bytes(list(tl[step]))
        for g in range(4):
            top, bot = dango_cells(dango_bob(step, g))
            for k, tt in enumerate((top, bot)):
                tid = TID_DANGO + g * 2 + k - 128
                b[tid * 16:(tid + 1) * 16] = tile_bytes(tt)
        banks.append(bytes(b))
    if th == 'night':
        return banks + [bonus_r3()] * 9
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
    put(TID_ONE, font_tile('1', 3))
    fi = [[0] * 8 for _ in range(8)]
    for j, row in enumerate(SPR['fan_ico'][:8]):
        for i, ch in enumerate(row[:8]):
            if ch != '.': fi[j][i] = 1 if ch == '1' else 3 if ch in 'mnlo' else 2
    put(TID_FANICO, fi)
    for ch, tid in name_tids(st['name']).items(): put(tid, font_tile(ch, 2))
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
    hud = bytes(r3)
    # the play field below the HUD gets its own R3 (core.s: the IRQ at row 3): the banner panel's letters in place of
    # the HUD's font (panel_bank), so that a banner is opaque and no character shows through it
    r3 = bytearray(panel_bank(1 if P[0][0] != 0x0F else 0))
    out = []
    # a stage without conveyors / glass floors keeps one phase of them, so its 8 R3 entries share banks (the CHR room
    # pays for each stage's own name letters above)
    L = next(l for l in LV if l['name'] == st['name'])
    used = {grid_at(L, c, r) for r in range(28) for c in range(32)}
    has_conv, has_glass = bool(used & {T_CONVL, T_CONVR}), T_BLINK in used
    for ph in range(4):
        for on in (1, 0):
            b = bytearray(r3)
            for (tid, v) in ((TID_CONVL, T_CONVL), (TID_CONVR, T_CONVR)):
                CP = P[CONV_PAL.get(st['theme'], 1)]
                cv = Cv(P[0][0]); conv_tile(cv, 0, 0, v, ph if has_conv else 0, CP); b[(tid - 192) * 16:(tid - 191) * 16] = tile_bytes(cv_idx(cv, CP))
            cv = Cv(P[0][0]); blink_tile(cv, 0, 0, on if has_glass else 1, P); b[(TID_BLINK - 192) * 16:(TID_BLINK - 191) * 16] = tile_bytes(cv_idx(cv, F))
            out.append(bytes(b))
    banks += out
    return banks + [hud]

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
            bank = banks[tid // 64] if tid < 128 else banks[2] if tid < 192 else banks[-1] if sr < 3 else banks[2 + BOB_STEPS]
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
    for n in ('LIFE', 'METER', 'ONE', 'FANICO', 'CONVL', 'CONVR', 'BLINK', 'BOX'): L.append('TID_%s = %d' % (n, globals()['TID_' + n]))
    for si, st in enumerate(stages): emit_one(L, 'bg%d' % si, st)
    L += panel_tables()
    L += bg_dir('SCRDIR', ['bg%d' % i for i in range(len(stages))], True)
    return L

BG_KINDS = ('pal', 'banks', 'nt', 'nt2', 'rows', 'sp', 'eat', 'alt')
NLV = 16           # level ids: 0-4 stages, 5 the bonus, 6-15 the tutorial's lessons
def bg_dir(seg, names, label):
    """a bank's directory at $8000: per kind of data 16 lo then 16 hi bytes, one per level id (0: not in this bank).
    stage_bg (hud.s) maps the level's bank (lvl_bank) and reads the directory there: the same address in each bank"""
    L = ['.segment "%s"' % seg, '.assert * = $8000, error, "%s: the directory must open its bank"' % seg]
    names = list(names) + [''] * (NLV - len(names))
    for t in BG_KINDS:
        for half in ('<', '>'):
            vals = [('%s%s_%s' % (half, names[i], t)) if names[i] else '0' for i in range(NLV)]
            L.append('%s.byte %s' % (('bg_%s_%s: ' % (t, 'lo' if half == '<' else 'hi')) if label else '', ', '.join(vals)))
    return L

def emit_lessons(lessons, segs):
    """the tutorial's lessons (level ids 6-15): segs = per lesson (its data segment, its bank's directory segment)"""
    L = ['; the tutorial (tools/bgart.py build_lesson)']
    dirs = {}
    for i, st in enumerate(lessons):
        seg, dseg = segs[i]
        L.append('.segment "%s"' % seg)
        emit_one(L, 'tbg%d' % (i + 1), st)
        dirs.setdefault(dseg, {})[6 + i] = 'tbg%d' % (i + 1)
    for dseg, m in dirs.items():
        L += bg_dir(dseg, [m.get(i, '') for i in range(NLV)], False)
    return L

def emit_one(L, nm, st):
    L.append('%s_pal:' % nm)
    L.append('  .byte ' + ', '.join('$%02X' % c for p in st['P'] for c in p))
    L.append('%s_banks:   ; R0, R1, 8 x R2 (dango bob), 8 x R3 (conveyor phase x glass, the play field), R3 of the HUD' % nm)
    L.append('  .byte ' + ', '.join(map(str, st['banks'])))
    L.append('%s_nt:' % nm)
    flat = [v for row in st['nt'][:30] for v in row] + list(st['at'][:64])
    for i in range(0, 1024, 32): L.append('  .byte ' + ','.join(str(v) for v in flat[i:i + 32]))
    L.append('%s_nt2:   ; the second nametable ($2800): rows 0-7, then its first 16 attribute bytes' % nm)
    flat = [v for row in st['nt'][30:38] for v in row] + list(st['at'][64:80])
    for i in range(0, len(flat), 32): L.append('  .byte ' + ','.join(str(v) for v in flat[i:i + 32]))
    rows = st['rows']
    sp = [k for k in range(1, 30) if rows[k] != rows[k - 1] + 1] if st['theme'] != 'night' else []
    L.append('%s_rows:   ; per screen row its NT row (30+ = the second nametable)' % nm)
    L.append('  .byte ' + ', '.join(map(str, rows)))
    L.append('%s_sp:   ; band starts: n, then per band its screen row' % nm)
    L.append('  .byte %d%s' % (len(sp), ''.join(', %d' % k for k in sp)))
    L.append('%s_eat:   ; per dango: tile left when eaten (top, bottom)' % nm)
    L.append('  .byte ' + (', '.join('%d,%d' % e for e in st['eaten']) if st['eaten'] else '0'))
    L.append('%s_alt:   ; n, then per entry: kind (0 spring, 1 mortar), cells, NT hi, NT lo, normal tiles, other tiles' % nm)
    L.append('  .byte %d' % len(st['alts']))
    for (kind, cl, norm, other) in st['alts']:
        c, sr = cl[0]; nr = st['rows'][sr]; a = (0x2000 + nr * 32 if nr < 30 else 0x2800 + (nr - 30) * 32) + c
        L.append('  .byte %d, %d, $%02X, $%02X, %s, %s' % (0 if kind == 'spring' else 1, len(cl), a >> 8, a & 255, ', '.join(map(str, norm)), ', '.join(map(str, other))))


if __name__ == '__main__':
    which = [int(a) for a in sys.argv[1:]] or range(len(LV))
    for si in which:
        st = build_stage(si); banks = build_banks(st)
        print(st['name'], 'static tiles', st['n_static'])
        preview(st, banks, '/tmp/bg%d.png' % si)
        if st['theme'] != 'night':
            from PIL import Image
            im = Image.open('/tmp/bg%d.png' % si).convert('RGB')
            m = st['miss']; px = im.load(); n = 0
            for y in range(H):
                for x in range(W):
                    if m[y, x] and y >= 24:
                        n += 1
                        for dy in range(2):
                            for dx in range(2): px[x * 2 + dx, y * 2 + dy] = (255, 0, 255)
            im.save('/tmp/bg%dm.png' % si); print('  colours off their palette: %d px' % n)
        if st['theme'] == 'night': preview(st, banks, '/tmp/bg%db.png' % si, 3, (-4, 8, 3))
