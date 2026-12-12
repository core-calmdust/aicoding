#!/usr/bin/env python3
"""BITBOX — writes bitbox/logo.svg (original design). An isometric cube in the three BITBOX colours (faces apart by a
hairline, a light "bit" on the top) and the wordmark BITBOX in geometric letters drawn here as paths (no font): chrome
gold with a magenta-to-violet extrusion, a pink square "bit" inside the O. こあ 2026-12-11「BitBoxの表示をもっとロゴっぽく」,
2026-12-12「ロゴ自体ももっと洗練したデザインに」. Usage: python3 tools/bitbox-logo.py
Also writes the top-page icons from the same drawing (こあ 2026-12-12「BITBOXのアイコンをロゴに（CONSOLE版も）」):
images/icons/bitbox.svg (the cube over the wordmark) and images/icons/retro.svg (a ROM cartridge with the logo as its label)."""
import os
H, S = 60, 13          # cap height, stroke
def rr(x, y, w, h, r):  # r: (tl, tr, br, bl)
    tl, tr, br, bl = r
    return (f"M{x+tl} {y}H{x+w-tr}" + (f"A{tr} {tr} 0 0 1 {x+w} {y+tr}" if tr else "") + f"V{y+h-br}" +
            (f"A{br} {br} 0 0 1 {x+w-br} {y+h}" if br else "") + f"H{x+bl}" + (f"A{bl} {bl} 0 0 1 {x} {y+h-bl}" if bl else "") +
            f"V{y+tl}" + (f"A{tl} {tl} 0 0 1 {x+tl} {y}" if tl else "") + "Z")
def rev(x, y, w, h, r):  # same rect, wound the other way (a hole)
    tl, tr, br, bl = r
    return (f"M{x+tl} {y}" + (f"A{tl} {tl} 0 0 0 {x} {y+tl}" if tl else "") + f"V{y+h-bl}" + (f"A{bl} {bl} 0 0 0 {x+bl} {y+h}" if bl else "") +
            f"H{x+w-br}" + (f"A{br} {br} 0 0 0 {x+w} {y+h-br}" if br else "") + f"V{y+tr}" + (f"A{tr} {tr} 0 0 0 {x+w-tr} {y}" if tr else "") + "Z")
c = 2  # small corner
def B(x):
    w = 46; mid = 29; R = 15; ri = R - S
    top = rr(x, 0, w - 4, mid + S / 2 + 1, (c, R, R, 0)) + rev(x + S, S, w - 4 - 2 * S, mid - S - S / 2 + 1, (0, max(ri,2), max(ri,2), 0))
    bot = rr(x, mid - S / 2, w, H - mid + S / 2, (0, R, R, c)) + rev(x + S, mid + S / 2, w - 2 * S, H - mid - S / 2 - S, (0, max(ri,2), max(ri,2), 0))
    return [top, bot], w
def I(x): return [rr(x, 0, S, H, (c, c, c, c))], S
def T(x):
    w = 46; return [rr(x, 0, w, S, (c, c, c, c)) + rr(x + (w - S) / 2, 0, S, H, (c, c, c, c))], w
def O(x):
    w = 52; R = 16
    return [rr(x, 0, w, H, (R, R, R, R)) + rev(x + S, S, w - 2 * S, H - 2 * S, (4, 4, 4, 4))], w
def X(x):
    w = 50; t = S * 1.18
    a = f"M{x} 0H{x+t}L{x+w} {H}H{x+w-t}Z"; b = f"M{x+w-t} 0H{x+w}L{x+t} {H}H{x}Z"
    return [a, b], w
GAP = 9
# CONSOLE: the same construction (cap height H, stroke S, round outer corners R, small corners c)
def C(x):
    w = 48; R = 16
    return [rr(x, 0, w, H, (R, c, c, R)) + rev(x + S, S, w - S, H - 2 * S, (4, 0, 0, 4))], w
def N(x):
    w = 48; t = S * 1.18
    return [rr(x, 0, S, H, (c, c, c, c)), rr(x + w - S, 0, S, H, (c, c, c, c)), f"M{x} 0H{x+t}L{x+w} {H}H{x+w-t}Z"], w
def Sg(x):
    w = 46; R = 15; m = H / 2
    up = rr(x, 0, w, m + S / 2, (R, c, 0, 0)) + rev(x + S, S, w - S, m - S / 2 - S, (4, 0, 0, 4))
    lo = rr(x, m - S / 2, w, H - m + S / 2, (0, 0, R, c)) + rev(x, m + S / 2, w - S, H - m - S / 2 - S, (0, 4, 4, 0))
    return [up, lo], w
def L(x):
    w = 40; return [rr(x, 0, S, H, (c, c, 0, c)) + rr(x, H - S, w, S, (0, c, c, c))], w
def E(x):
    w = 42; return [rr(x, 0, S, H, (c, 0, 0, c)), rr(x, 0, w, S, (c, c, c, 0)), rr(x, (H - S) / 2, w - 6, S, (0, c, c, 0)), rr(x, H - S, w, S, (0, c, c, c))], w
def console_svg():
    """arcade/retro/images/console-word.svg — CONSOLE in the logo's letters: ice chrome over a cyan-to-violet extrusion"""
    G = 13; x = 0; paths = []
    for f in [C, O, N, Sg, O, L, E]:
        p, w = f(x); paths += p; x += w + G
    W = x - G; d = "".join(paths)
    defs = ('<defs>'
      f'<linearGradient id="kf" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="{H}"><stop offset="0" stop-color="#ffffff"/><stop offset=".5" stop-color="#e4f3ff"/><stop offset=".5" stop-color="#6fd0ff"/><stop offset="1" stop-color="#3a7dff"/></linearGradient>'
      f'<linearGradient id="ks" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="{W}" y2="0"><stop offset="0" stop-color="#22b8e8"/><stop offset="1" stop-color="#7a3cff"/></linearGradient>'
      '</defs>')
    body = f'<g transform="translate(1 1)"><path d="{d}" fill="url(#ks)" transform="translate(0 5)"/><path d="{d}" fill="url(#kf)"/></g>'
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W + 2:.0f} {H + 7}" width="{W + 2:.0f}" height="{H + 7}">{defs}{body}</svg>', W + 2, H + 7
def word(x0):
    paths = []; x = x0; boxO = None
    for i, f in enumerate([B, I, T, B, O, X]):
        p, w = f(x); paths += p
        if f is O: boxO = (x, w)
        x += w + GAP
    return paths, x - GAP, boxO
def cube(cx, cy, r):
    k = r * 0.866; h = r / 2; g = 1.6
    def shrink(pts):
        mx = sum(p[0] for p in pts) / len(pts); my = sum(p[1] for p in pts) / len(pts)
        out = []
        for px, py in pts:
            dx, dy = px - mx, py - my; d = (dx * dx + dy * dy) ** .5; s = (d - g) / d; out.append((mx + dx * s, my + dy * s))
        return "M" + "L".join(f"{a:.2f} {b:.2f}" for a, b in out) + "Z"
    top = [(cx, cy - r), (cx + k, cy - h), (cx, cy), (cx - k, cy - h)]
    left = [(cx - k, cy - h), (cx, cy), (cx, cy + r), (cx - k, cy + h)]
    right = [(cx + k, cy - h), (cx, cy), (cx, cy + r), (cx + k, cy + h)]
    bit = [(cx, cy - r * 0.62), (cx + k * 0.28, cy - r * 0.48), (cx, cy - r * 0.34), (cx - k * 0.28, cy - r * 0.48)]
    return (f'<path d="{shrink(top)}" fill="url(#ct)"/><path d="{shrink(left)}" fill="url(#cl)"/><path d="{shrink(right)}" fill="url(#cr)"/>'
            f'<path d="M{bit[0][0]} {bit[0][1]}L{bit[1][0]} {bit[1][1]}L{bit[2][0]} {bit[2][1]}L{bit[3][0]} {bit[3][1]}Z" fill="#fff8dc"/>')
def svg():
    pad = 6; ICON = 64
    paths, wend, (ox, ow) = word(ICON + 18)
    W = wend + pad; Ht = H + 14
    d = "".join(paths)
    defs = ('<defs>'
      '<linearGradient id="ct" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe680"/><stop offset="1" stop-color="#ffc21f"/></linearGradient>'
      '<linearGradient id="cl" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff5c86"/><stop offset="1" stop-color="#e0245a"/></linearGradient>'
      '<linearGradient id="cr" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4fd2ff"/><stop offset="1" stop-color="#1596d6"/></linearGradient>'
      f'<linearGradient id="wf" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="{H}"><stop offset="0" stop-color="#ffffff"/><stop offset=".5" stop-color="#fff4cf"/><stop offset=".5" stop-color="#ffd23f"/><stop offset="1" stop-color="#ff9a1f"/></linearGradient>'
      f'<linearGradient id="ws" gradientUnits="userSpaceOnUse" x1="{ICON}" y1="0" x2="{W}" y2="0"><stop offset="0" stop-color="#ff3d6e"/><stop offset="1" stop-color="#7a3cff"/></linearGradient>'
      '</defs>')
    body = cube(ICON / 2 + 2, H / 2 + 2, 30)
    # the wordmark: chrome gold (white over the horizon line, gold to orange below) on a magenta-to-violet extrusion
    body += f'<g transform="translate(0 2)"><path d="{d}" fill="url(#ws)" transform="translate(0 5)"/><path d="{d}" fill="url(#wf)"/></g>'
    # the "bit" in the box: a pink square inside the O, like the cube's
    bx = ox + ow / 2; byc = 2 + H / 2
    body += f'<rect x="{bx - 6}" y="{byc - 6}" width="12" height="12" rx="1.5" fill="#ff3d6e"/>'
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W:.0f} {Ht}" width="{W:.0f}" height="{Ht}">{defs}{body}</svg>', W, Ht
GRADS = ('<linearGradient id="{p}ct" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe680"/><stop offset="1" stop-color="#ffc21f"/></linearGradient>'
         '<linearGradient id="{p}cl" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff5c86"/><stop offset="1" stop-color="#e0245a"/></linearGradient>'
         '<linearGradient id="{p}cr" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4fd2ff"/><stop offset="1" stop-color="#1596d6"/></linearGradient>'
         '<linearGradient id="{p}wf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".5" stop-color="#fff4cf"/><stop offset=".5" stop-color="#ffd23f"/><stop offset="1" stop-color="#ff9a1f"/></linearGradient>'
         '<linearGradient id="{p}ws" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ff3d6e"/><stop offset="1" stop-color="#7a3cff"/></linearGradient>')
def mark(p, cx, cy, r):
    """the logo's cube, with gradient ids prefixed by p"""
    return cube(cx, cy, r).replace('url(#c', f'url(#{p}c')
def wordmark(p, x, y, w):
    """the logo's BITBOX wordmark (extrusion + chrome face + the pink bit in the O), w wide, top-left at x, y"""
    paths, wend, (ox, ow) = word(0); d = "".join(paths); k = w / wend
    return (f'<g transform="translate({x:.2f} {y:.2f}) scale({k:.4f})"><path d="{d}" fill="url(#{p}ws)" transform="translate(0 5)"/>'
            f'<path d="{d}" fill="url(#{p}wf)"/><rect x="{ox + ow / 2 - 6}" y="{H / 2 - 6}" width="12" height="12" rx="1.5" fill="#ff3d6e"/></g>'), H * k
def icon(p, bg0, bg1, inner):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96" width="96" height="96"><defs>{GRADS.format(p=p)}'
            f'<radialGradient id="{p}bg" cx=".5" cy=".36" r=".78"><stop offset="0" stop-color="{bg0}"/><stop offset="1" stop-color="{bg1}"/></radialGradient></defs>'
            f'<rect width="96" height="96" rx="20" fill="url(#{p}bg)"/>{inner}'
            '<rect x=".75" y=".75" width="94.5" height="94.5" rx="19.25" fill="none" stroke="#fff" stroke-opacity=".1" stroke-width="1.5"/></svg>')
def icon_arcade():
    """images/icons/bitbox.svg — the logo stacked: the cube big over the BITBOX wordmark (BITBOX ARCADE)"""
    # kept clear of the top page's corner badges (BETA / gamepad top, phone bottom right): the wordmark sits above them
    p = 'bba-'; wm, wh = wordmark(p, 13, 63, 70)
    glow = (f'<radialGradient id="{p}gl"><stop offset="0" stop-color="#ff5cb8" stop-opacity=".45"/><stop offset="1" stop-color="#ff5cb8" stop-opacity="0"/></radialGradient>'
            f'<circle cx="48" cy="34" r="33" fill="url(#{p}gl)"/>')
    return icon(p, '#5c2ab8', '#250d52', glow + mark(p, 48, 34, 25) + wm)
def icon_console():
    """images/icons/retro.svg — a ROM cartridge whose label is the BITBOX logo (BITBOX CONSOLE)"""
    p = 'bbc-'
    # the shell: chamfered top corners, grip ribs down both sides, the edge connector at the bottom
    shell = '<path d="M24 9h48l9 9v62a5 5 0 0 1-5 5H20a5 5 0 0 1-5-5V18z" fill="#34405e"/>'
    shade = '<path d="M24 9h48l9 9v4H15v-4z" fill="#46557a"/><path d="M15 76h66v4a5 5 0 0 1-5 5H20a5 5 0 0 1-5-5z" fill="#28314a"/>'
    ribs = "".join(f'<rect x="{x}" y="{y}" width="3" height="1.6" rx=".8" fill="#222a40"/>' for y in range(30, 70, 5) for x in (16.5, 76.5))
    pins = '<path d="M30 85h36v4a2 2 0 0 1-2 2H32a2 2 0 0 1-2-2z" fill="#1d2438"/>' + "".join(f'<rect x="{x}" y="86" width="2" height="4" fill="#c9a43a"/>' for x in range(33, 63, 4))
    label = ('<rect x="21" y="25" width="54" height="49" rx="4" fill="#0f0a22"/>'
             '<rect x="21" y="25" width="54" height="49" rx="4" fill="none" stroke="#ffd23f" stroke-width="1.6"/>')
    body = pins + shell + shade + ribs + label
    wm, wh = wordmark(p, 25.5, 60, 45)
    return icon(p, '#12b0a4', '#06574f', body + mark(p, 48, 41, 14.5) + wm)
def write(rel, text):
    open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', rel), 'w').write(text)
if __name__ == '__main__':
    s, W, Ht = svg()
    write('bitbox/logo.svg', s)
    write('images/icons/bitbox.svg', icon_arcade())
    write('images/icons/retro.svg', icon_console())
    cs, cw, ch = console_svg(); write('arcade/retro/images/console-word.svg', cs); print('console', round(cw), ch)
    print(round(W), Ht)
