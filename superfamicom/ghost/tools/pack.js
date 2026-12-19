// GHOST TRAIN (SFC): build the data banks from what tools/extract.js took out of the browser game.
//   node tools/pack.js            -> build/data.bin (banks $84 on) and build/data.inc (addresses for the code)
// Per stage: the layers (tools/layers.js) as streamed columns, the palettes, the backdrop line colours, and the course.
const fs = require('fs'), path = require('path');
const C = require('./conv'), L = require('./layers'), { Rom, w16, w24 } = require('./rom');
const { course } = require('./course'), SP = require('./sprpack'), BM = require('./beam'), GX = require('./gx');
const B = path.join(__dirname, '../build');
const TALLY = JSON.parse(fs.readFileSync(path.join(B, 'cards/tally.json'))), TKMAX = TALLY.tkMax;   // (tools/extract-tally.js)
const rom = new Rom(0x84);
const only = process.argv[2] != null ? process.argv[2].split(',').map(Number) : null;   // (`pack.js 0` or `pack.js 0,17,18`)

// a layer → descriptor + tiles + attr + columns in ROM; attr(palette index) gives the map entry's high byte
function putLayer(name, lay, bpp, attrOf) {
  const tiles = lay.tiles.bytes();
  const tAddr = rom.putTiles(tiles);
  const attr = Buffer.from(lay.tiles.tiles.map((_, i) => attrOf(lay.tpal[i] || 0)));
  const aAddr = rom.put(attr.length ? attr : Buffer.alloc(1));
  const colAddr = lay.cols.map(col => {
    const b = Buffer.alloc(1 + col.length * 3); b[0] = col.length;
    col.forEach(([row, n, h, v], i) => { b[1 + i * 3] = row; b.writeUInt16LE(n | (h << 14) | (v << 15), 2 + i * 3); });
    return rom.put(b);
  });
  const cAddr = rom.put(Buffer.concat(colAddr.map(w24)));
  const d = Buffer.alloc(18);
  d.writeUInt16LE(lay.cols.length, 0); d.writeUInt16LE(lay.ncy, 2);
  w24(tAddr).copy(d, 4); w24(aAddr).copy(d, 8); w24(cAddr).copy(d, 12); d.writeUInt16LE(lay.tiles.tiles.length, 16);
  const a = rom.put(d); rom.sym(name, a);
  return a;
}
// --- the set pieces a ride passes (browser scenery.js; tools/extract-scenery.js): on a stage with them the mid strip
// (BG2) is one long strip, the 640-px picture repeated, with the pieces baked in where the camera meets them (they cross
// at the mid's 0.35, not their own speed; a 'stay' piece does not stay). 'far' pieces go under the mid's picture, 'mid'
// pieces over it; their alpha (the mist) is blended with the sky's colour of the line, or the mid's pixel under it, and
// dithered out where it is thin. A piece goes in only if BG1 + BG2 still leave CONTINUE? / GAME OVER their slots
// (stack 1: 575 slots, 184 for the scenes) at every camera place, after merging alike tiles up to MAXE; else it is left out.
const SCN = fs.existsSync(path.join(L.ART, 'scenery.json')) ? JSON.parse(fs.readFileSync(path.join(L.ART, 'scenery.json'))) : null;
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const ST1 = 575, SC_NEED = 184 + 8, MAXE = +(process.env.SCN_MAXE || 64 * 3 * 18 * 18);
// the set pieces' lamps (claude/sfc-ghost-spec.md §22): from extract-scenery.js's 256 frames, the bulbs that blink (a
// 2×2-ish core of two looks, bright and dark) get palette entries of their own (0x8000 + class while palettized) whose
// colour the game switches by the frame (src/lamps.s). A class is a colour pair and a pattern; at most LAMP_MAX entries a
// stage (a pair's bulbs share 2 patterns, taken turn about: still a twinkle). The bulbs' halos stay dark (off).
const ANIM = fs.existsSync(path.join(L.ART, 'scenery-anim.json')) ? JSON.parse(fs.readFileSync(path.join(L.ART, 'scenery-anim.json'))) : {};
const LAMP_MAX = 6;
function lampsOf(th, n) {
  const lum = (v) => { const r = v >>> 24, g = (v >>> 16) & 255, b = (v >>> 8) & 255; return 0.3 * r + 0.59 * g + 0.11 * b; };
  const c15v = (v) => C.c15(v >>> 24, (v >>> 16) & 255, (v >>> 8) & 255);
  const cores = [];
  for (let i = 0; i < n; i++) {
    const A = ANIM[th + '-piece' + i]; if (!A) continue;
    const grp = new Map(); for (const p of A.px) { const k = p[4] + '|' + p[2] + '|' + p[3]; if (!grp.has(k)) grp.set(k, []); grp.get(k).push(p); }
    for (const [k, g] of grp) {
      const [sc, a, b] = k.split('|'), va = +a, vb = +b; if ((va & 255) < 255 || (vb & 255) < 255) continue;
      const on = lum(va) >= lum(vb) ? va : vb, off = on === va ? vb : va; if (lum(on) < 140 || lum(on) - lum(off) < 60) continue;
      const xs = g.map(p => p[0]), ys = g.map(p => p[1]), bw = Math.max(...xs) - Math.min(...xs) + 1, bh = Math.max(...ys) - Math.min(...ys) + 1;
      if (g.length < 2 || g.length > 9 || bw < 2 || bh < 2 || bw > 3 || bh > 3) continue;
      const bits = Buffer.from(sc, 'hex'), ones = [...bits].reduce((t, q) => t + [...q.toString(2)].filter(c => c === '1').length, 0);
      if (ones < 16 || ones > 240) continue;
      // (the pattern as 'on' by frame: bit set = the other look than frame 0's)
      const onBits = Buffer.from(bits); if (on === va) for (let q = 0; q < 32; q++) onBits[q] ^= 0xFF;
      cores.push({ i, px: g.map(p => [p[0], p[1]]), on: c15v(on), off: c15v(off), offRGBA: off, sched: sc, onBits, cx: xs[0], cy: ys[0] });
    }
  }
  // classes: by colour pair (most pixels first), each pair 1-2 patterns, within LAMP_MAX entries
  const pairs = new Map(); for (const c of cores) { const k = c.on + ',' + c.off; if (!pairs.has(k)) pairs.set(k, []); pairs.get(k).push(c); }
  const cls = []; let left = LAMP_MAX;
  for (const cs of [...pairs.values()].sort((a, b) => b.length - a.length)) {
    if (!left) break; const np = Math.min(left, cs.length > 1 ? 2 : 1); left -= np;
    const base = cls.length; for (let q = 0; q < np; q++) cls.push({ on: cs[q].on, off: cs[q].off, onBits: cs[q].onBits, addrs: [] });
    cs.forEach((c, j) => { c.cls = base + (j % np); });
  }
  return { cores: cores.filter(c => c.cls != null), cls };
}
function sceneryMid(st, th, T, world, mid640, grad) {
  const run = st.bossX || st.goal || 3000;
  const W = Math.ceil(((st.x1 + 64) * 90 / 256 + 264) / 8) * 8;
  const base = { w: W, h: 240, data: Buffer.alloc(W * 240 * 4) };
  for (let y = 0; y < 240; y++) for (let x = 0; x < W; x += 640) mid640.data.copy(base.data, (y * W + x) * 4, y * 640 * 4, (y * 640 + Math.min(640, W - x)) * 4);
  const LM = lampsOf(th, T.items.length);
  const pics = T.items.map((it, i) => ({ it, im: { w: it.pw, h: it.ph, data: fs.readFileSync(path.join(L.ART, th + '-piece' + i + '.rgba')) },
    // (its left in the strip: square in the middle of the SFC's view (cart at 64, not the browser's 100) when cam = at × run − 60)
    x: 124 - it.w / 2 - it.ed + Math.floor((it.at * run - 24) * 90 / 256) }));
  // the lamps' halos (their other two-look pixels near a core, on its pattern) dark; the cores opaque
  for (const c of LM.cores) { const P = pics[c.i], A = ANIM[th + '-piece' + c.i];
    for (const p of A.px) if (p[4] === c.sched && Math.abs(p[0] - c.cx) <= 8 && Math.abs(p[1] - c.cy) <= 8) { const v = lumOff(p[2], p[3]), o = (p[1] * P.im.w + p[0]) * 4; P.im.data[o] = v >>> 24; P.im.data[o + 1] = (v >>> 16) & 255; P.im.data[o + 2] = (v >>> 8) & 255; P.im.data[o + 3] = v & 255; } }
  const make = (on) => {
    const im = { w: W, h: 240, data: Buffer.from(base.data), pseudo: new Map() };
    for (const c of LM.cores) if (on.includes(c.i)) { const P = pics[c.i]; for (const [px, py] of c.px) { const X = P.x + px, Y = P.it.y + py; if (X >= 0 && X < W) im.pseudo.set(Y * W + X, 0x8000 + c.cls); } }
    for (const { it, im: p, x: X0 } of pics.filter((_, i) => on.includes(i))) for (let py = 0; py < p.h; py++) for (let px = 0; px < p.w; px++) {
      const po = (py * p.w + px) * 4, a = p.data[po + 3] / 255; if (!a) continue;
      const X = X0 + px, Y = it.y + py; if (X < 0 || X >= W) continue;
      const o = (Y * W + X) * 4, m = im.data[o + 3] >= 128;
      if (T.layer === 'far' && m) continue;
      const u = m ? [im.data[o], im.data[o + 1], im.data[o + 2]] : C.rgbOf(grad[Math.min(239, Y)]);
      if (!m && a < 0.12 + 0.55 * BAYER[(Y & 3) * 4 + (X & 3)] / 16) continue;
      const k = Math.min(1, a * 1.25);
      for (let c = 0; c < 3; c++) im.data[o + c] = Math.round(p.data[po + c] * k + u[c] * (1 - k));
      im.data[o + 3] = 255;
    }
    return im;
  };
  // BG1 + BG2 slots from stack 1 per camera place (BG1 has 255 of its own)
  const winU = (cols, j) => { const u = new Set(); for (let k = j; k < j + 34 && k < cols.length; k++) for (const e of cols[k]) u.add(e[1]); return u.size; };
  const wU = world.cols.map((_, j) => Math.max(0, winU(world.cols, j) - 255));
  const need = (cols) => { const mU = new Map(); let mx = 0;
    for (let c = Math.max(0, st.X0 + 36); c <= st.x1; c += 8) { const j = ((c * 90) >> 8) >> 3, wj = (c - st.X0) >> 3; if (!mU.has(j)) mU.set(j, winU(cols, j)); mx = Math.max(mx, (wU[Math.min(wU.length - 1, Math.max(0, wj))] || 0) + mU.get(j)); }
    return mx; };
  // (4 palettes, 3-6: BG palette 7 is the stage card's caption gold and the tally's)
  const cut = (im) => L.cutLayer(im, { bpp: 4, npal: 4, ncol: 15 });
  const cap = ST1 - SC_NEED;
  let lay = cut(make([])), on = [];
  const n0 = need(lay.cols);
  for (let i = 0; i < pics.length; i++) {
    const tryOn = [...on, i], t = cut(make(tryOn));
    const r = need(t.cols) <= cap ? 0 : L.reduceTiles(t, (cols) => need(cols) <= cap, 4, MAXE);
    console.log('  piece', i, r < 0 ? 'left out' : 'in' + (r ? ' (' + r + ' tiles merged)' : ''));
    if (r >= 0) { on = tryOn; lay = t; }
  }
  if (process.env.SCN_DUMP) {   // (a look at the strip as the SFC will show it: build/art/<theme>-long.rgba, W × 240)
    const out = Buffer.alloc(W * 240 * 4);
    lay.cols.forEach((col, cx) => { for (const [cy, n, h, v] of col) { const b = lay.tiles.tiles[n], pal = lay.pals[lay.tpal[n] || 0];
      for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { let q = 0; for (let k = 0; k < 4; k++) q |= ((b[(k >> 1) * 16 + y * 2 + (k & 1)] >> (7 - x)) & 1) << k; if (!q) continue;
        const X = cx * 8 + (h ? 7 - x : x), Y = cy * 8 + (v ? 7 - y : y), rgb = C.rgbOf(pal[q - 1]), o = (Y * W + X) * 4; out[o] = rgb[0]; out[o + 1] = rgb[1]; out[o + 2] = rgb[2]; out[o + 3] = 255; } } });
    fs.writeFileSync(path.join(L.ART, th + '-long.rgba'), out); fs.writeFileSync(path.join(L.ART, th + '-long.json'), JSON.stringify({ W, xs: pics.map(p => p.x), ws: pics.map(p => p.it.pw), on })); }
  console.log('  scenery: stack 1 at most', n0, '→', need(lay.cols), 'of', cap, 'pieces', on.join(',') || '-');
  // the lamps' entries: where each class landed in palettes 3-6, then its colour there off (the game sets it by the frame)
  lay.lamps = LM.cls.map((c, k) => { lay.pals.forEach((pl, p) => pl.forEach((v, j) => { if (v === 0x8000 + k) { c.addrs.push((3 + p) * 16 + j + 1); pl[j] = c.off; } })); return c; }).filter(c => c.addrs.length);
  console.log('  lamps', lay.lamps.length, 'classes', lay.lamps.map(c => c.addrs.length).join(','), 'cores', LM.cores.filter(c => on.includes(c.i)).length);
  return on.length ? lay : null;
}
const lumOff = (a, b) => { const lum = (v) => 0.3 * (v >>> 24) + 0.59 * ((v >>> 16) & 255) + 0.11 * ((v >>> 8) & 255); return lum(a) <= lum(b) ? a : b; };
const palBuf = (pals, n) => Buffer.concat(pals.map(p => { const b = Buffer.alloc(n * 2); p.forEach((c, i) => b.writeUInt16LE(c, (i + 1) * 2)); return b; }));

// the midway's track stages (1, the bonus and the tutorial's 10 lessons: the same picture set, 404 colours) share one world
// tile set and palette: each has its own columns over the same tiles (~7,000 tiles → one set)
const WSHARE = [0, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26]; let shW = null;
const sharedWorld = (s) => (shW || (shW = L.cutLayers(WSHARE.map(i => { const st = JSON.parse(fs.readFileSync(path.join(L.ART, 'stage' + i + '.json'))); return L.readImg('world' + i, st.world.w, st.world.h); }), { bpp: 4, npal: 1, ncol: 15 })))[WSHARE.indexOf(s)];
const NSTG = 27, list = only || [...Array(NSTG).keys()];   // (16: the bonus stage GHOST PARADE; 17-26: the tutorial's lessons)
const MID_PALS = [];
const stageHdr = [], lampHdr = [];
for (const s of list) {
  const st = JSON.parse(fs.readFileSync(path.join(L.ART, 'stage' + s + '.json')));
  const th = st.theme, P = 'S' + s + '_';
  // --- world (BG1): one palette, CGRAM palette 2
  const world = WSHARE.includes(s) ? sharedWorld(s) : L.cutLayer(L.readImg('world' + s, st.world.w, st.world.h), { bpp: 4, npal: 1, ncol: 15 });
  const H = {}; H.world = putLayer(P + 'WORLD', world, 4, () => 2 << 2);
  // --- mid (BG2): palettes 3-7
  // a theme with no mid strip shows its far strip on BG2 instead (4bpp: the hall's mirrors, the big top's stands)
  let mid = L.cutLayer(L.readImg(th + '-mid', 640, 240), { bpp: 4, npal: 5, ncol: 15 });
  const farMid = mid.tiles.tiles.length === 0;
  if (farMid) mid = L.cutLayer(L.readImg(th + '-far', 640, 240), { bpp: 4, npal: 5, ncol: 15 });
  // the midway's string lights (browser drawAmbient 'midway': 6 strings of 9 a 540 at parallax 0.5, every other one a
  // 3×3 bulb in 'pmxC' by (i + k) % 4, 'l' when (i + k + (f >> 4)) % 4 = 0): here 7 strings across the mid's 640 at its
  // 0.35, the bulbs on four colours of their own (0x8000 + class) that src/lamps.s lights by the frame
  let midLamps = null;
  if (th === 'midway' && !farMid) {
    const img = L.readImg(th + '-mid', 640, 240); img.pseudo = new Map();
    const rgb = (k) => SP.PAL[k], put = (x, y, k) => { if (y < 0 || y >= 240) return; x = ((x % 640) + 640) % 640; const o = (y * 640 + x) * 4, c = rgb(k); img.data[o] = c[0]; img.data[o + 1] = c[1]; img.data[o + 2] = c[2]; img.data[o + 3] = 255; };
    for (let k = 0; k < 7; k++) { const x0 = Math.round(k * 640 / 7) + 20;
      for (let i = 0; i < 9; i++) { const x = x0 + i * 10, y = 12 + 30 + Math.round(Math.sin(i / 8 * Math.PI) * 10); put(x, y, '1');
        if (i % 2 === 0) for (let dy = 1; dy <= 3; dy++) for (let dx = -1; dx <= 1; dx++) { put(x + dx, y + dy, 'pmxC'[(i + k) % 4]); img.pseudo.set((y + dy) * 640 + ((x + dx) % 640 + 640) % 640, 0x8000 + (i + k) % 4); } } }
    mid = L.cutLayer(img, { bpp: 4, npal: 5, ncol: 15 });
    midLamps = [0, 1, 2, 3].map(c => { const onBits = Buffer.alloc(32); for (let f = 0; f < 256; f++) if (((c + (f >> 4)) & 3) === 0) onBits[f >> 3] |= 1 << (f & 7);
      return { on: C.c15(...rgb('l')), off: C.c15(...rgb('pmxC'[c])), onBits, addrs: [] }; });
    midLamps.forEach((c, k) => mid.pals.forEach((pl, p) => pl.forEach((v, j) => { if (v === 0x8000 + k) { c.addrs.push((3 + p) * 16 + j + 1); pl[j] = c.off; } })));
    console.log('  string lights: entries', midLamps.map(c => c.addrs.length).join(','));
  }
  let longMid = false;
  if (!farMid && SCN && SCN.themes[th]) { const r = sceneryMid(st, th, SCN.themes[th], world, L.readImg(th + '-mid', 640, 240), L.smoothSky(L.splitSky(L.readImg(th + '-sky', 320, 240)).grad, th)); if (r) { mid = r; longMid = true; } }
  H.mid = putLayer(P + 'MID', mid, 4, (p) => (3 + p) << 2);
  // --- sky + far (BG3, 2bpp): the backdrop takes the sky's bands; the top of the sky stays put, the far strip scrolls
  // (a theme with <th>-farfull, extract.js: its sky, gears and well laid into one far strip, shown from the screen's
  // top: no fixed sky, stage flag 128)
  const RIDES = ['midway', 'carousel', 'ferris'];   // (extract.js: the rides in a full far strip; not in a lesson, whose caption sits on the fixed sky)
  const TENT = th === 'circus' ? require('./tent').tent() : null;   // (the big top's canvas, drawn again for BG3: tools/tent.js)
  const fullFar = !!TENT || (fs.existsSync(path.join(L.ART, th + '-farfull.rgba')) && !(s >= 17 && RIDES.includes(th)));
  const sky = L.splitSky(L.readImg(th + '-sky', 320, 240));
  const g0 = sky.grad; sky.grad = L.smoothSky(g0, th); L.reblendSky(sky.rest, g0, sky.grad, sky.grad.stops || []);   // (the colour pass: the bands as one smooth gradient, layers.js)
  const farRides = fullFar && RIDES.includes(th);   // (extract.js: the rides in the full far strip, the sky laid in here)
  if (fullFar && !farRides) sky.rest.data.fill(0);
  // (the moon's halo on fixed shades: layers.js; twice, as the sky's top cuts its rows from line 0 and the far strip below
  // from line 2 (strip y 80 = sky y 66): each on its own grid)
  const restFar = { w: sky.rest.w, h: sky.rest.h, data: Buffer.from(sky.rest.data) };
  const moonCut = fullFar ? null : 66;   // (the fixed sky's last line: the halo fades out above it, layers.js)
  const moonPals = fullFar && !farRides ? null : L.moonHalo(sky.rest, sky.grad, th, 240, 0, moonCut);
  if (moonPals) L.moonHalo(restFar, sky.grad, th, 240, 2, moonCut); else restFar.data = sky.rest.data;
  let far = TENT ? TENT.img : L.readImg(fullFar ? th + '-farfull' : th + '-far', 640, 240);
  if (th === 'carousel' && fullFar) far = require('./carousel').redraw(far, L.readImg(th + '-far', 640, 240));   // (the carousel drawn again for BG3: tools/carousel.js)
  const SKYROWS = 12, F0 = fullFar ? 0 : 10;            // sky region: map rows 0-11; far region: strip rows 10-29 (0-29)
  const comp = { w: 640, h: 240, data: Buffer.alloc(640 * 240 * 4) };
  for (let y = 0; y < 240; y++) for (let x = 0; x < 640; x++) {
    const o = (y * 640 + x) * 4;
    const sy = y - 14, hidden = (d, q) => sy >= 0 && sy < 240 && g0[sy] !== sky.grad[sy] && C.c15(d[q], d[q + 1], d[q + 2]) === g0[sy];   // (a pixel of the old band's colour showed nothing: now the gradient shows)
    if (!farMid && far.data[o + 3] >= 128 && !hidden(far.data, o)) { far.data.copy(comp.data, o, o, o + 4); continue; }
    if (sy < 0 || sy >= 240) continue;
    const so = (sy * 320 + (x % 320)) * 4; if (restFar.data[so + 3] >= 128) restFar.data.copy(comp.data, o, so, so + 4);
  }
  if (TENT) { TENT.img.data.copy(comp.data); sky.grad = TENT.grad; }
  const farCut = { w: 640, h: (fullFar ? 28 : 30 - F0) * 8,   // (full: map rows 4-31, below the HUD's 0-3)
                  data: comp.data.subarray(F0 * 640 * 32 * 0 + F0 * 8 * 640 * 4) };
  const skyTop = { w: 256, h: SKYROWS * 8, data: Buffer.alloc(256 * SKYROWS * 8 * 4) };
  if (!fullFar) for (let y = 0; y < SKYROWS * 8; y++) sky.rest.data.copy(skyTop.data, y * 256 * 4, (y * 320 + 32) * 4, (y * 320 + 288) * 4);
  // both share BG3's six palettes: cut them together so the palettes are shared
  const both = { w: 640 + 256, h: Math.max(farCut.h, skyTop.h), data: null };
  both.data = Buffer.alloc(both.w * both.h * 4);
  for (let y = 0; y < farCut.h; y++) farCut.data.copy(both.data, y * both.w * 4, y * 640 * 4, (y + 1) * 640 * 4);
  for (let y = 0; y < skyTop.h; y++) skyTop.data.copy(both.data, (y * both.w + 640) * 4, y * 256 * 4, (y + 1) * 256 * 4);
  const fixed3 = (moonPals || []).concat(th === 'carousel' && fullFar ? [require('./carousel').PAL.map(c => C.c15(...c))] : []);   // (the carousel's own colours: tools/carousel.js)
  const bg3 = L.cutLayer(both, { bpp: 2, npal: 6, ncol: 3, fixed: fixed3.length ? fixed3 : undefined });
  // far and sky share BG3's slots 1-415 (416-511 are the HUD's): the sky stays in whole, the far strip a window of
  // 34 columns at a time; a theme with too many tiles (clouds, stars) has its most alike tiles merged
  const BG3_SLOTS = 415, winMax = (cols, w, cyc) => { let m = 0; const n = cols.length; for (let c = 0; c < (cyc ? n : Math.max(1, n - w)); c++) { const u = new Set(); for (let k = 0; k < w; k++) { const cc = cyc ? (c + k) % n : c + k; if (cc < n) for (const e of cols[cc]) u.add(e[1]); } m = Math.max(m, u.size); } return m; };
  const bg3Fits = (cols) => { const sk = new Set(); for (const c of cols.slice(80, 112)) for (const e of c) sk.add(e[1]); const fw = winMax(cols.slice(0, 80), 34, true); let both = 0; for (let c = 0; c < 80; c++) { const u = new Set(sk); for (let k = 0; k < 34; k++) for (const e of cols[(c + k) % 80]) u.add(e[1]); both = Math.max(both, u.size); } bg3Fits.both = both; return both <= BG3_SLOTS; };
  const nm = L.reduceTiles(bg3, bg3Fits, 2); if (nm) console.log('  bg3: merged', nm, 'tiles to fit');
  const farL = Object.assign({}, bg3, { cols: bg3.cols.slice(0, 80) });
  const skyL = Object.assign({}, bg3, { cols: bg3.cols.slice(80, 112) });
  // one tile set for both: descriptors point at the same tiles (the sky's 32 columns are a second descriptor)
  const tAddr = rom.putTiles(bg3.tiles.bytes());
  const attr = Buffer.from(bg3.tiles.tiles.map((_, i) => (bg3.tpal[i] || 0) << 2));
  const aAddr = rom.put(attr);
  for (const [nm, lay] of [['FAR', farL], ['SKY', skyL]]) {
    const colAddr = lay.cols.map(col => { const b = Buffer.alloc(1 + col.length * 3); b[0] = col.length; col.forEach(([row, n, h, v], i) => { b[1 + i * 3] = row; b.writeUInt16LE(n | (h << 14) | (v << 15), 2 + i * 3); }); return rom.put(b); });
    const cAddr = rom.put(Buffer.concat(colAddr.map(w24)));
    const d = Buffer.alloc(18); d.writeUInt16LE(lay.cols.length, 0); d.writeUInt16LE(lay.ncy, 2); w24(tAddr).copy(d, 4); w24(aAddr).copy(d, 8); w24(cAddr).copy(d, 12); d.writeUInt16LE(bg3.tiles.tiles.length, 16);
    rom.sym(P + nm, H[nm.toLowerCase()] = rom.put(d));
  }
  // --- palettes: CGRAM 0-31 (BG3: 6 palettes of 3 + 2 for the HUD), 32-47 world, 48-127 mid
  const cg = Buffer.alloc(256);
  palBuf(bg3.pals.slice(0, 6), 4).copy(cg, 0);
  palBuf(world.pals, 16).copy(cg, 64);
  palBuf(mid.pals, 16).copy(cg, 96);
  rom.sym(P + 'PAL', H.pal = rom.put(cg));
  // --- backdrop colours, one per sky row (240)
  // as HDMA data for the backdrop (CGADD 0, 0, colour): black, the HUD's separator ('2'), then the 240 sky rows
  const gb = Buffer.alloc(8 + 240 * 4 + 4); gb.writeUInt16LE(C.c15(...SP.PAL['2']), 6); gb.writeUInt16LE(C.c15(...SP.PAL['1']), 8 + 240 * 4 + 2);  // + the stage card's caption band ('1')
  sky.grad.forEach((c, i) => gb.writeUInt16LE(c, 8 + i * 4 + 2));
  rom.sym(P + 'GRAD', H.grad = rom.put(gb));
  // --- the course
  const co = course(st, b => rom.put(b));
  for (const k of ['rails', 'spawns', 'cps', 'items', 'waves']) H[k] = rom.put(co[k]);
  // --- the stage header (claude/sfc-ghost-spec.md §4): 24-bit pointers, then numbers
  const hd = Buffer.alloc(64), PTRS = ['world', 'mid', 'far', 'sky', 'pal', 'grad', 'rails', 'spawns', 'cps', 'items', 'waves'];
  PTRS.forEach((k, i) => hd.writeUIntLE(H[k], i * 3, 3));
  const n16 = (v, o) => hd.writeUInt16LE(Math.round(v) & 0xFFFF, o);
  n16(st.X0, 33); n16(st.H, 35); n16(st.goal || 0, 37); n16(st.x1, 39);
  n16(st.cruise * 256, 41); n16(st.fast * 256, 43); n16(st.slow * 256, 45);
  const KM = require('./course').KINDS; let km = 0; for (const w of st.waves) if (KM[w[1]] < 9) km |= 1 << KM[w[1]];
  n16(km, 55);
  { const nb = Buffer.from(st.name + '\0', 'latin1'); hd.writeUIntLE(rom.put(nb), 57, 3); } n16(st.par || 0, 60); n16(TKMAX[s] || 0, 62);
  n16(st.total || 0, 47); n16((st.dark ? 1 : 0) | (st.boss ? 2 : 0) | (farMid ? 4 : 0) | (longMid ? 8 : 0) | (fullFar ? 128 : 0) | ((['ring', 'clock', 'storm', 'manor'].indexOf(st.boss) + 1) << 4), 49); n16(st.bossX || 0, 51); n16(st.lap || 0, 53);
  stageHdr[s] = rom.put(hd); rom.sym(P + 'HDR', stageHdr[s]);
  // the lamps (src/lamps.s): n, then per class on, off (BGR555), the pattern (32 bytes, bit f & 7 of byte f >> 3: on), the
  // CGRAM entries (count, then each)
  const lamps = longMid ? mid.lamps : midLamps;
  if (lamps && lamps.length) { const parts = [Buffer.from([lamps.length])];
    for (const c of lamps) { const b = Buffer.alloc(4); b.writeUInt16LE(c.on, 0); b.writeUInt16LE(c.off, 2); parts.push(b, c.onBits, Buffer.from([c.addrs.length, ...c.addrs])); }
    lampHdr[s] = rom.put(Buffer.concat(parts)); }
  rom.sym(P + 'WORLDX0', st.X0 & 0xFFFF);
  rom.sym(P + 'WORLDTILES', world.tiles.tiles.length);
  rom.sym(P + 'MIDTILES', mid.tiles.tiles.length);
  rom.sym(P + 'BG3TILES', bg3.tiles.tiles.length);
  const skyU = new Set(); for (const c of skyL.cols) for (const e of c) skyU.add(e[1]);
  bg3Fits(bg3.cols); console.log('  bg3 sky+far at most', bg3Fits.both); if (s >= 17 && bg3Fits.both >= require('./tut').CAP_SLOT) throw new Error('lesson ' + s + ': BG3 slots over the caption\'s'); console.log('  window: world', winMax(world.cols, 34, false), 'mid', winMax(mid.cols, 34, !longMid), 'far', winMax(farL.cols, 34, true), 'sky', skyU.size);
  MID_PALS[s] = mid.pals.length;   // (the stage card's NEW! plate takes BG palette 7: src/plate.s)
  console.log('stage', s, th, 'world', world.tiles.tiles.length, 'mid', mid.tiles.tiles.length, 'bg3', bg3.tiles.tiles.length, 'pal', world.pals.length, mid.pals.length, bg3.pals.length);
}
// the stage table
const tb = Buffer.alloc(NSTG * 3); stageHdr.forEach((a, i) => tb.writeUIntLE(a || stageHdr[list[0]], i * 3, 3)); rom.sym('STAGES', rom.put(tb));
{ const lb = Buffer.alloc(NSTG * 3); lampHdr.forEach((a, i) => a && lb.writeUIntLE(a, i * 3, 3)); rom.sym('LAMPS', rom.put(lb)); }
// --- sprites: per group a palette block (16 colours × palettes) and a frame pointer table (3 bytes a frame)
let stellaPals = null, cartPals = null; const MIX = require('./misc');
for (const g of ['stella', 'cart', 'arm', 'ghosts']) {
  const r = SP.packGroup(SP.load(g), g === 'arm' ? { pals: [GX.ARM_PAL] } : undefined), G = g.toUpperCase();   // (the arm's palette carries the ghosts' extras' colours too)
  if (g === 'stella') stellaPals = r.palKeys;
  if (g === 'cart') { cartPals = r.palKeys; if (r.pal.length !== 1) throw new Error('ouch: the cart in one palette'); }
  if (g === 'cart' && (r.palKeys[0][MIX.idx7('m') - 1] !== 'p' || r.palKeys[0][MIX.idx7('7') - 1] !== '7')) throw new Error('the cart\'s palette: the knob tile in it is no longer the lit warning lamp (things.s LampDraw)');
  const pb = Buffer.alloc(32 * r.pal.length); r.pal.forEach((p, i) => p.forEach((c, j) => pb.writeUInt16LE(c, i * 32 + (j + 1) * 2)));
  rom.sym('SPR_' + G + '_PAL', rom.put(pb));
  // the dark stages' ghosts (src/play.s, card.s: st_flags 1): their colours at GH_DK, so that with the dark's colour
  // math (beam.s DkGrey) they sink further into it (こあ 2026-12-19「暗い面：敵はもう少し暗くて良いです」)
  // Palette 4's 'E' (the sitter's only) is the balloon's 'u' there: an unlit balloon is drawn in palettes 4-7 on a
  // dark stage (gx.js 'bal|dk', enemy.s EnBack), not in the bright palette 3 (こあ 2026-12-19「ピンクの風船だけ暗さが弱い」)
  if (g === 'ghosts') { const GH_DK = 0.8, db = Buffer.alloc(pb.length), [ko, kn] = GX.DK_SWAP, si = r.palKeys[0].indexOf(ko);
    if (si < 0) throw new Error('dark stages: no ' + ko + ' in the ghosts\' palette 4');
    const dkk = new Set(); for (const fn of fs.readdirSync(L.ART).filter(n => /^stage\d+\.json$/.test(n))) { const st = JSON.parse(fs.readFileSync(path.join(L.ART, fn))); if (st.dark) for (const w of st.waves) dkk.add(w[1] === 'balloon' ? 'bal' : w[1]); }
    const by = GX.usesKey([...dkk], ko); if (by) throw new Error('dark stages: ' + by + ' uses ' + ko + ', the dark balloon\'s slot');
    const pd = Buffer.from(pb); pd.writeUInt16LE(C.c15(...SP.PAL[kn]), (si + 1) * 2);
    for (let i = 0; i < pd.length; i += 2) { const v = pd.readUInt16LE(i), ch = [v & 31, (v >> 5) & 31, (v >> 10) & 31].map(c => Math.round(c * GH_DK)); db.writeUInt16LE(ch[0] | ch[1] << 5 | ch[2] << 10, i); } rom.sym('SPR_GHOSTS_PAL_DK', rom.put(db)); }
  const fa = r.frames.map(f => rom.put(f));
  rom.sym('SPR_' + G, rom.put(Buffer.concat(fa.map(w24))));
  if (g !== 'ghosts') { if (r.maxPieces > 8) throw new Error(g + ' frame over 8 pieces'); rom.sym(G + '_MAXP', r.maxPieces); }   // (boss.s CacheInit lends the rest)
  console.log('sprites', g, r.frames.length, 'frames, palettes', r.pal.length, 'max pieces', r.maxPieces);
}
// --- tables for the code: the cart's lean (rail slope → frame), in the air (|vy|/vx × 64 → frame), the shoulder
const angS = Buffer.alloc(201); for (let i = -100; i <= 100; i++) angS.writeInt8(Math.round(Math.atan(i * 4 / 256) / 0.09), i + 100);
rom.sym('TAB_ANGS', rom.put(angS));
const angA = Buffer.alloc(128); for (let i = 0; i < 128; i++) angA.writeInt8(Math.round(Math.min(0.5, Math.atan(i / 64) * 0.6) / 0.09), i);
rom.sym('TAB_ANGA', rom.put(angA));
const arm = Buffer.alloc(23 * 2); for (let k = -11; k <= 11; k++) { const a = k * 0.09, c = Math.cos(a), s = Math.sin(a); arm.writeInt8(Math.round(2 * c + 8 * s), (k + 11) * 2); arm.writeInt8(Math.round(2 * s - 8 * c) - 7, (k + 11) * 2 + 1); }
rom.sym('TAB_ARM', rom.put(arm));
// --- the flashlight: its shapes (tools/beam.js), the lamp's place per aim step, the flicker
const bsh = BM.shapesGame().map(b => rom.put(b));
rom.sym('BEAM_IDX', rom.put(Buffer.concat(bsh.map(w24))));
rom.sym('BEAM_DIP', rom.put(BM.dipTable()));
const lamp = Buffer.alloc(BM.NAIM * 2); for (let i = 0; i < BM.NAIM; i++) { const a = BM.A0 + i * BM.DA; lamp.writeInt8(Math.round(3 + Math.cos(a) * 10), i * 2); lamp.writeInt8(Math.round(-18 + Math.sin(a) * 10), i * 2 + 1); }
rom.sym('TAB_LAMP', rom.put(lamp));
const fl = Buffer.alloc(256); for (let f = 0; f < 256; f++) fl[f] = Math.round(32 * (0.96 + 0.03 * Math.sin(f * 0.23) * Math.sin(f * 0.071 + 1) + 0.015 * Math.sin(f * 1.7)));
rom.sym('TAB_FLICK', rom.put(fl));
// the game palette as constants C_<key> (15-bit)
for (const k in SP.PAL) rom.sym('C_' + k, C.c15(...SP.PAL[k]));
// the arcade font (core.js G7, 7×7 in an 8×8 cell): glyph g = ASCII 32-95 → 0-63, then 64 ★, 65 the clock, 66 a ghost,
// 67 ♥, 68 ↑, 69 ↓; 8 bytes a glyph, a row a byte (bit 7 = the left column)
{ const CORE = fs.readFileSync(path.join(__dirname, '../../../bitbox/js/core.js'), 'utf8'), G7 = JSON.parse(CORE.match(/const G7 = (\{.*?\});/)[1]);
  const ICON = { 65: '.#####.#..#..##..#..##..##.##.....##.....#.#####.', 66: '.#####.##.#.#.#######################.#.#.#' };
  const f = Buffer.alloc(70 * 8);
  for (let gi = 0; gi < 70; gi++) {
    const ch = gi < 64 ? String.fromCharCode(32 + gi) : { 64: '★', 67: '♥', 68: '↑', 69: '↓' }[gi];
    let bits = ICON[gi] || (ch && G7[ch]); if (gi === 66) bits = '.#####.' + '#######' + '#.##.##' + '#######' + '#######' + '#######' + '#.#.#.#';
    if (!bits) continue; for (let r = 0; r < 7; r++) for (let c = 0; c < 7; c++) if (bits[r * 7 + c] === '#') f[gi * 8 + r] |= 0x80 >> c;
  }
  rom.sym('FONT7', rom.put(f)); }
// the small things (tools/misc.js): sprite palettes 6-7, the 8×8 tiles (TL_<name> = tile in MISC_SM), the font's
// maps (TXT_A/B/D: ASCII − 32 → tile, $FF none), the items' frames, the checkpoint's frames (pennant 0-21, plates 22-24)
const MI = require('./misc');
let smallNames;
{ const M = MI.build(stellaPals); smallNames = M.small.names; rom.sym('LIFE_PAL', M.small.lifePal);
  rom.sym('MISC_PAL', rom.put(M.pal));
  rom.sym('MISC_SM', rom.put(Buffer.concat(M.small.tiles))); rom.sym('MISC_SMN', M.small.tiles.length);
  for (const n in M.small.names) rom.sym('TL_' + n.replace(/[^A-Za-z0-9]/g, c => '_' + c.charCodeAt(0)), M.small.names[n]);
  for (const s in M.small.maps) rom.sym('TXT_' + s, rom.put(M.small.maps[s]));
  for (const [nm, r] of [['ITEMS', M.items], ['CP', M.cp]]) { const fa = r.frames.map(f => rom.put(f)); rom.sym('SPR_' + nm, rom.put(Buffer.concat(fa.map(w24)))); console.log('misc', nm, r.frames.length, 'frames, max pieces', r.maxPieces); }
  console.log('small tiles', M.small.tiles.length); }
// the capture ring (game.js drawGhost: n of 24 dots at radius 8 / 9 / 10 / 12, clockwise from the top): a 16×16 piece per
// radius, quadrant (top-right, bottom-right, bottom-left, top-left; its top-left at the ring's centre + RING_O) and fill 1..6
{ const XI = MI.idx7('x');
  const O = [[0, -15], [0, 0], [-15, 0], [-15, -15]], out = [];
  [8, 9, 10, 12].forEach(rr => O.forEach(([ox, oy], q) => { for (let m = 1; m <= 6; m++) {
    const px = new Set(); for (let i = q * 6; i < q * 6 + m; i++) { const a = -Math.PI / 2 + i / 24 * Math.PI * 2, x = Math.round(Math.cos(a) * rr) - ox, y = Math.round(Math.sin(a) * rr) - oy; if (x < 0 || y < 0 || x > 15 || y > 15) throw new Error('ring dot'); px.add(x + ',' + y); }
    const b = Buffer.alloc(128), tile = (x0, y0, o) => { for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) if (px.has((x0 + x) + ',' + (y0 + y))) for (let bp = 0; bp < 4; bp++) if (XI >> bp & 1) b[o + (bp >> 1) * 16 + y * 2 + (bp & 1)] |= 0x80 >> x; };
    tile(0, 0, 0); tile(8, 0, 32); tile(0, 8, 64); tile(8, 8, 96); out.push(b); } }));
  rom.sym('RING_PCS', rom.put(Buffer.concat(out))); }
// the ghosts' frames (tools/sprites.js 'ghosts': per face 0, 1, lit, caught ×0.75 / 0.5 / 0.3) and their numbers
{ const G = JSON.parse(fs.readFileSync(path.join(B, 'spr/ghosts.json'))).map(f => f.k), t = Buffer.alloc(9 * 6);
  ['sheet', 'pop', 'imp', 'peek', 'bal', 'splash', 'comet', 'frame', 'spider'].forEach((k, i) => { const f = n => G.indexOf(k + n); const f1 = f('1') >= 0 ? f('1') : f('0'); [f('0'), f1, f('_lit'), f('_c0.75'), f('_c0.5'), f('_c0.3')].forEach((v, j) => t[i * 6 + j] = v); });
  rom.sym('TAB_GFR', rom.put(t)); }
// the ghosts' extras (tools/gx.js): per kind 0-11 (course.js KINDS) its 8×8 tiles as a frame of 16×16 pieces for
// FrameUpload (GX_SETS, 24-bit, 0 none: n, n × 3 unused, the pieces' top halves then their bottom halves by rows of 8;
// tile t of the set is piece t >> 2, (t & 3) → +0, +1, +16, +17) and its frames (GX_FR: a table of 24-bit pointers per
// kind; a frame: n, n × (dx, dy, attr, tile), m; a dynamic one (the cog, the hand, the ripples) then its own m tiles).
// GXF_<KIND>_<NAME>: a frame's number in its kind.
{ const X = GX.extras(), sets = Buffer.alloc(12 * 3), frs = Buffer.alloc(12 * 3);
  for (const kn in X.kinds) {
    const k = X.KN[kn], K = X.kinds[kn], np = Math.ceil(K.tiles.length / 4);
    if (np > 8) throw new Error('gx ' + kn + ': ' + np + ' pieces (a set must fit one row)');
    if (np) { const head = Buffer.alloc(1 + np * 3); head[0] = np; const top = [], bot = [];
      for (let j = 0; j < np; j++) { const t = i => K.tiles[j * 4 + i] || Buffer.alloc(32); top.push(t(0), t(1)); bot.push(t(2), t(3)); }
      w24(rom.put(Buffer.concat([head, ...top, ...bot]))).copy(sets, k * 3); }
    const fa = K.frames.map(f => rom.put(f.tiles ? Buffer.concat([f.buf, ...f.tiles]) : f.buf));
    w24(rom.put(Buffer.concat(fa.map(w24)))).copy(frs, k * 3);
    K.frames.forEach((f, i) => rom.sym('GXF_' + kn.toUpperCase() + '_' + f.name.toUpperCase().replace(/-/g, 'M').replace(/[^A-Z0-9]/g, '_'), i));
    console.log('gx', kn, 'tiles', K.tiles.length, 'pieces', np, 'frames', K.frames.length);
  }
  rom.sym('GX_SETS', rom.put(sets)); rom.sym('GX_FR', rom.put(frs));
  // the hand's frame per height (0-16) and heat: the height shown or the next lower one there is, $FF none (first
  // finger still); and at 16, per heat, the finger at −1, 0, +1
  const KH = X.kinds.hand, fi = n => KH.frames.findIndex(f => f.name === n), hf = Buffer.alloc(17 * 2, 0xFF), h16 = Buffer.alloc(6);
  for (let h = 0; h <= 16; h++) for (const hot of [0, 1]) { const hs = GX.HAND_H.filter(v => v <= h); if (hs.length) hf[h * 2 + hot] = fi('h' + hs[hs.length - 1] + '_' + hot + '_1'); }
  for (const hot of [0, 1]) for (let w = 0; w < 3; w++) h16[hot * 3 + w] = fi('h16_' + hot + '_' + w);
  rom.sym('TAB_HANDF', rom.put(hf)); rom.sym('TAB_HAND16', rom.put(h16)); }
// per stage the ghost kinds to load (ghost.s GhostLoad), in this order: the boss's own (its popcorn: GK_KEEP of them),
// then the rest by their last wave, latest first (they go into the first rows, which stay the ghosts' when a boss
// takes the others): GK_ORDER 16 × 14 bytes (n kept, kinds …, $FF); then the same for ARCADE (mode.s), the peekaboo
// added last where the stage has none
{ const KM = require('./course').KINDS, KEEP = { ring: 'pop', manor: 'sheet' }, ord = Buffer.alloc(43 * 14, 0xFF);
  for (let s = 0; s < 27; s++) {
    const st = JSON.parse(fs.readFileSync(path.join(L.ART, 'stage' + s + '.json'))), last = {};
    for (const w of st.waves) { const k = KM[w[1]]; last[k] = Math.max(last[k] == null ? -1e9 : last[k], w[0]); }
    const keep = st.boss && KEEP[st.boss] != null && last[KM[KEEP[st.boss]]] != null ? [KM[KEEP[st.boss]]] : [];
    const rest = Object.keys(last).map(Number).filter(k => !keep.includes(k)).sort((a, b) => last[b] - last[a]);
    if (s >= 16) { const r = s === 16 ? 32 : 33 + s - 17; ord[r * 14] = 0; keep.concat(rest).forEach((k, i) => ord[r * 14 + 1 + i] = k); continue; }   // (the bonus stage: row 32; the lessons 33-42)
    ord[s * 14] = keep.length; keep.concat(rest).forEach((k, i) => ord[s * 14 + 1 + i] = k);
    const arc = keep.concat(rest); if (!arc.includes(KM.peek)) arc.push(KM.peek);
    ord[(16 + s) * 14] = keep.length; arc.forEach((k, i) => ord[(16 + s) * 14 + 1 + i] = k);
  }
  rom.sym('GK_ORDER', rom.put(ord)); }
// a firework's burst (drawShot 'shell', t 41-51): per radius step (r = 2 … 22) its 16 dots (dx, dy)
{ const b = Buffer.alloc(11 * 32); for (let j = 0; j < 11; j++) { const r = (j + 1) * 2; for (let a = 0; a < 16; a++) { const t = a / 16 * Math.PI * 2; b.writeInt8(Math.round(Math.cos(t) * r), j * 32 + a * 2); b.writeInt8(Math.round(Math.sin(t) * r), j * 32 + a * 2 + 1); } }
  rom.sym('TAB_BURST', rom.put(b)); }
// the dangler's yo-yo (stepGhosts 'spider'): per frame c of its 140 the y below its perch (hy), × 64
{ const b = Buffer.alloc(140 * 2); for (let c = 0; c < 140; c++) { const v = c < 50 ? Math.sin(c / 8) * 2 : c < 68 ? 49 * ((c - 50) / 18) ** 2 : c < 104 ? 49 : 49 - 49 * ((c - 104) / 36); b.writeInt16LE(Math.round(v * 64), c * 2); }
  rom.sym('TAB_SPID', rom.put(b)); }
// sine × 256, 256 steps a turn (signed words)
// round(sin × 1.5), 256 steps a turn (the items' bob)
{ const b = Buffer.alloc(256); for (let i = 0; i < 256; i++) b.writeInt8(Math.round(Math.sin(i / 256 * Math.PI * 2) * 1.5), i); rom.sym('TAB_BOB', rom.put(b)); }
const sn = Buffer.alloc(512); for (let i = 0; i < 256; i++) sn.writeInt16LE(Math.round(Math.sin(i / 256 * Math.PI * 2) * 256), i * 2);
rom.sym('TAB_SIN', rom.put(sn));
// sine × 256 × 1.3 (things.s Sparks: the sparks' speed; as MulS16 by 333 did: the size truncated, then the sign)
{ const b = Buffer.alloc(512); for (let i = 0; i < 256; i++) { const v = sn.readInt16LE(i * 2); b.writeInt16LE(Math.sign(v) * Math.floor(Math.abs(v) * 333 / 256), i * 2); } rom.sym('TAB_S13', rom.put(b)); }
// the beam's edges per shape: cos/sin of aim − half and aim + half (× 127), and the reach (len) in pixels
{ const e = Buffer.alloc(BM.NAIM * BM.NBAT * 6); for (let ai = 0; ai < BM.NAIM; ai++) for (let bl = 0; bl < BM.NBAT; bl++) { const a = BM.A0 + ai * BM.DA, bat = bl * 4, h = (10 + bat * 0.08) * Math.PI / 180, o = (ai * BM.NBAT + bl) * 6;
  e.writeInt8(Math.round(Math.cos(a - h) * 127), o); e.writeInt8(Math.round(Math.sin(a - h) * 127), o + 1); e.writeInt8(Math.round(Math.cos(a + h) * 127), o + 2); e.writeInt8(Math.round(Math.sin(a + h) * 127), o + 3); e.writeUInt16LE(Math.round(40 + bat * 0.9), o + 4); }
  rom.sym('TAB_EDGE', rom.put(e)); }
// the bosses (tools/extract-boss.js → build/spr/boss-*.json, tools/bosspack.js; src/boss.s): per boss its pieces (128
// bytes: the top two tiles, then the bottom two), its poses (n, then n × dx, dy, piece word, palette, cell), its palette (OBJ 5).
// BOSS_TAB per boss 1-4 (16 bytes): pieces (24-bit), poses (24-bit: a table of 16-bit offsets into the same record),
// palette (24-bit), text tiles (24-bit: the boss bar's 16, then the letters the font lacks), text info (24-bit: two
// maps ASCII − 32 → tile − OT_SM ($FF none), 'p' then 'm', then the bar's name, the entrance pop and the fall pop, each
// 0-terminated), the number of text tiles. The text tiles go to OBJ tiles 480-511 (palette 7: '0' 1, m 3, p 4, '1' 5).
const BOSS_TXT = { ring: ['MR. MIDNIGHT', 'MR. MIDNIGHT!', 'BRAVO!'], clock: ['KING CUCKOO', 'KING CUCKOO!', "TIME'S UP!"],
  storm: ['THUNDERHEAD', 'THUNDERHEAD!', 'CLEAR SKIES!'], manor: ['THE MANOR', 'THE MANOR AWAKES!', 'THE MANOR FALLS!'] };
function bossText(k) {
  const [name, intro, fall] = BOSS_TXT[k], I1 = MI.idx7('1'), IM = MI.idx7('m');
  // the bar (game.js bossBar: '1' at x 8-111, rows 13-17; the fill 'm' from x 9, rows 14-16): an 8×8 tile per column
  // from x 8, the fill over pixels [a, b) of it: a = 0, b = 0-8 (tiles 0-8) and a = 1, b = 2-8 (tiles 9-15)
  const bar = (a, b) => MI.tile((x, y) => y > 4 ? 0 : y >= 1 && y <= 3 && x >= a && x < b ? IM : I1);
  const tiles = []; for (let b = 0; b <= 8; b++) tiles.push(bar(0, b)); for (let b = 2; b <= 8; b++) tiles.push(bar(1, b));
  const maps = Buffer.alloc(128, 0xFF), have = {};
  const put = (s, m, set, ix) => { for (const ch of s) { if (ch === ' ') continue; const c = ch.charCodeAt(0) - 32;
    if (maps[m * 64 + c] !== 0xFF) continue;
    const n = smallNames['g' + set + ch]; if (n != null) { maps[m * 64 + c] = n; continue; }
    const key = ix + ch; if (have[key] == null) { have[key] = 176 + tiles.length - 16; tiles.push(MI.glyph(ch, ix)); }
    maps[m * 64 + c] = have[key]; } };
  put(name + intro, 0, 'D', 4); put(fall, 1, 'A', 3);
  if (tiles.length > 32) throw new Error('boss text tiles ' + tiles.length);
  return { tiles: Buffer.concat(tiles), n: tiles.length, info: Buffer.concat([maps, Buffer.from(name + '\0' + intro + '\0' + fall + '\0', 'latin1')]) };
}
{ const BP = require('./bosspack'), palA = SP.packGroup(SP.load('ghosts')).palKeys[0], tab = Buffer.alloc(4 * 20), flash = Buffer.alloc(4 * 32), C15 = require('./conv').c15;
  ['ring', 'clock', 'storm', 'manor'].forEach((k, bi) => {
    const fb = path.join(B, 'spr/boss-' + k + '.json'); if (!fs.existsSync(fb)) return;
    const body = JSON.parse(fs.readFileSync(fb)), sm = JSON.parse(fs.readFileSync(path.join(B, 'spr/boss-' + k + '-sm.json')));
    const rb = BP.pack(body, palA, { merge: Object.assign({}, BP.MERGE[k], BP.BMERGE[k]), lead: BP.LEAD[k], extra: BP.EXTRA[k], pin: BP.PIN[k] }), rot = BP.ROT180[k] || (() => null),
      rs = BP.pack(sm.filter(f => !rot(f.k)), palA, { merge: BP.MERGE[k], palB: rb.palB, perPose: BP.PERPOSE[k], bottom: BP.BOTTOM[k], kmerge: BP.KMERGE[k] });
    // (THE MANOR's furniture half a turn on: the pose half a turn before, each piece flipped both ways, bits 6-7 of
    // its palette byte = OAM's h / v flip)
    for (const f of sm) { const src = rot(f.k); if (src) rs.poses[f.k] = (rs.poses[src] || []).map(([x, y, p, pl]) => [-x - 16, -y - 16, p, pl | 0xC0]); }
    const nb = rb.pieces.length, keys = body.map(f => f.k).concat(sm.map(f => f.k));
    const poses = keys.map((key, i) => { const ps = i < body.length ? [] : (rs.poses[key] || []).map(([x, y, p, pl]) => [x, y, p + nb, pl]);   // (the body's poses are drawn by cells, below)
      // the cell (the body's 16×16 grid about the boss: a cell keeps showing its last piece while a new one loads; 255 none)
      const b = Buffer.alloc(1 + ps.length * 6); b[0] = ps.length;
      ps.forEach(([x, y, p, pl], j) => { const cell = i < body.length ? ((y + 112) >> 4) * 12 + ((x + 96) >> 4) : 255; if (i < body.length && (cell < 0 || cell > 254)) throw new Error('boss cell');
        b[1 + j * 6] = x + 128; b[2 + j * 6] = y + 128; if (x < -128 || x > 127 || y < -128 || y > 127) throw new Error('boss piece offset'); b.writeUInt16LE(p, 3 + j * 6); b[5 + j * 6] = pl; b[6 + j * 6] = cell; }); return b; });
    const idx = Buffer.alloc(poses.length * 2); let o = idx.length; poses.forEach((b, i) => { idx.writeUInt16LE(o, i * 2); o += b.length; });
    const pb = Buffer.alloc(32); rb.pal15B.forEach((c, j) => pb.writeUInt16LE(c, (j + 1) * 2));
    // the hit flash: OBJ palette 5 swapped for this (KING CUCKOO: all white, its outline (index 1 in both palettes,
    // bosspack LEAD) 'E'; THUNDERHEAD: game.js drawThunder fl, the cloud's colours two steps paler)
    const FL = { storm: { 2: '5', 3: '6', 4: '7', 5: '7', 6: '7' }, manor: { v: 'w', w: '7', u: 'w', j: 'w', i: 'w' } }[k];   // (THE MANOR: the boards pale, the face gone)
    for (let j = 1; j < 16; j++) { const key = rb.palB[j - 1]; flash.writeUInt16LE(FL ? (key ? C15(...SP.PAL[FL[key] || key]) : 0) : C15(...SP.PAL[j === 1 ? 'E' : '7']), bi * 32 + j * 2); }
    w24(rom.put(Buffer.concat(rb.pieces.concat(rs.pieces)))).copy(tab, bi * 20);
    w24(rom.put(Buffer.concat([idx].concat(poses)))).copy(tab, bi * 20 + 3);
    w24(rom.put(pb)).copy(tab, bi * 20 + 6);
    const tx = bossText(k); w24(rom.put(tx.tiles)).copy(tab, bi * 20 + 9); w24(rom.put(tx.info)).copy(tab, bi * 20 + 12); tab[bi * 20 + 15] = tx.n;
    // the body by cells (boss.s draws it from a fixed list: each cell keeps its own VRAM slot while it shows a piece):
    // the cells (16×16 places about the boss, one per palette part) sorted by x, their offsets from the box's top
    // left (x0, y0), CUT[v] = the cells with dx < v (the screen's edges), then per body pose a word per cell: the piece
    // (bit 15: palette A), $FFFF none
    { const cells = new Map(); body.forEach(f => (rb.poses[f.k] || []).forEach(([x, y, p, pl]) => cells.set(x + ',' + y + ',' + pl, [x, y, pl])));
      const cl = [...cells.values()].sort((a, b) => a[0] - b[0] || a[1] - b[1]), x0 = Math.min(...cl.map(c => c[0])), y0 = Math.min(...cl.map(c => c[1]));
      if (cl.length > 64) throw new Error('boss cells ' + cl.length);
      const hd = Buffer.alloc(6 + cl.length * 2 + 256); hd.writeUInt16LE(cl.length, 0); hd.writeInt16LE(x0, 2); hd.writeInt16LE(y0, 4);
      cl.forEach(([x, y], i) => { hd[6 + i * 2] = x - x0; hd[7 + i * 2] = y - y0; if (x - x0 > 255 || y - y0 > 255) throw new Error('boss box'); });
      for (let v = 0; v < 256; v++) hd[6 + cl.length * 2 + v] = cl.filter(c => c[0] - x0 < v).length;
      const pt = Buffer.alloc(body.length * cl.length * 2, 0xFF), ix = new Map(cl.map((c, i) => [c.join(','), i]));
      body.forEach((f, pi) => (rb.poses[f.k] || []).forEach(([x, y, p, pl]) => pt.writeUInt16LE(p | (pl ? 0 : 0x8000), (pi * cl.length + ix.get(x + ',' + y + ',' + pl)) * 2)));
      w24(rom.put(Buffer.concat([hd, pt]))).copy(tab, bi * 20 + 16);
      console.log('boss', k, 'cells', cl.length, 'box', x0, y0); }
    console.log('boss', k, 'pieces', nb, '+', rs.pieces.length, 'poses', keys.length, 'max per pose', Math.max(...poses.map(b => b[0])));
  });
  rom.sym('BOSS_TAB', rom.put(tab));
  rom.sym('BOSS_FLASH', rom.put(flash)); }
// the stage cards (tools/extract-cards.js → build/cards, tools/cards.js): a movie per stage, fresh and after a miss
// (that one from the card's frame 60, as the game does), and their pieces (128 bytes each, piece n at bank + n / 256)
{ const CD = require('./cards'), v8 = require('v8'), store = { map: new Map(), blocks: [] }, tab = Buffer.alloc(NSTG * 2 * 3), jaTab = Buffer.alloc(NSTG * 2 * 3), plRec = [], plPool = { tiles: [], key: new Map() };
  let nm = 0;
  for (const s of list) for (const again of [0, 1]) {
    const f = path.join(B, 'cards', `intro${s}_${again}.bin`); if (!fs.existsSync(f)) continue;
    const cap = v8.deserialize(fs.readFileSync(f));
    const m = CD.buildIntro(cap, store, { slots: again ? 98 : 106, budget: 18, pre: true, t0: again ? 60 : 0 });
    m.capT = m.cap && cap.q ? CD.captionTiles(cap.q) : null;
    tab.writeUIntLE(rom.put(CD.encode(m)), (s * 2 + again) * 3, 3); nm++;
    // the NEW ghost plate (src/plate.s: its box on BG2, the words drawn in by the ROM)
    if (m.pl && MID_PALS[s] > 4) throw new Error('card ' + s + ': the mid takes BG palette 7, the NEW! plate\'s');
    if (m.pl) { const r = CD.plateRecord(m.pl, plPool); plRec.push([s * 2 + again, r]);
      console.log('plate', s, again, 'BG2 rows', m.pl.box.nr, 'record', r.length, 'words drawn into', m.pl.box.nComp.en, m.pl.box.nComp.ja, 'pool', plPool.tiles.length); }
    // its caption in Japanese (src/jp.s CapJa): again, the bonus stage's, the stage's
    const JP = require('./jp'), jl = !m.capT ? null : again ? JP.JA.again : s === 16 ? JP.JA.bonus : s < 16 ? JP.JA.intro[s] : null;
    if (jl) { if (JP.units(jl) > 32) throw new Error('card ' + s + ': the Japanese caption over 32 units'); jaTab.writeUIntLE(rom.put(JP.enc(jl)), (s * 2 + again) * 3, 3); }
  }
  rom.sym('CARD_JA', rom.put(jaTab));
  // (the plates in a code bank's free room, not the data banks': build/plate.bin, src/plate.s PL_DATA: the pool's
  // offset (word), per stage × 2 + again its record's (words, 0 none), the pool (32 bytes a tile), the records)
  { const tab = Buffer.alloc(2 + NSTG * 4), pool = Buffer.concat(plPool.tiles); tab.writeUInt16LE(tab.length, 0);
    let o = tab.length + pool.length; for (const [i, r] of plRec) { tab.writeUInt16LE(o, 2 + i * 2); o += r.length; }
    const bin = Buffer.concat([tab, pool, ...plRec.map(e => e[1])]); if (bin.length > 0x4000) throw new Error('plates over 16 KB: ' + bin.length);
    fs.writeFileSync(path.join(B, 'plate.bin'), bin); console.log('plates', bin.length, 'bytes (CODE3)'); }
  rom.sym('CARD_INTRO', rom.put(tab));
  rom.sym('CARD_BLK', store.blocks.length ? rom.putBig(Buffer.concat(store.blocks)) : 0);
  console.log('cards', nm, 'movies,', store.blocks.length, 'pieces'); }
// the STAGE CLEAR tally (tools/extract-tally.js → build/cards/tally.json, tools/tally.js)
{ const TL = require('./tally'); const r = TL.encode(TL.build(TALLY), rom); console.log('tally', JSON.stringify(r)); }
// CONTINUE? and GAME OVER (tools/extract-cont.js → build/cont/, tools/extract-over.js → build/over/, tools/cont.js; src/scene.s)
{ const CT = require('./cont'); const r = CT.encode(rom); console.log('scenes', JSON.stringify(r)); }
// the Japanese glyphs (tools/jp.js, tools/ja.js; src/jp.s)
{ console.log('jp', JSON.stringify(require('./jp').encode(rom))); }
// the title, the opening and the ending (tools/extract-story.js → build/story/, tools/story.js; src/story.s)
{ const ST = require('./story'); const r = ST.encode(rom); console.log('story', JSON.stringify(r.stat)); }
// the tutorial's lessons (tools/tut.js; src/tut.s)
{ const r = require('./tut').encode(rom); console.log('tutorial', JSON.stringify(r)); }
// the menus: the mode select, the cast, BEST 10, the name entry (tools/menu.js; src/menu.s)
{ const MN = require('./menu'); const r = MN.encode(rom); console.log('menus', JSON.stringify(r)); }
// the mode select: the park's ticket booth (tools/extract-select.js → build/select/, tools/select.js; src/select.s)
{ const SL = require('./select'); const r = SL.encode(rom); console.log('select', JSON.stringify(r)); }
// the sound CPU's RAM image: driver, waves, drums, songs and effects (tools/sound.js, src/spc/driver.spc; src/snd.s)
{ console.log('boot', JSON.stringify(require('./boot').encode(rom))); }
{ const SD = require('./sound').writeOut(); rom.sym('SPC_IMG', rom.putBig(SD.img)); rom.sym('SPC_LEN', SD.img.length); console.log('sound', JSON.stringify(SD.stat)); }
// --- (last, so its frames go into the banks' free tails) the miss's close-up (tools/ouch.js → src/ouch.s): the cart and Stella's ouch picture growing, in her palettes (0, 1) and the cart's (2)
{ if (stellaPals.length !== 2) throw new Error('ouch: Stella in two palettes'); const r = SP.packGroup(require('./ouch').frames(), { pals: [...stellaPals, ...cartPals], maxPieces: 24 }); const fa = r.frames.map(f => rom.put(f));
  rom.sym('SPR_OUCH', rom.put(Buffer.concat(fa.map(w24)))); if (r.maxPieces > 24) throw new Error('ouch over 24 pieces'); console.log('sprites ouch', r.frames.length, 'frames, max pieces', r.maxPieces, 'bytes', r.frames.reduce((a, b) => a + b.length, 0)); }
fs.writeFileSync(path.join(B, 'data.bin'), rom.bytes());
rom.writeInc(path.join(B, 'data.inc'));
console.log('data banks', (rom.bytes().length / 32768).toFixed(1), 'free in them', rom.used.reduce((t, u) => t + 0x8000 - (u || 0), 0));
if (rom.bytes().length > 124 * 32768) throw new Error('the data is over 124 banks (4 MB with the 4 code banks)');
if (rom.st) { const e = Object.entries(rom.st).sort((a, b) => b[1] - a[1]); for (const [k, v] of e.slice(0, 40)) console.log('  rom', k, v); }
