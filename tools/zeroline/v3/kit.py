"""BORROWED TIME (BITBOX) — the pixel kit. claude/bitbox-borrowed-spec.md §Art.

The look we are after is the hand-shaded arcade sprite of the mid-90s NEOGEO run-and-guns: chunky super-deformed
bodies (big head, big hands and boots), volume in every part (cloth folds, round limbs, metal that shines), clean
clusters with very little dithering, a silhouette closed all round in near-black (anime-style), and a strong shape.

A sprite is built part by part at 1x. A part is a mask (capsule chains, polygons, ellipses or a hand-drawn pixel map)
and a material. Instead of flat cel bands, each part gets a height field from the distance to its edge (a rounded
volume), the normal of that field is lit by
  - the key light (front-top: the street lamps),
  - a rim light from behind (the red moon: a thin warm-red edge on the back side),
  - optional point lights (Rook's clockwork heart throws cyan on what is near it),
and the light is quantised into the material's 7-tone ramp (outline, deep, dark, mid, base, light, shine). Ramps are
hue-shifted: shadows lean to violet-blue (night), lights to warm. A front part casts a short shadow (ambient
occlusion) on what was drawn before it. finish() then cleans lonely pixels and puts the lines in the way a pixel
artist does: the silhouette in near-black all round (OUTLINE_BLACK), inner lines in each part's darkest tone only where
a part lies over another one of a different group.
Tone indices are kept per pixel until finish(), so later passes (creases, occlusion, rim) work on tones, not RGB.
"""
import colorsys
import math
import numpy as np
from PIL import Image, ImageDraw


OUTLINE_BLACK = (16, 10, 20, 255)   # #100a14
# shading strength (こあ2 2026-12-13 "陰影感が足りない"): normals tilt harder (NZ) and the key light swings wider, so every
# form turns from a lit top-left through two clear shadow steps to a dark bottom-right
NZ, S_AMB, S_KEY = 0.58, 0.22, 0.86


def hx(h):
    h = h.lstrip('#')
    return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16), 255)


def _hsv(h):
    r, g, b, _ = hx(h)
    return colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)


def _hex(hh, s, v):
    hh %= 1.0
    r, g, b = colorsys.hsv_to_rgb(hh, min(1, max(0, s)), min(1, max(0, v)))
    return '#%02x%02x%02x' % (round(r * 255), round(g * 255), round(b * 255))


def mix(a, b, t):
    a, b = hx(a), hx(b)
    return '#%02x%02x%02x' % tuple(round(a[i] + (b[i] - a[i]) * t) for i in range(3))


class M:
    """a material: 7 tones [outline, deep, dark, mid, base, light, shine] + rim colour.
    top: the brightest tone the light may reach (cloth stops at light=5, metal and skin shine=6).
    tex: grain strength (cloth weave, grime). gloss: a sharper highlight (metal, leather)."""
    def __init__(self, base, top=5, tex=0.0, gloss=0.0, cool=1.0, warm=1.0, line=None, rim=None, sat=1.0, amb=0.0):
        h, s, v = _hsv(base)
        s *= sat
        w = ((0.12 - h) + .5) % 1 - .5          # toward warm yellow-orange
        c = ((0.70 - h) + .5) % 1 - .5          # toward blue-violet
        self.cols = [
            line or _hex(h + c * 0.45 * cool, min(1, s * 0.7 + .40), v * 0.14 + 0.03),
            _hex(h + c * 0.32 * cool, min(1, s * 1.0 + .22), v * 0.30 + 0.03),
            _hex(h + c * 0.20 * cool, min(1, s * 1.05 + .14), v * 0.50 + 0.02),
            _hex(h + c * 0.08 * cool, min(1, s * 1.02 + .05), v * 0.74),
            _hex(h, s, v),
            _hex(h + w * 0.12 * warm, s * 0.72, min(1, v * 1.16 + .10)),
            _hex(h + w * 0.20 * warm, s * 0.30, min(1, v * 1.30 + .34)),
        ]
        self.rim = rim or mix(self.cols[3], '#ff5a44', 0.42)     # red moon
        self.top, self.tex, self.gloss, self.amb = top, tex, gloss, amb
        self.rgb = [hx(x) for x in self.cols] + [hx(self.rim)]

    def __getitem__(self, i):
        return self.cols[i]


class Ramp(M):
    """a material from explicit colours (7, darkest first)"""
    def __init__(self, cols, rim=None, top=6, tex=0.0, gloss=0.0, amb=0.0):
        self.cols = list(cols)
        self.rim = rim or '#e0504a'
        self.top, self.tex, self.gloss, self.amb = top, tex, gloss, amb
        self.rgb = [hx(x) for x in self.cols] + [hx(self.rim)]


def shift(m, dx, dy):
    H, W = m.shape[:2]
    o = np.zeros_like(m)
    if abs(dx) >= W or abs(dy) >= H:
        return o
    ys, yd = slice(max(0, -dy), H - max(0, dy)), slice(max(0, dy), H - max(0, -dy))
    xs, xd = slice(max(0, -dx), W - max(0, dx)), slice(max(0, dx), W - max(0, -dx))
    o[yd, xd] = m[ys, xs]
    return o


def dist_in(mask, cap=12):
    """chamfer distance from each pixel of mask to the outside (0 outside), capped"""
    d = np.where(mask, float(cap), 0.0)
    for _ in range(cap):
        n = d.copy()
        for dx, dy, w in ((1, 0, 1), (-1, 0, 1), (0, 1, 1), (0, -1, 1), (1, 1, 1.41), (-1, 1, 1.41), (1, -1, 1.41), (-1, -1, 1.41)):
            s = shift(d, dx, dy)
            s[~shift(np.ones_like(mask), dx, dy)] = 0     # beyond the canvas edge counts as outside
            np.minimum(n, s + w, out=n)
        n[~mask] = 0
        if np.array_equal(n, d):
            break
        d = n
    return d


BAYER = np.array([[0, 2], [3, 1]]) / 4.0


class Sprite:
    KEY = np.array([-0.55, -0.62, 0.56])     # key light: upper left (claude/bitbox-rungun-style.md §2)
    BACK = np.array([0.85, -0.35, 0.25])     # optional rim from the back-right (the red moon), off by default
    THR = (0.10, 0.50, 0.66, 0.84, 0.95)   # tone 1 is kept for occlusion; ~40% of a volume falls in shadow     # light → tone 1..6

    def __init__(self, w, h, key=None, back=None):
        self.w, self.h = w, h
        self.tone = np.full((h, w), -1, np.int8)
        self.mat = np.zeros((h, w), np.int16)
        self.pid = np.zeros((h, w), np.int32)
        self.grp = np.zeros((h, w), np.int32)
        self.rimf = np.zeros((h, w), bool)
        self.fixed = {}                    # (y, x) → rgba painted literally (eyes, glints, hand-drawn bits)
        self.noline = np.zeros((h, w), bool)
        self.glow = np.zeros((h, w), np.float32)
        self.glowcol = None
        self.mats = [None]
        self.n = 0
        self.yy, self.xx = np.mgrid[0:h, 0:w]
        self.lights = []                   # point lights: (x, y, radius, strength, colour)
        if key is not None:
            self.KEY = np.array(key, float)
        if back is not None:
            self.BACK = np.array(back, float)
        self.KEY = self.KEY / np.linalg.norm(self.KEY)
        self.BACK = self.BACK / np.linalg.norm(self.BACK)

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
        m[max(0, int(round(y))):max(0, int(round(y + h))), max(0, int(round(x))):max(0, int(round(x + w)))] = True
        return m

    def limb(self, pts, w0, w1=None):
        """a tapered capsule chain through pts (widths in pixels)"""
        w1 = w0 if w1 is None else w1
        m = self._im(); d = ImageDraw.Draw(m); n = max(1, len(pts) - 1)
        if len(pts) == 1:
            pts = [pts[0], pts[0]]
        for i in range(len(pts) - 1):
            (x0, y0), (x1, y1) = pts[i], pts[i + 1]
            ta, tb = w0 + (w1 - w0) * i / n, w0 + (w1 - w0) * (i + 1) / n
            steps = int(max(abs(x1 - x0), abs(y1 - y0)) * 3) + 1
            for s in range(steps + 1):
                t = s / steps; r = (ta + (tb - ta) * t) / 2
                x, y = x0 + (x1 - x0) * t, y0 + (y1 - y0) * t
                d.ellipse([x - r, y - r, x + r - 0.01, y + r - 0.01], fill=255)
        return np.array(m) > 0

    def line1(self, pts):
        m = self._im(); ImageDraw.Draw(m).line([(float(x), float(y)) for x, y in pts], fill=255, width=1)
        return np.array(m) > 0

    def drawn(self):
        return self.tone >= 0

    # ---------------- lights ----------------
    def light(self, x, y, r, strength, col):
        self.lights.append((x, y, r, strength, col))

    # ---------------- painting ----------------
    def part(self, mask, mat, bulge=1.0, group=None, line=True, flat=False, rim=False, occl=True, lift=0.0,
             key=None, prof=1.0, light=0.0, seed=0):
        """paint a part with volume shading. bulge: how round (radius in px at which it is full height, ×4).
        lift: add to the light (a part that faces the light more). prof <1 squarer, >1 rounder edges."""
        if mask is None or not mask.any():
            return mask
        self.n += 1
        if mat not in self.mats:
            self.mats.append(mat)
        mi = self.mats.index(mat)
        K = self.KEY if key is None else np.array(key, float) / np.linalg.norm(key)
        if flat:
            s = np.full(mask.shape, 0.6 + lift)
            nz = np.ones(mask.shape)
            nx = ny = np.zeros(mask.shape)
        else:
            R = max(1.5, 4.0 * bulge)
            d = dist_in(mask, cap=int(R) + 2)
            h = np.clip(d / R, 0, 1)
            h = 1 - (1 - h) ** (1.6 * prof)
            h = h * R
            gx = (shift(h, -1, 0) - shift(h, 1, 0)) * 0.5
            gy = (shift(h, 0, -1) - shift(h, 0, 1)) * 0.5
            # where the neighbour is outside, use the one-sided slope so edges turn away
            nx, ny, nz = -gx, -gy, np.ones(mask.shape) * NZ
            ln = np.sqrt(nx * nx + ny * ny + nz * nz)
            nx, ny, nz = nx / ln, ny / ln, nz / ln
            lam = nx * K[0] + ny * K[1] + nz * K[2]
            s = S_AMB + S_KEY * np.clip(lam, 0, 1) + lift + mat.amb
            if mat.gloss:
                # a tight highlight: half vector with the viewer
                hv = K + np.array([0, 0, 1.0]); hv /= np.linalg.norm(hv)
                sp = np.clip(nx * hv[0] + ny * hv[1] + nz * hv[2], 0, 1) ** 18
                s = s + mat.gloss * sp
        if mat.tex:
            rng = np.random.default_rng(1000 + self.n * 7 + seed)
            nse = rng.random(mask.shape)
            # grain in 2-px clusters, not single pixels
            nse = (nse + shift(nse, 1, 0) + shift(nse, 0, 1)) / 3
            s = s + (nse - 0.5) * mat.tex
        for (lx, ly, lr, ls, col) in self.lights:
            dd = np.hypot(self.xx - lx, self.yy - ly)
            facing = 1.0 if flat else np.clip((-(self.xx - lx) * nx - (self.yy - ly) * ny) / np.maximum(dd, 1) + 0.6, 0, 1)
            g = np.clip(1 - dd / lr, 0, 1) * ls * facing
            self.glow[mask] = np.maximum(self.glow[mask] * 0, g[mask])
            self.glowcol = col
        s = s + light
        t = np.ones(mask.shape, np.int8)
        thr = self.THR
        dth = BAYER[self.yy % 2, self.xx % 2] - 0.5
        for k, th in enumerate(thr):
            band = 0.0
            t = np.where(s + dth * band * 2 > th, k + 2, t)
        t = np.minimum(t, mat.top)
        t = np.maximum(t, 1)
        self.tone[mask] = t[mask]
        self.mat[mask] = mi
        # rim from the moon: the edge pixels whose normal faces the back light
        self.rimf[mask] = False
        if rim and not flat:
            B = self.BACK
            edge = mask & ~(shift(mask, -1, 0) & shift(mask, 1, 0) & shift(mask, 0, -1) & shift(mask, 0, 1))
            back_edge = mask & ~shift(mask, -int(np.sign(B[0])), 0)
            fac = nx * B[0] + ny * B[1] * 0.4
            self.rimf |= back_edge & (nx * B[0] > 0.30) & edge
        if occl:
            # this part shades what lies behind it, just away from the key light
            ox, oy = int(-np.sign(K[0])), int(-np.sign(K[1]))
            under = (shift(mask, ox, oy) | shift(mask, ox, 0) | shift(mask, 0, oy)) & ~mask & (self.tone > 1) & (self.pid > 0)
            if group is not None:
                under &= self.grp != group
            self.tone[under] = np.maximum(1, self.tone[under] - 1)
        self.pid[mask] = self.n
        self.grp[mask] = group if group is not None else self.n
        self.noline[mask] = not line
        return mask

    def tones(self, mask, delta, only=None):
        """darken (delta<0) or lighten the tones inside what is drawn (creases, panels, stitches)"""
        m = mask & self.drawn()
        if only is not None:
            m &= self.pid == only
        self.tone[m] = np.clip(self.tone[m] + delta, 1, 6)

    def crease(self, pts, depth=1, light=True):
        """a fold: a darker line, with a lighter line on its lit side"""
        m = self.line1(pts) & self.drawn()
        if light:
            K = self.KEY
            lm = shift(m, int(-np.sign(K[0])) * 0, int(np.sign(-K[1]))) & self.drawn() & ~m
            lm = shift(m, 0, -1) & self.drawn() & ~m
            self.tone[lm] = np.clip(self.tone[lm] + 1, 1, 6)
            for mi in np.unique(self.mat[lm]):
                pass
        self.tone[m] = np.clip(self.tone[m] - depth, 1, 6)

    def set_tone(self, mask, t):
        m = mask & self.drawn()
        self.tone[m] = t

    def stamp(self, x, y, rows, key, group=None, line=False):
        """a hand-drawn piece: key maps a character to (material, tone) or to a literal '#rrggbb'"""
        mask = np.zeros((self.h, self.w), bool)
        self.n += 1
        for j, row in enumerate(rows):
            for i, ch in enumerate(row):
                v = key.get(ch)
                if v is None:
                    continue
                X, Y = x + i, y + j
                if not (0 <= X < self.w and 0 <= Y < self.h):
                    continue
                mask[Y, X] = True
                if isinstance(v, str):
                    self.fixed[(Y, X)] = hx(v)
                    self.tone[Y, X] = 4
                    self.mat[Y, X] = 0
                else:
                    mat, t = v
                    if mat not in self.mats:
                        self.mats.append(mat)
                    self.mat[Y, X] = self.mats.index(mat)
                    self.tone[Y, X] = t
                    self.fixed.pop((Y, X), None)
        self.pid[mask] = self.n
        self.grp[mask] = group if group is not None else self.n
        self.noline[mask] = not line
        self.rimf[mask] = False
        self.glow[mask] = 0
        return mask

    def px(self, x, y, col):
        x, y = int(round(x)), int(round(y))
        if 0 <= x < self.w and 0 <= y < self.h:
            if isinstance(col, tuple) and not isinstance(col[0], int):
                mat, t = col
                if mat not in self.mats:
                    self.mats.append(mat)
                self.mat[y, x] = self.mats.index(mat); self.tone[y, x] = t; self.fixed.pop((y, x), None)
                if self.pid[y, x] == 0:
                    self.n += 1; self.pid[y, x] = self.n; self.grp[y, x] = self.n
            else:
                self.fixed[(y, x)] = hx(col) if isinstance(col, str) else col
                if self.tone[y, x] < 0:
                    self.tone[y, x] = 4
                    self.n += 1; self.pid[y, x] = self.n; self.grp[y, x] = self.n
                self.noline[y, x] = True

    def erase(self, mask):
        self.tone[mask] = -1; self.pid[mask] = 0; self.grp[mask] = 0; self.rimf[mask] = False
        for (y, x) in list(self.fixed):
            if mask[y, x]:
                del self.fixed[(y, x)]

    # ---------------- finishing ----------------
    def clean(self):
        """lonely pixels (a tone none of its 4 neighbours of the same part share) take the neighbours' tone"""
        t, pid = self.tone, self.pid
        for _ in range(2):
            same = np.zeros(t.shape, np.int8); cnt = {}
            nbs = [(shift(t, dx, dy), shift(pid, dx, dy)) for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))]
            lonely = (t > 0)
            for nt, np_ in nbs:
                lonely &= ~((nt == t) & (np_ == pid))
            # majority of neighbours in the same part
            best = t.copy()
            votes = np.zeros(t.shape + (8,), np.int8)
            for nt, np_ in nbs:
                ok = (np_ == pid) & (nt > 0)
                for k in range(1, 7):
                    votes[..., k] += (ok & (nt == k))
            maj = votes.argmax(-1).astype(np.int8)
            fixmask = np.zeros(t.shape, bool)
            for (y, x) in self.fixed:
                fixmask[y, x] = True
            ch = lonely & (votes.max(-1) >= 3) & ~fixmask
            t[ch] = maj[ch]

    def finish(self, outline=True, inner=True, sel=False, clean=True, soft=False):
        """soft: for the scenery and the litter (こあ2 2026-12-13 "ゴミ、背景は必ずしも縁取りしなくて良い…目立ちすぎる"):
        the silhouette and the overlap lines take each part's own deep tone instead of the near-black ink, so the
        piece sinks into the background; the black ink stays for the actors and what they fight over"""
        if clean:
            self.clean()
        op = self.tone >= 0
        H, W = op.shape
        out = op & ~(shift(op, 1, 0) & shift(op, -1, 0) & shift(op, 0, 1) & shift(op, 0, -1))
        K = self.KEY
        lx, ly = int(np.sign(K[0])), int(np.sign(K[1]))
        # lit edge: open toward the key light
        lit = out & ~shift(op, -lx, 0) & shift(op, 0, -1) & shift(op, 0, 1)
        img = np.zeros((H, W, 4), np.uint8)
        rgb = np.zeros((len(self.mats), 8, 4), np.uint8)
        for i, m in enumerate(self.mats):
            if m is None:
                continue
            rgb[i] = np.array(m.rgb, np.uint8)
        t = self.tone.copy()
        tt = np.clip(t, 0, 7).astype(np.int64)
        img[op] = rgb[self.mat[op], tt[op]]
        # glow (point lights): tint toward the light colour
        if self.glowcol is not None:
            gc = np.array(hx(self.glowcol)[:3], float)
            g = np.clip(self.glow, 0, 1)
            gm = op & (g > 0.12)
            q = np.round(g * 3) / 3              # quantised, so it reads as clusters
            for (y, x) in zip(*np.nonzero(gm)):
                c = img[y, x, :3].astype(float)
                k = q[y, x] * 0.55
                img[y, x, :3] = np.clip(c * (1 - k) + gc * k + gc * k * 0.25, 0, 255).astype(np.uint8)
        for (y, x), c in self.fixed.items():
            img[y, x] = c
        if outline:
            m = out & ~self.noline
            img[m] = rgb[self.mat[m], 0]
            if sel:
                l2 = lit & ~self.noline & ~self.rimf
                img[l2] = rgb[self.mat[l2], 1]
        # rim light from the moon: just inside the back outline
        bx = -int(np.sign(self.BACK[0]))
        rm = shift(self.rimf, bx, 0) & op & ~out & (self.tone >= 2) & (shift(self.pid, bx, 0) == self.pid)
        img[rm] = rgb[self.mat[rm], 7]
        if inner:
            pid, grp = self.pid, self.grp
            edge = np.zeros_like(op)
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                nb_p = shift(pid, dx, dy); nb_g = shift(grp, dx, dy)
                edge |= op & (nb_p > 0) & (nb_p < pid) & (nb_g != grp)
            edge &= ~out & ~self.noline
            # where a front part cuts across one behind (an arm over the chest, leg over leg, a gun over the body) the
            # line is the same near-black as the silhouette, so the shapes read apart (style doc §2)
            img[edge] = rgb[self.mat[edge], 1] if soft else OUTLINE_BLACK
            fixmask = np.zeros(op.shape, bool)
            for (y, x) in self.fixed:
                fixmask[y, x] = True
            for (y, x), c in self.fixed.items():
                img[y, x] = c
        if outline:
            # the silhouette is closed all round in near-black, like an anime cel (こあ2 2026-12-13: "外側は黒い線で縁取る").
            # Done last so hand-stamped parts (faces, hair) at the edge get it too; inner lines keep the part's dark tone.
            m = out & ~self.noline
            img[m] = rgb[self.mat[m], 1] if soft else OUTLINE_BLACK
        img[~op] = 0
        self.out = img
        return self

    def img(self):
        if not hasattr(self, 'out'):
            self.finish()
        return Image.fromarray(self.out, 'RGBA')


def flipx(im):
    return im.transpose(Image.FLIP_LEFT_RIGHT)


def trim(im):
    a = np.array(im)[..., 3] > 0
    if not a.any():
        return im.crop((0, 0, 1, 1)), 0, 0
    ys, xs = np.nonzero(a)
    x0, y0, x1, y1 = xs.min(), ys.min(), xs.max() + 1, ys.max() + 1
    return im.crop((x0, y0, x1, y1)), int(x0), int(y0)


class Atlas:
    """packs trimmed frames into sheets; each frame keeps its anchor"""
    def __init__(self, name, width=512):
        self.name, self.width = name, width
        self.items = []

    def add(self, key, im, ax, ay):
        t, x0, y0 = trim(im)
        self.items.append((key, t, ax - x0, ay - y0))

    def build(self):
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
            frames[key] = [px, py, im.width, im.height, round(ax), round(ay)]
        return sheet, frames


def zoom(im, k, bg=None):
    big = im.resize((im.width * k, im.height * k), Image.NEAREST)
    if bg:
        b = Image.new('RGBA', big.size, hx(bg)); b.alpha_composite(big); return b
    return big
