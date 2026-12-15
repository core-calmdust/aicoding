# PETTANTAN! (Famicom): the title screen (Japanese / English logo) and THE END, from the arcade's drawAttract /
# logo, laid out for 256 x 240.
import os, json
import numpy as np
from nespal import rgb
from screens import Pic, Screen, JP
from story import stars

TITLE_SPLIT = 13          # tile row where the IRQ switches to the lower half's CHR (characters, dango, font)
# P0 the logo's candy letters + Pyon, P1 the logo's "!", the moon, gold / white text (font letters colour 3, digits
# colour 2), P2 Kurobane, P3 dango
TITLE_PALS = [[0x0F, 0x26, 0x35, 0x30], [0x0F, 0x37, 0x30, 0x27], [0x0F, 0x16, 0x01, 0x30], [0x0F, 0x35, 0x30, 0x39]]
KURO = {'2': 0x01, '3': 0x01, '4': 0x01, '5': 0x01, 'h': 0x39}
TITLE_ROWS = {'push': 22, 'hi': 24, 'copy': 28}
TITLE_SEL = 26            # row 26: SELECT > the other language (ROM text, screens.s title_hi)

# the logo: the arcade cabinet's printed logo as dot art (tools/logo-render.js -> tools/logo.json), in the arcade's
# colours where the Famicom has them: the ink rim is the backdrop (black, like the night sky it sits on), a white rim,
# the candy letters in two pinks (the gloss over the top, the deep pink under it) and the "!" in yellow / orange with
# its googly eyes and pop lines; the sweat drop is a sprite (light blue: no background palette has it).
# (こあ 2026-12-12「タイトルロゴをアーケードに寄せられますか」)
LOGO = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'logo.json')))
LOGO_COL = {'k': 0x0F, 'w': 0x30, 'g': 0x35, 'p': 0x26, 'y': 0x37, 'o': 0x27, 'l': 0x27}
LOGO_DY = 4               # the logo's place: 4 dots lower than drawn (logo.json is drawn with its middle at y 44)

# sprites over the logo: palette 0 the "!" where its 16x16 block is the letters' (pink), 1 the sweat drop, 2 the
# letters where the block is the "!"'s
TITLE_SPAL = [0x0F, 0x37, 0x27, 0x30, 0x0F, 0x21, 0x30, 0x31, 0x0F, 0x35, 0x26, 0x30, 0x0F, 0x0F, 0x0F, 0x0F]
SPR_IDX = [{'y': 1, 'o': 2, 'l': 2}, {'b': 1, 'h': 2}, {'g': 1, 'p': 2}]

def logo_plan(ja):
    """the logo's pixels on the screen, the 16x16 blocks' palettes (0 where its letters are pink, 1 where the "!" is)
    and the pixels that become sprites: the drop, and the "!" / letter pixels in a block of the other palette"""
    L = LOGO['ja' if ja else 'en']
    px = {}
    for j, row in enumerate(L['rows']):
        for i, ch in enumerate(row):
            if ch != '.': px[(L['x'] + i, L['y'] + LOGO_DY + j)] = ch
    seen = {q for q, ch in px.items() if ch in 'bh'}     # the drop and its gloss
    cnt = {}
    for (x, y), ch in px.items():
        if (x, y) in seen: continue
        k = 0 if ch in 'gp' else 1 if ch in 'yol' else None
        if k is not None: cnt.setdefault((x // 16, y // 16), [0, 0])[k] += 1
    attr = {b: (0 if c[0] >= c[1] else 1) for b, c in cnt.items()}
    spr = {}          # (x, y) -> (sprite palette, colour index)
    for (x, y), ch in px.items():
        if (x, y) in seen: spr[(x, y)] = (1, SPR_IDX[1][ch]); continue
        b = attr.get((x // 16, y // 16))
        if b == 0 and ch in 'yol': spr[(x, y)] = (0, SPR_IDX[0][ch])
        if b == 1 and ch in 'gp': spr[(x, y)] = (2, SPR_IDX[2][ch])
    # 8x16 sprites: take the top-left pixel not yet covered, put a sprite there (its column snapped left so it covers
    # the most), until every sprite pixel is covered
    cells = []
    for pal in (0, 1, 2):
        left = {q for q, v in spr.items() if v[0] == pal}
        while left:
            y0 = min(y for (x, y) in left); row = [x for (x, y) in left if y == y0]; x1 = min(row)
            # the left edge that covers the most of what is left
            best = max(range(x1 - 7, x1 + 1), key=lambda x0: (sum(1 for (x, y) in left if x0 <= x < x0 + 8 and y0 <= y < y0 + 16), x0))
            t = [[0] * 8 for _ in range(16)]
            for (x, y) in list(left):
                if best <= x < best + 8 and y0 <= y < y0 + 16: t[y - y0][x - best] = spr[(x, y)][1]; left.discard((x, y))
            cells.append((best, y0, pal, t))
    lines = [0] * 240
    for (x, y, pal, t) in cells:
        for yy in range(y, y + 16): lines[yy] += 1
    assert max(lines) <= 8, 'title logo: %d sprites on a line' % max(lines)
    return px, attr, spr, cells

def logo(p, ja):
    px, attr, spr, cells = logo_plan(ja)
    for (x, y), ch in px.items():
        p.px(x, y, rgb(0x0F) if (x, y) in spr else rgb(LOGO_COL[ch]))
    return attr, cells

def sprite_bank():
    """the title logo's sprites, both languages in one 1 KB bank: (bank bytes, {ja: [(y, tile, attr, x)]})"""
    from bgart import tile_bytes
    data = bytearray(1024); tiles = {}; oam = {}
    for ja in (1, 0):
        out = []
        for (x, y, pal, t) in logo_plan(ja)[3]:
            key = tuple(tuple(r) for r in t)
            if key not in tiles:
                k = len(tiles); assert k < 32, 'title sprites: bank full'
                tiles[key] = k
                data[k * 32:k * 32 + 16] = tile_bytes([list(r) for r in t[:8]]); data[k * 32 + 16:k * 32 + 32] = tile_bytes([list(r) for r in t[8:]])
            out.append((y - 1, tiles[key] * 2 + 1, pal, x))      # 8x16 sprites from $1000 (odd numbers): R4
        oam[ja] = out
    return bytes(data), oam

STAR_MOVE = {9: (-2, -2), 21: (-2, -2), 24: (-2, -2)}
def title_stars(p):
    # story.stars(n=60, ymax=232), a few nudged a dot or two (STAR_MOVE) so they land in a tile another star already uses
    for i in range(60):
        dx, dy = STAR_MOVE.get(i, (0, 0))
        x = (i * 97 + 13) % 256 + dx; y = 8 + (i * 61 + 7) % 224 + dy
        p.px(x, y, '3' if i % 3 else '5')

def title_screen(ja):
    S = Screen('title_' + ('ja' if ja else 'en'), TITLE_PALS, split_row=TITLE_SPLIT, font=True, nk=4, kshift=3)
    S.base = []
    for k in range(4):
        kf, bob = k >> 1, k & 1
        p = Pic('0'); title_stars(p)
        # the moon behind the logo, as low as the split allows (its last line, 103, is the IRQ's: keep it dark)
        p.disc(128, 64, 38, rgb(0x30))
        for (x, y, r) in ((108, 93, 4), (146, 92, 4), (134, 99, 2), (121, 98, 2)): p.disc(x, y, r, rgb(0x37))
        lattr, _ = logo(p, ja)
        p.text('DANGO COLLECTOR', 129, 85, rgb(0x0F), 1, 'c'); p.text('DANGO COLLECTOR', 128, 84, rgb(0x27), 1, 'c')
        # the language switch (SELECT > ENGLISH / JAPANESE, こあ 2026-12-11) is written by the ROM in the font (screens.s
        # title_hi): the lower halves of both languages are then the same picture and share their CHR banks
        # Pyon's hands go up and down with Kurobane's blink (kf, the arcade's (t >> 4) & 1)
        p.spr('py_cheer1' if kf else 'py_cheer', 72, 120, 2)
        p.spr('tg_idle%d' % kf, 160, 104, 2, flip=True, remap=KURO)
        for i in range(5): p.spr('dango_p', 106 + i * 11, 148 + ((i + bob) % 2))
        S.base.append(p.c)
    # the font rows: PUSH START, the best scores, the copyright (written by the ROM): palette 1
    for r in list(TITLE_ROWS.values()) + [TITLE_SEL + 1]:
        for bx in range(16): S.attr_force[(bx, r // 2)] = 1
    S.blank = [(r, 0, 32, 1) for r in list(TITLE_ROWS.values()) + [TITLE_SEL]]
    # the logo's blocks: 0 where the letters are, 1 where the "!" is; the sprites (build-chr.py fills sprites in)
    S.attr_force.update(lattr)
    S.attr_force[(10, 8)] = 3          # Kurobane's fan: the dango palette's green
    S.spr_pal = TITLE_SPAL
    return S

# (the stage intros: tools/card.py)

# THE END (EASY, after its one round): the moon, Pyon cheering, THANK YOU FOR PLAYING!, the score (ROM, font)
END_PALS = [[0x0F, 0x30, 0x27, 0x37], [0x0F, 0x10, 0x30, 0x28], [0x0F, 0x26, 0x30, 0x16], [0x0F, 0x2C, 0x30, 0x2C]]
END_SCORE_ROW = 26
def end_screen():
    S = Screen('theend', END_PALS, font=True, nk=2, kshift=4)
    S.base = []
    for k in range(2):
        p = Pic('0'); stars(p, n=60, ymax=232, cols=('3', '5'))
        p.spr('moon', 96, 24, 4)
        p.spr('py_cheer' if k else 'py_stand', 112, 96, 2)
        w = 7 * 16 + 24; x0 = 128 - w // 2; y0 = 140
        p.rect(x0, y0, w, 1, 'm'); p.rect(x0, y0 + 25, w, 1, 'm'); p.rect(x0, y0, 1, 26, 'm'); p.rect(x0 + w - 1, y0, 1, 26, 'm')
        p.text('THE END', 128, y0 + 6, 'm', 2, 'c')
        p.text('THANK YOU FOR PLAYING!', 128, 192, 'x', 1, 'c')
        S.base.append(p.c)
    for bx in range(16): S.attr_force[(bx, 12)] = 3; S.attr_force[(bx, END_SCORE_ROW // 2)] = 1
    S.blank = [(END_SCORE_ROW, 0, 32, 1)]
    return S
