// GHOST TRAIN (PC Engine): the opening's three panels (game.js drawStory / openArt: the park, the train, Stella) from
// their captures (tools/extract-story.js → build/story/*.bin) → build/story.bin (a blob in the card's page 0, with the
// code that plays it: src/story.c, bank 68) and build/story.h. claude/pce-ghost-spec.md §6.9.
//
// Each panel is a movie (as tools/front.js movie): the background (the sky, the park's front and the text box over
// them) as BAT 64 × 32 (tiles from 129), its changes frame by frame; the things that move as sprites (16 × 16 cells,
// each its own palette), with holes where the box is over them. Made by the ROM itself:
//   - the text: the box's inside (cells 2-35 × 22-26, palette 15: 1 black, 2 'x' (the first line), 3 '7') is a canvas
//     of its own tiles, a letter typed every second frame (game.js: n = ⌊t / 2⌋);
//   - the ferris wheel (the park): behind the background, which is clear where the sky is its line's backdrop (VCE
//     colour 0, changed at the bands' lines); 16 sprites of 32 × 32 round its hub, drawn by the ROM at each step of its
//     turn (32 a tenth of a turn, as the title's) into the set not shown: the still parts (the rim's dots, the legs,
//     the hub) copied from the card, then the ten spokes (their dots, from a table by angle) and cars;
//   - the flashlight's light (the train, Stella): each 8 × 8 cell the cone covers shown with a lit copy of its palette
//     (as in play: beam.c), the rim's (P .. 2P − 1) or the core's (2P .. 3P − 1); a frame's spans by row in the stream.
// The stream per frame: n (0xFF: on in the next piece), n × (BAT word u16, entry u16); m, m × (x s16, y u8, look u8);
// [the light: r0, k, k × (a1, b1, a2, b2), columns]; [the wheel: its step, x − 100].
'use strict';
const fs = require('fs'), path = require('path'), v8 = require('v8'), zlib = require('zlib');
const SC = require('./scenecap'), S = require('./scenes'), LZ = require('./lzw');
const B = path.join(__dirname, '../build');
const W = 320, H = 240, MT0 = 129;
const load = (n) => v8.deserialize(fs.readFileSync(path.join(B, 'story', n + '.bin')));
const PK = v8.deserialize(fs.readFileSync(path.join(B, 'story', 'pics.bin')));
const keyRGB = (r, g, b) => S.keyHex(r.toString(16).padStart(2, '0') + g.toString(16).padStart(2, '0') + b.toString(16).padStart(2, '0'));

// the card's data: pieces never across a bank; put() hands back a place filled in by pack() (the biggest first, each
// into the first bank with room), ref() its bank and offset (the descriptors, made after, go into the room left)
class Blob {
  constructor() { this.items = []; this.b = null; }
  put(buf) { if (buf.length > 8192) throw new Error('piece over a bank'); const same = this.items.find((r) => r.buf.equals(buf)); if (same) return same;   // (the same piece once: the ending's two panels share their background)
    const r = { buf, o: null }; this.items.push(r); return r; }
  pack() { const room = [];
    for (const r of this.items.filter((r) => r.o === null).sort((x, y) => y.buf.length - x.buf.length)) {
      let k = room.findIndex((u) => 8192 - u >= r.buf.length); if (k < 0) { k = room.length; room.push(k ? 0 : 16); }
      r.o = k * 8192 + room[k]; room[k] += (r.buf.length + 1) & ~1; }
    const out = Buffer.alloc(room.length * 8192); for (const r of this.items) if (r.o !== null) r.buf.copy(out, r.o);
    this.room = room; this.b = out; }
  pack2() {   // (more pieces into the room left: the descriptors)
    for (const r of this.items.filter((r) => r.o === null)) { let k = this.room.findIndex((u) => 8192 - u >= r.buf.length); if (k < 0) { k = this.room.length; this.room.push(0); }
      r.o = k * 8192 + this.room[k]; this.room[k] += (r.buf.length + 1) & ~1; }
    const out = Buffer.alloc(this.room.length * 8192); for (const r of this.items) r.buf.copy(out, r.o); this.b = out; }
}
const ref = (r) => { const o = r.o; if (o === null) throw new Error('not placed'); return [o >> 13, o & 0xFF, (o >> 8) & 0x1F]; };

// a picture of pics.bin (RGBA) → keys (−1 clear)
const rgbaHex = (p) => { const u = Buffer.from(p.b64, 'base64'), out = []; for (let i = 0; i < p.w * p.h; i++) { const a = u[i * 4 + 3]; out.push(a >= 128 ? u[i * 4].toString(16).padStart(2, '0') + u[i * 4 + 1].toString(16).padStart(2, '0') + u[i * 4 + 2].toString(16).padStart(2, '0') : null); } return out; };
const keysOf = (hex) => Int16Array.from(hex, (h) => h ? S.keyHex(h) : -1);
function bgFrame(cap, P, name, t) {
  const g = cap.groups[name], out = new Int16Array(W * H).fill(-1); if (!g || g.empty) return out;
  g.frames[t].forEach((id, k) => { if (id < 0) return; const x0 = g.x + (k % g.cols) * 8, y0 = g.y + ((k / g.cols) | 0) * 8, px = P.t8(id);
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const X = x0 + x, Y = y0 + y; if (X < 0 || Y < 0 || X >= W || Y >= H) continue; const v = px[y * 8 + x]; if (v >= 0) out[Y * W + X] = v; } });
  return out;
}
const setOf = (px) => new Set([...px].filter((v) => v >= 0));
const blank = (px) => px.every((v) => v < 0);
const tileAt = (img, c, r) => { const px = new Int16Array(64); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) px[y * 8 + x] = img[(r * 8 + y) * W + c * 8 + x]; return px; };
function palOf(pl, set) { const i = pl.findIndex((p) => [...set].every((k) => p.includes(k))); if (i < 0) throw new Error('no palette'); return i; }
const palWords = (pl) => { const b = Buffer.alloc(16 * 32); pl.forEach((p, i) => p.forEach((k, j) => b.writeUInt16LE(k, i * 32 + (j + 1) * 2))); return b; };
function colours(cap, more) {
  const n = new Map(), add = (hs) => { for (const h of hs) if (h) n.set(h, (n.get(h) || 0) + 1); };
  [...cap.tiles8.map((t) => '8x8:' + t), ...cap.cells16.map((t) => '16x16:' + t), ...cap.imgs].forEach((x) => add(SC.parse(x).px));
  for (const h of more) add(h);
  return n;
}

// ---- the light's lit palettes (beam2.c, tools/tables.py BLUT: the rim α 5/16 of (4, 7, 7), the core 10/16 of white) ----
const lit = (k, lv) => { const L = lv ? [7, 7, 7] : [4, 7, 7], a = lv ? 10 : 5, ch = (c, l) => c + (((7 - c) * l * a + 56) / 112 | 0);
  return (ch(k >> 6, L[2]) << 6) | (ch((k >> 3) & 7, L[1]) << 3) | ch(k & 7, L[0]); };
// the cone's cells (beam.c beam_cone: tile centres within ×1.1 / ×0.55 of the half angle, ×1.05 / ×0.8 of the length;
// the browser's half angle is storyBeam's h × 0.8): per row r (0-20: the box covers the rest), [a1, b1, a2, b2]
const BR = 21;
function cone(ox, oy, a, len, h) {
  const H8 = h * 0.8, rows = [];
  for (let r = 0; r < BR; r++) { let a1 = 99, b1 = -1, a2 = 99, b2 = -1;
    for (let c = 0; c < 40; c++) { const dx = c * 8 + 4 - ox, dy = r * 8 + 4 - oy, d = Math.hypot(dx, dy); let da = Math.atan2(dy, dx) - a;
      while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI; da = Math.abs(da);
      if (da < H8 * 35 / 32 && d < len * 34 / 32) { a1 = Math.min(a1, c); b1 = Math.max(b1, c + 1); }
      if (da < H8 * 18 / 32 && d < len * 26 / 32) { a2 = Math.min(a2, c); b2 = Math.max(b2, c + 1); } }
    rows.push(b1 < 0 ? null : [a1, b1, b2 < 0 ? a1 : a2, b2 < 0 ? a1 : b2]); }
  return rows;
}

const { WGX, WGY, wstep, wheelParts, wheelMask } = require('./wheel');

// ---- the moon's glow (the stage's sky, B.sky at y −40: tools/dump-themes.js' build/art/midway_sky*.png) ----
// The glow (game.js moon(): soft discs added with 'screen') as the stages' moons are (tools/moon.py): what it adds to the
// moonless sky's colour put on that colour's VCE colour, each channel to 3 bits by a 2×2 ordered dither (each shade to
// its nearest owned colour made rings of other hues). The moon's disc and craters, flat colours, stay as they are.
function readPng(f) {
  const b = fs.readFileSync(f); let o = 8, w, h, ct, idat = [];
  while (o < b.length) { const n = b.readUInt32BE(o), ty = b.toString('latin1', o + 4, o + 8), d = b.subarray(o + 8, o + 8 + n); o += 12 + n;
    if (ty === 'IHDR') { w = d.readUInt32BE(0); h = d.readUInt32BE(4); ct = d[9]; if (d[8] !== 8 || d[12]) throw new Error(f + ': not 8-bit'); }
    if (ty === 'IDAT') idat.push(d); }
  const bpp = ct === 6 ? 4 : ct === 2 ? 3 : 0; if (!bpp) throw new Error(f + ': colour type ' + ct);
  const raw = zlib.inflateSync(Buffer.concat(idat)), st = w * bpp, px = Buffer.alloc(h * st);
  for (let y = 0; y < h; y++) { const ft = raw[y * (st + 1)], line = raw.subarray(y * (st + 1) + 1, (y + 1) * (st + 1));
    for (let i = 0; i < st; i++) { const a = i >= bpp ? px[y * st + i - bpp] : 0, u = y ? px[(y - 1) * st + i] : 0, c = i >= bpp && y ? px[(y - 1) * st + i - bpp] : 0;
      const p = a + u - c, pa = Math.abs(p - a), pb = Math.abs(p - u), pc = Math.abs(p - c);
      px[y * st + i] = (line[i] + [0, a, u, (a + u) >> 1, pa <= pb && pa <= pc ? a : pb <= pc ? u : c][ft]) & 255; } }
  return { w, h, at: (x, y) => [px[(y * w + x) * bpp], px[(y * w + x) * bpp + 1], px[(y * w + x) * bpp + 2]] };
}
function moonGlow(cap, sky) {
  const SK = readPng(path.join(B, 'art/midway_sky.png')), NM = readPng(path.join(B, 'art/midway_skynm.png')), SY = 40;
  const g = cap.groups.sky, img = new Array(W * H).fill(null);
  g.frames[0].forEach((id, k) => { if (id < 0) return; const x0 = g.x + (k % g.cols) * 8, y0 = g.y + ((k / g.cols) | 0) * 8, p = SC.parse(cap.tiles8[id], 8, 8);
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const X = x0 + x, Y = y0 + y; if (X >= 0 && Y >= 0 && X < W && Y < H && p.px[y * 8 + x]) img[Y * W + X] = p.px[y * 8 + x]; } });
  const FLAT = new Set(['D', 'E', '2', '3', '4'].map((c) => S.PAL[c].slice(1).toLowerCase())), D2 = [0.125, 0.625, 0.875, 0.375];
  let n = 0;
  for (let Y = 0; Y < H && Y + SY < 240; Y++) for (let X = 0; X < W; X++) { const h = img[Y * W + X]; if (!h) continue;
    const s = SK.at(X, Y + SY), b = NM.at(X, Y + SY), hv = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
    if (s.some((v, j) => v !== hv[j])) throw new Error('the sky is not B.sky at ' + X + ',' + Y);
    if (s.every((v, j) => v === b[j]) || FLAT.has(h.toLowerCase())) continue;
    const bk = S.keyHex(b.map((v) => v.toString(16).padStart(2, '0')).join('')), bl = [(bk >> 3) & 7, bk >> 6, bk & 7], th = D2[(Y & 1) * 2 + (X & 1)];
    const lv = [0, 1, 2].map((j) => Math.max(0, Math.min(7, Math.floor(bl[j] + (hv[j] - b[j]) * 7 / 255 + th))));
    sky[Y * W + X] = (lv[1] << 6) | (lv[0] << 3) | lv[2]; n++; }
  return n;
}

// ---- a panel ----
// order: its 'obj' groups as game.js draws them; beam: it has the light; wheel: the park's
const SCN = [
  { name: 'park', op: 0, order: ['dots', 'sign', 'creak', 'leaves', 'bat'], wheel: 1, snap: ['sign'] },
  { name: 'train', op: 1, order: ['cart', 'rattle', 'ghost', 'boo', 'grin'], beam: 1, snap: ['rattle', 'boo'] },
  { name: 'lumi', op: 2, order: ['ghost', 'eek', 'stella', 'click', 'here', 'cart', 'ride', 'aboard'], beam: 1, snap: ['eek', 'click', 'here', 'ride', 'aboard'] },
  { name: 'lights', op: 3, order: [], wheel: 1, lit: 1 },
  { name: 'party', op: 4, order: ['party'], wheel: 1, lit: 1 },
];
const CVC0 = 2, CVC1 = 36, CVR0 = 22, CVR1 = 27, CVW = CVC1 - CVC0;
function panel(blob, sc, WP) {
  const cap = load(sc.name), T = cap.T;
  // (a turned or scaled picture (the CLOSED sign, the words that pop): the canvas blends its edges; each dot to the
  //  nearest of its own colours, those of the game's palette)
  const PALH = new Set(Object.values(S.PAL).filter((c) => /^#[0-9a-f]{6}$/i.test(c)).map((c) => c.slice(1).toLowerCase()));
  for (const n of sc.snap || []) { const ids = new Set(); cap.groups[n].frames.forEach((f) => (f || []).forEach((e) => ids.add(e[1])));
    const own = [...new Set([...ids].flatMap((id) => SC.parse(cap.imgs[id]).px.filter((h) => h && PALH.has(h))))], rgb = (h) => [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
    const near = (h) => { const a = rgb(h); let bd = 1e9, bh = h; for (const o of own) { const b = rgb(o), d = (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2; if (d < bd) { bd = d; bh = o; } } return bh; };
    for (const id of ids) { const p = SC.parse(cap.imgs[id]); cap.imgs[id] = p.w + 'x' + p.h + ':' + p.px.map((h) => h ? near(h) + '.' : '-').join(''); }
    if (process.env.ST_DBG) console.log(sc.name, n, 'its colours', own); }
  const pn = PK.panels[sc.op], boxHex = rgbaHex(PK.pics.boxes[sc.op][0]);
  S.forceKeys(colours(cap, [boxHex, ...(sc.wheel ? [['3d3a7a']] : [])]));
  const P = S.pics(cap), K = (c) => S.keyPal(c);
  // the box (the browser's lines 170-239), over everything
  const box = new Int16Array(W * H).fill(-1); keysOf(boxHex).forEach((v, i) => { box[170 * W + i] = v; });
  // the light: each frame's cones; the cells it ever covers keep to palettes 0 .. P − 1
  const beams = []; const lightC = new Set();
  for (let t = 0; t < T; t++) { const rec = cap.rec.storyBeam[t]; if (!sc.beam || !rec.length) { beams.push(null); continue; }
    if (rec.length > 1) throw new Error('two lights');
    const [ox, oy, a, len, h] = rec[0], rows = cone(ox, oy, a, len, h); beams.push(rows);
    rows.forEach((s, r) => { if (s) for (let c = s[0]; c < s[1]; c++) lightC.add(r * 40 + c); }); }
  const sky = bgFrame(cap, P, 'sky', 0);
  moonGlow(cap, sky);
  const fstates = [], fidx = [];
  for (let t = 0; t < T; t++) { const key = cap.groups.front.frames[t].join(); let i = fstates.findIndex((s) => s.key === key); if (i < 0) { i = fstates.length; fstates.push({ key, t }); } fidx.push(i); }
  // the wheel's backdrop: the sky's bands (the park): a line's colour 0 where the sky is that colour
  let BD = null, foot = null;
  if (sc.wheel) {
    BD = new Int16Array(H); const lineCol = (y) => { const m = new Map(); for (let x = 0; x < W; x++) { const v = sky[y * W + x]; m.set(v, (m.get(v) || 0) + 1); } return [...m].sort((a, b) => b[1] - a[1]); };
    for (let y = 0; y < H; y++) { const l = lineCol(y); BD[y] = l[0][1] >= W * 0.9 ? l[0][0] : -2; }
    // (a line of dots between two bands: the band above's colour)
    for (let y = 1; y < H; y++) if (BD[y] === -2 && y > 40) BD[y] = BD[y - 1];
    // where the wheel can be: its sprites' boxes at every x it drifts to
    foot = new Uint8Array(W * H); const xs = new Set(cap.rec.drawFerris.map((r) => r[0][1]));
    for (const x of xs) for (let y = 100 + WGY; y < 100 + WGY + 128; y++) for (let X = x + WGX; X < x + WGX + 128; X++) if (X >= 0 && X < W && y >= 0 && y < H) foot[y * W + X] = 1;
  }
  const comp = fstates.map((s) => { const f = bgFrame(cap, P, 'front', s.t), img = new Int16Array(W * H);
    for (let i = 0; i < W * H; i++) { const y = (i / W) | 0; let v = box[i] >= 0 ? box[i] : f[i] >= 0 ? f[i] : sky[i];
      if (BD && box[i] < 0 && f[i] < 0 && BD[y] >= 0 && (v === BD[y] || (foot[i] && y > 60 && sky[i] !== BD[y] && lineIsDots(y)))) v = -1;
      img[i] = v; }
    return img; });
  if (process.env.ST_PNG) { const d = Buffer.alloc(W * H * 4), img = comp[0];
    for (let i = 0; i < W * H; i++) { const k = img[i]; const [r, g, b] = k < 0 ? [255, 0, 255] : [((k >> 3) & 7) * 255 / 7, (k >> 6) * 255 / 7, (k & 7) * 255 / 7]; d[i * 4] = r; d[i * 4 + 1] = g; d[i * 4 + 2] = b; d[i * 4 + 3] = 255; }
    fs.writeFileSync('/tmp/op/st_' + sc.name + '.png', require('./run.js').png(W, H, d)); }
  function lineIsDots(y) { let n = 0; for (let x = 0; x < 64; x++) if (sky[y * W + x] !== sky[y * W + x + 1]) n++; return n > 40; }
  // the canvas: all black inside
  for (let r = CVR0; r < CVR1; r++) for (let c = CVC0; c < CVC1; c++) for (const img of comp) { const t = tileAt(img, c, r); if (!t.every((v) => v === K('0'))) throw new Error(sc.name + ': the canvas is not black at ' + c + ',' + r); }
  // tiles
  const tl = [], tmap = new Map(); const tileOf = (px) => { if (blank(px)) return null; const k = px.join(','); let e = tmap.get(k); if (!e) { e = { id: tl.length, px }; tmap.set(k, e); tl.push(e); } return e; };
  const inCv = (c, r) => c >= CVC0 && c < CVC1 && r >= CVR0 && r < CVR1;
  const cells = comp.map((img) => { const a = new Array(40 * 30).fill(null); for (let r = 0; r < 30; r++) for (let c = 0; c < 40; c++) if (!inCv(c, r)) a[r * 40 + c] = tileOf(tileAt(img, c, r)); return a; });
  const litT = new Set(); for (const a of cells) for (const i of lightC) if (a[i]) litT.add(a[i]);
  // palettes: the lit cells' first (≤ 4), their copies, then the rest; 15 the canvas's
  const CVP = [K('0'), K('x'), K('7')];
  // (the rest: into any palette with room, the base ones (their lit copies grow with them) and the canvas's too)
  let bgPal, NP = 0;
  const fill = (pals, sets, can) => { for (const st of [...new Map(sets.map((x) => [[...x].sort().join(), x])).values()].sort((x, y) => y.size - x.size)) {
      let bi = -1, add = 99; pals.forEach((p, i) => { if (!can(i)) return; const miss = [...st].filter((k) => !p.includes(k)).length; if (p.length + miss <= 15 && miss < add) { add = miss; bi = i; } });
      if (bi < 0) throw new Error(sc.name + ': BG palettes full'); for (const k of st) if (!pals[bi].includes(k)) pals[bi].push(k); } };
  if (sc.beam) {
    let base; for (const n of [4, 5]) { try { base = S.solvePals([...litT].map((e) => setOf(e.px)), n, false).filter((p) => p.length); break; } catch (e) { if (n === 5) throw e; } }   // (5: 15 lit + the canvas)
    NP = base.length;
    const pals = [...base]; while (pals.length < 15 - 2 * NP) pals.push([]); pals.push(CVP.slice());
    fill(pals, tl.filter((e) => !litT.has(e)).map((e) => setOf(e.px)), () => true);
    const cv = pals.pop(), more = pals.slice(NP);
    bgPal = [...pals.slice(0, NP), ...pals.slice(0, NP).map((p) => p.map((k) => lit(k, 0))), ...pals.slice(0, NP).map((p) => p.map((k) => lit(k, 1))), ...more, cv];
  } else { const pals = []; while (pals.length < 15) pals.push([]); pals.push(CVP.slice()); fill(pals, tl.map((e) => setOf(e.px)), () => true); bgPal = pals; }
  const usable = bgPal.map((p, i) => i < NP || i >= 3 * NP);
  const palNo = tl.map((e) => { const st = setOf(e.px); const i = bgPal.findIndex((p, j) => usable[j] && (!litT.has(e) || j < NP) && [...st].every((k) => p.includes(k))); if (i < 0) throw new Error('no palette'); return i; });
  // VRAM: the BAT 64 × 32 (0-2047), tiles from MT0 (128 empty), the canvas's after them; sprite cells from 504 down
  const ent = (e) => e ? (palNo[e.id] << 12) | (MT0 + e.id) : MT0 - 1;
  const TC = MT0 + tl.length;
  const bat = new Uint16Array(64 * 32).fill(MT0 - 1);
  cells[fidx[0]].forEach((e, i) => { bat[((i / 40) | 0) * 64 + i % 40] = ent(e); });
  for (let r = CVR0; r < CVR1; r++) for (let c = CVC0; c < CVC1; c++) bat[r * 64 + c] = (15 << 12) | (TC + (r - CVR0) * CVW + c - CVC0);
  const tilesBuf = Buffer.concat([Buffer.alloc(32), ...tl.map((e, i) => S.bgTile(e.px, bgPal[palNo[i]]))]);
  // ---- sprites: per frame the instances (front first), holes where the box is ----
  const lookMap = new Map(), ll = [], cmap = new Map(), cl = [];
  const cellOf = (px) => { const k = px.join(','); let e = cmap.get(k); if (!e) { e = { id: cl.length, px }; cmap.set(k, e); cl.push(e); } return e; };
  const sprites = [];
  for (let t = 0; t < T; t++) { const list = [];
    for (const n of sc.order) for (const [, im, x, y] of cap.groups[n].frames[t] || []) { const I = P.img(im), px = Int16Array.from(I.px);
      for (let yy = 0; yy < I.h; yy++) for (let xx = 0; xx < I.w; xx++) { const X = x + xx, Y = y + yy; if (X >= 0 && Y >= 0 && X < W && Y < H && box[Y * W + X] >= 0) px[yy * I.w + xx] = -1; }
      const k = I.w + 'x' + I.h + ':' + px.join(','); let e = lookMap.get(k);
      if (!e) { const parts = []; for (let cy = 0; cy < I.h; cy += 16) for (let cx = 0; cx < I.w; cx += 16) { const q = new Int16Array(256).fill(-1);
          for (let yy = 0; yy < 16 && cy + yy < I.h; yy++) for (let xx = 0; xx < 16 && cx + xx < I.w; xx++) q[yy * 16 + xx] = px[(cy + yy) * I.w + cx + xx];
          if (!blank(q)) parts.push({ dx: cx, dy: cy, cell: cellOf(q) }); }
        e = { id: ll.length, parts }; lookMap.set(k, e); ll.push(e); }
      if (e.parts.length) list.push({ x, y, look: e }); }
    sprites.push(list.reverse()); }
  if (ll.length > 255) throw new Error(sc.name + ': looks ' + ll.length);
  // (the ending's lit wheel: a car's window 'm' (game.js drawFerris: lit, (k + (S.frame >> 5)) % 3 === 0) is a sprite of
  //  its own over the unlit car the ROM draws: wheel.c wh_lit)
  const winCell = sc.lit ? cellOf(Int16Array.from({ length: 256 }, (_, i) => (i >> 4) < 2 && (i & 15) < 6 ? K('m') : -1)) : null;
  const wcol = sc.wheel ? [K('2'), K('1'), K('3')] : null;
  const spPal = S.solvePals([...cl.map((e) => setOf(e.px)), ...(wcol ? [new Set(wcol)] : [])], 16, false);
  // (the wheel's palette: its colours at 1, 2, 3 (the ROM draws index 1 and 2): one of its own if need be)
  let WPAL = -1;
  if (wcol) { WPAL = spPal.findIndex((p) => p[0] === wcol[0] && p[1] === wcol[1] && p[2] === wcol[2]);
    if (WPAL < 0) { const i = spPal.findIndex((p) => wcol.every((k) => p.includes(k))); const rest = spPal[i].filter((k) => !wcol.includes(k)); spPal[i] = [...wcol, ...rest]; WPAL = i; } }
  // the wheel's sprites that can show: any dot of it where the background is clear, at any x it drifts to
  let wmask = 0, wn = 0;
  if (sc.wheel) { const xs = [...new Set(cap.rec.drawFerris.map((r) => r[0][1]))]; wmask = wheelMask(WP, (x, y) => xs.some((hx) => { const sx = hx + x, sy = 100 + y; return sx >= 0 && sx < W && sy >= 0 && sy < H && comp.some((img) => img[sy * W + sx] < 0); }));
    for (let b = 0; b < 16; b++) if (wmask & (1 << b)) wn++; }
  // ---- VRAM: sprite cells: the looks' from 504 down; the wheel's two sets of 64 below them (4-aligned) ----
  const cellAt = cl.map((_, i) => 503 - i);
  let low = 504 - cl.length; const WS = [];
  if (sc.wheel) { low &= ~3; low -= 4 * wn; WS[0] = low; low -= 4 * wn; WS[1] = low; }
  if (process.env.ST_DBG) { const by = new Map(); for (const n of sc.order) { const cs = new Set(); for (let t = 0; t < T; t++) for (const [, im] of cap.groups[n].frames[t] || []) { const I = P.img(im); cs.add(I.w + 'x' + I.h + ':' + I.px.join()); } by.set(n, cs.size); } console.log(sc.name, 'looks by group', [...by]); }
  if (!process.env.ST_NOV && (TC + CVW * (CVR1 - CVR0)) * 16 > low * 64) throw new Error(sc.name + ': VRAM ' + JSON.stringify({ tiles: tl.length, cells: cl.length }));
  const cellBuf = Buffer.alloc(cl.length * 128); cl.forEach((e, i) => S.sprCell(e.px, spPal[palOf(spPal, setOf(e.px))]).copy(cellBuf, (cl.length - 1 - i) * 128));
  // ---- the stream ----
  // (a sprite: 1 byte if it is the last frame's of its place in the list with the same look, moved −8 .. +7 each way
  //  ((dx + 8) << 4 | dy + 8; not 0xFF), else 0xFF, x s16, y, look. The light at 30 Hz (as in play), its rows' spans by
  //  their change from the last frame's (a byte: 3⁴ moves of −1 .. +1, or 0xFF and the 4); the wheel's step | 0x40 when
  //  its x has gone a dot left)
  const pieces = []; let cur = [], curLen = 0, prevS = [], prevB = { r0: 0, n: 0, rows: [] }, prevWX = 160;
  const DC = (d) => (d[0] + 1) * 27 + (d[1] + 1) * 9 + (d[2] + 1) * 3 + (d[3] + 1);
  for (let t = 0; t < T; t++) {
    const ch = []; if (t && fidx[t] !== fidx[t - 1]) cells[fidx[t]].forEach((e, i) => { if (e !== cells[fidx[t - 1]][i]) ch.push([((i / 40) | 0) * 64 + i % 40, ent(e)]); });
    if (ch.length > 254) throw new Error(sc.name + ': frame ' + t + ' changes ' + ch.length);
    const out = [ch.length]; for (const [a, v] of ch) out.push(a & 255, a >> 8, v & 255, v >> 8);
    out.push(sprites[t].length);
    sprites[t].forEach((sp, i) => { const p = prevS[i], dx = p ? sp.x - p.x : 99, dy = p ? sp.y - p.y : 99;
      if (p && p.look === sp.look && dx >= -8 && dx <= 7 && dy >= -8 && dy <= 7 && !(dx === 7 && dy === 7)) out.push(((dx + 8) << 4) | (dy + 8));
      else out.push(0xFF, sp.x & 255, (sp.x >> 8) & 255, sp.y, sp.look.id); });
    prevS = sprites[t];
    if (sc.beam) {
      const rows = beams[t & ~1]; let r0 = 0, r1 = 0; if (rows) { r0 = rows.findIndex(Boolean); r1 = BR; while (r1 > 0 && !rows[r1 - 1]) r1--; if (r0 < 0) r0 = r1 = 0; }
      const now = []; for (let r = r0; r < r1; r++) now.push(rows[r] || [0, 0, 0, 0]);
      if (r0 === prevB.r0 && r1 - r0 === prevB.n && now.every((v, i) => v.join() === prevB.rows[i].join())) out.push(0);
      else { if (r0 === prevB.r0 && r1 - r0 === prevB.n) out.push(1); else out.push(2, r0, r1 - r0);
        now.forEach((v, i) => { const r = r0 + i, o = r >= prevB.r0 && r < prevB.r0 + prevB.n ? prevB.rows[r - prevB.r0] : null, d = o && v.map((x, k) => x - o[k]);
          if (d && d.every((x) => x >= -1 && x <= 1)) out.push(DC(d)); else out.push(0xFF, ...v); }); }
      prevB = { r0, n: r1 - r0, rows: now };
    }
    if (sc.wheel) { const x = cap.rec.drawFerris[t][0][1]; if (x !== prevWX && x !== prevWX - 1) throw new Error('the wheel jumps'); out.push(wstep(t) | (x !== prevWX ? 0x40 : 0)); prevWX = x; }
    const f = Buffer.from(out);
    if (curLen + f.length + 1 > 8192) { cur.push(Buffer.from([0xFF])); pieces.push(Buffer.concat(cur)); cur = []; curLen = 0; }
    cur.push(f); curLen += f.length; }
  pieces.push(Buffer.concat(cur));
  // looks: offsets (u16) then n × (dx, dy, pattern word u16, palette)
  const lko = Buffer.alloc(ll.length * 2), lkl = []; let lkn = ll.length * 2;
  ll.forEach((e, i) => { lko.writeUInt16LE(lkn, i * 2); const b = Buffer.alloc(1 + e.parts.length * 5); b[0] = e.parts.length;
    e.parts.forEach((p, j) => { b[1 + j * 5] = p.dx; b[2 + j * 5] = p.dy; b.writeUInt16LE(cellAt[p.cell.id] * 2, 3 + j * 5); b[5 + j * 5] = palOf(spPal, setOf(p.cell.px)); }); lkl.push(b); lkn += b.length; });
  const lk = Buffer.concat([lko, ...lkl]);
  // the text: 3 lines (n, letters) and the panel's full length (game.js: the letters × 2 + 20)
  const L = pn.lines.map(([s]) => s); if (L.length !== 3) throw new Error('lines');
  const tx = Buffer.concat(L.map((s) => Buffer.concat([Buffer.from([s.length]), Buffer.from(s, 'latin1')])));
  const full = L.join('').length * 2 + 20; if (T !== full + 221) throw new Error(sc.name + ': T ' + T + ' ≠ ' + (full + 221));
  // the descriptor
  const pk = (buf, v0) => { const out = []; for (let o = 0; o < buf.length; o += 8192) out.push([v0 + o / 2, LZ.pack(buf.slice(o, o + 8192))]); return out; };
  const chunks = [...pk(Buffer.from(bat.buffer), 0), ...pk(tilesBuf, (MT0 - 1) * 16), ...(cl.length ? pk(cellBuf, (504 - cl.length) * 64) : [])];
  const R = { ch: chunks.map(([v, p]) => [v, blob.put(p)]), bp: blob.put(palWords(bgPal)), sp: blob.put(palWords(spPal)), lk: blob.put(lk), tx: blob.put(tx), pc: pieces.map((p) => blob.put(p)) };
  const d = [T & 255, T >> 8, full & 255, full >> 8, chunks.length];
  const desc = () => { const o = [...d]; for (const [v, r] of R.ch) o.push(v & 255, v >> 8, ...ref(r));
    o.push(...ref(R.bp), ...ref(R.sp), ...ref(R.lk), ...ref(R.tx), ...tail); o.push(R.pc.length); for (const r of R.pc) o.push(...ref(r)); return Buffer.from(o); };
  const tail = [TC & 255, TC >> 8, NP, sc.wheel ? wmask & 255 : 0, sc.wheel ? wmask >> 8 : 0, WS[0] || 0, (WS[0] || 0) >> 8, WS[1] || 0, (WS[1] || 0) >> 8, WPAL < 0 ? 0 : WPAL];
  { const w = winCell ? cellAt[winCell.id] * 2 : 0; tail.push(winCell ? 1 : 0, w & 255, w >> 8, winCell ? palOf(spPal, setOf(winCell.px)) : 0); }
  // (the backdrop: per band its first line and colour: up to 4)
  const bands = []; if (BD) { let c = -9; for (let y = 0; y < H; y++) { const v = BD[y] < 0 ? c : BD[y]; if (v !== c) { bands.push([y, v]); c = v; } } }
  if (!bands.length) bands.push([0, K("0")]); bands[0][0] = 0;
  if (bands.length > 4) throw new Error(sc.name + ': bands ' + JSON.stringify(bands));
  tail.push(bands.length); for (const [y, v] of bands) tail.push(y, v & 255, v >> 8);
  const st = { wmask: wmask.toString(16), T, full, tiles: tl.length, TC, lit: litT.size, NP, looks: ll.length, cells: cl.length, low, bgpal: bgPal.filter((p) => p.length).length, sppal: spPal.length,
    stream: pieces.reduce((a, p) => a + p.length, 0), chunks: chunks.reduce((a, [, p]) => a + p.length, 0), bands };
  console.log(sc.name, JSON.stringify(st));
  // (per line: the sprites' 16-dot units, the most of any frame: over 16 the VDC leaves some out)
  let worst = [0, 0, 0];
  for (let t = 0; t < T; t++) { const u = new Uint8Array(H); for (const sp of sprites[t]) for (const p of sp.look.parts) for (let y = 0; y < 16; y++) { const Y = sp.y + p.dy + y; if (Y >= 0 && Y < H) u[Y]++; }
    if (sc.wheel) for (let b = 0; b < 16; b++) if (wmask & (1 << b)) for (let y = 0; y < 32; y++) { const Y = 100 + WGY + (b >> 2) * 32 + y; if (Y < H) u[Y] += 2; }
    for (let y = 0; y < H; y++) if (u[y] > worst[0]) worst = [u[y], t, y]; }
  console.log('  sprite units a line at most', worst);
  return desc;
}

if (require.main === module) {
  const blob = new Blob();
  const WP = wheelParts();
  const descs = SCN.map((sc) => panel(blob, sc, WP));
  blob.pack();
  const ats = descs.map((f) => blob.put(f()));
  blob.pack2();
  const h = ['/* generated by tools/story.js */', '#pragma once'];
  ats.forEach((r, i) => h.push(`#define OP${i}_B ${r.o >> 13}`, `#define OP${i}_O 0x${(r.o & 0x1FFF).toString(16)}`));
  h.push(`#define CVC0 ${CVC0}`, `#define CVR0 ${CVR0}`, `#define CVW ${CVW}`, `#define CVH ${CVR1 - CVR0}`);
  fs.writeFileSync(path.join(B, 'story.h'), h.join('\n') + '\n');
  fs.writeFileSync(path.join(B, 'story.bin'), blob.b);
  console.log('story.bin', blob.b.length, 'bytes', Math.ceil(blob.b.length / 8192), 'banks');
}
module.exports = { Blob, ref, load, PK, rgbaHex, keysOf, bgFrame, setOf, blank, tileAt, palOf, palWords, colours, moonGlow, W, H, MT0 };
