# GHOST TRAIN (PC Engine): the rides far off behind the scenery (tools/dump-rides.js: the midway's Ferris wheel, the
# carousel's rides, the great wheel, the graveyard's gate) as patches of the world's map, like the set pieces
# (tools/scenery.py): where the ride's pixels are, the browser's picture of it over the sky and the far strip, with the
# mid strip laid over; elsewhere the world as it is. One that would share columns with a set piece is left out (the
# patches of a column do not mix).
import json, os
import numpy as np
from PIL import Image
from scenery import keys, lin, over

B = os.path.join(os.path.dirname(__file__), '../build')

def patches(n, img, back, mid, c, pieces):
    """stage n's rides over the world picture img (640-periodic colour keys, -1 the backdrop; back: each row's backdrop
    key; mid: the mid strip as world-row RGBA, 640 wide; pieces: the set pieces' patches, whose columns they keep off)"""
    f = f'{B}/art/rides.json'
    if not os.path.exists(f): return []
    R = json.load(open(f)).get(str(n), [])
    WH = img.shape[0]; out = []
    for j, r in enumerate(R):
        c0, w = r['x0'] // 8, r['w']
        if any(c0 < p['c0'] + p['k'].shape[1] // 8 and p['c0'] < c0 + w // 8 for p in pieces):
            print('ride', n, j, r['fn'], 'left out: it shares columns with a set piece'); continue
        pic = np.array(Image.open(f'{B}/art/ride{n}_{j}.png').convert('RGB')).astype(np.float64)
        m = np.array(Image.open(f'{B}/art/ride{n}_{j}_m.png').convert('RGBA'))[:, :, 3] > 0
        rows = np.nonzero(m.any(1))[0]
        y0 = max(0, (int(rows[0]) + c) // 8 * 8); y1 = min(WH, (int(rows[-1]) + 1 + c + 7) // 8 * 8)
        xs = (r['x0'] + np.arange(w)) % 640
        k = img[y0:y1][:, xs].copy()
        for y in range(y0, y1):
            s = y - c
            if not (0 <= s < 240) or not m[s].any(): continue
            ma = mid[y][xs]
            rgb = over(ma[:, :3], ma[:, 3] / 255, pic[s])
            kk = keys(rgb)
            last = y + 1 < WH and back[y + 1] != back[y]
            if not last: kk = np.where(kk == back[y], -1, kk)
            k[y - y0] = np.where(m[s], kk, k[y - y0])
        out.append({'c0': c0, 'r0': y0 // 8, 'k': k.astype(np.int32)})
    return out
