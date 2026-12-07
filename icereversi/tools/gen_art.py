#!/usr/bin/env python3
"""Rendered art for 氷上リバーシ (top view, light from the upper left). Nothing on the page is a flat vector shape: the
boards (ice, grid, the rim with its 32 launch slots) and the stones are rendered here with material texture.
  boards   img/bd-<key>.webp        1024 px: the rim (margin M) and the 8 × 8 playing field
  stones   img/st-<set>-<b|w>.webp   256 px, RGBA: one face of a stone (the page flips between the two)
boards: rink (an indoor rink: white ice over painted lines, skate scuffs) · lake (black lake ice: depth, trapped bubbles,
        cracks, a snowy shore) · glacier (blue glacier ice, layered) · frost (the classic green board, frozen over)
stones: classic (black and white lacquer) · ice (obsidian and frosted ice) · granite (curling granite: dark and light,
        each with its own band) · glass (smoked and milk glass)
Geometry (shared with app.js GEO): margin M on every side, cell U = (1 − 2M) / 8.
python3 tools/gen_art.py [boards] [stones]"""
import os, sys, math, numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter, map_coordinates

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'img')
os.makedirs(OUT, exist_ok=True)
M = 0.085
U = (1 - 2 * M) / 8
NB = 1024
L = np.array([-0.5, -0.62, 0.6]); L = L / np.linalg.norm(L)
Hh = L + np.array([0, 0, 1.0]); Hh = Hh / np.linalg.norm(Hh)


def C(h):
    h = h.lstrip('#'); return np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)], float)


def noise(rng, shape, s, aniso=None, wrap=False):
    x = rng.standard_normal(shape)
    x = gaussian_filter(x, aniso if aniso else s, mode='wrap' if wrap else 'reflect')
    return x / (x.std() + 1e-9)


def fbm(rng, N, scales, weights):
    out = np.zeros((N, N))
    for s, w in zip(scales, weights): out += noise(rng, (N, N), s) * w
    return out


def normals(h):
    gy, gx = np.gradient(h)
    n = np.dstack([-gx, -gy, np.ones_like(h)]); n /= np.linalg.norm(n, axis=2, keepdims=True)
    return n


def shade(h, albedo, gloss=40, spec=0.5, amb=0.42, env=None):
    n = normals(h)
    diff = np.clip(n @ L, 0, 1)
    sp = np.clip(n @ Hh, 0, 1) ** gloss * spec
    col = albedo * (amb + (1 - amb) * diff[..., None])
    col = col + sp[..., None] * 255
    if env is not None: col = col + env
    return col


def save(arr, name, q=88, alpha=None):
    a = np.clip(arr, 0, 255).astype(np.uint8)
    if alpha is not None:
        im = Image.fromarray(np.dstack([a, np.clip(alpha * 255, 0, 255).astype(np.uint8)]), 'RGBA')
    else:
        im = Image.fromarray(a, 'RGB')
    im.save(os.path.join(OUT, name), quality=q, method=6); print(name, os.path.getsize(os.path.join(OUT, name)))


def mask_lines(N, segs, width, ss=2, soft=0.7):
    im = Image.new('L', (N * ss, N * ss), 0); d = ImageDraw.Draw(im)
    for (x0, y0), (x1, y1), w in segs:
        d.line([x0 * ss, y0 * ss, x1 * ss, y1 * ss], fill=255, width=max(1, int(round(w * width * ss))))
    a = np.asarray(im.resize((N, N), Image.LANCZOS)).astype(float) / 255
    return gaussian_filter(a, soft) if soft else a


def poly_mask(N, polys, ss=2, soft=0.6):
    im = Image.new('L', (N * ss, N * ss), 0); d = ImageDraw.Draw(im)
    for pts, w in polys:
        d.line([(x * ss, y * ss) for x, y in pts], fill=255, width=max(1, int(round(w * ss))), joint='curve')
    a = np.asarray(im.resize((N, N), Image.LANCZOS)).astype(float) / 255
    return gaussian_filter(a, soft) if soft else a


def field_box(N=NB):
    return M * N, (1 - M) * N


def grid_segs(N=NB, inset=0.0):
    a, b = field_box(N); out = []
    for k in range(9):
        v = a + k * U * N
        out.append(((v, a - inset), (v, b + inset), 1.0)); out.append(((a - inset, v), (b + inset, v), 1.0))
    return out


def lane_centres(N=NB):
    """(x, y, side) of the 32 launch slots, in the middle of the rim"""
    a, b = field_box(N); r = M * N * 0.5; out = []
    for i in range(8):
        c = a + (i + 0.5) * U * N
        out += [(c, r, 'T'), (c, N - r, 'B'), (r, c, 'L'), (N - r, c, 'R')]
    return out


def field_mask(N=NB, soft=1.0):
    y, x = np.mgrid[0:N, 0:N].astype(float); a, b = field_box(N)
    m = ((x >= a) & (x <= b) & (y >= a) & (y <= b)).astype(float)
    return gaussian_filter(m, soft)


def scuffs(rng, N, n, length=(120, 520), width=(0.6, 2.2), curve=0.0025):
    """skate marks: long gentle arcs, brighter where the blade cut, fading at both ends"""
    polys = []
    for _ in range(n):
        x, y = rng.uniform(0, N), rng.uniform(0, N); ang = rng.uniform(0, math.pi * 2); Lx = rng.uniform(*length)
        k = rng.uniform(-curve, curve); pts = []
        for t in np.linspace(0, Lx, 40):
            a = ang + k * t; pts.append((x + math.cos(ang) * t + math.cos(a + math.pi / 2) * k * t * t * 0.5 * 40, y + math.sin(ang) * t + math.sin(a + math.pi / 2) * k * t * t * 0.5 * 40))
        polys.append((pts, rng.uniform(*width)))
    m = np.zeros((N, N))
    for pts, w in polys:
        mm = poly_mask(N, [(pts, w)], 2, 0.5)
        m = np.maximum(m, mm * rng.uniform(0.25, 1.0))
    return m


def cracks(rng, N, n, reach=(80, 260)):
    """branching fracture lines in clear ice (white planes seen edge-on)"""
    polys = []
    def grow(x, y, ang, L_, w, depth):
        pts = [(x, y)]; step = 6
        for _ in range(int(L_ / step)):
            ang += rng.normal(0, 0.22); x += math.cos(ang) * step; y += math.sin(ang) * step; pts.append((x, y))
            if depth < 3 and rng.random() < 0.035: grow(x, y, ang + rng.choice([-1, 1]) * rng.uniform(0.5, 1.2), L_ * 0.5, w * 0.6, depth + 1)
        polys.append((pts, w))
    for _ in range(n):
        x, y = rng.uniform(0, N), rng.uniform(0, N)
        for k in range(rng.integers(2, 5)): grow(x, y, rng.uniform(0, 2 * math.pi), rng.uniform(*reach), rng.uniform(1.0, 2.2), 0)
    return poly_mask(N, polys, 2, 0.6)


def bubbles(rng, N, n, rmin=1.5, rmax=7):
    """air trapped in the ice: bright rims, a dark core on the shadow side"""
    y, x = np.mgrid[0:N, 0:N].astype(float)
    rim = np.zeros((N, N)); core = np.zeros((N, N))
    for _ in range(n):
        cx, cy, r = rng.uniform(0, N), rng.uniform(0, N), rng.uniform(rmin, rmax) * (1 if rng.random() < .85 else 2.2)
        x0, x1, y0, y1 = int(max(0, cx - r - 3)), int(min(N, cx + r + 4)), int(max(0, cy - r - 3)), int(min(N, cy + r + 4))
        if x1 <= x0 or y1 <= y0: continue
        d = np.hypot(x[y0:y1, x0:x1] - cx, y[y0:y1, x0:x1] - cy)
        rim[y0:y1, x0:x1] = np.maximum(rim[y0:y1, x0:x1], np.clip(1 - np.abs(d - r) / 1.1, 0, 1) * np.clip(0.4 + 0.6 * ((cx - x[y0:y1, x0:x1]) + (cy - y[y0:y1, x0:x1])) / (2 * r + 1e-6) + .3, 0, 1))
        core[y0:y1, x0:x1] = np.maximum(core[y0:y1, x0:x1], np.clip((r - d) / 1.2, 0, 1) * 0.4)
    return rim, core


def env_reflection(N, k=1.0, cool=(210, 230, 245)):
    """a broad window reflection across the polished surface (upper left → lower right)"""
    y, x = np.mgrid[0:N, 0:N].astype(float) / N
    band = np.exp(-((x * 0.8 + y * 1.0 - 0.55) / 0.22) ** 2) * 0.55 + np.exp(-((x * 0.8 + y - 1.15) / 0.06) ** 2) * 0.25
    return band[..., None] * np.array(cool, float)[None, None, :] / 255 * 60 * k


def slot_marks(N, depth_col, rim_h, rng, kind='notch'):
    """the 32 launch slots in the rim: a shallow scooped groove pointing into the field, plus a little worn mark"""
    y, x = np.mgrid[0:N, 0:N].astype(float)
    h = np.zeros((N, N)); m = np.zeros((N, N))
    return h, m   # (2026-12-08: the slots read as film sprockets; the page draws the launch points instead)
    hw, hl = U * N * 0.22, M * N * 0.36
    for cx, cy, side in lane_centres(N):
        if side in 'TB':
            dx = np.abs(x - cx) / hw; dy = np.abs(y - cy) / hl
        else:
            dx = np.abs(y - cy) / hw; dy = np.abs(x - cx) / hl
        e = np.clip(1 - (dx ** 2 + dy ** 4), 0, 1)
        h -= e ** 0.6 * 2.6; m = np.maximum(m, np.clip(e * 3, 0, 1))
    return h, m


# =========================================================================================== boards
def rink_board():
    rng = np.random.default_rng(31); N = NB
    fm = field_mask(N, 1.2)
    # ice: almost white, a cool tint, faint cloudiness and snow where blades scraped
    base = np.ones((N, N, 3)) * C('#e8f1f6')
    cloud = fbm(rng, N, [80, 22, 6], [0.5, 0.3, 0.2])
    base = base * (1 + 0.025 * cloud[..., None]) - np.array([10, 4, 0]) * np.clip(cloud, 0, None)[..., None] * 0.6
    # painted grid under the ice: a soft blue line, blurred by the ice above it
    g = mask_lines(N, grid_segs(N), 3.2, 2, 1.6)
    g2 = mask_lines(N, grid_segs(N), 1.2, 2, 0.5)
    paint = C('#6f9fc7')
    col = base * (1 - 0.55 * g[..., None]) + paint * 0.55 * g[..., None]
    col = col * (1 - 0.18 * g2[..., None]) + C('#4f84b5') * 0.18 * g2[..., None]
    # the four little marks at the star points (as on a reversi board), painted the same way
    a, b = field_box(N)
    yy, xx = np.mgrid[0:N, 0:N].astype(float)
    for i in (2, 6):
        for j in (2, 6):
            d = np.hypot(xx - (a + i * U * N), yy - (a + j * U * N)); dot = np.clip(1 - d / (U * N * 0.07), 0, 1)
            col = col * (1 - 0.7 * dot[..., None]) + paint * 0.7 * dot[..., None]
    # skate scuffs and snow
    sc = scuffs(rng, N, 160, (90, 480), (0.5, 1.9))
    snow = np.clip(fbm(rng, N, [3, 1.2], [0.6, 0.4]) * 0.5 + 0.2, 0, 1) * np.clip(sc * 1.3 + gaussian_filter(sc, 3) * 0.6, 0, 1)
    col = col + (255 - col) * (0.55 * sc + 0.25 * snow)[..., None]
    h = cloud * 0.25 - sc * 0.6
    ice = shade(h, col, gloss=80, spec=0.55, amb=0.86, env=env_reflection(N, 1.0))
    # rim: white dasher board (painted, slightly uneven) with a blue kick strip at the field edge
    rim = np.ones((N, N, 3)) * C('#f2f4f3') * (1 + 0.02 * fbm(rng, N, [40, 4], [0.6, 0.4])[..., None])
    edge = np.clip(1 - np.abs(np.maximum(np.abs(xx - N / 2), np.abs(yy - N / 2)) - (N / 2 - M * N)) / (N * 0.012), 0, 1)
    rim = rim * (1 - 0.8 * edge[..., None]) + C('#2f5f93') * 0.8 * edge[..., None]
    sh, sm = slot_marks(N, None, None, rng)
    rh = sh + 0.6 * fbm(rng, N, [2], [1]) * 0.1 - edge * 0.6
    rimc = shade(rh, rim, gloss=30, spec=0.25, amb=0.6)
    rimc = rimc * (1 - 0.25 * sm[..., None]) + C('#b8d2e6') * 0.25 * sm[..., None]
    # the ice meets the rim with a soft shadow
    shadow = gaussian_filter(1 - fm, 6) * fm
    out = ice * fm[..., None] + rimc * (1 - fm[..., None])
    out *= (1 - 0.18 * shadow)[..., None]
    save(out, 'bd-rink.webp')


def lake_board():
    rng = np.random.default_rng(47); N = NB
    fm = field_mask(N, 1.5)
    y, x = np.mgrid[0:N, 0:N].astype(float)
    depth = fbm(rng, N, [160, 50, 14], [0.55, 0.3, 0.15])
    base = C('#0f2232') * (1 + 0.25 * depth[..., None]) + C('#1d4a63') * np.clip(depth * 0.4 + 0.3, 0, 1)[..., None] * 0.5
    # cracks, bubbles, a few frozen-in leaves of frost
    cr = cracks(rng, N, 7)
    rim_b, core_b = bubbles(rng, N, 420, 1.2, 4.2)
    col = base + (C('#d9eef7') - base) * (0.65 * cr)[..., None]
    col = col + (C('#e8f6fb') - col) * (0.75 * rim_b)[..., None] - (col * 0.4 * core_b[..., None])
    # grid: scored into the ice with a blade (a fine white line with a glint)
    g = mask_lines(N, grid_segs(N), 1.7, 2, 0.55)
    gs = mask_lines(N, grid_segs(N), 4.0, 2, 1.6)
    col = col * (1 - 0.15 * gs[..., None]) + (C('#cfe6f1') - col) * 0.0
    col = col + (C('#e4f2f8') - col) * (0.72 * g)[..., None]
    a, b = field_box(N)
    for i in (2, 6):
        for j in (2, 6):
            d = np.hypot(x - (a + i * U * N), y - (a + j * U * N)); dot = np.clip(1 - d / (U * N * 0.06), 0, 1)
            col = col + (C('#e4f2f8') - col) * (0.8 * dot)[..., None]
    sc = scuffs(rng, N, 50, (80, 300), (0.4, 1.2))
    col = col + (C('#c8dce6') - col) * (0.35 * sc)[..., None]
    h = depth * 0.15 - g * 0.8 - sc * 0.4
    ice = shade(h, col, gloss=120, spec=0.75, amb=0.9, env=env_reflection(N, 0.9, (170, 200, 220)))
    # shore: packed snow, blue in the shade, glittering grains
    snow = np.ones((N, N, 3)) * C('#eef3f6')
    sn = fbm(rng, N, [30, 8, 2], [0.5, 0.3, 0.2])
    snow = snow * (1 + 0.03 * sn[..., None]) - np.array([16, 8, 0]) * np.clip(-sn, 0, None)[..., None]
    sh, sm = slot_marks(N, None, None, rng)
    sh2 = sh * 0.8 + sn * 0.5
    snowc = shade(sh2, snow, gloss=10, spec=0.08, amb=0.62)
    glit = (rng.random((N, N)) > 0.9965) * rng.uniform(0.4, 1, (N, N))
    snowc = snowc + glit[..., None] * 90
    snowc = snowc * (1 - 0.2 * sm[..., None]) + C('#9cc0d6') * 0.2 * sm[..., None]
    shadow = gaussian_filter(1 - fm, 7) * fm
    out = ice * fm[..., None] + snowc * (1 - fm[..., None])
    out *= (1 - 0.35 * shadow)[..., None]
    save(out, 'bd-lake.webp')


def glacier_board():
    rng = np.random.default_rng(53); N = NB
    fm = field_mask(N, 1.4)
    y, x = np.mgrid[0:N, 0:N].astype(float)
    # layered blue ice: bands bent by slow flow, the deeper ones bluer
    warp = noise(rng, (N, N), 0, aniso=(140, 60)) * 40
    lay = np.sin((y * 0.9 + x * 0.35 + warp) / 23.0) * 0.5 + np.sin((y * 0.9 + x * 0.35 + warp) / 7.0) * 0.18
    tone = fbm(rng, N, [120, 30], [0.7, 0.3])
    t = np.clip(0.5 + 0.22 * lay + 0.25 * tone, 0, 1)[..., None]
    col = C('#bfe6ef') * (1 - t) + C('#2c8fb0') * t
    rim_b, core_b = bubbles(rng, N, 260, 1.0, 3.2)
    col = col + (C('#eaf8fb') - col) * (0.6 * rim_b)[..., None]
    g = mask_lines(N, grid_segs(N), 1.9, 2, 0.6)
    gs = mask_lines(N, grid_segs(N), 5.0, 2, 2.0)
    col = col * (1 - 0.12 * gs[..., None])
    col = col + (C('#f1fbfd') - col) * (0.65 * g)[..., None]
    a, b = field_box(N)
    for i in (2, 6):
        for j in (2, 6):
            d = np.hypot(x - (a + i * U * N), y - (a + j * U * N)); dot = np.clip(1 - d / (U * N * 0.06), 0, 1)
            col = col + (C('#f1fbfd') - col) * (0.8 * dot)[..., None]
    sc = scuffs(rng, N, 40, (60, 240), (0.4, 1.0))
    col = col + (255 - col) * (0.25 * sc)[..., None]
    h = lay * 0.12 - g * 0.8
    ice = shade(h, col, gloss=90, spec=0.6, amb=0.88, env=env_reflection(N, 0.8, (210, 240, 250)))
    # rim: weathered grey-blue rock (moraine stone)
    rock = fbm(rng, N, [40, 10, 3, 1], [0.4, 0.3, 0.2, 0.1])
    rimc = C('#7f8a90') * (1 + 0.12 * rock[..., None])
    sh, sm = slot_marks(N, None, None, rng)
    rimc = shade(rock * 1.2 + sh, rimc, gloss=12, spec=0.1, amb=0.55)
    rimc = rimc * (1 - 0.3 * sm[..., None]) + C('#cfe9f1') * 0.3 * sm[..., None]
    shadow = gaussian_filter(1 - fm, 6) * fm
    out = ice * fm[..., None] + rimc * (1 - fm[..., None])
    out *= (1 - 0.28 * shadow)[..., None]
    save(out, 'bd-glacier.webp')


def frost_board():
    rng = np.random.default_rng(61); N = NB
    fm = field_mask(N, 1.0)
    y, x = np.mgrid[0:N, 0:N].astype(float)
    # the classic green board, with a thin glaze of ice and feathery rime growing in from the edges
    felt = C('#1f7a4d') * (1 + 0.05 * fbm(rng, N, [1.2, 6], [0.6, 0.4])[..., None])
    g = mask_lines(N, grid_segs(N), 2.4, 2, 0.6)
    col = felt * (1 - 0.85 * g[..., None]) + C('#0d2f1f') * 0.85 * g[..., None]
    a, b = field_box(N)
    for i in (2, 6):
        for j in (2, 6):
            d = np.hypot(x - (a + i * U * N), y - (a + j * U * N)); dot = np.clip(1 - d / (U * N * 0.075), 0, 1)
            col = col * (1 - dot[..., None]) + C('#0d2f1f') * dot[..., None]
    # rime: dendrite feathers (branching short strokes), denser near the edges and the corners
    edge_d = np.minimum.reduce([x - a, b - x, y - a, b - y]) / (b - a)
    polys = []
    for _ in range(900):
        side = rng.integers(4); s = rng.uniform(a, b); dd = rng.exponential(0.06) * (b - a)
        if side == 0: px, py, ang = s, a + dd, math.pi / 2
        elif side == 1: px, py, ang = s, b - dd, -math.pi / 2
        elif side == 2: px, py, ang = a + dd, s, 0
        else: px, py, ang = b - dd, s, math.pi
        ang += rng.normal(0, 0.7); Lf = rng.uniform(8, 34)
        ex, ey = px + math.cos(ang) * Lf, py + math.sin(ang) * Lf
        polys.append(([(px, py), (ex, ey)], 0.9))
        for k in range(1, 5):
            t = k / 5; bx, by = px + (ex - px) * t, py + (ey - py) * t; bl = Lf * 0.35 * (1 - t)
            for sgn in (-1, 1):
                aa = ang + sgn * 0.9
                polys.append(([(bx, by), (bx + math.cos(aa) * bl, by + math.sin(aa) * bl)], 0.6))
    n1 = fbm(rng, N, [14, 5, 1.6, 0.7], [0.35, 0.3, 0.2, 0.15])
    grow_ = np.clip(1 - edge_d / 0.16, 0, 1) ** 1.6 + np.clip(1 - np.hypot(np.minimum(x - a, b - x), np.minimum(y - a, b - y)) / ((b - a) * 0.32), 0, 1) ** 2 * 0.6
    rime = np.clip((n1 * 0.5 + grow_ * 1.4 - 0.75) * 2.2, 0, 1)
    rime = rime * (0.75 + 0.25 * np.clip(noise(rng, (N, N), 0.6), -1, 1))
    haze = np.clip(1 - edge_d / 0.12, 0, 1) ** 2 * 0.2
    col = col + (C('#eaf4f7') - col) * np.clip(0.8 * rime + haze, 0, 0.9)[..., None]
    h = rime * 0.8 + fbm(rng, N, [1.5], [1]) * 0.05
    board = shade(h, col, gloss=90, spec=0.45, amb=0.8, env=env_reflection(N, 0.7, (200, 230, 220)))
    # frame: dark lacquered wood with frost in the grain
    wd = noise(rng, (N, N), 0, aniso=(1.2, 60)) * 0.5 + noise(rng, (N, N), 0, aniso=(8, 160)) * 0.5
    frame = C('#2a1b12') * (1 + 0.18 * wd[..., None])
    sh, sm = slot_marks(N, None, None, rng)
    framec = shade(sh + wd * 0.2, frame, gloss=50, spec=0.35, amb=0.6)
    fr = np.clip(fbm(rng, N, [1.0, 3], [0.6, 0.4]) * 0.6 - 0.3, 0, 1)
    framec = framec + (C('#dfe9ee') - framec) * (0.45 * fr)[..., None]
    framec = framec * (1 - 0.25 * sm[..., None]) + C('#cde3ea') * 0.25 * sm[..., None]
    shadow = gaussian_filter(1 - fm, 5) * fm
    out = board * fm[..., None] + framec * (1 - fm[..., None])
    out *= (1 - 0.3 * shadow)[..., None]
    save(out, 'bd-frost.webp')


# =========================================================================================== stones
NS = 256


def disc_field(N=NS, R=0.44, bevel=0.10):
    y, x = np.mgrid[0:N, 0:N].astype(float)
    cx = cy = N / 2; r = np.hypot(x - cx, y - cy) / N
    inside = np.clip((R - r) * N / 1.2, 0, 1)
    # height: flat top with a rounded bevel to the edge
    e = np.clip((R - r) / bevel, 0, 1)
    h = np.sqrt(1 - (1 - e) ** 2) * inside
    return x, y, r, inside, h


def stone(name, top, gloss=70, spec=0.7, R=0.44, bevel=0.11, tex=None, extra=None, rim_dark=0.35, alpha_mul=1.0):
    x, y, r, inside, h = disc_field(NS, R, bevel)
    if tex is not None: h = h + tex * inside
    col = top.copy()
    col = shade(h * 6.0, col, gloss=gloss, spec=spec, amb=0.55)
    col = col * (1 - rim_dark * np.clip(1 - (R - r) / bevel, 0, 1)[..., None] * inside[..., None])
    if extra is not None: col = extra(col, x, y, r, inside)
    save(col, f'st-{name}.webp', q=90, alpha=inside * alpha_mul)


def classic_stones():
    rng = np.random.default_rng(5)
    t = noise(rng, (NS, NS), 1.0) * 0.004
    stone('classic-b', np.ones((NS, NS, 3)) * C('#1d1e23'), gloss=60, spec=0.9, tex=t, bevel=0.14)
    stone('classic-w', np.ones((NS, NS, 3)) * C('#f2efe8'), gloss=70, spec=0.35, tex=t, rim_dark=0.25)


def ice_stones():
    rng = np.random.default_rng(9)
    # obsidian: deep black glass with a faint conchoidal ripple
    rip = np.sin(np.hypot(*np.mgrid[0:NS, 0:NS] - NS * 0.3) / 6.0) * 0.004 + noise(rng, (NS, NS), 6) * 0.004
    stone('ice-b', np.ones((NS, NS, 3)) * C('#121318') + noise(rng, (NS, NS), 20)[..., None] * 4, gloss=140, spec=0.9, tex=rip)
    # frosted ice: white-blue, a crystal fan inside, a clear rim
    def ice_extra(col, x, y, r, inside):
        ang = np.arctan2(y - NS / 2, x - NS / 2)
        fan = np.clip(noise(rng, (NS, NS), 0, aniso=(0.6, 5)) * 0.5 - 0.4, 0, 1) * np.clip(1 - r / 0.42, 0, 1) * 0.6
        frost = np.clip(noise(rng, (NS, NS), 1.2) * 0.5 + 0.5, 0, 1) * 0.12
        col = col + (255 - col) * (fan + frost)[..., None]
        return col
    stone('ice-w', np.ones((NS, NS, 3)) * C('#dbeaf2'), gloss=110, spec=0.8, tex=noise(rng, (NS, NS), 2) * 0.006, extra=ice_extra, rim_dark=0.18)


def granite(rng, base, specks):
    g = np.ones((NS, NS, 3)) * C(base)
    n = noise(rng, (NS, NS), 0.8) * 0.5 + noise(rng, (NS, NS), 2.5) * 0.5
    for colr, thr in specks:
        m = (n > thr).astype(float); m = gaussian_filter(m, 0.6)
        g = g * (1 - m[..., None]) + C(colr) * m[..., None]
        n = noise(rng, (NS, NS), 0.9)
    return g


def granite_stones():
    rng = np.random.default_rng(13)
    def band(colr):
        def f(col, x, y, r, inside):
            m = np.clip(1 - np.abs(r - 0.31) / 0.035, 0, 1) ** 1.5
            return col * (1 - 0.85 * m[..., None]) + C(colr) * 0.85 * m[..., None]
        return f
    stone('granite-b', granite(rng, '#3b3e44', [('#16171a', 1.0), ('#6b6e73', 1.3), ('#9a9ca0', 1.9)]), gloss=60, spec=0.4, tex=noise(rng, (NS, NS), 1) * 0.004, extra=band('#c23b32'))
    stone('granite-w', granite(rng, '#c9c7c2', [('#8d8b88', 1.0), ('#f2f0ec', 1.2), ('#5d5c5a', 2.0)]), gloss=60, spec=0.35, tex=noise(rng, (NS, NS), 1) * 0.004, extra=band('#e9b52a'), rim_dark=0.25)


def glass_stones():
    rng = np.random.default_rng(17)
    def inner(colr, k):
        def f(col, x, y, r, inside):
            glow = np.clip(1 - r / 0.36, 0, 1) ** 2 * k
            seeds = (rng.random((NS, NS)) > 0.9975).astype(float); seeds = gaussian_filter(seeds, 0.8) * 3 * (r < 0.36)
            return col + (C(colr) - col) * glow[..., None] + seeds[..., None] * 60
        return f
    stone('glass-b', np.ones((NS, NS, 3)) * C('#2b2a30'), gloss=150, spec=0.95, tex=noise(rng, (NS, NS), 8) * 0.003, extra=inner('#4a4654', 0.5))
    stone('glass-w', np.ones((NS, NS, 3)) * C('#ecebe6'), gloss=130, spec=0.6, tex=noise(rng, (NS, NS), 8) * 0.003, extra=inner('#ffffff', 0.4), rim_dark=0.22)


if __name__ == '__main__':
    what = sys.argv[1:] or ['boards', 'stones']
    if 'boards' in what:
        rink_board(); lake_board(); glacier_board(); frost_board()
    if 'stones' in what:
        classic_stones(); ice_stones(); granite_stones(); glass_stones()
