"""ZERO LINE (BITBOX) — the pixel kit the game's sprites are drawn with (claude/bitbox-zeroline-spec.md §Art).
Started from HANDS UP!'s kit (tools/handsup/pix.py); the finish is heavier here, after the arcade run-and-gun house style:
a dark line all round every part, and dark lines between parts too (finish(ms=True)), so the chunky, big-headed
figures read as cut-out solid things against busy backgrounds.

A sprite is drawn part by part into a Layer at 1x: each part is a mask (capsule chains, polygons, ellipses, or a
hand-drawn pixel map) painted with a 6-tone ramp (line, deep, dark, base, light, spec) and cel shading from the light
direction. Nothing is outlined while drawing; finish() puts the lines in afterwards the way a pixel artist would:
 - the silhouette gets the darkest tone of the part it belongs to (the lit side a softer one: selective outline),
 - where a part lies over another one drawn before it, the front part's edge gets its deep tone (no black lines
   inside the body), unless the two parts are told to merge (same group).
Ramps are hue-shifted: shadows lean to violet, lights to warm yellow. Every colour comes from the ramps, so a
sprite's palette stays small (the game's own palette, not BB.PAL: this title has its own colours, spec §Art).
"""
import colorsys
import numpy as np
from PIL import Image, ImageDraw


def hx(h):
    h = h.lstrip('#')
    return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16), 255)


def _hsv(h):
    r, g, b, _ = hx(h)
    return colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)


def _hex(hh, s, v):
    hh %= 1.0
    s = min(1, max(0, s)); v = min(1, max(0, v))
    r, g, b = colorsys.hsv_to_rgb(hh, s, v)
    return '#%02x%02x%02x' % (round(r * 255), round(g * 255), round(b * 255))


class R:
    """a material: line, deep, dark, base, light, spec"""
    def __init__(self, base, line=None, cool=0.06, warm=0.12, sat=1.0, glow=False):
        h, s, v = _hsv(base)
        w = ((1 / 6 - h) + .5) % 1 - .5
        c = ((0.72 - h) + .5) % 1 - .5
        self.cols = [
            line or _hex(h + c * 0.40, min(1, s * 0.85 + .30), v * 0.24 + 0.02),
            _hex(h + c * cool * 3.2, min(1, s * 1.05 + .10), v * 0.52),
            _hex(h + c * cool * 1.6, min(1, s * 1.0 + .05), v * 0.74),
            base,
            _hex(h + w * warm, s * 0.78, min(1, v * 1.12 + .07)),
            _hex(h + w * warm * 1.6, s * 0.40, min(1, v * 1.25 + .22)),
        ]
        if glow:
            self.cols[0] = self.cols[2]
        self.line, self.deep, self.dark, self.base, self.light, self.spec = [hx(x) for x in self.cols]

    def __getitem__(self, i):
        return hx(self.cols[i])


def shift(m, dx, dy):
    H, W = m.shape[:2]
    o = np.zeros_like(m)
    ys, yd = slice(max(0, -dy), H - max(0, dy)), slice(max(0, dy), H - max(0, -dy))
    xs, xd = slice(max(0, -dx), W - max(0, dx)), slice(max(0, dx), W - max(0, -dx))
    o[yd, xd] = m[ys, xs]
    return o


class Layer:
    LIGHT = (-1, -1)   # light comes from the upper left of the sprite as drawn (facing right: from the front-top)

    def __init__(self, w, h):
        self.w, self.h = w, h
        self.a = np.zeros((h, w, 4), np.uint8)
        self.pid = np.zeros((h, w), np.int32)      # which part a pixel belongs to (0 none)
        self.grp = np.zeros((h, w), np.int32)      # parts of one group merge without a line
        self.ln = np.zeros((h, w, 4), np.uint8)    # the line colour of that pixel's part
        self.dp = np.zeros((h, w, 4), np.uint8)    # its deep tone (inner lines)
        self.noline = np.zeros((h, w), bool)
        self.n = 0
        self.yy, self.xx = np.mgrid[0:h, 0:w]

    # ---------------- masks ----------------
    def _im(self):
        return Image.new('L', (self.w, self.h), 0)

    def ell(self, cx, cy, rx, ry):
        m = self._im(); ImageDraw.Draw(m).ellipse([cx - rx, cy - ry, cx + rx - 0.01, cy + ry - 0.01], fill=255)
        return np.array(m) > 0

    def poly(self, pts):
        m = self._im(); ImageDraw.Draw(m).polygon([(float(x), float(y)) for x, y in pts], fill=255)
        return np.array(m) > 0

    def rect(self, x, y, w, h):
        m = np.zeros((self.h, self.w), bool)
        m[max(0, int(y)):max(0, int(y + h)), max(0, int(x)):max(0, int(x + w))] = True
        return m

    def limb(self, pts, w0, w1=None):
        """a tapered capsule chain through pts (widths in pixels)"""
        w1 = w0 if w1 is None else w1
        m = self._im(); d = ImageDraw.Draw(m); n = len(pts) - 1
        for i in range(n):
            (x0, y0), (x1, y1) = pts[i], pts[i + 1]
            ta, tb = w0 + (w1 - w0) * i / n, w0 + (w1 - w0) * (i + 1) / n
            steps = int(max(abs(x1 - x0), abs(y1 - y0)) * 3) + 1
            for s in range(steps + 1):
                t = s / steps; r = (ta + (tb - ta) * t) / 2
                x, y = x0 + (x1 - x0) * t, y0 + (y1 - y0) * t
                d.ellipse([x - r, y - r, x + r - 0.01, y + r - 0.01], fill=255)
        return np.array(m) > 0

    def line1(self, pts):
        """a 1-px line (Bresenham through the points)"""
        m = self._im(); ImageDraw.Draw(m).line([(float(x), float(y)) for x, y in pts], fill=255, width=1)
        return np.array(m) > 0

    def bitmap(self, x, y, rows, key):
        """a hand-drawn pixel map: rows of characters, key maps a character to a colour (or None)"""
        out = {}
        for j, row in enumerate(rows):
            for i, ch in enumerate(row):
                if ch in key and key[ch] is not None:
                    out.setdefault(ch, []).append((x + i, y + j))
        return out

    # ---------------- painting ----------------
    def part(self, mask, mat, s1=1, s2=3, light=None, rim=True, group=None, dith=False, line=True, spec=None, flat=False):
        """paint a part: base; a dark band away from the light; a deep core shadow; a lit rim"""
        if mask is None or not mask.any():
            return mask
        lx, ly = light or self.LIGHT
        self.n += 1
        a = self.a
        a[mask] = mat.base
        if not flat:
            wide = mask & ~shift(mask, lx * s2, ly * s2)
            narrow = mask & ~shift(mask, lx * s1, ly * s1)
            a[wide] = mat.dark
            if dith and s2 > 1:
                seam = wide & shift(mask, -lx * (s2 + 1), -ly * (s2 + 1)) & ~narrow
                a[seam & ((self.xx + self.yy) % 2 == 0)] = mat.base
            a[narrow & wide] = mat.deep if s1 > 0 else a[narrow & wide]
            if rim:
                near = mask & ~shift(mask, -lx, -ly)
                a[near & ~wide] = mat.light
        self.pid[mask] = self.n
        self.grp[mask] = group if group is not None else self.n
        self.ln[mask] = mat.line
        self.dp[mask] = mat.deep
        self.noline[mask] = not line
        if spec:
            for (x, y) in spec:
                self.dot(x, y, mat.spec)
        return mask

    def paint(self, mask, col):
        """colour inside what is drawn (details: stripes, buttons) without changing parts"""
        if mask is None:
            return
        c = hx(col) if isinstance(col, str) else col
        self.a[mask & (self.a[..., 3] > 0)] = c

    def put(self, mask, col):
        """colour pixels whether drawn or not (they join the part under them, or none)"""
        c = hx(col) if isinstance(col, str) else col
        self.a[mask] = c

    def dot(self, x, y, col):
        x, y = int(round(x)), int(round(y))
        if 0 <= x < self.w and 0 <= y < self.h:
            self.a[y, x] = hx(col) if isinstance(col, str) else col

    def dots(self, pts, col):
        for x, y in pts:
            self.dot(x, y, col)

    def stamp(self, x, y, rows, key, mat=None, group=None):
        """a hand-drawn piece as its own part (its own lines come from the drawing)"""
        mask = np.zeros((self.h, self.w), bool)
        for j, row in enumerate(rows):
            for i, ch in enumerate(row):
                if ch == '.' or ch == ' ' or key.get(ch) is None:
                    continue
                X, Y = x + i, y + j
                if 0 <= X < self.w and 0 <= Y < self.h:
                    v = key[ch]
                    self.a[Y, X] = hx(v) if isinstance(v, str) else v
                    mask[Y, X] = True
        self.n += 1
        self.pid[mask] = self.n
        self.grp[mask] = group if group is not None else self.n
        if mat is not None:
            self.ln[mask] = mat.line; self.dp[mask] = mat.deep
        self.noline[mask] = True   # drawn with its own lines
        return mask

    # ---------------- lines ----------------
    def finish(self, inner=True, sel=True, ms=True):
        """the silhouette and the lines between parts (see the top of this file)"""
        if ms:
            sel = False   # claude/bitbox-rungun-style.md §2: the outline is closed on the lit side too
        op = self.a[..., 3] > 0
        out = op & ~(shift(op, 1, 0) & shift(op, -1, 0) & shift(op, 0, 1) & shift(op, 0, -1))
        lx, ly = self.LIGHT
        lit = out & (~shift(op, -lx, 0) | ~shift(op, 0, -ly)) & shift(op, lx, 0) & shift(op, 0, ly)
        m = out & ~self.noline & (self.pid > 0)   # put()-only pixels (cables, glow lines) keep their colour
        self.a[m] = self.ln[m]
        if sel:
            l2 = lit & ~self.noline
            self.a[l2] = self.dp[l2]
        if inner:
            pid, grp = self.pid, self.grp
            edge = np.zeros_like(op)
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                nb_p = shift(pid, dx, dy); nb_g = shift(grp, dx, dy)
                edge |= op & (nb_p > 0) & (nb_p < pid) & (nb_g != grp)
            edge &= ~out & ~self.noline
            self.a[edge] = self.ln[edge] if ms else self.dp[edge]
        return self

    def outline_all(self, col):
        """a 1-px outline around everything (pickups, bullets)"""
        op = self.a[..., 3] > 0
        ring = (shift(op, 1, 0) | shift(op, -1, 0) | shift(op, 0, 1) | shift(op, 0, -1)) & ~op
        self.a[ring] = hx(col)

    def img(self):
        return Image.fromarray(self.a, 'RGBA')


def flipx(im):
    return im.transpose(Image.FLIP_LEFT_RIGHT)


def trim(im):
    """crop to the drawn pixels; returns (image, x0, y0)"""
    a = np.array(im)[..., 3] > 0
    if not a.any():
        return im.crop((0, 0, 1, 1)), 0, 0
    ys, xs = np.nonzero(a)
    x0, y0, x1, y1 = xs.min(), ys.min(), xs.max() + 1, ys.max() + 1
    return im.crop((x0, y0, x1, y1)), int(x0), int(y0)


INK = (26, 18, 22, 255)   # the near-black of the outline (claude/bitbox-rungun-style.md §2: 外側は黒に近い線で全周)


def ink(im):
    """close the silhouette with a 1-px near-black line, the anime way: every opaque pixel with a see-through
    neighbour (left, right, up, down) becomes INK, so the line runs all round, the lit side too"""
    a = np.array(im.convert('RGBA'))
    op = a[..., 3] > 0
    p = np.pad(op, 1)
    edge = op & ~(p[1:-1, :-2] & p[1:-1, 2:] & p[:-2, 1:-1] & p[2:, 1:-1])
    a[edge] = INK
    return Image.fromarray(a, 'RGBA')


class Atlas:
    """packs trimmed frames into sheets; each frame keeps its anchor. Keys starting with one of ink_prefixes get the
    near-black outline (ink) as they are added."""
    def __init__(self, name, width=512, ink_prefixes=()):
        self.name, self.width = name, width
        self.items = []   # (key, image, ax, ay)
        self.inkp = tuple(ink_prefixes)

    def add(self, key, im, ax, ay):
        if self.inkp and key.startswith(self.inkp) and not key.endswith('.w'):   # wrecks are scenery: no outline
            im = ink(im)
        t, x0, y0 = trim(im)
        self.items.append((key, t, ax - x0, ay - y0))

    def build(self):
        # shelf packing, tallest first
        items = sorted(self.items, key=lambda it: (-it[1].height, it[0]))
        x = y = sh = 0; pos = {}
        for key, im, ax, ay in items:
            if x + im.width > self.width:
                x = 0; y += sh + 1; sh = 0
            pos[key] = (x, y)
            x += im.width + 1; sh = max(sh, im.height)
        H = y + sh
        sheet = Image.new('RGBA', (self.width, max(1, H)), (0, 0, 0, 0))
        frames = {}
        for key, im, ax, ay in items:
            px, py = pos[key]
            sheet.paste(im, (px, py))
            frames[key] = [px, py, im.width, im.height, ax, ay]
        return sheet, frames
