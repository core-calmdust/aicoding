# preview a stage's set pieces as the ROM lays them into the world (world map + the pieces' patches, no track):
#   python3 tools/scenery-preview.py <stage> out.png   (the three pieces side by side, 2 columns of world around each)
import sys, json, numpy as np
from PIL import Image
B = __file__.rsplit('/', 1)[0] + '/../build'
n, out = int(sys.argv[1]), sys.argv[2]
m = json.load(open(f'{B}/w{n}.info.json')); R = m['rows']
pal = np.frombuffer(open(f'{B}/w{n}.pal.bin', 'rb').read(), '<u2')
tiles = np.frombuffer(open(f'{B}/w{n}.tiles.bin', 'rb').read(), '<u2').reshape(-1, 16)
pt = open(f'{B}/w{n}.ptiles.bin', 'rb').read(); ptiles = np.frombuffer(pt, '<u2').reshape(-1, 16) if pt else None
wmap = np.frombuffer(open(f'{B}/w{n}.map.bin', 'rb').read(), '<u2').reshape(80, R)
pcm = open(f'{B}/w{n}.pc.bin', 'rb').read()
bands = np.frombuffer(open(f'{B}/w{n}.bands.bin', 'rb').read(), '<u2').reshape(-1, 2)
def rgb(v): return (((v >> 3) & 7) * 255 // 7, ((v >> 6) & 7) * 255 // 7, (v & 7) * 255 // 7)
def col(c):
    w = [int(x) for x in wmap[c % 80]]
    for p in m['pc']:
        if p['c0'] <= c < p['c0'] + p['n']:
            a = np.frombuffer(pcm, '<u2', p['nr'], p['o'] + (c - p['c0']) * p['nr'] * 2)
            for i in range(p['nr']): w[p['r0'] + i] = int(a[i])
    return w
def draw(c0, c1):
    im = np.zeros((R * 8, (c1 - c0) * 8, 3), np.uint8)
    for c in range(c0, c1):
        w = col(c)
        for r in range(R):
            e = w[r]; t = (ptiles[e & 0x7FF] if e & 0x800 else tiles[e & 0x7FF]); p = e >> 12
            for fy in range(8):
                y = r * 8 + fy; bk = [b for b in bands if b[0] <= y][-1][1]
                w0, w1 = int(t[fy]), int(t[8 + fy])
                for fx in range(8):
                    sh = 7 - fx
                    ci = ((w0 >> sh) & 1) | (((w0 >> (8 + sh)) & 1) << 1) | (((w1 >> sh) & 1) << 2) | (((w1 >> (8 + sh)) & 1) << 3)
                    im[y, (c - c0) * 8 + fx] = rgb(int(pal[p * 16 + ci])) if ci else rgb(int(bk))
    return im
ims = [draw(p['c0'] - 2, p['c0'] + p['n'] + 2) for p in m['pc']]
Wd = sum(i.shape[1] for i in ims) + 8 * (len(ims) - 1)
o = np.zeros((R * 8, Wd, 3), np.uint8); x = 0
for i in ims: o[:, x:x + i.shape[1]] = i; x += i.shape[1] + 8
Image.fromarray(o).save(out)
# (with a third argument, the course x of the camera: the view there, as the browser's 320 × 212, camera at the bottom)
if len(sys.argv) > 3:
    cx = int(sys.argv[3]) + 640; cy = m['H'] - 212
    v = draw(cx // 8, cx // 8 + 41)[cy:cy + 212, cx % 8:cx % 8 + 320]
    Image.fromarray(v).save(out)
