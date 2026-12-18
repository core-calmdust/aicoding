# PETTANTAN! (Famicom): the stage intro card, after the arcade's drawIntro (bitbox/games/mochi/game.js): a hanging
# scroll unrolls from the middle (its wooden rollers are sprites), STAGE n drops in letter by letter with a bounce
# (sprites made of the letters' own background tiles: 8x16 sprites with an even number read the background's
# pattern table), the Mochi King looks on and talks, his red seal is slammed down, the stage's name runs out on a
# swallowtail ribbon, his word is typed out and signed, and the scroll rolls up again.
#
# Everything on the paper is background: the picture is worked out for every frame (0-150) and written as the
# picture system's reveal entries (tools/screens.py, src/pics.s): the cells that change from one frame to the next.
# A whole column (the paper unrolling, rolling up) is one entry written downwards.
import os, sys
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import bgart
from screens import jnarrow, rle
from nespal import rgb

W, H = 256, 240
T_END = 150
# palettes: the paper is the backdrop; the dark outside is colour 1 everywhere
PAPER, INK = 0x30, 0x0F
P_RIB, P_RED, P_KING, P_TXT = 0, 1, 2, 3
CARD_PALS = [[PAPER, INK, 0x03, 0x28],    # 0 the borders (seigaiha), the ribbon: purple, gold
             [PAPER, INK, 0x16, 0x26],    # 1 STAGE n, the seal, ROUND n (font: letters colour 3, digits 2)
             [PAPER, INK, 0x16, 0x28],    # 2 the Mochi King: red, gold
             [PAPER, INK, 0x16, 0x3D]]    # 3 his word: ink, a grey shadow; the signature in red
SPR_PALS = [0x0F, 0x07, 0x17, 0x28,       # 0 the rollers: wood, light wood, gold caps
            0x0F, INK, 0x16, 0x26,        # 1 the letters dropping in (= background palette 1)
            0x0F, 0x0F, 0x0F, 0x0F, 0x0F, 0x0F, 0x0F, 0x0F]
X0, X1 = 16, 240          # the paper, open
Y0, Y1 = 40, 192
HW = (X1 - X0) // 2
NAMES = ['BAMBOO GROVE', 'SHRINE STEPS', 'MOCHI WORKSHOP', 'CASTLE ROOFS', 'MOON PALACE']
QUOTES = ['THE TANUKI OWE ME.|TAKE IT ALL.', 'EVEN THE GODS PAY|THEIR DEBTS.', 'POUND THEM FLAT|IF YOU MUST.', 'THE ONI NEVER PAY.|MAKE THEM.', 'COME HOME,|LITTLE COLLECTOR.']
QUOTES_JA = ['たぬきどもの借りだ。|根こそぎ取れ。', '神とて借りは|返すものよ。', '払わぬなら、|餅のようについてしまえ。', '鬼は決して払わぬ。|払わせろ。', '帰ってこい、|小さな取り立て人よ。']
ROUND_EN = 'ROUND #: I FOUND|MORE DEBTORS.'
ROUND_JA = '#周目：|借り手を増やしたぞ。'   # the round number in the 8 px digits (half width)
ROUND3_EN = 'ROUND #: TH-THIS|TIME FOR SURE...'   # round 3 on (game.js ROUND_Q, JA.round3): his bluster peels away; its first line as long as round 2's (the same number cell)
ROUND3_JA = '#周目：|こ、今度こそ逃がさぬぞ…'
# the Mochi King's crest in his seal (bitbox/games/mochi/game.js KING_CREST): the daidai, two cakes, the stand
KING_CREST = ['........WW.....', '......WWW......', '.....WWWWW.....', '......WWW......', '...............', '....WWWWWWW....', '...WW.....WW...', '...WWWWWWWWW...',
              '...............', '.WWWWWWWWWWWWW.', 'WW...........WW', 'WW...........WW', '.WWWWWWWWWWWWW.', '...............', 'WWWWWWWWWWWWWWW', '.W....WWW....W.']
ROUND_ROW = 8              # ROUND n (rounds 2+), written by the ROM in the font

def k_(t, a, b): return min(1.0, max(0.0, (t - a) / (b - a)))
def out(k): return 1 - (1 - k) ** 3
def inn(k): return k ** 3
def bounce(k):
    if k < 1 / 2.75: return 7.5625 * k * k
    if k < 2 / 2.75: k -= 1.5 / 2.75; return 7.5625 * k * k + 0.75
    if k < 2.5 / 2.75: k -= 2.25 / 2.75; return 7.5625 * k * k + 0.9375
    k -= 2.625 / 2.75; return 7.5625 * k * k + 0.984375

def half_width(t):
    """the open paper's half width at frame t (arcade: out over 2-22, rolled up with inn over 132-150)"""
    return int(round(HW * out(k_(t, 2, 22)) * (1 - inn(k_(t, 132, 150)))))
def cols_open(t):
    """the paper's tile columns shown: a column shows once the roller (8 px, centred on the edge) covers its rest"""
    hw = half_width(t)
    if hw < 2: return set()
    x0, x1 = 128 - hw, 128 + hw
    return {c for c in range(X0 // 8, X1 // 8) if x0 <= c * 8 + 4 and c * 8 + 4 <= x1}

# STAGE n set as the arcade's (bitbox/js/stagecard.js kx, o.kern; こあ2 2026-12-18「カーニング：移植版も」): each pair of
# letters as close as their strokes allow (looking one row up and down) plus KERN px, the space KERN_SP px of paper
# between the ink either side, the word centred on its ink as if it were STAGE 2 (so S T A G E stay put; the 1, whose ink
# starts a dot in, sits 3 px left of where the other numbers' cells are: its sprites carry that shift, digit_dx).
# The Famicom's letters have one outline and a 1 px shadow (the arcade's two and 2), on a narrower screen between the
# king (to x 53) and the seal (from 206): KERN 4 leaves a dot of paper between the outlines at the closest point, and
# the word sits with 3 dots to the king and 4 to the seal.
KERN, KERN_SP, KERN_CX = 4, 9, 129
def _ink(ch):
    f = bgart.FONT[ch]; r = []
    for y in range(7):
        q = [x for x in range(7) if f[y * 7 + x] == '#']
        r.append((q[0], q[-1]) if q else None)
    return r
def kern_x(word, s=3):
    """each letter's cell x (its column 0's body), from the word's first letter (spaces: None)"""
    xs, x, prev, gap = [], 0, None, False
    for ch in word:
        if ch == ' ': xs.append(None); gap = True; continue
        L = _ink(ch)
        if prev:
            R = _ink(prev[0])
            if gap: need = (max(r[1] for r in R if r) + 1) * s - min(l[0] for l in L if l) * s + KERN_SP
            else: need = max((R[y][1] + 1) * s - L[y + d][0] * s + KERN for y in range(7) if R[y] for d in (-1, 0, 1) if 0 <= y + d < 7 and L[y + d])
            x = prev[1] + need
        xs.append(x); prev = (ch, x); gap = False
    return xs
def kern_word(word, ref='STAGE 2', s=3):
    """cell x of each letter of word on the card, centred (on the ink) as ref"""
    rx = kern_x(ref, s)
    l = min(x + min(r[0] for r in _ink(c) if r) * s for x, c in zip(rx, ref) if x is not None)
    r = max(x + (max(q[1] for q in _ink(c) if q) + 1) * s for x, c in zip(rx, ref) if x is not None)
    x0 = int(round(KERN_CX - (r - l) / 2)) - l
    return [None if x is None else x0 + x for x in kern_x(word, s)]
def digit_dx(d):
    """how far the number d sits from the place of the number 2 (the one cell x the ROM's sprites use)"""
    return kern_word('STAGE ' + d)[6] - kern_word('STAGE 2')[6]

# letters dropping in: start frame, x; each falls for DROP frames (on its last it is background)
DROP = 10
DY = [int(round(-(1 - bounce(i / DROP)) * 18)) for i in range(1, DROP)]

def text8(c, s, x, y, v, shadow=None):
    for k, ch in enumerate(s):
        f = bgart.FONT.get(ch)
        if not f: continue
        for r in range(7):
            for q in range(7):
                if f[r * 7 + q] != '#': continue
                if shadow is not None and c[y + r + 1, x + k * 8 + q + 1] == 0: c[y + r + 1, x + k * 8 + q + 1] = shadow
                c[y + r, x + k * 8 + q] = v


class Card:
    def __init__(self, stage, ja, rnd):
        self.stage, self.ja, self.rnd = stage, ja, rnd
        self.name = 'intro%d%s_%s' % (stage, ('r3' if rnd == 3 else 'r') if rnd else '', 'ja' if ja else 'en')   # (rnd: True rounds 2, 3 rounds 3 on)
        sh = 16 if rnd else 0
        self.gy = 65 + sh              # the big letters' bodies (3x font); their tiles: 3 rows from gy - 1
        self.ky = 64 + sh              # the king (32 x 32)
        self.ry = 98 + sh              # the ribbon
        self.qy = 112 + sh             # the word
        self.seal = (206, 64 + sh)     # the seal (24 x 24), slammed down from 32 x 32
        self.letters = []              # (start, x, ch)
        kx = kern_word('STAGE %d' % (stage + 1))   # (glyph's x is a dot left of the body)
        for i, ch in enumerate('STAGE'):
            self.letters.append((16 + 5 * i, kx[i] - 1, ch))
        self.letters.append((16 + 25, kx[6] - 1, str(stage + 1)))
        self.protect = set()           # cells the ROM writes (ROUND n, the round number)
        self.digit = None
        # attributes
        A = np.zeros((15, 16), np.int8)
        A[:, :] = P_RIB
        top = (self.gy - 1) // 16
        for by in (top, top + 1): A[by, 1:15] = P_RED
        for by in (self.ky // 16, self.ky // 16 + 1): A[by, 1:3] = P_KING
        if rnd: A[ROUND_ROW // 2, 1:15] = P_RED
        A[self.ry // 16, 1:15] = P_RIB
        for by in range(self.qy // 16, 11): A[by, 1:15] = P_TXT
        self.attr = A

    # ---- drawing on an index canvas
    def base(self):
        c = np.ones((H, W), np.int8)                  # the dark outside
        c[Y0:Y1, X0:X1] = 0
        strip = seigaiha()
        for y0 in (Y0 + 2, Y1 - 12):
            c[y0:y0 + 10, X0:X1] = strip[:, X0:X1]
        for y in (Y0 + 13, Y0 + 15, Y1 - 14, Y1 - 16): c[y, X0:X1] = 2
        return c

    def glyph(self, c, ch, x, y):
        """the arcade's STAGE style: 3x, fill pink (top) to red, a pink top edge, a dark outline, a dark drop shadow"""
        f = bgart.FONT[ch]; s = 3
        m = np.zeros((27, 27), bool)
        for r in range(7):
            for q in range(7):
                if f[r * 7 + q] == '#': m[1 + r * s:1 + r * s + s, 1 + q * s:1 + q * s + s] = True
        ol = np.zeros_like(m)
        for dy in (-1, 0, 1):
            for dx in (-1, 0, 1): ol |= np.roll(np.roll(m, dy, 0), dx, 1)
        ol &= ~m
        shd = np.zeros_like(m); shd[1:, 1:] = (m | ol)[:-1, :-1]; shd &= ~(m | ol)
        for yy in range(24):
            for xx in range(24):
                if m[yy, xx]:
                    row = (yy - 1) // s
                    top = yy == 0 or not m[yy - 1, xx]
                    v = 3 if (row < 2 or top) else 2
                elif ol[yy, xx] or shd[yy, xx]: v = 1
                else: continue
                c[y - 1 + yy, x + xx] = v

    def king(self, c, talk):
        rows = bgart.SPR['king1' if talk else 'king0']
        M = {'1': 1, 'q': 2, 'p': 2, 'o': 2, 'r': 2, 'd': 2, 'e': 2, 's': 2, 'm': 3, 'n': 3, 'l': 3}
        for j, r in enumerate(rows):
            for i, ch in enumerate(r):
                if ch in '. ': continue
                c[self.ky + j, 22 + i] = M.get(ch, 0)

    def seal_at(self, c, sz, digit):
        sx0, sy0 = self.seal
        sx, sy = (sx0, sy0) if sz == 24 else (sx0 + 24 - sz, sy0)
        c[sy:sy + sz, sx:sx + sz] = 2
        c[sy + 2, sx + 2:sx + sz - 2] = 0; c[sy + sz - 3, sx + 2:sx + sz - 2] = 0
        c[sy + 2:sy + sz - 2, sx + 2] = 0; c[sy + 2:sy + sz - 2, sx + sz - 3] = 0
        c[sy, sx] = 0; c[sy + sz - 1, sx + sz - 1] = 0
        c[sy + 3, sx + sz - 1] = 3; c[sy + sz - 1, sx + 4] = 3
        if digit:   # (the King's crest, not the stage's number: the arcade's game.js KING_CREST, こあ2 2026-12-15)
            for j, row in enumerate(KING_CREST):
                for i, ch in enumerate(row):
                    if ch == 'W': c[sy + 4 + j, sx + 5 + i] = 0
            c[sy + 6:sy + 9, sx + 5] = 3; c[sy + sz - 9, sx + sz - 7:sx + sz - 5] = 3

    def ribbon(self, c, frac):
        name = NAMES[self.stage]
        bw = (len(name) * 8 + 28 + 15) // 16 * 16
        hw = int(round(bw / 2 * out(frac) / 8)) * 8
        x0, x1 = 128 - hw, 128 + hw; y = self.ry
        if hw: c[y:y + 13, x0:x1] = 2; c[y + 1, x0:x1] = 3; c[y + 11, x0:x1] = 3
        for i in range(6):
            for (yy) in (y + 1 + i, y + 11 - i):
                c[yy, x0 - 8 + i:x0] = 1
                c[yy, x1:x1 + 8 - i] = 1
        if frac >= 1:
            tx = 128 - len(name) * 4
            for k, ch in enumerate(name):
                f = bgart.FONT.get(ch)
                if not f: continue
                for r in range(7):
                    for q in range(7):
                        if f[r * 7 + q] == '#':
                            if c[y + 4 + r, tx + k * 8 + q + 1] == 2: c[y + 4 + r, tx + k * 8 + q + 1] = 1
                            c[y + 3 + r, tx + k * 8 + q] = 3

    def lines(self):
        if self.rnd == 3: q = ROUND3_JA if self.ja else ROUND3_EN
        elif self.rnd: q = ROUND_JA if self.ja else ROUND_EN
        else: q = (QUOTES_JA if self.ja else QUOTES)[self.stage]
        return q.split('|')

    def layout_word(self):
        """the lines' tops and the signature's: 16 px rows in Japanese, 8 px rows with a gap in English"""
        n = len(self.lines())
        if self.ja: ys = [self.qy + (8 if n == 1 else 0) + 16 * i for i in range(n)]; sy = ys[-1] + (16 if self.rnd else 24)
        else: ys = [self.qy + (16 if n == 1 else 8) + 16 * i for i in range(n)]; sy = ys[-1] + 16
        return ys, sy

    def word(self, c, n):
        """the first n characters of his word (the arcade types 0.5 a frame in Japanese, 0.8 in English); the round
        number (#) is written by the ROM in the 8 px digits, the tens one cell to the left"""
        lines = self.lines(); k = 0
        ys, _ = self.layout_word()
        for li, ln in enumerate(lines):
            cw = lambda ch: 16 if (self.ja and (ord(ch) >= 128 or ch == '#')) else 8
            w = sum(cw(ch) for ch in ln); x = (128 - w // 2) // 8 * 8
            if '#' in ln and self.ja: x = (128 - (w + 16) // 2) // 8 * 8 + 16     # room for the tens on the left
            y = ys[li]
            for ch in ln:
                if ch == '#':
                    # (Japanese: full-width digits, 2 x 2 tiles)
                    self.qdig = (y // 8, x // 8)
                    self.protect |= {(x // 8 + dx, y // 8 + dy) for dx in ((-2, -1, 0, 1) if self.ja else (-1, 0)) for dy in ((0, 1) if self.ja else (0,))}
                    self.dig_t = 52 + int(np.ceil((k + 1) / (0.5 if self.ja else 0.8)))
                elif k < n:
                    if self.ja and ord(ch) >= 128:
                        g = jnarrow(ch)
                        for r in range(16):
                            for b in range(16):
                                if g[r][b]:
                                    if c[y + r + 1, x + b + 1] == 0: c[y + r + 1, x + b + 1] = 3
                                    c[y + r, x + b] = 1
                    else: text8(c, ch, x, y + (4 if self.ja else 0), 1, 3)
                k += 1; x += cw(ch)
        return k

    def sig(self, c):
        _, y = self.layout_word()
        if self.ja:
            x = X1 - 16 - 16 * 3 - 24
            for ch in '― 餅大王':
                if ch == ' ': x += 8; continue
                g = jnarrow(ch)
                for r in range(16):
                    for b in range(16):
                        if g[r][b]: c[y + r, x + b] = 2
                x += 16
        else:
            s = '- MOCHI KING'
            text8(c, s, X1 - 16 - len(s) * 8, y, 2)

    def header(self, c):
        """rounds 2+: ROUND n over STAGE 1 (the ROM writes n)"""
        text8(c, 'ROUND', 96, ROUND_ROW * 8, 1)
        self.hdig = (ROUND_ROW, 18)
        self.protect |= {(18, ROUND_ROW), (19, ROUND_ROW)}

    def full(self, t):
        """the paper, fully open, as it is at frame t"""
        c = self.base()
        if self.rnd: self.header(c)
        for (s, x, ch) in self.letters:
            if t >= s + DROP: self.glyph(c, ch, x, self.gy)
        if t > 26: self.king(c, 50 < t < 120 and (t >> 3) & 1)
        if t >= 44:
            sz = 32 if t < 47 else 24
            self.seal_at(c, sz, t >= 50)
        if t > 34: self.ribbon(c, k_(t, 34, 46))
        if t > 52:
            n = int((t - 52) * (0.5 if self.ja else 0.8))
            self.word(c, n)
        if t > (90 if self.ja else 96): self.sig(c)
        return c

    def state(self, t):
        c = np.ones((H, W), np.int8)
        f = self.full(t)
        for col in cols_open(t): c[Y0:Y1, col * 8:col * 8 + 8] = f[Y0:Y1, col * 8:col * 8 + 8]
        return c

    def frames(self):
        self.word(np.zeros((H, W), np.int8), 0)     # finds the # cell
        return [self.state(t) for t in range(T_END + 1)]

def seigaiha():
    """the border: rows of purple waves with gold rims on purple"""
    s = np.full((10, W), 2, np.int8)
    for y in range(10):
        for x in range(W):
            best = 99
            for (cx, cy) in (((x + 8) >> 4) * 16, 12), ((x >> 4) * 16 + 8, 18):
                d = ((x - cx) ** 2 + (y - cy) ** 2) ** 0.5
                if d < 12 and cy == 12: best = min(best, d)
                elif best == 99 and d < 12: best = d
            if best == 99: continue
            r = int(best // 2)
            s[y, x] = 3 if r == 5 else 1 if r == 2 else 2
    s[0, :] = 3; s[9, :] = 3
    return s

def cell(c, cx, cy): return tuple(int(v) for v in c[cy * 8:cy * 8 + 8, cx * 8:cx * 8 + 8].flatten())

def roller_cells():
    """the roller's two 8x16 sprites: the top (its gold cap) and the body; the bottom is the top flipped"""
    col = np.zeros((32, 8), np.int8)
    col[:, :] = 1; col[:, 1:3] = 2
    col[0:4, :] = 3; col[4, :] = 2
    return [tuple(int(v) for v in col[k * 16:k * 16 + 16].flatten()) for k in range(2)]

def glyph_cells(ch):
    """a big letter as six 8x16 sprites (3 columns x 2), the same pixels as on the paper"""
    cd = Card.__new__(Card)
    c = np.zeros((40, 32), np.int8)
    Card.glyph(cd, c, ch, digit_dx(ch) if ch.isdigit() else 0, 1)   # (a number drawn where it sits from the 2's place)
    return [tuple(int(v) for v in c[16 * p:16 * p + 16, 8 * q:8 * q + 8].flatten()) for q in range(3) for p in range(2)]

def sprite_banks():
    """R4: the rollers and S T A G E; R5: the digits 1-5 (sprite numbers: 8x16 from $1000 are odd)"""
    r4 = roller_cells()
    for ch in 'STAGE': r4 += glyph_cells(ch)
    r5 = []
    for d in '12345': r5 += glyph_cells(d)
    banks = []
    for cells in (r4, r5):
        assert len(cells) <= 32
        data = bytearray(1024)
        for k, px in enumerate(cells):
            data[k * 32:k * 32 + 16] = bgart.tile_bytes(list(px[:64]))
            data[k * 32 + 16:k * 32 + 32] = bgart.tile_bytes(list(px[64:]))
        banks.append(bytes(data))
    return banks

def spr_tile(bank, k): return bank * 64 + 2 * k + 1

def digit_tiles(shadow):
    """0-9 in the 8 px font (ink; shadow: his word's grey shadow)"""
    out = []
    for d in '0123456789':
        c = np.zeros((10, 10), np.int8)
        text8(c, d, 0, 0, 1, 3 if shadow else None)
        out.append(tuple(int(v) for v in c[:8, :8].flatten()))
    return out

def digit_glyphs():
    """０-９ as his word's glyphs (ink, grey shadow): per digit its 4 tiles (top left, top right, bottom left, right)"""
    out = []
    for d in '０１２３４５６７８９':
        c = np.zeros((18, 18), np.int8); g = jnarrow(d)
        for r in range(16):
            for b in range(16):
                if g[r][b]:
                    if c[r + 1, b + 1] == 0: c[r + 1, b + 1] = 3
                    c[r, b] = 1
        out += [tuple(int(v) for v in c[yy:yy + 8, xx:xx + 8].flatten()) for (yy, xx) in ((0, 0), (0, 8), (8, 0), (8, 8))]
    return out

BLANK = tuple([0] * 64)

def build_all():
    cards = []
    for ja in (1, 0):
        for st in range(5): cards.append(Card(st, ja, False))
        cards.append(Card(0, ja, True))
        cards.append(Card(0, ja, 3))
    for cd in cards:
        cd.fr = cd.frames()
        tiles = set()
        for f in cd.fr:
            for cy in range(30):
                for cx in range(32): tiles.add(cell(f, cx, cy))
        if cd.rnd: tiles |= set(digit_tiles(False)) | set(digit_glyphs() if cd.ja else digit_tiles(True))
        cd.tiles = tiles
    pack(cards)
    for cd in cards:
        cd.letter_ids = [[spr_tile(0, 2 + 6 * li + k) for k in range(6)] for li in range(5)]
        cd.letter_ids.append([spr_tile(1, 6 * cd.stage + k) for k in range(6)])
    return cards

def pack(cards):
    """tile numbers in four 1 KB banks, laid out so that banks repeat between cards (the CHR has little room):
    A (0-63) the same in every card, B the rest of those + what one language's cards share, C what a stage's
    cards share (both languages), D the card's own; a card whose own tiles overflow D spills into C"""
    from collections import Counter
    common = sorted(set.intersection(*[cd.tiles for cd in cards]) - {BLANK})
    A = [BLANK] + common[:63]; rest = common[63:]
    C = {}
    gk = lambda cd: (cd.stage, ('rja' if cd.ja else 'ren') if cd.rnd else '')     # (the round cards (rounds 2 and 3+) of a language share a bank of their own)
    keys = sorted({gk(cd) for cd in cards})
    # (what every card of a language shows goes to its B, so a stage bank leaves it out: the cards of other stages need it)
    lang = {ja: set.intersection(*[cd.tiles for cd in cards if cd.ja == ja]) for ja in (1, 0)}
    for key in keys:
        cs = [cd for cd in cards if gk(cd) == key]
        C[key] = sorted(set.intersection(*[cd.tiles for cd in cs]) - set(A) - set(rest) - lang[cs[0].ja])[:64] if len(cs) > 1 else []   # (the two English round cards share more than a bank: the rest stays their own)
    inC = set(t for v in C.values() for t in v)
    B = {}
    for ja in (1, 0):
        cs = [cd for cd in cards if cd.ja == ja]
        cnt = Counter(t for cd in cs for t in cd.tiles)
        have = set(A) | set(rest) | set(t for k, v in C.items() if any(gk(cd) == k and cd.ja == ja for cd in cards) for t in v)   # (only this language's stage banks: the other's are not in its banks)
        lt = sorted((t for t, n in cnt.items() if n == len(cs) and t not in have))
        crowd = set().union(*[cd.tiles for cd in cs if cd.rnd])     # the round cards have the most of their own
        both = set.intersection(*[cd.tiles for cd in cs if cd.rnd])   # (first what both round cards show)
        more = sorted((t for t, n in cnt.items() if n < len(cs) and t not in have), key=lambda t: (t not in both, t not in crowd, -cnt[t], t))
        B[ja] = (rest + lt + more)[:64]
    # the stage bank also takes the English cards' few own tiles, and what the Japanese ones cannot fit
    for key in keys:
        cs = [cd for cd in cards if gk(cd) == key]
        extra = set()
        for cd in cards:
            if gk(cd) != key: continue
            own = cd.tiles - set(A) - set(B[cd.ja]) - set(C[key])
            if len(cs) == 1: extra |= set(sorted(own)[:64]) if len(own) <= 128 else set(sorted(own)[:64])
            elif not cd.ja or len(own) > 64: extra |= set(sorted(own)[64:] if cd.ja else own)
        C[key] = (C[key] + sorted(extra))[:64]       # (what does not fit stays in the card's own bank)
    for cd in cards:
        ids = list(A) + list(B[cd.ja]); ids += [BLANK] * (128 - len(ids))
        c = list(C[gk(cd)])
        # (the round number's digit tiles first: the round-2 and round-3+ cards share card.inc's digit tables, so where
        # some of them spill into the card's own bank they must sit at the same places in both)
        dig = set(digit_tiles(False)) | set(digit_glyphs()) | set(digit_tiles(True)) if cd.rnd else set()
        own = sorted(cd.tiles - set(ids) - set(c), key=lambda t: (t not in dig, t))
        assert len(own) <= 64, (cd.name, len(own), len(c), len(cd.tiles))
        ids += c + [BLANK] * (64 - len(c)) + own + [BLANK] * (64 - len(own))
        first = {}
        for i, t in enumerate(ids):
            if t not in first: first[t] = i
        assert not (cd.tiles - set(first)), cd.name
        cd.ids, cd.first = ids, first
        print('  %-12s stage %d  own %d' % (cd.name, len(c), len(own)), file=sys.stderr)

def shift_region(cd, k, p):
    """move the tiles of bank k (2: the stage's, 3: the card's own) p places up in it (tools/chrpack.py)"""
    r = cd.ids[k * 64:(k + 1) * 64]
    s = len(r) - next(i for i, t in enumerate(reversed(r)) if t != BLANK) if any(t != BLANK for t in r) else 0
    assert all(t != BLANK for t in r[:s])
    cd.ids = cd.ids[:k * 64] + [BLANK] * p + r[:s] + [BLANK] * (64 - p - s) + cd.ids[(k + 1) * 64:]
    first = {}
    for i, t in enumerate(cd.ids):
        if t not in first: first[t] = i
    cd.first = first

def part_banks(cd):
    """the card's part-filled banks: [(k, used tiles, bank bytes)]"""
    out = []
    for k in (2, 3):
        r = cd.ids[k * 64:(k + 1) * 64]
        s = sum(1 for t in r if t != BLANK)
        if 0 < s < 64:
            assert all(t != BLANK for t in r[:s]) and all(t == BLANK for t in r[s:]), cd.name
            data = bytearray(1024)
            for i, t in enumerate(r[:s]): data[i * 16:(i + 1) * 16] = bgart.tile_bytes(list(t))
            out.append((k, s, bytes(data)))
    return out

def nt_of(cd, f):
    return [[cd.first[cell(f, cx, cy)] for cx in range(32)] for cy in range(30)]

def entries(cd):
    out = []
    prev = nt_of(cd, cd.fr[0])
    worst = 0
    for t in range(1, T_END + 1):
        cur = nt_of(cd, cd.fr[t])
        ch = {(cx, cy) for cy in range(30) for cx in range(32) if cur[cy][cx] != prev[cy][cx]}
        # whole columns (unrolling, rolling up): written downwards, over the ROM's cells too
        cols = {}
        for (x, y) in ch: cols.setdefault(x, []).append(y)
        cost = 0
        for x, ys in sorted(cols.items()):
            if len(ys) >= 6:
                y0, y1 = min(ys), max(ys) + 1
                out.append((t, y0, x, 0x81, y1 - y0, [cur[y][x] for y in range(y0, y1)]))
                cost += 3 + (y1 - y0)
                for y in ys: ch.discard((x, y))
        ch = {p for p in ch if p not in cd.protect}
        rows = {}
        for (x, y) in ch: rows.setdefault(y, []).append(x)
        for y, xs in sorted(rows.items()):
            xs.sort(); runs = [[xs[0], xs[0]]]
            for x in xs[1:]:
                if x - runs[-1][1] <= 3 and not any((xx, y) in cd.protect for xx in range(runs[-1][1] + 1, x)): runs[-1][1] = x
                else: runs.append([x, x])
            for (a, b) in runs:
                out.append((t, y, a, b - a + 1, 1, [cur[y][x] for x in range(a, b + 1)]))
                cost += 3 + b - a + 1
        worst = max(worst, cost)
        if cost > 120: print('    %s frame %d: %d bytes to write' % (cd.name, t, cost), file=sys.stderr)
        prev = cur
    cd.worst = worst
    return out

def emit(cd, alloc):
    nt = nt_of(cd, cd.fr[0])
    at = bytearray(64)
    for by in range(15):
        for bx in range(16):
            a = int(cd.attr[by, bx]); i = (by // 2) * 8 + bx // 2; sh = ((by & 1) * 2 + (bx & 1)) * 2
            at[i] |= a << sh
    b = bytearray([0, 1, 0, 0, 1])
    for pal in CARD_PALS: b += bytes(pal)
    b += bytes(SPR_PALS)
    data = bytearray(4096)
    for i, t in enumerate(cd.ids): data[i * 16:(i + 1) * 16] = bgart.tile_bytes(list(t))
    phys = getattr(cd, 'phys', {})       # (tools/chrpack.py: a part-filled bank shared with other pictures)
    for k, pb in phys.items():
        used = [i for i in range(64) if cd.ids[k * 64 + i] != BLANK]
        assert all(pb[i * 16:(i + 1) * 16] == data[(k * 64 + i) * 16:(k * 64 + i + 1) * 16] for i in used), cd.name
    cd.banks = [alloc(phys.get(k, bytes(data[k * 1024:(k + 1) * 1024]))) for k in range(4)]
    b += bytes(cd.banks)
    ent = entries(cd)
    full = ent[-1][0] if ent else 0
    b += bytes([full & 255, full >> 8])
    flat = [v for row in nt for v in row] + list(at)
    b += rle(bytes(flat))
    assert len(ent) < 256, (cd.name, len(ent))
    b.append(len(ent))
    for (t, row, c, w, h, tiles) in ent:
        a = 0x2000 + row * 32 + c
        b += bytes([t & 255, t >> 8, a >> 8, a & 255, w, h]) + bytes(tiles)
    return bytes(b), len(ent)

def asm_tables(cards, spr_banks):
    """src/gen/card.inc: the rollers' and the letters' sprites, the round number's cells and digits"""
    L = ['; generated by tools/build-chr.py (tools/card.py) — do not edit', '.segment "SCREENS"']
    L.append('CHR_CARD0 = %d' % spr_banks[0])
    L.append('CHR_CARD1 = %d' % spr_banks[1])
    L.append('card_hw: .byte ' + ', '.join(str(half_width(t)) for t in range(T_END + 1)))
    L.append('CARD_T_END = %d' % T_END)
    L.append('card_dy: .byte ' + ', '.join(str(v & 255) for v in DY))
    L.append('CARD_DROP = %d' % DROP)
    cd0 = cards[0]
    L.append('card_ls: .byte ' + ', '.join(str(s) for (s, x, ch) in cd0.letters))
    L.append('card_lx: .byte ' + ', '.join(str(x - (digit_dx(ch) if ch.isdigit() else 0)) for (s, x, ch) in cd0.letters) + '   ; (the number: the 2\'s place, glyph_cells shifts the others)')
    L.append('CARD_ROLL_TOP = %d' % spr_tile(0, 0))
    L.append('CARD_ROLL_BODY = %d' % spr_tile(0, 1))
    L.append('CARD_Y0 = %d' % (Y0 - 4))
    L.append('CARD_GY = %d   ; the letters\' tiles (rounds 2+: 16 lower)' % (cards[0].gy - 1))
    L.append('card_lt: .byte ' + ', '.join(str(i) for ids in cd0.letter_ids[:5] for i in ids) + '   ; S T A G E: 3 columns x 2')
    L.append('card_ld: .byte ' + ', '.join(str(spr_tile(1, 6 * st + k)) for st in range(5) for k in range(6)) + '   ; the digits 1-5 (right after card_lt)')
    rc = {cd.ja: cd for cd in cards if cd.rnd is True}
    for cd in cards:   # the round-3 card uses the same tables: the same number cells, typing time and digit tiles
        if cd.rnd == 3 and cd.rnd is not True:
            r = rc[cd.ja]
            assert (cd.hdig, cd.qdig, cd.dig_t) == (r.hdig, r.qdig, r.dig_t), cd.name
            dts = list(digit_tiles(False)) + list(digit_glyphs() if cd.ja else digit_tiles(True))
            assert all(cd.first[t] == r.first[t] for t in dts), cd.name + ': its digit tiles sit elsewhere'
    L.append('CARD_HDIG = $%04X   ; ROUND n: the number (tens first)' % (0x2000 + rc[1].hdig[0] * 32 + rc[1].hdig[1]))
    L.append('card_qlo: .byte ' + ', '.join('<$%04X' % (0x2000 + rc[j].qdig[0] * 32 + rc[j].qdig[1]) for j in (1, 0)) + '   ; his word: the units (tens to the left)')
    L.append('card_qhi: .byte ' + ', '.join('>$%04X' % (0x2000 + rc[j].qdig[0] * 32 + rc[j].qdig[1]) for j in (1, 0)))
    L.append('card_digt: .byte ' + ', '.join(str(rc[j].dig_t) for j in (1, 0)) + '   ; when the typing reaches it')
    L.append('card_dh: .byte ' + ', '.join(str(rc[j].first[t]) for j in (1, 0) for t in digit_tiles(False)) + '   ; per language (ja, en) 0-9')
    L.append('card_dq: .byte ' + ', '.join(str(rc[0].first[t]) for t in digit_tiles(True)) + '   ; en 0-9')
    L.append('card_dg: .byte ' + ', '.join(str(rc[1].first[t]) for t in digit_glyphs()) + '   ; ja: per digit 4 tiles (TL TR BL BR)')
    return L

def preview(cd, t, path=None, z=2):
    """frame t as the ROM shows it (background + the rollers and the dropping letters)"""
    from PIL import Image
    f = cd.fr[t]
    LUT = np.array([[rgb(c) for c in p] for p in CARD_PALS], np.uint8)
    pal = np.repeat(np.repeat(cd.attr, 16, 0), 16, 1)[:H, :W]
    im = LUT[pal, f]
    sp = []
    hw = half_width(t)
    if hw >= 2:
        top, body = roller_cells()
        bot = tuple(np.array(top).reshape(16, 8)[::-1].flatten())
        for xx in (128 - hw - 4, 128 + hw - 4):
            for k in range(10):
                sp.append((xx, Y0 - 4 + 16 * k, top if k == 0 else bot if k == 9 else body, SPR_PALS[0:4]))
    for li, (s, x, ch) in enumerate(cd.letters):
        d = t - s
        if 1 <= d < DROP:
            cs = glyph_cells(ch)
            for q in range(3):
                for p in range(2):
                    sp.append((x - (digit_dx(ch) if ch.isdigit() else 0) + 8 * q, cd.gy - 1 + DY[d - 1] + 16 * p, cs[q * 2 + p], SPR_PALS[4:8]))
    for (sx, sy, px, pal) in sp:
        for j in range(16):
            for i in range(8):
                v = px[j * 8 + i]
                if v and 0 <= sx + i < W and 0 <= sy + j < H: im[sy + j, sx + i] = rgb(pal[v])
    img = Image.fromarray(im[8:232]).resize((W * z, 224 * z), Image.NEAREST)
    if path: img.save(path)
    return img

if __name__ == '__main__':
    cards = build_all()
    seen = {}
    for cd in cards:
        data = bytearray(4096)
        for i, t in enumerate(cd.ids): data[i * 16:(i + 1) * 16] = bgart.tile_bytes(list(t))
        for k in range(4): seen.setdefault(bytes(data[k * 1024:(k + 1) * 1024]), len(seen))
        if '-v' in sys.argv: entries(cd)
    print('banks: %d (blank included)' % len(seen), file=sys.stderr)
    which = [a for a in sys.argv[1:] if not a.startswith('-')]
    for cd in cards:
        if which and cd.name not in which: continue
        frs = [preview(cd, t, None, 2) for t in range(0, T_END + 1)]
        frs[0].save('/tmp/card_%s.gif' % cd.name, save_all=True, append_images=frs[1:], duration=17, loop=0)
        preview(cd, 128, '/tmp/card_%s.png' % cd.name, 3)
