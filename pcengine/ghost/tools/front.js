// GHOST TRAIN (PC Engine): the screens outside the game, from their captures (tools/extract-front.js → build/front/*.bin)
// → build/front.bin (whole banks in a page of the card, tools/packall.py: FRONT_PAGE, FRONT_BANK) and build/front.h.
// Played by src/front.c. claude/pce-ghost-spec.md §8.
//
// The title (game.js drawAttract 'title', 320 × 240 as the browser's; BAT 128 × 32):
//   lines   0-149  the still picture (BAT rows 0-18, cols 0-39): the sky (from line 98 its colour is the backdrop, VCE
//                  colour 0, so the wheel's sprites behind the background show on it), the logo, the texts;
//   lines 150-199  the park's strip (B.mid), 640 dots round, at x ⌊0.3 t + ½⌋ (the browser's drawImage at a fraction):
//                  BAT rows 19-25 hold its lines 144-207 at y + 8, all 128 columns (x 0-1023 of it, so any scroll's 320
//                  dots are in one piece);
//   lines 200-215  the strip with the little track over it (a 256-dot pattern at ⌊1.6 t⌋: page.js GhostQ) and the black
//                  under it, made by the ROM each frame (fronta.s tcomp) into one of two buffers of 41 × 2 tiles (BAT rows
//                  26-27 / 28-29, cols 40-80, BG palette 15), shown at the strip's scroll mod 8;
//   lines 216-239  the still picture (rows 27-29, cols 0-39).
//   Sprites: the three sheets and Stella in her cart in front (with holes where the texts are over them); the strip's
//   flags and lamps above line 150 (behind the texts down to line 146, in front of the sky's dither below); the ferris
//   wheel behind the background (32 steps of its spokes' turn, 377 / 32 frames each), drawn by the ROM (src/wheel.c,
//   tools/wheel.js) a part a frame into the set not shown.
'use strict';
const fs = require('fs'), path = require('path'), v8 = require('v8');
const SC = require('./scenecap'), S = require('./scenes'), LZ = require('./lzw'), WHL = require('./wheel');
const B = path.join(__dirname, '../build');
const W = 320, H = 240;
const load = (n) => v8.deserialize(fs.readFileSync(path.join(B, 'front', n + '.bin')));
const keyRGB = (r, g, b) => S.keyHex(r.toString(16).padStart(2, '0') + g.toString(16).padStart(2, '0') + b.toString(16).padStart(2, '0'));

// a whole picture (scenecap hex of a canvas) → { w, h, px keys }
function picOf(hex) { const p = SC.parse(hex); return { w: p.w, h: p.h, px: Int16Array.from(p.px, (h) => h ? S.keyHex(h) : -1) }; }
// a 'bg' group's frame t as a 320 × 240 picture of keys (−1 clear)
function bgFrame(cap, P, name, t) {
  const g = cap.groups[name], out = new Int16Array(W * H).fill(-1); if (!g || g.empty) return out;
  g.frames[t].forEach((id, k) => { if (id < 0) return; const x0 = g.x + (k % g.cols) * 8, y0 = g.y + ((k / g.cols) | 0) * 8, px = P.t8(id);
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const X = x0 + x, Y = y0 + y; if (X < 0 || Y < 0 || X >= W || Y >= H) continue; const v = px[y * 8 + x]; if (v >= 0) out[Y * W + X] = v; } });
  return out;
}
const over = (dst, src) => { for (let i = 0; i < dst.length; i++) if (src[i] >= 0) dst[i] = src[i]; return dst; };
const setOf = (px) => new Set([...px].filter((v) => v >= 0));
const tileAt = (img, w, c, r) => { const px = new Int16Array(64); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) px[y * 8 + x] = img[(r * 8 + y) * w + c * 8 + x]; return px; };
const blank = (px) => px.every((v) => v < 0);

// ---- the card's data: pieces in banks (never across one); an offset's bank is from FRONT_BANK ----
class Blob {
  constructor() { this.b = Buffer.alloc(0); }
  put(buf, align) { let o = this.b.length; if (buf.length > 8192) throw new Error('piece over a bank');
    if (align || (o >> 13) !== ((o + buf.length - 1) >> 13)) o = (o + 8191) & ~8191;
    this.b = Buffer.concat([this.b, Buffer.alloc(o - this.b.length), buf]); return o; }
}

function pals(sets, n) { return S.solvePals(sets, n, false); }
function palOf(pl, set) { const i = pl.findIndex((p) => [...set].every((k) => p.includes(k))); if (i < 0) throw new Error('no palette'); return i; }
const palWords = (pl, n) => { const b = Buffer.alloc(n * 32); pl.forEach((p, i) => p.forEach((k, j) => b.writeUInt16LE(k, i * 32 + (j + 1) * 2))); return b; };

// a capture's colours, by how many pixels have each (its unique pictures, the strip and the sky whole)
function colours(cap) {
  const n = new Map(), add = (hex) => { for (const h of SC.parse(hex).px) if (h) n.set(h, (n.get(h) || 0) + 1); };
  [...cap.tiles8.map((t) => '8x8:' + t), ...cap.cells16.map((t) => '16x16:' + t), ...cap.imgs].forEach(add);
  for (const v of Object.values(cap.calc || {})) if (typeof v === 'string' && /^\d+x\d+:/.test(v)) add(v);
  return n;
}
function title(blob) {
  const cap = load('title');
  S.forceKeys(colours(cap));
  const P = S.pics(cap), T = cap.groups.sky.frames.length;
  const BD = (y) => y < 150 ? keyRGB(36, 22, 64) : y < 210 ? keyRGB(74, 42, 110) : keyRGB(0, 0, 0);
  const sky = bgFrame(cap, P, 'sky', 0), black = bgFrame(cap, P, 'black', 0);
  const overL = ['logo', 'hi', 'copy', 'coin'].map((n) => bgFrame(cap, P, n, 0));
  const pushOn = bgFrame(cap, P, 'push', 0), pushOff = bgFrame(cap, P, 'push', 32);
  for (let t = 0; t < T; t++) { const on = ((t >> 5) & 1) === 0, ref = on ? cap.groups.push.frames[0] : cap.groups.push.frames[32]; if (cap.groups.push.frames[t].join() !== ref.join()) throw new Error('PUSH: blinks otherwise at ' + t); }
  const mid = picOf(cap.calc.mid);   // 640 × 240, drawn at y 40
  for (let t = 0; t < T; t++) if (cap.calc.s[t] !== ((3 * t + 4) / 10 | 0) % 640) throw new Error('the strip at ' + t);
  const MID = (x, y) => { const v = mid.px[(y - 40) * 640 + (((x % 640) + 640) % 640)]; return v === BD(y) ? -1 : v; };
  // ---- the wheel: its step k (0-31) of frame t, each step's picture ----
  const FP = 600 * Math.PI * 2 / 10 / 32, step = (t) => ((Math.round(t / FP) % 32) + 32) % 32;
  const wheel = new Map();
  cap.groups.ferris.frames.forEach((f, t) => { const [, im, x, y] = f[0]; const k = step(t), o = wheel.get(k); if (o && (o.im !== im || o.x !== x || o.y !== y)) throw new Error('wheel step ' + k + ' differs'); wheel.set(k, { im, x, y, I: P.img(im) }); });
  if (wheel.size !== 32) throw new Error('wheel steps ' + wheel.size);
  // (check: the browser's wheel at each step is wheel.js's picture (hub 60, 150))
  { const WP0 = WHL.wheelParts(), KC = [0, S.keyPal('2'), S.keyPal('1'), S.keyPal('3')];
    for (const [k, w] of wheel) { const pic = WHL.wheelPic(WP0, k); let bad = 0;
      for (let y = 0; y < w.I.h; y++) for (let x = 0; x < w.I.w; x++) { const c = pic.get((w.x + x - 60) + ',' + (w.y + y - 150)); if ((c ? KC[c] : -1) !== w.I.px[y * w.I.w + x]) bad++; }
      for (const [p] of pic) { const [x, y] = p.split(',').map(Number), X = x + 60 - w.x, Y = y + 150 - w.y; if (X < 0 || Y < 0 || X >= w.I.w || Y >= w.I.h) bad++; }
      if (bad) throw new Error('the title\'s wheel at step ' + k + ': ' + bad + ' dots not wheel.js\'s'); } }
  // (the wheel: wheel.c draws it behind the background (16 sprites of 32 × 32 round its hub); the background clear where
  //  the sky is its line's backdrop; under the wheel a line of the sky's dots (two bands' meeting) clear too (its
  //  backdrop shows: the band above's), the black under 214 kept (it hides the legs))
  const HX = 60, HY = 150, inWheel = (x, y) => x >= HX + WHL.WGX && x < HX + WHL.WGX + 128 && y >= HY + WHL.WGY && y < HY + WHL.WGY + 128;
  const dotted = (y) => { let n = 0; for (let x = 0; x < 64; x++) if (sky[y * W + x] !== sky[y * W + x + 1]) n++; return n > 40; };
  const still = new Int16Array(W * H).fill(-1);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; let v = sky[i]; if (black[i] >= 0) v = black[i];
    if (v === BD(y) && !(y >= 214 && inWheel(x, y))) v = -1;
    if (v >= 0 && black[i] < 0 && y < 200 && inWheel(x, y) && dotted(y) && y > 98) v = -1;
    still[i] = v; }
  const overAll = new Int16Array(W * H).fill(-1); for (const L of overL) over(overAll, L); over(overAll, pushOn); over(overAll, pushOff);
  for (const L of overL) over(still, L);
  const stillOn = over(Int16Array.from(still), pushOn), stillOff = over(Int16Array.from(still), pushOff);
  // ---- BG tiles: the still rows, the strip's rows 19-25 (its lines 144-207, those up to 149 clear) ----
  const tiles = new Map(), tl = []; const tileOf = (px) => { const k = px.join(','); let e = tiles.get(k); if (!e) { e = { id: tl.length, px }; tiles.set(k, e); tl.push(e); } return e; };
  const bat = new Uint16Array(128 * 32); const cellAt = new Array(128 * 32).fill(null);
  const STILL_ROWS = [...Array(19).keys(), 27, 28, 29];
  // the high scores' digits (NORMAL's from x 105, ARCADE's from 225, lines 138-146 with the shadow: columns 13-19, 28-34,
  // the last's the sixth's shadow): the ROM's (rec2.c hi_digits, from the records), 28 tiles of their own (a column's row
  // 17 then 18), nothing else in their cells
  const HIC = [13, 14, 15, 16, 17, 18, 19, 28, 29, 30, 31, 32, 33, 34], HIX = S.keyPal('x'), HIS = S.keyPal('0'), hiT = [];
  { const hiL = overL[1];
    for (const c of HIC) for (const r of [17, 18]) { const px = tileAt(stillOn, W, c, r), h = tileAt(hiL, W, c, r);
      for (let i = 0; i < 64; i++) { const Y = r * 8 + (i >> 3); if (Y >= 138 && Y <= 146 && (px[i] !== (h[i] >= 0 ? h[i] : -1) || (px[i] >= 0 && px[i] !== HIX && px[i] !== HIS))) throw new Error('the high score\'s cell ' + c + ',' + r + ': not the text alone'); }
      const e = { id: tl.length, px, hi: true }; tl.push(e); hiT.push(e); cellAt[r * 128 + c] = e; }
    if (process.env.HI_DBG) console.log('hi tiles from', hiT[0].id); }
  const hiSet = new Set([HIX, HIS]); for (const e of hiT) for (const k of setOf(e.px)) hiSet.add(k);
  if (hiSet.size > 15) throw new Error('the high score\'s cells: colours ' + hiSet.size);
  for (const r of STILL_ROWS) for (let c = 0; c < 40; c++) { if (cellAt[r * 128 + c]) continue; const px = tileAt(stillOn, W, c, r); if (!blank(px)) cellAt[r * 128 + c] = tileOf(px); }
  // (the blinking text's cells: PUSH RUN BUTTON, its columns where on and off differ)
  const pushRow = 15, pushCs = []; for (let c = 0; c < 40; c++) if (tileAt(stillOn, W, c, pushRow).join() !== tileAt(stillOff, W, c, pushRow).join()) pushCs.push(c);
  if (!pushCs.length) throw new Error('PUSH: no blinking cells on row ' + pushRow);
  const pushC0 = pushCs[0], pushN = pushCs[pushCs.length - 1] - pushC0 + 1, pushOffT = [];
  for (let c = pushC0; c < pushC0 + pushN; c++) { const px = tileAt(stillOff, W, c, pushRow); pushOffT.push(blank(px) ? null : tileOf(px)); }
  for (let r = 0; r < 30; r++) for (let c = 0; c < 40; c++) if (r !== pushRow || c < pushC0 || c >= pushC0 + pushN) { if (tileAt(stillOn, W, c, r).join() !== tileAt(stillOff, W, c, r).join()) throw new Error('PUSH elsewhere'); }
  for (let r = 0; r < 7; r++) for (let c = 0; c < 128; c++) { const px = new Int16Array(64);
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const Y = 144 + r * 8 + y; px[y * 8 + x] = Y < 150 ? -1 : MID(c * 8 + x, Y); }
    if (!blank(px)) cellAt[(19 + r) * 128 + c] = tileOf(px); }
  // palettes: the composite's (15) holds the track's 4 colours at 1-4, then the strip's
  const trk = bgFrame(cap, P, 'track', 0); const tc = [...setOf(trk)];
  const comp = new Set(); for (let y = 200; y < 216; y++) for (let x = 0; x < 640; x++) { const v = y >= 214 ? -1 : MID(x, y); if (v >= 0) comp.add(v); }
  const CP = [...tc, ...[...comp].filter((k) => !tc.includes(k))]; if (CP.length > 15 || tc.length > 4) throw new Error('composite colours ' + CP.length);
  if (process.env.FR_DBG) tl.forEach((e) => { const n = setOf(e.px).size; if (n > 12) { const k = [...cellAt.entries()].find(([, v]) => v === e); console.log('tile', e.id, n, 'colours at', k && [k[0] % 128, k[0] >> 7]); } });
  const bgPal = pals(tl.map((e) => e.hi ? hiSet : setOf(e.px)), 15); while (bgPal.length < 15) bgPal.push([]); bgPal.push(CP);
  const bgPalOf = tl.map((e) => palOf(bgPal.slice(0, 15), e.hi ? hiSet : setOf(e.px)));
  const hiPal = bgPal[bgPalOf[hiT[0].id]], hiCX = hiPal.indexOf(HIX) + 1, hiCS = hiPal.indexOf(HIS) + 1;
  const T0 = 257;   // the first BG tile (256: an empty one, for the empty cells: tile 0 is the BAT's own words in 128 × 32)
  for (let i = 0; i < 128 * 32; i++) { const e = cellAt[i]; bat[i] = e ? (bgPalOf[e.id] << 12) | (T0 + e.id) : T0 - 1; }
  const tilesBuf = Buffer.concat([Buffer.alloc(32), ...tl.map((e) => S.bgTile(e.px, bgPal[bgPalOf[e.id]]))]);
  // the composite buffers: tiles after the still ones; BAT rows 26-29, cols 40-80
  const CB = T0 + tl.length;
  for (let b = 0; b < 2; b++) for (let r = 0; r < 2; r++) for (let c = 0; c < 41; c++) bat[(26 + b * 2 + r) * 128 + 40 + c] = (15 << 12) | (CB + b * 82 + r * 41 + c);
  // the strip's composite tiles (lines 200-215, 80 columns, the two rows one after the other: 32 bytes each)
  const sc = []; for (let r = 0; r < 2; r++) for (let c = 0; c < 80; c++) { const px = new Int16Array(64); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const Y = 200 + r * 8 + y; px[y * 8 + x] = Y >= 214 ? -1 : MID(c * 8 + x, Y); } sc.push(S.bgTile(px, CP)); }
  // (then a byte a tile: whether the strip has anything there; where not, the track's tile alone)
  const scFlag = Buffer.alloc(160); for (let r = 0; r < 2; r++) for (let c = 0; c < 80; c++) for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const Y = 200 + r * 8 + y; if (Y < 214 && MID(c * 8 + x, Y) >= 0) scFlag[r * 80 + c] = 1; }
  const scBuf = Buffer.concat([...sc, scFlag]);
  if (process.env.SCDBG) { const nb = []; for (let r = 0; r < 2; r++) { let row = ""; for (let c = 0; c < 80; c++) { let n = 0; for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const Y = 200 + r * 8 + y; if (Y < 214 && MID(c * 8 + x, Y) >= 0) n++; } row += n ? (n > 9 ? "#" : n) : "."; } console.log(row); } }
  // the track's tiles: 8 shifts × 2 rows × 32 columns (32 bytes: planes 0/1, then plane 2 with its row's mask in plane
  // 3's place); the pattern of frame 0 (q = 0, 256 dots round): tile c of shift f shows x 8c + f ..
  const TP = (x, y) => trk[y * W + (((x % 256) + 256) % 256)];
  if (process.env.SCDBG) for (let y = 200; y < 216; y++) { let n = 0; for (let x = 0; x < 256; x++) if (TP(x, y) >= 0) n++; console.log("track line", y, n); }
  for (let y = 200; y < 216; y++) for (let x = 0; x < 64; x++) if (TP(x, y) !== trk[y * W + x + 256]) throw new Error('the track is not 256 round');
  const tkBufs = [];
  for (let f = 0; f < 8; f++) { const parts = [];
    for (let r = 0; r < 2; r++) for (let c = 0; c < 32; c++) { const px = new Int16Array(64); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) px[y * 8 + x] = TP(c * 8 + x + f, 200 + r * 8 + y);
      const t = S.bgTile(px, CP); for (let y = 0; y < 8; y++) { if (t[17 + y * 2]) throw new Error('track plane 3'); t[17 + y * 2] = ~(t[y * 2] | t[y * 2 + 1] | t[16 + y * 2]) & 255; } parts.push(t); }
    tkBufs.push(Buffer.concat(parts)); }
  // (the track's frames are those of frame 0 at ⌊1.6 t⌋)
  for (let t = 0; t < T; t += 7) { const q = (8 * t / 5 | 0) & 255, f = bgFrame(cap, P, 'track', t);
    for (let y = 200; y < 216; y++) for (let x = 0; x < W; x++) if (f[y * W + x] !== TP(x + q, y)) throw new Error('track frame ' + t); }
  // ---- sprites ----
  // the strip's flags (lines 140-149): an object per run of columns; its upper sprite (lines 140-146, behind) and lower
  const fcols = []; for (let x = 0; x < 640; x++) { let any = false; for (let y = 140; y < 150; y++) if (MID(x, y) >= 0) any = true; if (any) fcols.push(x); }
  const fobj = []; for (const x of fcols) { const o = fobj[fobj.length - 1]; if (o && x - o[1] <= 8) o[1] = x; else fobj.push([x, x]); }
  const flags = fobj.map(([a, b]) => { if (b - a >= 16) throw new Error('a flag over 16 dots'); const up = new Int16Array(256).fill(-1), lo = new Int16Array(256).fill(-1);
    for (let y = 140; y < 150; y++) for (let x = 0; x < 16; x++) { if (a + x > b) continue; const v = MID(a + x, y); if (v < 0) continue; if (y < 147) up[(y - 131) * 16 + x] = v; else lo[(y - 147) * 16 + x] = v; }
    return { x: a, up, lo }; });
  // Stella and the sheets, frame by frame: front sprites with holes where the texts over them are
  const inst = (name, t) => cap.groups[name].frames[t].map(([, im, x, y]) => { const I = P.img(im); const px = Int16Array.from(I.px);
    for (let yy = 0; yy < I.h; yy++) for (let xx = 0; xx < I.w; xx++) { const X = x + xx, Y = y + yy; if (X >= 0 && Y >= 0 && X < W && Y < H && overAll[Y * W + X] >= 0) px[yy * I.w + xx] = -1; }
    return { x, y, w: I.w, h: I.h, px }; });
  // a look: its 16 × 16 cells (each its own palette), deduped by pixels
  const looks = new Map(), ll = [], cmap = new Map(), cl = [];
  const cellOf = (px) => { const k = px.join(','); let e = cmap.get(k); if (!e) { e = { id: cl.length, px }; cmap.set(k, e); cl.push(e); } return e; };
  const lookOf = (o) => { const k = o.w + 'x' + o.h + ':' + o.px.join(','); let e = looks.get(k); if (e) return e;
    const parts = []; for (let cy = 0; cy < o.h; cy += 16) for (let cx = 0; cx < o.w; cx += 16) { const px = new Int16Array(256).fill(-1);
      for (let y = 0; y < 16 && cy + y < o.h; y++) for (let x = 0; x < 16 && cx + x < o.w; x++) px[y * 16 + x] = o.px[(cy + y) * o.w + cx + x];
      if (!blank(px)) parts.push({ dx: cx, dy: cy, cell: cellOf(px) }); }
    e = { id: ll.length, parts }; looks.set(k, e); ll.push(e); return e; };
  const frames = [];
  for (let t = 0; t < T; t++) { const st = inst('stella', t), sh = inst('sheet', t);
    if (st.length !== 1 || sh.length !== 3) throw new Error('frame ' + t + ': ' + st.length + ' ' + sh.length);
    frames.push([...sh.slice().reverse(), ...st].map((o) => ({ x: o.x, y: o.y, look: lookOf(o) }))); }
  // sprite palettes: the wheel's, the cells', the flags'
  const wcol = [S.keyPal('2'), S.keyPal('1'), S.keyPal('3')], wset = new Set(wcol);
  const spSets = [wset, ...cl.map((e) => setOf(e.px)), ...flags.map((f) => new Set([...setOf(f.up), ...setOf(f.lo)]))].filter((s) => s.size);
  const spPal = pals(spSets, 16);
  // (the wheel's palette: its colours at 1, 2, 3, the ROM draws index 1 and 2)
  let wpi = spPal.findIndex((p) => p[0] === wcol[0] && p[1] === wcol[1] && p[2] === wcol[2]);
  if (wpi < 0) { wpi = spPal.findIndex((p) => wcol.every((k) => p.includes(k))); spPal[wpi] = [...wcol, ...spPal[wpi].filter((k) => !wcol.includes(k))]; }
  // the wheel's sprites that can show: where the background is clear (the composite strip's lines: where the strip is not)
  const clearAt = (X, Y) => { if (X < 0 || X >= W || Y < 0 || Y >= H) return false; if (Y >= 200 && Y < 214) return MID(X, Y) < 0; return (Y < 214 ? stillOn : stillOn)[Y * W + X] < 0; };
  const WP = WHL.wheelParts(), wmask = WHL.wheelMask(WP, (x, y) => clearAt(HX + x, HY + y)); let wn = 0; for (let b = 0; b < 16; b++) if (wmask & (1 << b)) wn++;
  // ---- the VRAM's sprite cells (64 words each), from 504 down (SATB at 0x7E00, 0x7F00) ----
  let top = 504;
  const place = (n) => { top -= n; return top; };
  const cellAt2 = cl.map(() => place(1));
  const flagCell = flags.map(() => place(2));
  const runStart = top;
  top &= ~3; const W0 = place(4 * wn), W1 = place(4 * wn);
  if (top * 4 < CB + 164) throw new Error('VRAM: the sprites into the BG tiles: ' + JSON.stringify({ top, CB, cells: cl.length, looks: ll.length, tiles: tl.length, wn }));
  // the still cells (looks, flags) in one run: unpacked at the start
  const run = Buffer.alloc((504 - runStart) * 128);
  cl.forEach((e, i) => { S.sprCell(e.px, spPal[palOf(spPal, setOf(e.px))]).copy(run, (cellAt2[i] - runStart) * 128); });
  flags.forEach((f, i) => { const p = spPal[palOf(spPal, new Set([...setOf(f.up), ...setOf(f.lo)]))]; S.sprCell(f.up, p).copy(run, (flagCell[i] - runStart) * 128); S.sprCell(f.lo, p).copy(run, (flagCell[i] + 1 - runStart) * 128); });
  // ---- the frames' sprites: 4 a frame (x s16, y, look), front first ----
  const fr = Buffer.alloc(T * 16);
  frames.forEach((f, t) => f.forEach((o, i) => { fr.writeInt16LE(o.x, t * 16 + i * 4); fr[t * 16 + i * 4 + 2] = o.y; fr[t * 16 + i * 4 + 3] = o.look.id; }));
  // looks: a table of offsets (u16 each) into their cells' lists: n, then n × (dx, dy, the SAT's pattern word, palette)
  const lkl = []; const lko = Buffer.alloc(ll.length * 2); let lkn = ll.length * 2;
  ll.forEach((e, i) => { lko.writeUInt16LE(lkn, i * 2); const b = Buffer.alloc(1 + e.parts.length * 5); b[0] = e.parts.length;
    e.parts.forEach((p, j) => { b[1 + j * 5] = p.dx; b[2 + j * 5] = p.dy; b.writeUInt16LE(cellAt2[p.cell.id] * 2, 3 + j * 5); b[5 + j * 5] = palOf(spPal, setOf(p.cell.px)); }); lkl.push(b); lkn += b.length; });
  const lk = Buffer.concat([lko, ...lkl]);
  // ---- the blob ----
  const pk = (buf) => { const out = []; for (let o = 0; o < buf.length; o += 8192) out.push(LZ.pack(buf.slice(o, o + 8192))); return out; };
  const chunks = [];   // [vram word, packed]
  pk(Buffer.from(bat.buffer)).forEach((p, i) => chunks.push([i * 4096, p]));
  pk(tilesBuf).forEach((p, i) => chunks.push([(T0 - 1) * 16 + i * 4096, p]));
  pk(run).forEach((p, i) => chunks.push([runStart * 64 + i * 4096, p]));
  for (const [, p] of chunks) if (p.length > 8192) throw new Error('a packed chunk over a bank');
  const HD = {};
  HD.chunks = chunks.map(([v, p]) => [v, blob.put(p)]);
  HD.bgpal = blob.put(palWords(bgPal, 16)); HD.sppal = blob.put(palWords(spPal, 16));
  HD.sc = blob.put(scBuf, true); HD.tk = [blob.put(Buffer.concat(tkBufs.slice(0, 4))), blob.put(Buffer.concat(tkBufs.slice(4)))];
  HD.fr = []; for (let o = 0; o < fr.length; o += 8192) HD.fr.push(blob.put(fr.slice(o, o + 8192)));
  HD.lk = blob.put(lk);
  // the push's BAT words (on, off)
  const push = Buffer.alloc(pushN * 4); for (let i = 0; i < pushN; i++) { push.writeUInt16LE(bat[pushRow * 128 + pushC0 + i], i * 2); const e = pushOffT[i]; push.writeUInt16LE(e ? (bgPalOf[e.id] << 12) | (T0 + e.id) : T0 - 1, pushN * 2 + i * 2); }
  HD.push = blob.put(push);
  // the flags: their x on the strip, the SAT's pattern word | palette << 12
  const flg = Buffer.alloc(flags.length * 4); flags.forEach((f, i) => { flg.writeUInt16LE(f.x, i * 4); flg.writeUInt16LE(flagCell[i] * 2 | (palOf(spPal, new Set([...setOf(f.up), ...setOf(f.lo)])) << 12), i * 4 + 2); });
  HD.flags = blob.put(flg);
  const st = { bd0: BD(0), bd1: BD(150), T, tiles: tl.length, CB, top, W0, W1, wmask, wn, looks: ll.length, cells: cl.length, flags: flags.length, bgpal: bgPal.length, sppal: spPal.length, wpi, hiT: T0 + hiT[0].id, hiCX, hiCS,
    chunkBytes: chunks.reduce((a, [, p]) => a + p.length, 0) };
  console.log('title', JSON.stringify(st));
  return { H: HD, st, pushRow, pushC0, pushN, steps: Array.from({ length: T }, (_, t) => step(t)) };
}

// ---- a movie: a screen of the browser's played back as it was captured (CAST, BEST 10's back …) ----
// The 'bg' groups (in order) make each frame's 40 × 30 cells (the backdrop black clear); every cell's tile, deduped over
// all frames, is in VRAM from the start (tile 129 on, 128 empty: the BAT 64 × 32 is tiles 0-127); a frame is the BAT
// words that change. The 'obj' groups are sprites: a frame's instances (x, y, look), front first (the last drawn); the
// looks' 16 × 16 cells each with its own palette, holes where a later 'bg' group draws over them.
// canvas: [c0, r0, c1, r1] cells left to the ROM (BAT words MV_CANVAS + (r − r0) × (c1 − c0) + c − c0 from tile TC),
// their 'bg' left out (what is under: in calc). The stream per frame: n (0xFF: on in the next piece), n × (BAT word u16,
// entry u16), then m, m × (x s16, y u8, look u8).
const MT0 = 129;
function movie(blob, name, order, opt = {}) {
  const cap = load(name);
  S.forceKeys(colours(cap));
  const P = S.pics(cap), T = cap.T, K0 = keyRGB(0, 0, 0);
  const isObj = (n) => cap.groups[n].kind === 'obj';
  const cv = opt.canvas, inCv = (c, r) => cv && c >= cv[0] && c < cv[2] && r >= cv[1] && r < cv[3];
  // the cells: per frame, per cell the layers' tile ids → a composite tile
  const comp = new Map(), tl = [], tmap = new Map();
  const tileOf = (px) => { const k = px.join(','); let e = tmap.get(k); if (!e) { e = { id: tl.length, px }; tmap.set(k, e); tl.push(e); } return e; };
  const layers = order.filter((n) => !isObj(n)).map((n) => cap.groups[n]);
  const frames = [];
  for (let t = 0; t < T; t++) { const cells = new Array(40 * 30).fill(null);
    const at = new Array(40 * 30).fill(''); layers.forEach((g, li) => { if (g.empty || !g.frames[t]) return; g.frames[t].forEach((id, k) => { if (id < 0) return; const c = (g.x >> 3) + (k % g.cols), r = (g.y >> 3) + ((k / g.cols) | 0); if (c < 0 || r < 0 || c >= 40 || r >= 30) return; at[r * 40 + c] += li + ':' + id + ';'; }); });
    for (let i = 0; i < 1200; i++) { if (!at[i] || inCv(i % 40, (i / 40) | 0)) continue; let e = comp.get(at[i]);
      if (e === undefined) { const px = new Int16Array(64).fill(-1); for (const part of at[i].split(';')) { if (!part) continue; const [li, id] = part.split(':').map(Number); const q = P.t8(id); for (let j = 0; j < 64; j++) if (q[j] >= 0) px[j] = q[j] === K0 ? -1 : q[j]; }
        e = px.every((v) => v < 0) ? null : tileOf(px); comp.set(at[i], e); }
      cells[i] = e; }
    frames.push(cells); }
  if (process.env.MVDBG) console.log(name, "frame0 cells", frames[0].filter(Boolean).length, "frame400", frames[400].filter(Boolean).length);
  // the sprites: instances per frame, with holes where a 'bg' group drawn after them is
  const later = (n) => { const i = order.indexOf(n); return order.slice(i + 1).filter((m) => !isObj(m)); };
  const lookMap = new Map(), ll = [], cmap = new Map(), cl = [];
  const cellOf = (px) => { const k = px.join(','); let e = cmap.get(k); if (!e) { e = { id: cl.length, px }; cmap.set(k, e); cl.push(e); } return e; };
  const sprites = [];
  for (let t = 0; t < T; t++) { const list = [];
    for (const n of order) { if (!isObj(n)) continue; const over = later(n).map((m) => bgFrame(cap, P, m, t));
      for (const [, im, x, y] of cap.groups[n].frames[t] || []) { const I = P.img(im), px = Int16Array.from(I.px);
        for (let yy = 0; yy < I.h; yy++) for (let xx = 0; xx < I.w; xx++) { const X = x + xx, Y = y + yy; if (X >= 0 && Y >= 0 && X < W && Y < H && over.some((o) => o[Y * W + X] >= 0)) px[yy * I.w + xx] = -1; }
        const k = I.w + 'x' + I.h + ':' + px.join(','); let e = lookMap.get(k);
        if (!e) { const parts = []; for (let cy = 0; cy < I.h; cy += 16) for (let cx = 0; cx < I.w; cx += 16) { const q = new Int16Array(256).fill(-1);
            for (let yy = 0; yy < 16 && cy + yy < I.h; yy++) for (let xx = 0; xx < 16 && cx + xx < I.w; xx++) q[yy * 16 + xx] = px[(cy + yy) * I.w + cx + xx];
            if (!blank(q)) parts.push({ dx: cx, dy: cy, cell: cellOf(q) }); }
          e = { id: ll.length, parts }; lookMap.set(k, e); ll.push(e); }
        if (e.parts.length) list.push({ x, y, look: e }); } }
    sprites.push(list.reverse()); }
  if (ll.length > 255) throw new Error(name + ': looks ' + ll.length);
  // palettes
  let bgPal; if (opt.cvKeys) { bgPal = pals(tl.map((e) => setOf(e.px)), 15); while (bgPal.length < 15) bgPal.push([]); bgPal.push(opt.cvKeys); opt.cvPal = 15; } else bgPal = pals(tl.map((e) => setOf(e.px)), 16);
  const bgPalOf = tl.map((e) => palOf(bgPal.slice(0, opt.cvKeys ? 15 : 16), setOf(e.px)));
  const spPal = pals(cl.map((e) => setOf(e.px)), 16);
  // VRAM: tiles from MT0 (the canvas's after them), sprite cells from 504 down
  const TC = MT0 + tl.length, nCv = cv ? (cv[2] - cv[0]) * (cv[3] - cv[1]) : 0, cellAt = cl.map((_, i) => 503 - i);
  if ((TC + nCv) * 16 > (504 - cl.length) * 64) throw new Error(name + ': VRAM ' + JSON.stringify({ tiles: tl.length, canvas: nCv, cells: cl.length }));
  const ent = (e) => e ? (bgPalOf[e.id] << 12) | (MT0 + e.id) : MT0 - 1;
  const bat = new Uint16Array(64 * 32).fill(MT0 - 1);
  frames[0].forEach((e, i) => { bat[((i / 40) | 0) * 64 + i % 40] = ent(e); });
  if (cv) for (let r = cv[1]; r < cv[3]; r++) for (let c = cv[0]; c < cv[2]; c++) bat[r * 64 + c] = (opt.cvPal << 12) | (TC + (r - cv[1]) * (cv[2] - cv[0]) + c - cv[0]);
  const tilesBuf = Buffer.concat([Buffer.alloc(32), ...tl.map((e) => S.bgTile(e.px, bgPal[bgPalOf[e.id]]))]);
  const cellBuf = Buffer.alloc(cl.length * 128); cl.forEach((e, i) => S.sprCell(e.px, spPal[palOf(spPal, setOf(e.px))]).copy(cellBuf, (cl.length - 1 - i) * 128));
  // the stream
  const pieces = []; let cur = [], curLen = 0;
  for (let t = 0; t < T; t++) { const b = [];
    const ch = []; if (t) frames[t].forEach((e, i) => { if (e !== frames[t - 1][i]) ch.push([((i / 40) | 0) * 64 + i % 40, ent(e)]); });
    if (ch.length > 254) throw new Error(name + ': frame ' + t + ' changes ' + ch.length);
    const f = Buffer.alloc(2 + ch.length * 4 + sprites[t].length * 4); let o = 0; f[o++] = ch.length; for (const [a, v] of ch) { f.writeUInt16LE(a, o); f.writeUInt16LE(v, o + 2); o += 4; }
    f[o++] = sprites[t].length; for (const sp of sprites[t]) { f.writeInt16LE(sp.x, o); f[o + 2] = sp.y; f[o + 3] = sp.look.id; o += 4; }
    if (curLen + f.length + 1 > 8192) { cur.push(Buffer.from([0xFF])); pieces.push(Buffer.concat(cur)); cur = []; curLen = 0; }
    cur.push(f); curLen += f.length; }
  pieces.push(Buffer.concat(cur));
  // looks: offsets (u16) then n × (dx, dy, pattern word u16, palette)
  const lko = Buffer.alloc(ll.length * 2), lkl = []; let lkn = ll.length * 2;
  ll.forEach((e, i) => { lko.writeUInt16LE(lkn, i * 2); const b = Buffer.alloc(1 + e.parts.length * 5); b[0] = e.parts.length;
    e.parts.forEach((p, j) => { b[1 + j * 5] = p.dx; b[2 + j * 5] = p.dy; b.writeUInt16LE(cellAt[p.cell.id] * 2, 3 + j * 5); b[5 + j * 5] = palOf(spPal, setOf(p.cell.px)); }); lkl.push(b); lkn += b.length; });
  const lk = Buffer.concat([lko, ...lkl]);
  // the descriptor
  const pk = (buf, v0) => { const out = []; for (let o = 0; o < buf.length; o += 8192) out.push([v0 + o / 2, LZ.pack(buf.slice(o, o + 8192))]); return out; };
  const chunks = [...pk(Buffer.from(bat.buffer), 0), ...pk(tilesBuf, (MT0 - 1) * 16), ...(cl.length ? pk(cellBuf, (504 - cl.length) * 64) : [])];
  const ref = (o) => [o >> 13, o & 0xFF, (o >> 8) & 0x1F];
  const d = [T & 255, T >> 8, chunks.length];
  for (const [v, p] of chunks) d.push(v & 255, v >> 8, ...ref(blob.put(p)));
  d.push(...ref(blob.put(palWords(bgPal, 16))), ...ref(blob.put(palWords(spPal, 16))), ...ref(blob.put(lk)));
  d.push(pieces.length); for (const p of pieces) d.push(...ref(blob.put(p)));
  const at = blob.put(Buffer.from(d));
  const st = { T, tiles: tl.length, canvas: nCv, looks: ll.length, cells: cl.length, bgpal: bgPal.length, sppal: spPal.length, stream: pieces.reduce((a, p) => a + p.length, 0), chunks: chunks.reduce((a, [, p]) => a + p.length, 0) };
  console.log(name, JSON.stringify(st));
  return { at, TC, bgPal, cap };
}

// BEST 10 (per board): the movie of its stars and heads, its rows the ROM's (front2.c) in the canvas (cells 9-30 × 5-25,
// palette 15: 1-2 the stars' colours, 3-7 the rows' ('6', 'm', 'E', 'n', '7'), 8 the new entry's (blinking 'm' / '7')).
// The stars in the canvas, the ROM's too: (its canvas tile u16, line, bit, colour, group: shown unless ((t >> 4) + group) % 7 = 0).
const CV = [9, 5, 31, 26];
function scores(blob, bd) {
  const K = (c) => S.keyPal(c);
  const cap0 = load('scores_' + bd); S.forceKeys(colours(cap0));
  const cvKeys = ['2', '4', '6', 'm', 'E', 'n', '7', 'm'].map(K);
  const m = movie(blob, 'scores_' + bd, ['night', 'head'], { canvas: CV, cvKeys });
  // the stars in the canvas, checked against the captured night at frames 0 and 16
  const stars = []; for (let i = 0; i < 60; i++) { const x = (i * 97 + 13) % 320, y = (i * 61 + 7) % 240; if (x < CV[0] * 8 || x >= CV[2] * 8 || y < CV[1] * 8 || y >= CV[3] * 8) continue;
    stars.push({ i, x, y, tile: ((y >> 3) - CV[1]) * (CV[2] - CV[0]) + (x >> 3) - CV[0], c: i % 3 ? 1 : 2 }); }
  const P = S.pics(m.cap);
  for (const t of [0, 16, 32]) { const night = bgFrame(m.cap, P, 'night', t); for (const st of stars) { const on = ((t >> 4) + st.i) % 7 !== 0, v = night[st.y * W + st.x];
    if (on !== (v >= 0) || (on && v !== cvKeys[st.c - 1])) throw new Error('BEST 10: star ' + st.i + ' at ' + t); } }
  stars.sort((a, b) => a.tile - b.tile);
  const sb = Buffer.alloc(1 + stars.length * 6); sb[0] = stars.length; stars.forEach((st, k) => { sb.writeUInt16LE(st.tile, 1 + k * 6); sb[3 + k * 6] = st.y & 7; sb[4 + k * 6] = 0x80 >> (st.x & 7); sb[5 + k * 6] = st.c; sb[6 + k * 6] = st.i % 7; });
  // (the rows: the records' (src/rec.c, its defaults game.js scores': checked here))
  const DEF = 'LMI 50000,BOO 40000,GHO 30000,STT 25000,POP 20000,IMP 15000,PEK 10000,BAL 8000,BIT 5000,BOX 3000';
  if (m.cap.calc.rows.map((r) => r.n + ' ' + r.s).join() !== DEF) throw new Error('BEST 10: the defaults are not rec.c DEF');
  return { at: m.at, TC: m.TC, stars: blob.put(sb), hl: [K('m'), K('7')] };
}

if (require.main === module) {
  const blob = new Blob(); blob.put(Buffer.alloc(16));   // (nothing at 0)
  const t = title(blob);
  const mc = movie(blob, 'cast', ['night', 'head', 'rows', 'shadow', 'more', 'tips']);
  const sc = ['arcade', 'easy', 'normal'].map((b) => scores(blob, b));   // (the order the attract shows them)
  const h = ['/* generated by tools/front.js */', '#pragma once'];
  const F = (n, o) => h.push(`#define ${n}_B ${o >> 13}`, `#define ${n}_O 0x${(o & 0x1FFF).toString(16)}`);
  const { H, st } = t;
  h.push(`#define TI_T ${st.T}`, `#define TI_NCH ${H.chunks.length}`, `#define TI_CB ${st.CB}`, `#define TI_W0 ${st.W0}`, `#define TI_W1 ${st.W1}`, `#define TI_WMASK 0x${st.wmask.toString(16)}`, `#define TI_NF ${st.flags}`, `#define TI_WPAL ${st.wpi}`,
    `#define TI_PUSH_AT ${t.pushRow * 128 + t.pushC0}`, `#define TI_BD0 0x${st.bd0.toString(16)}`, `#define TI_BD1 0x${st.bd1.toString(16)}`, `#define TI_PUSH_N ${t.pushN}`,
    `#define TI_HI_T ${st.hiT}`, `#define TI_HI_CX ${st.hiCX}`, `#define TI_HI_CS ${st.hiCS}`);
  h.push('static const u16 TI_CH_V[] = {' + H.chunks.map(([v]) => v).join(',') + '};');
  h.push('static const u8 TI_CH_B[] = {' + H.chunks.map(([, o]) => o >> 13).join(',') + '};');
  h.push('static const u16 TI_CH_O[] = {' + H.chunks.map(([, o]) => o & 0x1FFF).join(',') + '};');
  F('TI_BGPAL', H.bgpal); F('TI_SPPAL', H.sppal); F('TI_SC', H.sc); F('TI_TK0', H.tk[0]); F('TI_TK1', H.tk[1]); F('TI_LK', H.lk); F('TI_PUSH', H.push); F('TI_FLAGS', H.flags);
  H.fr.forEach((o, i) => F('TI_FR' + i, o));
  F('TI_STEP', blob.put(Buffer.from(t.steps)));   // (the wheel's step of each frame)
  F('MV_CAST', mc.at);
  sc.forEach((m, i) => { F('MV_SC' + i, m.at); F('SC_STARS' + i, m.stars); h.push(`#define SC_TC${i} ${m.TC}`); });
  // (the name's entry, src/entry.c: its colours, game.js drawEntry's: the backdrop '0', the stars '2' '4', the texts 'x' '7' 'm' '8' '9')
  h.push(`#define EN_COLS ${['0', '2', '4', 'x', '7', 'm', '8', '9'].map((k) => '0x' + S.keyPal(k).toString(16)).join(', ')}`);
  h.push(`#define CV_C0 ${CV[0]}`, `#define CV_R0 ${CV[1]}`, `#define CV_W ${CV[2] - CV[0]}`, `#define CV_H ${CV[3] - CV[1]}`, `#define CV_HL0 0x${sc[0].hl[0].toString(16)}`, `#define CV_HL1 0x${sc[0].hl[1].toString(16)}`);
  fs.writeFileSync(path.join(B, 'front.h'), h.join('\n') + '\n');
  fs.writeFileSync(path.join(B, 'front.bin'), blob.b);
  console.log('front.bin', blob.b.length, 'bytes', Math.ceil(blob.b.length / 8192), 'banks');
}
module.exports = { title };
