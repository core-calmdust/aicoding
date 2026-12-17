// GHOST TRAIN (PC Engine): the mode select (the park's ticket booth), from its capture (tools/extract-select.js →
// build/front/select.bin) → build/select.bin (whole banks in a page with room: tools/packall.py blob:sel=, SEL_PAGE,
// SEL_BANK) and build/select.h. Played by src/select.c (bank 29), select2.c + selecta.s (15), select3.c (18).
// claude/pce-ghost-spec.md §6.8.
//
// The screen (BAT 64 × 32, the browser's 320 × 240):
//   the pool     every tile the screen shows at rest in some state, in VRAM from the start: the background's frames (its
//                bulbs, the sign's letters, the hint's arrows: per cell, played by patches in groups of one period), the
//                four tickets off (and the chosen one punched, torn), the plate per mode, the peep-show's curtains per
//                frame of their swish. Under the wheel the sky's dots are clear (colour 0: the backdrop's per line)
//   ticket sets  two (one shown while the other is made): the chosen ticket's own tiles (its picture lifted, raw in the
//                ROM), its pop's (4 … 1 dots to the left, raw: the ROM has no time to shift 90 cells a frame, nor to unpack them) and its
//                sheen's (the ROM's: the base tile read back, '7' laid where the band is and the letters are not)
//   window sets  two: the peep-show's beam (its tiles of the backdrop with their dots' light level set: the window's
//                palette 15 holds 'I' and '2' × 3 levels in planes 1-2, the never-lit colours with plane 3)
//   digits       the plate's numbers (BEST, CONTINUE x): tiles in the BAT's unseen columns 48-63
//   sprites      the ferris wheel (behind the background, two sets as the title's), Stella, the ride's things (slots
//                filled as their looks change; hidden behind the curtains and the valance by masks: sprites behind the
//                background over the curtains' opaque dots, before them in the table), the conductor, PUNCH!, the stub,
//                the clock
'use strict';
const fs = require('fs'), path = require('path'), v8 = require('v8');
const SC = require('./scenecap'), S = require('./scenes'), LZ = require('./lzw'), WHL = require('./wheel');
const X = require('./extract-select');
const B = path.join(__dirname, '../build');
const W = 320, H = 240;
const R = v8.deserialize(fs.readFileSync(path.join(B, 'front', 'select.bin')));
const { VX, VY, VW, VH } = X;
const TX = 32, TW = 162, TH = 34, TG = 4, TY = 60, STUB = 22;

// ---- colours: the screen's own 512 (front.js colours / S.forceKeys) ----
const isLook = (o) => Array.isArray(o) && typeof o[0] === 'string';
{ const n = new Map(), add = (hex, k) => { for (const h of SC.parse(hex).px) if (h) n.set(h, (n.get(h) || 0) + (k || 1)); };
  R.tiles.forEach((t) => add('8x8:' + t));
  const looks = (o) => { if (!o) return; if (isLook(o)) { add(o[0]); return; } for (const v of Object.values(o)) looks(v); };
  looks(R.looks); looks(R.digits); looks(R.wheel);
  S.forceKeys(n); }
const K = (c) => S.keyPal(c);
const tkey = R.tiles.map((t) => Int16Array.from(SC.parse(t, 8, 8).px, (h) => h ? S.keyHex(h) : -1));
// a capture (1200 tile ids) → the 320 × 240 keys (−1 clear)
const img = (ids) => { const o = new Int16Array(W * H).fill(-1);
  ids.forEach((id, i) => { if (id < 0) return; const q = tkey[id], x0 = (i % 40) * 8, y0 = ((i / 40) | 0) * 8; for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) o[(y0 + y) * W + x0 + x] = q[y * 8 + x]; });
  return o; };
const over = (a, b) => { const o = Int16Array.from(a); for (let i = 0; i < o.length; i++) if (b[i] >= 0) o[i] = b[i]; return o; };
const cellPx = (im, c, r) => { const q = new Int16Array(64); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) q[y * 8 + x] = im[(r * 8 + y) * W + c * 8 + x]; return q; };
const blank = (q) => q.every((v) => v < 0);
const setOf = (q) => new Set([...q].filter((v) => v >= 0));
const same = (a, b) => a.every((v, i) => v === b[i]);
// a crop ([hex, x, y]) as keys; its colours each to the nearest of cands (the canvas's smoothed edges of turned shapes)
const RGB = (k) => [(k >> 3) & 7, k >> 6, k & 7];
const near = (k, cands) => { let bd = 1e9, bk = k; const a = RGB(k); for (const c of cands) { const b = RGB(c), d = (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2; if (d < bd) { bd = d; bk = c; } } return bk; };
const crop = (o, cands) => { const p = SC.parse(o[0]); const px = Int16Array.from(p.px, (h) => h ? S.keyHex(h) : -1); if (cands) for (let i = 0; i < px.length; i++) if (px[i] >= 0) px[i] = near(px[i], cands); return { w: p.w, h: p.h, x: o[1], y: o[2], px }; };

// ---- regions ----
const TA = { c0: 3, c1: 25, r0: 6, r1: 27 };      // the tickets' (cols 3-24, rows 6-26): one palette (14)
const WR = { c0: 27, c1: 39, r0: 7, r1: 18 };     // the peep-show's window made of states (cols 27-38, rows 7-17)
const LIT1 = 16;                                  // its rows that the beam lights: 7-15 (the rail's rows 16-17 not)
const inR = (G, c, r) => c >= G.c0 && c < G.c1 && r >= G.r0 && r < G.r1;
const PT = 14, PW = 15;

// ---- the pictures ----
const bga = R.bga.map(img), T0 = R.T0, NB = R.NB;
const nohint = img(R.nohint);
const backdrop = img(R.backdrop), curtains = R.curtains.map(img);
const tk = R.tickets.map((o) => ({ off: img(o.off), on: img(o.on), text: img(o.text), hole: img(o.hole), torn: img(o.torn), stub: o.stub }));
// (4: the TUTORIAL's ticket once cleared: its stub's check for the book; in the TUTORIAL's row, its look 4)
tk.push({ off: img(R.tickets[3].off), on: img(R.tdone.on), text: img(R.tickets[3].text), hole: img(R.tdone.hole), torn: img(R.tdone.torn), stub: R.tickets[3].stub });
const sr = (s) => s === 4 ? 3 : s;
const plates = R.plate.map((p) => p.map(img));
// the wheel's place (its crops' box); under it the sky's dots clear: the backdrop's colour per line is the sky's there
const WHEEL = R.wheel.map((o) => crop(o));
const WHB = { x0: Math.min(...WHEEL.map((w) => w.x)), y0: Math.min(...WHEEL.map((w) => w.y)), x1: Math.max(...WHEEL.map((w) => w.x + w.w)), y1: Math.max(...WHEEL.map((w) => w.y + w.h)) };
const sky = img(R.sky), SKY_Y = 200;
const SKYK = [sky[WHB.y0 * W + WHB.x0], sky[(H - 1) * W + WHB.x0]];
for (let y = WHB.y0; y < H; y++) for (let x = WHB.x0; x < W; x++) if (sky[y * W + x] !== SKYK[y < SKY_Y ? 0 : 1]) throw new Error('the sky under the wheel at ' + x + ',' + y);
const clearSky = (im) => { for (let y = WHB.y0; y < H; y++) for (let x = WHB.x0 & ~7; x < W; x++) if (im[y * W + x] === sky[y * W + x]) im[y * W + x] = -1; return im; };
bga.forEach(clearSky); clearSky(nohint);
// (check: the browser's wheel at each step is wheel.js's picture (hub WHX, WHY), on the screen)
const WHX = 262, WHY = 196, WP = WHL.wheelParts();
{ const KC = [0, K('2'), K('1'), K('3')];
  WHEEL.forEach((w, k) => { const pic = WHL.wheelPic(WP, k); let bad = 0;
    for (let y = 0; y < w.h; y++) for (let x = 0; x < w.w; x++) { const c = pic.get((w.x + x - WHX) + ',' + (w.y + y - WHY)); if ((c ? KC[c] : -1) !== w.px[y * w.w + x]) bad++; }
    for (const [p] of pic) { const [x, y] = p.split(',').map(Number), X = x + WHX, Y = y + WHY; if (X < W && Y < H && (X < w.x || Y < w.y || X >= w.x + w.w || Y >= w.y + w.h)) bad++; }
    if (bad) throw new Error('the select\'s wheel at step ' + k + ': ' + bad + ' dots not wheel.js\'s'); }); }
// the wheel's sprites (wheel.c: 16 of 32 × 32 round the hub, behind the background) that can show: on the screen, where
// the background is clear in some state
const WMASK = WHL.wheelMask(WP, (x, y) => { const X = x + WHX, Y = y + WHY; return X >= 0 && Y >= 0 && X < W && Y < H && (bga.some((b) => b[Y * W + X] < 0) || nohint[Y * W + X] < 0); });
let WN = 0; for (let b = 0; b < 16; b++) if (WMASK & (1 << b)) WN++;
if (process.env.SL_DBG) { console.log("wheel mask", WMASK.toString(2), WN); const cnt = new Array(16).fill(0);
  WHL.wheelMask(WP, (x, y) => { const X = x + WHX, Y = y + WHY; if (X >= 0 && Y >= 0 && X < W && Y < H && (bga.some((b) => b[Y * W + X] < 0) || nohint[Y * W + X] < 0)) cnt[((y - WHL.WGY) >> 5) * 4 + ((x - WHL.WGX) >> 5)]++; return false; }); console.log(cnt.join(' ')); }
// the window per curtain state (0-17 swishing, 18 at rest): the backdrop, the curtains over it; outside WR the background
const winState = curtains.map((c) => over(backdrop, c));
{ const b0 = bga[0];
  for (let r = 0; r < 30; r++) for (let c = 0; c < 40; c++) { if (inR(WR, c, r) && !same(cellPx(b0, c, r), cellPx(winState[18], c, r))) throw new Error('window at rest ' + c + ',' + r); }
  for (let r = 0; r < 30; r++) for (let c = 0; c < 40; c++) { if (inR(WR, c, r)) continue; const a = cellPx(curtains[18], c, r).join(); for (const cu of curtains) if (cellPx(cu, c, r).join() !== a) throw new Error('the curtains outside the window at ' + c + ',' + r); } }

// (a ticket's dots the colour of what is under them: none; its notches' discs, the booth's colour, reach past its edges)
tk.forEach((o) => { for (const l of ['off', 'on', 'hole', 'torn']) { const im = o[l]; for (let i = 0; i < im.length; i++) if (im[i] === bga[0][i]) im[i] = -1; } });
// ---- the tickets: per choice s and look its screen (s's look, the others off, over the background); the pop's ----
const tkScreen = (s, look) => { let o = bga[0]; for (let i = 0; i < 4; i++) o = over(o, i === sr(s) ? tk[s][look || 'on'] : tk[i].off); return o; };
const shiftL = (im, d) => { const o = new Int16Array(W * H).fill(-1); for (let y = 0; y < H; y++) for (let x = d; x < W; x++) o[y * W + x - d] = im[y * W + x]; return o; };
const popScreen = (s, d) => { let o = bga[0]; for (let i = 0; i < 4; i++) if (i !== sr(s)) o = over(o, tk[i].off); return over(o, shiftL(tk[s].on, d)); };
// each ticket's rows (its looks, its pop): apart from the others'
const NONE = new Int16Array(W * H).fill(-1);
const tkRows = [0, 1, 2, 3].map((s) => { let r0 = 99, r1 = -1; const a = tkScreen(-1);
  for (const im of [tkScreen(s, 'on'), tkScreen(s, 'hole'), tkScreen(s, 'torn'), popScreen(s, 4)]) for (let r = TA.r0; r < TA.r1; r++) for (let c = TA.c0; c < TA.c1; c++) if (!same(cellPx(im, c, r), cellPx(a, c, r))) { r0 = Math.min(r0, r); r1 = Math.max(r1, r + 1); }
  for (let r = 0; r < 30; r++) for (let c = 0; c < 40; c++) if (!same(cellPx(tk[s].off, c, r), cellPx(NONE, c, r))) { if (c < TA.c0 || c >= TA.c1 || r < TA.r0 || r >= TA.r1) throw new Error('ticket ' + s + ' off its area'); r0 = Math.min(r0, r); r1 = Math.max(r1, r + 1); }
  return { r0, r1 }; });
// (next ones share a row: the notches' discs of one bite the other's edge; in the go the chosen's rows are its own)
for (let s = 1; s < 4; s++) if (tkRows[s].r0 < tkRows[s - 1].r1 - 1) throw new Error('the tickets\' rows overlap');

// ---- the beam: its light levels (0 dark, 1-3 lit) by the light's opacity; the lit colours of the window's two base
// colours ('I', '2') per level, the browser's 'screen' over them averaged over the level's pixels; per mode and aim the
// rows' spans of each level (nested: level 3's inside 2's inside 1's), relative to the origin ----
const LVA = [16, 56, 110]; let BEAMGAP = 0;   // (opacity ≥ these: levels 1, 2, 3)
const lvOf = (a) => a >= LVA[2] ? 3 : a >= LVA[1] ? 2 : a >= LVA[0] ? 1 : 0;
function beams() {
  const rgb = (c) => { const h = S.PAL[c]; return [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255); };
  const bases = ['I', '2'].map(rgb), acc = bases.map(() => [0, 1, 2].map(() => [0, 0, 0, 0]));
  const shapes = R.beams.map((aims) => aims.map(([hx, dx, dy]) => {
    const [wh, data] = hx.split(':'), [w, h] = wh.split('x').map(Number), px = data.split('.').filter(Boolean);
    const rows = [];
    for (let y = 0; y < h; y++) { const sp = [];
      for (let L = 1; L <= 3; L++) { let lo = null, hi = null;
        for (let x = 0; x < w; x++) { const p = px[y * w + x], a = parseInt(p.slice(6, 8), 16); if (lvOf(a) >= L) { if (lo === null) lo = x; hi = x + 1; } }
        if (lo === null) break;
        // (a level's dots between lo and hi lower, in a few rows: they are lit at it all the same)
        for (let x = lo; x < hi; x++) if (lvOf(parseInt(px[y * w + x].slice(6, 8), 16)) < L) BEAMGAP++;
        sp.push(lo + dx, hi + dx); }
      rows.push(sp); }
    for (const p of px) { const a = parseInt(p.slice(6, 8), 16) / 255, L = lvOf(a * 255); if (!L) continue; const c = [0, 2, 4].map((i) => parseInt(p.slice(i, i + 2), 16) / 255);
      bases.forEach((b, i) => { const s = acc[i][L - 1]; for (let j = 0; j < 3; j++) s[j] += b[j] * (1 - a) + a * (b[j] + c[j] - b[j] * c[j]); s[3]++; }); }
    let y0 = 0; while (y0 < rows.length && !rows[y0].length) y0++; let y1 = rows.length; while (y1 > y0 && !rows[y1 - 1].length) y1--;
    return { dy: dy + y0, rows: rows.slice(y0, y1) };
  }));
  const hex = (v) => Math.round(v * 255).toString(16).padStart(2, '0');
  const lit = acc.map((ls) => ls.map((s) => S.nearKey(hex(s[0] / s[3]) + hex(s[1] / s[3]) + hex(s[2] / s[3]))));
  return { shapes, lit };
}

// ---- the card's data: pieces in banks (never across one) ----
class Blob {
  constructor() { this.b = Buffer.alloc(0); this.seen = new Map(); }
  put(buf, align) { const key = !align && buf.length >= 32 ? buf.toString('base64') : null; if (key && this.seen.has(key)) return this.seen.get(key);   /* (the same piece once: look 3's tiles, look 4's) */
    const o2 = this.put1(buf, align); if (key) this.seen.set(key, o2); return o2; }
  put1(buf, align) { let o = this.b.length; if (buf.length > 8192) throw new Error('piece over a bank ' + buf.length);
    if (align || (o >> 13) !== ((o + buf.length - 1) >> 13)) o = (o + 8191) & ~8191;
    this.b = Buffer.concat([this.b, Buffer.alloc(o - this.b.length), buf]); return o; }
}
const u16 = (v) => [v & 255, (v >> 8) & 255];
const ref3 = (o) => [o >> 13, ...u16(o & 0x1FFF)];

// ---- the window's palette (15): 'I' and '2' each with their light levels in planes 1-2 (index base + 2 × level; 'I'
// the index 0: the backdrop's colour on the window's lines), the rest (plane 3 set: never lit) after ----
function winPal(lit, wcols) {
  const idx = new Map(), pal = new Array(16).fill(-1);
  const put = (k, i) => { pal[i] = k; idx.set(k, i); };
  put(K('I'), 0); put(K('2'), 1); for (let L = 1; L <= 3; L++) { put(lit[0][L - 1], 2 * L); put(lit[1][L - 1], 2 * L + 1); }
  let n = 8; for (const k of wcols) if (k !== K('I') && k !== K('2')) { if (n > 15) throw new Error('window colours'); put(k, n++); }
  return { idx, pal };
}
const encIdx = (px, idx) => { const b = Buffer.alloc(32);
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const k = px[y * 8 + x], c = idx.get(k); if (c === undefined) throw new Error('window colour ' + k);
    for (let p = 0; p < 4; p++) if ((c >> p) & 1) b[(p >> 1) * 16 + y * 2 + (p & 1)] |= 0x80 >> x; }
  return b; };
const maskOf = (px) => { const m = Buffer.alloc(8); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) if (px[y * 8 + x] >= 0) m[y] |= 0x80 >> x; return m; };

// ---- the chosen ticket's sheen (modesel.js shine: a band of wd 4 and a dot, slanting, across the box every 110 frames;
// the box the ticket's less 4 all round): where the band is each frame (round(ph): it is drawn at x + ph + h − yy), the
// most cells it takes (the pop's shifts, the torn box) ----
const SH_PER = 110, SH_WD = 4, SH_H = TH - 8;
const sheenPh = (w, t) => { const ph = (t % SH_PER) / SH_PER * (w + SH_H + SH_WD * 2) - SH_H - SH_WD; return ph > w + SH_WD ? null : Math.round(ph); };
const SH_W = [TW - 8, TW - STUB - 8];
function sheenCells() { let most = 0;
  for (let s = 0; s < 4; s++) for (const torn of [0, 1]) for (let d = 0; d <= 4; d++) for (let t = 0; t < SH_PER; t++) { const w = SH_W[torn], P = sheenPh(w, t); if (P === null) continue;
    const bx = TX - d + (torn ? STUB : 0) + 4, by = TY + s * (TH + TG) - 1 + 4, cells = new Set();
    for (let yy = 0; yy < SH_H; yy++) { const sx = bx + P + SH_H - yy; for (const x of [sx, sx + 1, sx + 2, sx + 3, sx + SH_WD + 2]) if (x >= bx && x < bx + w) cells.add(((by + yy) >> 3) * 64 + (x >> 3)); }
    most = Math.max(most, cells.size); }
  return most; }

// ---- VRAM (words): the BAT 0-2047, the pool's tiles from 128, then the sets; the sprites' cells (64 words) up to the
// sprite tables at 0x7E00, 0x7F00 ----
// a window set's tiles: the most cells a beam lights (per mode its cart's places: modesel ride())
const RY = VY + VH - 10, CARTX = [[VX + 26, VX + 26], [VX + 24, VX + 36], [VX + 34, VX + 34], [VX + 30, VX + 30]];
const WSN = (() => { let most = 0; const sh = beams().shapes;
  sh.forEach((m, mi) => m.forEach((b) => { for (let cx = CARTX[mi][0]; cx <= CARTX[mi][1]; cx++) { const ox = cx + 9, oy = RY - 21, cells = new Set();
    b.rows.forEach((sp, i) => { const y = oy + b.dy + i; for (let k = 0; k < sp.length; k += 2) for (let x = ox + sp[k]; x < ox + sp[k + 1]; x++) if (x >= VX && x < VX + VW && y >= VY && (y >> 3) < LIT1) cells.add((y >> 3) * 64 + (x >> 3)); });
    most = Math.max(most, cells.size); } }));
  return most; })();

function build() {
  const bm = beams(), HD = [], h = (l) => HD.push(l);
  // ---- the pool's cells: every tile shown at rest, by its region (its palette); the chosen ticket's own tiles apart ----
  const cells = [], pool = new Map();
  const cellOf = (px, tag, extra) => { const k = tag + px.join(','); let e = pool.get(k); if (!e) { e = { px, tag, extra: new Set(), id: -1 }; pool.set(k, e); cells.push(e); } if (extra) extra.forEach((x) => e.extra.add(x)); return e; };
  const tagOf = (c, r) => inR(TA, c, r) ? 'T' : inR(WR, c, r) && r < LIT1 ? 'W' : 'N';
  // the background's frames (the window's cells from its states)
  const bgCell = []; for (let t = 0; t < NB; t++) { const f = []; for (let r = 0; r < 30; r++) for (let c = 0; c < 40; c++) f.push(inR(WR, c, r) ? null : cellOf(cellPx(bga[t], c, r), tagOf(c, r))); bgCell.push(f); }
  const winCell = winState.map((im) => { const f = []; for (let r = WR.r0; r < WR.r1; r++) for (let c = WR.c0; c < WR.c1; c++) f.push(cellOf(cellPx(im, c, r), tagOf(c, r))); return f; });
  // the plate per mode and blink (its numbers: the ROM's; their cells' palettes hold the numbers' colours)
  const plate = plates.map((pm) => pm.map((p) => over(bga[0], p)));
  const PRc = new Set(); plate.forEach((pm) => pm.forEach((im) => { for (let r = 0; r < 30; r++) for (let c = 0; c < 40; c++) if (!same(cellPx(im, c, r), cellPx(bga[0], c, r))) PRc.add(r * 40 + c); }));
  const numCells = (x0, y0, n) => { const s = new Set(); for (let y = y0 - 1; y < y0 + 9; y++) for (let x = x0 - 1; x < x0 + 8 * n + 1; x++) s.add((y >> 3) * 40 + (x >> 3)); return s; };
  const NUMB = numCells(R.num.best[0], R.num.best[1], 6), NUMC = numCells(R.num.cont[0], R.num.cont[1], 1);
  [...NUMB, ...NUMC].forEach((i) => PRc.add(i));
  const PR = { c0: Math.min(...[...PRc].map((i) => i % 40)), c1: Math.max(...[...PRc].map((i) => i % 40)) + 1, r0: Math.min(...[...PRc].map((i) => (i / 40) | 0)), r1: Math.max(...[...PRc].map((i) => (i / 40) | 0)) + 1 };
  const plateCell = plate.map((pm, m) => pm.map((im, k) => { if (m === 3 && k === 2) return null; const f = []; for (let r = PR.r0; r < PR.r1; r++) for (let c = PR.c0; c < PR.c1; c++) { const i = r * 40 + c;
    f.push(cellOf(cellPx(im, c, r), tagOf(c, r), NUMB.has(i) ? [K('m'), K('1')] : NUMC.has(i) ? [K('D'), K('1')] : null)); } return f; }));
  // the TUTORIAL's CLEARED! (k 2): the pool's cells, else its own, not in the pool (VRAM's full): its tiles in the BAT's
  // unseen columns (select4.c nums_make)
  const clr = []; plateCell[3][2] = (() => { const im = plate[3][2], f = []; for (let r = PR.r0; r < PR.r1; r++) for (let c = PR.c0; c < PR.c1; c++) { const px = cellPx(im, c, r), e = pool.get(tagOf(c, r) + px.join(','));
    if (e) { f.push(e); continue; } if (tagOf(c, r) !== 'N') throw new Error('CLEARED! off the plain cells');
    let x = clr.find((q) => same(q.px, px)); if (!x) { x = { px, tag: 'N', extra: new Set(), k: clr.length }; clr.push(x); } f.push(x); } return f; })();
  // the tickets: all off, the background under them (the go's slides); per choice its looks' rows: on's cells the
  // chosen's own unless the pool has them, punched and torn where they differ from on, the pop's own
  const taCells = (im) => { const f = []; for (let r = TA.r0; r < TA.r1; r++) for (let c = TA.c0; c < TA.c1; c++) f.push(cellOf(cellPx(im, c, r), 'T')); return f; };
  const allOff = taCells(tkScreen(-1)), taBg = taCells(bga[0]);
  const hintOff = []; for (let r = 0; r < 30; r++) for (let c = 0; c < 40; c++) if (!same(cellPx(nohint, c, r), cellPx(bga[0], c, r))) hintOff.push([r * 64 + c, cellOf(cellPx(nohint, c, r), tagOf(c, r))]);
  const rowsOf = (s, im) => { const { r0, r1 } = tkRows[sr(s)], f = []; for (let r = r0; r < r1; r++) for (let c = TA.c0; c < TA.c1; c++) f.push(cellPx(im, c, r)); return f; };
  const tkLook = [0, 1, 2, 3, 4].map((s) => { const on = rowsOf(s, tkScreen(s, 'on')), o = { on };
    for (const l of ['hole', 'torn']) o[l] = rowsOf(s, tkScreen(s, l)).map((px, i) => same(px, on[i]) ? null : cellOf(px, 'T'));
    o.pop = [4, 3, 2, 1].map((d) => rowsOf(s, popScreen(s, d)));
    return o; });
  // (the on cells: the pool's, or the chosen ticket's own; the pop's: the pool's, the ticket's own, or the pop's own)
  tkLook.forEach((o, s) => { const own = new Map(s === 4 ? tkLook[3].ownM : []); o.ownM = own;
    o.onW = o.on.map((px) => { const e = pool.get('T' + px.join(',')); if (e) return { e }; const k = px.join(','); if (!own.has(k)) own.set(k, own.size); return { own: own.get(k) }; });
    o.own = [...own.keys()].map((k) => Int16Array.from(k.split(',').map(Number)));
    o.popW = o.pop.map((f, d) => { const pn = new Map(s === 4 ? tkLook[3].popW[d].pn : []); const w = f.map((px) => { const k = px.join(','), e = pool.get('T' + k); if (e) return { e }; if (own.has(k)) return { own: own.get(k) }; if (!pn.has(k)) pn.set(k, pn.size); return { pop: pn.get(k) }; });
      return { w, pn, tiles: [...pn.keys()].map((k) => Int16Array.from(k.split(',').map(Number))) }; }); });
  // (look 3's tiles: look 4's, whose own and pop tiles begin with look 3's)
  tkLook[3].own = tkLook[4].own; tkLook[3].popW.forEach((p, d) => { p.tiles = tkLook[4].popW[d].tiles; });
  const ONMAX = Math.max(...tkLook.map((o) => o.own.length)), POPMAX = Math.max(...tkLook.flatMap((o) => o.popW.map((p) => p.tiles.length)));
  // ---- palettes: 0-13 solved, 14 the tickets', 15 the window's ----
  const wcols = new Set(); cells.filter((e) => e.tag === 'W').forEach((e) => setOf(e.px).forEach((k) => wcols.add(k)));
  const WP = winPal(bm.lit, wcols);
  const tcols = new Set([K('7')]); cells.filter((e) => e.tag === 'T').forEach((e) => setOf(e.px).forEach((k) => tcols.add(k)));
  tkLook.forEach((o) => { o.own.forEach((px) => setOf(px).forEach((k) => tcols.add(k))); o.popW.forEach((p) => p.tiles.forEach((px) => setOf(px).forEach((k) => tcols.add(k)))); });
  if (tcols.size > 15) throw new Error('ticket colours ' + tcols.size);
  const TP = [...tcols];
  const nSets = [...cells, ...clr].filter((e) => e.tag === 'N').map((e) => new Set([...setOf(e.px), ...e.extra]));
  const NP = S.solvePals(nSets, 14, false);
  const bgPal = [...NP]; while (bgPal.length < 14) bgPal.push([]); bgPal.push(TP);
  [...cells, ...clr].forEach((e) => { if (e.tag === 'N') { const s = new Set([...setOf(e.px), ...e.extra]); e.pal = NP.findIndex((p) => [...s].every((k) => p.includes(k))); if (e.pal < 0) throw new Error('no palette'); } else e.pal = e.tag === 'T' ? PT : PW; });
  // ---- VRAM: the pool's tiles from 128 (the BAT 64 × 32 is tiles 0-127), the window's sets, the tickets' ----
  const T0V = 128; cells.forEach((e, i) => { e.id = T0V + i; });
  if (T0V + cells.length > 2048) throw new Error('pool ids reach 2048 (bit 11 marks a set tile)');
  const POOL_END = T0V + cells.length, WS0 = POOL_END, WS1 = WS0 + WSN;
  const SHMAX = sheenCells(), TSN = ONMAX + POPMAX + SHMAX, TS0 = WS1 + WSN, TS1 = TS0 + TSN, TILE_END = TS1 + TSN;
  const word = (e) => (e.pal << 12) | e.id;
  const tileBuf = Buffer.concat(cells.map((e) => e.tag === 'W' ? encIdx(e.px, WP.idx) : S.bgTile(e.px, bgPal[e.pal])));
  const st = { pool: cells.length, N: cells.filter((e) => e.tag === 'N').length, T: cells.filter((e) => e.tag === 'T').length, W: cells.filter((e) => e.tag === 'W').length, npal: NP.length, ONMAX, POPMAX, TILE_END };
  // ---- the BAT at the start: the background's frame 0, the window at rest, the tickets all off (the chosen and the plate: their patches) ----
  const bat = new Uint16Array(64 * 32);
  for (let r = 0; r < 30; r++) for (let c = 0; c < 40; c++) { const e = inR(WR, c, r) ? winCell[18][(r - WR.r0) * (WR.c1 - WR.c0) + c - WR.c0] : bgCell[0][r * 40 + c]; bat[r * 64 + c] = word(e); }
  for (let r = TA.r0; r < TA.r1; r++) for (let c = TA.c0; c < TA.c1; c++) bat[r * 64 + c] = word(allOff[(r - TA.r0) * (TA.c1 - TA.c0) + c - TA.c0]);   /* the tickets all off */
  return { bm, HD, h, cells, clr, bgCell, winCell, plate, plateCell, PR, allOff, taBg, tkLook, hintOff, WP, TP, bgPal, word, tileBuf, bat, st, NUMB, NUMC, ONMAX, POPMAX, SHMAX, TSN, TS0, TS1, WS0, WS1, POOL_END, TILE_END };
}

// a patch: runs of BAT words: n runs, each (BAT address u16, count u8, its words); [addr, word] pairs in
const patch = (pairs) => { pairs = [...pairs].sort((a, b) => a[0] - b[0]); const out = [], runs = [];
  for (const [a, w] of pairs) { const r = runs[runs.length - 1]; if (r && r.a + r.w.length === a && r.w.length < 255) r.w.push(w); else runs.push({ a, w: [w] }); }
  out.push(runs.length); for (const r of runs) { out.push(...u16(r.a), r.w.length); for (const w of r.w) out.push(...u16(w)); }
  return Buffer.from(out); };

// ---- the background's animation: each cell's tiles over the frames; from where it repeats (s), its period (p) ----
function anim(b) {
  const NC = 1200, seqs = [];
  for (let i = 0; i < NC; i++) { const c = i % 40, r = (i / 40) | 0; if (inR(WR, c, r)) continue; const q = b.bgCell.map((f) => f[i].id); if (q.every((v) => v === q[0])) continue; seqs.push({ i, q }); }
  const groups = new Map(), intro = new Map();
  for (const { i, q } of seqs) { let found = null;
    for (let s0 = 0; s0 < 80 && !found; s0++) for (let p = 1; p <= (NB - s0) >> 1 && !found; p++) { let ok = true; for (let t = s0; t + p < NB && ok; t++) ok = q[t] === q[t + p]; if (ok) found = [s0, p]; }
    if (!found) throw new Error('cell ' + i + ' does not repeat');
    const [s0, p] = found; const k = s0 + ',' + p; if (!groups.has(k)) groups.set(k, []); groups.get(k).push({ i, q });
    for (let t = 1; t <= s0; t++) if (q[t] !== q[t - 1]) { if (!intro.has(t)) intro.set(t, []); intro.get(t).push([i, q[t]]); } }
  const Wd = (i, id) => [((i / 40) | 0) * 64 + i % 40, b.word(b.cells[id - 128])];
  // per group: (start u8, period u16, n patches u8), each (phase u16, its patch); phase φ at frame s + φ (from s + 1 on)
  const G = []; for (const [k, list] of groups) { const [s0, p] = k.split(',').map(Number); const ps = [];
    for (let f = 0; f < p; f++) { const t = s0 + f, tp = t === s0 ? s0 + p - 1 : t - 1; const ch = list.filter(({ q }) => q[t] !== q[tp]).map(({ i, q }) => Wd(i, q[t])); if (ch.length) ps.push([f, patch(ch)]); }
    G.push({ s0, p, ps, n: list.length }); }
  const I = [...intro.entries()].sort((a, b) => a[0] - b[0]).map(([t, l]) => [t, patch(l.map(([i, id]) => Wd(i, id)))]);
  return { G, I };
}

// ---- the sprites: palettes over all their cells; a look's cells (16 × 16, from its crop's top left) ----
function sprites() {
  const SP = {};
  // (the cells' grid from the crop's top left, or moved left / up so that its last cells end with the crop: the one whose
  // fullest cell has the fewest colours, then the fewest cells)
  const cellsAt = (c, ox, oy) => { const out = []; for (let cy = -oy; cy < c.h; cy += 16) for (let cx = -ox; cx < c.w; cx += 16) { const px = new Int16Array(256).fill(-1);
      for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const X = cx + x, Y = cy + y; if (X >= 0 && Y >= 0 && X < c.w && Y < c.h) px[y * 16 + x] = c.px[Y * c.w + X]; }
      if (!blank(px)) out.push({ dx: cx, dy: cy, px }); }
    return out; };
  const cellsOf = (c) => { let best = null, bs = null;
    for (const ox of [0, (16 - c.w % 16) % 16]) for (const oy of [0, (16 - c.h % 16) % 16]) { const o = cellsAt(c, ox, oy), sc = Math.max(0, ...o.map((p) => setOf(p.px).size)) * 100 + o.length; if (!best || sc < bs) { best = o; bs = sc; } }
    return best; };
  const L = R.looks;
  const named = (...cs) => cs.map(K);
  const looks = [];   // { name, ox, oy (the crop's place from where it is drawn), parts }
  const add = (name, o, ox, oy, cands) => { const c = crop(o, cands); const e = { name, ox: c.x - ox, oy: c.y - oy, parts: cellsOf(c), c }; looks.push(e); return e; };
  // (turned the other way: the ride's second sheet, every other peekaboo)
  for (const n of ['lumi', 'lumi_jump', 'lumi_cheer', 'cart0', 'cart1', 'sheet0', 'sheet1', 'sheet_lit', 'pop0', 'pop1', 'pop_lit', 'imp0', 'imp1', 'imp_lit', 'peek0', 'peek1', 'sheet0_f', 'sheet1_f', 'peek0_f', 'peek1_f'])
    add(n, L[n], 100, 100);
  add('spark', L.spark, 100, 100); add('bang', L.bang, 100, 100);
  looks.forEach((e) => { e.def = e.name.toUpperCase(); });
  // the lamp per mode and aim (drawn from the cart's x, its rail at 120)
  const LAMPC = named('m', 'n', '1', '8', 'l', '9');
  SP.lampBase = []; X.BEAMS.forEach(([, , aims], m) => { SP.lampBase.push(looks.length); aims.forEach((a) => add('lamp' + m + '_' + a, L.lamp[a], 100, 120, LAMPC)); });
  // the conductor: the ghost (sheet, turned) per frame; its cap and hand per bob and punch (from where it is drawn: 100, 100)
  add('cg0', L.cond.ghost0, 100, 100).def = 'CG0'; add('cg1', L.cond.ghost1, 100, 100).def = 'CG1';
  SP.cap = looks.length; for (let bb = 0; bb < 5; bb++) for (const p of [0, 1]) add('cap' + p + '_' + bb, L.cond['cap' + p + '_' + bb], 100, 100);
  SP.punch = looks.length; L.punch.forEach((o, i) => add('punch' + i, o, 100, 100));
  SP.prompt = looks.length; L.prompt.forEach((o, i) => add('prompt' + i, o, 100, 100));
  // the stub falling (gf 17-52): its colours the ticket's
  // (its turns repeat: a look per picture, a place per frame)
  const seen = new Map();
  SP.stubs = R.tickets.map((t, i) => t.stub.map((o) => { const c = crop(o, named('D', 'q', 'I')), k = c.w + 'x' + c.h + ':' + c.px.join(',');
    if (!seen.has(k)) { seen.set(k, looks.length); looks.push({ name: 'stub' + i, ox: 0, oy: 0, parts: cellsOf(c), c }); }
    return [seen.get(k), c.x, c.y]; }));
  // the clock: its box (TIME white, red), its numbers 0-20 (two cells at the box's x + 5 … as masks: fg, shadow), its bar
  const box = L.ckBox.map((o) => crop(o));
  const NX = 283, NY = 16;
  const nums = ['m', 'p'].map((c) => L.ckNum[c].map((o) => crop(o)));
  nums.flat().forEach((n) => { if (n.x < NX || n.x + n.w > NX + 32 || n.y !== NY || n.h > 16) throw new Error('clock number ' + [n.x, n.y, n.w, n.h]); });
  const bar = L.ckBar.map((o) => crop(o));
  // ---- palettes: every cell's colours, 16 of 15 ----
  const sets = [];
  const wcol = [K('2'), K('1'), K('3')]; sets.push(new Set(wcol));
  looks.forEach((e) => e.parts.forEach((p) => sets.push(setOf(p.px))));
  const ckSet = new Set([...box.flatMap((b2) => [...setOf(b2.px)]), K('m'), K('p'), K('1'), K('n'), K('q')]); sets.push(ckSet);
  const SPP = S.solvePals(sets, 16, false);
  const palOf = (s) => { const i = SPP.findIndex((p) => [...s].every((k) => p.includes(k))); if (i < 0) throw new Error('no sprite palette'); return i; };
  // (the wheel's palette: its colours at 1, 2, 3 (wheel.c draws index 1 and 2))
  let wpal = SPP.findIndex((p) => p[0] === wcol[0] && p[1] === wcol[1] && p[2] === wcol[2]);
  if (wpal < 0) { wpal = palOf(new Set(wcol)); SPP[wpal] = [...wcol, ...SPP[wpal].filter((k) => !wcol.includes(k))]; }
  const wheel = { pal: wpal, n: 4 * WN };
  // the slots' sizes (cells): a look group's most
  const most = (names) => Math.max(...looks.filter((e) => names.some((n) => e.name === n || (n.endsWith('*') && e.name.startsWith(n.slice(0, -1))))).map((e) => e.parts.length));
  const N = { LUMI: most(['lumi']), CART: most(['cart*']), LAMP: most(['lamp*']), G: most(['sheet*', 'pop*', 'imp*', 'peek*', 'spark', 'bang']), CAP: most(['cap*']), CG: most(['cg*']), PROMPT: most(['prompt*']) };
  const rideCells = N.LUMI + N.CART + N.LAMP + Math.max(6 * N.G, N.CAP + N.CG + N.G + N.PROMPT);
  // the valance's mask: its cell at the window's top (its discs every 8 dots)
  const cu = curtains[18], valance = new Int16Array(256).fill(-1), vk = (x, y) => cu[y * W + x] >= 0;
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) if (vk(VX + 40 + x, VY + y)) valance[y * 16 + x] = SPP[0][0];
  for (let x0 = VX + 16; x0 + 16 <= VX + VW - 16; x0 += 8) for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) if (vk(x0 + x, VY + y) !== (valance[y * 16 + x] >= 0)) throw new Error('the valance not every 8 dots at ' + x0);
  return { SP, looks, cellsOf, box, nums, bar, NX, NY, ckSet, SPP, palOf, wheel, most, N, rideCells, condCells: N.CAP + N.CG, stubCells: most(['stub*']), valance, ckPal: palOf(ckSet) };
}

// ---- everything into the blob and the header ----
function emit(blob) {
  const b = build(), { HD, h, word } = b, a = anim(b), sp = sprites();
  const F = (n, o) => h(`#define ${n}_B ${o >> 13}\n#define ${n}_O 0x${(o & 0x1FFF).toString(16)}`);
  const pk = (buf, v0) => { const out = []; for (let o = 0; o < buf.length; o += 8192) out.push([v0 + o / 2, LZ.pack(buf.slice(o, o + 8192))]); return out; };
  const chunks = [...pk(Buffer.from(b.bat.buffer), 0), ...pk(b.tileBuf, 128 * 16)].map(([v, p]) => [v, blob.put(p)]);
  h('/* generated by tools/select.js */'); h('#pragma once');
  h(`#define SL_NCH ${chunks.length}`);
  h('static const u16 SL_CH_V[] = {' + chunks.map(([v]) => v).join(',') + '};');
  h('static const u8 SL_CH_B[] = {' + chunks.map(([, o]) => o >> 13).join(',') + '};');
  h('static const u16 SL_CH_O[] = {' + chunks.map(([, o]) => o & 0x1FFF).join(',') + '};');
  h(`#define SL_T0 ${T0}`);
  h(`#define SL_POOL_END ${b.POOL_END}\n#define SL_WS0 ${b.WS0}\n#define SL_WS1 ${b.WS1}\n#define SL_TS0 ${b.TS0}\n#define SL_TS1 ${b.TS1}\n#define SL_TS_POP ${b.ONMAX}\n#define SL_TS_SH ${b.ONMAX + b.POPMAX}\n#define SL_SHMAX ${b.SHMAX}`);
  // palettes: BG 16 (the window's 15 by index), sprites 16
  const pw = Buffer.alloc(512); b.bgPal.forEach((p, i) => p.forEach((k, j) => pw.writeUInt16LE(k, i * 32 + (j + 1) * 2))); b.WP.pal.forEach((k, j) => { if (k >= 0) pw.writeUInt16LE(k, 15 * 32 + j * 2); });
  F('SL_BGPAL', blob.put(pw));
  const ps = Buffer.alloc(512); sp.SPP.forEach((p, i) => p.forEach((k, j) => ps.writeUInt16LE(k, i * 32 + (j + 1) * 2)));
  F('SL_SPPAL', blob.put(ps));
  h(`#define SL_I 0x${K('I').toString(16)}\n#define SL_SKY 0x${SKYK[0].toString(16)}\n#define SL_GROUND 0x${SKYK[1].toString(16)}\n#define SL_SKY_Y ${SKY_Y}\n#define SL_WHEEL_Y ${WHB.y0}`);
  // the animation: groups (start, period, patches), the intro's patches
  const ga = []; for (const g of a.G) { const body = [g.s0, ...u16(g.p), g.ps.length]; for (const [f, pt] of g.ps) body.push(...u16(f), ...pt); ga.push(Buffer.from(body)); }
  const gtab = []; ga.forEach((buf) => gtab.push(...ref3(blob.put(buf))));
  F('SL_GRP', blob.put(Buffer.from(gtab))); h(`#define SL_NGRP ${ga.length}`);
  F('SL_INTRO', blob.put(Buffer.concat([Buffer.from([a.I.length]), ...a.I.map(([t, pt]) => Buffer.concat([Buffer.from([t]), pt]))])));
  // the tickets' area: all off, the background alone (rect words TA_W × TA_H)
  const rectW = (list) => { const o = Buffer.alloc(list.length * 2); list.forEach((e, i) => o.writeUInt16LE(word(e), i * 2)); return o; };
  F('SL_TAOFF', blob.put(rectW(b.allOff))); F('SL_TABG', blob.put(rectW(b.taBg)));
  h(`#define TA_C0 ${TA.c0}\n#define TA_R0 ${TA.r0}\n#define TA_W ${TA.c1 - TA.c0}\n#define TA_H ${TA.r1 - TA.r0}`);
  // per ticket: its rows (r0, n), its own tiles (n, raw); its words' piece (one bank: the looks as changes, n then (cell
  // u8, word u16) in the cells' order: on against all off, punched / torn against on, the pop's shifts 4 … 1 against all off; a word
  // 0x0800 | k the set's tile k: k < SL_TS_POP its own, else the pop's), with the piece's offsets of on, hole, torn, pop
  // 4 … 1, the letters' masks (per cell 0 / 1, then 8 bytes each of those with any); the pop's tiles (packed) per shift
  const tkt = [];
  b.tkLook.forEach((o, s) => {
    const own = blob.put(Buffer.concat(o.own.map((px) => S.bgTile(px, b.TP))));
    const wv = (x) => x.e ? word(x.e) : x.own !== undefined ? 0x0800 | x.own : 0x0800 | (b.ONMAX + x.pop);
    const offW = b.allOff.slice((tkRows[sr(s)].r0 - TA.r0) * (TA.c1 - TA.c0), (tkRows[sr(s)].r1 - TA.r0) * (TA.c1 - TA.c0)).map(word);
    const lw = (list, base) => { const d = []; list.forEach((x, i) => { const v = wv(x); if (v !== base[i]) d.push(i, ...u16(v)); }); if (d.length / 3 > 255) throw new Error('look words'); return Buffer.from([d.length / 3, ...d]); };
    const onV = o.onW.map(wv);
    const parts = [lw(o.onW, offW), ...['hole', 'torn'].map((l) => lw(o[l].map((e, i) => e ? { e } : o.onW[i]), onV)), ...o.popW.map((p) => lw(p.w, offW))];
    const tm = [], td = []; for (let r = tkRows[sr(s)].r0; r < tkRows[sr(s)].r1; r++) for (let c = TA.c0; c < TA.c1; c++) { const q = cellPx(tk[s].text, c, r); if (blank(q)) tm.push(0); else { td.push(maskOf(q)); tm.push(td.length); } }
    if (td.length > 255) throw new Error('text cells');
    parts.push(Buffer.concat([Buffer.from(tm), ...td]));
    const offs = []; let at = 0; for (const p of parts) { offs.push(...u16(at)); at += p.length; }
    const piece = blob.put(Buffer.concat(parts));
    tkt.push(tkRows[sr(s)].r0, tkRows[sr(s)].r1 - tkRows[sr(s)].r0, o.own.length, ...ref3(own), ...ref3(piece), ...offs);
    o.popW.forEach((p) => tkt.push(...ref3(p.tiles.length ? blob.put(Buffer.concat(p.tiles.map((px) => S.bgTile(px, b.TP)))) : 0), p.tiles.length)); });   /* (raw: a block transfer, the pop's four frames each a new set) */
  F('SL_TK', blob.put(Buffer.from(tkt)));
  h(`#define SL_TK_SIZE 41   /* r0, n, own n, own (3), words (3), offsets: on, hole, torn, pop 4-1, text (16), pop 4-1 tiles (4 × 4) */`);
  h(`#define TK_X ${TX}\n#define TK_Y ${TY}\n#define TK_W ${TW}\n#define TK_H ${TH}\n#define TK_G ${TG}\n#define TK_STUB ${STUB}\n#define TK_7 ${b.TP.indexOf(K('7')) + 1}`);
  // the plate per mode and blink: its rect's words
  // the window per curtain state: its rect's words
  const wp = []; b.winCell.forEach((f) => { const ww = Buffer.alloc(f.length * 2); f.forEach((e, k) => ww.writeUInt16LE(word(e), k * 2)); wp.push(...ref3(blob.put(ww))); });
  F('SL_WIN', blob.put(Buffer.from(wp)));
  // per curtain state its cells not the open window's (a bit each, 17 bytes: the beam's cells there not lit)
  { const rest = b.winCell[b.winCell.length - 1], cov = Buffer.alloc(b.winCell.length * 17);
    b.winCell.forEach((f, st) => f.forEach((e, k) => { if (word(e) !== word(rest[k])) cov[st * 17 + (k >> 3)] |= 0x80 >> (k & 7); }));
    F('SL_WCOV', blob.put(cov)); }
  h(`#define WR_C0 ${WR.c0}\n#define WR_R0 ${WR.r0}\n#define WR_W ${WR.c1 - WR.c0}\n#define WR_H ${WR.r1 - WR.r0}\n#define WR_LIT ${LIT1 - WR.r0}\n#define SL_WSN ${WSN}`);
  F('SL_NOHINT', blob.put(patch(b.hintOff.map(([a2, e]) => [a2, word(e)]))));
  // the beam: per mode its aims' shapes (dy s8, n rows, per row: levels, then lo/hi s8 pairs)
  const bmt = []; b.bm.shapes.forEach((m) => m.forEach((sh) => { const body = [sh.dy & 255, sh.rows.length]; for (const r of sh.rows) body.push(r.length >> 1, ...r.map((v) => v & 255)); bmt.push(...ref3(blob.put(Buffer.from(body)))); }));
  F('SL_BEAM', blob.put(Buffer.from(bmt)));
  { let n = 0; X.BEAMS.forEach(([, , aims], m) => { h(`#define SL_BEAM${m} ${n}`); n += aims.length; }); }
  // the numbers: their places, the digits' dots (9 rows from the text's y: fg mask, shadow mask; bit 7 the text's x)
  const dg = []; for (const c of ['m', 'D']) for (let d = 0; d < 10; d++) { const [hx, x0, y0] = R.digits[c][d], p = SC.parse(hx); const rows = [];
    for (let y = 0; y < 9; y++) { let fg = 0, sh = 0; for (let x = 0; x < 8; x++) { const XX = x - (x0 - 40), YY = y - (y0 - 40); if (XX < 0 || YY < 0 || XX >= p.w || YY >= p.h) continue; const v = p.px[YY * p.w + XX]; if (!v) continue;
        if (S.keyHex(v) === K('1')) sh |= 0x80 >> x; else fg |= 0x80 >> x; } rows.push(fg, sh); }
    if (x0 < 40 || y0 < 40 || x0 + p.w > 48 || y0 + p.h > 49) throw new Error('digit box ' + [x0, y0, p.w, p.h]); dg.push(...rows.map((v) => v & 255)); }
  F('SL_DIG', blob.put(Buffer.from(dg)));
  // the numbers' cells per mode (EASY, NORMAL, ARCADE): BAT address, the plate's word there, the digits' colours' indices
  // in its palette (fg, shadow); BEST's first, then the continues'
  { const nb = []; let nB = 0, nC = 0;
    for (let m = 0; m < 3; m++) { const f = b.plateCell[m][0], one = (set, fg) => { let n = 0; [...set].sort((x, y) => x - y).forEach((i) => { const c = i % 40, r = (i / 40) | 0, e = f[(r - b.PR.r0) * (b.PR.c1 - b.PR.c0) + c - b.PR.c0], pl = b.bgPal[e.pal];
        const fi = pl.indexOf(K(fg)) + 1, si = pl.indexOf(K('1')) + 1; if (fi <= 0 || si <= 0) throw new Error('number colours');
        nb.push(...u16(r * 64 + c), ...u16(word(e)), fi, si); n++; }); return n; };
      nB = one(b.NUMB, 'm'); nC = one(b.NUMC, 'D'); }
    F('SL_NUMS', blob.put(Buffer.from(nb))); h(`#define NUM_NB ${nB}\n#define NUM_NC ${nC}`); }
  h(`#define NUM_BX ${R.num.best[0]}\n#define NUM_BY ${R.num.best[1]}\n#define NUM_CX ${R.num.cont[0]}\n#define NUM_CY ${R.num.cont[1]}\n#define PR_C0 ${b.PR.c0}\n#define PR_R0 ${b.PR.r0}\n#define PR_W ${b.PR.c1 - b.PR.c0}\n#define PR_H ${b.PR.r1 - b.PR.r0}`);
  // ---- the sprites ----
  // VRAM's cells: from the tiles' end (a multiple of 4: the wheel's 32 × 32), up to the tables at 0x7E00
  let top = 504; const place = (n) => { top -= n; return top; };
  const WNC = sp.wheel.n;   // (cells: 4 a sprite)
  top &= ~3; const W0 = place(WNC), W1 = place(WNC);   // (the wheel's two sets: wheel.c makes the next step in the one not shown)
  if (W0 & 3 || W1 & 3) throw new Error('the wheel\'s sets off 4');
  // (the clock: its box's 32 × 32 and 16 × 32, its number's 32 × 16, its bar's 32 × 16; the masks: 32 × 32 (4 cells:
  // the wheel's 12 sprites a set leave no room for a 32 × 64), the valance's 32 × 16. The valance's first, then the
  // clock 4-aligned: no cells lost to the alignments)
  const SC_VAL = place(2); top = (top - 10) & ~3; const SC_CLOCK = top; const SC_MASK = place(4), SC_STELLA = place(sp.most(['lumi', 'lumi_jump', 'lumi_cheer'])), SC_RIDE = place(sp.rideCells);
  const SC_COND = place(sp.condCells), SC_PUNCH = place(sp.most(['punch0', 'punch1'])), SC_STUB = place(sp.stubCells);
  if (process.env.SL_DBG) console.log({ W0, W1, SC_CLOCK, SC_MASK, SC_VAL, SC_STELLA, SC_RIDE, SC_COND, SC_PUNCH, SC_STUB, top });
  // the plate per mode and blink (8: the TUTORIAL's CLEARED!, its own tiles in the BAT's unseen columns 48-63: tile
  // 4k + 3, as the numbers' at the go): its rect's words
  if (b.clr.length > 32) throw new Error('CLEARED!\'s tiles over the unseen columns');
  const plw = (e) => e.k !== undefined ? (e.pal << 12) | (e.k * 4 + 3) : word(e);
  const pl = []; b.plateCell.flat().forEach((f) => {
    const pairs = f.map((e, k) => [(b.PR.r0 + ((k / (b.PR.c1 - b.PR.c0)) | 0)) * 64 + b.PR.c0 + k % (b.PR.c1 - b.PR.c0), plw(e)]); pl.push(...ref3(blob.put(patch(pairs)))); });
  F('SL_PLATE', blob.put(Buffer.from(pl)));
  F('SL_CLR', blob.put(Buffer.concat(b.clr.map((e) => S.bgTile(e.px, b.bgPal[e.pal])))));
  h(`#define CLR_N ${b.clr.length}`);
  // (the chosen ticket's words as its look has them, the sheen left out: a cache in VRAM after the tiles (tk.c))
  const TKC = b.TILE_END * 16, TKN = Math.max(...tkRows.map((r) => r.r1 - r.r0)) * (TA.c1 - TA.c0);
  h(`#define SL_TKC ${TKC}`);
  const cell0 = Math.ceil((TKC + TKN) / 64);
  if (top < cell0) throw new Error('VRAM: sprites ' + (504 - top) + ' cells into the tiles (' + cell0 + ')');
  h(Object.entries(sp.N).map(([k, v]) => `#define SPN_${k} ${v}`).join('\n'));
  h(`#define SC_W0 ${W0}\n#define SC_W1 ${W1}\n#define SC_WN ${WNC}\n#define SC_CLOCK ${SC_CLOCK}\n#define SC_MASK ${SC_MASK}\n#define SC_VAL ${SC_VAL}\n#define SC_STELLA ${SC_STELLA}\n#define SC_RIDE ${SC_RIDE}\n#define SC_COND ${SC_COND}\n#define SC_PUNCH ${SC_PUNCH}\n#define SC_STUB ${SC_STUB}`);
  b.st.sprCells = 504 - top; b.st.spare = top - cell0;
  h(`#define SL_WMASK 0x${WMASK.toString(16)}\n#define SL_WPAL ${sp.wheel.pal}\n#define SL_WHX ${WHX}\n#define SL_WHY ${WHY}\n#define SL_FP100 ${Math.round(X.FP * 100)}`);
  // the looks: per look n parts (dx s8, dy s8 from where it is drawn; palette), then their cells (packed: 64 words each)
  const lkt = [];
  sp.looks.forEach((e) => { const body = [e.parts.length]; e.parts.forEach((pp) => body.push((e.ox + pp.dx) & 255, (e.oy + pp.dy) & 255, sp.palOf(setOf(pp.px))));
    const cellsB = e.parts.map((pp) => S.sprCell(pp.px, sp.SPP[sp.palOf(setOf(pp.px))]));
    lkt.push(...ref3(blob.put(Buffer.concat([Buffer.from(body), e.parts.length ? LZ.pack(Buffer.concat(cellsB)) : Buffer.alloc(0)])))); });
  F('SL_LOOK', blob.put(Buffer.from(lkt)));
  sp.looks.forEach((e, i) => { if (e.def) h(`#define LK_${e.def} ${i}`); });
  h(`#define LK_LAMP0 ${sp.SP.lampBase[0]}\n#define LK_LAMP1 ${sp.SP.lampBase[1]}\n#define LK_LAMP2 ${sp.SP.lampBase[2]}\n#define LK_LAMP3 ${sp.SP.lampBase[3]}\n#define LK_CAP ${sp.SP.cap}\n#define LK_PUNCH ${sp.SP.punch}\n#define LK_PROMPT ${sp.SP.prompt}`);
  // the stub falling: per ticket and frame (gf 17-52) its look and its place
  const sbt = []; sp.SP.stubs.forEach((fr) => fr.forEach(([id, x, y]) => sbt.push(id & 255, id >> 8, ...u16(x), y & 255)));
  F('SL_STUB', blob.put(Buffer.from(sbt)));
  // the masks (behind the background: a full cell; the valance's)
  F('SL_MASK', blob.put(Buffer.concat([S.sprCell(new Int16Array(256).fill(sp.SPP[0][0]), sp.SPP[0]), S.sprCell(sp.valance, sp.SPP[0])])));
  h(`#define SL_VAL_X ${VX}\n#define SL_VAL_Y ${VY}\n#define VW_X ${VX}\n#define VW_Y ${VY}\n#define VW_W ${VW}\n#define VW_H ${VH}`);
  // the clock: its box per colour (6 cells), its numbers 0-20 (16 rows of fg, shadow masks: 32 bits each), its bar
  F('SL_CKBOX', blob.put(Buffer.concat(sp.box.map((bx) => { const px = new Int16Array(48 * 32).fill(-1); for (let y = 0; y < bx.h; y++) for (let x = 0; x < bx.w; x++) px[y * 48 + x] = bx.px[y * bx.w + x]; return S.sprCell(px, sp.SPP[sp.ckPal], 48, 32); }))));
  const ckn = []; sp.nums.forEach((list, ci) => list.forEach((n) => { for (let y = 0; y < 16; y++) { let fg = 0, sh = 0; for (let x = 0; x < n.w; x++) { const v = y < n.h ? n.px[y * n.w + x] : -1; if (v < 0) continue; const bit = 2 ** (31 - (n.x - sp.NX + x)); if (v === K('1')) sh += bit; else fg += bit; }
      for (const v of [fg, sh]) ckn.push(v >>> 24, (v >>> 16) & 255, (v >>> 8) & 255, v & 255); } }));
  F('SL_CKNUM', blob.put(Buffer.from(ckn.slice(0, ckn.length / 2))));   // (one colour's masks: the other's are the same)
  const ci = (k) => sp.SPP[sp.ckPal].indexOf(k) + 1;
  h(`#define CK_PAL ${sp.ckPal}\n#define CK_M ${ci(K('m'))}\n#define CK_P ${ci(K('p'))}\n#define CK_1 ${ci(K('1'))}\n#define CK_N ${ci(K('n'))}\n#define CK_Q ${ci(K('q'))}\n#define CK_X ${sp.box[0].x}\n#define CK_Y ${sp.box[0].y}\n#define CK_NX ${sp.NX}\n#define CK_NY ${sp.NY}\n#define CK_BX ${sp.bar[0].x}\n#define CK_BY ${sp.bar[0].y}\n#define CK_BW ${sp.bar[0].w}`);
  // the sheen's band per frame of its sweep (round(ph), or −128: none), the box whole and torn
  const sht = []; for (const w of SH_W) for (let t = 0; t < SH_PER; t++) { const P = sheenPh(w, t); sht.push(...u16(P === null ? 0x8000 : P & 0xFFFF)); }
  F('SL_SHEEN', blob.put(Buffer.from(sht)));
  h(`#define SH_PER ${SH_PER}\n#define SH_WD ${SH_WD}\n#define SH_H ${SH_H}\n#define SH_W0 ${SH_W[0]}\n#define SH_W1 ${SH_W[1]}`);
  b.st.rom = blob.b.length;
  return { b, sp, st: b.st };
}
module.exports = { emit, Blob, build, sprites };
if (require.main === module) {
  const blob = new Blob(); blob.put(Buffer.alloc(16));
  const E = emit(blob); const b = E.b;
  fs.writeFileSync(path.join(B, 'select.h'), b.HD.join('\n') + '\n'); fs.writeFileSync(path.join(B, 'select.bin'), blob.b);
  fs.writeFileSync(path.join(B, 'selk.s'), `; (tools/select.js: the tickets' '7' colour's planes, for selecta.s sl_shtile)\n.set TK7, ${b.TP.indexOf(K('7')) + 1}\n.set WSN, ${WSN}\n.set BWW, ${(WR.c1 - WR.c0) * 8}\n.set WR_R0, ${WR.r0}\n.set WR_C0, ${WR.c0}\n.set WR_W, ${WR.c1 - WR.c0}\n.set TS_POP, ${b.ONMAX}\n.set TKC, ${b.TILE_END * 16}\n.set SHMAX, ${b.SHMAX}\n.set TAC0, ${TA.c0}\n.set TAW, ${TA.c1 - TA.c0}\n`);
  console.log('select.bin', blob.b.length, 'bytes', Math.ceil(blob.b.length / 8192), 'banks');
  console.log('window set', WSN, 'sheen', b.SHMAX); console.log(JSON.stringify(b.st), 'PR', JSON.stringify(b.PR), 'beam gaps', BEAMGAP, 'sprite palettes', E.sp.SPP.length, 'looks', E.sp.looks.length);
}
