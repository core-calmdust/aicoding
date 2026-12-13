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
    # 16 rows (v2, 2026-12-13): the head is 39% of a 41px man, as the style doc §1 asks
    # 0         1
    # 0123456789012345678
    "..........OOOO.....",   # 0
    ".......OOO4445OO...",   # 1
    "....OOO445535443O..",   # 2
    "OO3344455354443332O",   # 3
    "..O234444333322211O",   # 4
    "OO212333323222111O.",   # 5
    ".O11122232kddd21O..",   # 6  forehead under the bangs
    "OO21111kcdddcc1Ok..",   # 7
    ".OOO11kbkHHHGgGGk..",   # 8  ear, the shades: arm to the ear, lens, glint
    "....O1kakcdcGGGGk..",   # 9  lens
    ".....Okkbcccccccbdk",   # 10 nose
    "......kbcbccscbbbk.",   # 11 scar
    "......kabbbccsbmmk.",   # 12 mouth
    ".......kaababbbak..",   # 13 stubble, square chin
    "........kkaaaaakk..",   # 14
    "..........kkkkk....",   # 15
]
NX, NY = 10, 15

VAR = {
    'base': {},
    'blink': {},
    'grit': {12: "......kabbbcsttmk.."},
    'hurt': {8: ".OOO11kbkcdccOO2k..", 9: "....O1kakcGGGGgGk..", 12: "......kabbbcmttmk..", 13: ".......kaabbmmmak.."},
    'up': {},
    'smirk': {12: "......kabbbccsbbmk."},
    'dead': {8: ".OOO11kbkcdccOO2k..", 9: "....O1kakcdccpakk..", 12: "......kabbbccsbmbk."},
    'bare': {8: ".OOO11kbkcdccOO2k..", 9: "....O1kakcdccpbk..."},
}


def rows(var='base'):
    r = list(BASE)
    for k, v in VAR.get(var, {}).items():
        r[k] = v
    return r


def stamp(S, x, y, var='base', group=None):
    """paste the head with its neck point at (x, y)"""
    return S.stamp(int(round(x - NX)), int(round(y - NY)), rows(var), dict(PAL), group=group)
