"""BORROWED TIME — the small things on the walls, drawn at full density (こあ2 2026-12-14 "赤い貼り紙とか、ディテールの
甘い小物類だけ書き込み"): posters, notices, the vent fan, the alley door and its caged bulb, the plywood boards.

Paper is never a flat rectangle: it sags and curls, the glue gives at a corner, tape and staples hold it, the rain
has run the ink and stained it, the wall shows through a tear, and it throws a thin shadow on the brick. Print is
drawn as tiny glyph rows (no real lettering below 8px — the style doc §7), pictures as two-tone blocks.
Light from the upper left, as everywhere.
"""
import numpy as np
from kit import hx, mix


def _sh(c, m, k):
    c.shade(m, k)


def paper(c, x, y, w, h, base, rng, curl=1, tear=0.0, tape=True):
    """a sheet glued to the wall; returns the mask of the sheet. curl: 1 top-right corner peeled, 0 none"""
    x, y = int(x), int(y)
    m = (c.xx >= x) & (c.xx < x + w) & (c.yy >= y) & (c.yy < y + h)
    # a ragged bottom edge (torn) and a nibbled side
    if tear:
        for xx in range(x, x + w):
            cut = int(max(0, rng.normal(0, 1.2) + tear * (1 + np.sin(xx * 1.7))))
            m &= ~((c.xx == xx) & (c.yy >= y + h - cut))
    if curl:
        k = 4
        m &= ~((c.xx - (x + w - k)) + (y + k - c.yy) > k)            # the peeled corner is gone from the face...
    # its shadow on the wall (1px right and below), then the paper
    sh = np.roll(np.roll(m, 1, 1), 1, 0) & ~m
    _sh(c, sh, .5)
    lo, hi, dk = mix(base, '#000000', .18), mix(base, '#ffffff', .18), mix(base, '#000000', .38)
    c.mask(m, base)
    c.mask(m & (c.yy < y + 2), hi)                                    # the top catches the light
    c.mask(m & (c.yy > y + h - 3) & ((c.xx + c.yy) % 2 == 0), lo)     # sagging, damp at the foot
    c.mask(m & (c.xx == x + w - 1), lo)
    # grime and foxing
    for _ in range(max(2, w * h // 14)):
        px, py = int(rng.integers(x, x + w)), int(rng.integers(y, y + h))
        if 0 <= py < c.h and 0 <= px < c.w and m[py, px]:
            c.px(px, py, lo if rng.random() < .7 else dk)
    # a rain run down from the top
    rx = int(rng.integers(x + 1, x + w - 1))
    for k in range(int(rng.integers(3, h - 2))):
        if 0 <= y + k < c.h and 0 <= rx < c.w and m[y + k, rx]:
            c.px(rx, y + k, lo)
    if curl:                                                          # ...and stands off it, its back showing
        k = 4
        for i in range(k):
            for j in range(k - i):
                c.px(x + w - k + i + j, y + i, mix(base, '#ffffff', .32) if j < k - i - 1 else dk)
        c.px(x + w - 1, y + k, dk)
    if tape:
        c.rect(x - 1, y - 1, 3, 2, '#b8b098'); c.px(x - 1, y - 1, '#d8d0b8')
        c.px(x + w - 2, y + h - 2, '#8a8a92'); c.px(x + 1, y + h - 2, '#8a8a92')   # staples
    return m


def glyphs(c, x, y, w, col, rng, rows=1, gap=2):
    """a printed line: little word blocks with spaces between"""
    for r in range(rows):
        xx = x
        while xx < x + w - 1:
            L = int(rng.integers(2, 5))
            L = min(L, x + w - xx)
            c.rect(xx, y + r * gap, L, 1, col)
            xx += L + 1


def poster(c, x, y, kind, rng):
    """kind 0 WANTED with a mugshot, 1 a red fight bill (two boxers squaring up), 2 a torn layer of old bills,
    3 a MISSING notice with a cat"""
    if kind == 0:
        m = paper(c, x, y, 14, 18, '#cdbd9a', rng, curl=1)
        c.rect(x + 1, y + 1, 12, 3, '#3a221c'); glyphs(c, x + 2, y + 2, 10, '#cdbd9a', rng)          # WANTED band
        c.rect(x + 3, y + 5, 8, 8, '#8a7a62')                                                       # the mugshot
        c.rect(x + 4, y + 5, 6, 2, '#2a1e1a'); c.rect(x + 3, y + 7, 8, 1, '#2a1e1a')                # fedora
        c.rect(x + 5, y + 8, 4, 3, '#b49a7a'); c.px(x + 6, y + 9, '#2a1e1a'); c.px(x + 8, y + 9, '#2a1e1a')
        c.rect(x + 4, y + 11, 6, 2, '#4a3a32')                                                      # collar
        c.rect(x + 2, y + 14, 10, 1, '#7a2a22'); glyphs(c, x + 2, y + 16, 10, '#6a5a4a', rng)       # $ REWARD
        c.px(x + 3, y + 14, '#3a1a14'); c.px(x + 4, y + 14, '#3a1a14')
    elif kind == 1:
        m = paper(c, x, y, 13, 19, '#b4402e', rng, curl=1, tear=0.8)
        c.rect(x + 1, y + 1, 11, 4, '#ecd4a0'); glyphs(c, x + 2, y + 2, 9, '#7a1a14', rng, rows=2, gap=1)  # FIGHT NIGHT
        # two boxers, black on the red: heads, gloves up
        for bx, d in ((x + 3, 1), (x + 9, -1)):
            c.rect(bx - 1, y + 9, 3, 5, '#1e1414'); c.rect(bx - 1, y + 7, 2, 2, '#1e1414')
            c.rect(bx + d, y + 9, 2, 2, '#e8c050' if d > 0 else '#ecd4a0')
            c.rect(bx - 1, y + 14, 1, 2, '#1e1414'); c.rect(bx + 1, y + 14, 1, 2, '#1e1414')
        c.rect(x + 1, y + 16, 11, 2, '#ecd4a0'); glyphs(c, x + 2, y + 16, 9, '#5a1a14', rng)
        c.px(x + 6, y + 6, '#ffd060')                                                               # the star between them
    elif kind == 2:
        # layers: the bottom of an old bill, a newer one torn across it, the wall showing through the rip
        paper(c, x, y + 6, 13, 12, '#9a8a70', rng, curl=0, tape=False)
        glyphs(c, x + 2, y + 9, 9, '#5a4a3a', rng, rows=3)
        top = paper(c, x + 1, y, 12, 10, '#c8b48a', rng, curl=1, tear=2.0)
        c.rect(x + 2, y + 1, 10, 2, '#2a3a5a'); glyphs(c, x + 3, y + 4, 8, '#5a4a3a', rng, rows=2)
        for k in range(4):
            c.px(x + 3 + k * 2, y + 9 + (k % 2), '#6a5a4a')                                         # the torn fibres
    else:
        paper(c, x, y, 13, 16, '#e0dccc', rng, curl=0)
        c.rect(x + 1, y + 1, 11, 2, '#2a2a2e'); glyphs(c, x + 2, y + 1, 9, '#e0dccc', rng)          # MISSING
        # the cat: ears, a round head, whiskers, on a grey photo
        c.rect(x + 3, y + 4, 7, 6, '#8a8a90')
        c.px(x + 4, y + 5, '#2a2428'); c.px(x + 8, y + 5, '#2a2428')
        c.rect(x + 4, y + 6, 5, 3, '#2a2428'); c.px(x + 5, y + 7, '#e8d040'); c.px(x + 7, y + 7, '#e8d040')
        glyphs(c, x + 2, y + 11, 9, '#6a6670', rng, rows=2)
        for k in range(4):                                                                          # tear-off phone tabs
            c.rect(x + 1 + k * 3, y + 15, 2, 3, '#e0dccc'); c.px(x + 1 + k * 3, y + 16, '#6a6670')
        c.rect(x + 7, y + 15, 2, 3, '#4a3a3a')                                                      # one taken


def notice(c, x, y, w, h, rng, head='#9a2a2a', base='#c8bc9c', wired=False):
    """an official notice: a red DANGER/KEEP OUT header with a hazard mark, print, rust from its fixings"""
    m = paper(c, x, y, w, h, base, rng, curl=0 if wired else 1, tape=not wired)
    c.rect(x + 1, y + 1, w - 2, 3, head); c.rect(x + 1, y + 1, w - 2, 1, mix(head, '#ffffff', .25))
    c.px(x + 2, y + 2, '#f0e0a0'); c.px(x + 3, y + 2, '#f0e0a0')                                   # the hazard mark
    glyphs(c, x + 5, y + 2, w - 7, mix(base, '#ffffff', .5), rng)
    glyphs(c, x + 2, y + 6, w - 4, '#5a4a3a', rng, rows=max(1, (h - 8) // 2))
    if wired:                                                                                       # wired to the mesh
        for (wx, wy) in ((x + 1, y), (x + w - 2, y), (x + 1, y + h - 1), (x + w - 2, y + h - 1)):
            c.px(wx, wy, '#c8c0c8'); c.px(wx, wy + 1, '#5a5060')
        for k in range(3):
            c.px(x + 1, y + 2 + k, '#7a4a2e'); c.px(x + w - 2, y + 2 + k, '#7a4a2e')               # rust runs
    return m


def vent(c, cx, cy, r=9):
    """a round wall ventilator: a heavy rim with four bolts, the fan blades behind a grille, soot round it"""
    soot = c.ell(cx + 1, cy + 3, r + 3, r + 4) & ~c.ell(cx, cy, r + 1, r + 1)
    c.shade(soot & ((c.xx + c.yy) % 2 == 0), .35)
    c.mask(c.ell(cx, cy, r, r), '#1a1418')
    c.mask(c.ell(cx, cy, r - 1, r - 1), '#3a3a42')
    c.mask(c.ell(cx - .6, cy - .6, r - 1, r - 1) & ~c.ell(cx + .6, cy + .6, r - 1.6, r - 1.6), '#6a6a76')   # lit rim
    c.mask(c.ell(cx, cy, r - 2.5, r - 2.5), '#0e0a0e')
    for k in range(5):                                                                              # the blades, dimly
        a = k * 1.2566 + .3
        c.mask(c.poly([(cx, cy), (cx + np.cos(a) * (r - 3), cy + np.sin(a) * (r - 3)),
                       (cx + np.cos(a + .6) * (r - 3.5), cy + np.sin(a + .6) * (r - 3.5))]), '#2a2a32')
    for g in range(-int(r) + 3, int(r) - 2, 2):                                                     # the grille bars
        m = c.ell(cx, cy, r - 2.5, r - 2.5) & (c.yy == cy + g)
        c.mask(m, '#4a4a54')
    c.mask(c.ell(cx, cy, 1.5, 1.5), '#6a6a76')
    for (bx, by) in ((cx - r + 1, cy), (cx + r - 2, cy), (cx, cy - r + 1), (cx, cy + r - 2)):
        c.px(bx, by, '#9a9aa8')
    for k in range(5):                                                                              # a rust run from the lowest bolt
        c.px(cx, cy + r + k, '#5a3020' if k % 2 else '#7a4a2e')


def steel_door(c, x, y, w=26, h=54, rng=None):
    """an alley door: a steel slab with a frame, rivets, a kick plate, a padlocked hasp, scuffs and a sticker"""
    c.rect(x, y, w, h, '#120a10')
    c.rect(x + 2, y + 2, w - 4, h - 2, '#3a3a44')
    c.rect(x + 2, y + 2, w - 4, 1, '#5a5a66'); c.rect(x + 2, y + 2, 1, h - 2, '#4a4a56')
    c.rect(x + w - 3, y + 2, 1, h - 2, '#26262e')
    for yy in (y + 12, y + 30):                                                                     # pressed panels
        c.rect(x + 5, yy, w - 10, 12, '#34343e'); c.rect(x + 5, yy, w - 10, 1, '#26262e'); c.rect(x + 5, yy + 11, w - 10, 1, '#4e4e5a')
        c.rect(x + 5, yy, 1, 12, '#26262e'); c.rect(x + w - 6, yy, 1, 12, '#4e4e5a')
    for yy in range(y + 5, y + h - 2, 7):                                                           # rivets down both stiles
        c.px(x + 3, yy, '#6a6a78'); c.px(x + w - 4, yy, '#6a6a78')
    c.rect(x + 3, y + h - 9, w - 6, 7, '#4a4a54'); c.rect(x + 3, y + h - 9, w - 6, 1, '#6a6a76')    # kick plate, scuffed
    for k in range(6):
        c.px(x + 5 + k * 3, y + h - 6 + (k % 2), '#2a2a32')
    c.rect(x + w - 9, y + 26, 5, 3, '#2a2a30'); c.rect(x + w - 8, y + 29, 3, 3, '#c8a040'); c.px(x + w - 8, y + 29, '#f0d070')   # hasp + padlock
    c.rect(x + 6, y + 6, 6, 4, '#c8c0a8'); c.rect(x + 6, y + 6, 6, 1, '#9a2a2a'); c.px(x + 7, y + 8, '#3a3a3a')   # a sticker
    for k in range(4):                                                                              # rust bleeding from the foot
        c.px(x + 6 + k * 4, y + h - 10 - (k % 2), '#6a3a24')


def caged_bulb(c, cx, y):
    """the bulb over the alley door: a tin shade, a wire cage, the hot filament, a moth"""
    c.rect(cx - 5, y, 10, 2, '#1a1418'); c.rect(cx - 5, y, 10, 1, '#5a5060')                        # the shade
    c.rect(cx - 3, y + 2, 6, 4, '#fff0b0'); c.rect(cx - 2, y + 3, 4, 2, '#ffffff')
    for xx in (cx - 3, cx, cx + 2):                                                                 # cage wires
        c.rect(xx, y + 2, 1, 4, '#2a2228')
    c.rect(cx - 3, y + 6, 6, 1, '#2a2228')
    c.px(cx + 5, y + 3, '#c8b8a0'); c.px(cx + 6, y + 2, '#8a7a6a')                                  # a moth
    c.rect(cx, y - 6, 1, 6, '#2a2228')                                                              # the conduit up the wall


def boards(c, x, y, w, h, rng):
    """plywood over a shopfront: sheets with grain and knots, nail rows, a split, water staining at the foot"""
    c.rect(x, y, w, h, '#6a5034')
    for xx in range(x, x + w, 16):
        c.rect(xx, y, 1, h, '#3e2c1c'); c.rect(xx + 1, y, 1, h, '#8a6a44')                          # sheet joints
        for yy in range(y + 3, y + h, 6):
            c.px(xx + 2, yy, '#c8c0b8'); c.px(xx + 14, yy, '#c8c0b8')                               # nails
    for _ in range(w * h // 9):                                                                     # grain streaks
        gx, gy = int(rng.integers(x, x + w)), int(rng.integers(y, y + h))
        L = int(rng.integers(2, 6))
        c.rect(gx, gy, 1, L, '#5a4228' if rng.random() < .6 else '#7a5c3a')
    for _ in range(max(2, w // 30)):                                                                # knots
        kx, ky = int(rng.integers(x + 3, x + w - 3)), int(rng.integers(y + 4, y + h - 6))
        c.mask(c.ell(kx, ky, 1.6, 2.2), '#3e2c1c'); c.px(kx - 1, ky - 1, '#8a6a44')
    sx = int(rng.integers(x + 20, x + w - 20))                                                      # a split in one sheet
    c.line([(sx, y + 4), (sx + 1, y + 14), (sx - 1, y + 22)], '#2a1c12')
    for xx in range(x, x + w):                                                                      # damp at the foot
        d = int(rng.integers(3, 8))
        c.shade((c.xx == xx) & (c.yy >= y + h - d) & (c.yy < y + h), .25)


def spray(c, s, x, y, size, col, rng, anchor='la'):
    """sprayed lettering: a darker overspray halo, the paint, a hot centre line, and drips running from the strokes"""
    m = c.text(s, x, y, size, col, anchor=anchor)
    g = m.copy()
    g[1:] |= m[:-1]; g[:-1] |= m[1:]; g[:, 1:] |= m[:, :-1]; g[:, :-1] |= m[:, 1:]
    c.mask(g & ~m & ((c.xx + c.yy) % 2 == 0), mix(col, '#000000', .55))          # overspray, dithered
    c.mask(m, col)
    top = m & ~np.roll(m, 1, 0)
    c.mask(top, mix(col, '#ffffff', .35))                                           # wet sheen on the top of each stroke
    bot = m & ~np.roll(m, -1, 0)
    ys, xs = np.nonzero(bot)
    for i in rng.choice(len(ys), max(1, len(ys) // 6), replace=False):
        L = int(rng.integers(2, 7))
        for k in range(1, L):
            if ys[i] + k < c.h:
                c.px(xs[i], ys[i] + k, col if k < L - 1 else mix(col, '#ffffff', .2))
    return m


def lamp_detail(a):
    """the street lamp: fluting up the post, bolts on the base, a peeling bill and a chain round it, rust"""
    def put(x, y, col):
        if 0 <= y < a.shape[0] and 0 <= x < a.shape[1] and a[y, x, 3]:
            a[y, x] = hx(col)
    for y in range(22, 64, 2):                                                     # fluting
        put(13, y, '#5a5468')
    for (x, y) in ((10, 70), (17, 70), (10, 75), (17, 75)):
        put(x, y, '#8a8498')                                                        # base bolts
    for y in range(48, 56):                                                         # a bill pasted round the post
        for x in range(12, 16):
            put(x, y, '#c8b898' if y > 48 else '#9a2a2a')
    put(14, 51, '#5a4a3a'); put(13, 53, '#5a4a3a')
    for y in range(57, 66):                                                         # rust run from the collar
        if y % 2:
            put(15, y, '#6a3a24')
    for x in range(19, 26):                                                         # the lamp hood rim
        put(x, 14, '#6a6478')
