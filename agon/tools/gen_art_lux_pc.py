#!/usr/bin/env python3
"""The faces of the four premium 3D piece sets of Agon (2026-12-10; atlas/models/agon.js SETS):
  img/3p-<set>-<1|2>-<g|q>-c|n|r.webp  512 px: albedo, normal map, G roughness / B metalness
  g: the guard's face disc (the tile's inscribed circle = the face's edge); q: the queen's hexagonal top (pointy-top, the tile's
  height = its corner-to-corner size). 1 = White (the light side), 2 = Black.
  onyx    white / black onyx, a gold ring and a pietra dura flower (carnelian petals, green jasper leaves, a Siena heart)
  mosaic  holly / rosewood, a ring of Tunbridge tesserae round a mosaic rose; the queens a mosaic crown on ebony tesserae
  boulle  Boulle work: White brass with a red-shell fleuron, Black red shell with a brass fleuron (one cut, two panels)
  enamel  oyster-white / midnight-blue enamel over a guilloché sunburst, gold wires; seed pearls round the queens"""
import os, math
import numpy as np
from scipy.ndimage import gaussian_filter, distance_transform_edt
import gen_art as GA
from gen_art import C, smooth, mix, OUT
import gen_art_lux as LX

NP = 512
yy, xx = np.mgrid[0:NP, 0:NP].astype(float) + .5
X, Y = xx - NP / 2, yy - NP / 2
RR = np.hypot(X, Y) / (NP / 2)          # 1 at the guard face's edge
AN = np.arctan2(Y, X)
SH = (NP, NP)


def hex_sd():
    """pointy-top hexagon of circumradius NP/2: + inside, in units of the tile's half-size."""
    px, py = np.abs(X) / (NP / 2), np.abs(Y) / (NP / 2)
    # distance to the edges of a pointy-top hexagon with circumradius 1: apothem .866 on the vertical sides
    d1 = .866 - px
    d2 = .866 - (px * .5 + py * .866)
    return np.minimum(d1, d2)


HSD = hex_sd()


def save(arr, name):
    LX.save(arr, name, 90)


def maps(name, alb, h, rough, metal, k=1.0):
    gy, gx = np.gradient(gaussian_filter(h, .8))
    n = np.dstack([-gx * k, gy * k, np.ones_like(h)]); n /= np.linalg.norm(n, axis=2, keepdims=True)
    save(alb, f'{name}-c.webp'); save((n * .5 + .5) * 255, f'{name}-n.webp')
    save(np.dstack([np.full(SH, 255.), np.clip(rough, 0, 1) * 255, np.clip(metal, 0, 1) * 255]), f'{name}-r.webp')


def nz(s, a=1.0, aniso=None):
    return GA.noise(SH, s, a, aniso=aniso)


def onyx(light):
    w = nz(0, 1, (20, 60)) * 5 + nz(8, .8)
    band = .5 + .5 * np.sin(Y / 11 + w + X / 60)
    if light:
        return mix(C('#e9e4d8'), C('#fbf8f1'), .35 + .4 * band + .1 * nz(10)), .1
    return mix(C('#08080a'), C('#1d1c21'), .35 + .35 * band + .1 * nz(10)), .08


def flower(scale=1.0):
    """masks of a small pietra dura flower: petals, leaves, heart."""
    cv = LX.Canvas(NP, 3)
    c = NP / 2
    def petals(d, P, ss):
        for k in range(6):
            a = -math.pi / 2 + k * math.pi / 3
            LX.tear(d, P, ss, c + math.cos(a) * 14 * scale, c + math.sin(a) * 14 * scale, a, 92 * scale, 34 * scale)
    def leaves(d, P, ss):
        for k in range(6):
            a = -math.pi / 2 + math.pi / 6 + k * math.pi / 3
            LX.tear(d, P, ss, c + math.cos(a) * 30 * scale, c + math.sin(a) * 30 * scale, a, 84 * scale, 16 * scale)
    pm, lm = cv.mask(petals, .6), cv.mask(leaves, .6)
    hm = cv.mask(lambda d, P, ss: LX.dot(d, P, ss, c, c, 24 * scale), .6)
    return pm * (1 - hm), lm * (1 - pm), hm


def shade_el(m, col, R=18):
    return LX.stone_shade(m, col, R)


def set_onyx(light, queen):
    GA.seed(900 + light * 2 + queen)
    alb, rgh = onyx(light)
    h = np.zeros(SH); metal = np.zeros(SH); rough = np.full(SH, rgh)
    gold = mix(C('#a47a30'), C('#f0d080'), .6 + .2 * nz(2))
    if not queen:
        ring = smooth(.012, .004, np.abs(RR - .84))
        pm, lm, hm = flower(.95)
        LX.SH = SH
        car = mix(C('#b23a12'), C('#e8743a'), .5 + .2 * nz(12))
        alb = mix(alb, shade_el(lm, mix(C('#1f4a2a'), C('#5a9a50'), .5 + .2 * nz(8))), lm)
        alb = mix(alb, shade_el(pm, car), pm)
        alb = mix(alb, shade_el(hm, mix(C('#e8c860'), C('#a8801f'), .5)), hm)
        joint = (pm + lm + hm) * (1 - (pm + lm + hm)) * 4
        h -= np.clip(joint, 0, 1) * .5
    else:
        ring = smooth(.012, .004, np.abs(HSD - .07))
    alb = mix(alb, gold, ring); metal = np.maximum(metal, ring); rough = rough * (1 - ring) + .25 * ring; h += ring * .8
    return alb, h, rough, metal


def tess(lab_fn, t, ground):
    """tesserae of t px over the tile; lab_fn(u, v) → a palette key or '' (u, v in the tile's half-size units)."""
    n = int(NP / t)
    lab = np.full((n, n), '', dtype=object)
    for i in range(n):
        for j in range(n):
            u, v = ((j + .5) * t - NP / 2) / (NP / 2), ((i + .5) * t - NP / 2) / (NP / 2)
            lab[i, j] = lab_fn(u, v)
    return LX.tess_render(lab, t, 0, 0, shape=SH, seedv=int(t * 13))


def set_mosaic(light, queen):
    GA.seed(910 + light * 2 + queen)
    big = (NP, NP)
    if light: wd, hw = GA.wood(big, 6, C('#f2ede0'), C('#e2d8c2'), C('#c9bc9c'), warp=8, pore=.1)
    else: wd, hw = GA.wood(big, 5, C('#4a1c12'), C('#2e100a'), C('#120604'), warp=10, pore=.45)
    alb = wd.copy(); h = hw * .5; rough = np.full(SH, .3); metal = np.zeros(SH)
    if not queen:
        tt = 6 / 256                       # a tessera in half-size units
        def lab(u, v):
            r = math.hypot(u, v); a = math.atan2(v, u)
            if r < .5:
                c = LX.tess_rose(r / .5, a)
                if c: return c
            if r < .82:   # a wreath of leaves on ebony, yellow buds between
                for k in range(8):
                    la = k * math.pi / 4 + math.pi / 8
                    pu = u * math.cos(la) + v * math.sin(la); pv = -u * math.sin(la) + v * math.cos(la)
                    lc = LX.tess_leaf(pu - .47, pv, .32, .085, tt)
                    if lc: return lc
                    if math.hypot(pu - .72, pv + .17) < .045: return 'y'
                return 'k'
            if r < .88: return 'y'
            return ''
        a_, h_, m_ = tess(lab, 6, 'k')
    else:
        def lab(u, v):
            r = math.hypot(u, v)
            # a hexagonal panel of ebony tesserae with a yellow border; a crown of yellow (gold) with red jewels inside
            hs = .866 - max(abs(u), abs(u) * .5 + abs(v) * .866)
            if hs < .1: return ''
            if hs < .16: return 'y'
            cx, cy = u / .8, (v - .1) / .8
            # the crown: a band and five points
            if -.05 < cy < .2 and abs(cx) < .6: return 'r1' if abs(cy - .075) < .05 and abs((cx * 5) % 1 - .5) < .2 else 'y'
            if -.62 < cy <= -.05 and abs(cx) < .62:
                pts = [-.58, -.29, 0, .29, .58]; hts = [-.45, -.35, -.62, -.35, -.45]
                for px, ht in zip(pts, hts):
                    if abs(cx - px) < .1 * (cy - ht) / (-.05 - ht) + .02 and cy > ht: return 'y'
                    if math.hypot(cx - px, cy - ht + .06) < .07: return 'w'
            return 'k'
        a_, h_, m_ = tess(lab, 8, 'k')
    alb = mix(alb, a_, m_); h = h * (1 - m_) + h_ * m_
    # a holly / ebony stringing round the mosaic
    ring = smooth(.012, .004, np.abs((RR if not queen else 1 - HSD / .866) - (.88 if not queen else .78)))
    alb = mix(alb, C('#151110') if light else C('#efe8d6'), ring)
    return alb, h, rough, metal


def set_boulle(light, queen):
    """Boulle work, the two panels of one cut: White a brass face with the fleuron of red shell let into it (contre-partie),
    Black a face of red shell with the brass fleuron (première-partie); an engraved brass ring and a pewter line round both."""
    GA.seed(920 + light * 2 + queen)
    r = RR if not queen else (1 - HSD / .866)
    shell = LX.tortoiseshell(SH, 941 + light + 2 * queen, 1.5)
    shell = np.clip(mix(shell, C('#c8501e'), .22) * 1.12, 0, 255)      # the pieces' shell chosen clear and bright (they stand out on the board)
    brass = mix(C('#b48a36'), C('#f2d27c'), np.clip(.55 + .12 * nz(30) + .08 * nz(2), 0, 1))
    pewter = mix(C('#8e8f8c'), C('#c9cac4'), .55 + .1 * nz(20))
    k = 256 / 40 * (.66 if not queen else .6)
    fl = LX.boulle_stamp(256, k)
    if light: bm = 1 - fl
    else: bm = fl.copy()
    ring = smooth(.02, .008, np.abs(r - .86))       # a brass ring (on the shell) / a shell line (in the brass)
    pew = smooth(.012, .005, np.abs(r - .93))
    if light: bm = bm * (1 - ring)
    else: bm = np.maximum(bm, ring)
    bm = bm * (1 - pew)
    eng = LX.engraved(bm, 3.0) if False else None
    dt = distance_transform_edt(bm > .5)
    eng = smooth(1.2, 0, np.abs(dt - 6.0)) * (bm > .5)
    alb = mix(shell, brass, bm); alb = mix(alb, pewter, pew)
    alb = mix(alb, C('#2a1a0a'), eng * .7)
    cut = np.clip(np.abs(gaussian_filter(bm, 1.0) - bm) * 5, 0, 1)
    alb = mix(alb, C('#140804'), cut * .45)
    metal = np.clip(bm + pew, 0, 1) * .95
    rough = .1 * (1 - metal) + (.3 + .05 * nz(3)) * metal + eng * .15
    h = -eng * .8 - cut * .3
    return alb, h, rough, metal


def set_enamel(light, queen):
    GA.seed(930 + light * 2 + queen)
    r = RR if not queen else (1 - HSD / .866)
    sun = (.5 + .5 * np.cos(AN * 56)) ** 1.5
    wav = .5 + .5 * np.sin(r * 60 + 2 * np.sin(AN * 8))
    cut = 1 - (sun * .8 if not queen else wav * .7)
    if light: alb = mix(mix(C('#fbf7f0'), C('#d8d2dc'), cut * .7), C('#f2e4e4'), .12)
    else: alb = mix(C('#3554b8'), C('#070d36'), .35 + .6 * cut)
    h = np.zeros(SH); rough = np.full(SH, .05); metal = np.zeros(SH)
    gold = mix(C('#b48b3a'), C('#f6dc8e'), .6 + .1 * nz(1))
    wires = smooth(.014, .006, np.abs(r - .7)) + smooth(.02, .01, np.abs(r - .97))
    rose = smooth(.12, .1, r) * (not queen)
    gm = np.clip(wires + rose, 0, 1)
    alb = mix(alb, gold, gm); metal = np.maximum(metal, gm); rough = rough * (1 - gm) + .2 * gm; h += gm * 1.0
    if not queen:   # a gold rosette of eight petals in the middle
        pet = smooth(.2, .17, r * (1 - .35 * np.abs(np.cos(AN * 4))))
        alb = mix(alb, gold * (.8 + .3 * (1 - r / .2))[..., None], pet); metal = np.maximum(metal, pet); rough = rough * (1 - pet) + .2 * pet
        h += pet * 1.5
    else:   # seed pearls round the hexagon, inside the outer wire
        cen = []
        for k in range(6):
            a0 = -math.pi / 2 + k * math.pi / 3; a1 = a0 + math.pi / 3
            p0 = np.array([math.cos(a0), math.sin(a0)]) * .83; p1 = np.array([math.cos(a1), math.sin(a1)]) * .83
            for j in range(7): cen.append(p0 + (p1 - p0) * j / 7)
        cen = np.array(cen) * NP / 2 + NP / 2
        from scipy.spatial import cKDTree
        dd, _ = cKDTree(cen).query(np.column_stack([xx.ravel(), yy.ravel()]))
        dd = dd.reshape(SH) / 15.0
        pm = smooth(1.05, .9, dd); ph = np.sqrt(np.clip(1 - dd ** 2, 0, 1))
        alb = mix(alb, mix(C('#e6d8cc'), C('#fffaf2'), ph), pm); metal *= 1 - pm; rough = rough * (1 - pm) + .2 * pm
        h += pm * ph * 4
    return alb, h, rough, metal


SETS = {'onyx': set_onyx, 'mosaic': set_mosaic, 'boulle': set_boulle, 'enamel': set_enamel}


def main(only=None):
    for s, fn in SETS.items():
        if only and s not in only: continue
        for light in (True, False):
            for queen in (False, True):
                alb, h, rough, metal = fn(light, queen)
                maps(f'3p-{s}-{1 if light else 2}-{"q" if queen else "g"}', alb, h, rough, metal, k=1.4)


if __name__ == '__main__':
    import sys
    main(sys.argv[1:] or None)
