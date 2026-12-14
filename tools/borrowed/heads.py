import math
"""BORROWED TIME — Rook's head, drawn one pixel at a time (claude/bitbox-rungun-style.md §7: small, eye-catching
parts are hand-drawn). Facing right, light from the upper left. NX, NY: the neck point under the jaw.
Variants are the base drawing with a few rows replaced (eyes, mouth)."""

PAL = {
    'O': '#262840',   # hair outline
    '1': '#6e7496', '2': '#9ca2c0', '3': '#c8cde2', '4': '#eceef8', '5': '#ffffff',
    'k': '#3e1a16',   # skin outline
    'a': '#9a5240', 'b': '#c47658', 'c': '#e6a47e', 'd': '#f8c8a2',
    'e': '#f4f2f6', 'i': '#5ef2ff', 'p': '#16303e',
    'm': '#5e2420',   # mouth
    't': '#f0ece0',   # teeth
    'G': '#16141e', 'H': '#34324a', 'g': '#7ae8ff',   # the shades: black lenses, a cold glint
}

# v3 (こあ2 2026-12-13 "髪型のハネ感を強調してキャラクター的な感じを強めたい"): the white hair is a swept-back
# shock of spikes — three tall ones raked back off the crown, two flicking out behind, a cowlick springing up off
# the fringe in front — so the silhouette alone says "Rook". Face rows unchanged (two columns added on the left).
HAIR = [
    "..OO..........O......",   # 0  spike tips
    "...O4O.......O4O..OO.",   # 1
    "....O44OO...O45O.O4O.",   # 2  the cowlick springs up off the fringe (right)
    "OO...O4454OO4554O45O.",   # 3
    ".O44OO44554455544543O",   # 4  a flick out behind (left)
    "..O3444455354443332O.",   # 5
    "OO3O2344443333222111O",   # 6
    ".OO22212333323222111O",   # 7  and one behind the ear
]
# v4 (こあ2 2026-12-14 "頬の傷がドットだとちょっと細かすぎてわかりにくいので、表情作るのに専念してほしい・サングラスをもう
#少し大きく描いて良い"): no scar; the shades are a big black wraparound — a bar under the fringe, a lens 5 wide and
# 3 tall that juts past the brow and sits on the bridge, one cold glint at the front — and the pixels go to the
# mouth and jaw, which carry the expression (flat line, clenched teeth, a yell, a grimace, a crooked smirk).
FACE = [
    "...O11122232kddd21O..",   # 8  forehead under the bangs
    "..OO21111kcddHHH1Ok..",   # 9  the shades' top bar under the fringe
    "...OOO11kbkHHGGGgGk..",   # 10 ear, arm, the lens jutting past the brow, the glint at the front
    "......O1kakcHGGgGGk..",   # 11
    ".......OkkbccGGGccbdk",   # 12 the lens sits on the bridge, the nose under it
    "........kbbcccccccbk.",   # 13 cheek
    "........kabbbccmmmbk.",   # 14 the mouth: a hard, flat line
    ".........kaababbbak..",   # 15 stubble, square chin
    "..........kkaaaaakk..",   # 16
    "............kkkkk....",   # 17
]
BASE = HAIR + FACE
NX, NY = 12, len(BASE) - 1

_NOSHADES = {9: "..OO21111kcdddcc1Ok..", 12: ".......Okkbcccccccbdk"}
VAR = {
    'base': {},
    # the glint slides across the lens (the shades hide the eyes, so this is his blink)
    'blink': {10: "...OOO11kbkHHGGgGGk..", 11: "......O1kakcHGgGGGk.."},
    # jaw set, teeth clenched, a crease of strain in the cheek (firing, the last seconds)
    'grit': {13: "........kbbccccbccbk.", 14: "........kabbbcmtttmk.", 15: ".........kaabmmmmak.."},
    # the yell: the mouth thrown open, the lower teeth showing
    'shout': {13: "........kbbcccbmmmk..", 14: "........kabbbmmmmmk..", 15: ".........kaabmttmk...", 16: "..........kkaaaaak..."},
    # hit: the shades knocked up crooked off the nose, the eye under them squeezed shut, a grimace
    'hurt': {9: "..OO21111kcdHHGGGg...", 10: "...OOO11kbkHGGGG.....", 11: "......O1kakcdkkkcck..",
             12: ".......Okkbcccccccbdk", 14: "........kabbcmttmmk..", 15: ".........kaabmmmak..."},
    'up': {},
    # one corner hooked up, the cheek lifting with it
    'smirk': {13: "........kbbcccccbcmk.", 14: "........kabbbcmmmmbk.", 15: ".........kaababbbak.."},
    # the shades gone, the eye shut, the jaw slack
    'dead': {**_NOSHADES, 10: "...OOO11kbkcdcmmmdk..", 11: "......O1kakcdckkkbk..",
                               14: "........kabbbccmmbk..", 15: ".........kaabmmbak..."},
    # the shades off: a heavy brow, a narrow pale eye
    'bare': {**_NOSHADES, 10: "...OOO11kbkcdmmmmdk..", 11: "......O1kakcdcepbck..", 12: ".......Okkbccccpccbdk"},
}


# the hair moving (こあ2 2026-12-14 "歩くときに髪や服が動くように"→"もっと髪が動く感じがいい"): the top TOP rows (the
# spikes) are their own layer (r.hr.*), swung by a spring in the game. s: the spikes raked back (+) or thrown forward
# (-) at the tips, v: lifted (+, falling) or pressed down (-, rising), f: a flutter of the two top rows in the wind.
TOP = 6
PAD_X, PAD_Y = 8, 5
HAIR_S, HAIR_V, HAIR_F = range(-2, 5), range(-2, 4), range(2)   # v -2..3 (こあ2 12-14「上下にもダイナミックに」)


def rows(var='base', top=True):
    r = list(BASE)
    if not top:
        for k in range(TOP):
            r[k] = '.' * len(r[k])
    for k, v in VAR.get(var, {}).items():
        r[k] = v
    return r


HAIR_CH = set('O12345')
HAIR_ROWS = 13          # the hair reaches down to here (the sideburn and the dark line behind the ear)
ROOT = (11.5, 9.5)      # the crown of the scalp: the hair swings about it


def hair_rows(s=0, v=0, f=0):
    """the whole head of hair (spikes, the flicks behind, the fringe, the hair over the ear), displaced as one mass:
    nothing moves at the scalp, the further a lock is from the crown the further it swings (raked back by s, lifted
    by v, rippled by f). Sampled backwards so nothing tears. (こあ2 12-14「頭の上方しか揺れてないように見える」)"""
    W = len(BASE[0]) + PAD_X * 2
    Hh = HAIR_ROWS + PAD_Y * 2
    out = [['.'] * W for _ in range(Hh)]

    def src(x, y):
        if 0 <= y < HAIR_ROWS and 0 <= x < len(BASE[y]):
            ch = BASE[y][x]
            return ch if ch in HAIR_CH else None
        return None

    def disp(x, y):
        d = math.hypot(x - ROOT[0], (y - ROOT[1]) * 1.15)
        w = max(0.0, min(1.0, (d - 2.0) / 8.5)) ** 1.25
        if x > 14.5 and y > 6:
            w *= 0.55                      # the fringe is short: it moves, but less
        press = -v * 0.6 if v < 0 else -v * 0.25
        dx = -(s + press) * w + (math.sin(y * 1.4 + x * 0.3) * 0.9 * w if f else 0.0)
        dy = -(v if v > 0 else v * 0.7) * w
        return dx, dy
    for ty in range(Hh):
        for tx in range(W):
            x, y = tx - PAD_X, ty - PAD_Y
            dx, dy = disp(x, y)
            for _ in range(2):             # invert the field by fixed-point iteration
                dx, dy = disp(x - dx, y - dy)
            ch = src(int(round(x - dx)), int(round(y - dy)))
            if ch:
                out[ty][tx] = ch
    return [''.join(r) for r in out]


def head_mask_rows():
    """where the head drawing has pixels (for keeping the hair layer's own outline off the face)"""
    return [''.join('x' if c != '.' else '.' for c in r) for r in BASE]


def stamp(S, x, y, var='base', group=None, top=True):
    """paste the head with its neck point at (x, y); top=False leaves the spikes to the hair layer.
    Returns the top-left corner of the drawing."""
    X, Y = int(round(x - NX)), int(round(y - NY))
    S.stamp(X, Y, rows(var, top), dict(PAL), group=group)
    return X, Y
