"""HANDS UP! — Nico's head, drawn by hand pixel by pixel (the face is what the eye reads first, so it is not built
from shapes). Facing right. Each variant is rows of characters; KEY gives the colours.
The neck joint is at (NX, NY) of the drawing: the rig puts that point on the top of the torso."""

KEY = {
    'o': '#2a1426',  # outline
    'Y': '#ffe08a', 'y': '#e8b03c', 'u': '#b27422', 'U': '#7a4416',     # newsboy cap: light, base, dark, deep
    'H': '#d0606a', 'h': '#a23a48', 'd': '#6e2236', 'D': '#46142a',     # hair (a dark rose red)
    'S': '#ffe6cc', 's': '#f6c4a0', 'k': '#dc9478', 'K': '#b06a5a',     # skin
    'e': '#1e1236', 'i': '#3a72d8', 'j': '#8ac4ff', 'w': '#ffffff',     # eye: lash, iris, iris light, catchlight
    'm': '#8a2436', 'M': '#e86a7a', 'p': '#ff9a9a',                     # mouth, tongue, blush
    'g': '#3d2a1a',  # brow
}
NX, NY = 10, 17   # where the neck meets the head (in drawing coordinates)

BASE = [
    ".....oooooo........",
    "...ooYYYYYyoo......",
    "..oYYYyyyyyyyoo....",
    ".oYyyyyyyyyyyyuo...",
    ".oyyyyyyyyyyyuuuo..",
    "oyuuuuuuuuuuuuUUooo",
    "odUUUUUUUUUUUUoYYyo",
    "odhhhHHhhhhhhhhoooo",
    "odhhHHhhhhhhhhhso..",
    "odhhhhhhhhshhhsso..",
    "oddhhhhhssssgggso..",
    "oDdhhhhskssseeeSo..",
    "oDdhhhhKksssewiso..",
    ".oDdhhhkkssseijso..",
    ".oDdhhkksspssssko..",
    "..oDdhkkksssssmo...",
    "...oDdokkksssso....",
    "....oo..okkooo.....",
]


def variant(name):
    rows = [list(r.ljust(19, '.')) for r in BASE]
    def put(x, y, ch):
        rows[y][x] = ch
    if name == 'blink':
        for x in (12, 13, 14):
            put(x, 11, 's'); put(x, 12, 'e' if x < 14 else 's'); put(x, 13, 's')
        put(14, 12, 'e')
    elif name == 'shout':   # mouth wide open (snatch, hurt)
        put(13, 15, 'm'); put(14, 15, 'm'); put(15, 15, 'o'); put(13, 16, 'm'); put(14, 16, 'M'); put(15, 16, 'o')
        put(12, 10, 's'); put(13, 10, 'g'); put(14, 10, 'g'); put(15, 10, 'g')
    elif name == 'grin':    # the cheeky smile when she steals something
        put(13, 15, 'm'); put(14, 15, 's'); put(15, 14, 'm')
        for x in (12, 13, 14):
            put(x, 11, 's'); put(x, 13, 's')
        put(12, 12, 'e'); put(13, 11, 'e'); put(14, 12, 'e')
    elif name == 'hurt':
        for (x, y, ch) in ((12, 11, 'e'), (13, 11, 's'), (14, 11, 's'), (12, 12, 's'), (13, 12, 'e'), (14, 12, 's'),
                           (12, 13, 'e'), (13, 13, 's'), (14, 13, 's'), (13, 15, 'm'), (14, 15, 'm'), (14, 16, 'm')):
            put(x, y, ch)
    elif name == 'up':      # looking up (aiming up)
        put(13, 11, 'w'); put(14, 11, 'i'); put(13, 12, 'i'); put(14, 12, 'j'); put(13, 13, 's'); put(12, 13, 'e'); put(14, 13, 's')
    return [''.join(r) for r in rows]


VARIANTS = ['base', 'blink', 'shout', 'grin', 'hurt', 'up']
HEADS = {v: (BASE if v == 'base' else variant(v)) for v in VARIANTS}
