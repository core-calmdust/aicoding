"""ZERO LINE — Naira's helmeted head, drawn by hand pixel by pixel (the face is what the eye reads first, so it is not
built from shapes). A glass dome over a big-headed face: the arcade run-and-gun proportions (about 2.5 heads tall).
Facing right. Each variant is rows of characters; KEY gives the colours. The neck joint is at (NX, NY): the rig puts
that point on the top of the torso (the collar ring is part of the head drawing)."""

KEY = {
    'o': '#10121e',                                                      # outline
    'r': '#4a6a8c', 'R': '#9cc8e8', 'W': '#f4fcff', 'V': '#cfeaf8',      # dome rim, rim light, glint, glint 2
    'n': '#1a2236', 'N': '#2a3a58', 'b': '#3c5478',                      # inside the dome (padding), its reflection
    'Y': '#fff4c8', 'H': '#f0cc60', 'h': '#b88a2c', 'd': '#6e4c14',      # hair (platinum blonde): shine, light, base, deep
    'S': '#f0b888', 's': '#cc8452', 'k': '#94522e', 'K': '#5a2a18',      # skin: light, base, shade, deep (brow line)
    'w': '#ffffff', 'e': '#14080e', 'i': '#6a3418', 'l': '#c88a5c',      # eye white, pupil/lash, iris, lid
    'm': '#5a1820', 'M': '#c0505a', 't': '#fff0e0',                      # mouth, inside, teeth
    'c': '#ff8a1e', 'C': '#ffe080', 'g': '#c05a10', 'f': '#3a1a08',      # goggles on the forehead: lens, glint, lens shade, frame/strap
    'A': '#f4f2ee', 'a': '#c2c0cc', 'z': '#7a7890', 'Z': '#4a4860',      # collar ring metal
    'x': '#3ce0ff',                                                      # suit light (cyan)
}
NX, NY = 10, 20   # the neck point (bottom middle of the collar ring)

BASE = [
    ".......ooooooo.......",
    ".....oorrrrrrroo.....",
    "....orWWnnnnnNNro....",
    "...orWVnhHHHHhnNNro..",
    "..orWVhHdYYYdHHhnNro.",
    "..orVhHHYYHHdHffffnRo",
    ".orhHdYHHHdHffcCCcfRo",
    ".ornhHffffffffgccgfRo",
    ".ornhHdhhhHdHhhKKSnRo",
    ".ornhhhhhhHhhHseSSnRo",
    ".ornhhhdkKksssSeSSSRo",
    ".ornhhhdkkksssssSSSRo",
    ".ornnhhdhkkssssssknRo",
    ".ornndhhdkksssssmsnRo",
    "..orndhhhkkksssssSnRo",
    "..ornnddhKkkkkkssnRo.",
    "...ornnnnKKkkkkknRo..",
    "...ooAAAAAAAAAAAAAoo.",
    "..oAAaaaaaxaaaaaaaaZo",
    "..ozzzzzzzzzzzzzzzZZo",
    "...ooooooooooooooooo.",
]


def variant(name):
    """Arcade run-and-gun faces: the eye is one dark dot (2px tall), never a drawn eye with a white. Expression is the
    brow, the mouth and the shape of the eye mark. Eye at (15, 9..10), brow (15..16, 8), mouth (16..17, 13)."""
    rows = [list(r.ljust(21, '.')) for r in BASE]

    def put(x, y, ch):
        rows[y][x] = ch

    def puts(pts, ch):
        for x, y in pts:
            put(x, y, ch)

    if name == 'blink':
        put(15, 9, 'S'); puts([(14, 10), (15, 10)], 'K'); put(14, 10, 's')
    elif name == 'shout':        # brows knitted, mouth wide (effort, the flip yell)
        put(15, 8, 'S'); puts([(15, 9), (16, 9)], 'K'); put(15, 10, 'e'); put(16, 10, 'S')
        puts([(16, 13), (16, 14)], 'm'); puts([(17, 13), (17, 14)], 'M'); put(16, 12, 'm')
    elif name == 'grin':         # the cocky smile: eye narrowed to a line, corner of the mouth up
        put(15, 9, 'S'); puts([(15, 10), (16, 10)], 'e')
        put(16, 13, 's'); put(17, 13, 'm'); put(16, 12, 'm'); put(17, 12, 'k')
    elif name == 'hurt':         # eye screwed shut (a chevron), teeth bared
        puts([(15, 9), (15, 10)], 'S'); put(14, 9, 'e'); put(15, 10, 'e'); put(14, 11, 'e')
        puts([(16, 13), (17, 13)], 't'); put(16, 14, 'm')
    elif name == 'up':           # looking up: the dot rises under the brow
        put(15, 10, 'S'); put(16, 9, 'e')
    elif name == 'down':         # looking down
        put(15, 9, 'S'); put(15, 11, 'e')
    return [''.join(r) for r in rows]


VARIANTS = ['base', 'blink', 'shout', 'grin', 'hurt', 'up', 'down']
HEADS = {v: (BASE if v == 'base' else variant(v)) for v in VARIANTS}


if __name__ == '__main__':
    import sys
    from PIL import Image
    from pix import hx
    ims = []
    for v in VARIANTS:
        im = Image.new('RGBA', (21, 21), (40, 40, 60, 255))
        for y, row in enumerate(HEADS[v]):
            for x, ch in enumerate(row):
                if ch in KEY:
                    im.putpixel((x, y), hx(KEY[ch]))
        ims.append(im)
    out = Image.new('RGBA', (23 * len(ims), 21), (40, 40, 60, 255))
    for i, im in enumerate(ims):
        out.paste(im, (i * 23, 0))
    out.resize((out.width * 8, out.height * 8), Image.NEAREST).save(sys.argv[1] if len(sys.argv) > 1 else '/tmp/heads.png')
