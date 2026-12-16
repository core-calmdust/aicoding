# GHOST TRAIN (PC Engine): shared helpers for turning RGB(A) pictures into PC Engine tiles.
# Colours are 9-bit (3 bits a channel, GGGRRRBBB in the VCE); a tile is 8×8 with one 16-colour palette; entry 0 of
# every palette is the backdrop (transparent).
import numpy as np

def q9(rgb):
    """8-bit RGB array (...,3) -> 3-bit levels (...,3)"""
    return (rgb.astype(np.int32) * 7 + 127) // 255

def vce(c):
    r, g, b = c
    return (g << 6) | (r << 3) | b

def tiles_of(idx, w, h):
    """an (h,w) array of colour keys -> list of (ty,tx,8x8 block)"""
    out = []
    for ty in range(0, h, 8):
        for tx in range(0, w, 8):
            out.append((ty // 8, tx // 8, idx[ty:ty + 8, tx:tx + 8]))
    return out

def assign_palettes(sets, free, maxpal, fixed=()):
    """sets: list of frozensets of colour keys (one per tile, without the backdrop). Greedy: big sets first, each goes to
    the palette it fits with the fewest new colours. Returns (palettes [list of sets], choice per tile)."""
    order = sorted(range(len(sets)), key=lambda i: -len(sets[i]))
    pals = []
    choice = [None] * len(sets)
    for i in order:
        s = sets[i] - set(fixed)
        best, bc = None, None
        for p, P in enumerate(pals):
            new = len(s - P)
            if len(P) + new <= free and (bc is None or new < bc):
                best, bc = p, new
                if new == 0: break
        if best is None:
            if len(s) > free: raise ValueError('tile with %d colours > %d' % (len(s), free))
            pals.append(set()); best = len(pals) - 1
        pals[best] |= s
        choice[i] = best
    if len(pals) > maxpal: raise ValueError('%d palettes > %d' % (len(pals), maxpal))
    return pals, choice

def planar(block, lut):
    """8x8 block of colour keys -> 16 words (PCE BG tile: plane0/1 rows, then plane2/3 rows)"""
    w = []
    px = [[lut[block[y][x]] for x in range(8)] for y in range(8)]
    for half in (0, 1):
        for y in range(8):
            lo = hi = 0
            for x in range(8):
                c = px[y][x]
                if (c >> (half * 2)) & 1: lo |= 0x80 >> x
                if (c >> (half * 2 + 1)) & 1: hi |= 0x80 >> x
            w.append(lo | (hi << 8))
    return w
