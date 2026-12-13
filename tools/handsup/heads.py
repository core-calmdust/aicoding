"""HANDS UP! — Nico's head, drawn by hand pixel by pixel (the face is what the eye reads first, so it is not built
from shapes). Facing right. Each variant is rows of characters; KEY gives the colours.
The neck joint is at (NX, NY) of the drawing: the rig puts that point on the top of the torso."""

KEY = {
    'o': '#160a12',  # outline (near-black, claude/bitbox-rungun-style.md)
    'Y': '#ffe08a', 'y': '#e8b03c', 'u': '#b27422', 'U': '#7a4416',     # newsboy cap: light, base, dark, deep
    'H': '#d0606a', 'h': '#a23a48', 'd': '#6e2236', 'D': '#46142a',     # hair (a dark rose red)
    'S': '#ffe6cc', 's': '#f6c4a0', 'k': '#dc9478', 'K': '#b06a5a',     # skin
    'e': '#1e1236', 'w': '#ffffff',                                     # eye: one dark dash (the run-and-gun face), white
    'q': '#6a4a2a', 'l': '#58c8d8',                                     # flying goggles pushed up on the cap: frame, lens
    'm': '#8a2436', 'M': '#e86a7a', 'p': '#ff9a9a',                     # mouth, tongue, blush
    'g': '#3d2a1a',  # brow
    'L': '#fffaf0',  # the white glint on the cheekbone
}
NX, NY = 10, 17   # where the neck meets the head (in drawing coordinates)

BASE = [
    ".....oooooo........",
    "...ooYYYYYyoo......",
    "..oYYYyyyyyyyoo....",
    ".oYyyyyyyqqqqqquo..",
    ".oyyyyyyqlwqlwqUuo.",
    "oyuuuuuuqllqllquUoo",
    "odUUUUUUUqqqqUoYYyo",
    "odhhhHHhhhhhhhhoooo",
    "odhhHHhhhhhhhhhKo..",
    "odhhhhhhhhshhKKso..",
    "oddhhhhhssskgggso..",
    "oDdhhhhskkssseLSo..",
    "oDdhhhhKksssesssSo.",
    ".oDdhhhkkskwwssKo..",
    ".oDdhhkkkssssssko..",
    "..oDdhkkksssKKso...",
    "...oDdokkksssso....",
    "....oo..okkooo.....",
]


def variant(name):
    """the face follows claude/bitbox-rungun-style.md: the eye is a plain dark dash under the brow and the cap's
    shadow; who she is comes from the cap, the goggles and the plaster on her cheek, not from the eyes"""
    rows = [list(r.ljust(19, '.')) for r in BASE]
    def put(x, y, ch):
        rows[y][x] = ch
    if name == 'blink':
        put(13, 11, 's'); put(12, 12, 'e'); put(13, 12, 'e')
    elif name == 'shout':   # mouth wide open (snatch, hurt), brows up
        put(13, 15, 'm'); put(14, 15, 'm'); put(15, 15, 'o'); put(13, 16, 'm'); put(14, 16, 'M'); put(15, 16, 'o')
        put(12, 10, 's'); put(13, 10, 'g'); put(14, 10, 'g'); put(15, 10, 'g'); put(12, 9, 'g')
    elif name == 'grin':    # the cheeky smile when she steals something: eye squeezed to a line, a lopsided mouth
        put(13, 11, 's'); put(12, 12, 'e'); put(13, 12, 'e'); put(14, 12, 's')
        put(12, 15, 's'); put(13, 15, 'K'); put(14, 14, 'K')
    elif name == 'hurt':    # eye screwed shut, mouth pulled
        put(13, 11, 'e'); put(12, 12, 'e'); put(13, 12, 's'); put(13, 13, 'e')
        put(12, 15, 'K'); put(13, 15, 'K'); put(14, 15, 'K')
    elif name == 'up':      # looking up (aiming up): the dash rises into the brow
        put(13, 10, 'e'); put(13, 11, 'e'); put(13, 12, 's')
    return [''.join(r) for r in rows]


VARIANTS = ['base', 'blink', 'shout', 'grin', 'hurt', 'up']
HEADS = {v: (BASE if v == 'base' else variant(v)) for v in VARIANTS}
