# GHOST TRAIN (PC Engine): a theme's background as PC Engine tiles.
#   python3 pcengine/ghost/tools/scene.py <theme>   (after tools/dump-themes.js)
# The browser draws: the sky (fixed), the far strip (640 wide, parallax 0.15) and the mid strip (640, parallax 0.35).
# The PC Engine has one background: the far and mid strips become one 640-wide "scene" that scrolls at the mid's
# rate (the far drawn where the browser draws it against the mid: 2 px higher), with the sky's colour rows behind it;
# above the scene's first row the screen shows the sky band (the browser's sky canvas, not scrolled sideways).
# The rails are drawn into the scene's tiles by the ROM, in palette entries 13-15 (rail[1], rail[0], rail[2]) and 12
# (the tie colour), which every scene palette keeps for them.
# Output (build/<theme>.*): pal.bin (16×16 VCE words), tiles.bin (16 words a tile), scene.bin (80×32 BAT words, the
# tile numbers from 0), sky.bin (40×ROWS BAT words), info.json.
import sys, json, os
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(__file__))
from pcetile import q9, vce, assign_palettes, planar

B = os.path.join(os.path.dirname(__file__), '../build')
J = json.load(open(f'{B}/art/themes.json')); TH = J['themes']; PAL = J['pal']
def hex9(h): return tuple(int(x) for x in q9(np.array([int(h[1:3], 16), int(h[3:5], 16), int(h[5:7], 16)])))
def key(c): return c[0] * 64 + c[1] * 8 + c[2]
def unkey(k): return (k >> 6, (k >> 3) & 7, k & 7)

def convert(t, sky_off=20):
    T = TH[t]
    sky = Image.open(f'{B}/art/{t}_sky.png').convert('RGBA')
    far = Image.open(f'{B}/art/{t}_far.png').convert('RGBA')
    mid = Image.open(f'{B}/art/{t}_mid.png').convert('RGBA')
    # the scene: BG y = mid row + 8
    fm = Image.new('RGBA', (640, 256)); fm.alpha_composite(far, (0, -2 + 8)); fm.alpha_composite(mid, (0, 8))
    alpha = np.array(fm)[:, :, 3]
    rows = np.where(alpha.max(1) > 0)[0]
    top = int(rows.min()) if len(rows) else 255
    top8 = max(0, (top // 8) * 8)
    sc = Image.new('RGBA', (640, 256))
    # the sky's colour rows behind the scene (scene row s shows sky row s - sky_off when the camera is at y 0)
    s2 = Image.new('RGBA', (640, 256))
    for base in (0, 320): s2.alpha_composite(sky, (base, sky_off))
    sc.alpha_composite(s2); sc.alpha_composite(fm)
    scene = q9(np.array(sc.convert('RGB')))
    skyq = q9(np.array(sky.convert('RGB')))
    # sky band rows: the sky down to where the scene starts (+ a margin for the camera), whole tiles
    srows = min(24, (top8 - 4 + 16 + 40) // 8 + 1)
    skyimg = np.zeros((srows * 8, 320, 3), np.int32)
    h = min(240, srows * 8); skyimg[:h] = skyq[:h]
    # the rails' colours, kept in every scene palette: 12 tie, 13 rail[1] (top), 14 rail[0], 15 rail[2]
    ov = [hex9(PAL[T['tie']]), hex9(PAL[T['rail'][1]]), hex9(PAL[T['rail'][0]]), hex9(PAL[T['rail'][2]])]
    black = (0, 0, 0)
    def blocks(img, w, hgt):
        k = img[:, :, 0] * 64 + img[:, :, 1] * 8 + img[:, :, 2]
        return [k[y:y + 8, x:x + 8] for y in range(0, hgt, 8) for x in range(0, w, 8)]
    sb = blocks(scene, 640, 256); kb = blocks(skyimg, 320, srows * 8)
    # palettes: the scene's take entries 1-11 (12-15 the rails'), the sky's 1-15. Entry 0 = black (the backdrop).
    sset = [frozenset(np.unique(b).tolist()) - {0} for b in sb]
    kset = [frozenset(np.unique(b).tolist()) - {0} for b in kb]
    spal, sch = assign_palettes(sset, 11, 12)
    kpal, kch = assign_palettes(kset, 15, 16 - len(spal))
    pals = []
    for P in spal: pals.append([0] + sorted(P) + [0] * (11 - len(P)) + [key(c) for c in ov])
    nsp = len(pals)
    for P in kpal: pals.append([0] + sorted(P) + [0] * (15 - len(P)))
    if len(pals) > 15: raise ValueError(t + ': %d palettes' % len(pals))   # palette 15: the HUD
    # tiles (deduplicated: the same pixels and palette)
    tiles, tidx = [], {}
    def tile(block, p):
        lut = {c: pals[p].index(c) for c in np.unique(block).tolist() if c != 0}; lut[0] = 0
        w = tuple(planar(block.tolist(), lut))
        if w not in tidx: tidx[w] = len(tiles); tiles.append(w)
        return tidx[w]
    smap = [tile(sb[i], sch[i]) | (sch[i] << 12) for i in range(len(sb))]
    kmap = [tile(kb[i], kch[i] + nsp) | ((kch[i] + nsp) << 12) for i in range(len(kb))]
    out = f'{B}/{t}'
    pw = []
    for p in pals: pw += [vce(unkey(c)) for c in p]
    pw += [0] * (256 - len(pw))
    open(out + '.pal.bin', 'wb').write(np.array(pw, '<u2').tobytes())
    open(out + '.tiles.bin', 'wb').write(np.array([w for tl in tiles for w in tl], '<u2').tobytes())
    open(out + '.scene.bin', 'wb').write(np.array(smap, '<u2').tobytes())
    open(out + '.sky.bin', 'wb').write(np.array(kmap, '<u2').tobytes())
    info = {'theme': t, 'top': top, 'top8': top8, 'skyrows': srows, 'tiles': len(tiles), 'scenepals': nsp, 'pals': len(pals), 'skyoff': sky_off}
    json.dump(info, open(out + '.info.json', 'w'))
    return info

if __name__ == '__main__':
    for t in (sys.argv[1:] or list(TH)): print(convert(t))
