#!/usr/bin/env python3
"""BIT8YTE (lab/chipstudio) — the mark and the icon, drawn like the BITBOX mark (tools/bitbox-logo.py) so the music tool
reads as part of the BITBOX family: こあ 2026-12-14「BitBOXのロゴに似せたもの＋アイコンの構成がいいです」.
A white pill with a dark rim, an emblem at the left and BiT8YTE in Tilt Warp (the BITBOX letters: B i T E come from that
script, 8 and Y are added here from the same font, SIL Open Font License 1.1). The small i keeps BITBOX's pink dot.
Usage: python3 tools/bit8yte-logo.py [--sheet DIR]   (writes lab/chipstudio/logo.svg and icon.svg; --sheet: the variants)"""
import os, sys, importlib.util
HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location('bblogo', os.path.join(HERE, 'bitbox-logo.py')); B = importlib.util.module_from_spec(spec); spec.loader.exec_module(B)
B.GLYPHS['8'] = (560, "M281 15Q281 15 281 15Q281 15 281 15Q208 15 150 -11.5Q92 -38 58.5 -86Q25 -134 25 -198Q25 -251 47.5 -290Q70 -329 109 -353Q76 -376 57.5 -410Q39 -444 39 -490Q39 -550 70.5 -596Q102 -642 157 -668.5Q212 -695 281 -695Q350 -695 404.5 -668.5Q459 -642 490 -596Q521 -550 521 -490Q521 -444 502.5 -410Q484 -376 452 -353Q490 -329 512.5 -290Q535 -251 535 -198Q535 -134 501.5 -86Q468 -38 411 -11.5Q354 15 281 15ZM281 -417Q281 -417 281 -417Q281 -417 281 -417Q313 -417 332 -435Q351 -453 351 -481Q351 -508 332 -525Q313 -542 281 -542Q249 -542 229 -525Q209 -508 209 -481Q209 -453 229.5 -435Q250 -417 281 -417ZM281 -138Q281 -138 281 -138Q281 -138 281 -138Q316 -138 339 -159Q362 -180 362 -212Q362 -246 339 -266.5Q316 -287 281 -287Q246 -287 222 -266.5Q198 -246 198 -212Q198 -180 222 -159Q246 -138 281 -138Z")
B.GLYPHS['Y'] = (599, "M212 0Q212 -61 212 -123Q212 -185 212 -246Q159 -353 104 -463Q49 -573 -4 -680Q42 -680 89 -680Q136 -680 182 -680Q211 -619 241.5 -557.5Q272 -496 301 -435Q330 -496 360 -557.5Q390 -619 419 -680Q465 -680 511 -680Q557 -680 603 -680Q550 -573 495 -463Q440 -353 387 -246Q387 -185 387 -123Q387 -61 387 0Q344 0 300 0Q256 0 212 0Z")
WORD = 'BiT8YTE'
# pairs the optical spacing of bitbox-logo.py's gap() leaves loose (in caps): the 8's round side against the Y, whose
# arms meet high and leave the low left open, read wider than measured (こあ 2026-12-14「8とYの間が空いてる？」)
KERN = {'8Y': -0.075, 'T8': -0.02}
_gap = B.gap
B.gap = lambda a, b, sx=1.0: _gap(a, b, sx) + KERN.get(a + b, 0)
INK, CREAM, YEL, PNK, BLU, BIT = B.INK, B.WHITE, B.YEL, B.PNK, B.BLU, B.BIT

# ---- emblems, each in BITBOX's cube box (24 × 26) -------------------------------------------------------------------
def wave_cube(x, y, h):
    """the BITBOX cube with a square wave running round its two side faces: the box that sounds"""
    s = h / 26
    L = lambda u, v: (1.6 + 10.4 * u, 7 + 6 * u + v)
    R = lambda u, v: (12 + 10.4 * u, 13 - 6 * u + v)
    def wave(F, us, lo, hi, start):
        pts = []; v = start
        for i, u in enumerate(us):
            pts.append(F(u, v))
            if i < len(us) - 1: v = hi if v == lo else lo; pts.append(F(u, v))
        return 'M' + ' '.join(f'{a:.2f} {b:.2f}' for a, b in pts)
    lw = wave(L, [0.1, 0.35, 0.6, 0.85, 1.0], 4.2, 8.2, 8.2)
    rw = wave(R, [0.0, 0.25, 0.5, 0.75, 0.9], 4.2, 8.2, 4.2 if True else 8.2)
    return (f'<g transform="translate({x:.2f} {y:.2f}) scale({s:.4f})"><path d="M12 1 22.4 7 12 13 1.6 7z" fill="{YEL}"/>'
            f'<path d="M1.6 7 12 13v12L1.6 19z" fill="{PNK}"/><path d="M22.4 7 12 13v12l10.4-6z" fill="{BLU}"/>'
            f'<path d="M12 4.6 14 5.8 12 7 10 5.8z" fill="{BIT}"/>'
            f'<path d="{lw}" fill="none" stroke="{CREAM}" stroke-width="1.6" stroke-linejoin="miter" stroke-linecap="butt"/>'
            f'<path d="{rw}" fill="none" stroke="{CREAM}" stroke-width="1.6" stroke-linejoin="miter" stroke-linecap="butt"/></g>')

def chip(x, y, h):
    """a sound chip drawn like the cube: a flat isometric IC (yellow top with the pink notch, side faces in pink and blue)
    with ink legs down both sides"""
    s = h / 26; t = 5.2; lift = 3.6   # body thickness; the drawing is raised so the body, not the legs, centres on the letters
    top = 'M12 6 22.4 12 12 18 1.6 12z'
    lf = f'M1.6 12 12 18v{t}L1.6 {12 + t}z'; rf = f'M22.4 12 12 18v{t}l10.4-6z'
    legs = ''
    for k in range(4):
        u = 0.16 + k * 0.23
        ax, ay = 1.6 + 10.4 * u, 12 + 6 * u + t; legs += f'<path d="M{ax - .9:.2f} {ay - .5:.2f}h1.8v5h-1.8z" fill="{INK}"/>'
        bx, by = 12 + 10.4 * u, 18 - 6 * u + t; legs += f'<path d="M{bx - .9:.2f} {by - .5:.2f}h1.8v5h-1.8z" fill="{INK}"/>'
    notch = f'<ellipse cx="6.4" cy="12" rx="1.7" ry="1" fill="{PNK}"/>'
    lite = f'<path d="M12 9.2 16.4 11.8 12 14.4 7.6 11.8z" fill="{BIT}" opacity=".85"/>'
    return (f'<g transform="translate({x:.2f} {y - lift * s:.2f}) scale({s:.4f})">{legs}<path d="{top}" fill="{YEL}"/><path d="{lf}" fill="{PNK}"/>'
            f'<path d="{rf}" fill="{BLU}"/>{notch}{lite}</g>')

def notes(x, y, h):
    """three notes of a piano roll, stacked like the cube's three faces: yellow, pink, blue"""
    s = h / 26
    bars = [(1, 3, 13, YEL), (7, 10.5, 16, PNK), (4, 18, 19, BLU)]
    out = ''.join(f'<rect x="{bx}" y="{by}" width="{bw}" height="6" rx="1.6" fill="{c}"/><rect x="{bx + 1.2}" y="{by + 1}" width="{bw * .35:.1f}" height="1.4" rx=".7" fill="#fff" opacity=".55"/>' for bx, by, bw, c in bars)
    return f'<g transform="translate({x:.2f} {y:.2f}) scale({s:.4f})">{out}</g>'

EMBLEMS = {'wave': wave_cube, 'chip': chip, 'notes': notes}

def mark(emblem, C=40, m=1):
    """the pill: emblem + BiT8YTE, cap height C (as BITBOX's badge())"""
    s = 0.19 * C; ch = 1.56 * C; cw = ch * B.CUBE_W; gp = 0.5 * C; padl, padr, Hc = 1.4, 1.5, 2.9
    _, tw = B.caps(WORD, 0, 0, C)
    W = (padl + padr) * C + cw + gp + tw; H = Hc * C; cy = m + H / 2
    pill = f'<rect x="{m + s / 2:.2f}" y="{m + s / 2:.2f}" width="{W - s:.2f}" height="{H - s:.2f}" rx="{(H - s) / 2:.2f}" fill="{CREAM}" stroke="{INK}" stroke-width="{s:.2f}"/>'
    cx0 = m + padl * C
    t, _ = B.caps(WORD, cx0 + cw + gp, cy + C / 2, C)
    body = pill + EMBLEMS[emblem](cx0, cy - ch / 2 - 0.03 * C, ch) + t
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W + 2 * m:.0f} {H + 2 * m:.0f}" width="{W + 2 * m:.0f}" height="{H + 2 * m:.0f}"><title>BIT8YTE</title>{body}</svg>\n'

BG = ('#a03acb', '#320e4c')   # the icon's tile: a purple (こあ 2026-12-14「紫系がいいかも」), redder than BITBOX ARCADE's violet

def icon(emblem, word=True):
    """the icon like BITBOX ARCADE's: the emblem big over a small white pill with the word (word=False: the emblem alone,
    for the 16–32 px favicon where the letters cannot be read)"""
    p = 'b8-'
    if word:   # こあ 2026-12-14「もっとアイコンとロゴを大きく」「文字の部分が上擦ってる、バランスよく」: the chip and the pill as one
        # group, its middle a little above the tile's (BIT8YTE is for a computer, so the top page's phone badge never sits there)
        eh = 42; s_ = eh / 26; top, legs = 2.4 * s_, 24.4 * s_; H_ = 2.2 * 10.6; gap_ = 3
        ey = 47 - (top + legs + gap_ + H_) / 2; py = ey + legs + gap_
    else: eh, ey = 80, 10
    ew = eh * B.CUBE_W; ex = 48 - ew / 2
    glow = (f'<radialGradient id="{p}gl"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>'
            f'<circle cx="48" cy="{ey + eh / 2:.1f}" r="{eh * 0.85:.1f}" fill="url(#{p}gl)"/>')
    import re
    sh = re.sub(r'fill="#[0-9a-f]{6}"', 'fill="#000"', EMBLEMS[emblem](ex, ey, eh)).replace(f'stroke="{CREAM}"', 'stroke="#000"')
    inner = glow + f'<g opacity=".28" transform="translate(0 2.2)">{sh}</g>' + EMBLEMS[emblem](ex, ey, eh)
    if word:
        C = 10.6; s = 2; padx = 0.72 * C; H = 2.2 * C
        _, tw = B.caps(WORD, 0, 0, C, loose=0.05); W = tw + 2 * padx; x = (96 - W) / 2
        inner += (f'<rect x="{x:.2f}" y="{py + 1.6:.2f}" width="{W:.2f}" height="{H:.2f}" rx="{H / 2:.2f}" fill="#000" fill-opacity=".3"/>'
                  f'<rect x="{x + s / 2:.2f}" y="{py + s / 2:.2f}" width="{W - s:.2f}" height="{H - s:.2f}" rx="{(H - s) / 2:.2f}" fill="{CREAM}" stroke="{INK}" stroke-width="{s:.2f}"/>')
        t, _ = B.caps(WORD, x + padx, py + H / 2 + C / 2, C, loose=0.05); inner += t
    return B.icon(p, BG[0], BG[1], inner)

if __name__ == '__main__':
    if len(sys.argv) > 2 and sys.argv[1] == '--sheet':
        d = sys.argv[2]; os.makedirs(d, exist_ok=True)
        for e in EMBLEMS:
            open(f'{d}/mark-{e}.svg', 'w').write(mark(e)); open(f'{d}/icon-{e}.svg', 'w').write(icon(e)); open(f'{d}/fav-{e}.svg', 'w').write(icon(e, False))
        sys.exit()
    E = sys.argv[1] if len(sys.argv) > 1 else 'chip'   # こあ 2026-12-14「B案がいい」
    open(os.path.join(HERE, '..', 'lab/chipstudio/logo.svg'), 'w').write(mark(E))
    open(os.path.join(HERE, '..', 'lab/chipstudio/icon.svg'), 'w').write(icon(E, False))
    open(os.path.join(HERE, '..', 'lab/chipstudio/icon-tile.svg'), 'w').write(icon(E))   # the app icon with the word (the top page's, when it is listed)
