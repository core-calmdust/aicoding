// GHOST TRAIN (PC Engine): the manor map between stages (game.js drawMap / drawMapWin / bakeMap) from its capture
// (tools/extract-map.js → build/map/cap.bin) → build/map.bin (the card's shared data, MAP) and build/map.h, played by
// src/map.c (bank 29). claude/pce-ghost-spec.md §6.10.
//
// The background: the browser's own screens (320 × 240 as they are), each 8 × 8 cell a tile:
//   L n   the first n windows lit (n 0-15), their light without its slow flicker, no ghost at home;
//   C d   window d with the next stage's ghosts peeking out, its blink on and off (d 1-15), no eyes;
//   the caption's bar (the black of R(40, 228, 240, 12)) over rows 28-29.
// The map after stage d (1-15) shows L d−1, from t 40 L d, from t 150 C d (on or off by t >> 3) and the bar: the ROM
// writes L 0's BAT and then the changes of L 1 .. L d−1, the later ones as they come. Each tile is in VRAM only for
// the maps that show it: the tiles are put in groups by the maps they are in, each group a run of VRAM no group of
// the same map overlaps (the ROM loads the groups of its map).
// Colours: each pixel to the nearest (OKLab) of the 512, or where that is more than 0.04 off (the sky's and the
// moon's soft glows, the light), 4 × 4 ordered dither of the two levels round it in each of R, G, B; then 16 palettes
// of 15 for the tiles (k-means: each tile to the palette that shows it best, each palette the 15 colours best for its
// tiles). The backdrop (VCE colour 0) is the most used colour.
// Sprites (drawn by the ROM, 16 × 16 cells): the ghosts at home in the lit windows (bobbing), the eyes in window d,
// the bats, the cart and its flashlight's light (50%: a checkerboard), the flying ghosts (the sheets at half size),
// the flash as a window lights (its disc in the Bayer dither of its fading), the caption and ROUND n (the font, the
// ROM's: text and its shadow at +1, +1; the caption's colour blinks 'l' / '7' by a palette entry).
'use strict';
const fs = require('fs'), path = require('path'), v8 = require('v8');
const S = require('./scenes'), LZ = require('./lzw');
const B = path.join(__dirname, '../build');
const W = 320, H = 240;
const cap = v8.deserialize(fs.readFileSync(path.join(B, 'map', 'cap.bin')));
const rgbaHex = (p) => { const u = Buffer.from(p.b64, 'base64'), out = []; for (let i = 0; i < p.w * p.h; i++) out.push(u[i * 4 + 3] >= 128 ? u.slice(i * 4, i * 4 + 3).toString('hex') : null); return out; };
const KP = (c) => S.nearKey(S.PAL[c].slice(1));

// ---- colours ----
const LAB = []; for (let k = 0; k < 512; k++) LAB.push(S.oklab(((k >> 3) & 7) * 255 / 7, (k >> 6) * 255 / 7, (k & 7) * 255 / 7));
const D2 = (a, b) => { const x = LAB[a], y = LAB[b]; return (x[0] - y[0]) ** 2 + (x[1] - y[1]) ** 2 + (x[2] - y[2]) ** 2; };
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const NEAR = new Map();
function near(h) { let v = NEAR.get(h); if (v === undefined) { const o = S.oklab(parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)); let bd = 1e9, bk = 0;
  for (let k = 0; k < 512; k++) { const d = (LAB[k][0] - o[0]) ** 2 + (LAB[k][1] - o[1]) ** 2 + (LAB[k][2] - o[2]) ** 2; if (d < bd) { bd = d; bk = k; } }
  v = [bk, Math.sqrt(bd)]; NEAR.set(h, v); } return v; }
function keyAt(h, x, y) {
  const n = near(h); if (n[1] < 0.04) return n[0];
  const b = (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16 - 0.5, q = [0, 2, 4].map((o) => Math.max(0, Math.min(7, Math.round(parseInt(h.slice(o, o + 2), 16) * 7 / 255 + b))));
  return (q[1] << 6) | (q[0] << 3) | q[2];
}
const screenKeys = (hex) => Int16Array.from(hex, (h, i) => keyAt(h, i % W, (i / W) | 0));

// ---- the screens ----
const SCR = [];   // { name, px }
const L = cap.L.map((p, n) => { SCR.push({ name: 'L' + n, px: screenKeys(rgbaHex(p)) }); return SCR.length - 1; });
const CON = [null], COFF = [null];
cap.C.forEach(([on, off], i) => { SCR.push({ name: 'C' + (i + 1) + 'on', px: screenKeys(rgbaHex(on)) }); CON.push(SCR.length - 1); SCR.push({ name: 'C' + (i + 1) + 'off', px: screenKeys(rgbaHex(off)) }); COFF.push(SCR.length - 1); });
const BAR = { c0: 5, c1: 35, r0: 28, r1: 30 };
{ const px = Int16Array.from(SCR[L[0]].px), k1 = KP('1'); for (let y = 228; y < 240; y++) for (let x = 40; x < 280; x++) px[y * W + x] = k1; SCR.push({ name: 'bar', px }); }
const SBAR = SCR.length - 1;
// (the caption's bar over rows 28-29 alone: nothing else on them changes from screen to screen)
for (const s of SCR) if (s.name !== 'bar') for (let y = 224; y < 240; y++) for (let x = 0; x < W; x++) if (s.px[y * W + x] !== SCR[L[0]].px[y * W + x]) throw new Error('map: rows 28-29 change in ' + s.name);

// ---- the cells' tiles, the palettes ----
const tileAt = (px, c, r) => { const t = new Int16Array(64); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) t[y * 8 + x] = px[(r * 8 + y) * W + c * 8 + x]; return t; };
const raw = new Map(), rl = [];
const cellsOf = SCR.map((s) => { const a = []; for (let r = 0; r < 30; r++) for (let c = 0; c < 40; c++) { const t = tileAt(s.px, c, r), k = t.join(','); let e = raw.get(k); if (!e) { e = { id: rl.length, px: t, n: 0 }; raw.set(k, e); rl.push(e); } e.n++; a.push(e.id); } return a; });
const cnt = new Map(); rl.forEach((e) => e.px.forEach((k) => cnt.set(k, (cnt.get(k) || 0) + e.n)));
const BG = [...cnt].sort((a, b) => b[1] - a[1])[0][0];
rl.forEach((e) => { const h = new Map(); e.px.forEach((k) => { if (k !== BG) h.set(k, (h.get(k) || 0) + 1); }); e.h = [...h]; e.w = Math.sqrt(e.n); });
const NP = 16;
const terr = (e, p) => { let s = 0; for (const [k, c] of e.h) { if (p.has(k)) continue; let m = D2(k, BG); for (const q of p) { const d = D2(k, q); if (d < m) m = d; } s += c * m; } return s; };
let P = Array.from({ length: NP }, () => new Set());
for (const e of [...rl].sort((a, b) => b.h.length - a.h.length || a.id - b.id)) { let bi = -1, ba = 99;
  for (let i = 0; i < NP; i++) { const miss = e.h.filter(([k]) => !P[i].has(k)).length; if (P[i].size + miss <= 15 && miss < ba) { ba = miss; bi = i; } }
  if (bi >= 0) e.h.forEach(([k]) => P[bi].add(k)); }
const asg = new Int16Array(rl.length);
const assign = () => { let tot = 0; rl.forEach((e, i) => { let b = 0, be = 1e18; for (let j = 0; j < NP; j++) { const x = terr(e, P[j]); if (x < be) { be = x; b = j; } } asg[i] = b; tot += be * e.w; }); return tot; };
for (let it = 0; it < 12; it++) {
  assign();
  for (let j = 0; j < NP; j++) {
    const items = []; rl.forEach((e, i) => { if (asg[i] === j) e.h.forEach(([k, c]) => items.push([k, c * e.w, D2(k, BG)])); });
    const cand = new Set(items.map((x) => x[0])), p = new Set();
    while (p.size < 15 && cand.size) { let bk = -1, bg = 0; for (const q of cand) { let g = 0; for (const x of items) { const d = D2(x[0], q); if (d < x[2]) g += (x[2] - d) * x[1]; } if (g > bg) { bg = g; bk = q; } }
      if (bk < 0) break; p.add(bk); cand.delete(bk); for (const x of items) { const d = D2(x[0], bk); if (d < x[2]) x[2] = d; } }
    P[j] = p; }
}
const err = assign();
const pals = P.map((p) => [...p].sort((a, b) => a - b));
// each tile in its palette's colours; then the same pictures (and palette) one tile
const tl = [], tmap = new Map();
const tileOfRaw = rl.map((e, i) => { const p = P[asg[i]], px = e.px.map((k) => { if (k === BG || p.has(k)) return k; let m = D2(k, BG), b = BG; for (const q of p) { const d = D2(k, q); if (d < m) { m = d; b = q; } } return b; });
  const key = asg[i] + ':' + px.join(','); let t = tmap.get(key); if (!t) { t = { id: tl.length, px, pal: asg[i], blank: px.every((k) => k === BG) }; tmap.set(key, t); tl.push(t); } return t; });
const scrT = cellsOf.map((a) => a.map((id) => tileOfRaw[id]));

// ---- which maps (d 1-15) show each tile; the groups; their VRAM ----
const mapsOf = new Map(); tl.forEach((t) => mapsOf.set(t, 0));
const need = (si, d, rows) => scrT[si].forEach((t, i) => { const r = (i / 40) | 0; if (rows && !rows(r, i % 40)) return; mapsOf.set(t, mapsOf.get(t) | (1 << (d - 1))); });
const inBar = (r, c) => r >= BAR.r0 && r < BAR.r1 && c >= BAR.c0 && c < BAR.c1;
for (let d = 1; d <= 15; d++) { need(L[d - 1], d); need(L[d], d); need(CON[d], d); need(COFF[d], d); need(SBAR, d, inBar); }
const T0 = 128;   // (the blank tile: tile 128; the BAT 64 × 32 is tiles 0-127)
const groups = new Map(); for (const t of tl) { if (t.blank) continue; const m = mapsOf.get(t); if (!m) continue; if (!groups.has(m)) groups.set(m, []); groups.get(m).push(t); }
const gl = [...groups].map(([m, ts]) => ({ m, ts })).sort((a, b) => b.ts.length - a.ts.length || a.m - b.m);
const placed = [];
for (const g of gl) { let s = T0 + 1;
  for (;;) { const hit = placed.find((q) => (q.m & g.m) && s < q.s + q.ts.length && q.s < s + g.ts.length); if (!hit) break; s = hit.s + hit.ts.length; }
  g.s = s; placed.push(g); g.ts.forEach((t, i) => { t.vt = s + i; }); }
const TEND = Math.max(...placed.map((g) => g.s + g.ts.length));
const word = (t) => t.blank ? T0 : (t.pal << 12) | t.vt;

// ---- sprites ----
const SATB = 0x7E00;   // (the sprite tables: 0x7E00, 0x7F00; the cells below them)
const spx = (hex, w) => Int16Array.from(hex, (h) => h ? S.nearKey(h) : -1);
// the ghost at home (bob 0): its dots from the window's centre
const gd = cap.ghost, GX0 = Math.min(...gd.map((d) => d[0])), GY0 = Math.min(...gd.map((d) => d[1]));
if (Math.max(...gd.map((d) => d[0])) - GX0 >= 16 || Math.max(...gd.map((d) => d[1])) - GY0 >= 15) throw new Error('map: the ghost over a cell');
const ghost = new Int16Array(256).fill(-1); gd.forEach(([x, y, r, g, b]) => { ghost[(y - GY0) * 16 + x - GX0] = S.nearKey([r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('')); });
// the eyes: a pair ('x', 1 × 2 each, 2 apart)
const eyes = new Int16Array(256).fill(-1); for (const x of [0, 2]) for (const y of [0, 1]) eyes[y * 16 + x] = KP('x');
const EYES = [[-5, -6], [3, 5], [4, -9]];
// the bats (their wings up / level): from (x − 4, y − 2) of the table's (x, y)
const bat = [1, 0].map((f) => { const c = new Int16Array(256).fill(-1), k = KP('1'), R = (x, y, w, h) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) c[(y + j) * 16 + x + i] = k; };
  R(3, 2, 3, 2); R(0, f ? 0 : 2, 3, 1); R(6, f ? 0 : 2, 3, 1); return c; });
// the cart (its centre at (8, 12)), its light (from (cx + 3, cy − 13)): the triangle half lit, every other dot
const cart = spx(rgbaHex(cap.cart));
const beam = new Int16Array(256).fill(-1); { const bh = rgbaHex(cap.beam), kl = KP('l'); for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const X = x + 3, Y = y + 1; if (Y < 16 && bh[Y * 24 + X] && ((x + y) & 1) === 0) beam[y * 16 + x] = kl; } }
// (the browser's triangle: (cx + 3, cy − 8), (cx + 18, cy − 13), (cx + 18, cy − 3); extract-map drew it at cy = 14)
const sheets = cap.sheets.map((p) => spx(rgbaHex(p)));
const cells = [ghost, eyes, bat[0], bat[1], cart, beam, sheets[0], sheets[1]];
const sets = cells.map((c) => new Set([...c].filter((k) => k >= 0)));
const sp = S.solvePals(sets, 3, false);
while (sp.length < 3) sp.push([]);
const cellPal = sets.map((s) => sp.findIndex((p) => [...s].every((k) => p.includes(k))));
// palette 3: the flash ('l'); 4: the letters (1 the caption's, blinking, 2 the shadow '0', 3 'x' (ROUND))
sp[3] = [KP('l')]; sp[4] = [KP('7'), KP('0'), KP('x')];
const NC = cells.length, C0 = SATB / 64 - 1 - NC;   // (the cells from just under the table down; then 9 × 2 for the flash, 20 for the letters)
const CFL = C0 - 18, CTX = CFL - 20;
if (TEND * 16 > CTX * 64) throw new Error('map: VRAM: tiles to ' + TEND + ', cells from ' + CTX);
const cellBuf = Buffer.concat(cells.map((c, i) => S.sprCell(c, sp[cellPal[i]])));
// the flash's disc (r 16 round (20, 20) of its picture): a 48 × 48 mask from (x − 24, y − 2 − 24), 3 words a row
const fm = Buffer.alloc(48 * 6); { const fh = rgbaHex(cap.flash); for (let y = 0; y < 48; y++) for (let x = 0; x < 48; x++) { const X = x - 4, Y = y - 4; if (X >= 0 && Y >= 0 && X < 40 && Y < 40 && fh[Y * 40 + X]) { const o = y * 6 + (x >> 4) * 2; fm.writeUInt16LE(fm.readUInt16LE(o) | (0x8000 >> (x & 15)), o); } } }
// the flash's fading (1 − j / 10, j = t − 40): per j the four rows of its Bayer pattern (a dot when its threshold is under)
const bay = []; for (let j = 0; j < 10; j++) for (let y = 0; y < 4; y++) { let w = 0; for (let x = 0; x < 16; x++) if ((BAYER[y * 4 + (x & 3)] + 0.5) / 16 < 1 - j / 10) w |= 0x8000 >> x; bay.push(w); }

// ---- the places ----
const win = cap.win;
// the cart: per map its place from t 69 to 150 (before: the first, after: the last); x − 32
const cartT = []; for (let d = 1; d <= 15; d++) { const a = cap.cartAt[d - 1]; for (let t = 69; t <= 150; t++) { const [x, y] = a[t]; if (x - 32 < 0 || x - 32 > 255 || y < 0 || y > 255) throw new Error("cart"); cartT.push(x - 32, y); }
  for (let t = 0; t <= 330; t++) { const e = a[Math.max(69, Math.min(150, t))]; if (e[0] !== a[t][0] || e[1] !== a[t][1]) throw new Error('map: the cart moves out of 69-150'); } }
const batT = []; for (let t = 0; t <= 330; t++) for (let k = 0; k < 4; k++) { const [x, y, f] = cap.bats[t][k]; if (f !== (((t >> 2) + k) & 1)) throw new Error('bat wing'); batT.push(x - 4, y - 2); }
// the flying ghosts (t − 4k = u, 1-29): x = sx + (wx − sx) u / 30, y = 250 + (wy − 250) u / 30 − 30 sin(u π / 30), less 4:
// in 16.16 with FU = u / 30, SN = 30 sin (the ROM's sums: checked here against the browser's places)
const FU = [], SN = []; for (let u = 0; u < 30; u++) { FU.push(Math.round(u * 65536 / 30)); SN.push(Math.round(Math.sin(u / 30 * Math.PI) * 30 * 256)); }
let flyBad = 0;
for (let d = 1; d <= 15; d++) { const [wx, wy] = win[d - 1]; for (let t = 0; t < 50; t++) for (let k = 0; k < 6; k++) { const u = t - 4 * k, e = cap.fly[d - 1][t][k];
  if (u <= 0 || u >= 30) { if (e) throw new Error('fly'); continue; }
  const sx = 100 + 24 * k, X = sx - 4 + ((((wx - sx) * FU[u]) + 32768) >> 16) , Y = 246 + ((((wy - 250) * FU[u]) - SN[u] * 256 + 32768) >> 16);
  if (X !== e[0] || Y !== e[1]) flyBad++; } }

// ---- the BAT and its changes ----
const bat0 = Buffer.alloc(40 * 30 * 2); scrT[L[0]].forEach((t, i) => bat0.writeUInt16LE(word(t), i * 2));
const addr = (i) => ((i / 40) | 0) * 64 + i % 40;
const ldiff = []; for (let n = 1; n <= 15; n++) { const a = scrT[L[n - 1]], b = scrT[L[n]], ch = []; b.forEach((t, i) => { if (word(t) !== word(a[i])) ch.push([addr(i), word(t)]); });
  const buf = Buffer.alloc(1 + ch.length * 4); buf[0] = ch.length; ch.forEach(([a2, w], j) => { buf.writeUInt16LE(a2, 1 + j * 4); buf.writeUInt16LE(w, 3 + j * 4); }); if (ch.length > 255) throw new Error('ldiff'); ldiff.push(buf); }
const cdiff = []; for (let d = 1; d <= 15; d++) { const l = scrT[L[d]], on = scrT[CON[d]], off = scrT[COFF[d]], ch = [];
  l.forEach((t, i) => { if (word(on[i]) !== word(t) || word(off[i]) !== word(t)) ch.push([addr(i), word(on[i]), word(off[i])]); });
  const buf = Buffer.alloc(1 + ch.length * 6); buf[0] = ch.length; ch.forEach(([a2, x, y], j) => { buf.writeUInt16LE(a2, 1 + j * 6); buf.writeUInt16LE(x, 3 + j * 6); buf.writeUInt16LE(y, 5 + j * 6); }); if (ch.length > 255) throw new Error('cdiff'); cdiff.push(buf); }
const barW = Buffer.alloc(2 * 30 * 2); for (let r = BAR.r0; r < BAR.r1; r++) for (let c = BAR.c0; c < BAR.c1; c++) barW.writeUInt16LE(word(scrT[SBAR][r * 40 + c]), ((r - BAR.r0) * 30 + c - BAR.c0) * 2);

// ---- the letters: check the ROM's places (the caption centred at 160: x0 = 161 − 4n; ROUND at 301 − 8n) against the pictures ----
const FONT = Buffer.from(fs.readFileSync(path.join(B, 'font.inc'), 'utf8').trim().split(',').map(Number));   // (8 rows a letter from ' ', as src/front3.c)
function textPx(s, x0, y0, col, sh) { const m = new Map(); const put = (x, y, k) => m.set(y * W + x, k);
  [...s].forEach((ch, i) => { const g = FONT.slice((ch.charCodeAt(0) - 32) * 8, (ch.charCodeAt(0) - 32) * 8 + 8); for (let r = 0; r < 8; r++) for (let x = 0; x < 8; x++) if (g[r] & (0x80 >> x)) put(x0 + i * 8 + x + 1, y0 + r + 1, sh); });
  [...s].forEach((ch, i) => { const g = FONT.slice((ch.charCodeAt(0) - 32) * 8, (ch.charCodeAt(0) - 32) * 8 + 8); for (let r = 0; r < 8; r++) for (let x = 0; x < 8; x++) if (g[r] & (0x80 >> x)) put(x0 + i * 8 + x, y0 + r, col); });
  return m; }
const same = (img, m, k0, skipKey) => { const hx = rgbaHex(img); let bad = 0; for (let i = 0; i < W * H; i++) { const h = hx[i]; const want = m.get(i); const got = h ? S.nearKey(h) : -1; if (skipKey !== undefined && got === skipKey && want === undefined) continue; if ((want === undefined ? -1 : want) !== got) bad++; } return bad; };
cap.caption.forEach((s, i) => { const m = textPx(s, 161 - 4 * s.length, 230, KP('l'), KP('0')); const b = same(cap.capImg[i], m, 0, KP('1')); if (b) throw new Error('map: caption ' + (i + 1) + ' places: ' + b + ' dots'); });
{ const s = 'ROUND 12', m = textPx(s, 301 - 8 * s.length, 2, KP('x'), KP('0')); const b = same(cap.roundImg, m); if (b) throw new Error('map: ROUND places: ' + b + ' dots'); }

// ---- the card's data (pieces never across a bank) ----
const pieces = [];
const ref = (r) => [r.o >> 13, (0x6000 + (r.o & 0x1FFF)) & 255, (0x6000 + (r.o & 0x1FFF)) >> 8];
const put = (buf) => { if (buf.length > 8192) throw new Error('piece over a bank'); const r = { buf, o: null }; pieces.push(r); return r; };
const palW = (pl, n) => { const b = Buffer.alloc(n * 32); pl.forEach((p, i) => p.forEach((k, j) => b.writeUInt16LE(k, i * 32 + (j + 1) * 2))); return b; };
const bgPal = palW(pals, 16); bgPal.writeUInt16LE(BG, 0);
const R = {};
R.bgpal = put(bgPal); R.sppal = put(palW(sp, 16));
R.bat0 = put(bat0); R.bar = put(barW); R.cells = put(cellBuf); R.fm = put(fm);
R.ld = ldiff.map(put); R.cd = cdiff.map(put);
R.cart = put(Buffer.from(cartT)); R.bats = put(Buffer.from(batT));
R.cap = cap.caption.map((s) => put(Buffer.from(s + '\0', 'latin1')));
R.font = put(FONT);
const loads = [];   // (mask, VRAM tile, tiles, piece)
for (const g of placed) for (let i = 0; i < g.ts.length; i += 256) { const ts = g.ts.slice(i, i + 256); loads.push({ m: g.m, v: g.s + i, n: ts.length, r: put(LZ.pack(Buffer.concat(ts.map((t) => S.bgTile(t.px.map((k) => k === BG ? -1 : k), pals[t.pal]))))) }); }   // (packed: map2.c unpacks with scene.c lz_far)
R.load = put(Buffer.from(loads.flatMap((l) => [l.m & 255, l.m >> 8, l.v & 255, l.v >> 8, l.n & 255, l.n >> 8, ...ref(l.r)])));   // (filled in below)
const room = [];
for (const r of [...pieces].sort((a, b) => b.buf.length - a.buf.length)) { let k = room.findIndex((u) => 8192 - u >= r.buf.length); if (k < 0) { k = room.length; room.push(0); } r.o = k * 8192 + room[k]; room[k] += (r.buf.length + 1) & ~1; }
R.load.buf = Buffer.from(loads.flatMap((l) => [l.m & 255, l.m >> 8, l.v & 255, l.v >> 8, l.n & 255, l.n >> 8, ...ref(l.r)]));   // (now that the pieces are placed)
const blob = Buffer.alloc(room.length * 8192); for (const r of pieces) r.buf.copy(blob, r.o);
fs.writeFileSync(path.join(B, 'map.bin'), blob);
const h = ['/* generated by tools/map.js: the manor map (src/map.c, bank 29). A place in the data: its bank from D_MAP_BANK, its',
  '   address at 0x6000 (MPR3) */', '#pragma once',
  `#define MP_BG 0x${BG.toString(16)}   /* the backdrop (VCE colour 0) */`, `#define MP_T0 ${T0}   /* the blank tile */`,
  `#define MP_C0 ${C0}   /* the sprite cells (VRAM / 64): ghost, eyes, bat (wings up, level), cart, light, sheet 0, 1 */`,
  `#define MP_CFL ${CFL}   /* the flash's 9 × 2 */`, `#define MP_CTX ${CTX}   /* the letters' 20 (the caption's 14 at most, ROUND n's) */`, `#define MP_SATB 0x${SATB.toString(16)}`,
  `#define MP_GX ${GX0}\n#define MP_GY ${GY0}   /* the ghost at home's cell from the window's centre */`,
  `#define MP_NLOAD ${loads.length}`,
  `static const u8 MP_PAL[8] TABSEC = { ${cellPal.join(', ')} };   /* the cells' palettes */`];
const tab = (name, rs) => `static const u8 ${name}[${rs.length * 3}] TABSEC = { ${rs.flatMap(ref).join(', ')} };`;
h.push(tab('MP_REF', [R.bgpal, R.sppal, R.bat0, R.bar, R.cells, R.fm, R.cart, R.bats, R.font, R.load]) + '   /* bank, address: BG, sprite palettes, BAT, bar, cells, flash, cart, bats, font, the loads (maps (bit d − 1), VRAM tile, tiles, bank, address) */');
h.push(tab('MP_LD', R.ld) + '   /* L n − 1 → L n (n 1-15): n, n × (BAT address, word) */');
h.push(tab('MP_CD', R.cd) + '   /* L d → C d (d 1-15): n, n × (BAT address, on, off) */');
h.push(tab('MP_CAP', R.cap) + '   /* the captions */');
h.push(`static const u16 MP_WX[16] TABSEC = { ${win.map((w) => w[0]).join(', ')} };`, `static const u8 MP_WY[16] TABSEC = { ${win.map((w) => w[1]).join(', ')} };`);
h.push(`static const s8 MP_EYE[6] TABSEC = { ${EYES.flat().join(', ')} };`);
h.push(`static const u16 MP_FU[30] TABSEC = { ${FU.join(', ')} };`, `static const u16 MP_SN[30] TABSEC = { ${SN.join(', ')} };   /* 30 sin(u π / 30), 8.8 */`);
h.push(`static const u16 MP_BAY[40] TABSEC = { ${bay.map((v) => '0x' + v.toString(16)).join(', ')} };`);
h.push(`static const u16 MP_TXC[2] TABSEC = { ${KP('l')}, ${KP('7')} };   /* the caption's colour: (t >> 4) & 1 ? 'l' : '7' */`, '');
fs.writeFileSync(path.join(B, 'map.h'), h.join('\n'));
const st = { tiles: tl.length, blank: tl.filter((t) => t.blank).length, groups: placed.length, loads: loads.length, vramTiles: TEND, cells: C0, err: +err.toFixed(1), bytes: blob.length, banks: room.length, flyBad,
  perMap: Array.from({ length: 15 }, (_, d) => placed.filter((g) => g.m & (1 << d)).reduce((a, g) => a + g.ts.length, 0)).join(' ') };
console.log('map', JSON.stringify(st));
