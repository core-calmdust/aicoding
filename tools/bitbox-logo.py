#!/usr/bin/env python3
"""BITBOX — writes bitbox/logo.svg: an isometric cube in the three BITBOX colours and a chunky pixel wordmark
(original design, こあ 2026-12-11「BitBoxの表示をもっとロゴっぽく」). Usage: python3 tools/bitbox-logo.py"""
import os
G = {'B': ["111110", "110011", "110011", "111110", "110011", "110011", "111110"],
     'I': ["111111", "001100", "001100", "001100", "001100", "001100", "111111"],
     'T': ["111111", "001100", "001100", "001100", "001100", "001100", "001100"],
     'O': ["011110", "110011", "110011", "110011", "110011", "110011", "011110"],
     'X': ["110011", "110011", "011110", "001100", "011110", "110011", "110011"]}
P, GAP, ICON = 8, 1, 64
def cube(cx, cy, r):
    h = r * 0.5; k = r * 0.87
    top = f"M{cx} {cy - r}L{cx + k} {cy - r + h}L{cx} {cy}L{cx - k} {cy - r + h}Z"
    left = f"M{cx - k} {cy - r + h}L{cx} {cy}L{cx} {cy + r}L{cx - k} {cy + h}Z"
    right = f"M{cx + k} {cy - r + h}L{cx} {cy}L{cx} {cy + r}L{cx + k} {cy + h}Z"
    s = f'<g stroke="#140b24" stroke-width="4" stroke-linejoin="round"><path d="{top}" fill="#ffd23f"/><path d="{left}" fill="#ff3d6e"/><path d="{right}" fill="#22b8e8"/></g>'
    # a 2x2 pixel on each face: the "bits" in the box
    s += f'<path d="M{cx} {cy - r * 0.66}L{cx + k * 0.4} {cy - r * 0.46}L{cx} {cy - r * 0.26}L{cx - k * 0.4} {cy - r * 0.46}Z" fill="#fff6c8"/>'
    s += f'<path d="M{cx - k * 0.7} {cy - r * 0.1}v{r * 0.4}l{k * 0.4} {r * 0.2}v-{r * 0.4}Z" fill="#ffb3c6"/>'
    s += f'<path d="M{cx + k * 0.7} {cy - r * 0.1}v{r * 0.4}l-{k * 0.4} {r * 0.2}v-{r * 0.4}Z" fill="#b8f0ff"/>'
    return s
y0 = 12; x = ICON + 14; cells = []
for ch in "BITBOX":
    for r, row in enumerate(G[ch]):
        for c, v in enumerate(row):
            if v == '1': cells.append((x + c * P, y0 + r * P))
    x += (6 + GAP) * P
W, H = x - GAP * P + 10, y0 + 7 * P + 14
rects = lambda dx, dy, grow: ''.join(f'<rect x="{a + dx - grow}" y="{b + dy - grow}" width="{P + 2 * grow}" height="{P + 2 * grow}"/>' for a, b in cells)
o = [f'<defs><linearGradient id="bbf" gradientUnits="userSpaceOnUse" x1="0" y1="{y0}" x2="0" y2="{y0 + 7 * P}"><stop offset="0" stop-color="#ffffff"/><stop offset=".42" stop-color="#fff3b0"/><stop offset=".46" stop-color="#ffd23f"/><stop offset="1" stop-color="#ff9e1e"/></linearGradient></defs>',
     cube(ICON / 2 + 2, H / 2, ICON / 2 - 4),
     f'<g fill="#140b24">{rects(0, 0, 3)}{rects(4, 4, 3)}</g>',   # ink outline and the drop
     f'<g fill="#ff3d6e">{rects(4, 4, 0)}</g>',                   # the pink extrusion
     f'<g fill="url(#bbf)">{rects(0, 0, 0.01)}</g>']
open(os.path.join(os.path.dirname(__file__), '..', 'bitbox', 'logo.svg'), 'w').write(
    f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}" shape-rendering="crispEdges">{"".join(o)}</svg>')
print(W, H)
