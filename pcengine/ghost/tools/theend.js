// GHOST TRAIN (PC Engine): EASY's THE END (game.js drawTheEnd) from its capture (tools/extract-story.js theend: frames
// 0-180, then 181-187: frame 180 with the sweep's letter i hot) → build/end.bin (spilled: SPILL_END, 3 banks: what the
// ROM unpacks once and what it reads each frame) and build/end.h, end.inc, for src/end.c, end3.c and the asm (end*.s). claude/pce-ghost-spec.md §6.13.
//
// The background (the sky, the lamps, the sign, the track) is a movie as the opening's (tools/story.js): BAT 64 × 32,
// tiles from 129, per frame the BAT words that change; the train, its riders and the lamps' rings are sprites. From
// frame 148 all of it repeats each 32 frames (frame 180 is 148's look again): the ROM plays 0-180, then 149-180 again and
// again to frame 900. Made by the ROM itself:
//   - the sign's bulbs: drawn here in a colour per class (k mod 3: the cross and the centre), each its own entries of the
//     BG palettes, which the ROM sets every 4 frames to the chase's on ('l', 'D') or off ('d');
//   - the letters' sweep (from frame 51: one hot each 3 frames, 17 steps): per letter the BAT words of its hot look and
//     of its plain one;
//   - the riders' bob (game.js ghostAt: round(2 sin(t / 9 + 1.7 i)), of no period of the loop): left out of their y here
//     and added by the ROM (its own phase, checked here against the browser's);
//   - the ferris wheel (wheel.c: lit, its cars' windows by wh_lit), its step from the frame;
//   - the ticket (sprites, sliding in over frames 60-76), its score written by the ROM;
//   - the fireworks (こあ 2026-12-17: the port's own art, nothing breaks or slows): as sprites they would be far over the
//     16 a line, so a spark is a whole tile (a 2 × 2 or 1 dot at an even place in the cell, in one of the 7 colours at
//     1-7 of palette 0; the core a disc) the ROM puts in an empty sky cell of the top 18 rows (a cell keeps the first
//     spark it gets), the bursts' places, phases and colours as the browser's. So the sky of those rows is plain (a
//     line's most common colour, and a dithered line's second, are the raster's backdrop: no dither) and most of its
//     cells are empty. The rockets are sprites (behind the background: the sign hides them).
'use strict';
const fs = require('fs'), path = require('path');
const ST = require('./story'), S = require('./scenes'), SC = require('./scenecap'), LZ = require('./lzw');
const { WGX, WGY, wstep, wheelParts, wheelMask } = require('./wheel');
const B = path.join(__dirname, '../build');
const { W, H, MT0 } = ST;
const T = 181, LOOP0 = 149, TEND = 900;
const cap = ST.load('theend');
if (cap.T !== 188) throw new Error('theend: T ' + cap.T);
const TK = ST.PK.pics.ticket;
const FWC = 'lpxCw9D';                      // the fireworks' colours at 1-7
const PH = [...'ABE'].map((c) => S.PAL[c].slice(1).toLowerCase()), PC = [...'GHa'].map((c) => S.PAL[c].slice(1).toLowerCase());   // (the bulbs' classes: cross, centre)
// (the wheel's '2' and '3' (wheel.c draws it: not in the capture) first, and the sky ('I') apart from them: '2' and the
//  sky were one colour and the spokes were gone; the sky gets the nearest colour left)
{ const cm = ST.colours(cap, [ST.rgbaHex(TK.t6), [...FWC, 'm', 'd', 'l', 'D'].map((c) => S.PAL[c].slice(1))]);
  const wh = ['2', '3'].map((c) => S.PAL[c].slice(1).toLowerCase()); cm.set(wh[0], 1e9); cm.set(wh[1], 1e9 - 1);
  S.forceKeys(cm, [...wh, S.PAL.I.slice(1)]); }
const P = S.pics(cap), K = (c) => S.keyPal(c);
const FWK = [...FWC].map(K);
// a bulb's placeholder: a key of its own (0x1000 + 0-2 the crosses, 3-5 the centres), the front's tiles only
const VB = 0x1000;
const front8 = new Map();
function frontT8(id) { let v = front8.get(id); if (v) return v;
  const p = SC.parse(cap.tiles8[id], 8, 8); v = Int16Array.from(p.px, (h) => { if (!h) return -1; const l = h.toLowerCase(); let i = PH.indexOf(l); if (i >= 0) return VB + i; i = PC.indexOf(l); if (i >= 0) return VB + 3 + i; return S.keyHex(h); });
  front8.set(id, v); return v; }
function frontFrame(t) {
  const g = cap.groups.front, out = new Int16Array(W * H).fill(-1);
  g.frames[t].forEach((id, k) => { if (id < 0) return; const x0 = g.x + (k % g.cols) * 8, y0 = g.y + ((k / g.cols) | 0) * 8, px = frontT8(id);
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const X = x0 + x, Y = y0 + y; if (X < 0 || Y < 0 || X >= W || Y >= H) continue; const v = px[y * 8 + x]; if (v !== -1) out[Y * W + X] = v; } });
  return out;
}
const sky = ST.bgFrame(cap, P, 'sky', 0); ST.moonGlow(cap, sky);
// the wheel's backdrop: a line's colour 0 where the sky is that colour (as tools/story.js)
const BD = new Int16Array(H), BD2 = new Int16Array(H).fill(-9);
{ const lineCol = (y) => { const m = new Map(); for (let x = 0; x < W; x++) { const v = sky[y * W + x]; m.set(v, (m.get(v) || 0) + 1); } return [...m].sort((a, b) => b[1] - a[1]); };
  for (let y = 0; y < H; y++) { const l = lineCol(y); BD[y] = y < 136 || l[0][1] >= W * 0.9 ? l[0][0] : -2; if (y < 136 && l[1] && l[1][1] >= W * 0.3) BD2[y] = l[1][0]; }
  // (in the fireworks' rows (こあ 2026-12-17: the port's own art): a line's most common colour is the backdrop, a
  //  dithered line's second one too (its dither gone: a plain edge), so most of the sky's cells are empty for sparks)
  for (let y = 1; y < H; y++) if (BD[y] === -2 && y > 40) BD[y] = BD[y - 1]; }
const lineIsDots = (y) => { let n = 0; for (let x = 0; x < 64; x++) if (sky[y * W + x] !== sky[y * W + x + 1]) n++; return n > 40; };
const foot = new Uint8Array(W * H);
for (let y = 100 + WGY; y < 100 + WGY + 128; y++) for (let X = 160 + WGX; X < 160 + WGX + 128; X++) if (X >= 0 && X < W && y >= 0 && y < H) foot[y * W + X] = 1;
const skyT = new Int16Array(W * H);
for (let i = 0; i < W * H; i++) { const y = (i / W) | 0, v = sky[i]; skyT[i] = BD[y] >= 0 && (v === BD[y] || v === BD2[y] || (foot[i] && y > 60 && v !== BD[y] && lineIsDots(y))) ? -1 : v; }

// ---- the sign's box (game.js bulbSign: the board, its shadow 2 right and down, the red rim under it) ----
const F180 = frontFrame(180);
let SX0 = 999, SX1 = -1, SY0 = 999, SY1 = -1;
for (let y = 0; y < 100; y++) for (let x = 0; x < W; x++) if (F180[y * W + x] !== -1) { SX0 = Math.min(SX0, x); SX1 = Math.max(SX1, x); SY0 = Math.min(SY0, y); SY1 = Math.max(SY1, y); }
const inSign = (x, y) => y >= SY0 && y <= SY1 && (y < SY0 + 2 ? x >= SX0 && x < SX1 - 1 : y <= SY1 - 2 ? x >= SX0 && x <= SX1 : x >= SX0 + 2 && x <= SX1);
for (let y = 0; y < 100; y++) for (let x = 0; x < W; x++) if ((F180[y * W + x] !== -1) !== inSign(x, y)) throw new Error('theend: the sign is not its 3 rects at ' + x + ',' + y);
const ZR = 18;   // (the fireworks' rows: y < 144)

// ---- the background's frames: the front's states over the sky; pixel roles in the fireworks' rows ----
const fr = cap.groups.front.frames, states = [], fidx = [];
for (let t = 0; t < cap.T; t++) { const k = fr[t].join(); let i = states.findIndex((s) => s.k === k); if (i < 0) { i = states.length; states.push({ k, t }); } fidx.push(i); }
// (a pixel: its key; in the fireworks' rows a protected one (the lamps) is its key + PROT)
const PROT = 0x2000;
const comp = states.map((s) => { const f = frontFrame(s.t), img = new Int32Array(W * H);
  for (let i = 0; i < W * H; i++) { const x = i % W, y = (i / W) | 0; if (f[i] !== -1) img[i] = y < ZR * 8 && !inSign(x, y) ? f[i] + PROT : f[i]; else img[i] = skyT[i]; }
  return img; });
const zoneCell = (c, r) => { if (r >= ZR) return false; for (let y = r * 8; y < r * 8 + 8; y++) for (let x = c * 8; x < c * 8 + 8; x++) if (!inSign(x, y)) return true; return false; };
// the tiles: the cells of every state (a zone cell's tile is kept apart from the same dots elsewhere)
const tl = [], tmap = new Map();
const cellPx = (img, c, r) => { const a = new Int32Array(64); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) a[y * 8 + x] = img[(r * 8 + y) * W + c * 8 + x]; return a; };
function tileOf(px, zone) { if (px.every((v) => v === -1)) return null; const k = (zone ? 'z' : 'n') + px.join(','); let e = tmap.get(k); if (!e) { e = { id: tl.length, px, zone, c: null }; tmap.set(k, e); tl.push(e); } return e; }
const cells = comp.map((img) => { const a = []; for (let r = 0; r < 30; r++) for (let c = 0; c < 40; c++) { const z = zoneCell(c, r); const px = cellPx(img, c, r); a.push(tileOf(px, z)); if (z && !a[a.length - 1]) a[a.length - 1] = 'Z'; } return a; });
// ---- the zone's palettes. A palette's fireworks' colours: its index of each (end.c FWMAP; one it lacks: the nearest it
// has) and the first index the fireworks keep off (FWT: the lamps' dots). S: the 7 at 1-7, 8 of the sky's at 8-15;
// L: the 7, 2 of the sky's (8-9), the lamps' 6 at 10-15 (kept); E (the sign's top edge: its bulbs' 6 entries, its own
// colours): what room is left for the fireworks' (they only fall on its 2 lines of sky).
const rgbOf = (k) => [((k >> 3) & 7) * 255 / 7, (k >> 6) * 255 / 7, (k & 7) * 255 / 7];
const labOf = (k) => S.oklab(...rgbOf(k));
const near = (k, ks) => { const o = labOf(k); let bd = 1e9, bk = -1; for (const q of ks) { if (q === k || q === null || q >= VB) continue; const v = labOf(q), d = (v[0] - o[0]) ** 2 + (v[1] - o[1]) ** 2 + (v[2] - o[2]) ** 2; if (d < bd) { bd = d; bk = q; } } return bk; };
const signCell = new Set();
for (let r = 0; r < ZR; r++) for (let c = 0; c < 40; c++) { let a = false; for (let y = r * 8; y < r * 8 + 8; y++) for (let x = c * 8; x < c * 8 + 8; x++) if (inSign(x, y)) a = true; if (a) signCell.add(r * 40 + c); }
const edgeT = new Set(); cells.forEach((a) => a.forEach((e, i) => { if (e && e !== 'Z' && signCell.has(i)) edgeT.add(e); }));
for (const e of tl) if (e.zone) { e.prot = new Set(e.px.filter((v) => v >= PROT).map((v) => v - PROT)); }
const others = (e) => new Set([...e.px].filter((v) => v >= 0 && v < PROT && !FWK.includes(v)));
// the sky's tiles: their colours merged (the rarest into its nearest) until 3 palettes of 8 hold them (the moon's glow)
const NS = 3;
function solve(sets, n, cap) {
  const uniq = [...new Map(sets.map((s) => [[...s].sort().join(), s])).values()];
  let seed = 1; const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7FFFFFFF) / 0x80000000;
  for (let k = 0; k < 3000; k++) { const order = uniq.map((s) => [s.size + (k ? rnd() * 4 : 0), s]).sort((x, y) => y[0] - x[0]).map((x) => x[1]);
    const ps = []; for (let i = 0; i < n; i++) ps.push(new Set()); let ok = true;
    for (const s of order) { let bi = -1, add = 99; ps.forEach((p, i) => { const miss = [...s].filter((q) => !p.has(q)).length; if (p.size + miss <= cap && miss < add) { add = miss; bi = i; } }); if (bi < 0) { ok = false; break; } for (const q of s) ps[bi].add(q); }
    if (ok) return ps; }
  return null;
}
const skyTiles = tl.filter((e) => e.zone && !e.prot.size && !edgeT.has(e));
let merged = 0, SP;
for (;;) { SP = solve(skyTiles.map(others), NS, 8); if (SP) break;
  const cnt = new Map(); for (const e of skyTiles) for (const v of e.px) if (v >= 0 && v < PROT && !FWK.includes(v)) cnt.set(v, (cnt.get(v) || 0) + 1);
  const rare = [...cnt].sort((x, y) => x[1] - y[1])[0][0], to = near(rare, [...cnt.keys(), ...FWK]);
  for (const e of tl) if (e.zone && !edgeT.has(e)) for (let i = 0; i < 64; i++) if (e.px[i] === rare) { e.px[i] = to; merged++; } }
const pals = SP.map((s) => ({ kind: 'S', u: [...s], q: [] }));
// the lamps' (L)
const lampT = tl.filter((e) => e.zone && e.prot.size);
{ const u = new Set(), q = new Set(); for (const e of lampT) { others(e).forEach((v) => u.add(v)); e.prot.forEach((v) => q.add(v)); }
  if (u.size > 2 || q.size > 6) throw new Error('theend: the lamps\' tiles: ' + u.size + ' + ' + q.size);
  if (lampT.length) pals.push({ kind: 'L', u: [...u], q: [...q] }); }
// the sign's edge: an S palette if it fits, else E ones
for (const e of tl.filter((e) => e.zone && edgeT.has(e) && !e.prot.size)) { const o = others(e);
  let p = pals.find((p) => p.kind === 'S' && new Set([...p.u, ...o]).size <= 8);
  if (p) { o.forEach((v) => { if (!p.u.includes(v)) p.u.push(v); }); continue; }
  const all = new Set([...e.px].filter((v) => v >= 0 && v < PROT));   // (its own fireworks' colours too: the frame's 'p')
  p = pals.find((p) => p.kind === 'E' && new Set([...p.u, ...all]).size <= 15);
  if (!p) { p = { kind: 'E', u: [], q: [] }; pals.push(p); }
  all.forEach((v) => { if (!p.u.includes(v)) p.u.push(v); }); }
for (const p of pals) if (p.kind === 'E') { const room = 15 - p.u.length; p.f = FWK.filter((k) => !p.u.includes(k)).slice(0, room); }   // (the fireworks' colours it has room for)
const palKeys = (p) => p.kind === 'N' ? p.n : p.kind === 'S' ? [...FWK, ...p.u] : p.kind === 'L' ? [...FWK, ...p.u, ...Array(2 - p.u.length).fill(null), ...p.q] : [...p.u, ...p.f];
for (const e of tl) if (e.zone) { e.pal = e.prot.size ? pals.find((p) => p.kind === 'L') : pals.find((p) => (p.kind === 'S' || p.kind === 'E') && [...others(e)].every((v) => p.u.includes(v))); if (!e.pal) throw new Error('theend: a zone tile in no palette'); }
// the rest's: into a palette with room (an S one's sky part, or an N one)
const nz = tl.filter((e) => !e.zone);
for (const e of nz.sort((a, b) => new Set(b.px).size - new Set(a.px).size)) {
  const st = new Set([...e.px].filter((v) => v >= 0));
  let best = null, add = 99;
  for (const p of pals) { if (p.kind === 'L' || p.kind === 'E') continue; const ks = palKeys(p); const miss = [...st].filter((k) => !ks.includes(k)).length; const room = p.kind === 'N' ? 15 - p.n.length : 8 - p.u.length;
    if (miss <= room && miss < add) { add = miss; best = p; } }
  if (!best) { if (pals.length >= 16) throw new Error('theend: BG palettes full: ' + pals.map((p) => p.kind).join('')); best = { kind: 'N', n: [] }; pals.push(best); }
  for (const k of st) { const ks = palKeys(best); if (!ks.includes(k)) (best.kind === 'N' ? best.n : best.u).push(k); }
  e.pal = best; }
// a tile's dots → palette indexes (a protected dot: its index ≥ 10, L)
const idxOf = (e) => { const ks = palKeys(e.pal); return Array.from(e.px, (v) => { if (v === -1) return 0;
  if (v >= PROT) { const i = e.pal.q.indexOf(v - PROT); if (i < 0) throw new Error('prot'); return 10 + i; }
  const i = ks.indexOf(v); if (i < 0 || (e.pal.kind === 'L' && i >= 9)) throw new Error('colour'); return 1 + i; }); };
// per palette: the fireworks' 7 colours' indexes, and the first index kept (16: none)
const FWMAP = pals.map((p) => { const ks = palKeys(p); return FWK.map((k) => { const i = ks.indexOf(k); return 1 + (i >= 0 ? i : ks.indexOf(near(k, ks))); }); });
const FWT = pals.map((p) => p.kind === 'L' ? 10 : 16);
const bgTile = (ix) => { const b = Buffer.alloc(32); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const c = ix[y * 8 + x]; for (let p = 0; p < 4; p++) if ((c >> p) & 1) b[(p >> 1) * 16 + y * 2 + (p & 1)] |= 0x80 >> x; } return b; };
// the bulbs' entries: VCE colour addresses per placeholder
const bulbAt = [[], [], [], [], [], []];
pals.forEach((p, i) => palKeys(p).forEach((k, j) => { if (k !== null && k >= VB && k < VB + 6) bulbAt[k - VB].push(i * 16 + 1 + j); }));
if (bulbAt.some((a) => !a.length)) throw new Error('theend: a bulb class in no palette');
const palWords = () => { const b = Buffer.alloc(512);
  pals.forEach((p, i) => palKeys(p).forEach((k, j) => { if (k === null) return; let v = k; if (k >= VB) { const c = (k - VB) % 3, on = c % 3 !== 0, cross = k - VB < 3; v = on ? K(cross ? 'l' : 'D') : K('d'); } b.writeUInt16LE(v, i * 32 + (j + 1) * 2); }));
  return b; };
const palNo = (e) => pals.indexOf(e.pal);
const EMPTY = MT0 - 1;
const ent = (e, c, r) => e === 'Z' ? (0 << 12) | EMPTY : e ? (palNo(e) << 12) | (MT0 + e.id) : EMPTY;   // (an empty zone cell: palette 0, an S one)
const tilesBuf = Buffer.concat([Buffer.alloc(32), ...tl.map((e) => bgTile(idxOf(e)))]);
const TC = MT0 + tl.length;
const bat = new Uint16Array(64 * 32).fill(EMPTY);
cells[fidx[0]].forEach((e, i) => { bat[((i / 40) | 0) * 64 + i % 40] = ent(e); });
console.log('theend bg', JSON.stringify({ states: states.length, tiles: tl.length, zoneTiles: tl.filter((e) => e.zone).length, pals: pals.map((p) => p.kind + (p.kind === 'N' ? p.n.length : p.u.length + '/' + p.q.length)).join(' '), merged, sign: [SX0, SX1, SY0, SY1] }));

// ---- the sweep: per letter i (0-6) the BAT words of its hot look (frame 181 + i) and its plain one (frame 180) ----
const SW = [];
for (let i = 0; i < 7; i++) { const a = cells[fidx[181 + i]], b = cells[fidx[180]], d = [];
  a.forEach((e, k) => { if (e !== b[k]) d.push([((k / 40) | 0) * 64 + k % 40, ent(e), ent(b[k])]); }); SW.push(d); }

// ---- the riders' bob: game.js ghostAt round(2 sin(t / 9 + 1.7 i)), i = 2 c + p; the ROM's: a 32-bit phase (2^32 a turn)
// gaining BOBK a frame, its top 16 bits + BOBO[i], against the angles where 2 sin crosses ±0.5 and ±1.5 ----
const BOBK = Math.round(2 ** 32 / (18 * Math.PI)), BOBO = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => Math.round(1.7 * i / (2 * Math.PI) * 65536) & 0xFFFF);
const T25 = Math.ceil(Math.asin(0.25) / (2 * Math.PI) * 65536), T75 = Math.ceil(Math.asin(0.75) / (2 * Math.PI) * 65536), HALF = 32768;
function romBob(t, i) { const acc = Number((BigInt(t) * BigInt(BOBK)) & 0xFFFFFFFFn); const a = ((acc >>> 16) + BOBO[i]) & 0xFFFF;
  if (a < HALF) return a >= T75 && a <= HALF - T75 ? 2 : a >= T25 && a <= HALF - T25 ? 1 : 0;
  return a > HALF + T75 && a < 65536 - T75 ? -2 : a > HALF + T25 && a < 65536 - T25 ? -1 : 0; }
{ let bad = 0; for (let t = 0; t <= TEND; t++) for (let i = 2; i < 8; i++) if (romBob(t, i) !== Math.round(Math.sin(t / 9 + i * 1.7) * 2)) bad++;
  if (bad) console.log('  the bob: the ROM differs at', bad, 'of', (TEND + 1) * 6); }
const GORD = [3, 2, 5, 4, 7, 6];   // (the riders in the list (front first): their i)

// ---- sprites: per frame the instances (front first: the pops, Stella, the carts, the riders, the couplers) ----
const ORDER = ['coupler', 'ghosts', 'carts', 'stella', 'pops'];
const lookMap = new Map(), ll = [], cmap = new Map(), cl = [];
const blank = (px) => px.every((v) => v < 0);
const cellOf = (px) => { const k = px.join(','); let e = cmap.get(k); if (!e) { e = { id: cl.length, px }; cmap.set(k, e); cl.push(e); } return e; };
const sprites = [], gInfo = [];
for (let t = 0; t < T; t++) { const list = []; let g0 = -1, gn = 0;
  for (const n of ORDER) for (const [, im, x, y] of cap.groups[n].frames[t] || []) { const I = P.img(im), px = Int16Array.from(I.px);
    const k = I.w + 'x' + I.h + ':' + px.join(','); let e = lookMap.get(k);
    if (!e) { const parts = []; for (let cy = 0; cy < I.h; cy += 16) for (let cx = 0; cx < I.w; cx += 16) { const q = new Int16Array(256).fill(-1);
        for (let yy = 0; yy < 16 && cy + yy < I.h; yy++) for (let xx = 0; xx < 16 && cx + xx < I.w; xx++) q[yy * 16 + xx] = px[(cy + yy) * I.w + cx + xx];
        if (!blank(q)) parts.push({ dx: cx, dy: cy, cell: cellOf(q) }); }
      e = { id: ll.length, parts }; lookMap.set(k, e); ll.push(e); }
    if (e.parts.length) list.push({ x, y, look: e, g: n === 'ghosts' }); }
  list.reverse();
  list.forEach((sp, j) => { if (sp.g) { if (g0 < 0) g0 = j; gn++; } });
  list.filter((sp) => sp.g).forEach((sp, j) => { sp.y -= romBob(t, GORD[j]); });
  if (gn && list.slice(g0, g0 + gn).some((sp) => !sp.g)) throw new Error('theend: the riders not together');
  sprites.push(list); gInfo.push(gn ? (g0 << 4) | gn : 0); }
// (the loop: frame 180 is 148's look)
{ const key = (t) => JSON.stringify(sprites[t].map((sp) => [sp.x, sp.y, sp.look.id])) + gInfo[t] + fidx[t];
  if (key(180) !== key(148)) throw new Error('theend: frame 180 is not 148'); }
if (ll.length > 127) throw new Error('theend: looks ' + ll.length);   // (endc.s: the look × 2 in a byte)
// the ticket: 224 × 32 (7 sprites of 32 × 32), its SCORE line's letters cleared (the ROM writes 'SCORE ' and the digits)
const tkKeys = ST.keysOf(ST.rgbaHex(TK.t6));
{ let n = 0; for (let y = 17; y < 24; y++) for (let x = 64; x < 180; x++) if (tkKeys[y * 224 + x] === K('F')) { tkKeys[y * 224 + x] = K('D'); n++; } if (!n) throw new Error('theend: no SCORE on the ticket'); }
const tkCells = []; for (let j = 0; j < 7; j++) for (const [ox, oy] of [[0, 0], [16, 0], [0, 16], [16, 16]]) { const q = new Int16Array(256); for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) q[y * 16 + x] = tkKeys[(oy + y) * 224 + j * 32 + ox + x]; tkCells.push(q); }
const rocket = Int16Array.from({ length: 256 }, (_, i) => (i & 15) === 0 && (i >> 4) < 3 ? K('m') : -1);
const winPx = Int16Array.from({ length: 256 }, (_, i) => (i >> 4) < 2 && (i & 15) < 6 ? K('m') : -1);
const wcol = [K('2'), K('1'), K('3')];
const setOf = (px) => new Set([...px].filter((v) => v >= 0));
const spPal = S.solvePals([...cl.map((e) => setOf(e.px)), setOf(tkCells.flatMap((q) => [...q])), setOf(rocket), setOf(winPx), new Set(wcol)], 16, false);
let WPAL = spPal.findIndex((p) => p[0] === wcol[0] && p[1] === wcol[1] && p[2] === wcol[2]);
if (WPAL < 0) { const i = spPal.findIndex((p) => wcol.every((k) => p.includes(k))); spPal[i] = [...wcol, ...spPal[i].filter((k) => !wcol.includes(k))]; WPAL = i; }
const spWords = Buffer.alloc(512); spPal.forEach((p, i) => p.forEach((k, j) => spWords.writeUInt16LE(k, i * 32 + (j + 1) * 2)));
const TKPAL = ST.palOf(spPal, setOf(tkCells.flatMap((q) => [...q])));
// the score's digits: the font (build/font.inc) must be the browser's
const FONT = fs.readFileSync(path.join(B, 'font.inc'), 'utf8').trim().split(',').map(Number);
{ const dg = ST.keysOf(ST.rgbaHex(TK.digits)); for (let d = 0; d < 10; d++) for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const on = dg[y * 80 + d * 8 + x] >= 0, f = (FONT[(16 + d) * 8 + y] >> (7 - x)) & 1; if (on !== !!f) throw new Error('theend: the font is not the browser\'s at ' + d); } }
if (TK.x6 !== 99 - 24 + 48) throw new Error('theend: the score\'s place ' + TK.x6);
// ---- the wheel: its sprites that can show (behind the background, where the sky is clear) ----
const WP = wheelParts();
const wmask = wheelMask(WP, (x, y) => { const sx = 160 + x, sy = 100 + y; return sx >= 0 && sx < W && sy >= 0 && sy < H && states.some((s, si) => { const img = comp[si]; return img[sy * W + sx] === -1; }); });
let wn = 0; for (let b = 0; b < 16; b++) if (wmask & (1 << b)) wn++;
// (its step: a 32-bit fraction gaining WK a frame, its carries counted; the step rounded: end.c)
const WK = Math.round(2 ** 32 * 320 / (600 * 2 * Math.PI));
{ let bad = 0; for (let t = 0; t <= TEND; t++) { const v = BigInt(t) * BigInt(WK), want = Number(((v >> 32n) + ((v >> 31n) & 1n)) & 31n); if (want !== wstep(t)) bad++; } if (bad) throw new Error('theend: the wheel\'s step formula differs ' + bad); }
console.log('theend sprites', JSON.stringify({ looks: ll.length, cells: cl.length, sppal: spPal.length, wn, TKPAL }));

// ---- the fireworks (game.js drawTheEnd): 5 bursts, burst i each per = 70 + 9 i frames at a new place and colour ----
// The browser's dots, and the ROM's (fixed point: d, k² · 10, k² · 8, k · 4 as 5.11 from the table; cos 18 j° as 1.15;
// products exact, rounded as Math.round) to be checked against them.
const out3 = (k) => 1 - (1 - k) * (1 - k) * (1 - k);
const PER = [0, 1, 2, 3, 4].map((i) => 70 + i * 9);
const COLS = 'lpxCw';
function burstPlace(t, i) { const per = PER[i], cyc = ((t + i * 23) / per) | 0, ph = (t + i * 23) % per; return { per, cyc, ph, x: 24 + (i * 67 + cyc * 113) % 272, y: 22 + (i * 29 + cyc * 41) % 80, c: COLS[(i + cyc) % 5] }; }
// per burst: the flags' first phases (ph' = ph − 12: k ≥ 0.5, k ≥ 0.4, k > 0.85) and the core's disc per phase (k < 0.15)
const discs = [[]], discKey = new Map([['', 0]]);
const fwPh = PER.map((p) => { const n = p - 12, first = (f) => { for (let q = 0; q < n; q++) if (f(q / n)) return q; return n; };
  return { h5: first((k) => k >= 0.5), h4: first((k) => k >= 0.4), h85: first((k) => k > 0.85) }; });
const fwDisc = PER.map((p) => { const n = p - 12, out = []; for (let q = 0; q < n; q++) { const k = q / n; if (k >= 0.15) break;
  const r = 3 - k * 18, R = Math.round(r), rows = []; for (let y = -R; y <= R; y++) rows.push([y, Math.round(Math.sqrt(Math.max(0, r * r - y * y)))]); const kk = JSON.stringify(rows); if (!discKey.has(kk)) { discKey.set(kk, discs.length); discs.push(rows); } out.push(discKey.get(kk)); } return out; });
if (discs.length > 32) throw new Error('theend: discs ' + discs.length);

// ---- the ROM's fireworks (こあ 2026-12-17: the port's own art, not the browser's dots one for one): each spark a
// whole tile (a 2 × 2 or 1 dot at an even place in the cell, in one of the 7 colours; the core a disc) put in an empty
// cell's BAT word (a cell a spark has already this frame keeps it: ring 0 first). k in 64 steps (k6), the radius in
// half dots (FWT), its offsets from tables (OFF, R78); no tile is drawn while it runs ----
const KS6 = PER.map((p) => Math.round(64 * 256 / (p - 12)));
const FWK6 = []; for (let k6 = 0; k6 < 64; k6++) { const k = k6 / 64; FWK6.push([Math.round(2 * (4 + 22 * out3(k))), Math.round(k * k * 10), Math.round(k * k * 8), Math.round(k * 4)]); }
const RHMAX = Math.max(...FWK6.map((v) => v[0]));
const OFF = []; for (let rh = 0; rh <= RHMAX; rh++) for (let j = 0; j < 6; j++) OFF.push(Math.round(Math.cos(j * 18 * Math.PI / 180) * rh / 2));
const R78 = []; for (let rh = 0; rh <= RHMAX; rh++) R78.push(Math.round(rh * 0.78));
const CORE = fwDisc.map((d) => d.map((id) => (discs[id].length - 1) >> 1));   // per burst, per phase: the core's radius
const NSPK = 7 * 32 + 3, RMAX = 16;
function sparkFw(t, empty) {   // → [cell, tile] in claim order (as src/enda.s)
  const claim = new Map();
  for (let i = 4; i >= 0; i--) { const b = burstPlace(t, i); if (b.ph < 12) continue; const q = b.ph - 12, ph = fwPh[i];
    if (q >= ph.h85 && (t & 2)) continue;
    const k6 = Math.min(63, (q * KS6[i]) >> 8), [r2, f10, f8, f4] = FWK6[k6], ci = COLS.indexOf(b.c);
    const sp = (x, y, sh, c) => { if (x < 0 || x >= W || y < 0 || y >= ZR * 8) return; const k = (y >> 3) * 40 + (x >> 3); if (!empty(k) || claim.has(k)) return; claim.set(k, c * 32 + sh + ((y & 6) << 1) + ((x & 7) >> 1)); };
    const R = CORE[i][q] || 0; if (R) { const x = b.x, y = b.y; if (x >= 0 && x < W && y >= 0 && y < ZR * 8) { const k = (y >> 3) * 40 + (x >> 3); if (empty(k) && !claim.has(k)) claim.set(k, 7 * 32 + R - 1); } }
    // (a ring by its quarter: j = 0-5 (the even ones only under a radius of 10 dots), cos 18 j° and cos 18 (5 − j)°
    //  mirrored, the axes twice)
    const ring = (rh, f, sh, col) => { const st = OFF[rh * 6] < 10 ? 2 : 1, yc = (b.y + f) & 255;
      for (let j = 0; j < 6; j += st) { const dx = OFF[rh * 6 + j], dy = OFF[rh * 6 + 5 - j], c = col(j);
        sp(b.x + dx, yc + dy, sh, c); if (j !== 5) sp(b.x - dx, yc + dy, sh, c);
        if (j) { sp(b.x + dx, yc - dy, sh, c); if (j !== 5) sp(b.x - dx, yc - dy, sh, c); } } };
    ring(r2, f10, 0, (a) => q < ph.h5 || (a & 1) ? ci : 5);
    ring(R78[r2], f8, 16, () => q < ph.h4 ? 6 : ci);
    if (q < ph.h5) ring((r2 + 1) >> 1, f4, 16, () => 6);
    }
  return claim;
}
{ let maxRow = 0, maxN = 0, sum = 0;
  for (let t = 0; t <= TEND; t++) { const st = t <= 180 ? t : 149 + (t - 149) % 32, cs = cells[fidx[Math.min(st, T - 1)]];
    const c = sparkFw(t, (k) => cs[k] === 'Z'); const rows = new Array(ZR).fill(0); for (const k of c.keys()) rows[(k / 40) | 0]++;
    maxRow = Math.max(maxRow, ...rows); maxN = Math.max(maxN, c.size); sum += c.size; }
  if (maxRow > RMAX) throw new Error('theend: a row\'s sparks ' + maxRow);
  console.log('theend sparks', JSON.stringify({ maxRow, maxN, avg: +(sum / (TEND + 1)).toFixed(1) })); }
for (let i = 0; i < ZR * 40; i++) for (const cs of cells) if (!cs[i] && !zoneCell(i % 40, (i / 40) | 0)) throw new Error('theend: an empty cell in the sign');
if (FWMAP[0].join() !== '1,2,3,4,5,6,7') throw new Error('theend: palette 0 is not the fireworks\' at 1-7');

// ---- VRAM: the BAT 64 × 32 (0-2047), tiles from MT0 (128 empty), then the sparks' tiles (NSPK: endd.s fw_init), the
// background's base words of the top 18 rows (40 a row: the shadow, endd.s keeps the sparks' cells by it); sprite cells
// from 504 down: the looks', the ticket's 28 (4-aligned), the rocket's, the window's; the wheel's two sets ----
const SPK0 = TC, SHADOW = (SPK0 + NSPK) * 16;
const cellAt = cl.map((_, i) => 503 - i);
let low = 504 - cl.length; low &= ~3; const TKC = low - 28; low = TKC; const RKC = low - 1, WNC = low - 2; low = WNC; low &= ~3;
const WS0 = low - 4 * wn, WS1 = WS0 - 4 * wn; low = WS1;
if (SHADOW + 720 > low * 64) throw new Error('theend: VRAM ' + JSON.stringify({ shadowEnd: SHADOW + 720, low: low * 64 }));
const cellBuf = Buffer.alloc(cl.length * 128); cl.forEach((e, i) => S.sprCell(e.px, spPal[ST.palOf(spPal, setOf(e.px))]).copy(cellBuf, (cl.length - 1 - i) * 128));
const tkBuf = Buffer.concat(tkCells.map((q) => S.sprCell(q, spPal[TKPAL])));
const RKPAL = ST.palOf(spPal, setOf(rocket)), WNPAL = ST.palOf(spPal, setOf(winPx));
const rkBuf = Buffer.concat([S.sprCell(winPx, spPal[WNPAL]), S.sprCell(rocket, spPal[RKPAL])]);   // (cells WNC, RKC)

// ---- the stream: per frame its BAT changes, its sprites (as tools/story.js), the riders' place in the list ----
// (the lamps' flicker (game.js: the glow's dither 3 + ((t >> 3) + i) % 2 once lamp i is fully on, from 34 + 14 i): the
//  ROM's own, its two looks' BAT words per lamp: from S_i, at S_i and every 8 frames)
const LS = [0, 1, 2, 3, 4, 5].map((i) => 34 + 14 * i);
const flick = LS.map((S_i, i) => { const lx = 26 + 54 * i, c0 = Math.max(0, (lx - 14) >> 3), c1 = Math.min(39, (lx + 16) >> 3);
  const at = (p) => { for (let t = S_i; t < T; t++) if ((((t >> 3) + i) & 1) === p) return t; throw new Error('flicker'); };
  const A = cells[fidx[at(0)]], Bc = cells[fidx[at(1)]], list = [];
  for (let r = 0; r < 30; r++) for (let c = c0; c <= c1; c++) { const k = r * 40 + c; if (A[k] !== Bc[k]) list.push([r * 64 + c, ent(A[k]), ent(Bc[k])]); }
  return list; });
// (the port's own: lamp i flickers at frames i mod 8, not all at once (the ROM's BAT words spread over the frames))
const flickAt = (t, apply) => { LS.forEach((S_i, i) => { if (t >= S_i && ((t - i) % 8 === 0 || t === S_i)) for (const [a, e0, e1] of flick[i]) apply(a, ((((t - i) >> 3) + i) & 1) ? e1 : e0); }); };
const flickOf = new Map(); flick.forEach((d, i) => d.forEach(([a, e0, e1]) => flickOf.set(a, [LS[i], e0, e1])));
const isFlick = (t, a, v) => { const f = flickOf.get(a); return f && t >= f[0] && (v === f[1] || v === f[2]); };   // (the browser's flicker: the ROM's own)
const pieces = []; let cur = [], curLen = 0, prevS = [], loopAt = null;
const state = new Uint16Array(64 * 32).fill(EMPTY); cells[fidx[0]].forEach((e, i) => { state[((i / 40) | 0) * 64 + i % 40] = ent(e); });
let st149 = null;
for (let t = 0; t < T; t++) {
  if (t === LOOP0) { if (curLen + 600 > 8192) { cur.push(Buffer.from([0xFF])); pieces.push(Buffer.concat(cur)); cur = []; curLen = 0; } loopAt = [pieces.length, curLen]; }
  const ch = [];
  if (t) { flickAt(t, (a, v) => { state[a] = v; }); cells[fidx[t]].forEach((e, i) => { const a = ((i / 40) | 0) * 64 + i % 40, v = ent(e); if (state[a] !== v && !isFlick(t, a, v)) { ch.push([a, v]); state[a] = v; } }); }
  if (t === LOOP0 - 1) st149 = Uint16Array.from(state);
  if (t === 180 && !state.every((v, i) => v === st149[i])) throw new Error('theend: the BAT at 180 is not 148\'s');
  if (ch.length > 254) throw new Error('theend: frame ' + t + ' changes ' + ch.length);
  // (a change: its address's step from the last one's (from 0) if under 255, else 255 and the address; its word)
  const out = [ch.length]; let pa = 0; for (const [a, v] of ch.sort((x, y) => x[0] - y[0])) { if (a - pa < 255) out.push(a - pa); else out.push(255, a & 255, a >> 8); pa = a; out.push(v & 255, v >> 8); }
  out.push(sprites[t].length);
  sprites[t].forEach((sp, i) => { const p = prevS[i], dx = p ? sp.x - p.x : 99, dy = p ? sp.y - p.y : 99;
    if (p && p.look === sp.look && dx >= -8 && dx <= 7 && dy >= -8 && dy <= 7 && !(dx === 7 && dy === 7)) out.push(((dx + 8) << 4) | (dy + 8));
    else out.push(0xFF, sp.x & 255, (sp.x >> 8) & 255, sp.y & 255, sp.look.id); });
  prevS = sprites[t];
  out.push(gInfo[t]);
  const f = Buffer.from(out);
  if (curLen + f.length + 1 > 8192) { cur.push(Buffer.from([0xFF])); pieces.push(Buffer.concat(cur)); cur = []; curLen = 0; }
  cur.push(f); curLen += f.length; }
pieces.push(Buffer.concat(cur));
{ const fa = new Set(flick.flatMap((d) => d.map(([a]) => a))); let st = new Uint16Array(64 * 32).fill(EMPTY); cells[fidx[0]].forEach((e, i) => { st[((i / 40) | 0) * 64 + i % 40] = ent(e); });
  for (let t = 1; t < T; t++) { flickAt(t, () => {}); cells[fidx[t]].forEach((e, i) => { const a = ((i / 40) | 0) * 64 + i % 40, v = ent(e); if (t >= LOOP0 && fa.has(a) && st[a] !== v && !flick.some((d) => d.some(([b, e0, e1]) => b === a && (v === e0 || v === e1)))) throw new Error('theend: the loop changes a lamp\'s cell ' + a); st[a] = v; }); } }
// (the loop from 180 to 149: 149's changes and moves are from 148, which is 180's look)
// looks: offsets (u16) then n × (dx, dy, pattern word u16, palette)
const lko = Buffer.alloc(ll.length * 2), lkl = []; let lkn = ll.length * 2;
ll.forEach((e, i) => { lko.writeUInt16LE(lkn, i * 2); const b = Buffer.alloc(1 + e.parts.length * 5); b[0] = e.parts.length;
  e.parts.forEach((p, j) => { b[1 + j * 5] = p.dx; b[2 + j * 5] = p.dy; b.writeUInt16LE(cellAt[p.cell.id] * 2, 3 + j * 5); b[5 + j * 5] = ST.palOf(spPal, setOf(p.cell.px)); }); lkl.push(b); lkn += b.length; });
const lk = Buffer.concat([lko, ...lkl]);
// the sweep: per letter n, n × (BAT address u16, hot u16, plain u16)
const swBuf = Buffer.concat(SW.map((d) => { const b = Buffer.alloc(1 + d.length * 6); b[0] = d.length; d.forEach(([a, h, p], j) => { b.writeUInt16LE(a, 1 + j * 6); b.writeUInt16LE(h, 3 + j * 6); b.writeUInt16LE(p, 5 + j * 6); }); return b; }));
// the bulbs: per placeholder n, n × VCE address
const flBuf = Buffer.concat(flick.map((d) => { const b = Buffer.alloc(1 + d.length * 6); b[0] = d.length; d.forEach(([a, e0, e1], j) => { b.writeUInt16LE(a, 1 + j * 6); b.writeUInt16LE(e0, 3 + j * 6); b.writeUInt16LE(e1, 5 + j * 6); }); return b; }));
const blBuf = Buffer.from(bulbAt.flatMap((a) => [a.length, ...a.flatMap((v) => [v & 255, v >> 8])]));
// the fireworks' table (9 bytes an entry) and the discs (n rows, n × (dy s8, hw))
// ---- the files ----
const pk = (buf, v0) => { const out = []; for (let o = 0; o < buf.length; o += 8192) out.push([v0 + o / 2, LZ.pack(buf.slice(o, o + 8192))]); return out; };
const b1 = new ST.Blob();
const chunks = [...pk(Buffer.from(bat.buffer), 0), ...pk(tilesBuf, (MT0 - 1) * 16), ...pk(cellBuf, (504 - cl.length) * 64), ...pk(tkBuf, TKC * 64), ...pk(rkBuf, WNC * 64)];
const R1 = { ch: chunks.map(([v, p]) => [v, b1.put(p)]) };
const R0 = { bp: b1.put(palWords()), sp: b1.put(spWords), lk: b1.put(lk), sw: b1.put(swBuf), bl: b1.put(blBuf), fl: b1.put(flBuf), pc: pieces.map((p) => b1.put(p)) };
b1.pack();
const ref = (r) => [r.o >> 13, r.o & 0x1FFF];
const h = ['/* generated by tools/theend.js: EASY\'s THE END (src/end.c). build/end.bin is spilled (SPILL_END: per 8 KB bank b of it',
  '   its page and bank): a place is b, the offset at 0x6000 */', '#pragma once'];
const def = (n, v) => h.push(`#define ${n} ${v}`);
const defR = (n, r) => { const [b, o] = ref(r); def(n + '_B', b); def(n + '_O', '0x' + o.toString(16)); };
defR('TE_BGPAL', R0.bp); defR('TE_SPPAL', R0.sp); defR('TE_LK', R0.lk); defR('TE_SW', R0.sw); defR('TE_BL', R0.bl); defR('TE_FL', R0.fl);
h.push(`static const u8 TE_PC[${R0.pc.length * 3}] TABSEC = { ${R0.pc.flatMap((r) => { const [b, o] = ref(r); return [b, o & 255, o >> 8]; }).join(', ')} };   /* the stream's pieces: bank, offset */`);
def('TE_NPC', R0.pc.length); def('TE_LOOPP', loopAt[0]); def('TE_LOOPO', loopAt[1]);
h.push(`static const u8 TE_CH[${R1.ch.length * 5}] TABSEC = { ${R1.ch.flatMap(([v, r]) => { const [b, o] = ref(r); return [v & 255, v >> 8, b, o & 255, o >> 8]; }).join(', ')} };   /* the packed pieces: VRAM word, bank of end.bin, offset */`);
def('TE_NCH', R1.ch.length);
h.push(`static const u16 TE_KS6[5] TABSEC = { ${KS6.join(', ')} };   /* per burst: k6's step (8.8) */`);
h.push(`static const u8 TE_FWPH[15] TABSEC = { ${fwPh.flatMap((p) => [p.h5, p.h4, p.h85]).join(', ')} };   /* per burst: the first phase with k ≥ 0.5, ≥ 0.4, > 0.85 */`);
h.push(`static const u8 TE_PER[5] TABSEC = { ${PER.join(', ')} };`);
{ const o = []; discs.reduce((a, rows) => { o.push(a); return a + 1 + rows.length * 2; }, 0); h.push(`static const u8 TE_DISCO[${o.length}] TABSEC = { ${o.join(', ')} };`); }
// (a ring's 22 bytes: x for cos's magnitude j = 0-4 (+), 0-4 (−), 0; y: (+) 0-4, (−) 0-4, the drop alone)
def('TE_BUL_L', K('l')); def('TE_BUL_D', K('D')); def('TE_BUL_O', K('d'));
def('TE_TKF', spPal[TKPAL].indexOf(K('F')) + 1); def('TE_TKX6', TK.x6); def('TE_TKX7', TK.x7); def('TE_TKY', TK.y);
h.push(`static const u8 TE_FWMAP[${pals.length * 8}] TABSEC = { ${pals.flatMap((p, i) => [...FWMAP[i], FWT[i]]).join(', ')} };   /* per BG palette: the fireworks' 7 colours' indexes, the first index kept */`);
def('TE_SPK0', SPK0); def('TE_SHADOW', '0x' + SHADOW.toString(16)); def('TE_EMPTY', EMPTY);
def('TE_TKC', TKC); def('TE_TKPAL', TKPAL); def('TE_RKC', RKC); def('TE_RKPAL', RKPAL);
def('TE_WMASK', '0x' + wmask.toString(16)); def('TE_WS0', WS0 * 4 / 4); def('TE_WS1', WS1); def('TE_WPAL', WPAL); def('TE_WNPAT', WNC * 2); def('TE_WNPAL', WNPAL);
def('TE_SX0', SX0); def('TE_SX1', SX1); def('TE_SY0', SY0); def('TE_SY1', SY1);
def('TE_BOBK', BOBK + 'ul'); h.push(`static const u16 TE_BOBO[6] TABSEC = { ${GORD.map((i) => BOBO[i]).join(', ')} };   /* the riders' phases, in their order in the list */`);
def('TE_T25', T25); def('TE_T75', T75); def('TE_WK', WK + 'ul');
// (the backdrop's bands: per band its first line and colour)
{ const bands = []; let c = -9; for (let y = 0; y < H; y++) { const v = BD[y] === -1 ? 0 : BD[y] < 0 ? c : BD[y];   // (no sky (y ≥ 200): the clear black)
 if (v !== c) { bands.push([y, v]); c = v; } } bands[0][0] = 0; if (bands.length > 8) throw new Error('bands ' + JSON.stringify(bands));
  h.push(`static const u8 TE_BANDS[${1 + bands.length * 3}] TABSEC = { ${bands.length}, ${bands.flatMap(([y, v]) => [y, v & 255, v >> 8]).join(', ')} };`); }
// (the ticket's place over frames 61-76: game.js round(62 + (1 − back(k)) · 260))
const TKXS = []; { const back = (k) => { const s = 1.9; k -= 1; return 1 + k * k * ((s + 1) * k + s); }; for (let t = 61; t <= 76; t++) TKXS.push(Math.round(62 + (1 - back(Math.min(1, Math.max(0, (t - 60) / 16)))) * 260)); }
{ const g = [...'0123456789SCORE'].flatMap((ch) => FONT.slice((ch.charCodeAt(0) - 32) * 8, (ch.charCodeAt(0) - 32) * 8 + 8));
  h.push(`static const u8 TE_FONT[${g.length}] TABSEC = { ${g.join(', ')} };   /* '0'-'9', 'S', 'C', 'O', 'R', 'E' */`); }
if (lk.length > 320) throw new Error('theend: the looks over 320 bytes (end.h: the slot after them)');
if (SX0 + 2 > 255 || SX1 < 258 || SX1 > 511) throw new Error('theend: the sign\'s box (enda.s) ' + SX0 + ' ' + SX1);
fs.writeFileSync(path.join(B, 'end.h'), h.join('\n') + '\n');
// (for enda.s)
fs.writeFileSync(path.join(B, 'end.inc'), ['; generated by tools/theend.js (src/enda.s)', ...Object.entries({ TE_SX0: SX0, TE_SX1: SX1, TE_SY0: SY0, TE_SY1: SY1, TE_SPK0: SPK0, TE_NSPK: NSPK, TE_RMAX: RMAX, TE_RHMAX: RHMAX, TE_SHADOW: SHADOW, TE_EMPTY: EMPTY }).map(([k, v]) => `${k} = ${v}`),
  ...Object.entries({ TE_FL_B: ref(R0.fl)[0], TE_FL_O: ref(R0.fl)[1], TE_SW_B: ref(R0.sw)[0], TE_SW_O: ref(R0.sw)[1], TE_BL_B: ref(R0.bl)[0], TE_BL_O: ref(R0.bl)[1],
    TE_TKC: TKC, TE_TKPAL: TKPAL, TE_RKC: RKC, TE_RKPAL: RKPAL, TE_T25: T25, TE_T75: T75, TE_LOOPP: loopAt[0], TE_LOOPO: loopAt[1], TE_KEEP: 0 }).map(([k, v]) => `${k} = ${v}`),
  '.macro te_pc', `  .byte ${R0.pc.flatMap((r) => { const [b, o] = ref(r); return [b, o & 255, o >> 8]; }).join(', ')}`, '.endm',
  '.macro te_bobo', `  .word ${GORD.map((i) => BOBO[i]).join(', ')}`, '.endm',
  '.macro te_tkx', `  .word ${TKXS.join(', ')}`, '.endm',
  ...Object.entries({ TE_BUL_L: K('l'), TE_BUL_D: K('D'), TE_BUL_O: K('d') }).map(([k, v]) => `${k} = ${v}`),
  '.macro te_per', `  .byte ${PER.join(', ')}`, '.endm',
  '.macro te_fwph', `  .byte ${fwPh.flatMap((p) => [p.h5, p.h4, p.h85]).join(', ')}`, '.endm',
  '.macro te_ks6', `  .word ${KS6.join(', ')}`, '.endm',
  '.macro te_fwt', `  .byte ${FWK6.map((v) => v[0]).join(', ')}`, `  .byte ${FWK6.map((v) => v[1]).join(', ')}`, `  .byte ${FWK6.map((v) => v[2]).join(', ')}`, `  .byte ${FWK6.map((v) => v[3]).join(', ')}`, '.endm',
  '.macro te_off', `  .byte ${OFF.join(', ')}`, '.endm',
  '.macro te_r78', `  .byte ${R78.join(', ')}`, '.endm',
  '.macro te_core', `  .byte ${(() => { const o = []; let a = 0; CORE.forEach((d) => { o.push(a); a += 1 + d.length; }); return o.join(', '); })()}`, `  .byte ${CORE.flatMap((d) => [d.length, ...d]).join(', ')}`, '.endm',
  '.macro te_corem', `  .byte ${[1, 2, 3].flatMap((R) => { const m = []; for (let y = 0; y < 8; y++) { const dy = y - 3, hw = Math.abs(dy) > R ? -1 : Math.round(Math.sqrt(Math.max(0, R * R - dy * dy))); let b = 0; for (let x = 0; x < 8; x++) if (hw >= 0 && Math.abs(x - 3) <= hw) b |= 0x80 >> x; m.push(b); } return m; }).join(', ')}`, '.endm',
  '.macro te_fwmap', `  .byte ${pals.flatMap((p, i) => [...FWMAP[i], FWT[i]]).join(', ')}`, '.endm', ''].join('\n'));
fs.writeFileSync(path.join(B, 'end.bin'), b1.b);
console.log('theend files', JSON.stringify({ end: b1.b.length, stream: pieces.reduce((a, p) => a + p.length, 0), fl: flBuf.length, lk: lk.length, sw: swBuf.length, chunks: chunks.map(([, p]) => p.length).reduce((a, b) => a + b, 0), vramLow: low * 64, shadowEnd: SHADOW + 720 }));
console.log('theend room', JSON.stringify({ room: b1.room, maxSpr: Math.max(...sprites.map((s) => s.length)), maxChange: Math.max(...pieces.map(() => 0)) }));
if (process.env.TE_DBG) {   // (a test's expectations: tools/theend.js TE_DBG=file)
  const bats = []; const st = new Uint16Array(64 * 32).fill(EMPTY); cells[fidx[0]].forEach((e, i) => { st[((i / 40) | 0) * 64 + i % 40] = ent(e); });
  for (let t = 0; t < T; t++) { if (t) { flickAt(t, (a, v) => { st[a] = v; }); cells[fidx[t]].forEach((e, i) => { st[((i / 40) | 0) * 64 + i % 40] = ent(e); }); } bats.push(Array.from(st)); }
  fs.writeFileSync(process.env.TE_DBG, JSON.stringify({ tiles: Array.from(new Uint16Array(tilesBuf.buffer, tilesBuf.byteOffset, tilesBuf.length / 2)), tile0: (MT0 - 1) * 16, bats, SW, flick, LS }));
}
