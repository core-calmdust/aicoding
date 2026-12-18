"""BORROWED TIME — stage 1 ASH AVENUE: the backgrounds and the street props (claude/bitbox-rungun-style.md §6).

Night in Cinder City under a swollen red moon; ash drifts down. The backgrounds are packed with information —
brick, signs, pipes, lit windows with something in them, laundry, fire escapes, rust and water streaks — but kept in
a narrower, cooler band of value and saturation than the actors so Rook and the gang never sink into them.
Layers: sky (fixed) → far skyline (0.15) → tenements (0.45) → the street, its shopfronts and props (1.0).
"""
import math
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from kit import Sprite, M, Ramp, hx, shift, mix
import bits
import os

W, H = 320, 240
GROUND = 200
FONT = os.path.join(os.path.dirname(__file__), 'fonts', 'Bungee-Regular.ttf')


class C:
    """a plain RGBA canvas with a few painting helpers (backgrounds are painted, not lit part by part)"""
    def __init__(self, w, h, fill=None):
        self.w, self.h = w, h
        self.a = np.zeros((h, w, 4), np.uint8)
        if fill:
            self.a[:] = hx(fill)
        self.yy, self.xx = np.mgrid[0:h, 0:w]

    def rect(self, x, y, w, h, col):
        x0, y0 = max(0, int(x)), max(0, int(y)); x1, y1 = min(self.w, int(x + w)), min(self.h, int(y + h))
        if x1 > x0 and y1 > y0:
            self.a[y0:y1, x0:x1] = hx(col) if isinstance(col, str) else col

    def px(self, x, y, col):
        x, y = int(x), int(y)
        if 0 <= x < self.w and 0 <= y < self.h:
            self.a[y, x] = hx(col)

    def mask(self, m, col):
        self.a[m] = hx(col) if isinstance(col, str) else col

    def poly(self, pts):
        im = Image.new('L', (self.w, self.h)); ImageDraw.Draw(im).polygon([(float(x), float(y)) for x, y in pts], fill=255)
        return np.array(im) > 0

    def ell(self, cx, cy, rx, ry):
        im = Image.new('L', (self.w, self.h)); ImageDraw.Draw(im).ellipse([cx - rx, cy - ry, cx + rx - .01, cy + ry - .01], fill=255)
        return np.array(im) > 0

    def line(self, pts, col, w=1):
        im = Image.new('L', (self.w, self.h)); ImageDraw.Draw(im).line([(float(x), float(y)) for x, y in pts], fill=255, width=w)
        self.a[np.array(im) > 0] = hx(col)

    def shade(self, m, k, col='#120a1a'):
        """darken what is painted under mask m toward the night shadow colour by k (0..1)"""
        m = m & (self.a[..., 3] > 0)
        c = np.array(hx(col)[:3], float)
        a = self.a[..., :3].astype(float)
        a[m] = a[m] * (1 - k) + c * k
        self.a[..., :3] = a.astype(np.uint8)

    def sh(self, x, y, w, h, k=0.45, soft=True):
        """a cast shadow box; its far (bottom) row is dithered so it falls off rather than stops"""
        m = (self.xx >= x) & (self.xx < x + w) & (self.yy >= y) & (self.yy < y + h)
        if soft and h >= 2:
            last = (self.yy == int(y + h - 1)) & ((self.xx + self.yy) % 2 == 0)
            m &= ~last
        self.shade(m, k)

    def text(self, s, x, y, size, col, font=FONT, anchor='la'):
        im = Image.new('L', (self.w, self.h)); d = ImageDraw.Draw(im)
        f = ImageFont.truetype(font, size); d.fontmode = '1'
        d.text((x, y), s, font=f, fill=255, anchor=anchor)
        m = np.array(im) > 127
        self.a[m] = hx(col)
        return m

    def paste(self, im, x, y):
        b = Image.fromarray(self.a, 'RGBA'); b.alpha_composite(im, (int(x), int(y))); self.a = np.array(b)

    def img(self):
        return Image.fromarray(self.a, 'RGBA')


def grad(c, y0, y1, cols):
    n = len(cols) - 1
    for y in range(int(y0), int(y1)):
        t = (y - y0) / max(1, (y1 - y0)) * n
        i = min(n - 1, int(t)); f = t - i
        # banded (no smooth gradients in pixel art): 4 steps between keys, ordered dither on the seam
        step = int(f * 4) / 4
        col = mix(cols[i], cols[i + 1], step)
        col2 = mix(cols[i], cols[i + 1], min(1, step + 0.25))
        c.a[y, :] = hx(col)
        if (f * 4) % 1 > 0.5:
            c.a[y, (np.arange(c.w) + y) % 2 == 0] = hx(col2)


# ================================================================ sky
class SC(C):
    """a supersampled canvas for the distance (こあ2 2026-12-18「全体的にAAがかかったような背景にして情報量を増やした感じに、
    特に遠景」): painted ss times larger with the same logical coordinates, so lines, windows and edges can be finer
    than a pixel, then averaged down to its logical size — every edge gets its in-between tones, and detail smaller
    than a pixel survives as texture. Logical coordinates are floats; xx/yy are the logical position of each fine pixel."""
    def __init__(self, w, h, ss=3, fill=None):
        self.ss = ss
        self.W, self.H = w, h                              # logical size
        super().__init__(w * ss, h * ss, fill)
        self.yy = (np.mgrid[0:h * ss, 0:w * ss][0] + 0.5) / ss
        self.xx = (np.mgrid[0:h * ss, 0:w * ss][1] + 0.5) / ss

    def _b(self, x, y, w, h):
        s = self.ss
        return int(round(x * s)), int(round(y * s)), int(round((x + w) * s)), int(round((y + h) * s))

    def rect(self, x, y, w, h, col):
        x0, y0, x1, y1 = self._b(x, y, w, h)
        x0, y0, x1, y1 = max(0, x0), max(0, y0), min(self.w, x1), min(self.h, y1)
        if x1 > x0 and y1 > y0:
            self.a[y0:y1, x0:x1] = hx(col) if isinstance(col, str) else col

    def px(self, x, y, col):
        self.rect(int(x), int(y), 1, 1, col)

    def dot(self, x, y, col, r=0.5):
        """a fine point r logical px across (a sub-pixel speck once averaged)"""
        self.rect(x, y, r, r, col)

    def poly(self, pts):
        s = self.ss
        im = Image.new('L', (self.w, self.h)); ImageDraw.Draw(im).polygon([(float(x) * s, float(y) * s) for x, y in pts], fill=255)
        return np.array(im) > 0

    def ell(self, cx, cy, rx, ry):
        s = self.ss
        im = Image.new('L', (self.w, self.h)); ImageDraw.Draw(im).ellipse([(cx - rx) * s, (cy - ry) * s, (cx + rx) * s - .01, (cy + ry) * s - .01], fill=255)
        return np.array(im) > 0

    def line(self, pts, col, w=1):
        s = self.ss
        im = Image.new('L', (self.w, self.h)); ImageDraw.Draw(im).line([(float(x) * s, float(y) * s) for x, y in pts], fill=255, width=max(1, int(round(w * s))))
        self.a[np.array(im) > 0] = hx(col)

    def text(self, s_, x, y, size, col, font=FONT, anchor='la'):
        s = self.ss
        im = Image.new('L', (self.w, self.h)); d = ImageDraw.Draw(im)
        f = ImageFont.truetype(font, size * s); d.fontmode = '1'
        d.text((x * s, y * s), s_, font=f, fill=255, anchor=anchor)
        m = np.array(im) > 127
        self.a[m] = hx(col)
        return m

    def paste(self, im, x, y):
        im = im.resize((im.width * self.ss, im.height * self.ss), Image.NEAREST)
        b = Image.fromarray(self.a, 'RGBA'); b.alpha_composite(im, (int(round(x * self.ss)), int(round(y * self.ss)))); self.a = np.array(b)

    def img(self):
        """averaged down to the logical size (alpha-weighted, so no dark fringe where it meets the clear sky)"""
        a = self.a.astype(np.float32); s = self.ss
        al = a[..., 3:4] / 255.0
        pre = np.concatenate([a[..., :3] * al, al], 2)
        pre = pre.reshape(self.H, s, self.W, s, 4).mean((1, 3))
        out = np.zeros((self.H, self.W, 4), np.float32)
        al2 = pre[..., 3:4]
        out[..., :3] = np.where(al2 > 1e-4, pre[..., :3] / np.maximum(al2, 1e-4), 0)
        out[..., 3:4] = al2 * 255
        return Image.fromarray(np.clip(out + 0.5, 0, 255).astype(np.uint8), 'RGBA')


def grad_s(c, y0, y1, cols, seed=1):
    """a smooth gradient for a supersampled canvas (the averaging and a little grain stand in for the dither)"""
    rng = np.random.default_rng(seed)
    n = len(cols) - 1
    keys = np.array([hx(k)[:3] for k in cols], np.float32)
    ys = np.arange(c.h) / c.ss
    t = np.clip((ys - y0) / max(1e-6, (y1 - y0)), 0, 1) * n
    i = np.minimum(n - 1, t.astype(int)); f = (t - i)[:, None]
    rows = keys[i] * (1 - f) + keys[i + 1] * f
    grain = rng.normal(0, 2.2, (c.h, c.w, 1)).astype(np.float32)
    c.a[..., :3] = np.clip(rows[:, None, :] + grain, 0, 255).astype(np.uint8)
    c.a[..., 3] = 255


def sky():
    """the night sky, painted 4x and averaged down (SC): a smooth red-black gradient, the swollen moon with soft
    craters and a hot rim, long cloud bands lit from below with soft edges, stars of several sizes"""
    c = SC(W, H, 4)
    grad_s(c, 0, 200, ['#0c0612', '#1a0a1a', '#300c1e', '#4e1222', '#6a1a24', '#7a2626'])
    c.rect(0, 200, W, 40, '#7a2626')
    rng = np.random.default_rng(5)
    # stars in the dark top: specks, a few brighter with a faint cross
    for k in range(150):
        x, y = rng.uniform(0, W), rng.uniform(0, 80) ** 1.0
        r = rng.choice([0.35, 0.5, 0.75], p=[0.6, 0.3, 0.1])
        col = ['#5a3a5a', '#7a5a7a', '#c8a0c0', '#e8d0e0'][int(rng.integers(0, 4))]
        c.dot(x, y, col, r)
        if r > 0.7:
            c.rect(x - 0.9, y + 0.25, 2.5, 0.25, '#6a4a6a'); c.rect(x + 0.25, y - 0.9, 0.25, 2.5, '#6a4a6a')
    # the moon: huge, low, a soft halo, craters, the hot rim upper-left
    cx, cy, r = 220, 62, 40
    halo = Image.new('L', (c.w, c.h)); ImageDraw.Draw(halo).ellipse([(cx - r - 16) * 4, (cy - r - 16) * 4, (cx + r + 16) * 4, (cy + r + 16) * 4], fill=150)
    from PIL import ImageFilter
    halo = np.array(halo.filter(ImageFilter.GaussianBlur(28)), np.float32)[..., None] / 255.0
    hc = np.array(hx('#7a1c26')[:3], np.float32)
    c.a[..., :3] = np.clip(c.a[..., :3] * (1 - halo * 0.7) + hc * halo * 0.7, 0, 255).astype(np.uint8)
    m = c.ell(cx, cy, r, r)
    c.mask(m, '#b0302c')
    c.mask(c.ell(cx - 6, cy - 6, r - 6, r - 6) & m, '#c03a30')
    c.mask(c.ell(cx - 12, cy - 12, r - 16, r - 16) & m, '#cc4636')
    c.mask(c.ell(cx - 16, cy - 16, r - 26, r - 26) & m, '#d85240')
    c.mask(m & ~c.ell(cx - 2.5, cy - 2.5, r - 0.75, r - 0.75), '#f07a54')   # the lit rim upper-left
    c.mask(m & c.ell(cx + 4, cy + 4, r - 1, r - 1) & ~c.ell(cx + 1, cy + 1, r - 3, r - 3) & (c.xx > cx) & (c.yy > cy), '#8e2428')
    for (x, y, rr) in ((202, 46, 6), (232, 80, 9), (230, 42, 4), (196, 74, 5), (248, 56, 4), (214, 90, 4), (190, 58, 3),
                       (240, 70, 2.2), (208, 64, 1.8), (224, 54, 1.5), (186, 70, 1.6), (252, 76, 2.4), (218, 76, 1.4)):
        cm = c.ell(x, y, rr, rr * 0.86) & m
        c.mask(cm, '#a42c2c')
        c.mask(cm & ~c.ell(x + 0.6, y + 0.6, rr - 0.6, rr * 0.86 - 0.6), '#7a1c22')
        c.mask(c.ell(x + 0.8, y + 0.8, rr - 1.0, rr * .86 - 1.0) & m & ~c.ell(x - 0.6, y - 0.6, rr - 0.6, rr * .86 - 0.6), '#e06648')
    # the maria: faint darker seas
    for (x, y, rx, ry) in ((210, 56, 12, 8), (234, 70, 10, 12), (220, 84, 9, 5)):
        mm = c.ell(x, y, rx, ry) & m
        sub = c.a[mm, :3].astype(np.float32); c.a[mm, :3] = (sub * 0.9).astype(np.uint8)
    # clouds on their own layer, softened, then laid over: long bands, dark tops, lit red from below
    cl = SC(W, H, 4)
    for (y, x0, x1, th) in ((54, -20, 150, 5), (66, 120, 340, 4), (150, -10, 120, 6), (162, 180, 330, 5), (34, 230, 340, 3), (184, 40, 200, 4),
                            (110, 260, 340, 3), (128, -20, 70, 3)):
        for k in range(3):
            xs = x0 + k * 18; xe = x1 - k * 22
            cm = cl.poly([(xs, y + k * 2), (xe, y + k * 2 - 1), (xe - 8, y + th + k * 2), (xs + 10, y + th + 1 + k * 2)])
            cl.mask(cm, ['#3a1220', '#4a1624', '#5e1c26'][k])
        # wisps trailing off each end
        for k in range(6):
            wx = x0 + rng.uniform(0, x1 - x0); cl.mask(cl.ell(wx, y + rng.uniform(-1, th), rng.uniform(4, 12), rng.uniform(0.6, 1.4)), '#3a1220')
        cl.mask(cl.poly([(x0 + 30, y + th + 4), (x1 - 40, y + th + 3), (x1 - 46, y + th + 5), (x0 + 36, y + th + 6)]), '#9a3a32')
    cim = Image.fromarray(cl.a, 'RGBA').filter(ImageFilter.GaussianBlur(3))
    b = Image.fromarray(c.a, 'RGBA'); b.alpha_composite(cim); c.a = np.array(b)
    return c.img()


# ================================================================ far skyline (tiles every 640)
def far():
    """Cinder City across the river, painted 4x and averaged down (SC): three depths of towers — the farthest only
    needles and masts in the haze, then deco towers with setbacks, piers, window grids, rooftop signs and beacons,
    then the factory shore (chimneys and their smoke, a gas holder, cranes, sawtooth sheds) — and the suspension
    bridge in front, its cables and deck lamps. Every element is drawn at x, x-640 and x+640 so the strip tiles."""
    w, h = 640, 190     # drawn from 10 px down the screen: the towers stand up behind the tenements' roofs
    LO = 40             # the shore and the bridge sit this much lower than the towers' feet would
    c = SC(w, h, 4)
    rng = np.random.default_rng(21)

    def rep(fn, x, *a, **k):
        for o in (-w, 0, w):
            fn(x + o, *a, **k)

    # ---- depth A: the farthest needles, masts with guy wires, sparse pale lights
    colA, litA = '#4e2438', '#9a6a5a'

    def needle(x, top, bw):
        c.rect(x, top, bw, h - top, colA)
        c.rect(x + bw * 0.3, top - 6, bw * 0.4, 6, colA)
        c.line([(x + bw / 2, top - 6), (x + bw / 2, top - 20)], colA, 0.35)
        c.dot(x + bw / 2 - 0.25, top - 20.5, '#ff5a4a', 0.6)
        for wy in np.arange(top + 3, h, 3.2):
            for wx in np.arange(x + 1, x + bw - 1, 2.0):
                if rng.random() < 0.08:
                    c.dot(wx, wy, litA, 0.6)

    def mast(x, top):
        c.line([(x, h), (x, top)], colA, 0.3)
        for k in range(4):
            yy = top + 4 + k * 8
            c.line([(x - 0.8, yy), (x + 0.8, yy)], colA, 0.3)
        c.line([(x, top + 6), (x - 14, h)], colA, 0.2); c.line([(x, top + 6), (x + 14, h)], colA, 0.2)
        c.dot(x - 0.3, top - 0.6, '#ff4a3a', 0.7); c.dot(x - 0.3, top + 14, '#ff4a3a', 0.5)

    x = 0
    while x < w:
        bw = rng.uniform(6, 16)
        rep(needle, x, int(rng.integers(18, 60)), bw)
        x += bw + rng.uniform(4, 22)
    for mx in (52, 214, 371, 533):
        rep(mast, mx + rng.uniform(-6, 6), int(rng.integers(6, 18)))

    # ---- depth B: deco towers
    colB, edgeB = '#341a2c', '#4e2a3c'
    WARM = ['#d89a5a', '#b87848', '#8a5a3a']

    def tower(x, top, bw, kind):
        # stepped setbacks and a crown
        c.rect(x, top, bw, h - top, colB)
        st = int(rng.integers(1, 4))
        for k in range(st):
            inset = (k + 1) * bw * 0.14
            c.rect(x + inset, top - (k + 1) * 4.5, bw - inset * 2, 4.5, colB)
        ct = top - st * 4.5
        if kind == 0:     # spire
            c.poly_fill = None
            c.mask(c.poly([(x + bw / 2 - 1.6, ct), (x + bw / 2 + 1.6, ct), (x + bw / 2, ct - 16)]), colB)
            c.dot(x + bw / 2 - 0.3, ct - 16.5, '#ff4a3a', 0.7)
        elif kind == 1:   # a crown of arches lit from inside
            for k in range(4):
                ax = x + bw * (0.2 + k * 0.18)
                c.mask(c.ell(ax, ct + 1.5, 1.2, 2.2) & (c.yy < ct + 2), '#c8783e')
        elif kind == 2:   # water tower on legs
            tx = x + bw * 0.6
            c.rect(tx, ct - 6, 5, 4.5, colB); c.mask(c.poly([(tx - 0.2, ct - 6), (tx + 5.2, ct - 6), (tx + 2.5, ct - 8.5)]), colB)
            c.line([(tx + 0.5, ct - 1.5), (tx + 0.5, ct)], colB, 0.3); c.line([(tx + 4.5, ct - 1.5), (tx + 4.5, ct)], colB, 0.3)
        # piers: thin lighter lines down the face (the deco verticals), the lit edge on the left
        c.rect(x, top, 0.5, h - top, edgeB)
        for px_ in np.arange(x + 2, x + bw - 1, 3.0):
            c.rect(px_, top + 2, 0.25, h - top, edgeB)
        # windows: a fine grid, lit in runs (whole floors working late), a few cool TV-blue
        for wy in np.arange(top + 2.5, h - 1, 2.6):
            run = rng.random() < 0.12
            for wx in np.arange(x + 1.0, x + bw - 1.2, 1.5):
                r = rng.random()
                if (run and r < 0.7) or r < 0.06:
                    c.rect(wx, wy, 0.75, 1.0, WARM[int(rng.integers(0, 3))])
                elif r < 0.075:
                    c.rect(wx, wy, 0.75, 1.0, '#5a8aa8')
        # a rooftop sign on some
        if rng.random() < 0.35 and bw > 14:
            word = ['HOTEL', 'BANK', 'RADIO', 'DRUGS', 'TIMES', 'GIN'][int(rng.integers(0, 6))]
            col = ['#ff5a4a', '#5ae0ff', '#ffb04a'][int(rng.integers(0, 3))]
            ww = len(word) * 2.6
            c.rect(x + bw / 2 - ww / 2, ct - 1.0, ww, 0.3, '#1a0c16')                  # the sign's frame on the roof
            for k in np.arange(x + bw / 2 - ww / 2 + 0.5, x + bw / 2 + ww / 2, 3.0):
                c.rect(k, ct - 1.0, 0.25, 1.0, '#1a0c16')
            c.text(word, x + bw / 2, ct - 5.0, 4, col, anchor='ma')

    x = -4
    while x < w:
        bw = rng.uniform(14, 34)
        rep(tower, x, int(rng.integers(34, 84)), bw, int(rng.integers(0, 4)))
        x += bw + rng.uniform(-2, 6)

    # ---- depth C: the factory shore
    colC, edgeC = '#1e0c18', '#3a1c2c'

    def shed(x, top, bw):
        c.rect(x, top, bw, h - top, colC)
        for k in np.arange(x, x + bw, 6):
            c.mask(c.poly([(k, top), (k + 6, top), (k + 6, top - 4)]), colC)
            c.rect(k + 4.6, top - 3.2, 1.2, 3.2, '#a8703c')          # the lit north lights
        for k in np.arange(x + 2, x + bw - 2, 4.0):
            if rng.random() < 0.3:
                c.rect(k, top + 4, 2.2, 1.6, '#c88a48')

    stacks = []

    def chimney(x, top, cw):
        if 0 <= x < w:
            stacks.append((x + cw / 2, top))
        c.mask(c.poly([(x, h), (x + cw, h), (x + cw * 0.8, top), (x + cw * 0.2, top)]), colC)
        c.rect(x + cw * 0.15, top, cw * 0.7, 1.2, edgeC)
        for k in range(3):
            c.rect(x + cw * 0.2, top + 6 + k * 7, cw * 0.6, 0.4, '#4a2232')
        c.dot(x + cw / 2 - 0.3, top - 0.8, '#ff4a3a', 0.6)

    def gasholder(x, top, gw):
        c.rect(x, top, gw, h - top, colC)
        c.rect(x, top, gw, 1.0, edgeC)
        for k in np.arange(x, x + gw + 0.1, gw / 6):
            c.rect(k, top - 6, 0.35, h - top + 6, '#2a1420')               # the guide frame
        for yy in (top - 6, top + 4, top + 14):
            c.rect(x - 0.5, yy, gw + 1, 0.35, '#2a1420')
        for k in range(5):
            c.rect(x, top + 2 + k * 5, gw, 0.3, edgeC)

    def crane(x, top, reach):
        for yy in np.arange(top, h, 2.0):
            c.line([(x, yy), (x + 2, yy + 2)], colC, 0.25)
        c.rect(x, top, 0.4, h - top, colC); c.rect(x + 2, top, 0.4, h - top, colC)
        c.line([(x - 6, top), (x + reach, top)], colC, 0.45)
        c.line([(x + 1, top - 5), (x + reach * 0.7, top)], colC, 0.25); c.line([(x + 1, top - 5), (x - 6, top)], colC, 0.25)
        c.line([(x + reach * 0.6, top), (x + reach * 0.6, top + 18)], colC, 0.2)
        c.dot(x + reach - 0.5, top - 0.7, '#ff4a3a', 0.6)

    x = 0
    plan = ['shed', 'chim', 'gas', 'shed', 'crane', 'chim', 'shed', 'shed', 'gas', 'crane', 'chim', 'shed']
    k = 0
    while x < w:
        kind = plan[k % len(plan)]; k += 1
        if kind == 'shed':
            bw = rng.uniform(30, 60); rep(shed, x, LO + int(rng.integers(96, 116)), bw); x += bw + rng.uniform(2, 10)
        elif kind == 'chim':
            rep(chimney, x, LO + int(rng.integers(62, 84)), rng.uniform(4, 6)); rep(chimney, x + 9, LO + int(rng.integers(70, 90)), rng.uniform(3.5, 5)); x += 18
        elif kind == 'gas':
            gw = rng.uniform(22, 30); rep(gasholder, x, LO + int(rng.integers(92, 102)), gw); x += gw + 6
        else:
            rep(crane, x + 6, LO + int(rng.integers(78, 92)), rng.uniform(24, 34)); x += 14

    # ---- the suspension bridge, in front of the shore
    by = LO + 124
    bcol = '#160812'

    def bridge_span(x0):
        for tx in (x0 + 40, x0 + 280, x0 + 400, x0 + 640 - 40):
            c.rect(tx - 2.4, by - 38, 1.4, h - by + 38, bcol); c.rect(tx + 1.0, by - 38, 1.4, h - by + 38, bcol)   # two legs
            for yy in (by - 38, by - 26, by - 14):
                c.rect(tx - 2.6, yy, 5.2, 1.2, bcol)                                           # and their portals
            c.rect(tx - 2.4, by - 38, 0.4, h - by + 38, '#3e1c2a')                            # moonlit edge
            c.dot(tx - 0.3, by - 39.2, '#ff4a3a', 0.8)
        for (a0, a1) in ((x0 + 40, x0 + 280), (x0 + 400, x0 + 640 - 40), (x0 + 280, x0 + 400)):
            pts = [(a0 + (a1 - a0) * t / 40, by - 37 + 33 * (1 - (2 * t / 40 - 1) ** 2)) for t in range(41)]
            c.line(pts, bcol, 0.6)
            for t in range(1, 40, 2):                                      # hangers
                xx = a0 + (a1 - a0) * t / 40; yy = by - 37 + 33 * (1 - (2 * t / 40 - 1) ** 2)
                c.line([(xx, yy), (xx, by)], bcol, 0.2)
        c.rect(x0, by, 640, 2.2, bcol); c.rect(x0, by + 2.2, 640, 0.6, '#3a1a26')
        for lx in np.arange(x0 + 4, x0 + 640, 9):
            c.dot(lx, by - 1.2, '#ffc070', 0.6)                            # deck lamps
            c.rect(lx + 0.1, by + 3.5, 0.4, 5 + (lx % 3), '#5a3028')       # their smear on the river
    bridge_span(0)
    # the river under it, darker, with a few broken reflections
    c.rect(0, by + 3, w, h - by - 3, '#120610')
    for k in range(140):
        rx, ry = rng.uniform(0, w), rng.uniform(by + 5, h - 1)
        c.rect(rx, ry, rng.uniform(1, 4), 0.3, ['#4a1e26', '#6a3028', '#2a1018'][k % 3])
    for lx in np.arange(4, w, 9):
        c.rect(lx + 0.1, by + 3.5, 0.4, 5 + (lx % 3), '#6a3a2c')
    # smoke from the chimneys drifting off to the left, soft and see-through
    img = c.img()
    sm = Image.new('RGBA', (w * 4, h * 4)); d = ImageDraw.Draw(sm)
    for (sx, sy) in stacks:
        for k in range(14):
            r = 3 + k * 1.3
            px_, py_ = sx - k * 4.2 + math.sin(k * 0.9) * 2, sy - k * 2.6
            for o in (-w, 0, w):
                d.ellipse([(px_ + o - r) * 4, (py_ - r * 0.7) * 4, (px_ + o + r) * 4, (py_ + r * 0.7) * 4], fill=(84, 40, 52, max(0, 150 - k * 10)))
    sm = sm.resize((w, h), Image.BOX)
    img = Image.alpha_composite(img, sm) if False else img
    out = Image.new('RGBA', (w, h)); out.alpha_composite(sm); out.alpha_composite(img)
    return glow(mist(out, '#4a1a28', LO + 96, h, 0.0, 0.35), 140, 1.6, 0.7)


# ================================================================ tenements (tiles every 768)
BRICK = ['#2a1a26', '#3a2230', '#4a2a36', '#5a343e']
WIN_LIT = ['#e8b060', '#c88a48', '#8a5a3a']


def bricks(c, x, y, w, h, cols, seed=0):
    if getattr(c, 'ss', 1) > 1:
        return bricks_fine(c, x, y, w, h, cols, seed)
    rng = np.random.default_rng(seed)
    c.rect(x, y, w, h, cols[1])
    for by in range(int(y), int(y + h), 3):
        off = 0 if (by // 3) % 2 == 0 else 3
        c.rect(x, by + 2, w, 1, cols[0])                          # mortar line
        for bx in range(int(x) - off, int(x + w), 6):
            c.rect(max(x, bx + 5), by, 1, 2, cols[0])
            if rng.random() < 0.25:
                c.rect(max(x, bx), by, min(5, x + w - bx), 2, cols[2])
            if rng.random() < 0.05:
                c.rect(max(x, bx), by, 2, 1, cols[3])


def bricks_fine(c, x, y, w, h, cols, seed=0):
    """brick on a supersampled canvas: every brick its own tone with a lit top lip and a shadowed foot, chipped
    corners and pits, soot patches — finer than a pixel, so once averaged it reads as worn texture, not a grid"""
    rng = np.random.default_rng(seed)
    c.rect(x, y, w, h, cols[1])
    lip = mix(cols[2], cols[3], 0.6); foot = mix(cols[1], cols[0], 0.5)
    for by in np.arange(y, y + h, 3):
        off = 0 if int((by - y) // 3) % 2 == 0 else 3
        for bx in np.arange(x - off, x + w, 6):
            x0 = max(x, bx); x1 = min(x + w, bx + 5)
            if x1 <= x0:
                continue
            r = rng.random()
            if r < 0.30:
                c.rect(x0, by, x1 - x0, 2, cols[2])
            elif r < 0.42:
                c.rect(x0, by, x1 - x0, 2, foot)
            c.rect(x0, by, x1 - x0, 0.34, lip)                         # the lit top lip
            c.rect(x0, by + 1.67, x1 - x0, 0.33, foot)                 # the shadowed foot
            if rng.random() < 0.12:
                c.rect(x0 + rng.uniform(0, 3.5), by + rng.uniform(0, 1.3), 0.67, 0.67, cols[0])   # a pit
            if rng.random() < 0.08:
                c.rect(x0, by, 1.0, 0.67, cols[0])                    # a chipped corner
        c.rect(x, by + 2, w, 1, cols[0])                             # mortar
        for bx in np.arange(x - off, x + w, 6):
            c.rect(bx + 5, by, 1, 2, cols[0])
    # soot and damp: soft speckled patches (computed on a box, not the whole canvas)
    S_ = c.ss
    for _ in range(int(w * h / 900) + 1):
        px_, py_, rx, ry = x + rng.uniform(0, w), y + rng.uniform(0, h), rng.uniform(4, 12), rng.uniform(3, 9)
        X0, X1 = int(max(x, px_ - rx) * S_), int(min(x + w, px_ + rx) * S_); Y0, Y1 = int(max(y, py_ - ry) * S_), int(min(y + h, py_ + ry) * S_)
        if X1 <= X0 or Y1 <= Y0:
            continue
        yy, xx = c.yy[Y0:Y1, X0:X1], c.xx[Y0:Y1, X0:X1]
        m = (((xx - px_) / rx) ** 2 + ((yy - py_) / ry) ** 2 < 1) & (rng.random(xx.shape) < 0.55)
        sub = c.a[Y0:Y1, X0:X1, :3].astype(np.float32)
        sub[m] = sub[m] * 0.78 + np.array([18, 10, 26], np.float32) * 0.22
        c.a[Y0:Y1, X0:X1, :3] = sub.astype(np.uint8)


def window(c, x, y, w, h, kind, rng, frame='#1a0e16', sill='#6a4a4e'):
    """a sash window at person scale (18 x 28): two panes split by the meeting rail, and a room behind it"""
    c.rect(x - 1, y - 1, w + 2, h + 2, frame)
    mr = y + h * 11 // 24                      # the meeting rail of the sash
    if kind == 'dark':
        c.rect(x, y, w, h, '#120a14'); c.rect(x, y, w, 1, '#24162a')
        c.rect(x + 1, y + 1, 3, h - 2, '#1a1020')                                   # a faint gleam down one side
        c.rect(x + w - 5, y + 2, 1, 6, '#2e2236'); c.rect(x + w - 6, y + 3, 1, 3, '#2e2236')
    elif kind == 'lit':
        c.rect(x, y, w, h, WIN_LIT[0]); c.rect(x, y + h - 3, w, 3, WIN_LIT[1])
        c.rect(x, y, w, 2, WIN_LIT[1])                                                 # the ceiling falls off into shade
        r = rng.random()
        if r < 0.3:   # curtains tied back, a hanging lamp
            c.rect(x, y, 4, h, '#a8484a'); c.rect(x + w - 4, y, 4, h, '#a8484a')
            c.rect(x + 3, y, 1, h, '#c86a62'); c.rect(x + w - 4, y, 1, h, '#7a2e34')
            c.rect(x + 1, mr + 2, 3, 2, '#d8a050'); c.rect(x + w - 4, mr + 2, 3, 2, '#d8a050')   # the tie-backs
            c.rect(x + w // 2, y, 1, 4, '#3a2224'); c.rect(x + w // 2 - 2, y + 4, 5, 2, '#5a3a2a'); c.px(x + w // 2, y + 6, '#fff4c8')
        elif r < 0.55:  # someone at the table: head and shoulders, a bottle
            fx = x + int(rng.integers(3, max(4, w - 8)))
            c.rect(fx, y + h - 9, 7, 9, '#3a2224'); c.rect(fx + 2, y + h - 14, 4, 5, '#3a2224'); c.rect(fx + 1, y + h - 15, 6, 2, '#2a1618')
            c.rect(x + 2, y + h - 6, 2, 6, '#3a5a3a'); c.px(x + 2, y + h - 7, '#2a2a2a')
            c.rect(x, y + h - 3, w, 3, '#6a4030')                                       # the table edge
        elif r < 0.75:  # plants on the sill, a picture on the wall
            for k in range(3):
                c.rect(x + 1 + k * 6, y + h - 5, 4, 5, '#7a4a2a'); c.rect(x + 1 + k * 6, y + h - 9, 4, 4, '#3a6a3a')
                c.px(x + 2 + k * 6, y + h - 10, '#5a8a4a')
            c.rect(x + 5, y + 5, 7, 5, '#5a3a2a'); c.rect(x + 6, y + 6, 5, 3, '#c8a878')
        else:           # a bare bulb and a coat on a hook
            c.rect(x + w // 2, y, 1, 5, '#3a2224'); c.rect(x + w // 2 - 1, y + 5, 3, 3, '#fff8d8')
            c.rect(x + 2, y + 8, 4, 12, '#5a4a3a'); c.rect(x + 3, y + 6, 2, 2, '#3a2a24')
    elif kind == 'tv':
        c.rect(x, y, w, h, '#3a4a6a'); c.rect(x, y + h - 10, w, 10, '#2a3450')
        c.rect(x + 3, y + h - 12, 10, 8, '#1a1a24'); c.rect(x + 4, y + h - 11, 8, 6, '#8ac0e0')      # the set, its glow
        c.rect(x + 12, y + 4, 4, 12, '#2a2a3a')                                                      # a man in a chair, back to us
    elif kind == 'blind':
        c.rect(x, y, w, h, WIN_LIT[1])
        down = y + h * (12 + int(rng.integers(0, 10))) // 24                          # the blind pulled most of the way
        for k in range(y, down, 2):
            c.rect(x, k, w, 1, WIN_LIT[2])
        c.rect(x, down, w, 1, '#5a3a2a'); c.rect(x + w // 2, down + 1, 1, 2, '#c8a060')
    # the sash: frame bars and the meeting rail, glazing bars in the top sash
    if getattr(c, 'ss', 1) > 1:
        c.rect(x, mr, w, 1.34, frame); c.rect(x + w / 2 - 0.33, y, 0.67, mr - y, frame)
        c.rect(x, mr + 1.34, w, 0.34, mix(frame, '#6a4a4e', 0.5))                  # light catching the rail
        if kind == 'dark':                                                          # the street's glow on the glass
            for k in range(2):
                c.line([(x + 1.5 + k * 2.2, y + h - 1), (x + 4.5 + k * 2.2, y + 2)], '#2e2236', 0.34)
        c.rect(x - 1, y + h + 1, w + 2, 0.67, sill); c.rect(x - 1, y + h + 1.67, w + 2, 0.67, mix(sill, '#120a14', 0.6))
        c.sh(x - 1, y + h + 2.34, w + 2, 1.5, 0.3, soft=False)                     # the sill's shadow on the brick
    else:
        c.rect(x, mr, w, 2, frame); c.rect(x + w // 2, y, 1, mr - y, frame)
        c.rect(x - 1, y + h + 1, w + 2, 1, sill)


def fire_escape(c, x, y, w, floors, fh, col='#140c14', hi='#4a3440'):
    for f in range(floors):
        py = y + f * fh
        c.rect(x, py, w, 1, hi); c.rect(x, py + 1, w, 1, col)
        for k in range(x, x + w, 2):
            c.rect(k, py - 5, 1, 5, col)
        c.rect(x, py - 6, w, 1, col)
        # the ladder between floors, alternating sides
        lx = x + 2 if f % 2 == 0 else x + w - 6
        for ky in range(py + 2, py + fh - 1, 2):
            c.rect(lx, ky, 4, 1, col)
        c.line([(lx, py + 2), (lx, py + fh)], col); c.line([(lx + 4, py + 2), (lx + 4, py + fh)], col)
        if getattr(c, 'ss', 1) > 1:   # finer than a pixel: the brackets under the grating and its shadow on the wall
            c.line([(x, py + 1.5), (x + w * 0.3, py + 7)], col, 0.5); c.line([(x + w, py + 1.5), (x + w * 0.7, py + 7)], col, 0.5)
            c.sh(x, py + 2, w, 2.5, 0.25, soft=False)


def laundry(c, x0, x1, y, rng, sag=4):
    pts = [(x0 + (x1 - x0) * t / 20, y + math.sin(t / 20 * math.pi) * sag) for t in range(21)]
    c.line(pts, '#2a1a24', 0.5 if getattr(c, 'ss', 1) > 1 else 1)
    k = x0 + 4
    while k < x1 - 6:
        t = (k - x0) / (x1 - x0); yy = y + math.sin(t * math.pi) * sag
        col = ['#8a6a7a', '#6a7a9a', '#9a8a6a', '#7a4a52'][int(rng.integers(0, 4))]
        ww, hh = int(rng.integers(4, 8)), int(rng.integers(5, 9))
        c.rect(k, yy + 1, ww, hh, col); c.rect(k, yy + 1 + hh - 1, ww, 1, mix(col, '#1a0e16', 0.4))
        k += ww + int(rng.integers(2, 5))


def tenement(c, x, w, top, seed, bcol=BRICK):
    rng = np.random.default_rng(seed)
    h = c.h - top
    bricks(c, x, top, w, h, bcol, seed)
    # cornice and roofline junk
    c.rect(x - 2, top - 3, w + 4, 3, '#1a0e16'); c.rect(x - 2, top - 3, w + 4, 1, '#5a3a44')
    if rng.random() < 0.6:
        tx = x + int(rng.integers(4, max(5, w - 18)))
        c.rect(tx, top - 17, 14, 12, '#24141e'); c.rect(tx + 1, top - 20, 12, 3, '#1a0e16')
        for k in range(tx + 1, tx + 14, 3):
            c.rect(k, top - 16, 1, 11, '#32202a')
        c.rect(tx + 2, top - 5, 1, 3, '#1a0e16'); c.rect(tx + 11, top - 5, 1, 3, '#1a0e16')
    if getattr(c, 'ss', 1) > 1:
        # roof junk finer than a pixel: TV aerials, a vent cowl, chimney pots, a pigeon or two on the cornice
        for _ in range(int(rng.integers(1, 4))):
            ax = x + rng.uniform(4, w - 4); ah = rng.uniform(8, 16)
            c.line([(ax, top - 3), (ax, top - 3 - ah)], '#1a0e16', 0.4)
            for k in range(3):
                yy = top - 3 - ah + 1.5 + k * 2.2; hw = 4 - k
                c.line([(ax - hw, yy), (ax + hw, yy)], '#1a0e16', 0.3)
        if rng.random() < 0.7:
            cx_ = x + rng.uniform(6, w - 10)
            c.rect(cx_, top - 9, 5, 6, '#24141e'); c.rect(cx_ - 0.5, top - 9.6, 6, 0.8, '#3a2430')
            for k in range(3):
                c.rect(cx_ + 0.5 + k * 1.6, top - 11, 1.0, 1.8, '#5a2e28')
        for _ in range(int(rng.integers(0, 3))):
            bx_ = x + rng.uniform(2, w - 4)
            c.mask(c.ell(bx_, top - 4.2, 1.2, 0.9), '#3a3440'); c.dot(bx_ + 0.8, top - 5.0, '#3a3440', 0.7)
    # windows in rows
    fh = 22
    for fy in range(top + 8, c.h - 30, fh):
        for wx in range(x + 6, x + w - 12, 16):
            r = rng.random()
            kind = 'lit' if r < 0.32 else 'tv' if r < 0.36 else 'blind' if r < 0.44 else 'dark'
            window(c, wx, fy, 9, 12, kind, rng)
            if rng.random() < 0.12:   # AC unit under the window
                c.rect(wx + 1, fy + 14, 7, 4, '#4a404a'); c.rect(wx + 1, fy + 14, 7, 1, '#6a5a66'); c.rect(wx + 2, fy + 16, 5, 1, '#2a2028')
    # drainpipe with a rust streak
    px = x + w - 4
    c.rect(px, top, 2, h, '#2a2230'); c.rect(px, top, 1, h, '#4a4050')
    for k in range(top + 20, c.h, 40):
        c.rect(px - 1, k, 4, 2, '#1a1420')
    c.rect(px - 3, top + 30, 1, 40, '#5a3020')
    # water stains / grime under the cornice
    for k in range(5):
        sx = x + int(rng.integers(0, w)); sl = int(rng.integers(6, 26))
        c.rect(sx, top, 1, sl, bcol[0])
    # fire escape on half of them
    if rng.random() < 0.6 and w > 60:
        fx = x + int(rng.integers(4, w - 40))
        fire_escape(c, fx, top + 22, 34, 4, fh)
    # a painted sign on the brick (faded)
    if rng.random() < 0.5:
        sy = top + int(rng.integers(20, 50))
        word = ['HOTEL', 'GARAGE', 'TAILOR', 'ROOMS', 'MOTOR OIL', 'COFFEE'][int(rng.integers(0, 6))]
        m = c.text(word, x + w // 2, sy, 8, '#7a5a5a', anchor='ma')


def mid():
    """the tenements behind the street, painted 3x and averaged down (SC: AA edges, finer brick, fittings and wires)"""
    w, h = 768, 200
    c = SC(w, h, 3)
    SS = c.ss
    rng = np.random.default_rng(31)
    x = 0
    seeds = [3, 8, 13, 17, 23, 29, 37]
    i = 0
    tops = []
    while x < w:
        bw = int(rng.integers(80, 140))
        if x + bw > w - 30:
            bw = w - x
        top = int(rng.integers(34, 92))     # lower roofs than before, so the city across the river shows between them
        cols = [BRICK, ['#22182a', '#2e2238', '#3a2c44', '#4a3a52'], ['#2a1a1a', '#3a2424', '#4a2e2c', '#5a3a36']][i % 3]
        tenement(c, x, bw, top, seeds[i % len(seeds)], cols)
        tops.append((x, bw, top))
        x += bw
        i += 1
    # the hand on the distance too: every block leans its own way and its roofline is knocked about
    for k, (x0, bw, t0) in enumerate(tops):
        lean = [2, -2, 3, -1, -3, 2, 1][k % 7]
        X0, X1 = x0 * SS, (x0 + bw) * SS
        for y in range(h * SS):
            dx = int(round(lean * SS * (h * SS - y) / (h * SS)))     # leaning by fractions of a pixel, not whole steps
            if dx:
                seg = c.a[y, X0:X1].copy()
                c.a[y, X0:X1] = np.roll(seg, dx, 0)
                if dx > 0:
                    c.a[y, X0:X0 + dx] = seg[0]
                else:
                    c.a[y, X1 + dx:X1] = seg[-1]
        for _ in range(bw // 14):
            cx = x0 + int(rng.integers(2, max(3, bw - 4))); cw = int(rng.integers(2, 5))
            c.a[(t0 - 3) * SS:(t0 - 1) * SS, cx * SS:(cx + cw) * SS] = 0
    # wires between the roofs: phone and power lines sagging across, a pair of shoes slung over one
    for k in range(len(tops) - 1):
        x0, bw, t0 = tops[k]; t1 = tops[k + 1][2]
        for j in range(2):
            ya, yb = t0 + 6 + j * 5, t1 + 8 + j * 4
            pts = [(x0 + bw - 20 + 40 * t / 16, ya + (yb - ya) * t / 16 + math.sin(t / 16 * math.pi) * (5 + j * 2)) for t in range(17)]
            c.line(pts, '#1a0e16', 0.34)
    # laundry lines between buildings
    for k in range(len(tops) - 1):
        x0, bw, t0 = tops[k]; x1 = tops[k + 1][0]
        laundry(c, x0 + bw - 30, x1 + 30, max(t0, tops[k + 1][2]) + 40, rng)
    # a big billboard on one roof
    bx, bw, bt = tops[2]
    c.rect(bx + 10, bt - 46, 70, 34, '#1a0e16'); c.rect(bx + 12, bt - 44, 66, 30, '#c8b090')
    c.rect(bx + 12, bt - 44, 66, 10, '#a01a22')
    c.text('TICK-TOCK', bx + 45, bt - 43, 8, '#fff0d8', anchor='ma')
    c.text('WATCHES', bx + 45, bt - 32, 8, '#3a1a1a', anchor='ma')
    for k in range(bx + 16, bx + 80, 14):
        c.rect(k, bt - 12, 2, 12, '#1a0e16')
    # the value band: push the whole layer toward the night (cool, darker) so actors stay on top
    a = c.a.astype(np.int32)
    op = a[..., 3] > 0
    a[..., :3] = (a[..., :3] * 0.82 + np.array([10, 4, 18]) * 0.18).astype(np.int32)
    c.a = np.clip(a, 0, 255).astype(np.uint8)
    return glow(haze(c.img(), '#3a1626', .24, .44), 150, 3.0, 0.55)   # 遠景は柔らかく: the mist, and the lit windows bleeding into it: the mid layer sits in the night mist


# ================================================================ the street (ground tile 64 wide, from GROUND)
PUDDLES = [(40, 30, 13, 2.4), (14, 34, 9, 1.8), (50, 27, 8, 1.6)]   # (x, y, rx, ry) in each street tile


def ground_tile(k=0):
    """sidewalk 13 px (slabs, cracks, gum, a grate), curb, gutter, then wet asphalt with neon smeared in it.
    k picks a variant so the street does not repeat every 64 px (0 plain, 1 manhole, 2 storm drain)"""
    c = C(64, H - GROUND)
    rng = np.random.default_rng(2 + k)
    # sidewalk slabs (drawn in perspective: the far edge is the wall line)
    c.rect(0, 0, 64, 13, '#4a3a46')
    c.rect(0, 0, 64, 2, '#2a1e28')                       # the shadow under the facade
    for y in (5, 9):
        c.rect(0, y, 64, 1, '#3a2c38')
    for x in (0, 32):
        c.line([(x + 6, 2), (x + 2, 12)], '#3a2c38')
    for _ in range(30):
        c.px(int(rng.integers(0, 64)), int(rng.integers(2, 12)), '#544250' if rng.random() < .6 else '#3e303c')
    for _ in range(2):   # gum and cigarette ends
        x, y = int(rng.integers(3, 60)), int(rng.integers(3, 11)); c.px(x, y, '#6a5a62'); c.px(x + 1, y, '#2e2430')
    if k == 0:           # a hairline crack
        c.line([(44, 3), (47, 6), (46, 9), (50, 12)], '#2e2230')
    # curb: a lit top edge, the face, the gutter
    c.rect(0, 13, 64, 1, '#8a7080'); c.rect(0, 14, 64, 1, '#6a5462'); c.rect(0, 15, 64, 3, '#3a2a36')
    c.rect(0, 18, 64, 2, '#140c14')
    # asphalt
    c.rect(0, 20, 64, c.h - 20, '#221820')
    for _ in range(90):
        x, y = int(rng.integers(0, 64)), int(rng.integers(20, c.h))
        c.px(x, y, '#2e222c' if rng.random() < .7 else '#181018')
    for y in range(24, c.h, 6):        # a faint wet sheen in rows
        c.mask((c.yy == y) & ((c.xx + y * 3) % 9 < 4), '#2a1e28')
    if k == 1:   # manhole cover
        m = c.ell(30, 30, 11, 3.2)
        c.mask(c.ell(30, 30, 12, 3.8), '#120a12'); c.mask(m, '#3a3040')
        c.mask(m & ((c.xx + c.yy) % 3 == 0), '#4a4052'); c.mask(c.ell(28, 29.4, 7, 1.6) & m, '#463c4e')
        c.rect(26, 29, 8, 1, '#2a2230')
    if k == 2:   # storm drain in the curb
        c.rect(20, 15, 22, 4, '#0c060c')
        for x in range(21, 41, 3):
            c.rect(x, 15, 1, 4, '#4a3a46')
    # puddle: the moon and a neon in it
    pk = PUDDLES[k]
    m = c.ell(*pk)
    c.mask(m, '#160e18')
    c.mask(m & (c.yy % 2 == 0), '#1e1424')
    c.mask(c.ell(pk[0] - pk[2] * .3, pk[1], pk[2] * .3, 1) & m, '#8a3030')
    c.mask(c.ell(pk[0] - pk[2] * .3, pk[1], pk[2] * .12, .6) & m, '#e06a4a')
    # lane paint
    if k != 1:
        c.rect(6, 36, 14, 2, '#5a4c3e'); c.rect(6, 36, 14, 1, '#76644e'); c.px(12, 37, '#3a3028')
    return c.img()


# ================================================================ the near facades (the street wall, parallax 1.0)
PIER = M('#5a4a52', top=5)
FAC = {   # kind: brick ramp, awning stripe, shop glow, sign band colour
    'pawn':   (['#2e1c26', '#3e2632', '#4e303c', '#5e3a46'], '#6a2a3a', '#d8a050', '#24161e'),
    'noodle': (['#20182a', '#2c2238', '#382e48', '#483c58'], '#245252', '#e8c070', '#16141e'),
    'bar':    (['#2e1a1a', '#3e2424', '#4e2e2c', '#5e3a36'], '#5a2430', '#c86a5a', '#1e1214'),
    'clock':  (['#241a26', '#322430', '#402e3c', '#503a48'], '#2a3a5a', '#7ad8e8', '#141820'),
    'hotel':  (['#2a1e1a', '#3a2a24', '#4a342c', '#5a4036'], '#4a3a24', '#e8b060', '#1a1410'),
    'boarded': (['#261c24', '#342630', '#42303c', '#523c48'], None, None, '#1a1218'),
    'back':   (['#221a20', '#30242c', '#3c2e38', '#4c3a46'], None, '#e8b060', '#1a1218'),
}
FAC_H = 184
# the street wall at the scale of a 41px man (style doc §1.5, こあ2 2026-12-13 "スケール感を堅持"): two floors of flats
# 52px high with 18x28 windows, a 14px sign band, and a 58px shop level whose doors are 54px (a man and a third)
FLOOR_Y = (9, 61)
WIN_W, WIN_H = 20, 28
SIGN_Y = 112
SHOP_Y = 126
FACADE_RIG = {}   # (kind, w, seed, floors) → {'plat': [(x, y, w)], 'win': [(x, y)]} filled by facade()


def poster(c, x, y, kind, rng):
    """a paper poster glued to the pier (drawn in bits.py: WANTED, a fight bill, torn layers, MISSING)"""
    bits.poster(c, x, y, kind, rng)


def facade(kind, w=144, seed=0, floors=2):
    """a three-storey street wall, w wide × 176 tall: two floors of flats over a shop (or a boarded-up front).
    Hand-placed detail at the density of the style doc §6: cornice and dentils, lintels and sills, lit sash windows
    with people in them, a fire escape, drainpipe, AC, grime streaks, posters, graffiti, an awning with folds,
    a window full of goods with a reflection, a recessed door with its number and a step."""
    bcol, stripe, glow, band = FAC[kind]
    c = C(w, FAC_H)
    rng = np.random.default_rng(300 + seed * 7 + len(kind))
    bricks(c, 0, 8, w, FAC_H - 8, bcol, seed + 11)
    stucco(c, kind, w, bcol, seed)
    # cornice with dentils and a moon-lit top edge
    c.rect(0, 0, w, 9, '#1c1218'); c.rect(0, 1, w, 3, '#4a3a44'); c.rect(0, 1, w, 1, '#7a6270')
    for x in range(1, w, 4):
        c.rect(x, 5, 2, 2, '#3a2c36'); c.px(x, 5, '#5a4652')
    c.rect(0, 8, w, 1, '#120a10')
    # piers (stone pilasters) at the two ends, the full height, with capitals at the shop line
    for px in (0, w - 8):
        c.rect(px, 9, 8, FAC_H - 9, '#3e3238'); c.rect(px, 9, 2, FAC_H - 9, '#5a4a52'); c.rect(px + 6, 9, 2, FAC_H - 9, '#2a2026')
        for y in range(16, FAC_H, 10):
            c.rect(px, y, 8, 1, '#2a2026')
        c.rect(px - 1, SHOP_Y - 4, 10, 4, '#5a4a52'); c.rect(px - 1, SHOP_Y - 4, 10, 1, '#7a6a72'); c.rect(px - 1, SHOP_Y - 1, 10, 1, '#221a20')
    # a string course (stone band) between the floors
    c.rect(8, FLOOR_Y[1] - 3, w - 16, 3, '#4a3c44'); c.rect(8, FLOOR_Y[1] - 3, w - 16, 1, '#6a5a64'); c.rect(8, FLOOR_Y[1] - 1, w - 16, 1, '#1e141a')
    # cast shadows (light from the upper left): under the cornice, beside the left pier, under the string course
    c.sh(8, 9, w - 16, 6, 0.5); c.sh(8, 9, 3, FAC_H - 9, 0.38); c.sh(8, FLOOR_Y[1], w - 16, 3, 0.42)
    # two floors of flats: windows at the scale of a person (18 x 28, a man's head reaches the sill of the one above)
    cols = list(range(15, w - 32, 36))
    rig = FACADE_RIG.setdefault((kind, w, seed, floors), {'plat': [], 'win': [], 'lit': [], 'awn': []})
    for v in rig.values():
        v.clear()
    for fl, fy0 in enumerate(FLOOR_Y):
        fy = fy0 + 10
        for i, wx0 in enumerate(cols):
            # no two windows quite level or quite the same (the hand, not the ruler)
            wx = wx0 + int(rng.integers(-1, 2)); fy = fy0 + 10 + int(rng.integers(-2, 2))
            r = rng.random()
            kd = 'lit' if r < 0.38 else 'tv' if r < 0.44 else 'blind' if r < 0.56 else 'dark'
            if kind == 'boarded':
                kd = 'dark' if r < .7 else 'blind'
            # a stone lintel with a keystone, and a deep sill on brackets
            c.rect(wx - 3, fy - 5, WIN_W + 6, 4, '#4e4048'); c.rect(wx - 3, fy - 5, WIN_W + 6, 1, '#6e5e68')
            c.rect(wx + WIN_W // 2 - 2, fy - 6, 4, 5, '#5e5058'); c.rect(wx + WIN_W // 2 - 2, fy - 6, 4, 1, '#7e6e78')
            window(c, wx, fy, WIN_W, WIN_H, kd, rng)
            if kd == 'dark' and (floors == 2 or fl == 1):
                rig['win'].append((wx, fy))
            if kd in ('lit', 'tv', 'blind') and (floors == 2 or fl == 1):
                rig['lit'].append((wx, fy, kd))      # the game puts life behind these: people passing, a TV, a blind
            c.rect(wx - 3, fy + WIN_H + 1, WIN_W + 6, 3, '#5a4a54'); c.rect(wx - 3, fy + WIN_H + 1, WIN_W + 6, 1, '#7a6a74')
            c.rect(wx - 3, fy + WIN_H + 4, WIN_W + 6, 1, '#1a1016')
            # the recess: the lintel and the left jamb throw shade into the window; the sill throws it down the wall
            c.sh(wx, fy, WIN_W, 3, 0.42); c.sh(wx, fy + 3, 2, WIN_H - 3, 0.32); c.sh(wx - 2, fy + WIN_H + 5, WIN_W + 7, 4, 0.48)
            c.sh(wx + WIN_W + 3, fy - 4, 2, WIN_H + 9, 0.3)
            for bx_ in (wx - 1, wx + WIN_W - 1):
                c.rect(bx_, fy + WIN_H + 5, 2, 2, '#3a2c34')
            if kd == 'lit' and rng.random() < 0.5:
                c.rect(wx + 2, fy + 2, 5, 1, '#f8d890')   # a hot glint on the glass
            if rng.random() < 0.16 and fl == 0:      # an air conditioner hung under the sill, dripping
                c.rect(wx + 2, fy + WIN_H + 6, 14, 8, '#4a404a'); c.rect(wx + 2, fy + WIN_H + 6, 14, 1, '#6a5a66')
                for k in range(3):
                    c.rect(wx + 4, fy + WIN_H + 8 + k * 2, 10, 1, '#2a2028')
                c.rect(wx + 13, fy + WIN_H + 14, 1, 8, '#2a3a48')
                c.sh(wx + 4, fy + WIN_H + 14, 14, 3, 0.45); c.sh(wx + 16, fy + WIN_H + 7, 2, 8, 0.4)
            elif rng.random() < 0.14:   # flower box
                c.rect(wx - 1, fy + WIN_H - 1, WIN_W + 2, 4, '#5a3a2a'); c.rect(wx - 1, fy + WIN_H - 1, WIN_W + 2, 1, '#7a5a3a')
                for k in range(0, WIN_W, 3):
                    c.px(wx + k, fy + WIN_H - 2, '#4a7a3a'); c.px(wx + k + 1, fy + WIN_H - 3, '#c84a5a' if k % 2 else '#e8c050')
                    c.px(wx + k + 1, fy + WIN_H - 2, '#3a6a2a')
    # fire escape in front of the upper windows (sometimes): the platforms are where bottle throwers stand
    if floors == 2 and rng.random() < 0.55 and w >= 120 and kind != 'boarded':
        fx = cols[0] - 7
        pw = 56
        pys = [FLOOR_Y[0] + 10 + WIN_H + 5, FLOOR_Y[1] + 10 + WIN_H + 5]
        for fy in pys:
            rig['plat'].append((fx, fy, pw))
            c.rect(fx, fy, pw, 1, '#5a4652'); c.rect(fx, fy + 1, pw, 2, '#140a10')
            for k in range(fx, fx + pw, 3):
                c.rect(k, fy - 9, 1, 9, '#140a10')
            c.rect(fx, fy - 10, pw, 1, '#3a2a34'); c.rect(fx, fy - 9, pw, 1, '#140a10')
            for k in range(fx + 2, fx + pw, 8):                    # brackets under the grating
                c.line([(k, fy + 3), (k + 4, fy + 7)], '#140a10')
            c.sh(fx + 3, fy + 3, pw, 5, 0.42)                         # the grating's shadow on the bricks
        lx = fx + pw - 12
        for ky in range(pys[0] + 3, pys[1], 3):                    # the ladder
            c.rect(lx, ky, 8, 1, '#140a10')
        c.rect(lx, pys[0] + 3, 1, pys[1] - pys[0] - 3, '#140a10'); c.rect(lx + 8, pys[0] + 3, 1, pys[1] - pys[0] - 3, '#140a10')
        for ky in range(pys[1] + 3, pys[1] + 14, 3):               # the drop ladder, pulled up
            c.rect(lx, ky, 8, 1, '#140a10')
    # drainpipe with brackets and a rust streak
    dx = w - 14
    c.rect(dx, 9, 3, FAC_H - 9, '#2a2230'); c.rect(dx, 9, 1, FAC_H - 9, '#5a5064'); c.rect(dx + 2, 9, 1, FAC_H - 9, '#18121e')
    for y in range(22, FAC_H, 30):
        c.rect(dx - 1, y, 5, 2, '#140e18')
    c.rect(dx + 3, 30, 1, 50, '#5a2c1e'); c.rect(dx + 3, 60, 1, 20, '#6a3a24')
    # grime: water streaks from every sill and the cornice
    for _ in range(14):
        sx = int(rng.integers(8, w - 8)); sy = int(rng.integers(9, 106)); sl = int(rng.integers(5, 26))
        c.rect(sx, sy, 1, sl, bcol[0])
    # ---- street level (y 96..176): sign band, awning, window, door
    c.rect(8, SIGN_Y, w - 16, 14, '#120a10'); c.rect(9, SIGN_Y + 1, w - 18, 12, band)
    c.rect(9, SIGN_Y + 1, w - 18, 1, mix(band, '#ffffff', .12))
    for x in range(12, w - 12, 9):                      # neon mounting rail
        c.px(x, SIGN_Y + 12, '#3a3038')
    c.sh(9, SIGN_Y + 14, w - 18, 3, 0.5)
    if kind == 'back':
        # the alley side: no shop, a steel back door under a caged bulb, bins, a vent fan, pipes, graffiti
        c.a[SIGN_Y:SIGN_Y + 14] = 0
        bricks(c, 8, SIGN_Y, w - 16, FAC_H - SIGN_Y, bcol, seed + 5)
        for px in (0, w - 8):
            c.rect(px, SIGN_Y, 8, FAC_H - SIGN_Y, '#3e3238'); c.rect(px, SIGN_Y, 2, FAC_H - SIGN_Y, '#5a4a52'); c.rect(px + 6, SIGN_Y, 2, FAC_H - SIGN_Y, '#2a2026')
        dx0 = 22 + (seed % 3) * 20
        # the steel door: 54 tall, a man and a third (style doc §1.5)
        bits.steel_door(c, dx0, 130, 26, 54, rng)
        bits.caged_bulb(c, dx0 + 13, 120)
        c.rect(dx0 - 2, 181, 30, 3, '#5a4a52'); c.rect(dx0 - 2, 181, 30, 1, '#8a7a82')
        c.sh(dx0 + 2, 132, 22, 3, 0.45); c.sh(dx0 + 2, 135, 2, 46, 0.38); c.sh(dx0 + 8, 127, 10, 3, 0.4)
        fx = dx0 + 46
        bits.vent(c, fx + 9, 128, 9)
        c.rect(8, 112, w - 16, 3, '#2a2230'); c.rect(8, 112, w - 16, 1, '#5a5064')    # a long pipe
        c.rect(fx + 24, 112, 3, 72, '#2a2230'); c.rect(fx + 24, 112, 1, 72, '#5a5064')
        tags = ['TIME', 'CROW', 'TICK', 'R.I.P']
        bits.spray(c, tags[seed % 4], fx + 4, 154, 10, ['#5a8a9a', '#9a3a4a', '#8a8a3a', '#7a5a9a'][seed % 4], rng)
        c.mask(c.poly([(fx - 4, 176), (fx + 30, 168), (fx + 32, 171), (fx - 2, 179)]), '#6a3a5a')
    elif kind == 'boarded':
        # plywood over everything, sprayed, with a notice
        bits.boards(c, 10, 124, w - 20, 60, rng)
        bits.spray(c, 'KEEP OUT', w // 2, 134, 8, '#c8c0b0', rng, anchor='ma')
        c.mask(c.poly([(20, 168), (60, 158), (64, 162), (24, 174)]), '#9a2a3a')   # a slash of spray paint
        bits.spray(c, 'CROW', 92, 158, 8, '#4a7a9a', rng, anchor='ma')
        bits.notice(c, 30, 140, 22, 16, rng)
    else:
        # the window: a dark frame, the lit interior, goods, a reflection streak
        x0, x1 = 12, w - 50
        c.rect(x0, 134, x1 - x0, 40, '#120a10')
        inner = mix(glow, '#2a1c2a', 0.52)
        c.rect(x0 + 2, 136, x1 - x0 - 4, 36, inner)
        c.rect(x0 + 2, 164, x1 - x0 - 4, 8, mix(glow, '#2a1c2a', 0.72))      # the display shelf
        c.rect(x0 + 2, 163, x1 - x0 - 4, 1, mix(glow, '#ffffff', 0.2))
        mid_ = (x0 + x1) // 2
        c.rect(mid_, 134, 2, 40, '#120a10')
        if kind == 'pawn':
            for k in range(x0 + 6, x1 - 8, 12):
                c.rect(k, 154, 8, 2, '#1a1418'); c.rect(k + 1, 148, 6, 6, ['#c8a040', '#9aa0b0', '#a04040', '#6a8a6a'][(k // 12) % 4])
                c.px(k + 2, 149, '#fff0c0')
            c.rect(x0 + 8, 140, 20, 5, '#3a2a1a'); c.rect(x0 + 9, 141, 16, 1, '#c8a050')          # a saxophone case...
            c.mask(c.poly([(x1 - 26, 158), (x1 - 12, 144), (x1 - 9, 146), (x1 - 22, 160)]), '#c8a040')   # ...and the sax
            for k in range(x0 + 6, x1 - 6, 10):
                c.rect(k, 166, 6, 4, '#2a2018'); c.rect(k + 1, 166, 4, 1, '#9a8a6a')
        elif kind == 'noodle':
            for k in range(x0 + 5, x1 - 10, 11):
                c.rect(k, 139, 8, 7, '#c84a3a'); c.rect(k, 139, 8, 2, '#e8c070'); c.px(k + 4, 146, '#e8c070')   # lanterns
            c.rect(x0 + 6, 156, x1 - x0 - 12, 2, '#5a3a2a')
            for k in range(x0 + 8, x1 - 8, 14):
                c.rect(k, 151, 8, 5, '#f0e8d8'); c.rect(k + 1, 150, 6, 1, '#d8d0c0')
                c.px(k + 3, 148, '#c8c0b8'); c.px(k + 4, 147, '#a8a0a0')                                     # steam
            # the cook, a silhouette at the back
            c.rect(x1 - 24, 148, 8, 8, '#3a2a24'); c.rect(x1 - 22, 143, 5, 5, '#3a2a24'); c.rect(x1 - 23, 142, 7, 2, '#e8e0d0')
        elif kind == 'bar':
            for k in range(x0 + 4, x1 - 4, 6):
                c.rect(k, 146, 3, 10, ['#5a8a5a', '#8a5a2a', '#c8a050', '#5a5a8a'][(k // 6) % 4]); c.rect(k + 1, 144, 1, 2, '#2a2a2a')
                c.px(k, 147, '#ffffff')
            c.rect(x0 + 4, 156, x1 - x0 - 8, 2, '#3a2422')
            for k in range(3):   # drinkers at the counter, hats on
                hx_ = x0 + 10 + k * 18
                c.rect(hx_, 158, 8, 6, '#24161a'); c.rect(hx_ + 2, 153, 5, 5, '#24161a'); c.rect(hx_, 152, 9, 2, '#1a0e12')
        elif kind == 'clock':
            for k in range(x0 + 10, x1 - 6, 18):
                c.mask(c.ell(k, 149, 7, 7), '#c8a040'); c.mask(c.ell(k, 149, 5, 5), '#f0f0e0'); c.mask(c.ell(k - 1, 148, 3, 3), '#ffffff')
                c.px(k, 146, '#1a1a1a'); c.px(k, 147, '#1a1a1a'); c.px(k + 1, 149, '#1a1a1a'); c.px(k + 2, 149, '#1a1a1a')
                c.rect(k, 156, 1, 6, '#c8a040')
            for k in range(x0 + 6, x1 - 6, 8):
                c.rect(k, 166, 5, 4, '#c8a040'); c.rect(k + 1, 167, 3, 2, '#f0f0e0')
        elif kind == 'hotel':
            c.rect(x0 + 6, 148, 14, 16, '#5a2a24'); c.rect(x0 + 8, 144, 10, 4, '#5a2a24')   # a wing chair
            c.rect(x1 - 26, 146, 16, 3, '#3a2a1a'); c.rect(x1 - 20, 140, 4, 6, '#e8d070')   # the desk and its lamp
            c.text('ROOMS', mid_ + 1, 138, 8, '#3a2a1a', anchor='ma')
        # a diagonal reflection on the glass
        c.mask(c.poly([(x0 + 12, 136), (x0 + 18, 136), (x0 + 4, 172), (x0 + 2, 172), (x0 + 2, 166)]) & (c.yy > 135), mix(glow, '#2a1c2a', .2))
        c.mask(c.poly([(mid_ + 16, 136), (mid_ + 19, 136), (mid_ + 5, 172), (mid_ + 2, 172)]), mix(glow, '#2a1c2a', .3))
        # the bulkhead under the window: wood panels
        c.rect(x0, 174, x1 - x0, 10, '#3a2420'); c.rect(x0, 174, x1 - x0, 1, '#6a4a3a')
        for k in range(x0 + 2, x1 - 4, 14):
            c.rect(k, 176, 11, 6, '#2a1814'); c.rect(k, 176, 11, 1, '#4a3028')
        # the door, recessed: frame, glass, handle, number, a step
        dx0 = w - 44
        c.rect(dx0, 127, 30, 57, '#120a10'); c.rect(dx0 + 3, 129, 24, 55, '#24141a')
        c.rect(dx0 + 5, 130, 20, 51, '#4a2a22'); c.rect(dx0 + 5, 130, 20, 1, '#6a4032')     # 54 with the step: a man and a third
        c.rect(dx0 + 8, 135, 14, 22, mix(glow, '#2a1c2a', 0.45)); c.rect(dx0 + 8, 135, 14, 1, '#120a10')
        c.rect(dx0 + 9, 136, 3, 8, mix(glow, '#ffffff', .3))
        c.rect(dx0 + 8, 162, 14, 15, '#3a2018'); c.rect(dx0 + 9, 163, 12, 13, '#4a2a22')
        c.rect(dx0 + 21, 166, 2, 3, '#d8b050'); c.px(dx0 + 21, 166, '#fff0b0')
        c.rect(dx0 + 10, 127, 10, 1, '#c8a040')
        c.text(str(10 + seed * 4 + len(kind)), dx0 + 15, 122, 8, '#c8a040', anchor='mb')
        c.rect(dx0 - 2, 181, 34, 3, '#5a4a52'); c.rect(dx0 - 2, 181, 34, 1, '#8a7a82')
        # the awning: a sloped striped canvas with folds, scalloped hem, iron arms
        aw = c.poly([(6, 126), (x1 + 4, 126), (x1 + 8, 138), (2, 138)])
        st = ((c.xx - (c.yy - 126) // 3) // 7) % 2 == 0
        c.mask(aw & st, stripe); c.mask(aw & ~st, '#c8b8a0')
        c.mask(aw & st & (c.yy < 129), mix(stripe, '#ffffff', .25)); c.mask(aw & ~st & (c.yy < 129), '#e8dcc8')
        c.mask(aw & st & (c.yy > 134), mix(stripe, '#000000', .35)); c.mask(aw & ~st & (c.yy > 134), '#988a78')
        for x in range(2, x1 + 8, 7):                      # scallops
            sm = c.ell(x + 3.5, 138, 3.5, 2.5) & (c.yy >= 138)
            c.mask(sm, stripe if ((x - 4) // 7) % 2 == 0 else '#a89a86')
            c.mask(sm & (c.yy == 140), '#140a10')
        c.rect(2, 138, x1 + 6, 1, '#1a0e14')
        rig['awn'].append((4, x1 + 6, 141))          # rain drips off the hem
        c.sh(4, 141, x1 + 6, 10, 0.5)                 # the awning's deep shadow over the window
        c.sh(dx0 + 3, 129, 24, 4, 0.45); c.sh(dx0 + 3, 133, 3, 50, 0.4)   # the door's recess
        c.line([(4, 140), (14, 152)], '#140a10'); c.line([(x1 + 2, 140), (x1 - 8, 152)], '#140a10')
    # posters on the piers, and graffiti low on the wall
    for i, px in enumerate((0, w - 8)):
        if rng.random() < 0.7:
            poster(c, px - 2 if i else px - 3, 140 + int(rng.integers(0, 16)), int(rng.integers(0, 4)), rng)
    if floors == 1:   # a lower building: lose the top floor and put the cornice back on
        R = FLOOR_Y[1] - 9
        c.a[:R] = 0
        c.rect(0, R, w, 9, '#1c1218'); c.rect(0, R + 1, w, 3, '#4a3a44'); c.rect(0, R + 1, w, 1, '#7a6270')
        for x in range(1, w, 4):
            c.rect(x, R + 5, 2, 2, '#3a2c36'); c.px(x, R + 5, '#5a4652')
        # roof junk: a water tank on legs, or a chimney
        if seed % 2:
            c.rect(20, R - 26, 22, 20, '#24141e'); c.rect(19, R - 29, 24, 3, '#1a0e16')
            for k in range(21, 42, 3):
                c.rect(k, R - 25, 1, 18, '#34222c')
            c.rect(22, R - 6, 2, 6, '#1a0e16'); c.rect(38, R - 6, 2, 6, '#1a0e16')
        else:
            c.rect(w - 42, R - 16, 12, 16, '#3a2430'); c.rect(w - 43, R - 18, 14, 2, '#1a0e16')
    weather(c, kind, w, seed, floors)
    # the value band (§6): pull the facade a step toward the night so actors stay on top
    a = c.a.astype(np.int32)
    a[..., :3] = (a[..., :3] * 0.88 + np.array([10, 4, 18]) * 0.12).astype(np.int32)
    c.a = np.clip(a, 0, 255).astype(np.uint8)
    return c.img()


# ================================================================ the hand: stucco, weathering, lean (こあ2 2026-12-13
# "陰影感が足りない" "建物がかっちりしすぎ…デフォルメが効いていてアートスタイルを感じられる"). Nothing on a wall is
# ruler-straight: stucco falls off in torn patches, corners are knocked off, the roofline sags and chips, cracks run
# from the window corners, and the whole upper wall leans a pixel or two off true. Light comes from the upper left
# (the moon) and from the street lamps below; the wall darkens toward the top and the far (right) pier.
def _erode(m):
    e = m.copy()
    e[1:] &= m[:-1]; e[:-1] &= m[1:]; e[:, 1:] &= m[:, :-1]; e[:, :-1] &= m[:, 1:]
    return e


def _blob(c, rng, cx, cy, rx, ry, n=4, rag=0.22):
    """an irregular, torn-edged patch: several overlapping ellipses with a ragged rim"""
    m = np.zeros((c.h, c.w), bool)
    for _ in range(n):
        m |= c.ell(cx + rng.uniform(-rx * .55, rx * .55), cy + rng.uniform(-ry * .5, ry * .5),
                   rx * rng.uniform(.45, .9), ry * rng.uniform(.5, .95))
    rim = m & ~_erode(m)
    m &= ~(rim & (rng.random(m.shape) < rag))
    m &= _grow(m) == _grow(m)      # keep shape
    return m


def _grow(m):
    g = m.copy()
    g[1:] |= m[:-1]; g[:-1] |= m[1:]; g[:, 1:] |= m[:, :-1]; g[:, :-1] |= m[:, 1:]
    return g


def stucco(c, kind, w, bcol, seed):
    """render over the upper brickwork; where it has fallen away the bricks show in torn holes with a recessed
    edge (shadow on the upper-left inside, a lit lip on the lower-right). Back walls keep the bare brick, with a
    few surviving patches of render standing proud of it."""
    rng = np.random.default_rng(900 + seed * 13 + len(kind))
    y0, y1 = 9, SIGN_Y
    tone = [mix(bcol[1], '#6a5a5e', .30), mix(bcol[2], '#7a6a6a', .34), mix(bcol[3], '#8a7a78', .36), mix(bcol[3], '#a89490', .48)]
    band = (c.yy >= y0) & (c.yy < y1) & (c.xx >= 8) & (c.xx < w - 8)
    full = kind in ('pawn', 'hotel', 'noodle', 'clock')
    if full:
        holes = np.zeros((c.h, c.w), bool)
        for _ in range(int(w // 34) + 2):
            holes |= _blob(c, rng, rng.uniform(14, w - 14), rng.uniform(y0 + 6, y1 - 6), rng.uniform(9, 20), rng.uniform(6, 14))
        holes |= _blob(c, rng, rng.uniform(10, w - 10), y1 - 3, rng.uniform(10, 22), 6)    # the bottom edge gone ragged
        cover = band & ~holes
    else:
        cover = np.zeros((c.h, c.w), bool)
        for _ in range(int(w // 60) + 1):
            cover |= _blob(c, rng, rng.uniform(16, w - 16), rng.uniform(y0 + 10, y1 - 10), rng.uniform(8, 15), rng.uniform(6, 12), rag=.3)
        cover &= band
    # the render: base tone, a soft top-left-lit dither, speckle
    c.mask(cover, tone[1])
    sp = rng.random(cover.shape)
    c.mask(cover & (sp < .10), tone[0]); c.mask(cover & (sp > .93), tone[2])
    # big soft light: the left third of each bay a step lighter (dithered edge)
    bay = ((c.xx - 8) % 36)
    c.mask(cover & (bay < 9) & ((c.xx + c.yy) % 2 == 0) & (c.yy % 4 < 2), tone[2])
    # the edges of the render: lit lip where it faces the light (top/left outer), its thickness shading the brick below/right
    up = cover & ~np.roll(cover, 1, 0); lf = cover & ~np.roll(cover, 1, 1)
    dn = cover & ~np.roll(cover, -1, 0); rt = cover & ~np.roll(cover, -1, 1)
    if full:
        # holes are recessed: the render throws shade onto the bricks at the top/left inside of a hole
        hole_in = band & ~cover
        c.shade(hole_in & np.roll(cover, 1, 0), .55); c.shade(hole_in & np.roll(cover, 1, 1), .45)
        c.shade(hole_in & np.roll(np.roll(cover, 2, 0), 1, 1) & ~np.roll(cover, 1, 0), .3)
        c.mask(dn | rt, tone[3])            # the lip of render facing the light from inside the hole
        c.mask((up | lf) & ~(dn | rt), tone[0])
    else:
        c.mask((up | lf), tone[3])
        c.mask((dn | rt) & ~(up | lf), tone[0])
        c.shade(band & ~cover & np.roll(dn, 1, 0), .5); c.shade(band & ~cover & np.roll(rt, 1, 1), .4)


def _crack(c, rng, x, y, n):
    pts = [(x, y)]
    for _ in range(n):
        x += int(rng.integers(-2, 3)); y += int(rng.integers(2, 4))
        pts.append((x, y))
    keep = c.a.copy()
    for (ax, ay), (bx, by) in zip(pts, pts[1:]):
        c.line([(ax, ay), (bx, by)], '#120a12')
        c.px(bx + 1, by, '#6a5a60')         # the lit lip of the crack
    if n > 3 and rng.random() < .7:          # a branch
        kx, ky = pts[n // 2]
        c.line([(kx, ky), (kx + int(rng.choice([-4, 4])), ky + 4)], '#120a12')
    glass = (keep[..., 3] == 0) | (keep[..., :3].astype(int).sum(2) > 420)
    c.a[glass] = keep[glass]                 # only on the wall: never in the sky or across lit glass


def weather(c, kind, w, seed, floors):
    rng = np.random.default_rng(1700 + seed * 5 + len(kind))
    op = c.a[..., 3] > 0
    top = FLOOR_Y[1] - 9 if floors == 1 else 0            # the cornice row (a one-floor block's roof is lower; junk stands on it)
    # cracks from the window corners and the cornice
    cols = list(range(15, w - 32, 36))
    for _ in range(3 + w // 60):
        wx = int(rng.choice(cols)) + int(rng.choice([-3, WIN_W + 2]))
        fy = int(rng.choice(FLOOR_Y[2 - max(1, floors):] if floors else FLOOR_Y)) + 10 + WIN_H + 4
        if fy < top + 10:
            continue
        _crack(c, rng, wx, fy, int(rng.integers(3, 8)))
    for _ in range(2):
        _crack(c, rng, int(rng.integers(14, w - 14)), top + 9, int(rng.integers(3, 6)))
    # the light: the wall darkens toward the roof (away from the street lamps) and toward the far pier,
    # in dithered steps so it reads as painted bands, not a gradient
    yy, xx = c.yy, c.xx
    chk = (xx + yy) % 2 == 0
    for k, (a, b) in enumerate(((top, top + 14), (top + 14, top + 30), (top + 30, top + 48))):
        m = (yy >= a) & (yy < b)
        c.shade(m & (chk | (k == 0)), (.34, .24, .14)[k])
    c.shade((xx >= w - 10) & (yy < SIGN_Y), .26)
    c.shade((xx >= w - 18) & (xx < w - 10) & chk & (yy < SIGN_Y), .2)
    # knock the corners and the roofline about: chips out of the cornice, a broken corner, a sag
    a = c.a
    for x0 in (0, w):                                 # the two top corners broken off at an angle
        d = int(rng.integers(3, 7))
        for k in range(d):
            xs = range(0, d - k) if x0 == 0 else range(w - d + k, w)
            for x in xs:
                a[top + k, x] = 0
    for _ in range(w // 18):
        x = int(rng.integers(6, w - 6)); cw = int(rng.integers(2, 6)); dp = int(rng.integers(1, 3))
        a[top:top + dp, x:x + cw] = 0
        a[top + dp, x:x + cw] = hx('#1c1218')                  # the broken face in shadow
    # the sag: the cornice bellies down a pixel or two in the middle
    sag = int(rng.integers(2, 4))
    for x in range(w):
        s_ = int(round(sag * math.sin(math.pi * x / max(1, w - 1))))
        if s_:
            col = a[top:top + 12, x].copy()
            a[top + s_:top + 12, x] = col[:12 - s_]; a[top:top + s_, x] = 0
    c.a = a
    # the lean: the upper wall is a pixel or two off true (the shop front stays plumb on the pavement)
    lean = [2, -2, 3, -3, 2, -3, 3, -2][seed % 8]
    ph = rng.uniform(0, 6.28)
    lean_x = {}
    for y in range(c.h):
        t = max(0, SHOP_Y - y) / (SHOP_Y - top + 1)
        dx = int(round(lean * t + 1.2 * t * math.sin(ph + y / 17.0)))    # off true, and not even straight
        lean_x[y] = dx
        if dx:
            row = c.a[y].copy()
            c.a[y] = np.roll(row, dx, 0)
            if dx > 0:
                c.a[y, :dx] = row[0]
            else:
                c.a[y, dx:] = row[-1]
    rig = FACADE_RIG.get((kind, w, seed, floors))
    if rig:
        rig['plat'][:] = [(x + lean_x[min(c.h - 1, y)], y, pw) for (x, y, pw) in rig['plat']]
        rig['win'][:] = [(x + lean_x[min(c.h - 1, y + 14)], y) for (x, y) in rig['win']]
        rig['lit'][:] = [(x + lean_x[min(c.h - 1, y + 14)], y, k) for (x, y, k) in rig['lit']]
    return lean_x


def glow(img, thr, rad, k):
    """light bleeding out of the bright pixels (lit windows, signs, lamps) into the night air around them"""
    from PIL import ImageFilter
    a = np.array(img).astype(np.float32)
    lum = a[..., :3].max(2)
    src = np.where((lum > thr)[..., None] & (a[..., 3:4] > 0), a[..., :3], 0).astype(np.uint8)
    bl = np.array(Image.fromarray(src, 'RGB').filter(ImageFilter.GaussianBlur(rad)), np.float32)
    a[..., :3] = np.where(a[..., 3:4] > 0, a[..., :3] + bl * k, a[..., :3])
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), 'RGBA')


def mist(img, col, y0, y1, k0, k1):
    """river mist rising over the lower part of a distant layer (lights still glow through it)"""
    a = np.array(img).astype(np.float32)
    h = a.shape[0]
    y = np.arange(h)
    k = np.clip((y - y0) / max(1, y1 - y0), 0, 1) * (k1 - k0) + k0
    k = np.where(y < y0, 0, k)[:, None, None]
    lum = a[..., :3].max(2, keepdims=True)
    k = k * np.where(lum > 150, 0.4, 1.0)
    a[..., :3] = a[..., :3] * (1 - k) + np.array(hx(col)[:3], np.float32) * k
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), 'RGBA')


def haze(img, col, k0, k1, lift=0.0):
    """aerial perspective for the far layers: blend toward the night haze, more at the foot (mist off the street),
    and squeeze the contrast so the hard dark lines go soft"""
    a = np.array(img).astype(np.float32)
    h = a.shape[0]
    k = (k0 + (k1 - k0) * (np.arange(h) / (h - 1)))[:, None, None]
    hz = np.array(hx(col)[:3], np.float32)
    rgb = a[..., :3]
    lum = rgb.mean(2, keepdims=True)
    rgb = np.where(lum < 40, rgb + (40 - lum) * .6, rgb)        # no pure-black lines in the distance
    rgb = rgb * (1 - k) + hz * k + lift
    a[..., :3] = np.clip(rgb, 0, 255)
    return Image.fromarray(a.astype(np.uint8), 'RGBA')


# ================================================================ street props (Sprite-lit, outlined)
def lamp():
    S = Sprite(28, 78)          # 78px: a street lamp about 3.2m against a 41px (1.7m) man (style doc §1.1)
    iron = M('#3a3448', gloss=0.6, top=6)
    S.part(S.rect(12, 20, 4, 58), iron, bulge=0.5)
    S.part(S.rect(9, 66, 10, 12), iron, bulge=0.6)
    S.part(S.rect(10, 40, 8, 3), iron, bulge=0.3)      # a collar half-way up
    S.part(S.limb([(14, 22), (14, 12), (22, 8)], 3), iron, bulge=0.4)
    S.part(S.poly([(17, 9), (27, 9), (25, 15), (19, 15)]), iron, bulge=0.4)
    S.finish(soft=True)
    im = S.img(); a = np.array(im)
    bits.lamp_detail(a)
    # the bulb and its glow (baked)
    for y in range(15, 19):
        for x in range(19, 26):
            a[y, x] = hx('#fff4c0' if y < 17 else '#ffd070')
    return Image.fromarray(a)


def shopfront(kind):
    """a shop at street level, 136 wide × 116 tall, with its neon (the neon flicker is drawn by the game)"""
    w, h = 136, 116
    c = C(w, h)
    rng = np.random.default_rng(100 + len(kind))
    cols = {'pawn': ['#2a1a26', '#3a2430', '#4a2e3a', '#5a3a44'], 'noodle': ['#1e1a2a', '#2a2438', '#363048', '#463e58'],
            'bar': ['#2a1a1a', '#3a2222', '#4a2c2a', '#5a3632'], 'clock': ['#221a24', '#30242e', '#3e2e38', '#4e3a44']}[kind]
    bricks(c, 0, 0, w, h, cols, len(kind))
    # the shop window and door
    c.rect(6, 50, 86, 52, '#120a12'); c.rect(8, 52, 82, 48, '#2a1c2a')
    glow = {'pawn': '#d8a050', 'noodle': '#e8c070', 'bar': '#c86a5a', 'clock': '#7ad8e8'}[kind]
    c.rect(8, 52, 82, 48, mix(glow, '#2a1c2a', 0.55))
    c.rect(8, 90, 82, 10, mix(glow, '#2a1c2a', 0.75))
    c.rect(48, 52, 2, 48, '#120a12')
    c.rect(98, 46, 30, 62, '#120a12'); c.rect(100, 48, 26, 60, '#3a2420'); c.rect(102, 50, 22, 26, mix(glow, '#2a1c2a', 0.5))
    c.px(122, 80, '#ffd070')
    # awning
    aw = c.poly([(0, 38), (96, 38), (92, 48), (4, 48)])
    stripe = (c.xx // 8) % 2 == 0
    c.mask(aw & stripe, {'pawn': '#6a2a3a', 'noodle': '#2a5a5a', 'bar': '#5a2a2a', 'clock': '#2a3a5a'}[kind])
    c.mask(aw & ~stripe, '#c8b8a8')
    c.rect(0, 47, 96, 2, '#1a0e16')
    # what's in the window
    if kind == 'pawn':
        for k in range(5):
            x0 = 12 + k * 15
            c.rect(x0, 66, 10, 2, '#1a1418'); c.rect(x0 + 2, 60, 6, 6, ['#c8a040', '#9aa0b0', '#a04040', '#c8a040', '#6a8a6a'][k])
        for k in range(3):
            c.rect(14 + k * 26, 80, 18, 6, '#4a3a2a'); c.rect(15 + k * 26, 81, 16, 2, '#9a8a6a')
    elif kind == 'noodle':
        for k in range(6):
            c.rect(12 + k * 13, 58, 9, 8, '#c84a3a'); c.rect(12 + k * 13, 58, 9, 2, '#e8c070')
        c.rect(12, 76, 76, 3, '#6a4a3a')
        for k in range(4):
            c.rect(16 + k * 18, 70, 8, 6, '#f0e8d8'); c.rect(17 + k * 18, 69, 6, 1, '#d8d0c0')
    elif kind == 'bar':
        for k in range(10):
            c.rect(12 + k * 8, 62, 3, 10, ['#5a8a5a', '#8a5a2a', '#c8a050', '#5a5a8a'][k % 4]); c.rect(13 + k * 8, 60, 1, 2, '#2a2a2a')
        c.rect(12, 74, 76, 2, '#3a2422')
    elif kind == 'clock':
        for k in range(4):
            cx = 18 + k * 20
            m = c.ell(cx, 68, 7, 7); c.mask(m, '#c8a040'); c.mask(c.ell(cx, 68, 5, 5), '#f0f0e0')
            c.px(cx, 65, '#1a1a1a'); c.px(cx, 66, '#1a1a1a'); c.px(cx + 1, 68, '#1a1a1a')
    # a sign board above the awning
    c.rect(4, 14, 92, 20, '#120a12'); c.rect(6, 16, 88, 16, '#1e141e')
    # upstairs windows
    for wx in (10, 40, 70, 104):
        window(c, wx, 2, 12, 8, 'lit' if rng.random() < 0.4 else 'dark', rng)
    a = c.a.astype(np.int32)
    a[..., :3] = (a[..., :3] * 0.86 + np.array([10, 4, 18]) * 0.14).astype(np.int32)
    c.a = np.clip(a, 0, 255).astype(np.uint8)
    return c.img()


NEON = {'pawn': ('PAWN', '#ffcc40', '#7a5010'), 'hotel': ('HOTEL', '#ff8a4a', '#6a2a14'), 'noodle': ('NOODLES', '#5af0e8', '#1a5a58'),
        'bar': ('LAST TICK', '#ff4a8a', '#6a1036'), 'clock': ('REPAIRS', '#7ad8ff', '#1a4a6a')}


def neon(kind, on=True):
    word, col, dim = NEON[kind]
    c = C(92, 18)
    m = c.text(word, 46, 3, 10, col if on else dim, anchor='ma')
    if on:   # a 1-px glow halo
        halo = (shift(m, 1, 0) | shift(m, -1, 0) | shift(m, 0, 1) | shift(m, 0, -1)) & ~m
        c.mask(halo, mix(col, '#1e141e', 0.6))
        c.mask(m & (c.yy % 3 == 0), '#ffffff' if kind != 'pawn' else '#fff4c0')
    return c.img()


def el_bridge():
    """the elevated railway crossing over the street: a girder span 256 wide on two pillars (back prop, z0)"""
    w, h = 256, 200
    S = Sprite(w, h)
    iron = M('#3a3046', gloss=0.4, top=5)
    S.part(S.rect(0, 0, w, 22), iron, bulge=1.0)
    for x in range(0, w, 16):
        S.crease([(x, 2), (x + 8, 20)]); S.crease([(x + 16, 2), (x + 8, 20)])
    S.part(S.rect(0, 22, w, 4), M('#2a2236', top=4), bulge=0.4)
    for px in (24, 216):
        S.part(S.rect(px, 26, 16, h - 26), iron, bulge=0.8)
        for y in range(36, h - 10, 18):
            S.part(S.rect(px - 2, y, 20, 3), iron, bulge=0.3, lift=0.1)
    S.finish(soft=True)
    im = S.img(); a = np.array(im)
    for x in range(4, w, 12):      # rivets
        a[4, x] = hx('#8a7a9a'); a[17, x + 6] = hx('#8a7a9a')
    return Image.fromarray(a)


def clocktower():
    """Ash Square's clock tower behind the boss arena (a back prop, 120 × 200), its face lit"""
    w, h = 120, 210
    c = C(w, h)
    stone = ['#2a1e2a', '#3a2a36', '#4a3644', '#5a4252']
    c.rect(30, 60, 60, h - 60, stone[1])
    bricks(c, 30, 60, 60, h - 60, stone, 9)
    c.mask(c.poly([(24, 60), (96, 60), (60, 4)]), stone[0])
    c.mask(c.poly([(28, 58), (92, 58), (60, 10)]) & (c.xx < 60), stone[2])
    c.mask(c.poly([(28, 58), (92, 58), (60, 10)]) & (c.xx >= 60), stone[1])
    c.rect(24, 56, 72, 6, '#1a1018'); c.rect(24, 56, 72, 1, '#6a4a5a')
    m = c.ell(60, 92, 24, 24)
    c.mask(c.ell(60, 92, 27, 27), '#1a1018'); c.mask(m, '#c8a040'); c.mask(c.ell(60, 92, 21, 21), '#f8ecc8')
    c.mask(c.ell(57, 89, 14, 14) & c.ell(60, 92, 21, 21), '#fff8e0')
    for k in range(12):
        a = k * math.pi / 6
        c.px(60 + math.cos(a) * 18, 92 + math.sin(a) * 18, '#3a2a2a')
    c.line([(60, 92), (60, 76)], '#2a1a1a', 2)        # it is almost midnight
    c.line([(60, 92), (56, 80)], '#2a1a1a', 1)
    for wy in (130, 160):
        window(c, 52, wy, 16, 18, 'dark', np.random.default_rng(1))
    return c.img()


# ================================================================ the vacant lot: a gap in the street wall (moon shows here)
def fence(w=64, h=56):
    """chain-link fence tile with a top rail and posts; drawn over the gap (tiles)"""
    c = C(w, h)
    for y in range(4, h):
        for x in range(w):
            if (x + y) % 6 == 0 or (x - y) % 6 == 0:
                c.px(x, y, '#5a5060' if (x + y) % 12 == 0 else '#3e3646')
    c.rect(0, 2, w, 2, '#6a6070'); c.rect(0, 2, w, 1, '#9a90a0'); c.rect(0, 4, w, 1, '#1a141c')
    for px in (0, 32):
        c.rect(px, 0, 3, h, '#4a4252'); c.rect(px, 0, 1, h, '#8a8094'); c.rect(px + 2, 0, 1, h, '#1a141c')
        c.rect(px - 1, 0, 5, 2, '#6a6070')
    # barbed wire on top
    for x in range(0, w, 6):
        c.line([(x, 0), (x + 3, -2 + 2)], '#5a5060')
        c.px(x + 2, 0, '#9a90a0')
    # a sign wired on
    bits.notice(c, 40, 17, 17, 12, np.random.default_rng(w * 3 + h), wired=True)
    return c.img()


def lot_ground(w=64):
    """rubble and weeds behind the fence (the bottom of the gap, sits at the facade base)"""
    c = C(w, 24)
    rng = np.random.default_rng(77)
    c.mask(c.poly([(0, 10), (16, 6), (34, 9), (50, 4), (64, 8), (64, 24), (0, 24)]), '#2a2026')
    for _ in range(60):
        x, y = int(rng.integers(0, w)), int(rng.integers(8, 24))
        c.rect(x, y, int(rng.integers(1, 4)), 1, ['#3a2e34', '#4a3a40', '#1a1218'][int(rng.integers(0, 3))])
    for _ in range(10):   # weeds
        x = int(rng.integers(0, w)); hh = int(rng.integers(3, 8))
        c.line([(x, 14), (x + int(rng.integers(-2, 3)), 14 - hh)], '#2a3a2a')
    c.rect(18, 12, 10, 4, '#5a4a40'); c.rect(18, 12, 10, 1, '#7a6a5e')          # a broken slab
    c.mask(c.ell(46, 13, 5, 3), '#1a1a20'); c.mask(c.ell(45, 12, 2, 1), '#4a4a58')   # an old tyre
    return c.img()


def cobbles():
    """Ash Square's cobbles, a 64-wide ground tile (the boss arena)"""
    c = C(64, H - GROUND)
    c.rect(0, 0, 64, c.h, '#2a2026')
    rng = np.random.default_rng(9)
    y = 0; row = 0
    while y < c.h:
        hh = 3 + row // 3
        x = -(row % 2) * 4
        while x < 64:
            ww = int(rng.integers(6, 10))
            col = ['#3a2e36', '#44363e', '#4e3e48'][int(rng.integers(0, 3))]
            c.rect(x + 1, y + 1, ww - 1, hh - 1, col)
            c.rect(x + 1, y + 1, ww - 1, 1, mix(col, '#9a8090', .3))
            x += ww
        y += hh; row += 1
    c.rect(0, 0, 64, 2, '#1a1218')
    m = c.ell(22, 26, 12, 2.2)
    c.mask(m, '#160e18'); c.mask(c.ell(18, 26, 4, .8) & m, '#8a3030')
    return c.img()


def el_car(k=0):
    """one El carriage crossing overhead at the scale of the street (a 41px man stands at the windows): 200 x 64,
    maroon steel, lit windows with people at person size, bogies. The roof runs off the top of the screen."""
    S = Sprite(200, 64)
    steel = M('#6a2a2e', gloss=0.6, top=6)
    S.part(S.rect(2, 2, 196, 50), steel, bulge=1.3)
    S.part(S.rect(2, 50, 196, 5), M('#2a1a1e', top=4), bulge=0.3)
    for (bx, n) in ((30, 2), (170, 2)):                 # bogies: a frame and two wheels each
        S.part(S.rect(bx - 18, 53, 36, 5), M('#1e181e', top=4), bulge=0.4)
        for d in (-10, 10):
            S.part(S.ell(bx + d, 58, 5.2, 5.2), M('#1a1418', gloss=0.4, top=4), bulge=0.8)
    for dx_ in (60, 128):                               # sliding doors
        S.part(S.rect(dx_, 10, 14, 40), M('#5a2226', top=5), bulge=0.5)
    S.finish(soft=True)
    a = np.array(S.img())
    rng = np.random.default_rng(40 + k)
    for x in list(range(8, 56, 17)) + list(range(78, 124, 17)) + list(range(146, 194, 17)):
        if x + 14 > 196:
            continue
        a[18:40, x:x + 14] = hx('#e8c070'); a[36:40, x:x + 14] = hx('#c89a50'); a[18, x:x + 14] = hx('#fff0c0')
        a[17, x - 1:x + 15] = hx('#2a1418'); a[40, x - 1:x + 15] = hx('#2a1418')
        r = rng.random()
        if r < 0.7:   # a passenger strap-hanging: hat or hair, head, shoulders (person scale: a 9px head)
            px = x + int(rng.integers(0, 6))
            col = ['#3a2a2a', '#2a2a3a', '#3a3024'][int(rng.integers(0, 3))]
            a[30:40, px:px + 9] = hx(col); a[22:30, px + 2:px + 8] = hx(col)
            if rng.random() < 0.5:
                a[21:23, px + 1:px + 9] = hx('#1a1418')            # a hat brim
            a[19:22, px + 8] = hx('#5a4a3a')                        # the strap
        elif r < 0.85:  # a newspaper held up
            a[24:34, x + 2:x + 12] = hx('#d8d0c0'); a[26, x + 3:x + 11] = hx('#6a6050'); a[29, x + 3:x + 9] = hx('#8a8070')
    a[44, 2:198] = hx('#c8a050')       # a brass stripe
    a[45, 2:198] = hx('#8a6a30')
    for x in range(10, 196, 26):       # the car number and rivets
        a[47, x] = hx('#9a5a5a')
    return Image.fromarray(a)
