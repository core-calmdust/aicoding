# compare the ROM-style track drawing (raw colour indices, 255 = none) with the browser's track<N>.png
import sys, json, numpy as np
from PIL import Image
n, raw, W, H = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4])
here = __file__.rsplit('/', 1)[0]
a = np.array(Image.open(f'{here}/../build/art/track{n}.png').convert('RGBA'))
th = json.load(open(f'{here}/../build/art/themes.json'))
info = json.load(open(f'{here}/../build/art/track{n}.json'))
T = th['themes'][info['theme']]; pal = th['pal']
cols = [T['post'][0], T['post'][1], T['rail'][0], T['rail'][1], T['rail'][2], T['tie']]
rgb = [tuple(int(pal[c][i:i + 2], 16) for i in (1, 3, 5)) for c in cols]
b = np.frombuffer(open(raw, 'rb').read(), np.uint8).reshape(H, W)
m = np.zeros((H, W, 4), np.uint8)
for i, c in enumerate(rgb):
    m[b == i, :3] = c; m[b == i, 3] = 255
diff = (a[:, :, 3] > 0) != (m[:, :, 3] > 0)
both = (a[:, :, 3] > 0) & (m[:, :, 3] > 0) & (np.abs(a[:, :, :3].astype(int) - m[:, :, :3]).sum(2) > 0)
print(n, info['name'], 'pixels', int((a[:, :, 3] > 0).sum()), 'shape diff', int(diff.sum()), 'colour diff', int(both.sum()))
ys, xs = np.where(diff | both)
if len(xs): print('  first at', list(zip(xs[:6].tolist(), ys[:6].tolist())))
