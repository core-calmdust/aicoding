"""ZERO LINE — the hijackers' and the crew's heads, drawn by hand (facing right). A goon of the Skyjack gang: a scuffed
olive helmet with a square visor pushed up, a big nose, stubble, a mouth that is mostly for screaming. The crewman:
a bald, bearded station engineer with a headset (he is the one you cut loose; he pays you with a supply pod)."""

GKEY = {
    'o': '#140e10',
    'G': '#a8b860', 'g': '#76843a', 'v': '#4a5626', 'V': '#2c3416',      # helmet olive: light, base, shade, deep
    'Y': '#ffe070', 'y': '#e0a020',                                      # helmet lamp
    'B': '#5a6a8a', 'b': '#2a344a', 'W': '#c8e0f0',                      # pushed-up visor, its glint
    'S': '#ffd0b0', 's': '#f0a888', 'k': '#c87a64', 'K': '#8a4a44',      # skin
    't': '#a88878',                                                      # stubble
    'w': '#ffffff', 'e': '#1a0a10', 'm': '#5a1218', 'M': '#d8505a', 'T': '#fff4e8',
    'h': '#3a2a20', 'K': '#5a2418',                                      # brow
    'x': '#ff3a3a',
}
GNX, GNY = 9, 18

GBASE = [
    "....ooooooooo......",
    "...oGGGGGGgggo.....",
    "..oGGgggggggvvo....",
    ".oGggggggggggvvo...",
    ".oggggggYyggggvo...",
    "oggggggoyyogggvvo..",
    "ogggBBBBBBBBBBBbo..",
    "ovgBWWBBBBBBBBbbo..",
    "ovvbbbbbbbbbbbbbo..",
    "ovvgssssssKKKsSo...",
    "oVvgkssssssseSSSo..",
    "oVvkkKKssssseSSSSo.",
    ".oVkkKtssssskkSSso.",
    ".oVkkttttsssKKtto..",
    "..oKkttttttssto....",
    "...oKKtttttkko.....",
    "....oooKkkooo......",
    ".......oKko........",
    ".......ooo.........",
]


def gvar(name):
    """Eyes are one dark dot (2px) under a heavy brow line: the arcade run-and-gun convention, nobody gets an
    individual eye. Only fright pops the eye open into a white ball. Eye (12, 10..11), brow (10..12, 9), mouth (12..13, 13).
    'shades': the visor pulled down into wraparound dark glasses (gang officers, the bruisers, the pilot)."""
    rows = [list(r.ljust(19, '.')) for r in GBASE]

    def put(x, y, ch):
        rows[y][x] = ch

    def puts(pts, ch):
        for x, y in pts:
            put(x, y, ch)
    if name == 'shout':      # the scream: eye popping out, jaw dropped
        puts([(10, 9), (11, 9)], 's'); put(12, 8, 'K'); put(11, 8, 'K')
        puts([(11, 10), (12, 10), (11, 11)], 'w'); put(12, 11, 'e')
        puts([(11, 13), (12, 13), (13, 13)], 'm'); puts([(10, 14), (11, 14), (12, 14)], 'M'); put(13, 14, 'm')
        puts([(11, 15), (12, 15)], 'm'); put(9, 14, 'm')
    elif name == 'alert':    # !? brows up, eye pops small, o mouth
        puts([(10, 9), (11, 9), (12, 9)], 's'); puts([(11, 8), (12, 8)], 'K')
        put(12, 10, 'w'); put(12, 11, 'e'); put(11, 10, 's')
        puts([(12, 13), (13, 13)], 't'); put(12, 13, 'm')
    elif name == 'hurt':     # eye screwed shut, tongue out
        puts([(12, 10), (12, 11)], 's'); put(11, 10, 'e'); put(12, 11, 'e'); put(11, 12, 'e')
        puts([(12, 13), (13, 13)], 'm'); put(12, 14, 'M'); put(13, 14, 'M')
    elif name == 'smug':     # idle: eye half shut, a lazy grin
        put(12, 10, 's'); puts([(12, 11), (13, 11)], 'e')
        puts([(12, 13), (13, 13)], 'T'); put(11, 13, 'm'); put(14, 12, 'm')
    elif name == 'sleep':    # dozing: the eye a shut line, the mouth hanging open a little
        puts([(12, 10), (12, 11)], 's'); puts([(11, 11), (12, 11)], 'K'); put(13, 13, 'm')
    elif name == 'yawn':     # a huge yawn: eye squeezed, mouth a tall O
        puts([(12, 10), (12, 11)], 's'); puts([(11, 10), (12, 11)], 'K')
        puts([(12, 13), (13, 13), (12, 14), (13, 14), (12, 15)], 'm'); put(13, 14, 'M')
    elif name in ('shades', 'shades_shout', 'shades_hurt'):
        put(12, 11, 's')
        for x in range(3, 16):
            for y in (6, 7, 8):
                if rows[y][x] in 'BWb':
                    rows[y][x] = 'g' if y < 8 else 'v'
        puts([(7, 9), (8, 9), (9, 9), (10, 9), (11, 9), (12, 9), (13, 9)], 'b'); put(14, 9, 'o')
        puts([(9, 10), (10, 10), (11, 10), (12, 10), (13, 10)], 'b'); put(8, 10, 'o'); put(14, 10, 'o')
        puts([(11, 9), (12, 9)], 'W'); put(13, 10, 'B')
        puts([(4, 9), (5, 9), (6, 9)], 'o')
        if name == 'shades_shout':
            puts([(11, 13), (12, 13), (13, 13)], 'm'); puts([(10, 14), (11, 14), (12, 14)], 'M'); put(13, 14, 'm'); puts([(11, 15), (12, 15)], 'm')
        elif name == 'shades_hurt':
            puts([(12, 13), (13, 13)], 'm'); put(12, 14, 'M')
        else:
            puts([(11, 13), (12, 13)], 'm'); put(13, 13, 't'); put(13, 12, 'o')   # cigarette stub in the corner
    return [''.join(r) for r in rows]


GVARS = ['base', 'shout', 'alert', 'hurt', 'smug', 'sleep', 'yawn', 'shades', 'shades_shout', 'shades_hurt']
GHEADS = {v: (GBASE if v == 'base' else gvar(v)) for v in GVARS}


# the crewman (the one you cut loose): bald, a bushy beard, a headset with a mic
CKEY = {
    'o': '#140e10',
    'S': '#ffd8b8', 's': '#f4b090', 'k': '#d08870', 'K': '#9a5848',
    'H': '#d8d0c8', 'h': '#a89c94', 'd': '#6a6058',                      # beard grey
    'P': '#fff4ec', 'K': '#6a3424',                                      # scalp shine, brow
    'w': '#ffffff', 'e': '#1a0a10', 'm': '#5a1218', 'M': '#d8505a',
    'c': '#ff8a1e', 'C': '#ffd060', 'q': '#3a3a4a', 'Q': '#7a7a90',      # headset
}
CNX, CNY = 9, 17
CBASE = [
    ".....oooooo........",
    "...ooSSPPSsoo......",
    "..oSSPPSSssssoo....",
    ".oSSSSSSsssssso....",
    ".oqqqqqqqqqqqqqo...",
    "oQqssssssssssssqo..",
    "ocqkssssssKKssso...",
    "oCcksssssssesSSo...",
    "ocqkksssssseSSSSo..",
    ".oqkkkhhhhsssSSo...",
    ".oqqkhhHHHHhhqqqo..",
    "..okhhHHHmmHHho....",
    "..ohhHHHHHHHHho....",
    "...ohhHHHHHHho.....",
    "....ohhhHHHho......",
    ".....oohhhoo.......",
    ".......okko........",
    ".......oooo........",
]


def cvar(name):
    rows = [list(r.ljust(19, '.')) for r in CBASE]

    def put(x, y, ch):
        rows[y][x] = ch
    if name == 'cheer':      # eye shut happy (an arc), mouth open in the beard
        put(11, 7, 's'); put(11, 8, 's'); put(10, 7, 'e'); put(11, 6, 'e'); put(12, 7, 'e')
        put(10, 11, 'm'); put(11, 11, 'M'); put(12, 11, 'm')
    elif name == 'worry':    # tied up: brows up, the eye pops
        put(10, 6, 's'); put(11, 6, 's'); put(10, 5, 'K'); put(11, 5, 'K')
        put(11, 7, 'w'); put(11, 8, 'e'); put(10, 11, 'm'); put(11, 11, 'm')
    return [''.join(r) for r in rows]


CHEADS = {'base': CBASE, 'cheer': cvar('cheer'), 'worry': cvar('worry')}


if __name__ == '__main__':
    import sys
    from PIL import Image
    from pix import hx
    ims = []
    for heads, key in ((GHEADS, GKEY), (CHEADS, CKEY)):
        for v, rows in heads.items():
            im = Image.new('RGBA', (19, 19), (40, 40, 60, 255))
            for y, row in enumerate(rows):
                for x, ch in enumerate(row):
                    if ch in key:
                        im.putpixel((x, y), hx(key[ch]))
            ims.append(im)
    out = Image.new('RGBA', (21 * len(ims), 19), (40, 40, 60, 255))
    for i, im in enumerate(ims):
        out.paste(im, (i * 21, 0))
    out.resize((out.width * 8, out.height * 8), Image.NEAREST).save(sys.argv[1] if len(sys.argv) > 1 else '/tmp/gheads.png')
