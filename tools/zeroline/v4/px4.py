"""ZERO LINE v4 — hand-pixelled sprites in the arcade (NEOGEO run-and-gun) format.
Every sprite is a grid of palette letters drawn one pixel at a time; nothing is shaded by code.
The only helpers: stamp blocks at offsets, a circle for the glass bubble, a closed near-black silhouette."""
import numpy as np
from PIL import Image

PAL = {
    'K': '#160e16',                                   # outline
    'W': '#fffcf2', 'w': '#dcd8d0', 'g': '#a6a2ac', 'G': '#6a6680', 'D': '#3a3652',   # white plate -> suit
    'Y': '#ffd25a', 'O': '#f2741e', 'R': '#a83a1a',  # orange (Y also hair light)
    'S': '#ffd0a4', 's': '#e3936a', 'k': '#8e4830',  # skin
    'h': '#e8a830',                                   # hair mid
    'C': '#8af4ff', 'c': '#2c9ccc',                   # glow / glass
}


def rgba(h):
    h = h.lstrip('#')
    return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16), 255)


class Canvas:
    def __init__(self, w, h, pal=None):
        self.w, self.h = w, h
        self.g = np.full((h, w), '.', dtype='<U1')
        self.pal = dict(PAL, **(pal or {}))

    def stamp(self, x, y, rows, skip='.'):
        for j, r in enumerate(rows):
            for i, ch in enumerate(r):
                if ch == skip or ch == ' ':
                    continue
                X, Y = x + i, y + j
                if 0 <= X < self.w and 0 <= Y < self.h:
                    self.g[Y, X] = '.' if ch == '_' else ch

    def put(self, x, y, ch):
        if 0 <= x < self.w and 0 <= y < self.h:
            self.g[y, x] = ch

    def get(self, x, y):
        return self.g[y, x] if 0 <= x < self.w and 0 <= y < self.h else '.'

    def close(self):
        """any filled pixel on the silhouette edge that is not already dark gets an outline pixel outside it"""
        f = self.g != '.'
        add = []
        for y in range(self.h):
            for x in range(self.w):
                if f[y, x]:
                    continue
                for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    X, Y = x + dx, y + dy
                    if 0 <= X < self.w and 0 <= Y < self.h and f[Y, X] and self.g[Y, X] != 'K':
                        add.append((x, y)); break
        for x, y in add:
            self.g[y, x] = 'K'

    def img(self):
        a = np.zeros((self.h, self.w, 4), np.uint8)
        for k, v in self.pal.items():
            a[self.g == k] = rgba(v)
        return Image.fromarray(a, 'RGBA')

    def colours(self):
        return sorted(set(self.g.flatten()) - {'.'})


def zoom(im, k):
    return im.resize((im.width * k, im.height * k), Image.NEAREST)
