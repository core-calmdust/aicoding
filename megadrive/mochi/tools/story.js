// PETTANTAN! (Mega Drive): the story scenes (opening panels, the throne, the two endings), made ahead of time.
//   node megadrive/mochi/tools/story.js   -> megadrive/mochi/data/stdata.c, stdata.h (+ /tmp/mdt/story_<n>.png previews)
// Each scene is the browser's own drawStory() (run through tools/mdart.js), split in two:
//   - the backdrop (night sky, stars, moon, ground, Tsukimi, Kurobane...) baked into plane B cells. The stars twinkle and
//     Kurobane flaps on (t >> 4), so a scene has up to 14 looks (and twice that where something appears at a set time:
//     the bite at t 60, the paw at t 120); each look is stored as the cells that differ from the scene's first look.
//   - what moves smoothly — the Mochi King (rises at the start, bobs), the contract, the paw, the torn halves — as
//     hardware sprites in two palettes of their own (PAL2: contract and paw, PAL3: the king).
// PAL0 keeps the text box's colours in fixed slots (the story text is drawn by the ROM's canvas with cv_setup(1)).
const fs = require('fs'), path = require('path');
const { load, FCanvas } = require('./mdart.js');
const PO = require('./palopt.js');
const png = require('./png.js');
const A = load(), D = A.BB.D, G = A.G;
PO.setPal(A.PAL);
const OUT = path.join(__dirname, '../data'), PREV = '/tmp/mdt'; fs.mkdirSync(PREV, { recursive: true });

const SDY = 14, ROWS = 20, CUT = 170;          // browser y 14..169 -> Mega Drive y 0..155 (the text box starts at 170)
const SCENES = [['opening', 0], ['opening', 1], ['opening', 2], ['opening', 3], ['ending', 0], ['eserve', 0], ['etear', 0]];
const SPRITE_NAMES = new Set(['king0', 'king1', 'contract', 'paw']);
// Tsukimi stands in front of the king (serve) or of the torn contract (tear): a sprite there too
const SPRITE_EXTRA = { 5: 'py_stand', 6: 'py_cheer' };
const ev = (sc, t) => (sc === 0 && t > 60) || (sc === 3 && t >= 120) ? 1 : 0;   // keep in step with story.c

function render(sc, t, skip) {
  const cv = new FCanvas(320, 240), prev = D.use(cv.ctx), g = Object.create(G), [mode, sp] = SCENES[sc];
  g.S = { mode, sp, t, shake: 0, ec: 0, frame: 0 }; g.ja = () => false;
  const spr0 = D.spr; D.spr = function (name, ...r) { if (skip && (SPRITE_NAMES.has(name) || SPRITE_EXTRA[sc] === name)) return; return spr0.call(D, name, ...r); };
  try { G.drawStory.call(g); } finally { D.spr = spr0; D.use(prev); }
  const px = []; for (let y = 0; y < ROWS * 8; y++) { const by = y + SDY; for (let x = 0; x < 320; x++) { const l = by < CUT ? cv.get(x, by) : null; px.push(l === '0' ? null : l); } }
  return px;
}
const cellOf = (px, cx, cy) => { const o = []; let any = false; for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const l = px[(cy * 8 + y) * 320 + cx * 8 + x]; o.push(l); if (l) any = true; } return any ? o : null; };
const hist = c => { const H = {}; for (const l of c) if (l) H[l] = (H[l] || 0) + 1; return H; };

/* ---------------- sprite pictures ---------------- */
const sprImg = name => { const s = A.SPR[name], rows = Array.isArray(s) ? s : s.trim().split(/\s+/); return { w: rows[0].length, h: rows.length, px: rows.map(r => [...r].map(c => c === '.' ? null : c)) }; };
const scaled = (s, k) => ({ w: s.w * k, h: s.h * k, px: Array.from({ length: s.h * k }, (_, y) => Array.from({ length: s.w * k }, (_, x) => s.px[(y / k) | 0][(x / k) | 0])) });
// a half of the torn contract (drawStory 'tear'): the contract (2×, top-left 124,70) clipped to x cx..cx+48, turned by
// side*k*0.35 about (cx+24, 106). Returned with its top-left in screen space (before the slide side*k*22, k*26|34).
const CON = scaled(sprImg('contract'), 2);
function half(side, k) {
  const cx = side < 0 ? 124 : 172, a = side * k * 0.35, c = Math.cos(a), s = Math.sin(a), ox = cx + 24, oy = 106;
  const pts = [[cx, 70], [cx + 48, 70], [cx, 142], [cx + 48, 142]].map(([x, y]) => [ox + c * (x - ox) - s * (y - oy), oy + s * (x - ox) + c * (y - oy)]);
  const x0 = Math.floor(Math.min(...pts.map(p => p[0]))), y0 = Math.floor(Math.min(...pts.map(p => p[1])));
  const w = Math.ceil(Math.max(...pts.map(p => p[0]))) - x0, h = Math.ceil(Math.max(...pts.map(p => p[1]))) - y0;
  const im = { w, h, px: Array.from({ length: h }, () => new Array(w).fill(null)) };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const dx = x0 + x + 0.5 - ox, dy = y0 + y + 0.5 - oy, u = ox + c * dx + s * dy, v = oy - s * dx + c * dy;   // back to the contract
    if (u < cx || u >= cx + 48) continue;
    const ux = Math.floor(u - 124), vy = Math.floor(v - 70); if (ux >= 0 && vy >= 0 && ux < CON.w && vy < CON.h) im.px[y][x] = CON.px[vy][ux];
  }
  return { im, x: x0, y: y0 };
}
const NH = 10;   // the halves turn in 10 steps (t 0..40, one step per 4 frames)
const IMGS = [];   // { name, im, ox, oy, pal }
const addI = (name, im, ox, oy, pal) => { IMGS.push({ name, im, ox, oy, pal }); return IMGS.length - 1; };
addI('K3_0', scaled(sprImg('king0'), 3), 0, 0, 3); addI('K3_1', scaled(sprImg('king1'), 3), 0, 0, 3);
addI('K2_0', scaled(sprImg('king0'), 2), 0, 0, 3); addI('K2_1', scaled(sprImg('king1'), 2), 0, 0, 3);
addI('CON', CON, 0, 0, 2);
const tinted = (s, k) => { const o = scaled(s, k); o.px = o.px.map(r => r.map(l => l == null || l === '0' || l === '1' ? l : 'r')); return o; };
addI('PYR', tinted(sprImg('py_stand'), 3), 0, 0, 3); addI('PYC', scaled(sprImg('py_cheer'), 2), 0, 0, 3); addI('PAW', scaled(sprImg('paw'), 2), 0, 0, 2);
for (let j = 0; j <= NH; j++) for (const side of [-1, 1]) { const h = half(side, j / NH); addI('H' + (side < 0 ? 'L' : 'R') + j, h.im, h.x, h.y, 2); }

/* ---------------- palettes ---------------- */
const letters = im => { const S = new Set(); for (const r of im.px) for (const l of r) if (l) S.add(l); return S; };
const kingL = [...letters(IMGS[0].im)].concat([...letters(IMGS[1].im)], [...letters(IMGS[6].im)], [...letters(IMGS[7].im)]), conL = [...letters(CON)].concat(['q']);
const uniq = a => [...new Set(a)];
const P3 = [null, '1'].concat(uniq(kingL).filter(l => l !== '1')); const P2 = [null, '1'].concat(uniq(conL).filter(l => l !== '1'));
if (P3.length > 16 || P2.length > 16) throw new Error('sprite palette too big');
while (P3.length < 16) P3.push(null); while (P2.length < 16) P2.push(null);
const TEXT = ['1', '5', 'q', 'p', '7', 'm', '8', '9'];     // the text box (PC_BLACK = slot 1 = '1')

/* ---------------- the scenes ---------------- */
let c = '/* generated by megadrive/mochi/tools/story.js — do not edit */\n#include "md.h"\n#include "stdata.h"\n';
const bgTiles = [], sceneInfo = [], diffs = [], maps = [];
let totErr = 0;
for (let sc = 0; sc < SCENES.length; sc++) {
  // every reachable look: (t >> 4) % 14 and the timed event
  const looks = new Map();
  for (let t = 0; t < 16 * 14 * 2 + 140; t++) { const key = ev(sc, t) * 14 + ((t >> 4) % 14); if (!looks.has(key)) looks.set(key, t); }
  const keys = [...looks.keys()].sort((a, b) => a - b), pics = keys.map(k => render(sc, looks.get(k), true));
  // palettes for this scene: PAL0 = text colours fixed + 7 fitted, PAL1 = 15 fitted; PAL2/3 (sprites) usable as they are
  const p0 = { slots: [null].concat(TEXT, new Array(7).fill(null)), free: [9, 10, 11, 12, 13, 14, 15] };
  const p1 = { slots: new Array(16).fill(null), free: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15] };
  const p2 = { slots: P2.slice(), free: [] }, p3 = { slots: P3.slice(), free: [] };
  const cellsAll = new Map();   // cell content key -> { px, hist }
  for (const px of pics) for (let cy = 0; cy < ROWS; cy++) for (let cx = 0; cx < 40; cx++) { const cl = cellOf(px, cx, cy); if (cl) { const k = cl.join(','); if (!cellsAll.has(k)) cellsAll.set(k, { px: cl, hist: hist(cl), w: 1, allow: [0, 1, 2, 3] }); } }
  const items = [...cellsAll.values()];
  totErr += PO.optimise([p0, p1, p2, p3], items);
  const pals = [p0.slots, p1.slots, p2.slots, p3.slots];
  // tiles (deduplicated, with flips) and each look's map
  const t0 = bgTiles.length, tmap = new Map();
  const words = (cl, pal) => { const w = []; for (let y = 0; y < 8; y++) { let v = 0; for (let x = 0; x < 8; x++) { const l = cl[y * 8 + x]; v = (v << 4) | (l ? PO.nearest(l, pal) : 0); } w.push(v >>> 0); } return w; };
  const hf = w => w.map(v => { let r = 0; for (let k = 0; k < 8; k++) r = (r << 4) | ((v >>> (k * 4)) & 15); return r >>> 0; });
  const tileOf = (cl, pi) => {
    const w = words(cl, pals[pi]);
    for (const [f, ww] of [[0, w], [1, hf(w)], [2, w.slice().reverse()], [3, hf(w).reverse()]]) { const k = pi + ':' + ww.join(','); if (tmap.has(k)) return tmap.get(k) | (f << 11); }
    bgTiles.push(w); const n = bgTiles.length - t0; tmap.set(pi + ':' + w.join(','), n); return n;   /* scene tile numbers from 1 */
  };
  const lookMaps = pics.map(px => { const m = []; for (let cy = 0; cy < ROWS; cy++) for (let cx = 0; cx < 40; cx++) { const cl = cellOf(px, cx, cy); if (!cl) { m.push(0); continue; } const it = cellsAll.get(cl.join(',')); m.push((it.pal << 13) | tileOf(cl, it.pal)); } return m; });
  const base = lookMaps[0], idx = new Array(28).fill(0xFFFF);
  keys.forEach((k, i) => {
    const d = []; lookMaps[i].forEach((v, ci) => { if (v !== base[ci]) d.push(ci, v); });
    idx[k] = diffs.length; diffs.push(d.length / 2, ...d);
  });
  sceneInfo.push({ t0, n: bgTiles.length - t0, map: maps.length, idx, pals });
  maps.push(...base);
  // preview: look 0 with the sprites as they first appear
  const prev = new Array(320 * 224 * 3).fill(0), put = (x, y, l) => { if (!l || x < 0 || y < 0 || x >= 320 || y >= 224) return; const q = PO.rgb8(l), o = (y * 320 + x) * 3; prev[o] = q[0]; prev[o + 1] = q[1]; prev[o + 2] = q[2]; };
  base.forEach((v, ci) => { if (!v) return; const tw = bgTiles[t0 + (v & 0x7FF) - 1], pal = pals[(v >> 13) & 3], fx = v & 0x800, fy = v & 0x1000; for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const sy = fy ? 7 - y : y, sx = fx ? 7 - x : x, i = (tw[sy] >>> (28 - sx * 4)) & 15; if (i) put((ci % 40) * 8 + x, ((ci / 40) | 0) * 8 + y, pal[i]); } });
  png.write(`${PREV}/story_${sc}.png`, 320, 224, prev);
  console.log('scene', sc, SCENES[sc].join('/'), 'looks', keys.length, 'tiles', bgTiles.length - t0, 'P0', p0.slots.map(l => l || '.').join(''), 'P1', p1.slots.map(l => l || '.').join(''));
}
console.log('palette error', Math.round(totErr), 'bg tiles', bgTiles.length, 'diff words', diffs.length, 'P2', P2.map(l => l || '.').join(''), 'P3', P3.map(l => l || '.').join(''));

/* ---------------- sprite tiles: each picture in parts of up to 4×4 cells ---------------- */
const sprT = [], parts = [], imgRec = [];
for (const I of IMGS) {
  const tw = Math.ceil(I.im.w / 8), th = Math.ceil(I.im.h / 8), pal = I.pal === 3 ? P3 : P2, p0 = parts.length, s0 = sprT.length;
  const at = (x, y) => (y < I.im.h && x < I.im.w ? I.im.px[y][x] : null);
  for (let c0 = 0; c0 < tw; c0 += 4) for (let r0 = 0; r0 < th; r0 += 4) {
    const w = Math.min(4, tw - c0), h = Math.min(4, th - r0);
    let empty = true; for (let y = r0 * 8; y < (r0 + h) * 8 && empty; y++) for (let x = c0 * 8; x < (c0 + w) * 8; x++) if (at(x, y)) { empty = false; break; }
    if (empty) continue;
    const t = sprT.length - s0;
    for (let cx = 0; cx < w; cx++) for (let ry = 0; ry < h; ry++) { const ww = []; for (let y = 0; y < 8; y++) { let v = 0; for (let x = 0; x < 8; x++) { const l = at((c0 + cx) * 8 + x, (r0 + ry) * 8 + y); v = (v << 4) | (l ? PO.nearest(l, pal) : 0); } ww.push(v >>> 0); } sprT.push(ww); }
    parts.push([c0 * 8, r0 * 8, w, h, t]);
  }
  imgRec.push({ name: I.name, t: s0, n: sprT.length - s0, p0, np: parts.length - p0, ox: I.ox, oy: I.oy, pal: I.pal });
}
console.log('sprite tiles', sprT.length, IMGS.map((I, i) => I.name + ':' + imgRec[i].n).join(' '));

const hx = v => '0x' + (v >>> 0).toString(16);
c += `const u16 ST_PAL[${SCENES.length * 64}] = {${sceneInfo.map(s => s.pals.map(p => p.map(l => l ? PO.mdWord(l) : 0).join(',')).join(',')).join(',\n')}};\n`;
c += `const u32 ST_BGT[${bgTiles.length * 8}] = {${bgTiles.map(t => t.map(hx).join(',')).join(',\n')}};\n`;
c += `const u16 ST_MAP[${maps.length}] = {${maps.join(',')}};\n`;
c += `const u16 ST_DIFF[${diffs.length}] = {${diffs.join(',')}};\n`;
c += `const StScene ST_SCENE[${SCENES.length}] = {${sceneInfo.map(s => `{${s.t0},${s.n},${s.map},{${s.idx.join(',')}}}`).join(',\n')}};\n`;
c += `const u32 ST_SPRT[${sprT.length * 8}] = {${sprT.map(t => t.map(hx).join(',')).join(',\n')}};\n`;
c += `const StPart ST_PART[${parts.length}] = {${parts.map(p => `{${p.join(',')}}`).join(',')}};\n`;
c += `const StImg ST_IMG[${imgRec.length}] = {${imgRec.map(r => `{${r.t},${r.n},${r.p0},${r.np},${r.ox},${r.oy}}`).join(',\n')}};\n`;
let h = `/* generated by megadrive/mochi/tools/story.js */\n#ifndef STDATA_H\n#define STDATA_H\n#include "md.h"\n`;
h += `typedef struct { u16 t0, n, map; u16 idx[28]; } StScene;\ntypedef struct { s16 dx, dy; u8 w, h; u16 t; } StPart;\ntypedef struct { u16 t, n, p0, np; s16 ox, oy; } StImg;\n`;
h += `#define ST_ROWS ${ROWS}\n#define ST_NH ${NH}\n`;
IMGS.forEach((I, i) => { if (!/^H[LR]\d/.test(I.name)) h += `#define SI_${I.name} ${i}\n`; });
h += `#define SI_HALF ${IMGS.findIndex(I => I.name === 'HL0')}   /* + j*2 (left), + j*2+1 (right) */\n`;
h += `#define ST_MAXHALF ${Math.max(...imgRec.filter(r => /^H/.test(r.name)).map(r => r.n))}\n`;
h += `extern const u16 ST_PAL[]; extern const u32 ST_BGT[]; extern const u16 ST_MAP[]; extern const u16 ST_DIFF[];\nextern const StScene ST_SCENE[]; extern const u32 ST_SPRT[]; extern const StPart ST_PART[]; extern const StImg ST_IMG[];\n#endif\n`;
fs.writeFileSync(path.join(OUT, 'stdata.c'), c); fs.writeFileSync(path.join(OUT, 'stdata.h'), h);
