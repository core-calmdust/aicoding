"""ZERO LINE v3 — heads, drawn one pixel at a time (facing right, light from the upper left)."""
PAL = {
    'O': '#2e1a12', '1': '#7a4a1c', '2': '#b07a26', '3': '#dca83e', '4': '#f4d06a', '5': '#fff2b4',   # hair
    'k': '#42181a', 'a': '#a25442', 'b': '#c87a5a', 'c': '#e8a682', 'd': '#fbd0aa',                  # skin
    'G': '#1c1c26', 'H': '#4a4e60', 'h': '#8a90a4', 'o': '#b8440e', 'l': '#f0841e', 'L': '#ffd070', 'W': '#fff6d8',  # goggles
    'i': '#6ef0ff', 'I': '#e8ffff', 's': '#b8606a', 'j': '#22b4dc',
    'p': '#18121c', 'm': '#6e2422', 'r': '#d83a26', 't': '#f4efe6',
    # trooper: helmet (ochre steel), strap, visor
    'Q': '#14160e', 'u': '#3a4420', 'v': '#56642c', 'w': '#78883a', 'x': '#a0b050', 'y': '#d2dc86',
    'R': '#7a1c1a', 'S': '#c23428', 'T': '#f06a4a',
    'n': '#3a3430', 'N': '#6a625a',
}

NAIRA = [
    # 01234567890123456789
    ".........OO.........",   # 0
    ".....OO.O45OOOO.....",   # 1
    "....O44OO4555444O...",   # 2
    ".OOO3445544554443O..",   # 3
    ".O433444GGHHHHHHHO..",   # 4  goggle strap and frame
    ".OO2334GGHolLWloHO..",   # 5  lens
    "..O2233G3HHHHHHHHO..",   # 6
    ".OO1223443kcddddk...",   # 7  forehead
    "..O1223kkcdkkkddk...",   # 8  brow
    ".OO1223kbcddpddcdk..",   # 9  eye
    "...O122kabccdddcddk.",   # 10 nose
    "...O12Okabccccdckk..",   # 11
    "....OO.kabbcmmck....",   # 12 mouth
    ".......kaabbcck.....",   # 13 chin
    "........kkaakk......",   # 14
    "..........kk........",   # 15
]
NAIRA_N = (10, 15)
NAIRA_VAR = {
    'base': {},
    'blink': {9: ".OO1223kbcdkkkdcdk.."},
    'grit': {12: "....OO.kabbmttmk...."},
    'hurt': {9: ".OO1223kbckdkddcdk..", 12: "....OO.kabmttmck....", 13: ".......kaabmmck....."},
}

TROOP = [
    # 0123456789012345678
    "......QQQQQQQ......",   # 0
    "....QQxxyyxxwQQ....",   # 1
    "...QwxxyyxxwwwvQ...",   # 2
    "..QwwxxxxwwwwvvuQ..",   # 3
    "..QSSTTSSSSSSRRRQ..",   # 4  red band
    ".QvwwwwwwwwvvvvuuQ.",   # 5
    ".QvvwwwwwvvvvuuuuQQ",   # 6  brim
    ".QQQQQQQQQQQQQQQQQQ",   # 7
    "..Qnkaabcpccdck....",   # 8  eyes in the shade of the brim
    "..QnkabbccccddddkK.",   # 9  big nose
    "...Nkabbcccbcdddk..",   # 10
    "...Nnkabbmmmmbkk...",   # 11 mouth
    "....nkaabbbbbk.....",   # 12
    ".....kkaaabkk......",   # 13
    ".......kkkk........",   # 14
]
TROOP_N = (8, 14)
TROOP_VAR = {'base': {}}
PAL['K'] = PAL['k']


def rows(base, var_map, var='base'):
    r = list(base)
    for k, v in var_map.get(var, {}).items():
        r[k] = v
    return r

# the face for the TITAN suit (こあ2 2026-12-13 "顔をもっとカッコよく特徴的に"): hair swept back in hard spikes, a forelock over
# the brow, a lit targeting monocle on the eye (the accessory carries the character), an ear piece, a scar, a smirk
ACE = [
    # 01234567890123456789
    ".....O....OO...O....",   # 0
    "....O4O..O45O.O5O...",   # 1
    "...O345OO4554O45O...",   # 2
    "..O33445545554454O..",   # 3
    ".O3344554455444433O.",   # 4
    "O43334444333kkk221O.",   # 5  forelock
    ".OO2233kkkcddddkk1O.",   # 6  forehead
    "..O223kkcddHHHHHk...",   # 7  monocle frame
    ".O3322kbcdHiIIiHk...",   # 8  lens
    "..OO2GkbccHjiiHddk..",   # 9  ear piece, nose
    "...OGGkabccHHHdddk..",   # 10
    "....O.kabbccadddkk..",   # 11 scar
    "......kabbccabbmk...",   # 12 smirk
    "......kaabbcccck....",   # 13
    ".......kkaaaakk.....",   # 14
    ".........kkkk.......",   # 15
]
ACE_N = (10, 15)
ACE_VAR = {
    'base': {},
    'blink': {8: ".O3322kbcdHjjjjHk..."},
    'grit': {12: "......kabbcmtttmk..."},
    'hurt': {8: ".O3322kbcdHIIIIHk...", 12: "......kabbcmtttmk...", 13: "......kaabbmmmck...."},
}
for _r in ACE:
    assert len(_r) == 20, _r
