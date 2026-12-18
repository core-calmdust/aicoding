#!/usr/bin/env python3
"""BITBOX — writes the BITBOX mark and the top-page icons from one drawing. Usage: python3 tools/bitbox-logo.py

The mark is the oval badge first printed on the BITBOX CONSOLE boxes (arcade/retro/, .cb-mk): a white pill with a dark
outline holding the flat three-colour cube (yellow top, pink left, blue right, a light "bit" on the top) and BITBOX in
heavy black letters. こあ 2026-12-12「BITBOXのアイコンとロゴ、こっちの方がしっくりくるので差し替えたい」 (it replaced the
chrome-gold wordmark of 12-11). Proportions are measured off こあ's screenshot of the box (cap height C = 1).
The letters are Tilt Warp (Andy Clymer, SIL Open Font License 1.1), its outlines kept here as paths so no font is needed:
こあ 2026-12-13 picked it from candidate sheets (Inter Black before), with the I set as a small i whose dot is the cube's
pink — "BiTBOX", the bit in the box.

Writes
  bitbox/logo.svg                        the mark (hall header, every cabinet's speaker panel and bezel, CONSOLE header)
  arcade/retro/images/console-word.svg   CONSOLE in the same capitals, flat white, set beside the mark
  arcade/retro/images/console-word-ink.svg  the same in ink (the portal's light hero)
  arcade/retro/images/bitbox-word.svg    BiTBOX alone, white with the pink dot (the MD box's band, the cartridge labels)
  arcade/retro/images/bitbox-word-ink.svg  the same in ink (the FC box's oval mark)
  images/icons/bitbox.svg                top-page icon, BITBOX ARCADE (violet)
  images/icons/retro.svg                 top-page icon, BITBOX CONSOLE (teal, a cartridge's gold edge connector)"""
import os, re
UPM_CAP = 680    # Tilt Warp's cap height in font units
GLYPHS = {   # letter: (advance, outline in font units, y down, baseline 0)
    'B': (596, "M65 0Q65-168 65-340Q65-512 65-680Q127-680 189.5-680Q252-680 313-680Q382-680 434-655.5Q486-631 515-587.5Q544-544 544-485Q544-443 528-409Q512-375 480-352Q522-327 544-287.5Q566-248 566-200Q566-140 535.5-95Q505-50 450.5-25Q396 0 323 0Q259 0 194 0Q129 0 65 0ZM369-468Q369-494 353-510.5Q337-527 311-527Q293-527 274.5-527Q256-527 238-527Q238-499 238-469.5Q238-440 238-411Q256-411 274.5-411Q293-411 311-411Q337-411 353-426.5Q369-442 369-468ZM391-216Q391-244 372.5-260.5Q354-277 322-277Q301-277 280-277Q259-277 238-277Q238-246 238-215Q238-184 238-153Q259-153 280-153Q301-153 322-153Q354-153 372.5-170Q391-187 391-216Z"),
    'i': (285, "M143-576Q114-576 90.5-590Q67-604 53-627Q39-650 39-678Q39-706 53-728.5Q67-751 90.5-765Q114-779 143-779Q171-779 194.5-765Q218-751 232-728.5Q246-706 246-678Q246-650 232-627Q218-604 194.5-590Q171-576 143-576ZM60 0Q60-128 60-258.5Q60-389 60-517Q101-517 143-517Q185-517 225-517Q225-389 225-258.5Q225-128 225 0Q185 0 143 0Q101 0 60 0Z"),
    'T': (542, "M184 0Q184-129 184-260.5Q184-392 184-521Q146-521 107-521Q68-521 30-521Q30-560 30-600.5Q30-641 30-680Q149-680 271-680Q393-680 512-680Q512-641 512-600.5Q512-560 512-521Q475-521 436-521Q397-521 359-521Q359-392 359-260.5Q359-129 359 0Q316 0 272 0Q228 0 184 0Z"),
    'O': (736, "M368 16Q295 16 233-10.5Q171-37 126-85Q81-133 56-198.5Q31-264 31-341Q31-418 56-483Q81-548 126-595.5Q171-643 233-669.5Q295-696 368-696Q441-696 502.5-669.5Q564-643 609.5-595.5Q655-548 680-483Q705-418 705-341Q705-264 680-198.5Q655-133 609.5-85Q564-37 502.5-10.5Q441 16 368 16ZM368-146Q417-146 452-170.5Q487-195 506.5-239Q526-283 526-341Q526-399 506.5-442Q487-485 452-509.5Q417-534 368-534Q320-534 284.5-510Q249-486 229.5-442.5Q210-399 210-341Q210-283 229.5-239Q249-195 284.5-170.5Q320-146 368-146Z"),
    'X': (648, "M18-680Q67-680 116.5-680Q166-680 215-680Q243-633 271-584.5Q299-536 327-489Q355-536 383-584.5Q411-633 439-680Q487-680 536-680Q585-680 633-680Q584-599 534.5-516Q485-433 436-352Q487-265 539.5-176Q592-87 643 0Q594 0 544.5 0Q495 0 446 0Q416-53 385-106.5Q354-160 324-212Q293-160 261.5-106.5Q230-53 199 0Q151 0 102 0Q53 0 5 0Q57-86 109.5-174.5Q162-263 214-349Q165-431 116-514.5Q67-598 18-680Z"),
    'C': (586, "M31-340Q31-417 55.5-480.5Q80-544 125-591Q170-638 233-664Q296-690 372.5-692Q449-694 536-668Q536-626 536-583.5Q536-541 536-499Q477-527 419-531Q361-535 314-515Q267-495 239-451.5Q211-408 211-340Q211-272 239-228.5Q267-185 314-165Q361-145 419-149Q477-153 536-181Q536-139 536-96.5Q536-54 536-12Q449 14 372.5 12Q296 10 233-16Q170-42 125-89Q80-136 55.5-199.5Q31-263 31-340Z"),
    'N': (693, "M65 0Q65-168 65-340Q65-512 65-680Q109-680 153.5-680Q198-680 241-680Q294-585 348.5-488Q403-391 456-296Q456-391 456-488Q456-585 456-680Q499-680 542-680Q585-680 628-680Q628-512 628-340Q628-168 628 0Q585 0 540.5 0Q496 0 452 0Q399-95 344.5-192Q290-289 237-384Q237-289 237-192Q237-95 237 0Q194 0 151 0Q108 0 65 0Z"),
    'S': (538, "M512-205Q512-129 472.5-81.5Q433-34 366.5-13Q300 8 218 5.5Q136 3 51-20Q51-63 51-106Q51-149 51-192Q129-164 193-157Q257-150 295-162.5Q333-175 333-205Q333-226 312-239.5Q291-253 257.5-264Q224-275 187-289.5Q150-304 116.5-326.5Q83-349 62-385.5Q41-422 41-477Q41-545 77-592Q113-639 174.5-663Q236-687 314.5-687Q393-687 477-663Q477-620 477-577Q477-534 477-491Q407-521 348.5-527.5Q290-534 255-521.5Q220-509 220-481Q220-461 241-448Q262-435 295.5-424.5Q329-414 366-399.5Q403-385 436.5-361.5Q470-338 491-300.5Q512-263 512-205Z"),
    'L': (483, "M65 0Q65-168 65-340Q65-512 65-680Q109-680 153-680Q197-680 240-680Q240-551 240-419.5Q240-288 240-159Q293-159 347-159Q401-159 453-159Q453-120 453-79.5Q453-39 453 0Q357 0 259 0Q161 0 65 0Z"),
    'E': (528, "M65 0Q65-168 65-340Q65-512 65-680Q166-680 269-680Q372-680 473-680Q473-642 473-602Q473-562 473-524Q415-524 356.5-524Q298-524 240-524Q240-499 240-474.5Q240-450 240-425Q293-425 347-425Q401-425 453-425Q453-388 453-350Q453-312 453-274Q401-274 347-274Q293-274 240-274Q240-245 240-215Q240-185 240-156Q298-156 356.5-156Q415-156 473-156Q473-118 473-78Q473-38 473 0Q372 0 269 0Q166 0 65 0Z"),
}
WORD = 'BiTBOX'   # the mark spells it with a small i whose dot is the cube's pink (こあ 2026-12-13「ピンクのやつにしよかな」)
INK, WHITE = '#1d140c', '#ffffff'   # white (こあ2 2026-12-15「クリーム色ベースじゃなくて白ベースにしたい」; #fff8ea before)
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

def gap(a, b, sx=1.0):
    """the ink-to-ink gap between letters a and b, in caps"""
    D = DEPTH * UPM_CAP; pa, pb = profile(a)[2], profile(b)[2]
    white = sum(min(ra[1] * sx, D) + min(rb[0] * sx, D) for ra, rb in zip(pa, pb)) / len(pa) / UPM_CAP
    return STEM_GAP - ALPHA * white

def caps(text, x, base, cap, loose=0, sx=1.0, fill=INK, dot=PNK):
    """text in the mark's letters, its ink starting at x, baseline at base, cap height cap, spaced optically (gap()); loose
    opens every gap by that many caps (small sizes need air). sx widens the letters (1: as drawn). The i's dot is painted
    dot (the cube's pink; None: the letters' own fill). Returns (svg, ink width)."""
    k = cap / UPM_CAP; out = []; pen = 0
    for i, ch in enumerate(text):
        lo, hi, _ = profile(ch)
        tr = f'translate({x + pen - lo * k * sx:.2f} {base:.2f}) scale({k * sx:.5f} {k:.5f})'
        d = GLYPHS[ch][1]
        if ch == 'i' and dot:
            subs = ['M' + q for q in d.split('M') if q]
            top = [q for q in subs if max(float(v) for v in re.findall(r'-?\d*\.?\d+', q)[1::2]) < -0.75 * UPM_CAP]
            out.append(f'<path transform="{tr}" d="{"".join(q for q in subs if q not in top)}"/>')
            out.append(f'<path transform="{tr}" d="{"".join(top)}" fill="{dot}"/>')
        else: out.append(f'<path transform="{tr}" d="{d}"/>')
        pen += (hi - lo) * k * sx
        if i < len(text) - 1: pen += (gap(ch, text[i + 1], sx) + loose) * cap
    return f'<g fill="{fill}">' + ''.join(out) + '</g>', pen

def ascent(text):
    """how far the tallest ink of text rises above the cap height, in caps (the i's dot)"""
    return max(max(-float(v) for v in re.findall(r'-?\d*\.?\d+', GLYPHS[ch][1])[1::2]) for ch in text) / UPM_CAP - 1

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
    text, tw = caps(WORD, 0, 0, C)
    W = (padl + padr) * C + cw + gap + tw; Hh = H * C
    cy = y + Hh / 2
    pill = f'<rect x="{x + s / 2:.2f}" y="{y + s / 2:.2f}" width="{W - s:.2f}" height="{Hh - s:.2f}" rx="{(Hh - s) / 2:.2f}" fill="{WHITE}" stroke="{INK}" stroke-width="{s:.2f}"/>'
    cx0 = x + padl * C
    t, _ = caps(WORD, cx0 + cw + gap, cy + C / 2, C)
    return pill + cube(cx0, cy - ch / 2 - 0.03 * C, ch) + t, W, Hh

def logo_svg():
    C = 40; m = 1
    b, W, H = badge(m, m, C)
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W + 2 * m:.0f} {H + 2 * m:.0f}" width="{W + 2 * m:.0f}" height="{H + 2 * m:.0f}">{b}</svg>', W + 2 * m, H + 2 * m

def console_svg(fill=WHITE):
    """CONSOLE in the mark's capitals, flat white (it stands on the dark header beside the mark); in ink for the portal's
    light hero (console-word-ink.svg)"""
    C = 40; t, w = caps('CONSOLE', 1, C + 1, C, fill=fill)
    W, H = w + 2, C + 3
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W:.0f} {H:.0f}" width="{W:.0f}" height="{H:.0f}">{t}</svg>', W, H

def word_svg(fill=WHITE):
    """BiTBOX alone in the mark's letters with the pink dot: the small marks on the CONSOLE packages (the FC box's oval in
    ink, the MD box's top band and the cartridge's label in white). The dot's rise is mirrored under the baseline, so the
    caps sit at the middle of the picture and centre with whatever stands beside them."""
    C = 40; m = ascent(WORD) * C + 1.5; t, w = caps(WORD, 1, m + C, C, fill=fill)
    W, H = w + 2, C + 2 * m
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W:.1f} {H:.1f}" width="{W:.1f}" height="{H:.1f}">{t}</svg>', W, H

def icon(p, bg0, bg1, inner):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96" width="96" height="96"><defs>'
            f'<radialGradient id="{p}bg" cx=".5" cy=".36" r=".78"><stop offset="0" stop-color="{bg0}"/><stop offset="1" stop-color="{bg1}"/></radialGradient></defs>'
            f'<rect width="96" height="96" rx="20" fill="url(#{p}bg)"/>{inner}'
            '<rect x=".75" y=".75" width="94.5" height="94.5" rx="19.25" fill="none" stroke="#fff" stroke-opacity=".1" stroke-width="1.5"/></svg>')

def icon_mark(p, cubeY, cubeH, pillY):
    """the icon's drawing: the cube big over a white pill with BITBOX. The top page puts badges on the icon's corners
    (BETA / gamepad over the top ~18 units, the phone at the bottom right, a circle of r ≈ 19 round (89, 89) in these units),
    so the letters end left of x ≈ 76 and the pill sits above y ≈ 72."""
    glow = (f'<radialGradient id="{p}gl"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>'
            f'<circle cx="48" cy="{cubeY + cubeH / 2:.1f}" r="{cubeH * 0.85:.1f}" fill="url(#{p}gl)"/>')
    shadow = f'<g opacity=".28" transform="translate(0 2.2)">{cube(48 - cubeH * CUBE_W / 2, cubeY, cubeH).replace(YEL, "#000").replace(PNK, "#000").replace(BLU, "#000").replace(BIT, "#000")}</g>'
    C = 9.4; s = 1.8; padx = 0.85 * C; H = 2.25 * C
    t, tw = caps(WORD, 0, 0, C, loose=0.05)
    W = tw + 2 * padx; x = (96 - W) / 2
    pill = (f'<rect x="{x:.2f}" y="{pillY + 1.6:.2f}" width="{W:.2f}" height="{H:.2f}" rx="{H / 2:.2f}" fill="#000" fill-opacity=".3"/>'
            f'<rect x="{x + s / 2:.2f}" y="{pillY + s / 2:.2f}" width="{W - s:.2f}" height="{H - s:.2f}" rx="{(H - s) / 2:.2f}" fill="{WHITE}" stroke="{INK}" stroke-width="{s:.2f}"/>')
    t, _ = caps(WORD, x + padx, pillY + H / 2 + C / 2, C, loose=0.05)
    return glow + shadow + cube(48 - cubeH * CUBE_W / 2, cubeY, cubeH) + pill + t

def icon_arcade():
    """images/icons/bitbox.svg — BITBOX ARCADE: the mark on the hall's violet"""
    return icon('bba-', '#5c2ab8', '#250d52', icon_mark('bba-', 20, 28, 51))

def icon_console():
    """images/icons/retro.svg — BITBOX CONSOLE's icon as pixel art on a 32 × 32 grid (こあ 2026-12-12「小さいので外枠不要」
    「ドット絵で」): the cube rasterised from the logo's own faces, BITBOX in a 3 × 5 pixel face on the mark's white pill, and a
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
            'O': ['111', '101', '101', '101', '111'], 'X': ['101', '101', '010', '101', '101'],
            'i': ['2', '0', '1', '1', '1']}   # 2: the i's dot, in the cube's pink like the mark's
    # BITBOX in the mark's dress (こあ 2026-12-12「こっちの方がしっくりくる」): dark capitals on a white pill with a dark rim
    word = {}
    x0, y0 = 4, 19
    ww = sum(len(font[ch][0]) for ch in WORD) + len(WORD) - 1                # the word set proportionally (the i is one dot wide)
    x = x0 + (23 - ww) // 2                                                   # centred in the pill (23 dots inside its rim)
    for ch in WORD:
        for r, row in enumerate(font[ch]):
            for c, b in enumerate(row):
                if b != '0': word[(x + c, y0 + r)] = INK if b == '1' else PNK
        x += len(font[ch][0]) + 1
    pill = set(); indent = [1, 0, 0, 0, 0, 0, 0, 0, 1]                    # rows of the pill, ends rounded off
    for r, k in enumerate(indent):
        for x in range(x0 - 2 + k, x0 + 25 - k): pill.add((x, y0 - 2 + r))
    pill = {q: (WHITE if all((q[0] + dx, q[1] + dy) in pill for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))) else INK) for q in pill}
    pins = {(x, y): '#06342f' for x in range(10, 22) for y in (27, 28)}
    for x in range(11, 21, 2): pins[(x, 27)] = pins[(x, 28)] = '#e2b847'
    dots = {**pins, **out, **px, **pill, **word}
    rects = "".join(f'<rect x="{x * P}" y="{y * P}" width="{P}" height="{P}" fill="{c}"/>' for (x, y), c in sorted(dots.items(), key=lambda t: (t[0][1], t[0][0])) if 0 <= x < G and 0 <= y < G)
    p = 'bbc-'
    glow = (f'<defs><radialGradient id="{p}gl"><stop offset="0" stop-color="#7dffe9" stop-opacity=".4"/><stop offset="1" stop-color="#7dffe9" stop-opacity="0"/></radialGradient></defs>'
            f'<circle cx="48" cy="34" r="34" fill="url(#{p}gl)"/>')
    return icon(p, '#12b0a4', '#06574f', glow + f'<g shape-rendering="crispEdges">{rects}</g>')
def boot_parts(C):
    """the mark cut into the layers the boot logo animates (tools/bitbox-bootlogo.js turns them into dots): the pill's
    white and its rim, each face of the cube and its light, the letters, and the i's pink dot. Coordinates as badge(0, 0, C)."""
    s = 0.19 * C; ch = 1.56 * C; cw = ch * CUBE_W; gp = 0.5 * C; padl = 1.4 * C
    _, W, H = badge(0, 0, C)
    cy = H / 2; cx0 = padl; ctop = cy - ch / 2 - 0.03 * C
    rect = lambda ins, fill: f'<rect x="{ins:.3f}" y="{ins:.3f}" width="{W - 2 * ins:.3f}" height="{H - 2 * ins:.3f}" rx="{(H - 2 * ins) / 2:.3f}" fill="{fill}"/>'
    k = ch / 26; tr = f'translate({cx0:.3f} {ctop:.3f}) scale({k:.5f})'
    face = lambda d: f'<path transform="{tr}" d="{d}" fill="#000"/>'
    t, _ = caps(WORD, cx0 + cw + gp, cy + C / 2, C, fill='#000', dot='#f00')
    letters = [q for q in re.findall(r'<path[^>]*/>', t) if '#f00' not in q]; dot = ''.join(re.findall(r'<path[^>]*fill="#f00"/>', t)).replace('#f00', '#000')
    return {'W': W, 'H': H, 'C': C, 'outer': rect(0, '#000'), 'inner': rect(s, '#000'),
            'top': face('M12 1 22.4 7 12 13 1.6 7z'), 'left': face('M1.6 7 12 13v12L1.6 19z'), 'right': face('M22.4 7 12 13v12l10.4-6z'),
            'bit': face('M12 4.6 14 5.8 12 7 10 5.8z'), 'letters': letters, 'dot': dot,   # letters: one path each, B i T B O X
            'cube': [cx0, ctop, cw, ch]}

def write(rel, text):
    open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', rel), 'w').write(text)
if __name__ == '__main__':
    import sys, json
    if len(sys.argv) > 2 and sys.argv[1] == '--boot':   # (tools/bitbox-bootlogo.js asks for the layers at a cap height)
        print(json.dumps(boot_parts(float(sys.argv[2])))); sys.exit()
    s, W, H = logo_svg(); write('bitbox/logo.svg', s); print('logo', round(W), round(H))
    cs, cw, ch = console_svg(); write('arcade/retro/images/console-word.svg', cs); print('console', round(cw), round(ch))
    write('arcade/retro/images/console-word-ink.svg', console_svg(INK)[0])
    ws, ww, wh = word_svg(); write('arcade/retro/images/bitbox-word.svg', ws); print('word', round(ww, 1), round(wh, 1))
    write('arcade/retro/images/bitbox-word-ink.svg', word_svg(INK)[0])
    write('images/icons/bitbox.svg', icon_arcade())
    write('images/icons/retro.svg', icon_console())
