#!/usr/bin/env node
/* BITBOX boot logo — the dots of the BITBOX mark for the logo every game shows as it starts (こあ2 2026-12-13「移植盤と含めた
   各ゲーム、bitboxロゴとサウンドロゴを起動時につけてください」). The mark is the one tools/bitbox-logo.py draws (the cream pill,
   the three-colour cube, BiTBOX in Tilt Warp with the pink dot); this cuts it into the parts the boot logo moves (the pill,
   each letter, the dot, the cube) and turns each into dots at a size, in BITBOX palette characters (bitbox/js/core.js PAL),
   so the arcade draws them as sprites and the console versions map the same characters to their own colours.
     node tools/bitbox-bootlogo.js            -> bitbox/js/bootart.js (window.BB_BOOTART: sizes L and M)
   NODE_PATH=$(npm root -g) CHROME=/usr/bin/google-chrome (Playwright draws the outlines; 8 × 8 samples a dot).
   Sizes: L — cap height 19 (194 × 57, the arcade, Mega Drive and NEOGEO); M — cap height 15 (153 × 45, the Famicom: the
   arcade's mark at the same share of a 256-dot screen as L of the arcade's 320, famicom/mochi/tools/bootlogo.js). */
'use strict';
const path = require('path'), fs = require('fs'), { execFileSync } = require('child_process');
const ROOT = path.join(__dirname, '..');
const SIZES = { L: 19, M: 15 };
const SS = 8;   // samples per dot along each side

async function main() {
  const { chromium } = require('playwright');
  const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--no-sandbox'] });
  const page = await browser.newPage();
  await page.setContent('<html><body></body></html>');
  const out = {};
  for (const [name, C] of Object.entries(SIZES)) {
    const P = JSON.parse(execFileSync('python3', [path.join(ROOT, 'tools/bitbox-logo.py'), '--boot', String(C)]).toString());
    const W = Math.ceil(P.W) + 1, H = Math.ceil(P.H) + 1, dx = (W - P.W) / 2, dy = (H - P.H) / 2;   // the mark centred in whole dots
    // coverage of each layer, 0..1 a dot
    const layers = { outer: P.outer, inner: P.inner, top: P.top, left: P.left, right: P.right, bit: P.bit, dot: P.dot };
    P.letters.forEach((l, i) => { layers['L' + i] = l; });
    const cov = await page.evaluate(async ({ layers, W, H, SS, dx, dy }) => {
      const res = {};
      for (const k in layers) {
        const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W * SS}" height="${H * SS}" viewBox="0 0 ${W} ${H}"><g transform="translate(${dx} ${dy})">${layers[k]}</g></svg>`;
        const img = new Image(); img.src = 'data:image/svg+xml;base64,' + btoa(svg);
        await img.decode();
        const c = document.createElement('canvas'); c.width = W * SS; c.height = H * SS;
        const g = c.getContext('2d'); g.drawImage(img, 0, 0);
        const d = g.getImageData(0, 0, c.width, c.height).data, a = new Array(W * H).fill(0);
        for (let y = 0; y < H * SS; y++) for (let x = 0; x < W * SS; x++) a[((y / SS) | 0) * W + ((x / SS) | 0)] += d[(y * W * SS + x) * 4 + 3] / 255;
        res[k] = a.map(v => v / (SS * SS));
      }
      return res;
    }, { layers, W, H, SS, dx, dy });
    const on = (k, x, y, t = 0.5) => x >= 0 && y >= 0 && x < W && y < H && cov[k][y * W + x] >= t;
    const grid = () => Array.from({ length: H }, () => new Array(W).fill('.'));
    // the pill: white inside the rim ('7'; こあ2 2026-12-15「白ベースに」, cream 'D' before), the rim in ink ('1'). A dot half covered by the rim's outer edge is rim
    const pill = grid();
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) pill[y][x] = on('inner', x, y) ? '7' : on('outer', x, y, 0.42) ? '1' : '.';
    // the letters (ink) and the dot (pink 'p'), each a part of its own
    const part = (k, ch, t) => { const g = grid(); let n = 0; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (on(k, x, y, t)) { g[y][x] = ch; n++; } return n ? crop(g) : null; };
    const letters = P.letters.map((_, i) => part('L' + i, '1', 0.45));
    const dot = part('dot', 'p', 0.4);
    // the cube: the faces in the mark's colours (m yellow, p pink, y blue), the light on the top (7), and the shading of the
    // console icon (tools/bitbox-logo.py icon_console): the top face's rim over the sides lit (l), each side's foot dark
    const cube = grid();
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const best = ['top', 'left', 'right'].map(k => [k, cov[k][y * W + x]]).sort((a, b) => b[1] - a[1])[0];
      const all = cov.top[y * W + x] + cov.left[y * W + x] + cov.right[y * W + x];
      if (all >= 0.5) cube[y][x] = { top: 'm', left: 'p', right: 'y' }[best[0]];
    }
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const c = cube[y][x]; if (c === '.') continue;
      const below = y + 1 < H ? cube[y + 1][x] : '.';
      if (c === 'm' && below !== '.' && below !== 'm') cube[y][x] = 'l';
      else if (c !== 'm' && (y + 2 >= H || cube[y + 2][x] === '.')) cube[y][x] = c === 'p' ? 'q' : 'z';
    }
    // the light on the top face: the mark's little rhombus, at least a dot across
    let lit = 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (cov.bit[y * W + x] >= 0.45 && cube[y][x] !== '.') { cube[y][x] = '7'; lit++; }
    if (!lit) { let bx = 0, by = 0, n = 0; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (cov.bit[y * W + x] > 0) { bx += x * cov.bit[y * W + x]; by += y * cov.bit[y * W + x]; n += cov.bit[y * W + x]; } cube[Math.round(by / n)][Math.round(bx / n)] = '7'; }
    out[name] = { w: W, h: H, C, pill: crop(pill), letters, dot, cube: crop(cube) };
  }
  await browser.close();
  const js = '/* generated by tools/bitbox-bootlogo.js — do not edit. The BITBOX mark in dots for the boot logo (bitbox/js/bootlogo.js and\n' +
    '   the console versions\' logo tools): each part is { x, y, rows } in BITBOX palette characters (core.js PAL), x, y in the mark. */\n' +
    'window.BB_BOOTART = ' + JSON.stringify(out, (k, v) => v, 1).replace(/\n\s*/g, ' ').replace(/\{ "(w|L|M|S)"/g, '\n{ "$1"') + ';\n';
  fs.writeFileSync(path.join(ROOT, 'bitbox/js/bootart.js'), js);
  for (const n in out) { const o = out[n]; console.log(n, o.w + '×' + o.h); console.log(compose(o).join('\n')); }
}
// the part's box: { x, y, rows } (keep: the whole mark's box)
function crop(g, keep) {
  let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
  g.forEach((r, y) => r.forEach((c, x) => { if (c !== '.') { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } }));
  if (keep) { x0 = 0; y0 = 0; x1 = g[0].length - 1; y1 = g.length - 1; }
  return { x: x0, y: y0, rows: g.slice(y0, y1 + 1).map(r => r.slice(x0, x1 + 1).join('')) };
}
// the whole mark, for a look in the terminal
function compose(o) {
  const g = o.pill.rows.map(r => r.split(''));
  const put = p => { if (p) p.rows.forEach((r, y) => r.split('').forEach((c, x) => { if (c !== '.') g[p.y + y][p.x + x] = c; })); };
  o.letters.forEach(put); put(o.dot); put(o.cube);
  return g.map(r => r.join(''));
}
if (require.main === module) main().catch(e => { console.error(e); process.exit(1); });
module.exports = { compose };
