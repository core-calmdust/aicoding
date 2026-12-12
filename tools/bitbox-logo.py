#!/usr/bin/env python3
"""BITBOX — writes the BITBOX mark and the top-page icons from one drawing. Usage: python3 tools/bitbox-logo.py

The mark is the oval badge first printed on the BITBOX CONSOLE boxes (arcade/retro/, .cb-mk): a cream pill with a dark
outline holding the flat three-colour cube (yellow top, pink left, blue right, a light "bit" on the top) and BITBOX in
heavy black capitals. こあ 2026-12-12「BITBOXのアイコンとロゴ、こっちの方がしっくりくるので差し替えたい」 (it replaced the
chrome-gold wordmark of 12-11). Proportions are measured off こあ's screenshot of the box (cap height C = 1).
The capitals are the outlines of Inter Black (SIL Open Font License 1.1), kept here as paths so no font is needed.

Writes
  bitbox/logo.svg                        the mark (hall header, every cabinet's speaker panel and bezel, CONSOLE header)
  arcade/retro/images/console-word.svg   CONSOLE in the same capitals, flat cream, set beside the mark
  arcade/retro/images/bitbox-word.svg    BITBOX alone, flat cream (the small marks on the CONSOLE boxes and cartridges)
  images/icons/bitbox.svg                top-page icon, BITBOX ARCADE (violet)
  images/icons/retro.svg                 top-page icon, BITBOX CONSOLE (teal, a cartridge's gold edge connector)"""
import os, re
UPM_CAP = 1490   # Inter's cap height in font units
GLYPHS = {   # letter: (advance, outline in font units, y down, baseline 0)
    'B': (1368, "M96 0H798C1121 0 1320 -177 1320 -422C1320 -632 1166 -769 974 -776V-792C1147 -825 1262 -953 1262 -1118C1262 -1344 1082 -1490 742 -1490H96ZM500 -322V-638H696C818 -638 894 -579 894 -474C894 -375 825 -322 690 -322ZM500 -888V-1172H672C772 -1172 846 -1121 846 -1030C846 -938 772 -888 666 -888Z"),
    'I': (596, "M500 -1490H96V0H500Z"),
    'T': (1406, "M56 -1164H501V0H905V-1164H1350V-1490H56Z"),
    'O': (1588, "M794 20C1199 20 1518 -247 1518 -744C1518 -1242 1199 -1510 794 -1510C387 -1510 70 -1242 70 -744C70 -250 387 20 794 20ZM794 -332C594 -332 486 -477 486 -744C486 -1012 594 -1158 794 -1158C995 -1158 1102 -1012 1102 -744C1102 -477 995 -332 794 -332Z"),
    'X': (1610, "M46 0H516L687 -256C753 -355 775 -411 804 -467C834 -411 856 -355 919 -256L1081 0H1564L1038 -773L1506 -1490H1049L928 -1296C874 -1209 841 -1130 810 -1058C780 -1130 747 -1209 694 -1296L575 -1490H106L583 -762Z"),
    'C': (1531, "M788 20C1225 20 1446 -290 1466 -544H1056C1036 -417 946 -332 798 -332C600 -332 486 -471 486 -744C486 -1004 597 -1158 800 -1158C950 -1158 1038 -1073 1054 -946H1464C1427 -1306 1159 -1510 788 -1510C387 -1510 70 -1242 70 -744C70 -249 379 20 788 20Z"),
    'N': (1576, "M96 0H512V-544C512 -642 501 -806 489 -977C561 -810 616 -696 709 -544L1040 0H1480V-1490H1064V-944C1064 -834 1077 -652 1087 -500C1026 -668 966 -782 891 -905L536 -1490H96Z"),
    'S': (1364, "M702 18C1079 18 1306 -145 1306 -440C1306 -666 1169 -826 840 -896L718 -922C577 -952 518 -993 518 -1064C518 -1130 573 -1178 698 -1178C829 -1178 891 -1121 898 -1024H1286C1284 -1316 1059 -1510 698 -1510C344 -1510 96 -1319 96 -1036C96 -803 257 -672 520 -616L670 -584C835 -549 894 -507 894 -440C894 -366 825 -314 696 -314C540 -314 449 -387 442 -524H58C60 -150 313 18 702 18Z"),
    'L': (1158, "M96 0H1102V-326H500V-1490H96Z"),
    'E': (1255, "M96 0H1166V-326H500V-594H1114V-912H500V-1164H1170V-1490H96Z"),
}
INK, CREAM = '#1d140c', '#fff8ea'
YEL, PNK, BLU, BIT = '#ffd23f', '#ff3d6e', '#22b8e8', '#fff8dc'

# ---- spacing -------------------------------------------------------------------------------------------------------------
# こあ 2026-12-12「カーニングとかきちんと調整してより洗練して」: the letters are no longer set on their sidebearings plus one
# even track (that left I–T–B loose and O–X tight). Each pair is spaced optically instead: at every height the white between
# two neighbours is measured (the receding side of a letter counted only DEPTH caps in, so a T's arm or an X's crotch is
# room but not a hole), and the physical gap is chosen so gap + ALPHA × that white is the same for every pair. ALPHA < 1
# because the eye reads open, receding white as only part of a gap (the classic HH / OO / HO balance). The values were picked
# by eye against a sheet of variants, then fixed; the gap of two straight stems (H–I) comes out at STEM_GAP caps.
DEPTH, ALPHA, STEM_GAP = 0.2, 0.65, 0.27

def _flatten(d, steps=12):
    """an outline (M L H V C Q Z) as polygons"""
    toks = re.findall(r'[MLHVCQZmlhvcqz]|-?\d*\.?\d+', d); polys, cur, i, cmd, x, y, x0, y0 = [], [], 0, 'M', 0, 0, 0, 0
    def num():
        nonlocal i; i += 1; return float(toks[i - 1])
    while i < len(toks):
        if toks[i].isalpha(): cmd = toks[i]; i += 1
        C, rel = cmd.upper(), cmd.islower()
        if C == 'Z':
            cur and polys.append(cur); cur = []; x, y = x0, y0; continue
        if C == 'H': x = num() + (x if rel else 0); cur.append((x, y)); continue
        if C == 'V': y = num() + (y if rel else 0); cur.append((x, y)); continue
        pts = []
        for _ in range({'M': 1, 'L': 1, 'Q': 2, 'C': 3}[C]):
            a, b = num(), num(); pts.append((a + x, b + y) if rel else (a, b))
        if C == 'M':
            cur and polys.append(cur); cur = [pts[0]]; x0, y0 = pts[0]; cmd = 'l' if rel else 'L'
        elif C == 'L': cur.append(pts[0])
        else:
            P = [(x, y)] + pts; n = len(P) - 1
            for k in range(1, steps + 1):
                t = k / steps; Q = P[:]
                for r in range(n): Q = [(Q[j][0] + (Q[j + 1][0] - Q[j][0]) * t, Q[j][1] + (Q[j + 1][1] - Q[j][1]) * t) for j in range(len(Q) - 1)]
                cur.append(Q[0])
        x, y = cur[-1]
    cur and polys.append(cur)
    return polys

_PROF = {}
def profile(ch, rows=240):
    """(ink left, ink right, [(room on the left, room on the right) per row from cap top to baseline]) in font units"""
    if ch not in _PROF:
        polys = _flatten(GLYPHS[ch][1]); spans = []
        for r in range(rows):
            yy = -UPM_CAP * (r + .5) / rows
            xs = [x1 + (yy - y1) * (x2 - x1) / (y2 - y1) for P in polys for (x1, y1), (x2, y2) in zip(P, P[1:] + P[:1]) if (y1 > yy) != (y2 > yy)]
            spans.append((min(xs), max(xs)) if xs else None)
        lo = min(q[0] for q in spans if q); hi = max(q[1] for q in spans if q)
        _PROF[ch] = lo, hi, [(q[0] - lo, hi - q[1]) if q else (1e9, 1e9) for q in spans]
    return _PROF[ch]

def gap(a, b, sx=1.07):
    """the ink-to-ink gap between letters a and b, in caps"""
    D = DEPTH * UPM_CAP; pa, pb = profile(a)[2], profile(b)[2]
    white = sum(min(ra[1] * sx, D) + min(rb[0] * sx, D) for ra, rb in zip(pa, pb)) / len(pa) / UPM_CAP
    return STEM_GAP - ALPHA * white

def caps(text, x, base, cap, loose=0, sx=1.07, fill=INK):
    """text in the heavy capitals, its ink starting at x, baseline at base, cap height cap, spaced optically (gap()); loose
    opens every gap by that many caps (small sizes need air). sx widens the letters a little (the box's type is wide-set).
    Returns (svg, ink width)."""
    k = cap / UPM_CAP; out = []; pen = 0
    for i, ch in enumerate(text):
        lo, hi, _ = profile(ch)
        out.append(f'<path transform="translate({x + pen - lo * k * sx:.2f} {base:.2f}) scale({k * sx:.5f} {k:.5f})" d="{GLYPHS[ch][1]}"/>')
        pen += (hi - lo) * k * sx
        if i < len(text) - 1: pen += (gap(ch, text[i + 1], sx) + loose) * cap
    return f'<g fill="{fill}">' + ''.join(out) + '</g>', pen

def cube(x, y, h):
    """the flat cube of the box mark (the CUBE of arcade/retro/portal.js, a 24 × 26 drawing), h tall, top-left x, y"""
    s = h / 26
    return (f'<g transform="translate({x:.2f} {y:.2f}) scale({s:.4f})"><path d="M12 1 22.4 7 12 13 1.6 7z" fill="{YEL}"/>'
            f'<path d="M1.6 7 12 13v12L1.6 19z" fill="{PNK}"/><path d="M22.4 7 12 13v12l10.4-6z" fill="{BLU}"/>'
            f'<path d="M12 4.6 14 5.8 12 7 10 5.8z" fill="{BIT}"/></g>')
CUBE_W = 24 / 26   # the cube's width for its height

def badge(x, y, C, stroke=0.19, padl=1.4, padr=1.56, H=2.9):
    """the oval mark, cap height C, outer top-left x, y. Returns (svg, outer width, outer height).
    The ends are not padded alike: the cube meets the round end with its upright edges at mid-height, where the curve is
    deepest, while the X reaches out only with its four corners, nearer the rim. Equal padding left the X crowding the
    right end, so the right takes a little more (balanced by eye, 2026-12-12)."""
    s = stroke * C; ch = 1.56 * C; cw = ch * CUBE_W; gap = 0.5 * C
    text, tw = caps('BITBOX', 0, 0, C)
    W = (padl + padr) * C + cw + gap + tw; Hh = H * C
    cy = y + Hh / 2
    pill = f'<rect x="{x + s / 2:.2f}" y="{y + s / 2:.2f}" width="{W - s:.2f}" height="{Hh - s:.2f}" rx="{(Hh - s) / 2:.2f}" fill="{CREAM}" stroke="{INK}" stroke-width="{s:.2f}"/>'
    cx0 = x + padl * C
    t, _ = caps('BITBOX', cx0 + cw + gap, cy + C / 2, C)
    return pill + cube(cx0, cy - ch / 2 - 0.03 * C, ch) + t, W, Hh

def logo_svg():
    C = 40; m = 1
    b, W, H = badge(m, m, C)
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W + 2 * m:.0f} {H + 2 * m:.0f}" width="{W + 2 * m:.0f}" height="{H + 2 * m:.0f}">{b}</svg>', W + 2 * m, H + 2 * m

def console_svg():
    """CONSOLE in the mark's capitals, flat cream (it stands on the dark header beside the mark)"""
    C = 40; t, w = caps('CONSOLE', 1, C + 1, C, fill=CREAM)
    W, H = w + 2, C + 3
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W:.0f} {H:.0f}" width="{W:.0f}" height="{H:.0f}">{t}</svg>', W, H

def word_svg():
    """BITBOX alone in the mark's capitals, flat cream: the small marks on the CONSOLE packages (the FC box's oval, the MD
    box's top band, the FC cartridge's label) use it, as a CSS mask in the box's ink or as an image on the cartridge"""
    C = 40; t, w = caps('BITBOX', 1, C + 1, C, fill=CREAM)
    W, H = w + 2, C + 2
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W:.1f} {H:.0f}" width="{W:.1f}" height="{H:.0f}">{t}</svg>', W, H

def icon(p, bg0, bg1, inner):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96" width="96" height="96"><defs>'
            f'<radialGradient id="{p}bg" cx=".5" cy=".36" r=".78"><stop offset="0" stop-color="{bg0}"/><stop offset="1" stop-color="{bg1}"/></radialGradient></defs>'
            f'<rect width="96" height="96" rx="20" fill="url(#{p}bg)"/>{inner}'
            '<rect x=".75" y=".75" width="94.5" height="94.5" rx="19.25" fill="none" stroke="#fff" stroke-opacity=".1" stroke-width="1.5"/></svg>')

def icon_mark(p, cubeY, cubeH, pillY):
    """the icon's drawing: the cube big over a cream pill with BITBOX. The top page puts badges on the icon's corners
    (BETA / gamepad over the top ~18 units, the phone at the bottom right, a circle of r ≈ 19 round (89, 89) in these units),
    so the letters end left of x ≈ 76 and the pill sits above y ≈ 72."""
    glow = (f'<radialGradient id="{p}gl"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>'
            f'<circle cx="48" cy="{cubeY + cubeH / 2:.1f}" r="{cubeH * 0.85:.1f}" fill="url(#{p}gl)"/>')
    shadow = f'<g opacity=".28" transform="translate(0 2.2)">{cube(48 - cubeH * CUBE_W / 2, cubeY, cubeH).replace(YEL, "#000").replace(PNK, "#000").replace(BLU, "#000").replace(BIT, "#000")}</g>'
    C = 9.4; s = 1.8; padx = 0.85 * C; H = 2.25 * C
    t, tw = caps('BITBOX', 0, 0, C, loose=0.05)
    W = tw + 2 * padx; x = (96 - W) / 2
    pill = (f'<rect x="{x:.2f}" y="{pillY + 1.6:.2f}" width="{W:.2f}" height="{H:.2f}" rx="{H / 2:.2f}" fill="#000" fill-opacity=".3"/>'
            f'<rect x="{x + s / 2:.2f}" y="{pillY + s / 2:.2f}" width="{W - s:.2f}" height="{H - s:.2f}" rx="{(H - s) / 2:.2f}" fill="{CREAM}" stroke="{INK}" stroke-width="{s:.2f}"/>')
    t, _ = caps('BITBOX', x + padx, pillY + H / 2 + C / 2, C, loose=0.05)
    return glow + shadow + cube(48 - cubeH * CUBE_W / 2, cubeY, cubeH) + pill + t

def icon_arcade():
    """images/icons/bitbox.svg — BITBOX ARCADE: the mark on the hall's violet"""
    return icon('bba-', '#5c2ab8', '#250d52', icon_mark('bba-', 20, 28, 51))

def icon_console():
    """images/icons/retro.svg — BITBOX CONSOLE's icon as pixel art on a 32 × 32 grid (こあ 2026-12-12「小さいので外枠不要」
    「ドット絵で」): the cube rasterised from the logo's own faces, BITBOX in a 3 × 5 pixel face on the mark's cream pill, and a
    cartridge's gold edge connector underneath. The word sits clear of the top page's phone badge (bottom right)."""
    G, P = 32, 3                       # grid, px per dot (96 / 32)
    def inside(poly, x, y):
        c = False
        for k in range(len(poly)):
            (x1, y1), (x2, y2) = poly[k], poly[k - 1]
            if (y1 > y) != (y2 > y) and x < (x2 - x1) * (y - y1) / (y2 - y1) + x1: c = not c
        return c
    # a 2:1 pixel cube, 14 dots wide, kept small so the word above row 26 stays clear of the phone badge
    faces = [([(16, 2), (23, 5.5), (16, 9), (9, 5.5)], ('#fff1a8', '#ffd23f', '#f0a81c')),
             ([(9, 5.5), (16, 9), (16, 17), (9, 13.5)], ('#ff7a9c', '#ff3d6e', '#c81f50')),
             ([(23, 5.5), (16, 9), (16, 17), (23, 13.5)], ('#7fe0ff', '#22b8e8', '#1180b8'))]
    px = {}
    for y in range(G):
        for x in range(G):
            for poly, (lit, mid, dark) in faces:
                if inside(poly, x + .5, y + .5): px[(x, y)] = mid; break
    # the edges where the faces meet catch the light; the foot of each side falls into shade
    for (x, y), c in list(px.items()):
        for poly, (lit, mid, dark) in faces:
            if c != mid: continue
            below = px.get((x, y + 1))
            if mid == '#ffd23f' and below is not None and below != mid: px[(x, y)] = lit
            elif mid != '#ffd23f' and (x, y + 2) not in px: px[(x, y)] = dark
    for x, y in [(16, 4), (15, 5), (17, 5), (16, 6)]: px[(x, y)] = '#fffbe6'   # the small light in the top face
    out = {}
    for (x, y) in px:
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            if (x + dx, y + dy) not in px: out[(x + dx, y + dy)] = '#0b1f2a'
    font = {'B': ['110', '101', '110', '101', '110'], 'I': ['111', '010', '010', '010', '111'], 'T': ['111', '010', '010', '010', '010'],
            'O': ['111', '101', '101', '101', '111'], 'X': ['101', '101', '010', '101', '101']}
    # BITBOX in the mark's dress (こあ 2026-12-12「こっちの方がしっくりくる」): dark capitals on a cream pill with a dark rim
    word = {}
    x0, y0 = 4, 19
    for n, ch in enumerate('BITBOX'):
        for r, row in enumerate(font[ch]):
            for c, b in enumerate(row):
                if b == '1': word[(x0 + n * 4 + c, y0 + r)] = INK
    pill = set(); indent = [1, 0, 0, 0, 0, 0, 0, 0, 1]                    # rows of the pill, ends rounded off
    for r, k in enumerate(indent):
        for x in range(x0 - 2 + k, x0 + 25 - k): pill.add((x, y0 - 2 + r))
    pill = {q: (CREAM if all((q[0] + dx, q[1] + dy) in pill for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))) else INK) for q in pill}
    pins = {(x, y): '#06342f' for x in range(10, 22) for y in (27, 28)}
    for x in range(11, 21, 2): pins[(x, 27)] = pins[(x, 28)] = '#e2b847'
    dots = {**pins, **out, **px, **pill, **word}
    rects = "".join(f'<rect x="{x * P}" y="{y * P}" width="{P}" height="{P}" fill="{c}"/>' for (x, y), c in sorted(dots.items(), key=lambda t: (t[0][1], t[0][0])) if 0 <= x < G and 0 <= y < G)
    p = 'bbc-'
    glow = (f'<defs><radialGradient id="{p}gl"><stop offset="0" stop-color="#7dffe9" stop-opacity=".4"/><stop offset="1" stop-color="#7dffe9" stop-opacity="0"/></radialGradient></defs>'
            f'<circle cx="48" cy="34" r="34" fill="url(#{p}gl)"/>')
    return icon(p, '#12b0a4', '#06574f', glow + f'<g shape-rendering="crispEdges">{rects}</g>')
def write(rel, text):
    open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', rel), 'w').write(text)
if __name__ == '__main__':
    s, W, H = logo_svg(); write('bitbox/logo.svg', s); print('logo', round(W), round(H))
    cs, cw, ch = console_svg(); write('arcade/retro/images/console-word.svg', cs); print('console', round(cw), round(ch))
    ws, ww, wh = word_svg(); write('arcade/retro/images/bitbox-word.svg', ws); print('word', round(ww, 1), round(wh))
    write('images/icons/bitbox.svg', icon_arcade())
    write('images/icons/retro.svg', icon_console())
