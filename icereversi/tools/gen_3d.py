#!/usr/bin/env python3
"""The 3D board's ice (atlas/models/icereversi.js): the 8 × 8 field alone, 2048 px, for each of the four boards.
  img/ice3d-<look>.webp      2048 px, RGB: the colour of the ice (unlit: the 3D scene lights it — only a soft depth shading)
  img/ice3d-<look>-rb.webp   1024 px, RGB: R = relief (bump: skate grooves, scored lines, rime), G = roughness
                             (polished ice glossy, scratches and snow matte), B unused
Same looks as the 2D slabs (tools/gen_art.py, whose helpers it uses), drawn at 2.4 × the detail: the 2D slab's field was
only 848 px, stretched over the 3D board it looked soft.
python3 tools/gen_3d.py [rink] [lake] [glacier] [frost] [cave] [crater]"""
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


def save_rb(relief, rough, name, b=None):
    """b (optional): a third map in B (the lake: its mid layer, the fracture sheets)"""
    r = np.clip(0.5 + relief * 0.5, 0, 1); g = np.clip(rough, 0, 1)
    im = np.dstack([r, g, np.zeros_like(r) if b is None else np.clip(b, 0, 1)]) * 255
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


def crack_path(rng, x, y, ang, L_):
    """a crack as it runs through ice: straight-ish runs that kink at small angles (not a smooth wiggle), with a fine
    raggedness of a pixel or two along every run"""
    pts = [(x, y)]; done = 0.0; a = ang
    while done < L_:
        seg = rng.uniform(14, 70) * SC; a += rng.normal(0, 0.22)
        n = max(2, int(seg / (2.2 * SC)))
        for k in range(1, n + 1):
            t = seg * k / n; j = rng.normal(0, 0.35 * SC)
            pts.append((x + math.cos(a) * t - math.sin(a) * j, y + math.sin(a) * t + math.cos(a) * j))
        x, y = x + math.cos(a) * seg, y + math.sin(a) * seg; done += seg
    return pts


def fractures(rng, mains, stars_, wide=1.0):
    """cracks in clear black ice seen from above (2026-12-09 ユーザー「描かれている線がベクター臭すぎるので、湖に張った氷の亀裂
    ならそれっぽいリアルな感じに」). Each crack is a fracture PLANE going down into the ice at a slant: from above, a crisp
    bright line where it breaks the surface, and to one side the plane itself, milky and plumed, fading with depth — smeared
    from the line along the slant, swelling and pinching along the crack. Fine hairline cracks run off the main ones, and a
    faint polygon network of old thermal cracks lies deeper. → (plane, edge, hair, net): masks 0..1"""
    y, x = np.mgrid[0:N, 0:N].astype(float)
    P = np.zeros((N, N)); E = np.zeros((N, N)); H = []
    def one(pts, W, depth):
        """W: the plane's reach (px) · depth: its slant direction"""
        L = poly_mask(N, [(pts, 1.6 * SC)], 2, 0.5)
        sm = np.zeros((N, N)); J = 34
        for j in range(1, J + 1):
            t = j / J; dx, dy = int(round(depth[0] * W * t)), int(round(depth[1] * W * t))
            sm = np.maximum(sm, np.roll(L, (dy, dx), (0, 1)) * (1 - t) ** 1.6)
        return L, sm
    cracks_ = []
    for _ in range(mains):
        e = rng.integers(4); u = rng.uniform(.1, .9) * N   # from an edge, across the field
        x0, y0, a = [(u, -20, math.pi / 2), (N + 20, u, math.pi), (u, N + 20, -math.pi / 2), (-20, u, 0)][e]
        a += rng.normal(0, .35)
        pts = crack_path(rng, x0, y0, a, rng.uniform(700, 1100) * SC)
        cracks_.append((pts, rng.uniform(14, 26) * SC * wide, a))
        for _ in range(rng.integers(1, 4)):   # branches
            k = rng.integers(len(pts) // 6, len(pts) - 2)
            ab = a + rng.choice([-1, 1]) * rng.uniform(.45, 1.0)
            cracks_.append((crack_path(rng, pts[k][0], pts[k][1], ab, rng.uniform(90, 300) * SC), rng.uniform(5, 12) * SC, ab))
    for _ in range(stars_):   # an impact star: radial cracks and a broken ring
        cx, cy = rng.uniform(.25, .75) * N, rng.uniform(.25, .75) * N; m = rng.integers(5, 8)
        for k in range(m):
            ak = 2 * math.pi * (k + rng.uniform(-.3, .3)) / m
            cracks_.append((crack_path(rng, cx, cy, ak, rng.uniform(60, 190) * SC), rng.uniform(5, 11) * SC, ak))
        r = rng.uniform(26, 44) * SC; a0 = rng.uniform(0, 6.28)
        ring = [(cx + math.cos(a0 + t) * r * (1 + .05 * math.sin(7 * t)), cy + math.sin(a0 + t) * r * (1 + .05 * math.sin(7 * t))) for t in np.linspace(0, rng.uniform(2, 4), 60)]
        cracks_.append((ring, 6 * SC, a0 + 1.5))
    SW = np.clip(0.55 + 0.6 * noise(rng, (N, N), 55 * SC), 0.1, 1.2); LV_ = np.clip(0.55 + 0.55 * noise(rng, (N, N), 30 * SC), 0.15, 1)
    for i, (pts, W, a) in enumerate(cracks_):
        side = rng.choice([-1, 1]); dep = (-math.sin(a) * side * .8 + .25 * math.cos(a), math.cos(a) * side * .8 + .25 * math.sin(a))
        L, sm = one(pts, W, dep)
        o = (i * 389) % N, (i * 677) % N
        swell = np.roll(SW, o, (0, 1))   # the plane swells and pinches along the crack
        live = np.roll(LV_, o[::-1], (0, 1))   # the surface line is not one even stroke
        P = np.maximum(P, sm * swell); E = np.maximum(E, L * live)
        for _ in range(len(pts) // 70):   # hairlines off it
            k = rng.integers(1, len(pts) - 1)
            H.append((crack_path(rng, pts[k][0], pts[k][1], a + rng.choice([-1, 1]) * rng.uniform(.6, 1.6), rng.uniform(10, 38) * SC), 0.5 * SC))
    # plumes on the plane: fine feathering running across it (anisotropic noise), the deeper part soft
    plume = np.clip(0.5 + 0.5 * noise(rng, (N, N), 0, aniso=(0.8 * SC, 6 * SC)), 0, 1) * 0.5 + 0.5
    P = gaussian_filter(P, 1.4 * SC) * 0.55 + gaussian_filter(P, 0.5) * plume * 0.6
    # the old crack network deep in the ice: Voronoi cell edges, warped, only in patches
    k = 140; seeds = np.zeros((N, N), bool)
    sx, sy = rng.integers(0, N, k), rng.integers(0, N, k); seeds[sy, sx] = True
    wx = (x + noise(rng, (N, N), 40 * SC) * 18 * SC).clip(0, N - 1).astype(int); wy = (y + noise(rng, (N, N), 40 * SC) * 18 * SC).clip(0, N - 1).astype(int)
    from scipy.ndimage import distance_transform_edt
    _, (iy, ix) = distance_transform_edt(~seeds, return_indices=True)
    lab = (iy * N + ix)[wy, wx]
    edge = ((lab != np.roll(lab, 1, 0)) | (lab != np.roll(lab, 1, 1))).astype(float)
    patch = np.clip(fbm(rng, N, [160 * SC, 50 * SC], [0.7, 0.3]) * 0.8 - 0.15, 0, 1)
    net = gaussian_filter(edge, 0.9) * patch
    return np.clip(P, 0, 1), np.clip(E, 0, 1), poly_mask(N, H, 2, 0.5), np.clip(net, 0, 1)


def bubble_stacks(rng, n):
    """methane bubbles frozen in lake ice: clusters of flat white discs stacked at different depths"""
    y, x = np.mgrid[0:N, 0:N].astype(float); m = np.zeros((N, N)); rim = np.zeros((N, N))
    for _ in range(n):
        cx, cy = rng.uniform(0, N), rng.uniform(0, N)
        for _ in range(rng.integers(6, 22)):
            bx, by = cx + rng.normal(0, 9 * SC), cy + rng.normal(0, 9 * SC); r = rng.uniform(1.2, 5.5) * SC * rng.uniform(.6, 1) ** 2; dep = rng.uniform(.25, 1)
            x0, x1, y0, y1 = int(max(0, bx - r - 3)), int(min(N, bx + r + 4)), int(max(0, by - r - 3)), int(min(N, by + r + 4))
            if x1 <= x0 or y1 <= y0: continue
            d = np.hypot(x[y0:y1, x0:x1] - bx, (y[y0:y1, x0:x1] - by) * rng.uniform(1, 1.3)) / r
            body = np.clip((1 - d) * 2.2, 0, 1) * (0.55 + 0.25 * d) * dep
            m[y0:y1, x0:x1] = np.maximum(m[y0:y1, x0:x1], body)
            hl = np.clip(1 - np.hypot(x[y0:y1, x0:x1] - bx + r * .3, y[y0:y1, x0:x1] - by + r * .3) / (r * .35 + .8), 0, 1)
            rim[y0:y1, x0:x1] = np.maximum(rim[y0:y1, x0:x1], hl * dep)
    return gaussian_filter(m, 0.8), gaussian_filter(rim, 0.6)


def flecks(rng, n):
    """white frozen bubbles and flakes scattered in the clear ice (the reference photo of a frozen lake, 2026-12-09): small flat
    irregular flecks, in loose drifts — many tiny, a few larger, some sharp near the surface and some soft deeper down"""
    y, x = np.mgrid[0:N, 0:N].astype(float); m = np.zeros((N, N))
    dens = np.clip(fbm(rng, N, [260 * SC, 80 * SC], [0.7, 0.3]) * 0.7 + 0.3, 0, 1)
    for _ in range(n):
        while True:
            cx, cy = rng.uniform(0, N), rng.uniform(0, N)
            if rng.uniform() < dens[int(cy), int(cx)] ** 2: break
        r = (rng.uniform(0.9, 2.6) if rng.uniform() < .88 else rng.uniform(2.6, 5.5)) * SC; dep = rng.uniform(.3, 1)
        x0, x1, y0, y1 = int(max(0, cx - r * 2)), int(min(N, cx + r * 2 + 1)), int(max(0, cy - r * 2)), int(min(N, cy + r * 2 + 1))
        if x1 <= x0 or y1 <= y0: continue
        X, Y = x[y0:y1, x0:x1] - cx, y[y0:y1, x0:x1] - cy; a = rng.uniform(0, 6.28); ca, sa = math.cos(a), math.sin(a)
        u, v = (X * ca + Y * sa) / r, (-X * sa + Y * ca) / (r * rng.uniform(.45, .9))
        th = np.arctan2(v, u); rr = np.hypot(u, v) * (1 + .1 * np.sin(2 * th + a) + .06 * np.sin(5 * th + 2 * a))   # a softly uneven round fleck
        body = np.clip((1 - rr) * (3 if dep > .7 else 1.6), 0, 1) * dep * (0.75 + 0.25 * np.clip(1 - rr, 0, 1))
        m[y0:y1, x0:x1] = np.maximum(m[y0:y1, x0:x1], body)
    return gaussian_filter(m, 0.7)


def lake():
    """clear lake ice, in layers (2026-12-09 ユーザー「湖：盤面の透明度を高くした感じでより氷っぽく」): the 3D board looks INTO
    the ice — models/icereversi.js draws the deep layer (ice3d-lake-deep.webp) seen with parallax at the bottom of the slab,
    the milky fracture sheets (the -rb picture's B) half way down, and over them the surface (ice3d-lake.webp, RGBA: only what
    lies on the surface is opaque — the cracks' bright edges, hairlines, the printed grid, powder frost). Turning the camera,
    the bubbles and sheets slide under the grid: the ice reads as clear and thick.
    (the look: 2026-12-09 「湖のひびはこんな感じで」, a frozen lake — deep blue clear ice, long white fracture planes, fine
    hairlines, white frozen bubbles in drifts)"""
    rng = np.random.default_rng(151)
    depth = fbm(rng, N, [220 * SC, 70 * SC, 16 * SC], [0.55, 0.3, 0.15])
    sheen = np.clip(noise(rng, (N, N), 0, aniso=(30 * SC, 260 * SC)) * 0.5 + 0.5, 0, 1)
    # the deep layer: dark clear water-blue, lighter where the ice is thinner over the lake bed; bubble stacks and flecks frozen
    # at the bottom (soft: seen through the ice), the old thermal crack network
    # (clear ice: an even, deep colour — a slow fade only, no cloudy blotches; the light comes up from the lake bed in a few places)
    base = C('#041526') * (1 + 0.12 * depth[..., None]) + C('#165a80') * np.clip(depth * 0.22 + 0.42, 0, 1)[..., None] * 0.75
    base = base + (C('#2f7aa3') - base) * np.clip(sheen * 0.16 - 0.04, 0, .1)[..., None]
    P, E, H, net = fractures(rng, 2, 0, 2.6)
    bs, br = bubble_stacks(rng, 70)
    fd = gaussian_filter(flecks(rng, 650), 1.2)   # (at the bottom: soft, seen through the ice)
    deep = base + (C('#2d6f93') - base) * np.clip(0.4 * net, 0, .3)[..., None]
    deep = deep + (C('#b9dcee') - deep) * np.clip(0.7 * fd + 0.6 * bs, 0, .8)[..., None]
    deep = deep + (C('#ffffff') - deep) * np.clip(0.8 * br, 0, .8)[..., None]
    # the mid layer: the fracture sheets going down from each crack (feathered), and a few drifts of flecks higher up
    feath = np.clip(0.5 + 0.7 * noise(rng, (N, N), 0, aniso=(1.2 * SC, 10 * SC)) + 0.35 * noise(rng, (N, N), 0, aniso=(10 * SC, 1.2 * SC)), 0.15, 1)
    Pw = (gaussian_filter(np.clip(P * 2.2, 0, 1), 2 * SC) * 0.55 + np.clip(P * 1.8, 0, 1) * 0.5 * feath) * (0.55 + 0.45 * np.clip(fbm(rng, N, [60 * SC], [1]) + 0.5, 0, 1))
    fm = gaussian_filter(flecks(rng, 420), 0.6)
    mid = np.clip(Pw * 0.95 + fm * 0.7, 0, 1)
    # the surface: opaque only where something is on it
    g = grid(1.7, 0.5); gs = grid(4.0, 1.6); st = stars(0.06)
    dust = frost_dust(rng, 0.35)
    fs = np.clip(flecks(rng, 160) * 1.3, 0, 1)   # a few bubbles right under the surface, sharp
    a_ = np.zeros((N, N)); c_ = np.zeros((N, N, 3))
    def lay(col, k):
        nonlocal a_, c_
        k = np.clip(k, 0, 1); c_ = c_ * (a_ * (1 - k))[..., None] + C(col) * k[..., None]; a_ = a_ * (1 - k) + k
        c_ = np.where(a_[..., None] > 1e-6, c_ / np.maximum(a_, 1e-6)[..., None], 0)
    lay('#9ec7dc', 0.28 * gs)            # the grid's soft shadow under the line
    lay('#cfe6f1', 0.45 * H)             # hairlines
    lay('#eef8fc', 1.0 * E)              # the cracks' bright edges
    lay('#e4f2f8', 0.82 * g)             # the printed grid
    lay('#e4f2f8', 0.85 * st)
    lay('#d6e8f0', 0.5 * dust)
    lay('#eef7fb', 0.85 * fs)
    surf = np.dstack([np.clip(c_, 0, 255), np.clip(a_ * 255, 0, 255)])
    Image.fromarray(surf.astype(np.uint8), 'RGBA').save(os.path.join(OUT, 'ice3d-lake.webp'), quality=92, method=6)
    print('ice3d-lake.webp', os.path.getsize(os.path.join(OUT, 'ice3d-lake.webp')))
    save(deep, 'ice3d-lake-deep.webp', 88)
    relief = depth * 0.03 - g * 0.8 + dust * 0.3 - E * 0.35 - H * 0.1
    rough = 0.04 + 0.35 * g + 0.6 * dust + 0.4 * E + 0.15 * H
    save_rb(relief, rough, 'ice3d-lake-rb.webp', mid)


def grains(rng, size, warp):
    """glacier ice is made of big interlocking crystals: a Voronoi mosaic (cells ~size px), its edges bent a little (warp px).
    → (label per pixel 0..1, boundary mask)"""
    from scipy.ndimage import distance_transform_edt
    y, x = np.mgrid[0:N, 0:N].astype(float)
    k = int((N / size) ** 2); seeds = np.zeros((N, N), bool)
    seeds[rng.integers(0, N, k), rng.integers(0, N, k)] = True
    wx = (x + noise(rng, (N, N), 30 * SC) * warp).clip(0, N - 1).astype(int); wy = (y + noise(rng, (N, N), 30 * SC) * warp).clip(0, N - 1).astype(int)
    _, (iy, ix) = distance_transform_edt(~seeds, return_indices=True)
    lab = (iy * N + ix)[wy, wx]
    val = np.random.default_rng(int(rng.integers(1 << 30))).random(N * N)   # a value per crystal
    edge = ((lab != np.roll(lab, 1, 0)) | (lab != np.roll(lab, 1, 1))).astype(float)
    return val[lab], edge


def glacier():
    """(2026-12-09 ユーザー「氷河：これも盤面の作り込み」) old glacier ice cut flat: blue and white foliation bands bent by the
    flow, bands of tiny bubbles along them, a faint streak of moraine dust, the clear blue showing through where the ice is
    densest. (2026-12-09 「もう少し解像度感高い感じで」: the soft clouds made it look blurry — now most of the look is fine,
    crisp detail: the ice's big crystals (a mosaic of slightly different blues with sharp edges), sharp small bubbles thick in
    the white bands; the large-scale tone is quieter. Sharpened at the end.)"""
    rng = np.random.default_rng(153)
    y, x = np.mgrid[0:N, 0:N].astype(float)
    # (2026-12-09 user 「パターン化された模様っぽすぎる」: no evenly spaced waves — the bands come from warped noise, of
    # uneven widths, bent at a large scale, fading in and out)
    warp = noise(rng, (N, N), 0, aniso=(380 * SC, 220 * SC)) * 160 * SC + noise(rng, (N, N), 0, aniso=(90 * SC, 50 * SC)) * 30 * SC
    ph = (y * 0.9 + x * 0.35 + warp)
    yy = np.clip(ph / (N * 1.6) * (N - 1), 0, N - 1).astype(int) % N
    strata = gaussian_filter(rng.normal(size=N), 14 * SC)[yy] * 1.0 + gaussian_filter(rng.normal(size=N), 5 * SC)[yy] * 0.35 + gaussian_filter(rng.normal(size=N), 1.2 * SC)[yy] * 0.12
    strata = strata / (np.abs(strata).max() + 1e-6)
    fade = np.clip(fbm(rng, N, [260 * SC, 80 * SC], [0.7, 0.3]) * 0.9 + 0.55, 0, 1)
    lay = strata * fade
    tone = fbm(rng, N, [220 * SC, 40 * SC], [0.7, 0.3])
    gv, gedge = grains(rng, 105 * SC / 2.4, 5 * SC)
    gv2, gedge2 = grains(rng, 46 * SC / 2.4, 3 * SC)
    t = np.clip(0.55 + 0.17 * lay + 0.18 * tone + 0.12 * (gv - .5) + 0.05 * (gv2 - .5), 0, 1)[..., None]
    col = C('#c4e8f1') * (1 - t) + C('#2287ad') * t
    # the crystals' boundaries: a thin lighter seam where light catches it, only here and there (never a drawn net)
    seen = np.clip(noise(rng, (N, N), 22 * SC) * 0.9 - 0.2, 0, 1) * np.clip(noise(rng, (N, N), 3 * SC) + 0.3, 0, 1)
    col = col + (C('#e4f6fa') - col) * np.clip(0.16 * gaussian_filter(gedge, 0.7) * seen, 0, .2)[..., None]
    # bubble bands: the white layers are white because of bubbles — crisp specks thick in them, a few bigger bubbles
    band = np.clip(-lay * 1.3 - 0.2, 0, 1)
    speck = np.clip(noise(rng, (N, N), 0.55) - 1.5, 0, None) * (band * 0.85 + 0.08)
    col = col + (C('#f4fcfe') - col) * np.clip(0.9 * gaussian_filter(speck, 0.4) + 0.22 * band, 0, .85)[..., None]
    bf, bg = bubbles(rng, 900, 0.35, 1.3)
    col = col + (C('#eaf8fb') - col) * np.clip(0.55 * bf + 0.9 * bg, 0, 1)[..., None]
    # a streak of moraine dust along one band, grains of grit in it
    dust_b = np.exp(-((np.sin(ph / (97 * SC) + 1.1)) ** 2) / 0.004) * fade * np.clip(fbm(rng, N, [50 * SC, 8 * SC], [0.6, 0.4]) * 0.6 + 0.5, 0, 1)
    grit = np.clip(noise(rng, (N, N), 0.6) - 1.8, 0, None) * dust_b
    col = col * (1 - (0.14 * dust_b + 0.5 * np.clip(grit, 0, 1))[..., None]) + C('#7d8481') * (0.14 * dust_b + 0.5 * np.clip(grit, 0, 1))[..., None]
    # (2026-12-09 user 「氷河のひびはまたベクター感が強いので減らして」: no drawn crevasse seams — only the ice's own tones)
    g = grid(1.9, 0.6); gs = grid(5.0, 2.0)
    col = col * (1 - 0.12 * gs[..., None])
    col = col + (C('#f1fbfd') - col) * (0.65 * g)[..., None]
    st = stars(0.06); col = col + (C('#f1fbfd') - col) * (0.8 * st)[..., None]
    dust = frost_dust(rng, 0.45)
    col = col + (255 - col) * np.clip(0.5 * dust, 0, .8)[..., None]
    relief = lay * 0.04 - g * 0.8 + dust * 0.3 + gedge * seen * 0.06
    col = depth_shade(relief, col, 1.2)
    # sharpen (unsharp mask): crisp at the scale of a few pixels
    col = col + 0.6 * (col - gaussian_filter(col, (1.6, 1.6, 0)))
    rough = 0.06 + 0.3 * g + 0.55 * dust
    save(col, 'ice3d-glacier.webp'); save_rb(relief, rough, 'ice3d-glacier-rb.webp')


def frost():
    """(2026-12-09 ユーザー「周辺の白と木目がギャップあるので、全て木目に統一」) the green felt of a fine othello board, edge to
    edge (no white rime band: the slab's sides are walnut, models/icereversi.js): the felt's nap (fine fibres, a soft sheen
    brushed one way), the printed lines, and the frost of the name only as a faint sparkle of hoarfrost crystals on the nap"""
    rng = np.random.default_rng(161)
    y, x = np.mgrid[0:N, 0:N].astype(float)
    # the nap: short fibres (anisotropic noise along the brush), a slow mottling, a sheen that runs with the brush
    fib = noise(rng, (N, N), 0, aniso=(0.7 * SC, 3.2 * SC)) * 0.55 + noise(rng, (N, N), 0.9 * SC) * 0.45
    mott = fbm(rng, N, [90 * SC, 26 * SC], [0.7, 0.3])
    sheen = np.clip(0.5 + 0.5 * np.sin((x * 0.6 + y) / (N * 0.55) * math.pi + mott * 0.6), 0, 1)
    felt = C('#1e7449') * (1 + 0.07 * fib[..., None] + 0.05 * mott[..., None]) + C('#3aa06c') * (0.10 * sheen)[..., None]
    g = grid(2.4, 0.6)
    ink = C('#0c2b1c')
    col = felt * (1 - 0.85 * g[..., None]) + ink * 0.85 * g[..., None]
    st = stars(0.075); col = col * (1 - st[..., None]) + ink * st[..., None]
    # (2026-12-09 user 「盤面の外側1〜2マス分に霜がついてた最初の頃のような感じに」) rime grown in from the edges over the outer one to
    # two cells — feathery frost crystals rooted at the edge, a thick crust at the very edge thinning inwards, the corners deepest —
    # and on the rest of the felt only a faint sparkle of hoarfrost on the nap
    a_, b_ = 0.0, float(N)
    edge_d = np.minimum.reduce([x - a_, b_ - x, y - a_, b_ - y]) / (b_ - a_)
    polys = []
    for _ in range(3000):
        side = rng.integers(4); s_ = rng.uniform(a_, b_); dd = rng.exponential(0.07) * (b_ - a_)
        if side == 0: px, py, ang = s_, a_ + dd, math.pi / 2
        elif side == 1: px, py, ang = s_, b_ - dd, -math.pi / 2
        elif side == 2: px, py, ang = a_ + dd, s_, 0
        else: px, py, ang = b_ - dd, s_, math.pi
        ang += rng.normal(0, 0.7); Lf = rng.uniform(8, 34) * SC
        ex, ey = px + math.cos(ang) * Lf, py + math.sin(ang) * Lf
        polys.append(([(px, py), (ex, ey)], 0.9 * SC * .8))
        for k in range(1, 6):
            t = k / 6; bx, by = px + (ex - px) * t, py + (ey - py) * t; bl = Lf * 0.38 * (1 - t)
            for sgn in (-1, 1):
                aa = ang + sgn * 0.9
                polys.append(([(bx, by), (bx + math.cos(aa) * bl, by + math.sin(aa) * bl)], 0.55 * SC * .8))
    feathers = gaussian_filter(poly_mask(N, polys, 2, 0.5), 0.6)
    n1 = fbm(rng, N, [14 * SC, 5 * SC, 1.6 * SC, 0.9 * SC], [0.37, 0.32, 0.2, 0.11])
    grow_ = np.clip(1 - edge_d / 0.2, 0, 1) ** 1.6 + np.clip(1 - np.hypot(np.minimum(x - a_, b_ - x), np.minimum(y - a_, b_ - y)) / ((b_ - a_) * 0.36), 0, 1) ** 2 * 0.6
    rime = np.clip((n1 * 0.5 + grow_ * 1.4 - 0.75) * 2.2, 0, 1)
    rime = np.clip(rime * (0.7 + 0.3 * np.clip(noise(rng, (N, N), 0.6 * SC), -1, 1)) + feathers * np.clip(grow_ * 1.2, 0, 1) * 0.8, 0, 1)
    haze = np.clip(1 - edge_d / 0.14, 0, 1) ** 2 * 0.2
    speck = np.clip(noise(rng, (N, N), 0.55) - 2.4, 0, None) * 1.4 * (fib > 0.2)
    cry = np.clip(gaussian_filter(speck, 0.6) * 1.2, 0, 1) * 0.5
    col = col + (C('#eaf4f7') - col) * np.clip(0.8 * rime + haze + 0.6 * cry, 0, 0.92)[..., None]
    col = col * (1 - 0.35 * (g * np.clip(rime, 0, 1))[..., None])   # the printed lines show faintly through the rime
    relief = fib * 0.05 + rime * 0.8 + cry * 0.2 - g * 0.3
    col = depth_shade(relief, col, 0.7)
    rough = np.clip(0.78 - 0.1 * sheen + 0.15 * rime, 0, 1)
    save(col, 'ice3d-frost.webp'); save_rb(relief, rough, 'ice3d-frost-rb.webp')


def scallops(rng, size, warp):
    """the scalloped face of cave ice (meltwater eddies scoop the ice into shallow dishes with sharp rims): a Voronoi of dishes
    ~size px, its edges bent a little. → (dish depth 0 (rim) .. 1 (the dish's middle), rim mask)"""
    from scipy.ndimage import distance_transform_edt
    y, x = np.mgrid[0:N, 0:N].astype(float)
    k = int((N / size) ** 2); seeds = np.zeros((N, N), bool)
    seeds[rng.integers(0, N, k), rng.integers(0, N, k)] = True
    wx = (x + noise(rng, (N, N), 26 * SC) * warp).clip(0, N - 1).astype(int); wy = (y + noise(rng, (N, N), 26 * SC) * warp).clip(0, N - 1).astype(int)
    _, (iy, ix) = distance_transform_edt(~seeds, return_indices=True)
    lab = (iy * N + ix)[wy, wx]
    edge = (lab != np.roll(lab, 1, 0)) | (lab != np.roll(lab, 1, 1)) | (lab != np.roll(lab, -1, 0)) | (lab != np.roll(lab, -1, 1))
    de = distance_transform_edt(~edge)
    depth = np.clip(de / (size * 0.45), 0, 1)
    depth = 1 - (1 - depth) ** 2.2          # steep at the rim, flat in the middle: a dish
    return depth, gaussian_filter(edge.astype(float), 0.6)


def cave():
    """(2026-12-09 ユーザー「カーリングの盤を追加で2種」) 氷の洞窟 — redone (2026-12-09 ユーザー「盤面のテクスチャは模様のせいで盤が
    見づらくてダメ。これも透明度が高い氷系にしたい（水が透けるやつ）」「カラーは2枚目の感じ」: an ice cave lit in pastel blue,
    aqua, pink and violet): clear ice in layers like the lake — no pattern on it. models/icereversi.js looks INTO it: the deep
    layer (ice3d-cave-deep.webp) at the bottom with parallax — clear aqua water over a pale floor, pools of coloured light from
    the cave's lamps (cyan, pink, violet) drifting soft over it, a few frozen bubbles; the mid layer (the -rb picture's B) a few
    faint veils of light; the surface (ice3d-cave.webp, RGBA) only the grid, the house's star points and a breath of frost."""
    rng = np.random.default_rng(173)
    y, x = np.mgrid[0:N, 0:N].astype(float) / N
    tone = fbm(rng, N, [300 * SC, 90 * SC], [0.75, 0.25])
    # the deep layer: an even clear aqua, a little lighter toward the middle (the floor rising), the lamps' light in wide soft pools
    base = C('#2b8fc4') * (1 - 0.25 * np.hypot(x - .5, y - .5)[..., None]) + C('#0f4f86') * np.clip(0.3 - 0.25 * tone, 0, .3)[..., None]
    deep = base.copy()
    for (cx, cy, r, col, k) in [(.18, .22, .34, '#7fe8ff', .5), (.82, .3, .3, '#ff9ad8', .38), (.72, .84, .36, '#b79cff', .42), (.2, .78, .28, '#8ff2d6', .32), (.5, .5, .22, '#d6f6ff', .25)]:
        m = np.exp(-((x - cx) ** 2 + (y - cy) ** 2) / (r * r)) * (0.75 + 0.25 * np.clip(tone + .5, 0, 1))
        deep = deep + (C(col) - deep) * np.clip(m * k, 0, .6)[..., None]
    bf, bg = bubbles(rng, 140, 0.5, 2.0)
    deep = deep + (C('#eefaff') - deep) * np.clip(gaussian_filter(0.35 * bf + 0.7 * bg, 1.0), 0, .7)[..., None]
    # the mid layer: a few long faint veils of light in the body of the ice (slide over the deep layer as the view turns)
    polys = []
    for _ in range(6):
        x0, y0, a = rng.uniform(0, N), rng.uniform(0, N), rng.uniform(0, math.pi); pts = []
        for k in range(50):
            a += rng.normal(0, 0.05); x0 += math.cos(a) * 16 * SC; y0 += math.sin(a) * 16 * SC; pts.append((x0, y0))
        polys.append((pts, rng.uniform(2, 4) * SC))
    vm = poly_mask(N, polys, 2, 0.8)
    mid = np.clip(gaussian_filter(vm, 10 * SC) * 1.1 + gaussian_filter(vm, 2 * SC) * 0.25, 0, 1) * 0.55
    # the surface: the grid, the stars, a breath of frost — nothing else
    g = grid(1.7, 0.5); gs = grid(4.0, 1.6); st = stars(0.06)
    dust = frost_dust(rng, 0.18)
    fs = np.clip(flecks(rng, 60) * 1.2, 0, 1)
    a_ = np.zeros((N, N)); c_ = np.zeros((N, N, 3))
    def lay(col, k):
        nonlocal a_, c_
        k = np.clip(k, 0, 1); c_ = c_ * (a_ * (1 - k))[..., None] + C(col) * k[..., None]; a_ = a_ * (1 - k) + k
        c_ = np.where(a_[..., None] > 1e-6, c_ / np.maximum(a_, 1e-6)[..., None], 0)
    lay('#8fd0ee', 0.22 * gs)
    lay('#eefaff', 0.85 * g)
    lay('#eefaff', 0.85 * st)
    lay('#e2f4fb', 0.35 * dust)
    lay('#f4fcff', 0.7 * fs)
    surf = np.dstack([np.clip(c_, 0, 255), np.clip(a_ * 255, 0, 255)])
    Image.fromarray(surf.astype(np.uint8), 'RGBA').save(os.path.join(OUT, 'ice3d-cave.webp'), quality=90, method=6)
    print('ice3d-cave.webp', os.path.getsize(os.path.join(OUT, 'ice3d-cave.webp')))
    save(deep, 'ice3d-cave-deep.webp', 86)
    relief = tone * 0.02 - g * 0.8 + dust * 0.3
    rough = 0.03 + 0.35 * g + 0.6 * dust
    save_rb(relief, rough, 'ice3d-cave-rb.webp', mid)


def frost_flowers(rng, n):
    """frost flowers: rosettes of feathery ice crystals that grow on new black ice on a still, cold night — each a cluster of
    fine spikes from a middle, a few side-feathers on every spike. → mask"""
    polys = []
    dens = np.clip(fbm(rng, N, [300 * SC, 90 * SC], [0.7, 0.3]) * 0.8 + 0.25, 0, 1)
    for _ in range(n):
        while True:
            cx, cy = rng.uniform(0, N), rng.uniform(0, N)
            if rng.uniform() < dens[int(cy), int(cx)] ** 2: break
        size = rng.uniform(3, 11) * SC * (1.6 if rng.uniform() < .12 else 1)
        for k in range(rng.integers(5, 12)):
            a = rng.uniform(0, 2 * math.pi); L_ = size * rng.uniform(.5, 1.1)
            ex, ey = cx + math.cos(a) * L_, cy + math.sin(a) * L_
            polys.append(([(cx, cy), (ex, ey)], 0.55 * SC))
            for j in range(1, 4):
                t = j / 4; bx, by = cx + (ex - cx) * t, cy + (ey - cy) * t; bl = L_ * .3 * (1 - t)
                for sg in (-1, 1):
                    aa = a + sg * 0.75
                    polys.append(([(bx, by), (bx + math.cos(aa) * bl, by + math.sin(aa) * bl)], 0.4 * SC))
    return gaussian_filter(poly_mask(N, polys, 2, 0.5), 0.45)


def crater():
    """(2026-12-09 ユーザー「カーリングの盤を追加で2種」) オーロラの火口湖: black ice on a crater lake, in layers like the lake (the 3D
    board looks into it: ice3d-crater-deep.webp at the bottom with parallax, the surface RGBA over it). The ice is new and
    clear, almost black over the deep water: strings of gas bubbles rising from the crater's floor frozen in it (short chains
    of beads, deep and soft), and on the surface frost flowers in drifts, a faint powder blown round in rings (the ice dips to
    the middle: the snow settles in rings round it), the printed grid. The aurora is not painted: models/icereversi.js
    reflects it in the ice, moving."""
    rng = np.random.default_rng(181)
    y, x = np.mgrid[0:N, 0:N].astype(float)
    depth = fbm(rng, N, [240 * SC, 60 * SC], [0.7, 0.3])
    r = np.hypot(x - N / 2, y - N / 2) / (N / 2)
    base = C('#03070d') * (1 + 0.15 * depth[..., None]) + C('#0f2a3a') * np.clip(0.35 + 0.25 * depth - 0.25 * (1 - r), 0, 1)[..., None] * 0.7
    # the bubble strings: chains of small beads, the beads shrinking up the chain, soft (deep)
    bm = np.zeros((N, N))
    for _ in range(160):
        bx, by = rng.uniform(0, N), rng.uniform(0, N); a = rng.uniform(0, 2 * math.pi); rr0 = rng.uniform(1.5, 4.5) * SC; dep = rng.uniform(.3, 1)
        for k in range(rng.integers(4, 14)):
            rr = rr0 * (1 - k * .05); bx += math.cos(a) * rr * 2.4; by += math.sin(a) * rr * 2.4; a += rng.normal(0, .15)
            x0, x1, y0, y1 = int(max(0, bx - rr - 3)), int(min(N, bx + rr + 4)), int(max(0, by - rr - 3)), int(min(N, by + rr + 4))
            if x1 <= x0 or y1 <= y0 or rr <= 0: continue
            d = np.hypot(x[y0:y1, x0:x1] - bx, y[y0:y1, x0:x1] - by) / rr
            body = np.clip((1 - d) * 2.5, 0, 1) * (0.4 + 0.4 * np.clip(d, 0, 1)) * dep
            bm[y0:y1, x0:x1] = np.maximum(bm[y0:y1, x0:x1], body)
    deep = base + (C('#a8c8dc') - base) * np.clip(gaussian_filter(bm, 1.6) * 0.75, 0, .7)[..., None]
    # the mid layer: a few bigger flat bubbles half way down, sharper
    mid = np.clip(gaussian_filter(flecks(rng, 110), 0.7) * 0.55, 0, 1)
    # the surface
    g = grid(1.7, 0.5); gs = grid(4.0, 1.6); st = stars(0.06)
    ff = frost_flowers(rng, 90)
    ang = np.arctan2(y - N / 2, x - N / 2)
    rings = np.zeros((N, N))
    for rr, w in ((0.34, .05), (0.55, .06), (0.78, .07), (0.97, .05)):
        wav = rr + 0.025 * np.sin(ang * 5 + rr * 9) + 0.015 * np.sin(ang * 11 + rr * 3) + 0.02 * noise(rng, (N, N), 40 * SC)
        rings = np.maximum(rings, np.exp(-((r - wav) / w) ** 2))
    powder = np.clip(rings * np.clip(fbm(rng, N, [10 * SC, 2.5 * SC], [0.6, 0.4]) * 0.7 + 0.2, 0, 1), 0, 1) * 0.16
    dust = frost_dust(rng, 0.3)
    a_ = np.zeros((N, N)); c_ = np.zeros((N, N, 3))
    def lay(col, k):
        nonlocal a_, c_
        k = np.clip(k, 0, 1); c_ = c_ * (a_ * (1 - k))[..., None] + C(col) * k[..., None]; a_ = a_ * (1 - k) + k
        c_ = np.where(a_[..., None] > 1e-6, c_ / np.maximum(a_, 1e-6)[..., None], 0)
    lay('#9fb9cc', 0.25 * gs)
    lay('#d8e8f2', powder)
    lay('#e2eef6', 0.5 * gaussian_filter(ff, 0.8 * SC))
    lay('#dcebf4', 0.8 * g)
    lay('#dcebf4', 0.85 * st)
    lay('#d6e8f0', 0.45 * dust)
    surf = np.dstack([np.clip(c_, 0, 255), np.clip(a_ * 255, 0, 255)])
    Image.fromarray(surf.astype(np.uint8), 'RGBA').save(os.path.join(OUT, 'ice3d-crater.webp'), quality=92, method=6)
    print('ice3d-crater.webp', os.path.getsize(os.path.join(OUT, 'ice3d-crater.webp')))
    save(deep, 'ice3d-crater-deep.webp', 88)
    relief = depth * 0.02 - g * 0.8 + ff * 0.5 + powder * 0.4 + dust * 0.3
    rough = 0.03 + 0.35 * g + 0.6 * ff + 0.5 * powder + 0.6 * dust
    save_rb(relief, rough, 'ice3d-crater-rb.webp', mid)


if __name__ == '__main__':
    todo = sys.argv[1:] or ['rink', 'lake', 'glacier', 'frost', 'cave', 'crater']
    for k in todo: globals()[k]()
