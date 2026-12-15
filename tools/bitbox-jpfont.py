#!/usr/bin/env python3
"""Build bitbox/games/<game>/jpfont.js: the 16x16 glyphs for a BITBOX game's Japanese lines (default mochi).

The glyphs come from DotGothic16 (SIL Open Font License 1.1, (c) 2020 The DotGothic16 Project Authors),
rendered at 16px with no anti-aliasing. Only the characters between the /* JA */ markers of game.js are kept.

  npm pack @fontsource/dotgothic16 && tar xzf fontsource-dotgothic16-*.tgz   (in some scratch folder)
  pip install fonttools pillow
  python3 tools/bitbox-jpfont.py <that folder>/package/files [game]
(game: the folder under bitbox/games, default mochi; ghost writes window.GhostJP, tatan window.TatanJP, zeppelin window.ZepJP, hook window.HookJP, broom window.BroomJP, penguin window.PenguinJP, sky window.SkyJP, pancake window.PancakeJP, cart window.CartJP and taxi window.TaxiJP from i18n.js)
"""
import glob, os, re, sys
from fontTools.ttLib import TTFont
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

def comps(B):
    """(8-connected ink components, 4-connected holes) of a 16x16 bitmap"""
    def count(want, nb):
        seen, n = set(), 0
        for y in range(16):
            for x in range(16):
                if B[y][x] == want and (x, y) not in seen:
                    n += 1; st = [(x, y)]; seen.add((x, y))
                    while st:
                        px, py = st.pop()
                        for dx, dy in nb:
                            qx, qy = px + dx, py + dy
                            if 0 <= qx < 16 and 0 <= qy < 16 and B[qy][qx] == want and (qx, qy) not in seen: seen.add((qx, qy)); st.append((qx, qy))
        return n
    return count(1, [(a, b) for a in (-1, 0, 1) for b in (-1, 0, 1) if a or b]), count(0, [(1, 0), (-1, 0), (0, 1), (0, -1)])

def thin(B):
    """one-dot strokes (koa 2026-12-11: no 2-dot thick lines). DotGothic16 draws a few strokes two dots wide (the hand
    radical, "!", some hooks). A 2-wide vertical stroke loses its right column and a 2-tall horizontal one its lower row,
    only where the pair stands alone in that row/column (so crossing bars stay whole) and over 3+ dots. Anything a
    rule can't thin cleanly (thick diagonals) is drawn by hand in FIX."""
    g = lambda x, y: B[y][x] if 0 <= x < 16 and 0 <= y < 16 else 0
    clear = []
    # a 2-wide vertical stroke: rows where columns x and x+1 are both inked, counted together even where a bar crosses
    # it; the rows where the pair stands alone lose the right dot when there are 3+ of them
    for x in range(15):
        y = 0
        while y < 16:
            if g(x, y) and g(x + 1, y):
                y0 = y
                while y < 16 and g(x, y) and g(x + 1, y): y += 1
                lone = [r for r in range(y0, y) if not g(x - 1, r) and not g(x + 2, r)]
                if len(lone) >= 3: clear += [(x + 1, r) for r in lone]
            else: y += 1
    for y in range(15):
        x = 0
        while x < 16:
            if g(x, y) and g(x, y + 1):
                x0 = x
                while x < 16 and g(x, y) and g(x, y + 1): x += 1
                lone = [c for c in range(x0, x) if not g(c, y - 1) and not g(c, y + 2)]
                if len(lone) >= 3: clear += [(c, y + 1) for c in lone]
            else: x += 1
    for x, y in clear: B[y][x] = 0
    # what is left are solid 2x2 knots at bends and joins: take out the block's outer corner (the dot with the fewest
    # neighbours outside the block), as long as no stroke splits and no hole opens or closes
    def run(px, py, dx, dy):
        n = 1
        for sg in (1, -1):
            k = 1
            while g(px + sg * dx * k, py + sg * dy * k): n += 1; k += 1
        return n
    base = comps(B)
    for _ in range(32):
        hit = False
        for y in range(15):
            for x in range(15):
                if not (B[y][x] and B[y][x + 1] and B[y + 1][x] and B[y + 1][x + 1]): continue
                blk = [(x, y), (x + 1, y), (x, y + 1), (x + 1, y + 1)]
                out = lambda px, py: sum(g(px + a, py + b) for a in (-1, 0, 1) for b in (-1, 0, 1) if (a or b) and (px + a, py + b) not in blk)
                for px, py in sorted(blk, key=lambda q: out(*q)):
                    if run(px, py, 1, 0) >= 3 or run(px, py, 0, 1) >= 3: continue   # never notch a straight bar
                    B[py][px] = 0
                    if comps(B) == base: hit = True; break
                    B[py][px] = 1
        if not hit: break
    return B

# glyph -> 16 rows of '#'/'.': hand-drawn one-dot versions where the rules leave a thick knot or a 2x2 dot
FIX = {
    '押': ['................', '...#............', '...#....########', '...#....#..#...#', '...#....#..#...#', '.######.#..#...#', '...#....########', '...#....#..#...#', '...#.##.#..#...#', '...##...#..#...#', '.###....########', '...#.......#....', '...#.......#....', '...#.......#....', '...#.......#....', '..##.......#....'],
    '拾': ['................', '...#.......#....', '...#.......#....', '...#......#.#...', '...#.....#...#..', '.######.#.....#.', '...#...#.......#', '...#....#######.', '...#.##.........', '...##...........', '.###....#######.', '...#....#.....#.', '...#....#.....#.', '...#....#.....#.', '...#....#######.', '..##....#.....#.'],
    '！': ['................', '................', '........#.......', '........#.......', '........#.......', '........#.......', '........#.......', '........#.......', '........#.......', '........#.......', '........#.......', '........#.......', '................', '........#.......', '................', '................'],
    '：': ['................', '................', '................', '................', '................', '........#.......', '................', '................', '................', '................', '................', '................', '................', '........#.......', '................', '................'],
    '…': ['................', '................', '................', '................', '................', '................', '................', '................', '................', '...#....#....#..', '................', '................', '................', '................', '................', '................'],
    '？': ['................', '....########....', '...#........#...', '..#..........#..', '..#..........#..', '..#..........#..', '............#...', '..........##....', '........##......', '.......#........', '.......#........', '.......#........', '................', '.......#........', '................', '................'],
    'Ａ': ['................', '................', '.......##.......', '......#..#......', '......#..#......', '......#..#......', '.....#....#.....', '.....#....#.....', '.....#....#.....', '....#......#....', '....#......#....', '...##########...', '...#........#...', '..#..........#..', '..#..........#..', '................'],
    '床': ['................', '........#.......', '........#.......', '...#############', '...#............', '...#......#.....', '...#......#.....', '...#.###########', '...#....####....', '...#....#.#.#...', '...#....#.#.#...', '..#....#..#..#..', '..#...#...#...#.', '..#.##....#....#', '.#........#.....', '.#........#.....'],
    '借': ['................', '....#...#...#...', '....#...#...#...', '....#...#...#...', '...#..#########.', '...#....#...#...', '..##....#...#...', '.#.#.###########', '.#.#............', '.#.#...#######..', '...#...#.....#..', '...#...#######..', '...#...#.....#..', '...#...#.....#..', '...#...#######..', '...#...#.....#..'],
    '端': ['................', '...#......#.....', '...#...#..#...#.', '...#...#..#...#.', '.#####.#..#...#.', '.......########.', '..#..#..........', '..#..###########', '..#..#...#......', '..#..#.#########', '...##..#.#..#..#', '...#...#.#..#..#', '...#.#.#.#..#..#', '.####..#.#..#..#', '.......#.#..#..#', '.......#.....##.'],
    '太': ['................', '.......#........', '.......#........', '.......#........', '.......#........', '###############.', '.......#........', '.......#........', '.......#........', '......#.#.......', '......#..#......', '.....#...#......', '.....#....#.....', '....#..#..#.....', '..##....#..#....', '##..........###.'],
    '魂': ['................', '..........#.....', '.........#......', '.#####.########.', '.......#..#..#..', '.......#..#..#..', '.......########.', '.#######..#..#..', '...#...#..#..#..', '...#.#.########.', '..#..#...#.#.#..', '..#...#..#.#.#..', '..#.###.#..#.##.', '.###..#.#..#....', '.......#...#...#', '......#.....###.'],
}

def load_cmap(folder):
    """codepoint -> the DotGothic16 woff (fontsource splits the font into several files) that has it"""
    cmap = {}
    for f in glob.glob(os.path.join(folder, 'dotgothic16-*-400-normal.woff')):
        for cp in TTFont(f).getBestCmap(): cmap.setdefault(cp, f)
    return cmap

def glyph_hex(c, cmap):
    """one character as 16 rows of 4 hex digits (16 dots a row): FIX if drawn by hand, else rendered and thinned"""
    im = Image.new('L', (16, 24), 0); dr = ImageDraw.Draw(im); dr.fontmode = '1'
    dr.text((0, 0), c, font=ImageFont.truetype(cmap[ord(c)], 16), fill=255)
    B = [[1 if ch == '#' else 0 for ch in r] for r in FIX[c]] if c in FIX else thin([[1 if im.getpixel((x, y)) > 127 else 0 for x in range(16)] for y in range(4, 20)])
    return ''.join('%04x' % sum(0x8000 >> x for x in range(16) if B[y][x]) for y in range(16))

def main():
    GAME = sys.argv[2] if len(sys.argv) > 2 else 'mochi'
    GLOBAL = {'mochi': 'MochiJP', 'ghost': 'GhostJP', 'tatan': 'TatanJP', 'zeppelin': 'ZepJP', 'hook': 'HookJP', 'convoy': 'ConvoyJP', 'broom': 'BroomJP', 'penguin': 'PenguinJP', 'sky': 'SkyJP', 'pancake': 'PancakeJP', 'cart': 'CartJP', 'taxi': 'TaxiJP'}[GAME]
    # (BROOM EXPRESS, PENGUIN SLIDER, SKY PINBALL, PANCAKE TOWER, CART RUSH and GHOST TAXI keep their lines in i18n.js)
    src = open(os.path.join(ROOT, 'bitbox/games', GAME, 'i18n.js' if GAME in ('broom', 'penguin', 'sky', 'pancake', 'cart', 'taxi') else 'game.js'), encoding='utf-8').read()
    ja = re.search(r'/\* JA \*/(.*?)/\* /JA \*/', src, re.S).group(1)
    chars = sorted(set(c for c in ja if ord(c) > 127))
    # half-width digits, key letters and the ASCII of the lines, drawn at the kana's height (koa2 2026-12-12: 7px digits
    # looked tiny beside 16px kana; 2026-12-13: a common rule, arrows and Z the same size as the kana). Every game's jtext
    # draws these 8 dots wide; they sit in the left half of the 16x16 cell.
    ASCII = set('0123456789ABXYZ') | set(c for c in ja if c.isascii() and (c.isalnum() or c in '!?.,:/-+%&'))
    chars += sorted(ASCII)
    cmap = load_cmap(sys.argv[1])
    miss = [c for c in chars if ord(c) not in cmap]
    if miss: sys.exit('not in DotGothic16: ' + ''.join(miss))
    out = []
    for c in chars:
        out.append("'%s':'%s'" % (c, glyph_hex(c, cmap)))
    js = ('/* ' + {'mochi': 'MOCHI MOON', 'ghost': 'GHOST TRAIN', 'tatan': 'PETTATATAN!', 'zeppelin': 'IRON ZEPPELIN', 'hook': 'HOOK & LADDER', 'convoy': 'CONVOY KING', 'broom': 'BROOM EXPRESS', 'penguin': 'PENGUIN SLIDER', 'sky': 'SKY PINBALL', 'pancake': 'PANCAKE TOWER', 'cart': 'CART RUSH', 'taxi': 'GHOST TAXI'}[GAME] + ' - Japanese story glyphs, 16x16, from DotGothic16 (SIL OFL 1.1, (c) 2020 The DotGothic16 Project Authors,\n'
          '   https://github.com/fontworks-fonts/DotGothic16). Generated by tools/bitbox-jpfont.py: do not edit by hand. */\n'
          'window.%s = { g: {\n' % GLOBAL + ',\n'.join(out) + '\n} };\n')
    open(os.path.join(ROOT, 'bitbox/games', GAME, 'jpfont.js'), 'w', encoding='utf-8').write(js)
    print(len(chars), 'glyphs')


if __name__ == '__main__':
    main()
