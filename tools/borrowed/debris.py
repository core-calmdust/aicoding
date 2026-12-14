"""BORROWED TIME — debris that reads as real stuff (こあ2 2026-12-14 "ガラスや各種破片類がもっと遥かにリアルになる方が良い").

Every piece is a small solid — an irregular slab of glass, a folded scrap of car body, a brick chunk, a splinter — built
in 3D (a polygon given a thickness, panels folded along a crease, wood and paper banded with grain or print) and
rendered at 4x, then brought down to the pixel grid by coverage. Each piece has 12 frames tumbling about its own
random axis, so it foreshortens, shows its edge, flips to its other face (car paint / bare primer) and catches the
light on the way round — glass and metal flash white for a frame when their face turns to the lamp. Two more frames
show it lying on the pavement, seen from the game's slightly raised eye, with a contact shadow under it.

Light from the upper left and a little in front, as everywhere in the game. No black outline (that is for characters
and shootable props): solids get an inner rim one tone darker, glass gets a bright edge instead.

Keys: g.<mat>.<variant>.<0..11> tumbling (anchor at the centre), g.<mat>.<variant>.L<0..1> lying (anchor at the
ground contact). game.js DEB lists the variants per material and their physics."""
import math
import zlib
import numpy as np
from PIL import Image, ImageDraw
from kit import hx as _hx4


def hx(h):
    return _hx4(h)[:3]

SS = 4
NFR = 12
L = np.array([-0.55, -0.7, 0.55]); L /= np.linalg.norm(L)
V = np.array([0.0, 0.0, 1.0])
H = (L + V) / np.linalg.norm(L + V)


def _rot(axis, a):
    x, y, z = axis / np.linalg.norm(axis)
    c, s, C = math.cos(a), math.sin(a), 1 - math.cos(a)
    return np.array([[c + x * x * C, x * y * C - z * s, x * z * C + y * s],
                     [y * x * C + z * s, c + y * y * C, y * z * C - x * s],
                     [z * x * C - y * s, z * y * C + x * s, c + z * z * C]])


def _clip(poly, k, keep_less):
    """clip a 2D polygon by the line x = k"""
    out = []
    n = len(poly)
    for i in range(n):
        a, b = poly[i], poly[(i + 1) % n]
        ia = (a[0] <= k) if keep_less else (a[0] >= k)
        ib = (b[0] <= k) if keep_less else (b[0] >= k)
        if ia:
            out.append(a)
        if ia != ib:
            t = (k - a[0]) / (b[0] - a[0])
            out.append((k, a[1] + (b[1] - a[1]) * t))
    return out


# ---------------------------------------------------------------- materials
# ramp: dark → light. alpha: the face's opacity (glass is see-through). spec: how hard it flashes. rim: inner rim.
MAT = {
    'glass': dict(ramp=['#0c2430', '#1a4454', '#327484', '#62aebe', '#a6e2ec'], alpha=150, edge='#c8fff0', spec=1.0, rim='glass'),
    'cglass': dict(ramp=['#101c2c', '#22364e', '#3e5a7a', '#6e90b0', '#b0d0e8'], alpha=190, edge='#d8f0ff', spec=1.0, rim='glass'),
    'amber': dict(ramp=['#2a1206', '#5a2a0c', '#8e4a14', '#c47a2a', '#f0b860'], alpha=185, edge='#ffe0a0', spec=1.0, rim='glass'),
    'paint': dict(ramp=['#1a0810', '#34101e', '#5a1e2c', '#86343e', '#c0646a'], back=['#24242a', '#3e3e46', '#62626c', '#8e8e98', '#bcbcc6'],
                  spec=0.75, rim='dark'),
    'metal': dict(ramp=['#16181e', '#343844', '#5c6274', '#9298aa', '#d0d4e0'], spec=0.9, rim='dark', rust=0.12),
    'chrome': dict(ramp=['#20222a', '#4a4e5c', '#8a90a2', '#c8ccd8', '#f4f6ff'], spec=1.0, rim='dark'),
    'brass': dict(ramp=['#3a2808', '#7a5418', '#c8902a', '#ffd060', '#fff4c0'], spec=1.0, rim='dark'),
    'brick': dict(ramp=['#260c08', '#521e18', '#863828', '#b4583e', '#d8805c'], spec=0.05, rim='dark', fleck=('#b0a28c', 0.10)),
    'conc': dict(ramp=['#24222a', '#44404a', '#68626e', '#948e9a', '#c0bac6'], spec=0.05, rim='dark', fleck=('#2c2a30', 0.12)),
    'wood': dict(ramp=['#26140a', '#4a2a16', '#7a4a24', '#a8703a', '#d8a464'], spec=0.08, rim='dark'),
    'paper': dict(ramp=['#3a342c', '#7a7062', '#b4aa94', '#dcd0b4', '#fff8e8'], spec=0.0, rim='none'),
    'neon': dict(ramp=['#5a0a30', '#a01860', '#ff4ab0', '#ff9ad8', '#ffeaf6'], alpha=235, edge='#fff0fa', spec=0.6, rim='glass', glow=0.55),
    'tyre': dict(ramp=['#0e0c10', '#1c1820', '#2e2a32', '#46404a', '#625a66'], spec=0.15, rim='dark'),
}


def _tone(m, n, back=False, band=0):
    """face colour from its normal: ambient + Lambert, quantised to the 5-step ramp, plus a band offset (grain/print)"""
    ramp = m['back'] if back and 'back' in m else m['ramp']
    d = max(0.0, float(n @ L))
    v = 0.22 + 0.78 * d + m.get('glow', 0)
    i = int(round(v * 4)) + band
    i = max(0, min(4, i))
    return ramp[i]


# ---------------------------------------------------------------- geometry
class Piece:
    """faces: list of (verts Nx3 local, kind, band) — kind 'top' / 'bot' / 'side'"""
    def __init__(self, mat):
        self.mat, self.faces = mat, []

    def slab(self, poly, th, bands=None, xform=None):
        """extrude a 2D polygon by th; bands=(n, offsets): split the faces into n bands along x (grain, print)"""
        z0, z1 = -th / 2, th / 2
        pieces = [(poly, 0)]
        if bands:
            n, offs = bands
            xs = [p[0] for p in poly]
            a, b = min(xs), max(xs)
            pieces = []
            for k in range(n):
                q = _clip(_clip(poly, a + (b - a) * k / n, False), a + (b - a) * (k + 1) / n, True)
                if len(q) >= 3:
                    pieces.append((q, offs[k % len(offs)]))
        T = xform or (lambda v: v)
        for q, bd in pieces:
            self.faces.append((T(np.array([(x, y, z1) for x, y in q])), 'top', bd, self.mat))
            self.faces.append((T(np.array([(x, y, z0) for x, y in q[::-1]])), 'bot', bd, self.mat))
        n = len(poly)
        for i in range(n):
            (ax, ay), (bx, by) = poly[i], poly[(i + 1) % n]
            self.faces.append((T(np.array([(ax, ay, z0), (bx, by, z0), (bx, by, z1), (ax, ay, z1)])), 'side', 0, self.mat))
        return self


def _poly(rng, r, n, stretch=1.0, jag=0.35):
    angs = np.sort(rng.uniform(0, math.tau, n))
    pts = []
    for a in angs:
        rr = r * rng.uniform(1 - jag, 1.0)
        pts.append((math.cos(a) * rr * stretch, math.sin(a) * rr))
    return pts


def shard(rng, r):
    """a glass shard: a long sliver or a sharp wedge — never a tidy shape"""
    kind = rng.integers(3)
    if kind == 0:       # sliver
        L_ = r * rng.uniform(1.3, 1.8); w = r * rng.uniform(0.25, 0.45)
        return [(-L_, rng.uniform(-w, w) * 0.3), (L_ * rng.uniform(0.1, 0.5), -w), (L_, w * rng.uniform(-0.2, 0.4)), (L_ * rng.uniform(-0.3, 0.2), w)]
    if kind == 1:       # wedge (a triangle with one long point)
        return [(-r * 1.2, -r * 0.2), (r * rng.uniform(0.5, 1.1), -r * rng.uniform(0.5, 0.9)), (r * rng.uniform(0.2, 0.8), r * rng.uniform(0.4, 0.9))]
    return _poly(rng, r, 5, rng.uniform(1.1, 1.6), 0.55)


# ---------------------------------------------------------------- rendering
def _render(piece, R, size, lying=False):
    m = MAT[piece.mat]
    W = size * SS
    img = Image.new('RGBA', (W, W), (0, 0, 0, 0))
    dr = ImageDraw.Draw(img)
    polys = []
    for verts, kind, band, fm in piece.faces:
        m = MAT[fm]
        P = verts @ R.T
        n = np.cross(P[1] - P[0], P[2] - P[0])
        ln = np.linalg.norm(n)
        if ln < 1e-6:
            continue
        n /= ln
        glassy = m.get('alpha') is not None
        if n[2] < 0 and not glassy:
            continue                                    # back faces of a solid
        if glassy and kind == 'bot':
            continue                                    # see-through: draw the near face and the edges only
        polys.append((P[:, 2].mean(), P, n, kind, band, fm))
    polys.sort(key=lambda t: t[0])
    for _, P, n, kind, band, fm in polys:
        m = MAT[fm]
        nn = n if n[2] >= 0 else -n
        if m.get('alpha') is not None:
            if kind == 'side':
                col = hx(m['edge']); a = 235
            else:
                col = hx(_tone(m, nn)); a = m['alpha']
                fres = 1 - abs(nn[2])                    # glancing glass is brighter and more opaque
                a = int(min(255, a + fres * 90))
        else:
            back = (kind == 'bot') != (n[2] < 0)
            col = hx(_tone(m, nn, back=(kind == 'bot'), band=band + (-1 if kind == 'side' else 0)))
            a = 255
        sp = max(0.0, float(nn @ H)) ** 24 * m['spec']
        if sp > 0.55 and m['spec'] >= 0.9:
            col = hx('#ffffff'); a = 255
        elif sp > 0.25:
            col = tuple(int(c + (255 - c) * 0.5) for c in col); a = max(a, 220)
        pts = [((x + size / 2) * SS, (y + size / 2) * SS) for x, y, _ in P]
        dr.polygon(pts, fill=col + (a,))
    m = MAT[piece.mat]
    a = np.array(img)
    # down to pixels by coverage: a pixel exists if 40% of its 4x4 block is covered; it takes the block's centre-most colour
    blk = a.reshape(size, SS, size, SS, 4).transpose(0, 2, 1, 3, 4).reshape(size, size, SS * SS, 4)
    cov = (blk[..., 3] > 0).sum(-1)
    order = sorted(range(SS * SS), key=lambda i: (abs(i // SS - 1.5) + abs(i % SS - 1.5), i))
    out = np.zeros((size, size, 4), np.uint8)
    for i in order[::-1]:
        px = blk[:, :, i]
        ok = px[..., 3] > 0
        out[ok] = px[ok]
    out[cov < SS * SS * 0.4] = 0
    if not out[..., 3].any():                           # a speck seen edge-on still shows as one pixel
        c = size // 2
        out[c, c] = hx(m['ramp'][2]) + (255,)
    # rims
    op = out[..., 3] > 0
    nb = np.zeros_like(op)
    nb[1:] |= ~op[:-1]; nb[:-1] |= ~op[1:]; nb[:, 1:] |= ~op[:, :-1]; nb[:, :-1] |= ~op[:, 1:]
    nb[0] = nb[-1] = True; nb[:, 0] = nb[:, -1] = True
    edge = op & nb
    if m['rim'] == 'dark':
        dk = hx(m['ramp'][0])
        # the rim on the shadow side (lower right) goes darkest, the lit side keeps its tone
        sh = edge & (np.roll(~op, -1, 0) | np.roll(~op, -1, 1))
        for y, x in zip(*np.where(sh)):
            out[y, x, :3] = [int(c * 0.55 + d * 0.45) for c, d in zip(out[y, x, :3], dk)]
        # and the edge toward the lamp catches a thin highlight, so the piece holds its shape against a dark street
        lt = hx(m['ramp'][4])
        lit = edge & ~sh & (np.roll(~op, 1, 0) | np.roll(~op, 1, 1))
        for y, x in zip(*np.where(lit)):
            out[y, x, :3] = [int(c * 0.6 + d * 0.4) for c, d in zip(out[y, x, :3], lt)]
    elif m['rim'] == 'glass':
        ed = hx(m['edge'])
        lit = edge & (np.roll(~op, 1, 0) | np.roll(~op, 1, 1))    # the upper-left edge catches the light
        out[lit, :3] = ed; out[lit, 3] = np.maximum(out[lit, 3], 230)
    # specks: flecks of mortar on brick, grit on concrete, rust on steel
    fl = m.get('fleck') or (('#8a4a22', m['rust']) if m.get('rust') else None)
    if fl:
        rng = np.random.default_rng(int(abs(R).sum() * 1000) % 2 ** 31)
        sp = op & ~edge & (rng.random(op.shape) < fl[1])
        out[sp, :3] = hx(fl[0])
    if lying:
        # the contact shadow on the wet pavement under it
        cols = np.where(op.any(0))[0]
        for x in cols:
            y = np.where(op[:, x])[0].max()
            if y + 1 < size and out[y + 1, x, 3] == 0:
                out[y + 1, x] = (12, 8, 16, 120)
    return Image.fromarray(out, 'RGBA')


def frames(piece, size, seed):
    """12 tumbling frames + 2 lying frames"""
    rng = np.random.default_rng(seed)
    axis = rng.normal(size=3); axis[2] *= 0.6
    R0 = _rot(rng.normal(size=3), rng.uniform(0, math.tau))
    fly = [_render(piece, _rot(axis, k * math.tau / NFR) @ R0, size) for k in range(NFR)]
    lie = []
    for k in range(2):
        R = _rot(np.array([1.0, 0, 0]), math.radians(62)) @ _rot(np.array([0, 0, 1.0]), rng.uniform(0, math.tau))
        if rng.random() < 0.5 and piece.mat in ('paint',):
            R = R @ _rot(np.array([1.0, 0, 0]), math.pi)        # face down: the primer side up
        lie.append(_render(piece, R, size, lying=True))
    return fly, lie


# ---------------------------------------------------------------- the catalogue
def catalogue():
    """mat → list of (Piece, canvas size)"""
    C = {}
    rng = np.random.default_rng(2026)

    def add(mat, p, size):
        C.setdefault(mat, []).append((p, size))

    for r in (1.6, 2.0, 2.4, 3.0, 3.6, 4.2, 5.0, 5.8):          # window glass: slivers and wedges, small to big
        add('glass', Piece('glass').slab(shard(rng, r), 0.7), int(r * 3.2) + 4)
    for r in (1.0, 1.2, 1.5):                                  # car safety glass: little crazed cubes
        add('cglass', Piece('cglass').slab(_poly(rng, r, 4, 1.0, 0.15), r * 1.3), 7)
    for r in (2.6, 3.4):                                       # car glass slabs that held together
        add('cglass', Piece('cglass').slab(shard(rng, r), 0.8), int(r * 3.2) + 4)
    for r in (1.8, 2.4, 3.0):                                  # bottle glass: curved-ish amber pieces
        add('amber', Piece('amber').slab(shard(rng, r), 0.9), int(r * 3.2) + 4)
    for r in (3.0, 3.8, 4.6, 5.6):                             # scraps of car body, folded along a crease
        poly = _poly(rng, r, 6, rng.uniform(1.1, 1.5), 0.3)
        fx_ = rng.uniform(-0.3, 0.3) * r; fold = math.radians(rng.uniform(30, 70))
        Rf = _rot(np.array([0, 1.0, 0]), fold)
        p = Piece('paint')
        left, right = _clip(poly, fx_, True), _clip(poly, fx_, False)
        if len(left) >= 3:
            p.slab(left, 0.6)
        if len(right) >= 3:
            p.slab(right, 0.6, xform=lambda v, Rf=Rf, fx_=fx_: (v - [fx_, 0, 0]) @ Rf.T + [fx_, 0, 0])
        add('paint', p, int(r * 3.4) + 5)
    for r in (6.5, 8.0, 9.5):                                  # big car panels: a door skin, a wing, a bonnet corner
        poly = [(-r * 1.3, -r * 0.7), (r * 1.2, -r * 0.8), (r * 1.35, r * 0.5), (r * 0.4, r * 0.75), (-r * 1.2, r * 0.7)]
        fx_ = rng.uniform(-0.2, 0.3) * r; Rf = _rot(np.array([0, 1.0, 0]), math.radians(rng.uniform(20, 45)))
        p = Piece('paint')
        p.slab(_clip(poly, fx_, True), 0.7, bands=(4, (0, 0, 1, 0)))
        p.slab(_clip(poly, fx_, False), 0.7, bands=(3, (0, 1, 0)), xform=lambda v, Rf=Rf, fx_=fx_: (v - [fx_, 0, 0]) @ Rf.T + [fx_, 0, 0])
        add('panel', p, int(r * 3.0) + 6)
    wheel = Piece('tyre').slab([(math.cos(k * math.pi / 5) * 5.2, math.sin(k * math.pi / 5) * 5.2) for k in range(10)], 3.0, bands=(5, (0, 1, 0, 1, 0)))
    hub = Piece('chrome').slab([(math.cos(k * math.pi / 4) * 2.6, math.sin(k * math.pi / 4) * 2.6) for k in range(8)], 3.4)
    wheel.faces += hub.faces
    add('wheel', wheel, 17)                                    # a wheel torn off, still with its hubcap
    for r in (2.4, 3.2, 4.2):                                  # grey steel: torn sheet with a bend
        poly = _poly(rng, r, 5, 1.3, 0.4)
        fx_ = 0.0; Rf = _rot(np.array([0, 1.0, 0]), math.radians(rng.uniform(25, 55)))
        p = Piece('metal')
        p.slab(_clip(poly, fx_, True), 0.6, bands=(3, (0, 0, -1)))
        p.slab(_clip(poly, fx_, False), 0.6, bands=(3, (0, -1, 0)), xform=lambda v, Rf=Rf: v @ Rf.T)
        add('metal', p, int(r * 3.4) + 5)
    add('metal', Piece('chrome').slab([(-4.5, -0.8), (4.5, -0.8), (4.5, 0.8), (-4.5, 0.8)], 1.2, bands=(2, (1, 0))), 14)   # a strip of bumper chrome
    for r in (1.1, 1.5):                                       # bolts and nuts
        hexa = [(math.cos(k * math.pi / 3) * r, math.sin(k * math.pi / 3) * r) for k in range(6)]
        add('bolt', Piece('metal').slab(hexa, r * 1.2), 7)
    add('case', Piece('brass').slab([(-1.6, -0.6), (1.6, -0.6), (1.6, 0.6), (-1.6, 0.6)], 1.2, bands=(4, (1, 0, 0, -1))), 8)
    for r in (2.0, 2.6, 3.2, 4.0):                             # brick chunks: chunky, with a mortar face
        add('brick', Piece('brick').slab(_poly(rng, r, 5, 1.35, 0.3), r * 1.1, bands=(4, (0, 0, 0, 2))), int(r * 3.4) + 4)
    for r in (1.6, 2.4, 3.2):                                  # concrete lumps
        add('conc', Piece('conc').slab(_poly(rng, r, 6, 1.1, 0.4), r * 1.0), int(r * 3.2) + 4)
    for ln, w in ((4.0, 0.8), (5.0, 1.0), (6.5, 0.9), (8.0, 1.2)):   # splinters: long, grained, a split point
        poly = [(-ln, 0), (-ln * 0.4, -w), (ln * 0.6, -w * 0.8), (ln, -w * 0.1), (ln * 0.7, w), (-ln * 0.5, w * 0.7)]
        add('wood', Piece('wood').slab(poly, w * 0.9, bands=(6, (0, -1, 0, 0, -1, 1))), int(ln * 2.4) + 4)
    add('wood', Piece('wood').slab([(-5, -1.6), (5, -1.6), (5.6, 0.4), (4.4, 1.6), (-5, 1.6)], 1.2, bands=(7, (0, -1, 0, 1, 0, -1, 0))), 16)   # a plank end
    for r in (2.4, 3.0, 3.6):                                  # sheets of paper, printed lines
        add('paper', Piece('paper').slab([(-r, -r * 1.2), (r, -r * 1.25), (r * 1.05, r * 1.2), (-r, r * 1.2)], 0.25,
                                         bands=(5, (0, -1, 0, -1, 0))), int(r * 3.4) + 4)
    for ln in (3.0, 4.0, 5.0):                                 # neon tube pieces
        add('neon', Piece('neon').slab([(-ln, -0.8), (ln, -0.8), (ln * 1.05, 0.2), (ln, 0.8), (-ln, 0.8)], 1.6), int(ln * 2.4) + 5)
    add('tyre', Piece('tyre').slab(_poly(rng, 3.2, 6, 1.5, 0.25), 1.6, bands=(4, (0, 1, 0, 1))), 14)          # a strip of tread
    return C


def build(add):
    """add(key, image, ax, ay) for every frame; returns {mat: variant count}"""
    counts = {}
    for mat, lst in catalogue().items():
        counts[mat] = len(lst)
        for vi, (p, size) in enumerate(lst):
            fly, lie = frames(p, size, zlib.crc32(mat.encode()) % 100000 + vi * 7919)
            for k, im in enumerate(fly):
                add('g.%s.%d.%d' % (mat, vi, k), im, size // 2, size // 2)
            for k, im in enumerate(lie):
                a = np.array(im)[..., 3] > 0
                ys = np.where(a.any(1))[0]
                bottom = int(ys.max()) if len(ys) else size // 2
                add('g.%s.%d.L%d' % (mat, vi, k), im, size // 2, bottom)
    return counts
