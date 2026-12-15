# GHOST TRAIN (PC Engine): check the ROM's background against the converted world over a whole stage.
#   python3 tools/sweep-bg.py <stage> [every]   (runs the prototype ROM in the site's emulator through tools/sweep-dump.js;
#   needs /tmp/trk<N>.raw from tools/track-ref.js). The screen may show a camera up to a few px older (frames that run
#   over): the best of a few nearby cameras is taken.
import sys, json, subprocess, numpy as np
from PIL import Image
D = __file__.rsplit('/', 1)[0]; B = D + '/../build'
n = int(sys.argv[1]); every = int(sys.argv[2]) if len(sys.argv) > 2 else 23
m = json.load(open(f'{B}/w{n}.info.json')); ti = json.load(open(f'{B}/art/track{n}.json'))
pal = np.frombuffer(open(f'{B}/w{n}.pal.bin', 'rb').read(), '<u2').astype(np.int64)
tiles = np.frombuffer(open(f'{B}/w{n}.tiles.bin', 'rb').read(), '<u2').reshape(-1, 16).astype(np.int64)
wmap = np.frombuffer(open(f'{B}/w{n}.map.bin', 'rb').read(), '<u2').reshape(80, m['rows']).T.astype(np.int64)
bands = np.frombuffer(open(f'{B}/w{n}.bands.bin', 'rb').read(), '<u2').reshape(-1, 2)
H = m['H']; W = ti['W'] + 640; trk = np.frombuffer(open(f'/tmp/trk{n}.raw', 'rb').read(), np.uint8).reshape(H, W)   # (ROM world x)
te = np.array(m['track_entry'] + [0] * 250, np.int64)
# the whole world as VCE colours (W + 320 wide)
WW = W + 330
ys, xs = np.mgrid[0:H, 0:WW]
e = wmap[ys >> 3, (xs >> 3) % 80]; t = tiles[e & 0x7FF]; p = e >> 12
fy = ys & 7; sh = 7 - (xs & 7)
w0 = np.take_along_axis(t, fy[..., None], 2)[..., 0]; w1 = np.take_along_axis(t, (8 + fy)[..., None], 2)[..., 0]
ci = ((w0 >> sh) & 1) | (((w0 >> (8 + sh)) & 1) << 1) | (((w1 >> sh) & 1) << 2) | (((w1 >> (8 + sh)) & 1) << 3)
tr = np.full((H, WW), 255, np.int64); tr[:, :W] = trk
ci = np.where(tr != 255, te[np.minimum(tr, 255)], ci)
bk = np.zeros(H, np.int64)
for y in range(H): bk[y] = [b for b in bands if b[0] <= y][-1][1]
vce = np.where(ci > 0, pal[p * 16 + ci], bk[:, None])
def rgb(v): return np.stack([((v >> 3) & 7) * 255 // 7, ((v >> 6) & 7) * 255 // 7, (v & 7) * 255 // 7], -1)
world = rgb(vce).astype(np.uint8)
out = subprocess.run(['node', D + '/sweep-dump.js', str(n), str(every), '/tmp/sweep'], capture_output=True, text=True).stdout.split('\n')
bad = 0; cnt = 0
for line in out:
    if not line.strip(): continue
    f, cx, cy = map(int, line.split())
    a = np.array(Image.open(f'/tmp/sweep/{f}.png').convert('RGB'))[16:228, :320]
    best = None
    for dx in range(0, -6, -1):
        for dy in (0, -1, 1, -2, 2, -3, 3):
            X, Y = cx + dx, cy + dy
            if X < 0 or Y < 0 or Y + 212 > H: continue
            d = int((np.abs(a.astype(int) - world[Y:Y + 212, X:X + 320].astype(int)).sum(2) > 0).sum())
            if best is None or d < best[0]: best = (d, dx, dy)
            if d == 0: break
        if best and best[0] == 0: break
    cnt += 1
    if best[0]:
        bad += 1; print('frame', f, 'cam', cx, cy, 'diff', best)
        o = np.zeros((212, 650, 3), np.uint8); o[:, :320] = a; X, Y = cx + best[1], cy + best[2]; o[:, 330:] = world[Y:Y + 212, X:X + 320]
        Image.fromarray(o).save(f'/tmp/sweep/bad{n}_{f}.png')
print('stage', n, 'checked', cnt, 'bad', bad)
