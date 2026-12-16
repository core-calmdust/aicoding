# preview a stage's PC Engine world (tiles + palettes + backdrop bands + the ROM-style track) as a PNG
#   python3 tools/world-preview.py <stage> <camx> out.png [camy]   (needs /tmp/trk<N>.raw from tools/track-ref.js)
import sys, json, numpy as np
from PIL import Image
B = __file__.rsplit('/', 1)[0] + '/../build'
n, cx, out = int(sys.argv[1]), int(sys.argv[2]), sys.argv[3]
m = json.load(open(f'{B}/w{n}.info.json')); ti = json.load(open(f'{B}/art/track{n}.json'))
pal = np.frombuffer(open(f'{B}/w{n}.pal.bin', 'rb').read(), '<u2')
tiles = np.frombuffer(open(f'{B}/w{n}.tiles.bin', 'rb').read(), '<u2').reshape(-1, 16)
wmap = np.frombuffer(open(f'{B}/w{n}.map.bin', 'rb').read(), '<u2').reshape(80, m['rows']).T
bands = np.frombuffer(open(f'{B}/w{n}.bands.bin', 'rb').read(), '<u2').reshape(-1, 2)
def rgb(v): return (((v >> 3) & 7) * 255 // 7, ((v >> 6) & 7) * 255 // 7, (v & 7) * 255 // 7)
H = m['H']; cy = int(sys.argv[4]) if len(sys.argv) > 4 else H - 212
W = ti['W'] + 640; trk = np.frombuffer(open(f'/tmp/trk{n}.raw', 'rb').read(), np.uint8).reshape(H, W)   # (ROM world x)
te = m['track_entry']
im = np.zeros((212, 320, 3), np.uint8)
for sy in range(212):
    y = sy + cy; bk = [b for b in bands if b[0] <= y][-1][1]
    for sx in range(320):
        x = sx + cx; e = int(wmap[y >> 3, (x >> 3) % 80]); t = tiles[e & 0x7FF]; p = e >> 12
        fy, fx = y & 7, x & 7; sh = 7 - fx
        w0, w1 = int(t[fy]), int(t[8 + fy])
        ci = ((w0 >> sh) & 1) | (((w0 >> (8 + sh)) & 1) << 1) | (((w1 >> sh) & 1) << 2) | (((w1 >> (8 + sh)) & 1) << 3)
        if x < W and trk[y, x] != 255: ci = te[trk[y, x]]
        im[sy, sx] = rgb(int(pal[p * 16 + ci])) if ci else rgb(int(bk))
Image.fromarray(im).resize((640, 424), Image.NEAREST).save(out)
