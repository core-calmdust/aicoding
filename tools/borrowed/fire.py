"""BORROWED TIME — fire that looks like fire (こあ2 2026-12-14 "車の燃え方とか火の感じをめちゃくちゃリアルにしてほしい").

Flames: a looping, turbulent field — two layers of periodic noise (made in Fourier space, so they tile) scrolled up
through a tapering column, at one and two cycles per loop so the 16 frames loop seamlessly. Where the field is hot it
is near white, cooling through yellow, orange and red to a dark red skin; tongues tear off the top and go out; soot
curls off the tips. Band edges are dithered (4x4 Bayer), as hand-dithered fire is in the arcade games we hold to.
Four sizes: s (bottle fires, the burnt-out car's last licks), m (drum fires, tyres, the boot), l (the cabin windows),
x (the blaze over the roof). Three variants of each so neighbouring flames never move in step.

Smoke: churning puffs (three sizes, 8 frames looping) — charcoal, lit orange from underneath by the fire, picked out
grey-blue on top by the night sky. The game grows a puff from s to l as it rises.

The burnt-out car: a heat map over the shell (red-hot metal around the cabin and the engine bay, fading as it cools),
and soot scorch marks for the pavement."""
import math
import numpy as np
from PIL import Image
from kit import hx

FIRE = ['#fffef0', '#fff2a0', '#ffd440', '#ffa52a', '#f0661c', '#c4361a', '#7c1a18']
SOOT = (38, 26, 28)
NFR = 16
BAYER = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16.0 - 0.5

SIZES = {'s': (14, 20), 'm': (20, 30), 'l': (28, 42), 'x': (40, 60)}


def pnoise(h, w, cells, seed):
    """periodic smooth noise in [-1, 1]: white noise low-passed in Fourier space (tiles in both directions)"""
    rng = np.random.default_rng(seed)
    F = np.fft.fft2(rng.normal(size=(h, w)))
    fy = np.fft.fftfreq(h)[:, None] * h / cells
    fx = np.fft.fftfreq(w)[None, :] * w / cells
    F *= np.exp(-(fy ** 2 + fx ** 2) * 1.2)
    n = np.real(np.fft.ifft2(F))
    n -= n.mean()
    return n / (np.abs(n).max() + 1e-9)


def flame(size, variant):
    W, H = SIZES[size]
    seed = 100 + variant * 17 + W
    n1 = pnoise(H, W, max(3, W // 4), seed)          # big licks
    n2 = pnoise(H, W, max(3, W // 3), seed + 1)      # fine flicker
    yy, xx = np.mgrid[0:H, 0:W].astype(float)
    h = 1 - yy / (H - 1)                            # 0 at the base, 1 at the top
    out = []
    rng = np.random.default_rng(seed + 2)
    ph = rng.uniform(0, math.tau)
    for k in range(NFR):
        t = k / NFR
        s1 = n1[(yy.astype(int) + int(round(t * H))) % H, xx.astype(int)]
        s2 = n2[(yy.astype(int) + int(round(t * 2 * H))) % H, xx.astype(int)]
        # a crown of tongues: two or three columns swaying out of step, the noise warping them into curls
        I = np.full((H, W), -1.0)
        ncol = 2 if W < 18 else 3
        for c in range(ncol):
            pc = ph + c * 2.1
            sway = math.sin(t * math.tau + pc) * 1.4 + math.sin(t * 2 * math.tau + pc * 1.7) * 0.8
            base = (W - 1) * (0.5 + (c - (ncol - 1) / 2) * (0.62 / ncol))
            cx = base + sway * h ** 1.4 + s1 * 2.2 * h
            width = (W / (1.6 + ncol * 0.35)) * (1 - h) ** 0.42 + 0.5
            tall = 1.0 - 0.18 * ((c + variant) % ncol) / max(1, ncol - 1)
            core = np.maximum(-1.0, 1 - np.abs(xx - cx) / width)
            I = np.maximum(I, core * np.maximum(0.05, 1.1 - h * 0.82 / tall) - (h / tall) ** 3 * 0.38)
        I += s1 * 0.42 * (0.2 + h) + s2 * 0.2 * (0.35 + h)
        I += BAYER[yy.astype(int) % 4, xx.astype(int) % 4] * 0.07
        a = np.zeros((H, W, 4), np.uint8)
        bands = [(0.94, FIRE[0]), (0.8, FIRE[1]), (0.64, FIRE[2]), (0.49, FIRE[3]), (0.35, FIRE[4]), (0.22, FIRE[5]), (0.12, FIRE[6])]
        done = np.zeros((H, W), bool)
        for th, col in bands:
            m = (I > th) & ~done
            a[m] = hx(col)
            done |= m
        a[(a[..., 3] > 0) & (I <= 0.21)] = (*hx(FIRE[6])[:3], 215)
        # soot curling off the tips
        sm = ~done & (I > 0.02) & (h > 0.45) & (s2 > 0.15)
        a[sm] = (*SOOT, 120)
        out.append(Image.fromarray(a, 'RGBA'))
    return out


def smoke(size, variant):
    """a churning puff: S×S, 8 frames looping"""
    S = {'s': 12, 'm': 20, 'l': 30}[size]
    T = 64
    n = pnoise(T, T, 5, 300 + variant * 7 + S)
    n2 = pnoise(T, T, 10, 301 + variant * 7 + S)
    yy, xx = np.mgrid[0:S, 0:S].astype(float)
    c = (S - 1) / 2
    d = np.hypot(xx - c, yy - c) / (S / 2)
    ramp = ['#141018', '#221b27', '#312836', '#423848', '#564a5c']
    warm = ['#3a1a16', '#5a2a1c', '#7a3e22']
    out = []
    for k in range(8):
        oy, ox = k * 8, k * 4
        nz = n[(yy.astype(int) * 2 + oy) % T, (xx.astype(int) * 2 + ox) % T]
        nz2 = n2[(yy.astype(int) * 3 + oy * 2) % T, (xx.astype(int) * 3 + ox) % T]
        edge = d + nz * 0.32 + nz2 * 0.12
        inside = edge < 0.92
        # light: grey-blue from the sky above, orange from the fire below, lumpy from the churn
        lit = -(yy - c) / (S / 2) * 0.55 + nz * 0.5 + nz2 * 0.3
        under = (yy - c) / (S / 2) + nz * 0.3
        a = np.zeros((S, S, 4), np.uint8)
        idx = np.clip(((lit + 1) / 2 * 4.8 + BAYER[yy.astype(int) % 4, xx.astype(int) % 4] * 0.9).astype(int), 0, 4)
        for i, col in enumerate(ramp):
            m = inside & (idx == i)
            a[m] = (*hx(col)[:3], 225)
        for i, col in enumerate(warm):
            m = inside & (under > 0.62 + i * 0.12) & (edge > 0.55)
            a[m] = (*hx(col)[:3], 200)
        a[inside, 3] = 200
        thin = inside & (edge > 0.72)
        a[thin, 3] = 120
        dith = inside & (edge > 0.82) & (BAYER[yy.astype(int) % 4, xx.astype(int) % 4] > 0)
        a[dith, 3] = 0
        out.append(Image.fromarray(a, 'RGBA'))
    return out


def car_heat(car_img, k):
    """the burnt shell glowing: red-hot around the cabin and the engine bay, cooler at the ends (lighter blend)"""
    a = np.array(car_img)
    H, W = a.shape[:2]
    m = a[..., 3] > 0
    yy, xx = np.mgrid[0:H, 0:W].astype(float)
    n = pnoise(64, 128, 9, 500 + k)[:H, :W]
    w = np.maximum(np.exp(-(((xx - 52) / 26) ** 2 + ((yy - 14) / 10) ** 2)), np.exp(-(((xx - 92) / 14) ** 2 + ((yy - 20) / 8) ** 2)) * 0.9)
    v = w * (0.55 + n * 0.6)
    out = np.zeros((H, W, 4), np.uint8)
    for th, col, al in ((0.8, '#e8501a', 150), (0.55, '#b42e14', 120), (0.32, '#78180e', 90), (0.18, '#42100a', 60)):
        sel = m & (v > th) & (out[..., 3] == 0)
        out[sel] = (*hx(col)[:3], al)
    return Image.fromarray(out, 'RGBA')


def scorch(w, h, seed):
    """a soot mark on the wet pavement"""
    rng = np.random.default_rng(seed)
    yy, xx = np.mgrid[0:h, 0:w].astype(float)
    n = pnoise(32, 64, 6, seed)[:h, :w] if w <= 64 else pnoise(32, 128, 10, seed)[:h, :w]
    d = np.hypot((xx - (w - 1) / 2) / (w / 2), (yy - (h - 1) / 2) / (h / 2)) + n * 0.3
    a = np.zeros((h, w, 4), np.uint8)
    a[d < 1.0] = (20, 14, 16, 120)
    a[d < 0.7] = (14, 10, 12, 170)
    a[(d < 0.95) & (rng.random((h, w)) < 0.06)] = (60, 40, 30, 150)    # ash flecks
    return Image.fromarray(a, 'RGBA')


def build(add, car_burnt, car_w, car_h):
    for size, (W, H) in SIZES.items():
        for v in range(3):
            for k, im in enumerate(flame(size, v)):
                add('fl.%s.%d.%d' % (size, v, k), im, W // 2, H - 1)
    for size in ('s', 'm', 'l'):
        for v in range(2):
            for k, im in enumerate(smoke(size, v)):
                add('sm.%s.%d.%d' % (size, v, k), im, im.width // 2, im.height // 2)
    for k in range(2):
        add('p.car.heat.%d' % k, car_heat(car_burnt, k), car_w // 2, car_h - 1)
    add('fx.scorch.s', scorch(26, 6, 7), 13, 3)
    add('fx.scorch.car', scorch(124, 9, 9), 62, 4)
