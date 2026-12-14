"""direction-check sheet: the arcade reference, the rejected v13 and the rebuilt TITAN at the same scale; in game at 3x"""
import sys
import grid, titan13, titan_r
from PIL import Image, ImageDraw, ImageFont
F = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 26)
BG = (74, 88, 104, 255)
outdir, bgshot, refsheet = sys.argv[1], sys.argv[2], sys.argv[3]
new = titan_r.figure().img()
old = grid.load('art/titan_idle.txt', titan13.PAL).img()
ref = Image.open(refsheet).convert('RGBA').crop((38, 509, 79, 545))
Z, H = 8, 56
cells = [('REFERENCE (same scale)', ref, (180, 180, 180)), ('BEFORE  v13', old, (200, 200, 200)), ('AFTER  v14 rebuild', new, (255, 210, 110))]
wid = [max(50, c[1].width) + 4 for c in cells]
out = Image.new('RGBA', (sum(wid) * Z, H * Z + 50), (36, 40, 52, 255))
d = ImageDraw.Draw(out); x = 0
for (lab, im, col), w in zip(cells, wid):
    b = Image.new('RGBA', (w, H), BG); b.alpha_composite(im, (2, H - 2 - im.height))
    out.paste(b.resize((w * Z, H * Z), Image.NEAREST), (x * Z, 50))
    d.text((x * Z + 16, 12), lab, font=F, fill=col); x += w
out.convert('RGB').save(outdir + '/v14-titan-closeup.png')
bg = Image.open(bgshot).convert('RGBA')
bg.alpha_composite(new, (60, 213 - new.height))
bg.resize((960, 720), Image.NEAREST).convert('RGB').save(outdir + '/v14-titan-ingame.png')
