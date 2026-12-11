#!/usr/bin/env python3
"""BITBOX — writes bitbox/logo.svg (original design). An isometric cube in the three BITBOX colours (faces apart by a
hairline, a light "bit" on the top) and the wordmark BITBOX in geometric letters drawn here as paths (no font): chrome
gold with a magenta-to-violet extrusion, a pink square "bit" inside the O. こあ 2026-12-11「BitBoxの表示をもっとロゴっぽく」,
2026-12-12「ロゴ自体ももっと洗練したデザインに」. Usage: python3 tools/bitbox-logo.py"""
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
s, W, Ht = svg()
open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'bitbox', 'logo.svg'), 'w').write(s)
print(round(W), Ht)
