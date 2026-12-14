"""ZERO LINE v4 — TITAN rebuild (shown as v14): the whole idle figure is one hand-drawn grid, art/titan_r1.txt
(bubble ring and head included). Built on the measured arcade hero: a 12-13px head (dot eye, thick brow, nose bump,
swept hair) inside a glass bubble that shows a gap of glass, an upright back, both hands on a chest-high dark cannon
in front of the white armour, baggy dark trousers with folds, orange knee pads, big white mag boots. 15 colours."""
import os
from px4 import Canvas

PAL = {'0': '#120e14', '2': '#4a2412', '6': '#8c5420', 'A': '#d8a060', 'D': '#f8e0a0', 'C': '#f8e048', '9': '#ea8a1c', '5': '#a84408', 'E': '#f8f8ee', 'w': '#c8c4b8', 'g': '#86829a', 'n': '#2a2026', 'N': '#544650', 'B': '#8c7c80', 'c': '#7af0ff'}
W, H = 41, 38
HERE = os.path.dirname(os.path.abspath(__file__))


def figure(name='titan_r18'):
    c = Canvas(W, H, PAL)
    c.stamp(0, 0, open(os.path.join(HERE, 'art/%s.txt' % name)).read().split('\n'))
    return c
