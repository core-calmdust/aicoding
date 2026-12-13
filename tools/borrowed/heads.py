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

BASE = [
    # 0         1
    # 0123456789012345678
    "..........OOOO.....",   # 0
    ".......OOO4445OO...",   # 1
    "....OOO445535443O..",   # 2
    "OO3344455354443332O",   # 3
    ".O2344453443333321O",   # 4
    "..O234444333322211O",   # 5
    "OO212333323222111O.",   # 6
    ".O11122232kddd21O..",   # 7  forehead under the bangs
    "..OO1112kcdddd21O..",   # 8
    "OO21111kcdddcc1Ok..",   # 9
    ".OOO11kbkHHHGgGGk..",   # 10 ear, the shades: arm to the ear, lens, glint
    "....O1kakcdcGGGGk..",   # 11 lens
    ".....Okkbcccccccbdk",   # 12 nose
    "......kbcbccscbbbk.",   # 13 scar
    "......kabbbccsbmmk.",   # 14 mouth
    "......kaabbbabbbk..",   # 15 stubble
    ".......kaababbbak..",   # 16 square chin
    "........kkaaaaakk..",   # 17
    "..........kkkkk....",   # 18
]
NX, NY = 10, 18

VAR = {
    'base': {},
    'blink': {},
    'grit': {14: "......kabbbcsttmk.."},
    'hurt': {10: ".OOO11kbkcdccOO2k..", 11: "....O1kakcGGGGgGk..", 14: "......kabbbcmttmk..", 15: "......kaabbbmmmbk.."},
    'up': {},
    'smirk': {14: "......kabbbccsbbmk."},
    'dead': {10: ".OOO11kbkcdccOO2k..", 11: "....O1kakcdccpakk..", 14: "......kabbbccsbmbk."},
    'bare': {10: ".OOO11kbkcdccOO2k..", 11: "....O1kakcdccpbk..."},
}


def rows(var='base'):
    r = list(BASE)
    for k, v in VAR.get(var, {}).items():
        r[k] = v
    return r


def stamp(S, x, y, var='base', group=None):
    """paste the head with its neck point at (x, y)"""
    return S.stamp(int(round(x - NX)), int(round(y - NY)), rows(var), dict(PAL), group=group)
