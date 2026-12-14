"""direction-check sheet for TITAN v12: old vs new at 8x, and in game at 3x"""
import sys
import grid, titan6
from PIL import Image, ImageDraw, ImageFont
F = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 30)
BG = (74, 88, 104, 255)
art = sys.argv[1]; outdir = sys.argv[2]; bgshot = sys.argv[3]
import titan13; c = grid.load(art, titan13.PAL); im = c.img()
old = Image.open('/tmp/z4/old.png').convert('RGBA')
old = old.resize((old.width // 6, old.height // 6), Image.NEAREST).crop((0, 0, 74, 70))
Z = 8
out = Image.new('RGBA', ((74 + 64) * Z, 70 * Z + 60), (36, 40, 52, 255))
o = Image.new('RGBA', old.size, BG); o.alpha_composite(old)
out.paste(o.resize((74 * Z, 70 * Z), Image.NEAREST), (0, 60))
n = Image.new('RGBA', (64, 70), BG); n.alpha_composite(im, (6, 70 - im.height))
out.paste(n.resize((64 * Z, 70 * Z), Image.NEAREST), (74 * Z, 60))
d = ImageDraw.Draw(out)
d.text((20, 14), 'BEFORE  v12', font=F, fill=(220, 220, 220))
d.text((74 * Z + 20, 14), 'AFTER  v13', font=F, fill=(255, 210, 110))
out.convert('RGB').save(outdir + '/v13-titan-closeup.png')
bg = Image.open(bgshot).convert('RGBA')
bg.alpha_composite(im, (60, 213 - im.height))
bg.resize((960, 720), Image.NEAREST).convert('RGB').save(outdir + '/v13-titan-ingame.png')
