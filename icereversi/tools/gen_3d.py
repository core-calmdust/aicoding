#!/usr/bin/env python3
"""The 3D board's ice (atlas/models/icereversi.js): the 8 × 8 field alone, 2048 px, for each of the four boards.
  img/ice3d-<look>.webp      2048 px, RGB: the colour of the ice (unlit: the 3D scene lights it — only a soft depth shading)
  img/ice3d-<look>-rb.webp   1024 px, RGB: R = relief (bump: skate grooves, scored lines, rime), G = roughness
                             (polished ice glossy, scratches and snow matte), B unused
Same looks as the 2D slabs (tools/gen_art.py, whose helpers it uses), drawn at 2.4 × the detail: the 2D slab's field was
only 848 px, stretched over the 3D board it looked soft.
python3 tools/gen_3d.py [rink] [lake] [glacier] [frost]"""
import os, sys, math, numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from gen_art import C, noise, fbm, mask_lines, poly_mask, OUT

N = 2048
SC = N / 848          # this field against the 2D slab's: lengths and widths in pixels scale by it
CELL = N / 8


def grid(width, soft):
    segs = []
    for k in range(9):
        v = min(N - 1.0, k * CELL)
        segs.append(((v, -4), (v, N + 4), 1.0)); segs.append(((-4, v), (N + 4, v), 1.0))
    return mask_lines(N, segs, width * SC, 2, soft * SC)


def stars(r):
    y, x = np.mgrid[0:N, 0:N].astype(float); m = np.zeros((N, N))
    for i in (2, 6):
        for j in (2, 6):
            m = np.maximum(m, np.clip(1 - np.hypot(x - i * CELL, y - j * CELL) / (CELL * r), 0, 1))
    return gaussian_filter(m, 0.8)


def scuffs(rng, n, length, width, curve=0.0025):
    """skate marks: long gentle arcs (a few strokes drawn into one mask at a time: fast at 2048)"""
    m = np.zeros((N, N)); batch = []
    for i in range(n):
        x, y = rng.uniform(-100, N + 100), rng.uniform(-100, N + 100); ang = rng.uniform(0, math.pi * 2)
        Lx = rng.uniform(*length) * SC; k = rng.uniform(-curve, curve) / SC; pts = []
        for t in np.linspace(0, Lx, 48):
            a = ang + k * t
            pts.append((x + math.cos(ang) * t + math.cos(a + math.pi / 2) * k * t * t * 20, y + math.sin(ang) * t + math.sin(a + math.pi / 2) * k * t * t * 20))
        batch.append((pts, rng.uniform(*width) * SC * 0.8, 0.25 + 0.75 * rng.uniform(0, 1) ** 2.2))
    for i, lv in enumerate((0.4, 0.6, 0.8, 1.0)):   # four intensity levels (max-blended)
        polys = [(p, w) for p, w, s in batch if min(3, int((s - 0.25) / 0.1875)) == i]
        if polys: m = np.maximum(m, poly_mask(N, polys, 2, 0.45) * lv)
    return m


def cracks(rng, n, reach):
    polys = []
    def grow(x, y, ang, L_, w, depth):
        pts = [(x, y)]; step = 6 * SC
        for _ in range(int(L_ / step)):
            ang += rng.normal(0, 0.22); x += math.cos(ang) * step; y += math.sin(ang) * step; pts.append((x, y))
            if depth < 3 and rng.random() < 0.035: grow(x, y, ang + rng.choice([-1, 1]) * rng.uniform(0.5, 1.2), L_ * 0.5, w * 0.6, depth + 1)
        polys.append((pts, w))
    for _ in range(n):
        x, y = rng.uniform(0, N), rng.uniform(0, N)
        for k in range(rng.integers(2, 5)): grow(x, y, rng.uniform(0, 2 * math.pi), rng.uniform(*reach) * SC, rng.uniform(1.0, 2.2) * SC * .7, 0)
    return poly_mask(N, polys, 2, 0.6)


def bubbles(rng, n, rmin, rmax):
    """air trapped in the ice: soft milky discs at different depths (the deeper, the fainter and blurrier), each with
    a tiny bright glint on its upper left. → (fill, glint)"""
    y, x = np.mgrid[0:N, 0:N].astype(float)
    fill = np.zeros((N, N)); gl = np.zeros((N, N))
    for _ in range(n):
        cx, cy = rng.uniform(0, N), rng.uniform(0, N)
        r = rng.uniform(rmin, rmax) * SC * (1 if rng.random() < .9 else 1.8); dep = rng.uniform(0.15, 1.0)
        sq = rng.uniform(0.75, 1.0); ang = rng.uniform(0, math.pi)
        x0, x1, y0, y1 = int(max(0, cx - r - 4)), int(min(N, cx + r + 5)), int(max(0, cy - r - 4)), int(min(N, cy + r + 5))
        if x1 <= x0 or y1 <= y0: continue
        dx, dy = x[y0:y1, x0:x1] - cx, y[y0:y1, x0:x1] - cy
        u, v = dx * math.cos(ang) + dy * math.sin(ang), (-dx * math.sin(ang) + dy * math.cos(ang)) / sq
        d = np.hypot(u, v) / r
        soft = 0.25 + 0.5 * (1 - dep)
        body = np.clip((1 - d) / soft, 0, 1) * (0.35 + 0.3 * np.clip(d, 0, 1))   # a little brighter towards its rim
        fill[y0:y1, x0:x1] = np.maximum(fill[y0:y1, x0:x1], body * (0.35 + 0.65 * dep))
        g = np.clip(1 - np.hypot(dx + r * .35, dy + r * .35) / (r * .28 + .8), 0, 1)
        gl[y0:y1, x0:x1] = np.maximum(gl[y0:y1, x0:x1], g * dep)
    return gaussian_filter(fill, 0.7), gaussian_filter(gl, 0.5)


def frost_dust(rng, k):
    """fine powder snow and frost crystals sitting on the ice (sparse, bright, matte)"""
    f = np.clip(fbm(rng, N, [1.0 * SC, 3 * SC, 40 * SC], [0.45, 0.3, 0.25]) - 1.1, 0, None) * k
    return np.clip(f, 0, 1)


def depth_shade(h, col, k):
    """a soft relief shading only (the scene's own lights do the rest)"""
    gy, gx = np.gradient(gaussian_filter(h, 1.2))
    return col * (1 + k * (gx + gy) * -1)[..., None]


def save(arr, name, q=90):
    a = np.clip(arr, 0, 255).astype(np.uint8)
    Image.fromarray(a, 'RGB').save(os.path.join(OUT, name), quality=q, method=6); print(name, os.path.getsize(os.path.join(OUT, name)))


def save_rb(relief, rough, name):
    r = np.clip(0.5 + relief * 0.5, 0, 1); g = np.clip(rough, 0, 1)
    im = np.dstack([r, g, np.zeros_like(r)]) * 255
    Image.fromarray(im.astype(np.uint8), 'RGB').resize((N // 2, N // 2), Image.LANCZOS).save(os.path.join(OUT, name), quality=92, method=6)
    print(name, os.path.getsize(os.path.join(OUT, name)))


def rink():
    rng = np.random.default_rng(131)
    cloud = fbm(rng, N, [120 * SC, 30 * SC, 6 * SC], [0.55, 0.3, 0.15])
    base = np.ones((N, N, 3)) * C('#eaf3f8')
    # depth in the ice: cooler, bluer where it is thicker and clearer; milky where it froze cloudy
    base = base * (1 + 0.035 * cloud[..., None]) - np.array([16, 7, 0]) * np.clip(-cloud, 0, None)[..., None] * 0.7
    g = grid(3.2, 1.7); g2 = grid(1.1, 0.45)
    paint = C('#6f9fc7')
    col = base * (1 - 0.55 * g[..., None]) + paint * 0.55 * g[..., None]
    col = col * (1 - 0.2 * g2[..., None]) + C('#4f84b5') * 0.2 * g2[..., None]
    st = stars(0.07); col = col * (1 - 0.7 * st[..., None]) + paint * 0.7 * st[..., None]
    bf, bg = bubbles(rng, 220, 0.5, 1.5)
    col = col + (255 - col) * np.clip(0.3 * bf + 0.5 * bg, 0, 1)[..., None]
    # skate scuffs: many faint fine cuts, a few deeper ones with the snow they threw up
    sc = scuffs(rng, 300, (90, 520), (0.25, 1.1))
    deep = np.clip(sc - 0.6, 0, 1) / 0.4
    snow = np.clip(fbm(rng, N, [3 * SC, 1.2 * SC], [0.6, 0.4]) * 0.5 + 0.2, 0, 1) * np.clip(gaussian_filter(deep, 2.5 * SC) * 1.6, 0, 1)
    dust = frost_dust(rng, 0.9)
    col = col + (255 - col) * np.clip(0.32 * sc + 0.3 * snow + 0.5 * dust, 0, 0.85)[..., None]
    relief = cloud * 0.06 - sc * 0.3 + snow * 0.2 + dust * 0.25
    col = depth_shade(relief, col, 0.7)
    rough = 0.08 + 0.05 * np.clip(cloud, 0, None) + 0.4 * sc + 0.45 * snow + 0.55 * dust
    save(col, 'ice3d-rink.webp'); save_rb(relief, rough, 'ice3d-rink-rb.webp')


def lake():
    rng = np.random.default_rng(147)
    depth = fbm(rng, N, [160 * SC, 50 * SC, 14 * SC], [0.55, 0.3, 0.15])
    base = C('#0f2232') * (1 + 0.25 * depth[..., None]) + C('#1d4a63') * np.clip(depth * 0.4 + 0.3, 0, 1)[..., None] * 0.5
    cr = cracks(rng, 7, (80, 260))
    crs = gaussian_filter(cr, 2.5 * SC)   # the fracture planes go down into the ice: a soft glow round each line
    bf, bg = bubbles(rng, 520, 0.6, 2.8)
    col = base + (C('#bfdbe8') - base) * np.clip(0.25 * crs * 3, 0, .35)[..., None]
    col = col + (C('#d9eef7') - col) * (0.65 * cr)[..., None]
    col = col + (C('#d4e8f2') - col) * np.clip(0.6 * bf + 0.8 * bg, 0, 1)[..., None]
    g = grid(1.7, 0.5); gs = grid(4.0, 1.6)
    col = col * (1 - 0.15 * gs[..., None])
    col = col + (C('#e4f2f8') - col) * (0.72 * g)[..., None]
    st = stars(0.06); col = col + (C('#e4f2f8') - col) * (0.8 * st)[..., None]
    sc = scuffs(rng, 140, (80, 320), (0.3, 1.0))
    dust = frost_dust(rng, 0.6)
    col = col + (C('#c8dce6') - col) * np.clip(0.35 * sc + 0.55 * dust, 0, .8)[..., None]
    relief = depth * 0.06 - g * 0.8 - sc * 0.45 + dust * 0.3
    col = depth_shade(relief, col, 1.2)
    rough = 0.05 + 0.4 * sc + 0.35 * g + 0.6 * dust
    save(col, 'ice3d-lake.webp'); save_rb(relief, rough, 'ice3d-lake-rb.webp')


def glacier():
    rng = np.random.default_rng(153)
    y, x = np.mgrid[0:N, 0:N].astype(float)
    warp = noise(rng, (N, N), 0, aniso=(140 * SC, 60 * SC)) * 40 * SC
    lay = np.sin((y * 0.9 + x * 0.35 + warp) / (23.0 * SC)) * 0.5 + np.sin((y * 0.9 + x * 0.35 + warp) / (7.0 * SC)) * 0.18
    tone = fbm(rng, N, [120 * SC, 30 * SC, 4 * SC], [0.65, 0.28, 0.07])
    t = np.clip(0.5 + 0.22 * lay + 0.25 * tone, 0, 1)[..., None]
    col = C('#c3e8f0') * (1 - t) + C('#2c8fb0') * t
    bf, bg = bubbles(rng, 420, 0.5, 2.4)
    col = col + (C('#eaf8fb') - col) * np.clip(0.55 * bf + 0.8 * bg, 0, 1)[..., None]
    g = grid(1.9, 0.6); gs = grid(5.0, 2.0)
    col = col * (1 - 0.12 * gs[..., None])
    col = col + (C('#f1fbfd') - col) * (0.65 * g)[..., None]
    st = stars(0.06); col = col + (C('#f1fbfd') - col) * (0.8 * st)[..., None]
    sc = scuffs(rng, 120, (60, 260), (0.3, 0.9))
    dust = frost_dust(rng, 0.5)
    col = col + (255 - col) * np.clip(0.3 * sc + 0.5 * dust, 0, .8)[..., None]
    relief = lay * 0.05 - g * 0.8 - sc * 0.4 + dust * 0.3
    col = depth_shade(relief, col, 1.2)
    rough = 0.07 + 0.4 * sc + 0.3 * g + 0.55 * dust
    save(col, 'ice3d-glacier.webp'); save_rb(relief, rough, 'ice3d-glacier-rb.webp')


def frost():
    rng = np.random.default_rng(161)
    y, x = np.mgrid[0:N, 0:N].astype(float)
    felt = C('#1f7a4d') * (1 + 0.06 * fbm(rng, N, [1.6, 2.5 * SC, 6 * SC], [0.4, 0.35, 0.25])[..., None])
    g = grid(2.4, 0.6)
    col = felt * (1 - 0.85 * g[..., None]) + C('#0d2f1f') * 0.85 * g[..., None]
    st = stars(0.075); col = col * (1 - st[..., None]) + C('#0d2f1f') * st[..., None]
    a, b = 0.0, float(N)
    edge_d = np.minimum.reduce([x - a, b - x, y - a, b - y]) / (b - a)
    polys = []
    for _ in range(2600):
        side = rng.integers(4); s = rng.uniform(a, b); dd = rng.exponential(0.06) * (b - a)
        if side == 0: px, py, ang = s, a + dd, math.pi / 2
        elif side == 1: px, py, ang = s, b - dd, -math.pi / 2
        elif side == 2: px, py, ang = a + dd, s, 0
        else: px, py, ang = b - dd, s, math.pi
        ang += rng.normal(0, 0.7); Lf = rng.uniform(8, 34) * SC
        ex, ey = px + math.cos(ang) * Lf, py + math.sin(ang) * Lf
        polys.append(([(px, py), (ex, ey)], 0.9 * SC * .8))
        for k in range(1, 6):
            t = k / 6; bx, by = px + (ex - px) * t, py + (ey - py) * t; bl = Lf * 0.38 * (1 - t)
            for sgn in (-1, 1):
                aa = ang + sgn * 0.9
                polys.append(([(bx, by), (bx + math.cos(aa) * bl, by + math.sin(aa) * bl)], 0.55 * SC * .8))
    feathers = poly_mask(N, polys, 2, 0.5)
    n1 = fbm(rng, N, [14 * SC, 5 * SC, 1.6 * SC, 0.9 * SC], [0.37, 0.32, 0.2, 0.11])
    grow_ = np.clip(1 - edge_d / 0.16, 0, 1) ** 1.6 + np.clip(1 - np.hypot(np.minimum(x - a, b - x), np.minimum(y - a, b - y)) / ((b - a) * 0.32), 0, 1) ** 2 * 0.6
    rime = np.clip((n1 * 0.5 + grow_ * 1.4 - 0.75) * 2.2, 0, 1)
    rime = np.clip(rime * (0.7 + 0.3 * np.clip(noise(rng, (N, N), 0.6 * SC), -1, 1)) + feathers * np.clip(grow_ * 1.2, 0, 1) * 0.8, 0, 1)
    haze = np.clip(1 - edge_d / 0.12, 0, 1) ** 2 * 0.2
    col = col + (C('#eaf4f7') - col) * np.clip(0.8 * rime + haze, 0, 0.92)[..., None]
    relief = rime * 0.8 + fbm(rng, N, [1.5], [1]) * 0.04
    col = depth_shade(relief, col, 0.8)
    rough = 0.22 + 0.6 * rime
    save(col, 'ice3d-frost.webp'); save_rb(relief, rough, 'ice3d-frost-rb.webp')


if __name__ == '__main__':
    todo = sys.argv[1:] or ['rink', 'lake', 'glacier', 'frost']
    for k in todo: globals()[k]()
