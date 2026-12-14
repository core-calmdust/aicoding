import sys, math
from px4 import Canvas
import titan12
HEAD = [l for l in open(sys.argv[1]).read().split('\n') if l]
c = Canvas(24, 22, titan12.PAL)
c.stamp(0, 1, HEAD)
# ring as in the sprite: centre (31.5,11.5) r 9.8, the block sits at x=20,y=2 -> local centre (11.5, 10.5)
for y in range(22):
    for x in range(24):
        d = math.hypot(x - 11.5, y - 10.5)
        if 9.3 <= d < 10.3 and c.g[y, x] == '.': c.g[y, x] = 'K'
from PIL import Image
im = c.img(); bg = Image.new('RGBA', im.size, (74, 88, 104, 255)); bg.alpha_composite(im)
bg.resize((24 * 20, 22 * 20), Image.NEAREST).save('/tmp/z4/headtest.png')
