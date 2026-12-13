"""BORROWED TIME — Rook's head, drawn one pixel at a time (claude/bitbox-rungun-style.md §7: small, eye-catching
parts are hand-drawn). Facing right, light from the upper left. NX, NY: the neck point under the jaw.
Variants are the base drawing with a few rows replaced (eyes, mouth)."""

PAL = {
    'O': '#262840',   # hair outline
    '1': '#6e7496', '2': '#9ca2c0', '3': '#c8cde2', '4': '#eceef8', '5': '#ffffff',
    'k': '#3e1a16',   # skin outline
    'a': '#9a5240', 'b': '#c47658', 'c': '#e6a47e', 'd': '#f8c8a2',
    'e': '#f4f2f6', 'i': '#5ef2ff', 'p': '#16303e',
    's': '#a8424e',   # scar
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
FACE = [
    ".O11122232kddd21O..",   # forehead under the bangs
    "OO21111kcdddcc1Ok..",
    ".OOO11kbkHHHGgGGk..",   # ear, the shades: arm to the ear, lens, glint
    "....O1kakcdcGGGGk..",   # lens
    ".....Okkbcccccccbdk",   # nose
    "......kbcbccscbbbk.",   # scar
    "......kabbbccsbmmk.",   # mouth
    ".......kaababbbak..",   # stubble, square chin
    "........kkaaaaakk..",
    "..........kkkkk....",
]
BASE = HAIR + ['..' + r for r in FACE]
NX, NY = 12, len(BASE) - 1
_F = len(HAIR) - 6           # the face rows sit this many rows lower than in v2

_V2 = {
    'base': {},
    'blink': {},
    'grit': {12: "......kabbbcsttmk.."},
    'hurt': {8: ".OOO11kbkcdccOO2k..", 9: "....O1kakcGGGGgGk..", 12: "......kabbbcmttmk..", 13: ".......kaabbmmmak.."},
    'up': {},
    'smirk': {12: "......kabbbccsbbmk."},
    'dead': {8: ".OOO11kbkcdccOO2k..", 9: "....O1kakcdccpakk..", 12: "......kabbbccsbmbk."},
    'bare': {8: ".OOO11kbkcdccOO2k..", 9: "....O1kakcdccpbk..."},
}
VAR = {k: {r + _F: '..' + v for r, v in d.items()} for k, d in _V2.items()}


def rows(var='base'):
    r = list(BASE)
    for k, v in VAR.get(var, {}).items():
        r[k] = v
    return r


def stamp(S, x, y, var='base', group=None):
    """paste the head with its neck point at (x, y)"""
    return S.stamp(int(round(x - NX)), int(round(y - NY)), rows(var), dict(PAL), group=group)
