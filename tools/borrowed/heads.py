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
#少し大きく描いて良い"): no scar; the shades are a big black wraparound — a bar under the fringe, a lens 7 wide and
# 3 tall that juts past the brow and sits on the bridge, one cold glint at the front — and the pixels go to the
# mouth and jaw, which carry the expression (flat line, clenched teeth, a yell, a grimace, a crooked smirk).
FACE = [
    "...O11122232kddd21O..",   # 8  forehead under the bangs
    "..OO21111kcddHHHH1Ok.",   # 9  the shades' top bar under the fringe
    "...OOO11kbkHHGGGGGgg.",   # 10 ear, arm, the lens jutting past the brow, the glint at the front
    "......O1kakcHGGGGgGG.",   # 11
    ".......OkkbcHGGGGGbdk",   # 12 the lens sits on the bridge, the nose under it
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
    'blink': {10: "...OOO11kbkHHGGGGgGG.", 11: "......O1kakcHGGGgGGG."},
    # jaw set, teeth clenched, a crease of strain in the cheek (firing, the last seconds)
    'grit': {13: "........kbbccccbccbk.", 14: "........kabbbcmtttmk.", 15: ".........kaabmmmmak.."},
    # the yell: the mouth thrown open, the lower teeth showing
    'shout': {13: "........kbbcccbmmmk..", 14: "........kabbbmmmmmk..", 15: ".........kaabmttmk...", 16: "..........kkaaaaak..."},
    # hit: the shades knocked up crooked off the nose, the eye under them squeezed shut, a grimace
    'hurt': {9: "..OO21111kcdHHGGGGgg.", 10: "...OOO11kbkHGGGGGG...", 11: "......O1kakcdkkkcck..",
             12: ".......Okkbcccccccbdk", 14: "........kabbcmttmmk..", 15: ".........kaabmmmak..."},
    'up': {},
    # one corner hooked up, the cheek lifting with it
    'smirk': {13: "........kbbcccccbcmk.", 14: "........kabbbcmmmmbk.", 15: ".........kaababbbak.."},
    # the shades gone, the eye shut, the jaw slack
    'dead': {**_NOSHADES, 10: "...OOO11kbkcdcmmmdk..", 11: "......O1kakcdckkkbk..",
                               14: "........kabbbccmmbk..", 15: ".........kaabmmbak..."},
    # the shades off: a heavy brow, a narrow pale eye
    'bare': {**_NOSHADES, 10: "...OOO11kbkcdmmmmdk..", 11: "......O1kakcdcepbck.."},
}


def _rake(row, n):
    return row[n:] + '.' * n


# the hair moving (こあ2 2026-12-14 "歩くときに髪や服が動くようになるとより良い"): 0 at rest, 1 the spikes raked back a
# pixel by the run's wind (and the breath when standing), 2 thrown back further at the top of the stride
HAIR_FR = {0: {}, 1: {0: 1, 1: 1, 2: 1, 3: 1}, 2: {0: 3, 1: 2, 2: 2, 3: 1, 4: 1}}


def rows(var='base', hair=0):
    r = list(BASE)
    for k, n in HAIR_FR.get(hair, {}).items():
        r[k] = _rake(r[k], n)
    for k, v in VAR.get(var, {}).items():
        r[k] = v
    return r


def stamp(S, x, y, var='base', group=None, hair=0):
    """paste the head with its neck point at (x, y)"""
    return S.stamp(int(round(x - NX)), int(round(y - NY)), rows(var, hair), dict(PAL), group=group)
