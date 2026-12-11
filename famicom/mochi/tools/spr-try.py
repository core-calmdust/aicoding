import json, sys
from PIL import Image
sys.path.insert(0, '.')
from nespal import rgb, arc, dist
S = json.load(open('/tmp/spr.json'))
PALS = [[0x0F,0x30,0x25],[0x0F,0x16,0x30],[0x0F,0x12,0x21],[0x0F,0x17,0x28]]
def conv(rows, cw=8):
    h = len(rows); w = len(rows[0]); out = [[0]*w for _ in range(h)]; pal_of = {}
    for cx in range(0, w, cw):
        best = None
        for pi, P in enumerate(PALS):
            err = 0; m = {}
            for y in range(h):
                for x in range(cx, min(w, cx+cw)):
                    c = rows[y][x]
                    if c == '.': continue
                    a = arc(c); d = [dist(a, rgb(p)) for p in P]
                    k = min(range(3), key=lambda i: d[i]); err += d[k]; m[(x,y)] = k+1
            if best is None or err < best[0]: best = (err, pi, m)
        pal_of[cx] = best[1]
        for (x,y),k in best[2].items(): out[y][x] = k
    return out, pal_of
names = list(S.keys())
Z = 4; cols = 8; cellw = 34*Z; cellh = 36*Z
img = Image.new('RGB', (cols*cellw*2, ((len(names)+cols-1)//cols)*cellh), (40,40,60))
for i, n in enumerate(names):
    rows = S[n]; o, po = conv(rows)
    bx = (i % cols)*cellw*2; by = (i//cols)*cellh
    for y,r in enumerate(rows):
        for x,c in enumerate(r):
            if c != '.':
                for dy in range(Z):
                    for dx in range(Z): img.putpixel((bx+x*Z+dx, by+y*Z+dy), arc(c))
            k = o[y][x]
            if k:
                col = rgb(PALS[po[(x//8)*8]][k-1])
                for dy in range(Z):
                    for dx in range(Z): img.putpixel((bx+cellw+x*Z+dx, by+y*Z+dy), col)
img.save('/tmp/spr-try.png')
