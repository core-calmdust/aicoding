# Painted motifs for the janggi boards (atlas/tools/janggi-tex.py): drawn with a jgtex_common.Painter in its own units,
# each centred at (cx, cy) and s across. Colours come in as a dict so one motif serves the horn panels and the celadon slip.
import math, numpy as np
from jgtex_common import bez, rot

def _outline(p, pts, w, c):
    p.line(pts + [pts[0]], w, c)
def petal(cx, cy, ang, ln, wd, n=18):
    """a petal from (cx, cy) outward at ang: a pointed teardrop"""
    pts = []
    for t in np.linspace(0, 1, n):
        r = ln * t; h = wd * math.sin(math.pi * t ** .8) * (1 - .35 * t)
        pts.append((r, h))
    for t in np.linspace(1, 0, n):
        r = ln * t; h = wd * math.sin(math.pi * t ** .8) * (1 - .35 * t)
        pts.append((r, -h))
    return rot(pts, cx, cy, ang)
def leaf(cx, cy, ang, ln, wd):
    pts = [(ln * t, wd * math.sin(math.pi * t)) for t in np.linspace(0, 1, 14)] + [(ln * t, -wd * math.sin(math.pi * t) * .8) for t in np.linspace(1, 0, 14)]
    return rot(pts, cx, cy, ang)

def peony(p, cx, cy, s, C, ink=None, lw=.006):
    for a in (-2.3, -.8, .9, 2.4):
        L = leaf(cx, cy, a, s * .5, s * .13); p.poly(L, C['leaf'])
        if ink: _outline(p, L, lw, ink)
    for ring, (k, n, col) in enumerate(((.42, 8, C['petal']), (.3, 7, C['petal2']), (.17, 6, C['petal']))):
        for i in range(n):
            a = i / n * 2 * math.pi + ring * .4
            pt = petal(cx, cy, a, s * k, s * k * .42); p.poly(pt, col)
            p.poly(petal(cx, cy, a, s * k * .72, s * k * .16), C.get('vein', C['petal2'] if col == C['petal'] else C['petal']))
            if ink: _outline(p, pt, lw, ink)
    p.disc(cx, cy, s * .06, C['heart'])
def lotus(p, cx, cy, s, C, ink=None, lw=.006):
    p.ell(cx, cy + s * .24, s * .34, s * .09, 0, C['leaf'])
    if ink: p.line([(cx - s * .34, cy + s * .24), (cx + s * .34, cy + s * .24)], lw, ink)
    for a, k, col in ((-2.6, .36, C['petal2']), (-.54, .36, C['petal2']), (-2.1, .42, C['petal']), (-1.04, .42, C['petal']), (-1.57, .46, C['petal'])):
        pt = petal(cx, cy + s * .2, a, s * k, s * .12); p.poly(pt, col)
        p.poly(petal(cx, cy + s * .2, a, s * k * .7, s * .045), C['petal2'] if col == C['petal'] else C['petal'])
        if ink: _outline(p, pt, lw, ink)
def crane(p, cx, cy, s, C, ink=(20, 16, 14), lw=.006, flip=1, ang=0):
    """a flying crane: body, two raised wings with dark primaries, the neck reaching forward, the red crown, the legs trailing"""
    def R(pts): return rot([(x * flip, y) for x, y in pts], cx, cy, ang * flip, s)
    for wing, sgn in ((C.get('wing2', C['body']), -1), (C['body'], 1)):
        w = [(-.05, 0), (-.12, -.18 * sgn - .02), (-.05, -.36 * sgn), (.06, -.42 * sgn), (.12, -.3 * sgn), (.08, -.1 * sgn), (.06, 0)]
        w = bez(w[0], w[1], w[2], w[3], 10) + bez(w[3], w[4], w[5], w[6], 10)
        p.poly(R(w), wing)
        tip = bez((-.05, -.3 * sgn), (-.02, -.38 * sgn), (.04, -.43 * sgn), (.08, -.4 * sgn), 8) + [(.1, -.3 * sgn), (.0, -.26 * sgn)]
        p.poly(R(tip), ink)
        if lw: _outline(p, R(w), lw, ink)
    body = bez((-.3, .02), (-.18, -.08), (.1, -.08), (.22, -.01), 12) + bez((.22, -.01), (.12, .07), (-.12, .08), (-.3, .02), 12)
    p.poly(R(body), C['body'])
    if lw: _outline(p, R(body), lw, ink)
    tail = [(-.3, .02), (-.4, -.01), (-.38, .05)]; p.poly(R(tail), ink)
    neck = bez((.2, -.02), (.3, -.06), (.36, -.1), (.44, -.1), 10)
    p.line(R(neck), .028 * s, ink, caps=True)
    p.line(R([(.44, -.1), (.56, -.07)]), .012 * s, C.get('beak', (90, 80, 60)))
    p.disc(*R([(.44, -.115)])[0], .02 * s, C.get('crown', (200, 40, 30)))
    p.line(R([(-.2, .03), (-.5, .12)]), .01 * s, ink); p.line(R([(-.2, .05), (-.48, .16)]), .01 * s, ink)
def cloud(p, cx, cy, s, C, ink=None, lw=.006, flip=1):
    """a ruyi cloud: three lobes curling in, a trailing tail"""
    col = C['cloud']
    lobes = [(-.18, .02, .16), (.02, -.08, .2), (.22, .03, .15)]
    for x, y, r in lobes: p.disc(cx + x * s * flip, cy + y * s, r * s, col)
    p.poly([(cx - .3 * s * flip, cy + .1 * s), (cx + .34 * s * flip, cy + .1 * s), (cx + .3 * s * flip, cy + .16 * s), (cx - .5 * s * flip, cy + .2 * s)], col)
    if ink:
        for x, y, r in lobes:
            pts = [(cx + (x + r * .55 * math.cos(t)) * s * flip, cy + (y + r * .55 * math.sin(t)) * s) for t in np.linspace(math.pi * .9, math.pi * 2.6, 16)]
            p.line(pts, lw, ink)
def butterfly(p, cx, cy, s, C, ink=None, lw=.006, ang=0):
    for sg in (-1, 1):
        for (x, y, rx, ry, a, col) in ((.16, -.12, .2, .12, -.5, C['wing']), (.12, .12, .13, .09, .5, C['wing2'])):
            p.ell(*rot([(x * sg, y)], cx, cy, ang, s)[0], rx * s, ry * s, ang + a * sg, col)
        for (x, y) in ((.2, -.14),):
            p.disc(*rot([(x * sg, y)], cx, cy, ang, s)[0], .045 * s, C['eye'])
    p.line(rot([(0, -.15), (0, .2)], cx, cy, ang, s), .04 * s, ink or C['eye'])
    for sg in (-1, 1): p.line(rot([(0, -.15), (.08 * sg, -.3)], cx, cy, ang, s), .012 * s, ink or C['eye'])
def pomegranate(p, cx, cy, s, C, ink=None, lw=.006):
    """a ripe pomegranate split open: the rind, the crown, the seeds packed in the opening"""
    for a in (-2.5, -.65): p.poly(leaf(cx, cy - s * .2, a, s * .34, s * .09), C['leaf'])
    p.disc(cx, cy + s * .04, s * .27, C['petal'])
    p.poly([(cx - s * .1, cy - s * .19), (cx - s * .06, cy - s * .33), (cx, cy - s * .26), (cx + s * .06, cy - s * .33), (cx + s * .1, cy - s * .19)], C['petal'])
    op = [(cx + s * (.02 + .2 * math.cos(t)), cy + s * (.06 + .17 * math.sin(t))) for t in np.linspace(0, 2 * math.pi, 28)]
    p.poly(op, C.get('pith', (246, 232, 200)))
    R = np.random.default_rng(int(cx * 97 + cy * 31) & 0xffff)
    for k in range(26):
        a = R.uniform(0, 6.28); r = math.sqrt(R.uniform(0, 1)) * .8
        x, y = cx + s * (.02 + .17 * r * math.cos(a)), cy + s * (.06 + .14 * r * math.sin(a))
        p.ell(x, y, s * .028, s * .022, a, C.get('seed', (176, 30, 40)))
    if ink:
        p.line(op + [op[0]], lw, ink); p.ring(cx, cy + s * .04, s * .27, lw, ink)
def taegeuk(p, cx, cy, r, c1=(178, 34, 30), c2=(30, 56, 120)):
    p.disc(cx, cy, r, c2)
    half = [(cx + r * math.cos(t), cy + r * math.sin(t)) for t in np.linspace(math.pi, 2 * math.pi, 30)]
    p.poly(half + [(cx, cy)], c1)
    p.disc(cx - r / 2, cy, r / 2, c1); p.disc(cx + r / 2, cy, r / 2, c2)
def lotus_rosette(p, cx, cy, r, rings, n=8):
    """연화머리초: concentric rings of petals, each ring a list of colours shading outward (휘); rings = [(r0, r1, cols)]"""
    for k, (r0, r1, cols) in enumerate(rings):
        m = n * (1 + (k > 0))
        for i in range(m):
            a = (i + .5 * (k % 2)) / m * 2 * math.pi
            for j, c in enumerate(cols):
                f = 1 - j / len(cols) * .55
                pt = petal(cx + math.cos(a) * r0 * r, cy + math.sin(a) * r0 * r, a, (r1 - r0) * r * f, (r1 - r0) * r * .36 * f * (2.2 if k == 0 else 1.2))
                p.poly(pt, c)
