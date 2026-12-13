"""load / patch / render a hand-painted grid (art/*.txt, one palette letter per pixel)"""
import numpy as np
from px4 import Canvas


def load(path, pal=None):
    rows = [r.rstrip('\n') for r in open(path) if r.strip('\n') != '']
    w = max(len(r) for r in rows)
    c = Canvas(w, len(rows), pal)
    c.stamp(0, 0, [r.ljust(w, '.') for r in rows])
    return c


def patch(c, x, y, rows):
    """overwrite exactly (including '.') — rows are painted over the grid"""
    for j, r in enumerate(rows):
        for i, ch in enumerate(r):
            if ch != ' ':
                c.g[y + j, x + i] = ch


def save(c, path):
    open(path, 'w').write('\n'.join(''.join(r) for r in c.g) + '\n')
