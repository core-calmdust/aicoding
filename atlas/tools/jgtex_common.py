# Shared pieces of atlas/tools/janggi-tex.py (the janggi 3D boards and pieces, 2026-12-11): the board's plan (the same as
# atlas/models/janggi.js), masks drawn at twice the size, the fonts, the R/G/B "-m" map, small paint helpers.
import os, math, json, urllib.request, urllib.parse
import numpy as np
from scipy import ndimage
from PIL import Image, ImageDraw, ImageFont, ImageFilter
from xqtex_lib import vnoise, fbm, smooth, mixc, save

ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
OUT = os.path.join(ROOT, 'images', 'atlas', 'janggi3d')
# ---------- the plan (atlas/models/janggi.js: u, MG, FR) ----------
u, MG, FR = .9, .5, .66
RW, RD = 8 * u + 2 * MG, 9 * u + 2 * MG
W, D = RW + 2 * FR, RD + 2 * FR
CW = 2048; PX = CW / W; CH = int(round(D * PX / 4) * 4); PY = CH / D
SS = 2
ox = oy = FR + MG
def X0(i): return ox + i * u
def Y0(j): return oy + j * u
def P(x, y): return (x * PX * SS, y * PY * SS)
def canvas(w=CW, h=CH): im = Image.new('L', (w * SS, h * SS), 0); return im, ImageDraw.Draw(im)
def done(im, w=CW, h=CH): return np.asarray(im.resize((w, h), Image.LANCZOS), np.float32) / 255
def coords(w=CW, h=CH):
    x = (np.arange(w, dtype=np.float32) + .5) / PX; y = (np.arange(h, dtype=np.float32) + .5) / PY
    return np.meshgrid(x, y)
def blur(a, s): return ndimage.gaussian_filter(a, s)
def put(name, rgb, m=None, q=90):
    os.makedirs(OUT, exist_ok=True)
    save(rgb, os.path.join(OUT, name + '.webp'), q)
    if m is not None: save(m, os.path.join(OUT, name + '-m.webp'), 92)
def mmap(rough, metal, hgt=None):
    """R height (128 flat; ±1 = ±127), G roughness, B metalness (the shader reads G / B; the height is the bump)"""
    R = 128 + (np.clip(hgt, -1, 1) if hgt is not None else np.zeros_like(rough)) * 127
    return np.stack([R, rough * 255, metal * 255], -1)

# ---------- the janggi lines: no river, both palaces with their diagonals ----------
def grid_segments(marks=False, mark_a=.07, mark_b=.2):
    S = []
    for j in range(10): S.append(((X0(0), Y0(j)), (X0(8), Y0(j))))
    for i in range(9): S.append(((X0(i), Y0(0)), (X0(i), Y0(9))))
    S += [((X0(3), Y0(0)), (X0(5), Y0(2))), ((X0(5), Y0(0)), (X0(3), Y0(2))), ((X0(3), Y0(7)), (X0(5), Y0(9))), ((X0(5), Y0(7)), (X0(3), Y0(9)))]
    if marks: S += mark_segments(mark_a, mark_b)
    return S
MARKS = [(1, 2), (7, 2), (1, 7), (7, 7), (0, 3), (2, 3), (4, 3), (6, 3), (8, 3), (0, 6), (2, 6), (4, 6), (6, 6), (8, 6)]   # the cannons' and soldiers' points
def mark_segments(a=.07, b=.2):
    S = []; a *= u; b *= u
    for i, j in MARKS:
        for dx in (-1, 1):
            if (dx < 0 and i == 0) or (dx > 0 and i == 8): continue
            for dy in (-1, 1):
                S.append(((X0(i) + dx * a, Y0(j) + dy * b), (X0(i) + dx * a, Y0(j) + dy * a)))
                S.append(((X0(i) + dx * a, Y0(j) + dy * a), (X0(i) + dx * b, Y0(j) + dy * a)))
    return S
def rect_segments(pad):
    x0, y0, x1, y1 = X0(0) - pad, Y0(0) - pad, X0(8) + pad, Y0(9) + pad
    return [((x0, y0), (x1, y0)), ((x1, y0), (x1, y1)), ((x1, y1), (x0, y1)), ((x0, y1), (x0, y0))]
def seg(d, a, b, lw, fill=255):
    d.line([P(*a), P(*b)], fill=fill, width=max(1, round(lw * PX * SS)))
def lines_mask(lw, borders=(), segs=None, wobble=0, seed=1):
    """the lines (lw wide) and border rectangles [(pad, width)]; wobble: a brush's hand (the line's width breathes along it)"""
    im, d = canvas(); S = segs if segs is not None else grid_segments()
    R = np.random.default_rng(seed)
    for a, b in S:
        if wobble:
            n = max(2, int(math.hypot(b[0] - a[0], b[1] - a[1]) / .06)); ws = 1 + (np.cumsum(R.normal(0, wobble, n)) * .25).clip(-.25, .25)
            for k in range(n):
                t0, t1 = k / n, (k + 1) / n
                seg(d, (a[0] + (b[0] - a[0]) * t0, a[1] + (b[1] - a[1]) * t0), (a[0] + (b[0] - a[0]) * t1, a[1] + (b[1] - a[1]) * t1), lw * ws[k])
        else: seg(d, a, b, lw)
        for p in (a, b):
            r = lw / 2 * PX * SS; x, y = P(*p); d.rectangle([x - r, y - r, x + r, y + r], fill=255)
    for pad, blw in borders:
        for a, b in rect_segments(pad):
            seg(d, a, b, blw); r = blw / 2 * PX * SS; x, y = P(*a); d.rectangle([x - r, y - r, x + r, y + r], fill=255)
    return done(im)
def rect_mask(x0, y0, x1, y1, rad=0):
    im, d = canvas(); a, b = P(x0, y0), P(x1, y1)
    if rad: d.rounded_rectangle([a, b], radius=rad * PX * SS, fill=255)
    else: d.rectangle([a, b], fill=255)
    return done(im)
def frame_mask(inset_out, inset_in):
    """the band between two rectangles inset from the board's edge"""
    return np.clip(rect_mask(inset_out, inset_out, W - inset_out, D - inset_out) - rect_mask(inset_in, inset_in, W - inset_in, D - inset_in), 0, 1)

# ---------- fonts: Google Fonts subsets fetched once (fonts.googleapis.com, the text= subset; kept in /tmp/fonts-jg) ----------
FONTS = os.environ.get('JG_FONTS', '/tmp/fonts-jg')
FAM = {'kai': 'LXGW WenKai TC:wght@700', 'cursive': 'Zhi Mang Xing', 'ming': 'Noto Serif KR:wght@900', 'seal': 'Noto Serif KR:wght@900',
       'grass': 'Zhi Mang Xing', 'brush': 'Yuji Syuku'}   # (the pieces since 2026-12-12: Cho in the running-grass hand 行草 of real sets (2026-12-12 第3版: Liu Jian Mao Cao's wild 草書 read as a scrawl), Han in a brush 楷書)
TEXT = '楚漢車包馬象士卒兵车马棊將帥宮'
def font_path(kind):
    fam = FAM[kind]; f = os.path.join(FONTS, fam.replace(' ', '_').replace(':', '_').replace('@', '_') + '.ttf')
    if not os.path.exists(f):
        os.makedirs(FONTS, exist_ok=True)
        q = 'https://fonts.googleapis.com/css2?family=' + urllib.parse.quote(fam, safe=':@') + '&text=' + urllib.parse.quote(TEXT)
        css = urllib.request.urlopen(urllib.request.Request(q, headers={'User-Agent': 'Mozilla/4.0'})).read().decode()
        url = css.split('url(')[1].split(')')[0]
        open(f, 'wb').write(urllib.request.urlopen(url).read())
    return f
def glyph(ch, kind, size, bold=0):
    """a tight L mask of ch whose larger side is size px"""
    F = ImageFont.truetype(font_path(kind), 480); S = 960
    im = Image.new('L', (S, S), 0); ImageDraw.Draw(im).text((S // 4, S // 4), ch, font=F, fill=255); im = im.crop(im.getbbox())
    if bold:   # a round thickening (a square MaxFilter squared the brush's ends off)
        a = np.asarray(im, np.float32) / 255; a = np.pad(a, int(bold) + 2); d = ndimage.distance_transform_edt(a < .5)
        a = np.maximum(a, np.clip(bold * .8 - d + .5, 0, 1)); a = np.clip((ndimage.gaussian_filter(a, bold * .35) - .5) * 4 + .5, 0, 1)   # (smoothed: no lumps)
        im = Image.fromarray((a * 255).astype(np.uint8))
    k = size / max(im.size); return im.resize((max(1, round(im.size[0] * k)), max(1, round(im.size[1] * k))), Image.LANCZOS)

# ---------- small helpers ----------
def tone(h, w, base, amt, sy, sx, seed, oct=3):
    return np.ones((h, w, 3), np.float32) * np.array(base, np.float32) * (1 + (fbm(h, w, sy, sx, seed, oct) - .5) * amt)[..., None]
def over(col, mask, c, a=1.0):
    """paint colour c (rgb or an (h, w, 3) array) over col where mask (0..1)"""
    m = (mask * a)[..., None]; c = np.asarray(c, np.float32)
    return col * (1 - m) + (c if c.ndim == 3 else c[None, None, :]) * m
def polymask(pts_list, w=CW, h=CH, sx=None, sy=None):
    """polygons in board units → a mask"""
    im = Image.new('L', (w * SS, h * SS), 0); d = ImageDraw.Draw(im)
    for pts in pts_list: d.polygon([P(x, y) for x, y in pts], fill=255)
    return done(im, w, h)
def stamp_glyph(ch, kind, cx, cy, size, bold=0):
    """a glyph centred at (cx, cy) board units, its larger side size units → mask"""
    g = glyph(ch, kind, round(size * PX * SS), bold); im = Image.new('L', (CW * SS, CH * SS), 0)
    x, y = P(cx, cy); im.paste(255, (round(x - g.size[0] / 2), round(y - g.size[1] / 2)), g); return done(im)

# ---------- a painter: shapes in board units on a supersampled RGBA layer (antialiased when reduced) ----------
class Painter:
    """kx, ky: px per unit (default: the top's plan); a side face is drawn with its own"""
    def __init__(self, w=CW, h=CH, kx=None, ky=None):
        self.w, self.h = w, h; self.kx = (kx or PX) * SS; self.ky = (ky or PY) * SS
        self.im = Image.new('RGBA', (w * SS, h * SS), (0, 0, 0, 0)); self.d = ImageDraw.Draw(self.im)
    def P(self, x, y): return (x * self.kx, y * self.ky)
    @staticmethod
    def _c(fill): return tuple(int(v) for v in fill) + ((255,) if len(fill) == 3 else ())
    def poly(self, pts, fill):
        if len(pts) > 2: self.d.polygon([self.P(x, y) for x, y in pts], fill=self._c(fill))
    def ell(self, cx, cy, rx, ry, ang, fill, n=40):
        c, s = math.cos(ang), math.sin(ang)
        self.poly([(cx + c * rx * math.cos(t) - s * ry * math.sin(t), cy + s * rx * math.cos(t) + c * ry * math.sin(t)) for t in np.linspace(0, 2 * math.pi, n, endpoint=False)], fill)
    def line(self, pts, w, fill, caps=True):
        self.d.line([self.P(x, y) for x, y in pts], fill=self._c(fill), width=max(1, round(w * self.kx)), joint='curve')
        if caps:
            r = w / 2 * self.kx
            for x, y in (pts[0], pts[-1]):
                X_, Y_ = self.P(x, y); self.d.ellipse([X_ - r, Y_ - r, X_ + r, Y_ + r], fill=self._c(fill))
    def rect(self, x0, y0, x1, y1, fill, rad=0):
        a, b = self.P(x0, y0), self.P(x1, y1)
        if rad: self.d.rounded_rectangle([a, b], radius=rad * self.kx, fill=self._c(fill))
        else: self.d.rectangle([a, b], fill=self._c(fill))
    def ring(self, cx, cy, r, w, fill):
        a, b = self.P(cx - r, cy - r), self.P(cx + r, cy + r); self.d.ellipse([a, b], outline=self._c(fill), width=max(1, round(w * self.kx)))
    def disc(self, cx, cy, r, fill): self.ell(cx, cy, r, r, 0, fill)
    def out(self):
        a = np.asarray(self.im.resize((self.w, self.h), Image.LANCZOS), np.float32)
        return a[..., :3], a[..., 3] / 255
    def onto(self, col):
        c, a = self.out(); return col * (1 - a[..., None]) + c * a[..., None], a
def bez(p0, p1, p2, p3, n=16):
    t = np.linspace(0, 1, n)[:, None]; P0, P1, P2, P3 = (np.array(p, np.float32) for p in (p0, p1, p2, p3))
    return [tuple(v) for v in ((1 - t) ** 3 * P0 + 3 * (1 - t) ** 2 * t * P1 + 3 * (1 - t) * t * t * P2 + t ** 3 * P3)]
def rot(pts, cx, cy, ang, s=1):
    c, sn = math.cos(ang), math.sin(ang); return [(cx + (x * c - y * sn) * s, cy + (x * sn + y * c) * s) for x, y in pts]
