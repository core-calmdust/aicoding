# The janggi pieces' pictures (atlas/tools/janggi-tex.py): pc-<set> — 7 × 2 octagonal faces (row 0 Cho 楚, written in a running
# cursive hand; row 1 Han 漢, in a regular hand; columns: general, guard, elephant, horse, chariot, cannon, soldier), each face
# filling its 320 px cell (the octagon's flats on the cell's sides); pcs-<set> — the eight sides of the piece, unrolled
# (u round the piece, v up its side; the top half Cho, the bottom half Han). Each with a "-m" map (R height, G roughness, B metal).
import math, numpy as np
from scipy import ndimage
from PIL import Image
from jgtex_common import glyph, blur, smooth, fbm, vnoise, put, mmap
from xqtex_wood import wood as wood2

C = 320; R = C / 2
GL = ['楚士象马车包卒', '漢士象馬車包兵']   # (Cho's chariot and horse in the cursive's own forms 车 / 马, as the grass script writes them)
SETS = ['boxwood', 'horn', 'silk', 'dancheong', 'celadon', 'iron']
SQ2 = math.sqrt(2)
def xy():
    y, x = np.mgrid[0:C, 0:C].astype(np.float32) + .5; return x - R, y - R
def octd(x, y):
    """the octagon's 'radius' (its apothem through the point): the flats on the axes and the diagonals"""
    ax, ay = np.abs(x), np.abs(y); return np.maximum(np.maximum(ax, ay), (ax + ay) / SQ2)
def oct_ring(rr, wd):
    x, y = xy(); return np.clip(wd / 2 - np.abs(octd(x, y) - rr) + .5, 0, 1)
def oct_fill(rr):
    x, y = xy(); return np.clip(rr - octd(x, y) + .5, 0, 1)
def gmask(ch, kind, frac, bold=0, dy=0):
    g = glyph(ch, kind, round(C * frac * 2), bold * 2); g = g.resize((max(1, round(g.size[0] / 2)), max(1, round(g.size[1] / 2))), Image.LANCZOS)
    im = Image.new('L', (C, C), 0); im.paste(g, (round(R - g.size[0] / 2), round(R - g.size[1] / 2 + dy * C))); return np.asarray(im, np.float32) / 255
def glyph_of(col, k):
    ch = GL[col][k]
    if col == 0: return gmask(ch, 'cursive', .66 if k == 0 else .62, 1)
    return gmask(ch, 'kai', .62 if k == 0 else .58, 3)
def metal(h, w, base, seed, k=.16):
    br = vnoise(h, w, 50, 1.2, seed); cl = fbm(h, w, 40, 40, seed + 3, 3)
    return np.array(base, np.float32) * (.86 + (br - .5) * k + (cl - .5) * .2)[..., None]
GOLD = (236, 192, 104); SILVER = (226, 230, 236); COPPER = (214, 118, 78)
CHO_GREEN = np.array([22, 112, 78], np.float32); HAN_RED = np.array([186, 36, 26], np.float32)

def cell(s, col, k, seed):
    """→ rgb, rough, metal, height (C × C)"""
    x, y = xy(); h = w = C
    rough = np.full((h, w), .4, np.float32); met = np.zeros((h, w), np.float32); hg = np.zeros((h, w), np.float32)
    G = glyph_of(col, k); rgb = None
    def engrave(m, fill, depth=.7, r_=.35, soft=1.1):
        nonlocal rgb, rough, hg
        e = np.clip(blur(m, soft) * 1.25, 0, 1)
        rgb = rgb * (1 - e[..., None]) + np.asarray(fill, np.float32) * e[..., None]
        wall = np.clip(blur(m, 2.4) - m, 0, 1); rgb *= (1 - wall * .5)[..., None]
        rough = rough * (1 - e) + r_ * e; hg -= blur(m, 1.4) * depth
    def inlay(m, base, r_=.25, raise_=0, k_=.16):
        nonlocal rgb, rough, met, hg
        seam = np.clip(blur(m, 1) - m, 0, 1) * 2; rgb *= (1 - np.clip(seam, 0, 1) * .55)[..., None]
        rgb = rgb * (1 - m[..., None]) + metal(h, w, base, seed + 9, k_) * m[..., None]
        rough = rough * (1 - m) + r_ * m; met = met * (1 - m) + m; hg += blur(m, .8) * raise_ - seam * .12
    def paint(m, c, a=1.0):
        nonlocal rgb
        rgb = rgb * (1 - (m * a)[..., None]) + np.asarray(c, np.float32)[None, None, :] * (m * a)[..., None] if np.ndim(c) == 1 else rgb * (1 - (m * a)[..., None]) + c * (m * a)[..., None]
    X = (x + R) / 380 + seed * .37; Y = (y + R) / 380; Z = np.zeros_like(X)
    if s == 'boxwood':
        # 黄楊: close yellow boxwood, the characters cut deep and filled with colour (Cho green, Han red), an octagon line cut round them
        rgb = wood2(X, Y, Z, 'box', dict(cx=.4 + seed * .05, cz=-1.6, tz=.05), h, w, 900 + seed); rough[:] = .42
        ink = CHO_GREEN if col == 0 else HAN_RED
        engrave(oct_ring(R * .85, 4.2), ink * .92, .55); engrave(G, ink, .8)
    elif s == 'horn':
        # 華角: thin ox-horn over a painted ground — Cho a deep celadon-teal, Han vermilion; the character in shell-white with a gold
        # line round it, a gold octagon, small gold dots at its corners; the horn's fibres and gloss over it all
        base = np.array([28, 104, 96], np.float32) if col == 0 else np.array([196, 52, 30], np.float32)
        q = fbm(h, w, 70, 70, 920 + seed, 4)
        rgb = np.ones((h, w, 3), np.float32) * base * (.9 + .2 * q)[..., None]
        fib = vnoise(h, w, 2.2, 60, 925 + seed) * .6 + vnoise(h, w, 6, 160, 927 + seed) * .4
        rgb *= (.92 + (fib - .5) * .22)[..., None]
        rough[:] = .1
        out = np.clip(blur(G, 1.0) * 3, 0, 1); ring = np.clip(np.clip(blur(G, 3.2) * 3.2, 0, 1) - out, 0, 1)
        inlay(ring, GOLD, .3, .05); paint(out, np.array([248, 238, 214], np.float32))
        inlay(oct_ring(R * .86, 3.2), GOLD, .3, .05)
        for a in range(8):
            t = math.pi / 8 + a * math.pi / 4; px, py = math.cos(t) * R * .86 / math.cos(math.pi / 8), math.sin(t) * R * .86 / math.cos(math.pi / 8)
            inlay(np.clip(4.2 - np.hypot(x - px, y - py), 0, 1), GOLD, .3, .08)
        # the horn layer itself: a warm amber tint that deepens toward the edge, fine fibres
        d = octd(x, y) / R; amber = smooth(.6, 1, d) * .25
        rgb = rgb * (1 - amber[..., None]) + np.array([120, 72, 24], np.float32) * amber[..., None]
    elif s == 'silk':
        # 비단과 자수: ivory silk damask (tone-on-tone cloud scrolls), the character in satin stitch (Cho green / Han red silk), a
        # couched gold thread round the octagon
        rgb = np.ones((h, w, 3), np.float32) * np.array([244, 236, 216], np.float32)
        wv = (np.sin(x * 2.4) * np.sin(y * 2.4)) * .5 + .5
        cloud = damask(x, y)
        rgb *= (.95 + .05 * wv - cloud * .06)[..., None]; rough[:] = .62 - cloud * .2
        thread = CHO_GREEN * 1.05 if col == 0 else HAN_RED * 1.02
        st = satin(G, seed)
        m = np.clip(G * 1.1, 0, 1)
        rgb = rgb * (1 - m[..., None]) + (thread[None, None, :] * (.72 + .5 * st[..., None])) * m[..., None]
        rough = rough * (1 - m) + (.38 - st * .12) * m; hg += blur(G, 1.2) * .7 + (st - .5) * .12 * m
        # the gold thread: a twisted cord couched down every few px
        ring = oct_ring(R * .86, 4.6)
        ang = np.arctan2(y, x); tw = .5 + .5 * np.sin(ang * 90 + octd(x, y) * 1.4)
        nonlocal_rgb = rgb
        rgb = rgb * (1 - ring[..., None]) + metal(h, w, GOLD, seed + 3)[..., :] * (.75 + .35 * tw[..., None]) * ring[..., None]
        met = met * (1 - ring) + ring * .9; rough = rough * (1 - ring) + .3 * ring; hg += blur(ring, 1) * .6
    elif s == 'dancheong':
        # 丹青: Cho the green of the palace beams (뇌록 / 석록), Han the vermilion of the pillars; the character in gold leaf; a white line
        # with black either side round the octagon (긋기), and inside it a thin band of the other colour
        base = np.array([52, 128, 98], np.float32) if col == 0 else np.array([190, 58, 36], np.float32)
        rgb = np.ones((h, w, 3), np.float32) * base * (.94 + .1 * fbm(h, w, 60, 60, 930 + seed, 3))[..., None]; rough[:] = .2
        paint(oct_ring(R * .9, 7.5), np.array([18, 16, 16], np.float32)); paint(oct_ring(R * .9, 4.2), np.array([246, 242, 230], np.float32))
        other = np.array([200, 72, 44], np.float32) if col == 0 else np.array([46, 112, 150], np.float32)
        paint(oct_ring(R * .8, 3.6), other)
        # the character in white (분선) edged in ink, as the beams' patterns are drawn — it reads across the room
        edge = np.clip(np.clip(blur(G, 2.6) * 3.2, 0, 1) - np.clip(blur(G, .5) * 1.2, 0, 1), 0, 1)
        paint(edge, np.array([20, 18, 18], np.float32)); paint(np.clip(G * 1.1, 0, 1), np.array([248, 244, 232], np.float32))
        hg += blur(G, 1.0) * .25
    elif s == 'celadon':
        if col == 0:
            # 象嵌青磁: the jade-green glaze, the character inlaid in white slip with a black slip line round it, a double line
            rgb = celadon(h, w, 940 + seed); rough[:] = .06
            blk = np.clip(np.clip(blur(G, 3.4) * 4, 0, 1) - np.clip(blur(G, .6) * 1.2, 0, 1), 0, 1)
            paint(blk, np.array([34, 36, 32], np.float32)); paint(np.clip(G * 1.1, 0, 1) * .92, np.array([236, 232, 214], np.float32))
            paint(oct_ring(R * .88, 3.2) * .9, np.array([236, 232, 214], np.float32)); paint(oct_ring(R * .82, 2.2) * .85, np.array([44, 40, 36], np.float32))
            hg -= blur(G, 1.2) * .15
            rgb *= (1 - crackle(h, w, 945 + seed) * .12)[..., None]
        else:
            # 白磁辰砂: snow-white porcelain, the character in copper red under the glaze (it blooms at the edges, darker where it pools)
            rgb = np.ones((h, w, 3), np.float32) * np.array([244, 246, 244], np.float32) * (.98 + .02 * fbm(h, w, 70, 70, 950 + seed, 3))[..., None]; rough[:] = .05
            pool = smooth(.35, .8, fbm(h, w, 12, 12, 955 + seed, 3))
            red = np.array([168, 44, 40], np.float32) * (1.15 - pool[..., None] * .35)
            bloom = np.clip(blur(G, 2.0) * 1.3, 0, 1) * .35
            rgb = rgb * (1 - bloom[..., None]) + np.array([214, 140, 140], np.float32) * bloom[..., None]
            m = np.clip(blur(G, .8) * 1.1, 0, 1); rgb = rgb * (1 - m[..., None]) + red * m[..., None]
            paint(oct_ring(R * .87, 2.4), np.array([172, 60, 56], np.float32), .85)
    else:
        # 鉄地銀入糸: forged iron, the face hatched to hold the inlay; Cho's character in silver, Han's in red copper; a silver line round
        rgb = iron(h, w, 960 + seed, col); rough[:] = .55
        hatch = (np.sin((x + y) * 2.2) * .5 + .5) * (np.sin((x - y) * 2.2) * .5 + .5)
        rgb *= (.94 + hatch * .08)[..., None]
        inlay(G, SILVER if col == 0 else GOLD, .22, .08, .12)   # (Han's in brass-gold: copper on the russet iron read too dim)
        inlay(oct_ring(R * .87, 3.0), SILVER, .25, .05); inlay(oct_ring(R * .8, 1.6), SILVER if col == 0 else GOLD, .25, .03)
    # the face meets the chamfer: a soft darkening right at the edge
    rgb *= (1 - smooth(R * .955, R, octd(x, y)) * .18)[..., None]
    return rgb, rough, met, hg

def damask(x, y):
    """tone-on-tone cloud scrolls (영지 clouds) on a 40 px repeat"""
    P = 40; px = (x % P) / P - .5; py = (y % P) / P - .5
    r = np.hypot(px, py); a = np.arctan2(py, px)
    spiral = np.abs(np.sin(a * 1 + r * 22)) < .35
    return (spiral & (r < .42) & (r > .08)).astype(np.float32) * .8
def satin(m, seed):
    """satin stitches: long threads laid across each stroke at 50°, a highlight running along each thread"""
    x, y = xy(); ang = math.radians(50 + (seed % 3) * 8)
    t = x * math.cos(ang) + y * math.sin(ang)
    return .5 + .5 * np.sin(t * 2.9) * (.6 + .4 * vnoise(C, C, 6, 6, seed + 70))
def celadon(h, w, seed):
    q = fbm(h, w, 60, 60, seed, 4)
    base = np.array([96, 140, 118], np.float32) * (.94 + .1 * q)[..., None]   # a deeper green than the celadon board, so Cho stands out on it
    return base + (vnoise(h, w, 2, 2, seed + 3) - .5)[..., None] * 4
def crackle(h, w, seed, cell=26):
    """a network of fine crackle lines (Voronoi edges)"""
    R_ = np.random.default_rng(seed); n = int(h * w / cell / cell) + 4
    pts = R_.uniform(0, [w, h], (n, 2)); yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    from scipy.spatial import cKDTree
    t = cKDTree(np.concatenate([pts + [dx * w, dy * h] for dx in (-1, 0, 1) for dy in (-1, 0, 1)]))
    d, _ = t.query(np.stack([xx.ravel(), yy.ravel()], -1), k=2); e = (d[:, 1] - d[:, 0]).reshape(h, w)
    return np.clip(1 - e / 1.2, 0, 1)
def iron(h, w, seed, col=0):
    """Cho's iron blued (cool), Han's browned to a russet (warm), so the sides part at a glance"""
    q = fbm(h, w, 40, 40, seed, 4); hm = fbm(h, w, 9, 9, seed + 5, 2)
    return np.array([48, 54, 68] if col == 0 else [92, 58, 42], np.float32) * (.8 + .35 * q[..., None] + (hm[..., None] - .5) * .25)

# ---------- the sides: 512 × 256 (top half Cho, bottom half Han); v runs up the side (the image's bottom row = the piece's foot) ----------
SW, SHh = 512, 128
def side(s, col, seed):
    h, w = SHh, SW; yy, xx = np.mgrid[0:h, 0:w].astype(np.float32); v = 1 - (yy + .5) / h; uu = (xx + .5) / w
    rough = np.full((h, w), .4, np.float32); met = np.zeros((h, w), np.float32); hg = np.zeros((h, w), np.float32)
    if s == 'boxwood':
        X = uu * 2.2 + seed; Y = v * .25; rgb = wood2(X, Y, np.zeros_like(X), 'box', dict(cx=.4, cz=-1.5, tz=.05), h, w, 980 + seed, 'x') * .97
    elif s == 'horn':
        q = fbm(h, w, 30, 90, 990 + seed, 4); fib = vnoise(h, w, 1.5, 70, 993 + seed)
        rgb = np.array([34, 24, 18], np.float32) * (.7 + .6 * q[..., None] + (fib[..., None] - .5) * .3)
        am = smooth(.55, .8, fbm(h, w, 40, 120, 995 + seed, 3)); rgb = rgb * (1 - am[..., None] * .6) + np.array([150, 92, 36], np.float32) * am[..., None] * .6
        band = (np.abs(v - .86) < .035).astype(np.float32); band = blur(band, .6)
        rgb = rgb * (1 - band[..., None]) + metal(h, w, GOLD, seed) * band[..., None]; met += band; rough[:] = .32; rough = rough * (1 - band) + .3 * band   # (the upright sides a little satin: mirror-smooth they only showed the room)
    elif s == 'silk':
        base = np.array([22, 86, 60], np.float32) if col == 0 else np.array([150, 28, 26], np.float32)
        wv = (np.sin(xx * 2.6) * .5 + .5) * .5 + (np.sin(yy * 2.6) * .5 + .5) * .5
        rgb = base * (.86 + .22 * wv[..., None] + (fbm(h, w, 8, 60, 1000 + seed, 2)[..., None] - .5) * .1); rough[:] = .6
        band = blur((np.abs(v - .9) < .05).astype(np.float32), .7); tw = .5 + .5 * np.sin(xx * 1.4 + yy * 1.4)
        rgb = rgb * (1 - band[..., None]) + metal(h, w, GOLD, seed) * (.75 + .35 * tw[..., None]) * band[..., None]; met += band * .9; rough = rough * (1 - band) + .3 * band
    elif s == 'dancheong':
        if col == 0: bands = [(.97, [246, 242, 230]), (.935, [180, 214, 196]), (.9, [96, 168, 140]), (.865, [34, 96, 72]), (.83, [18, 16, 16])]; base = [52, 128, 98]
        else: bands = [(.97, [246, 242, 230]), (.935, [246, 196, 150]), (.9, [224, 120, 74]), (.865, [150, 36, 24]), (.83, [18, 16, 16])]; base = [190, 58, 36]
        rgb = np.ones((h, w, 3), np.float32) * np.array(base, np.float32) * (.94 + .08 * fbm(h, w, 30, 60, 1010 + seed, 3))[..., None]
        for top, c in bands:
            m = np.clip((v - (top - .035)) * h, 0, 1) * np.clip((top - v) * h + 1, 0, 1); rgb = rgb * (1 - m[..., None]) + np.array(c, np.float32) * m[..., None]
        rough[:] = .48
    elif s == 'celadon':
        rgb = celadon(h, w, 1020 + seed) if col == 0 else np.ones((h, w, 3), np.float32) * np.array([242, 244, 242], np.float32)
        if col == 0: rgb *= (1 - crackle(h, w, 1025 + seed, 18) * .1)[..., None]
        foot = smooth(.08, .03, v); rgb = rgb * (1 - foot[..., None]) + np.array([176, 140, 104], np.float32) * foot[..., None]
        rough[:] = .24; rough = rough * (1 - foot) + .7 * foot
    else:
        rgb = iron(h, w, 1030 + seed, col); rough[:] = .55
        band = blur((np.abs(v - .88) < .025).astype(np.float32), .5); rgb = rgb * (1 - band[..., None]) + metal(h, w, SILVER, seed) * band[..., None]; met += band; rough = rough * (1 - band) + .25 * band
    return rgb, rough, met, hg

def run(only=None):
    for s in ([only] if only else SETS):
        rgb = np.zeros((2 * C, 7 * C, 3), np.float32); M = np.zeros((2 * C, 7 * C, 3), np.float32)
        for col in range(2):
            for k in range(7):
                c, ro, me, hg = cell(s, col, k, k + col * 7)
                rgb[col * C:(col + 1) * C, k * C:(k + 1) * C] = c
                M[col * C:(col + 1) * C, k * C:(k + 1) * C] = mmap(ro, me, hg)
        put('pc-' + s, rgb, M)
        srgb = np.zeros((2 * SHh, SW, 3), np.float32); sM = np.zeros((2 * SHh, SW, 3), np.float32)
        for col in range(2):
            c, ro, me, hg = side(s, col, col * 5)
            srgb[col * SHh:(col + 1) * SHh] = c; sM[col * SHh:(col + 1) * SHh] = mmap(ro, me, hg)
        put('pcs-' + s, srgb, sM)
