"""ZERO LINE — the hand-drawn figures (claude/bitbox-zeroline-spec.md §8).

Every pixel of these figures, light and shade included, is placed by hand in the text drawings under tools/zeroline/hand/
(one letter per pixel; the letters are the colours in PAL below, '.' is see-through). Nothing here shades: the code only
puts the hand-drawn pieces together the way the game needs them:
 - Naira: body (torso, head, backpack) + one arm per aim + the weapon (drawn pointing right, turned for the other aims:
   exact for up/down, by supersampling for the diagonals) — the upper half, anchored at the hip; and the legs (one hand-drawn
   leg per pose, the far leg in darker colours) under the hips — the lower half, anchored at the ground point.
 - the goon and the rest (the same way, one drawing per frame).
The near-black outline all round is put on later by the atlas (pix.ink)."""
import math
import os
from PIL import Image

HERE = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'hand')

PAL = {
    'K': (26, 18, 22),
    # Naira's suit: red, five steps from the shine to the deepest shade
    'P': (255, 196, 164), 'A': (242, 106, 92), 'a': (196, 52, 60), 'c': (128, 26, 48), 'C': (70, 14, 38),
    # white armour
    'W': (252, 250, 244), 'w': (216, 220, 230), 'v': (156, 162, 188), 'V': (96, 98, 132),
    # orange (goggles, bands, soles)
    'O': (255, 186, 80), 'o': (238, 112, 30), 'q': (176, 62, 32), 'Q': (104, 32, 32),
    # metal grey
    'M': (196, 204, 222), 'm': (126, 136, 160), 'n': (78, 84, 110), 'N': (46, 46, 68),
    # skin
    'S': (255, 220, 180), 's': (236, 170, 120), 'z': (184, 108, 80), 'Z': (112, 58, 56),
    # blonde hair
    'Y': (255, 244, 170), 'y': (242, 204, 92), 'h': (196, 138, 52), 'H': (124, 78, 42),
    # leather, brass
    'L': (214, 150, 84), 'l': (158, 96, 52), 'r': (98, 54, 38), 'X': (255, 232, 120),
    # the gang: olive, khaki, stubble
    'E': (176, 186, 96), 'e': (122, 134, 62), 'f': (80, 88, 44), 'F': (48, 52, 32),
    'T': (240, 218, 156), 't': (206, 172, 108), 'u': (152, 118, 72), 'U': (98, 72, 48), 'j': (160, 124, 112),
    # glass and glow
    'G': (236, 252, 255), 'g': (130, 200, 230), 'B': (140, 236, 255), 'b': (40, 150, 220),
}
# the far leg (and anything else set back) in one step darker
DARK = {'P': 'a', 'A': 'a', 'a': 'c', 'c': 'C', 'W': 'v', 'w': 'v', 'v': 'V', 'M': 'm', 'm': 'n', 'n': 'N',
        'O': 'o', 'o': 'q', 'q': 'Q', 'S': 's', 's': 'z', 'L': 'l', 'l': 'r', 'T': 't', 't': 'u', 'u': 'U',
        'E': 'e', 'e': 'f', 'f': 'F'}


def rows_of(path):
    """the drawing's rows (lines starting with # are notes; trailing see-through is not kept)"""
    out = []
    for r in open(path, encoding='utf-8'):
        r = r.rstrip('\n')
        if r.startswith('#') or not r.strip():
            continue
        out.append(r)
    return out


def header(path):
    for r in open(path, encoding='utf-8'):
        if r.startswith('#'):
            return [int(v) for v in r[1:].split()]
    return []


def image(rows, dark=False):
    w = max(len(r) for r in rows) if rows else 1
    im = Image.new('RGBA', (w, max(1, len(rows))), (0, 0, 0, 0))
    px = im.load()
    for y, r in enumerate(rows):
        for x, c in enumerate(r):
            if dark:
                c = DARK.get(c, c)
            if c in PAL:
                px[x, y] = PAL[c] + (255,)
    return im


def sheets(path):
    """a file of several drawings: '= name ax ay' starts each one"""
    out, cur = {}, None
    for line in open(path, encoding='utf-8'):
        line = line.rstrip('\n')
        if line.startswith('='):
            n, ax, ay = line[1:].split()
            cur = n
            out[n] = {'ax': int(ax), 'ay': int(ay), 'rows': []}
        elif cur and line.strip():
            out[cur]['rows'].append(line)
    return out


def turn(im, deg, anchor):
    """turn a drawing about anchor by deg (counter-clockwise, screen). Quarter turns are exact; other angles take, for
    each pixel, the most common colour of 4×4 samples (keeps lines whole, no blur). Returns (image, new anchor)."""
    d = round(deg) % 360
    if d == 0:
        return im, anchor
    W, H = im.size
    if d % 90 == 0:
        out = im.rotate(d, expand=True)
        ax, ay = anchor
        if d == 90:
            return out, (ay, W - 1 - ax)
        if d == 180:
            return out, (W - 1 - ax, H - 1 - ay)
        return out, (H - 1 - ay, ax)
    a = math.radians(deg)
    ca, sa = math.cos(a), math.sin(a)
    R = int(math.hypot(W, H)) + 2
    out = Image.new('RGBA', (2 * R, 2 * R), (0, 0, 0, 0))
    src, dst = im.load(), out.load()
    ax, ay = anchor[0] + 0.5, anchor[1] + 0.5
    for oy in range(2 * R):
        for ox in range(2 * R):
            votes = {}
            for sy in range(4):
                for sx in range(4):
                    dx = ox - R + (sx + 0.5) / 4
                    dy = oy - R + (sy + 0.5) / 4
                    # inverse turn (screen y points down: ccw on screen)
                    x = ax + dx * ca - dy * sa
                    y = ay + dx * sa + dy * ca
                    xi, yi = int(math.floor(x)), int(math.floor(y))
                    c = src[xi, yi] if 0 <= xi < W and 0 <= yi < H else (0, 0, 0, 0)
                    votes[c] = votes.get(c, 0) + 1
            c = max(votes.items(), key=lambda kv: kv[1])[0]
            if c[3] and votes.get((0, 0, 0, 0), 0) > 9:
                c = (0, 0, 0, 0)
            dst[ox, oy] = c
    return out, (R, R)


def turn_point(p, deg, anchor, new_anchor):
    a = math.radians(deg)
    dx, dy = p[0] - anchor[0], p[1] - anchor[1]
    return (new_anchor[0] + dx * math.cos(a) + dy * math.sin(a), new_anchor[1] - dx * math.sin(a) + dy * math.cos(a))


# ------------------------------------------------------------------ Naira
NAI = os.path.join(HERE, 'naira')
CANVAS = (48, 46)
HIP = (17, 28)          # the hip on the body drawing
GROUND_X = 17
NEAR_HIP = (19, 29)     # where the near leg hangs (drawing coordinates)
FAR_HIP = (14, 29)
AIMS = {'f': 0, 'u': 90, 'fu': 45, 'fd': -45, 'd': -90}
GRIP = {'f': (31, 22), 'u': (32, 10), 'fu': (29, 13), 'fd': (28, 30), 'd': (18, 30)}
EYE = [(24, 9), (24, 10)]

_body = None


def body_rows(blink=False, look=''):
    """the body drawing; blink closes the eye, look moves it ('up', 'down') or makes her grin"""
    global _body
    if _body is None:
        _body = rows_of(os.path.join(NAI, 'body.txt'))
    rows = [list(r) for r in _body]
    (x0, y0), (x1, y1) = EYE
    if blink:
        rows[y0][x0] = 'S'
        rows[y1][x1] = 'Z'
        rows[y1][x1 - 1] = 'Z'
    elif look == 'up':
        rows[y1][x1] = 'S'
        rows[y0 - 1][x0] = 'K'
    elif look == 'down':
        rows[y0][x0] = 'S'
        rows[y1 + 1][x1] = 'K'
    elif look == 'grin':
        # the eye squeezed to a line, the mouth opened wider
        rows[y0][x0] = 'S'
        rows[y1][x1 - 1] = 'K'
        rows[12][22] = 'Z'
        rows[12][23] = 'W'
        rows[12][24] = 'Z'
    return [''.join(r) for r in rows]


def gun(weapon):
    p = os.path.join(HERE, 'guns', weapon + '.txt')
    ax, ay, mx, my = header(p)
    return image(rows_of(p)), (ax, ay), (mx, my)


def upper(weapon, aim, fire=0, blink=False):
    """the upper half: returns (image, hip in the image, muzzle relative to the hip)"""
    rows = body_rows(blink)
    im = Image.new('RGBA', CANVAS, (0, 0, 0, 0))
    im.alpha_composite(image(rows[:27]))
    deg = AIMS[aim]
    a = math.radians(deg)
    dirv = (math.cos(a), -math.sin(a))
    back = (0, 2, 1)[fire]
    kx, ky = -round(dirv[0] * back), -round(dirv[1] * back)
    g, ga, gm = gun(weapon)
    gi, na = turn(g, deg, ga)
    mz = turn_point(gm, deg, ga, na)
    gx, gy = GRIP[aim]
    layer = Image.new('RGBA', CANVAS, (0, 0, 0, 0))
    layer.alpha_composite(gi, (gx - na[0], gy - na[1])) if gx - na[0] >= 0 and gy - na[1] >= 0 else _paste(layer, gi, gx - na[0], gy - na[1])
    layer.alpha_composite(image(rows_of(os.path.join(NAI, 'arm_%s.txt' % aim))))
    im.alpha_composite(_shift(layer, kx, ky))
    mzx = gx - na[0] + mz[0] + kx
    mzy = gy - na[1] + mz[1] + ky
    return im, HIP, (round(mzx - HIP[0]), round(mzy - HIP[1]))


def _paste(dst, src, x, y):
    """alpha_composite that takes negative offsets"""
    cx, cy = max(0, -x), max(0, -y)
    if cx >= src.width or cy >= src.height:
        return
    s = src.crop((cx, cy, src.width, src.height))
    dst.alpha_composite(s, (max(0, x), max(0, y)))


def _shift(im, dx, dy):
    out = Image.new('RGBA', im.size, (0, 0, 0, 0))
    _paste(out, im, dx, dy)
    return out


_legs = None


def legs():
    global _legs
    if _legs is None:
        _legs = sheets(os.path.join(NAI, 'legs.txt'))
    return _legs


def lower(near, far, near_dx=0, far_dx=0, lift=0):
    """the lower half: hips + far leg (darker) + near leg. Returns (image, ground point, hip relative to the ground).
    The ground is under the lower boot; lift raises the whole thing (in the air)."""
    L = legs()
    rows = body_rows()
    im = Image.new('RGBA', CANVAS, (0, 0, 0, 0))
    f, n = L[far], L[near]
    fi, ni = image(f['rows'], dark=True), image(n['rows'])
    im.alpha_composite(fi, (FAR_HIP[0] - f['ax'] + far_dx, FAR_HIP[1] - f['ay']))
    im.alpha_composite(image(rows[27:31]), (0, 27))
    im.alpha_composite(ni, (NEAR_HIP[0] - n['ax'] + near_dx, NEAR_HIP[1] - n['ay']))
    bottom = max(FAR_HIP[1] - f['ay'] + fi.height, NEAR_HIP[1] - n['ay'] + ni.height)
    ground = (GROUND_X, bottom + lift)
    return im, ground, (HIP[0] - ground[0], HIP[1] - ground[1])


def idle_lower(k=0):
    """standing: the legs as drawn on the body; breathing sinks the hips a pixel (k 0..2)"""
    rows = body_rows()
    im = Image.new('RGBA', CANVAS, (0, 0, 0, 0))
    legs_im = image(rows[29:])
    hips = image(rows[27:31])
    sink = (0, 0, 1)[k]
    im.alpha_composite(legs_im, (0, 29))
    if sink:
        # the hips come down over the tops of the thighs
        im.alpha_composite(hips, (0, 27 + sink))
    else:
        im.alpha_composite(hips, (0, 27))
    ground = (GROUND_X, len(rows))
    return im, ground, (HIP[0] - ground[0], HIP[1] + sink - ground[1])


POSE_MZ = {'knife0': (12, -8), 'knife1': (20, -9), 'knife2': (14, 4), 'throw0': (-10, -17), 'throw1': (12, -10),
           'rest': (2, 4), 'tap': (11, -17), 'turn': (11, -10)}


def upper_pose(arm, look='', nudge=False):
    """the upper half with one of the other arms (knife, throw, rest, tap, turn)"""
    rows = body_rows(look=look)
    im = Image.new('RGBA', CANVAS, (0, 0, 0, 0))
    im.alpha_composite(image(rows[:27]))
    a = image(rows_of(os.path.join(NAI, 'arm_%s.txt' % arm)))
    im.alpha_composite(_shift(a, 0, -1) if nudge else a)
    return im, HIP, POSE_MZ.get(arm, (10, -6))


def icon():
    """the head for the lives counter (24×24, the face in the middle)"""
    rows = body_rows(look='grin')
    im = image(rows[:16])
    return im.crop((9, 0, 33, 16)).resize((24, 16), Image.NEAREST) if False else im.crop((8, 0, 32, 17))


RUN = [('L%d' % i, 'L%d' % ((i + 4) % 8)) for i in range(8)]


def whole(near, far, weapon='pistol', aim='f', deg=0, lift=0, blink=False):
    """the whole figure in one image (for poses the game shows as one frame), turned by deg about the middle;
    returns (image, ground point)"""
    lo, ground, hip = lower(near, far)
    up, uhip, _ = upper(weapon, aim, blink=blink)
    im = Image.new('RGBA', CANVAS, (0, 0, 0, 0))
    im.alpha_composite(lo)
    im.alpha_composite(up)
    if deg:
        mid = (GROUND_X, ground[1] - 20)
        im2, na = turn(im, deg, mid)
        return im2, (na[0], na[1] + 20)
    return im, ground
