// PETTANTAN! (Mega Drive): the mode select as the arcade version draws it since 12-13 (bitbox/games/mochi/select.js with
// bitbox/js/modesel.js, PR #6259): a moon-viewing night on the veranda, the modes as lacquer plaques that turn to washi
// with the King's seal, Tsukimi hopping from plaque to plaque, a round moon window showing a little scene of each mode
// behind shoji that close and open when the choice changes, Kurobane perched on top, the GO seal, the fade.
//   node megadrive/mochi/tools/modesel.js   -> megadrive/mochi/data/modesel.c, modesel.h (+ /tmp/mdt/ms_*.png previews)
// The browser's own drawing, cut for the Mega Drive's layers (src/select.c puts them together):
//   plane B, still: the night, the veranda, the moon window (its inside, the hill, the ring). The stars twinkle by map
//     words (MS_TW: 23 steps of (cell, word)), the shoji are plane B cells too (MS_SHO: the window's cells for each of
//     the 10 widths the browser's sin() gives them), the two clouds are drawn into the cells they cover at run time
//     (MS_CLOUD: their dots; MS_SKY: which dots of a cell next to the ring are sky), the grass sways by line scroll.
//     Its cells around the circle have the priority bit: the little scenes' sprites (low priority) go behind them, as
//     the browser clips them to the circle.
//   plane A, high priority: the plaques (lacquer, or washi for the chosen one: blocks of map words MS_PB) and the hint;
//     each plaque slides on its own lines (line scroll); the washi's sheen is drawn into its cells at run time.
//   sprites: the title, the ribbon, BEST / CLEARED! / NEW!, the GO seal, the scenes' extras (MS_FR), and the game's
//     own sprite frames (Tsukimi, Kurobane, the yokai).
// Run again when gfx.js changes the sprite palettes.
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const { load, FCanvas } = require('./mdart.js');
const PO = require('./palopt.js');
const png = require('./png.js');
const A = load(), D = A.BB.D;
PO.setPal(A.PAL);
vm.runInContext(fs.readFileSync(path.join(__dirname, '../../../bitbox/js/stagecard.js'), 'utf8'), A.sb);
vm.runInContext(fs.readFileSync(path.join(__dirname, '../../../bitbox/js/modesel.js'), 'utf8'), A.sb, { filename: 'modesel.js' });
const K = A.sb.BBCard, SL = A.sb.BBSel;
const OUT = path.join(__dirname, '../data'), PREV = '/tmp/mdt'; fs.mkdirSync(PREV, { recursive: true });
const STAT = process.argv.includes('--stat');

let C = '', H = '';
const def = (k, v) => { if (!Number.isFinite(v)) throw new Error(k + ' is ' + v); H += `#define ${k} ${Math.round(v)}\n`; };
const arr = (type, name, a) => {
  a = a.map(v => { if (!Number.isFinite(v)) throw new Error(name + ' has ' + v); return Math.round(v); });
  const lim = { u8: [0, 255], s8: [-128, 127], u16: [0, 65535], s16: [-32768, 32767], u32: [0, 4294967295] }[type];
  if (a.some(v => v < lim[0] || v > lim[1])) throw new Error(name + ' out of ' + type);
  const body = []; for (let i = 0; i < a.length; i += 24) body.push(a.slice(i, i + 24).join(','));
  C += `const ${type} ${name}[${a.length}] = {\n${body.join(',\n')}};\n`; H += `extern const ${type} ${name}[${a.length}];\n`;
};
const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);

/* ---------------- select.js's geometry (browser coordinates; the Mega Drive shows lines 8..231) ---------------- */
const W = 320, CX = 263, CY = 100, R = 48, CW = 184, CH0 = 40, GAP = 4, X0 = 22, Y0 = 38, GY = CY + 28;
const FY = 8;   // browser y of the Mega Drive's line 0
const HINT_Y = 222;   // (the browser's 228: the screen ends 8 lines higher)
const Kk = K.k, out = K.out, inn = K.inn, back = K.back;
def('MS_CX', CX); def('MS_CY', CY - FY); def('MS_R', R); def('MS_CW', CW); def('MS_CH', CH0); def('MS_GAP', GAP); def('MS_X0', X0); def('MS_Y0', Y0 - FY); def('MS_GY', GY - FY);

const frameCv = (fn) => { const cv = new FCanvas(W, 240), prev = D.use(cv.ctx); try { fn(cv.ctx); } finally { D.use(prev); } return cv; };
const over = (base, top, keep) => { const c = base.clone(); for (let y = 0; y < 240; y++) for (let x = 0; x < W; x++) { const l = top.get(x, y); if (l != null && (!keep || keep(x, y))) c.set(x, y, l); } return c; };
const inCircle = (r) => (x, y) => { const dx = x + 0.5 - CX, dy = y + 0.5 - CY; return dx * dx + dy * dy <= r * r; };
const inside = inCircle(R), inRing = inCircle(R + 8.5);

/* ---------------- select.js art(): the window's ring, the moon, a shoji panel ---------------- */
const mk = (w, h) => new FCanvas(w, h);
const pp = c => (px, py, k, w, h) => { for (let y = 0; y < (h || 1); y++) for (let x = 0; x < (w || 1); x++) c.set(px + x, py + y, k); };
const ring = mk(R * 2 + 17, R * 2 + 17), rc = R + 8; { const pr = pp(ring);
  for (let y = 0; y < ring.height; y++) for (let x = 0; x < ring.width; x++) {
    const dx = x - rc + 0.5, dy = y - rc + 0.5, d = Math.sqrt(dx * dx + dy * dy);
    if (d > R + 8 || d < R) continue;
    const a = Math.atan2(dy, dx);
    let k = d > R + 7 ? 'f' : d < R + 1 ? 'm' : d < R + 2 ? 'n' : 'e';
    if (k === 'e') { if (dy < -d * 0.55 && d > R + 4) k = 'd'; else if (dy > d * 0.6 && d > R + 3) k = 'f'; if (((a * 18 + d * 0.7) | 0) % 9 === 0) k = 'd'; }
    pr(x, y, k);
  } }
const moon = mk(R * 2, R * 2); { const pm = pp(moon);
  for (let y = 0; y < R * 2; y++) for (let x = 0; x < R * 2; x++) { const dx = x - R + 0.5, dy = y - R + 0.5; if (dx * dx + dy * dy > R * R) continue; pm(x, y, 'D'); }
  const crater = (x, y, r) => { for (let yy = -r; yy <= r; yy++) for (let xx = -r; xx <= r; xx++) if (xx * xx + yy * yy <= r * r) pm(x + xx, y + yy, (xx + yy < -r * 0.6) ? 'D' : 'E'); };
  crater(30, 34, 9); crater(62, 26, 5); crater(70, 54, 7); crater(40, 62, 4); crater(22, 52, 3); crater(54, 44, 3); }
const sho = mk(R + 2, R * 2); { const ps = pp(sho);
  ps(0, 0, 'E', R + 2, R * 2); ps(1, 0, 'D', R, R * 2);
  for (let x = 0; x < R + 2; x += 12) ps(x, 0, 'F', 1, R * 2);
  for (let y = 0; y < R * 2; y += 14) ps(0, y, 'F', R + 2, 1);
  ps(0, 0, 'e', 2, R * 2); ps(R, 0, 'e', 2, R * 2); }
const susuki = (x, y, h, sw, c, c2) => { for (let k = 0; k < h; k++) D.px(x + Math.round(sw * k / h), y - k, c); D.rect(x + sw - 1, y - h - 3, 2, 4, c2); D.px(x + sw + 1, y - h - 2, c2); };

/* ---------------- the pictures ---------------- */
const STARS = range(0, 45).map(i => ({ i, x: (i * 97 + 13) % 320, y: (i * 53 + 7) % 170 }));
const night = () => { D.clear('1'); K.dith(0, 0, W, 70, '2', 8); K.dith(0, 0, W, 34, '2', 16); K.dith(0, 150, W, 90, 'I', 8); };
const VER_Y = 218;
const veranda = () => {
  D.rect(0, VER_Y, W, 22, 'f'); D.rect(0, VER_Y, W, 1, 'd'); D.rect(0, VER_Y + 1, W, 1, 'e'); for (let x = 0; x < W; x += 40) D.rect(x, VER_Y + 2, 1, 20, '1');
};
const vgrass = () => { for (let k = 0; k < 22; k++) susuki(4 + k * 15 + (k * 7) % 5, VER_Y, 10 + (k * 7) % 8, 0, 'I', 'F'); };
const winInside = frameCv(() => { D.rect(CX - R, CY - R, R * 2, R * 2, '2'); K.dith(CX - R, CY - R, R * 2, R, '3', 6);
  D.g.drawImage(moon, CX - R + 16, CY - R - 4, R * 2 - 18, R * 2 - 18);
  D.rect(CX - R, GY, R * 2, R, 'k'); D.rect(CX - R, GY, R * 2, 1, 'j');
  for (let k = 0; k < 9; k++) susuki(CX - R + 6 + k * 11, GY + 1, 8 + (k * 5) % 6, 0, 'j', 'F'); });
const ringCv = frameCv(() => D.g.drawImage(ring, CX - R - 8, CY - R - 8));
const bgNight = frameCv(() => { night(); veranda(); vgrass(); });
const withWin = (cv) => over(over(cv, winInside, inside), ringCv);
const BG = withWin(bgNight);
const shojiCv = sw => frameCv(() => { D.g.drawImage(sho, CX - R - (R + 2) + sw, CY - R); D.g.drawImage(sho, CX + R - sw, CY - R); });
const SHO_W = [...new Set(range(0, 18).map(s => Math.round((R + 2) * Math.sin(Kk(s, 0, 18) * Math.PI))))].filter(w => w > 0).sort((a, b) => a - b);

/* ---------------- tiles: cells cut from a picture (browser coordinates, MD line 0 = browser y 8) ---------------- */
const cellPix = (cv, cx, cy) => { const p = []; for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) p.push(cv.get(cx * 8 + x, cy * 8 + y + FY)); return p; };
module.exports = { A, D, K, SL, W, CX, CY, R, CW, CH0, GAP, X0, Y0, GY, FY, HINT_Y, frameCv, over, inside, inRing, BG, bgNight, winInside, ringCv, withWin, shojiCv, SHO_W, STARS, cellPix, night, veranda, vgrass, sho, susuki };

/* ---------------- the plaques ---------------- */
const G = A.G, gm = Object.create(G); gm.lang = 'en'; gm.S = {};
const strip = gm.cardStrip(), TUTN = A.TUT.length;
const ROW = (i, n) => [
  { name: 'EASY', ic: 'heart', l1: 'CONTINUE X 2', l2: 'GENTLE YOKAI 1 ROUND', lv: 1 },
  { name: 'NORMAL', ic: 'heart', l1: 'CONTINUE X ' + n, l2: 'CONTINUES GROW TO 2', lv: 2 },
  { name: 'ARCADE', ic: 'skull', l1: 'NO CONTINUE', l2: '+ KASA-OBAKE', lv: 3 },
  { name: 'TUTORIAL', ic: 'book', l1: 'LEARN BY PLAYING', l2: TUTN + ' SHORT LESSONS', lv: 0 }][i];
const corners = (x, y, c) => { D.px(x + 2, y + 2, c); D.px(x + CW - 3, y + 2, c); D.px(x + 2, y + CH0 - 3, c); D.px(x + CW - 3, y + CH0 - 3, c); };
const plaqueOff = (i, n) => { const r = ROW(i, n), x = X0, y = Y0 + i * (CH0 + GAP);
  SL.box(x, y, CW, CH0, 'I', 'H', '1', '0'); D.rect(x + 2, y + 2, CW - 4, 1, 'v');
  D.text(r.name, x + 8, y + 8, '8', { s: 2, sh: '1' });
  SL.icon(r.ic, x + 8, y + 26, '9'); D.text(r.l1, x + 18, y + 26, '9', { sh: false });
  if (r.lv) SL.stars(x + CW - 6 - r.lv * 8, y + 4, r.lv, r.lv, '9', '9');
  corners(x, y, 'F'); };
const plaqueOn = (i, v) => { const r = ROW(i, v), x = X0, y = Y0 + i * (CH0 + GAP), done = i === 3 && v;
  SL.box(x, y, CW, CH0, 'D', '7', 'E', 'f'); D.g.drawImage(strip, 0, 0, CW - 2, 4, x + 1, y + 1, CW - 2, 4); D.rect(x + 1, y + 5, CW - 2, 1, 'q');
  D.text(r.name, x + 8, y + 7, 'q', { s: 2, sh: 'E' });
  SL.icon(r.ic, x + 8, y + 23, r.ic === 'skull' ? 'f' : 'q', r.ic === 'heart' ? 's' : 'D');
  D.text(r.l1, x + 18, y + 23, 'f', { sh: false }); D.text(r.l2, x + 8, y + 31, 'F', { sh: false });
  if (r.lv) { D.rect(x + CW - 27, y + 3, 22, 22, 'q'); D.frame(x + CW - 25, y + 5, 18, 18, 'D'); for (let s = 0; s < r.lv; s++) SL.icon('star', x + CW - 23 + (r.lv === 1 ? 5 : r.lv === 2 ? s * 7 + 1 : (s === 2 ? 4 : s * 7)), y + (r.lv === 3 ? (s === 2 ? 14 : 7) : 10), 'D'); }
  else { D.rect(x + CW - 27, y + 3, 22, 22, done ? 'q' : 'F'); D.frame(x + CW - 25, y + 5, 18, 18, 'D'); SL.icon(done ? 'check' : 'book', x + CW - 19, y + 10, 'D', 'E'); }
  corners(x, y, 'm'); };

/* ======================================================================================================================
   The layers. Mega Drive cell (cx, cy) shows browser pixels x 8cx.., y 8cy + FY..
   plane B: everything left of WX, and right of it the night, the stars and the window's inside (the ring too, hidden);
   window plane (WX and right: it takes plane A's place there and does not scroll): the ring and the shoji, high
   priority, see-through over the window's inside, so a scene's sprite (low priority, over plane B) shows exactly where
   the browser's circle lets it; plane B's cells around the circle with no inside in them are high priority too.
   ====================================================================================================================== */
const WX = 224;   // the window plane's left edge (2-cell columns: reg 17 = 0x80 | WX / 16)
def('MS_WX', WX);
const isWin = (x, y) => inside(x, y) || ringCv.get(x, y) != null;
const cellAny = (cx, cy, f) => { for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) if (f(cx * 8 + x, cy * 8 + y + FY)) return true; return false; };
// the stars that show: not in a cell that has any of the window in it (the shoji would cover them in a cell's state)
const STARV = STARS.filter(s => !cellAny(s.x >> 3, (s.y - FY) >> 3, isWin) && s.y >= FY);
const starsAt = (cv, key) => { const c = cv.clone(); for (const s of STARV) { const tw = (key + s.i * 5) % 23; if (tw) c.set(s.x, s.y, s.i % 5 ? '3' : (tw < 3 ? '7' : '5')); } return c; };
const NSW = SHO_W.length;   // shoji widths (state j + 1; 0 = open)
const shoAt = j => j ? over(frameCv(() => {}), shojiCv(SHO_W[j - 1]), inside) : frameCv(() => {});
const hintCv = nud => frameCv(() => SL.hint(W / 2, HINT_Y, 'E', nud << 4, 'B / START = GO', 'f'));
// plane B's picture: the night with its stars at key, the window, the shoji of state j left of WX
const picB = (key, j) => { let c = starsAt(BG, key); if (j) { const s = shoAt(j); c = over(c, s, (x) => x < WX); } return c; };
// the window plane's picture: the ring and the shoji (j) right of WX, the hint's right end (nud; -1: none)
const picW = (j, nud) => { const c = new FCanvas(W, 240); for (let y = 0; y < 240; y++) for (let x = WX; x < W; x++) { const l = ringCv.get(x, y); if (l != null) c.set(x, y, l); }
  if (j) { const s = shoAt(j); for (let y = 0; y < 240; y++) for (let x = WX; x < W; x++) { const l = s.get(x, y); if (l != null) c.set(x, y, l); } }
  if (nud >= 0) { const h = hintCv(nud); for (let y = 0; y < 240; y++) for (let x = WX; x < W; x++) { const l = h.get(x, y); if (l != null) c.set(x, y, l); } }
  return c; };
const BCX = W >> 3, BCY = 28;
const cells = (cv, x0, x1) => { const o = []; for (let cy = 0; cy < BCY; cy++) for (let cx = x0; cx < x1; cx++) o.push(cellPix(cv, cx, cy)); return o; };
const WC0 = WX >> 3;   // first window-plane column

/* ---- every plane cell, by layer (for the palettes, then the tiles) ---- */
const NK = 23;
const B_key = range(0, NK - 1).map(k => cells(picB(k, 0), 0, BCX));
const B_sho = range(1, NSW).map(j => cells(picB(0, j), 0, BCX));
const W_sho = range(0, NSW).map(j => cells(picW(j, -1), WC0, BCX));
const W_hint = [0, 1].map(n => cells(picW(0, n), WC0, BCX));
// plane A: the plaques (lacquer / washi variants) and the hint left of WX
const offVars = i => i === 1 ? [1, 2] : [0], onVars = i => i === 1 ? [1, 2] : i === 3 ? [0, 1] : [0];
const plq = (i, on, v) => frameCv(() => on ? plaqueOn(i, v) : plaqueOff(i, v));
const PLQ = []; for (let i = 0; i < 4; i++) { for (const v of offVars(i)) PLQ.push({ i, on: 0, v, cv: plq(i, 0, v) }); for (const v of onVars(i)) PLQ.push({ i, on: 1, v, cv: plq(i, 1, v) }); }
const A_hint = [0, 1].map(n => cells(over(frameCv(() => {}), hintCv(n), x => x < WX), 0, BCX));

/* ---- the palettes P0, P1 (planes; sprites may use them too): slots 1..4 fixed (outline, night, the clouds' 3, white) ---- */
const gfxc = fs.readFileSync(path.join(OUT, 'gfx.c'), 'utf8');
const PW = gfxc.match(/PAL_SPR\[32\] = \{([^}]*)\}/)[1].split(',').map(Number);
const SPAL = [0, 1].map(p => PW.slice(p * 16, p * 16 + 16).map((w, i) => i === 0 ? null : Object.keys(A.PAL).find(l => PO.mdWord(l) === w)));
const FIX = [null, '1', '2', '3', '7'];
const hist = p => { const h = {}; for (const l of p) if (l != null) h[l] = (h[l] || 0) + 1; return h; };
{ const seen = new Map(); const addAll = (list) => { for (const p of list) { const k = p.join(); const e = seen.get(k); if (e) e.w++; else seen.set(k, { hist: hist(p), w: 1, allow: [0, 1] }); } };
  B_key.forEach(addAll); B_sho.forEach(addAll); W_sho.forEach(addAll); W_hint.forEach(addAll); A_hint.forEach(addAll);
  for (const q of PLQ) addAll(cells(q.cv, 0, BCX));
  const items = [...seen.values()].filter(it => Object.keys(it.hist).length);
  const pals = [0, 1].map(() => ({ slots: FIX.concat(new Array(11).fill(null)), free: range(5, 15) }));
  PO.optimise(pals, items, 20);
  var PPAL = pals.map(p => p.slots);
  const err = items.reduce((s, it) => s + it.err * it.w, 0);
  console.log('P0', PPAL[0].map(l => l || '.').join(''), 'P1', PPAL[1].map(l => l || '.').join(''), 'error', Math.round(err));
}
const ALLP = [PPAL[0], PPAL[1], SPAL[0], SPAL[1]];
const near = (l, s) => { const i = s.indexOf(l); if (i > 0) return [i, 0]; let b = 1, bd = 1e9; for (let k = 1; k < 16; k++) { if (!s[k]) continue; const d = PO.dist(l, s[k]); if (d < bd) { bd = d; b = k; } } return [b, bd]; };
const errOn = (pix, p) => pix.reduce((e, l) => l == null ? e : e + near(l, ALLP[p])[1], 0);
const quant = (pix, p) => { const w = []; for (let y = 0; y < 8; y++) { let v = 0; for (let x = 0; x < 8; x++) { const l = pix[y * 8 + x]; v = (v << 4) | (l == null ? 0 : near(l, ALLP[p])[0]); } w.push(v >>> 0); } return w; };

/* ---- plane tiles: a cell -> a key (tile words + palette); RAM-kept tiles (drawn into at run time) first ---- */
const TL = new Map();   // key -> { w, ram, idx }
const cellKey = (pix, opt) => {   // -> null (empty) or key
  if (pix.every(l => l == null)) return null;
  let best = 0, be = Infinity; for (const p of [0, 1]) { const e = errOn(pix, p); if (e < be) { be = e; best = p; } }
  const w = quant(pix, best), k = w.join(',') + '/' + best;
  let t = TL.get(k); if (!t) TL.set(k, t = { w, pal: best, ram: false, idx: -1 });
  if (opt && opt.ram) t.ram = true;
  return k;
};

/* ---- plane B: the base map (stars at key 0, no shoji), the twinkle, the shoji's cells left of WX ---- */
const cid = (cx, cy) => cy * BCX + cx;
// a cell of plane B is high priority unless the window's inside shows in it (there the scenes' sprites go over it)
// and no shoji covers any of it; a cell with the inside and night beyond the ring in it stays high (the sprite would
// show over that night): counted, as few as possible
const insideCell = range(0, BCX * BCY - 1).map(i => cellAny(i % BCX, (i / BCX) | 0, inside));
let straddle = 0;
const highB = range(0, BCX * BCY - 1).map(i => { if (!insideCell[i]) return true; const sky = cellAny(i % BCX, (i / BCX) | 0, (x, y) => !isWin(x, y)); if (sky) straddle++; return sky; });
console.log('plane B cells with the inside and night beyond the ring:', straddle);
// the clouds draw into plane B cells in their rows: those cells' tiles are kept in RAM (every state of them)
const CLOUD_Y = [54, 128], CLOUD_ROWS = new Set();
const cloudShape = (x, y) => { for (let j = 0; j < 4; j++) K.disc(x + j * 11, y - (j === 1 || j === 2 ? 3 : 0), 6, '3'); D.rect(x - 5, y + 2, 44, 4, '3'); K.dith(x - 5, y + 6, 44, 2, '3', 8); };
const CL_TOP = [], CL_H = [];
for (const y of CLOUD_Y) { const cv = frameCv(() => cloudShape(100, y)); let y0 = 999, y1 = -1; for (let yy = 0; yy < 240; yy++) for (let x = 0; x < W; x++) if (cv.get(x, yy) != null) { y0 = Math.min(y0, yy); y1 = Math.max(y1, yy); }
  CL_TOP.push(y0 - FY); CL_H.push(y1 - y0 + 1); for (let r = (y0 - FY) >> 3; r <= (y1 - FY) >> 3; r++) CLOUD_ROWS.add(r); }
const ramCell = i => CLOUD_ROWS.has((i / BCX) | 0);
const wordOf = (k, hi) => k == null ? 0 : (hi ? 0x8000 : 0) | (TL.get(k).pal << 13) | (k);   // (resolved to the tile index below)
// keys first (indices come after every tile is known)
const BK = B_key.map(cs => cs.map((p, i) => cellKey(p, { ram: ramCell(i) })));
const BS = B_sho.map(cs => cs.map((p, i) => cellKey(p, { ram: ramCell(i) })));
const shoHiB = range(1, NSW).map(j => { const s = shoAt(j); return range(0, BCX * BCY - 1).map(i => (i % BCX) < WC0 && cellAny(i % BCX, (i / BCX) | 0, (x, y) => x < WX && s.get(x, y) != null)); });
const WCOLS = BCX - WC0;
const WS = W_sho.map(cs => cs.map(p => cellKey(p)));
const WH = W_hint.map(cs => cs.map(p => cellKey(p)));
const AH = A_hint.map(cs => cs.map(p => cellKey(p)));

/* ---- plane A: the plaques. Plaque i owns the rows of its lines (top - 1 .. top + 40); row 14 has plaque 1's last
   lines and plaque 2's first: its cells for each pair of their states ---- */
const PTOP = range(0, 3).map(i => Y0 + i * (CH0 + GAP) - FY);
const PROW = range(0, 3).map(i => [(PTOP[i] - 1) >> 3, (PTOP[i] + 40) >> 3]);
const SHARED = PROW[1][1]; if (PROW[2][0] !== SHARED) throw new Error('plaque rows');
const PC0 = (X0 - 2) >> 3, PC1 = (X0 + CW + 1 + 7) >> 3;   // plaque columns [PC0, PC1)
def('MS_PC0', PC0); def('MS_PCW', PC1 - PC0); def('MS_SHARED', SHARED);
const blockKeys = (cv, r0, r1, ram) => { const o = []; for (let cy = r0; cy <= r1; cy++) for (let cx = PC0; cx < PC1; cx++) o.push(cellKey(cellPix(cv, cx, cy), { ram })); return o; };
const PB = [];   // { i, on, v, r0, r1, keys }
for (const q of PLQ) { let [r0, r1] = PROW[q.i]; if (q.i === 1) r1--; if (q.i === 2) r0++; PB.push({ i: q.i, on: q.on, v: q.v, r0, r1, keys: blockKeys(q.cv, r0, r1, false) }); }
const JOINT = [];   // [p1 on][p2 on]
for (const a of [0, 1]) for (const b of [0, 1]) { const c1 = PLQ.find(q => q.i === 1 && q.on === a).cv, c2 = PLQ.find(q => q.i === 2 && q.on === b).cv; JOINT.push(blockKeys(over(c1, c2), SHARED, SHARED, false)); }

/* ---------------- sprites: frames of hardware sprites (≤ 4×4 cells each), each in the best of the four palettes ---------------- */
const SPT = [], SPR_RAM = [];   // resident sprite tiles; tiles kept in RAM and sent up when shown (the GO seal's frames)
const pieceAt = new Map(), PARTS = [], FRAMES = [], FID = {};
const big = (fn) => { const cv = new FCanvas(400, 280), prev = D.use(cv.ctx); cv.ctx.translate(20, 20); try { fn(cv.ctx); } finally { D.use(prev); } return cv; };
// fn drawn in browser coordinates; the box x0, y0, w, h cut out; parts placed relative to (ox, oy) (browser coordinates)
function addFrame(name, fn, x0, y0, w, h, ox, oy, opt) {
  opt = opt || {}; const cv = big(fn), get = (x, y) => (x < x0 || y < y0 || x >= x0 + w || y >= y0 + h) ? null : cv.get(x + 20, y + 20);
  let bx0 = 1e9, by0 = 1e9, bx1 = -1e9, by1 = -1e9;
  for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) if (get(x, y) != null) { bx0 = Math.min(bx0, x); by0 = Math.min(by0, y); bx1 = Math.max(bx1, x); by1 = Math.max(by1, y); }
  const f = { name, p0: PARTS.length, n: 0, ram: !!opt.ram, slot: opt.ram || null, t0: opt.ram ? SPR_RAM.length : -1, nt: 0 };
  if (bx1 >= bx0) {
    const cw = ((bx1 - bx0) >> 3) + 1, ch = ((by1 - by0) >> 3) + 1;
    const cellE = (c, r) => { for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) if (get(bx0 + c * 8 + x, by0 + r * 8 + y) != null) return false; return true; };
    for (let pc = 0; pc < cw; pc += 4) for (let pr = 0; pr < ch; pr += 4) {
      let c0 = pc, c1 = Math.min(cw, pc + 4) - 1, r0 = pr, r1 = Math.min(ch, pr + 4) - 1;
      const colE = c => { for (let r = r0; r <= r1; r++) if (!cellE(c, r)) return false; return true; }, rowE = r => { for (let c = c0; c <= c1; c++) if (!cellE(c, r)) return false; return true; };
      while (c0 <= c1 && colE(c0)) c0++; while (c1 >= c0 && colE(c1)) c1--; if (c0 > c1) continue;
      while (r0 <= r1 && rowE(r0)) r0++; while (r1 >= r0 && rowE(r1)) r1--;
      const pix = (c, r) => { const p = []; for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) p.push(get(bx0 + c * 8 + x, by0 + r * 8 + y)); return p; };
      let best = 0, be = Infinity; for (const p of opt.pals || [0, 1, 2, 3]) { let e = 0; for (let c = c0; c <= c1; c++) for (let r = r0; r <= r1; r++) e += errOn(pix(c, r), p); if (e < be) { be = e; best = p; } }
      const tw = []; for (let c = c0; c <= c1; c++) for (let r = r0; r <= r1; r++) tw.push(quant(pix(c, r), best));   // column by column
      const key = tw.map(t => t.join(',')).join(';') + '/' + best;
      let t;
      if (f.ram) { t = SPR_RAM.length - f.t0; SPR_RAM.push(...tw); f.nt += tw.length; }
      else { t = pieceAt.get(key); if (t == null) { t = SPT.length; SPT.push(...tw); pieceAt.set(key, t); } }
      PARTS.push({ dx: bx0 + c0 * 8 - ox, dy: by0 + r0 * 8 - oy, w: c1 - c0 + 1, h: r1 - r0 + 1, pal: best, t, slot: f.slot });
      f.n++;
    }
  }
  FID[name] = FRAMES.length; FRAMES.push(f); return FID[name];
}
const ABS = [0, FY];   // a frame placed by the screen's top left (drawn at 0, 0)
// the title, dropping in (drawn at 0, MS_TTY[t])
addFrame('title', () => K.big('SELECT MODE', X0 + CW / 2, 13, { s: 2, fill: ['l', 'l', 'm', 'm', 'n', 'n', 'o'], hi: '7', ol: 'f', ol2: '1', sh: '0', sd: 1, a: 'c' }), 0, 0, 240, 36, ...ABS);
arr('s8', 'MS_TTY', range(0, 16).map(t => -Math.round((1 - out(Kk(t, 0, 16))) * 30)));
// the ribbon under the window, BEST / CLEARED! / NEW!
const RY = CY + R + 14, RY2 = RY + 18;
for (let i = 0; i < 4; i++) addFrame('rib' + i, () => { const name = ['EASY', 'NORMAL', 'ARCADE', 'TUTORIAL'][i], w = D.tw(name) + 20, rx = CX - (w >> 1), ry = RY;
  D.rect(rx, ry, w, 12, 'q'); D.rect(rx, ry, w, 1, 'p'); D.rect(rx, ry + 11, w, 1, 'r');
  for (let k = 0; k < 5; k++) { D.rect(rx - 6 + k, ry + 1 + k, 6 - k, 1, 'r'); D.rect(rx - 6 + k, ry + 10 - k, 6 - k, 1, 'r'); D.rect(rx + w, ry + 1 + k, 6 - k, 1, 'r'); D.rect(rx + w, ry + 10 - k, 6 - k, 1, 'r'); }
  D.text(name, CX, ry + 3, 'D', { a: 'c', sh: 'r' }); }, CX - 64, RY - 2, 128, 16, ...ABS);
addFrame('best', () => { SL.icon('crown', CX - 44, RY2, 'm', 'n'); D.text('BEST', CX - 34, RY2, 'm', { sh: '1' }); }, CX - 48, RY2 - 2, 60, 12, ...ABS);
def('MS_BEST_X', CX - 34 + D.tw('BEST ')); def('MS_BEST_Y', RY2 - FY);
for (let d = 0; d < 10; d++) addFrame('dig' + d, () => D.text(String(d), 0, 0, 'm', { sh: '1' }), -1, -1, 10, 10, 0, 0);
def('MS_DIGW', D.tw('0'));
addFrame('clr', () => D.text('CLEARED!', CX, RY2, 'B', { a: 'c', sh: '1' }), CX - 40, RY2 - 2, 80, 12, ...ABS);
for (const c of ['l', 'm']) addFrame('new_' + c, () => D.text('NEW!', CX, RY2, c, { a: 'c', sh: '1' }), CX - 40, RY2 - 2, 80, 12, ...ABS);
// the GO seal slamming down (frames 0..6, sent up when shown) and whole with GO (7): placed by the plaque's top left
const sealAt = (k) => { const x = X0, y = Y0, sz = Math.round(22 + (1 - k) * 16), sx = x + CW - 16 - (sz >> 1), sy = y + 14 - (sz >> 1);
  if (k < 1) D.rect(sx + 3, sy + 3, sz, sz, 'E');
  D.rect(sx, sy, sz, sz, 'q'); D.frame(sx + 2, sy + 2, sz - 4, sz - 4, 'D');
  if (k >= 1) D.text('GO', sx + sz / 2 - 7, sy + sz / 2 - 3, 'D', { sh: false }); };
for (let g = 0; g < 7; g++) addFrame('seal' + g, () => sealAt(Kk(g, 0, 7)), X0 + CW - 60, Y0 - 30, 70, 80, X0, Y0, { ram: 'seal' });
addFrame('seal7', () => sealAt(1), X0 + CW - 60, Y0 - 30, 70, 80, X0, Y0);
{ const sz = 22, sx = X0 + CW - 16 - (sz >> 1), sy = Y0 + 14 - (sz >> 1), o = [];
  for (let gf = 7; gf < 16; gf++) for (let s = 0; s < 6; s++) { const a = s / 6 * Math.PI * 2, d = 14 + gf; o.push(Math.round(sx + sz / 2 + Math.cos(a) * d) - X0, Math.round(sy + sz / 2 + Math.sin(a) * d) - Y0); }
  arr('s16', 'MS_RAY', o); }
addFrame('dot', () => D.px(0, 0, 'l'), 0, 0, 1, 1, 0, 0);
// the scenes' extras
addFrame('z', () => D.text('z', 0, 0, '8', { sh: false }), 0, 0, 8, 8, 0, 0);
addFrame('ex', () => D.text('!', 0, 0, 'p', { sh: '1' }), 0, 0, 9, 9, 0, 0);
addFrame('spark', () => K.spark(0, 0, 3, 'l', 'm'), -4, -4, 9, 9, 0, 0);
for (const on of [0, 1]) addFrame('abtn' + on, () => { K.disc(CX - 30, GY - 40, 6, on ? 'p' : 'q'); K.disc(CX - 30, GY - 41, 5, on ? 't' : 'p'); D.text('A', CX - 33, GY - 44, '7', { sh: false }); }, CX - 38, GY - 48, 17, 16, ...ABS);
addFrame('stick', () => { for (let k = 0; k < 10; k++) D.px(CX + 12 - k, GY - 16 - (k >> 1), 'F'); }, CX + 2, GY - 22, 12, 8, ...ABS);
// the ring left of the window plane: over the chosen plaque's edge when it pops out, and over the scenes' sprites
addFrame('ringl', () => D.g.drawImage(ring, CX - R - 8, CY - R - 8), CX - R - 8, CY - R - 8, WX - (CX - R - 8), R * 2 + 17, ...ABS);

/* ---------------- motion tables (select.js / modesel.js timings) ---------------- */
arr('u8', 'MS_ENTX', range(0, 20).map(s => Math.round((1 - out(Kk(s, 4, 20))) * 220)));
arr('s8', 'MS_POP', range(0, 14).map(s => Math.round(back(Kk(s, 0, 14)) * 6)));
arr('u8', 'MS_GOX', range(0, 24).map(g => Math.round(inn(Kk(g, 4, 24)) * 230)));
arr('u8', 'MS_HOP', range(0, 7).map(s => Math.round(Math.sin(s / 8 * Math.PI) * 8)));
const GOLEN = 50; def('MS_GOLEN', GOLEN);
arr('u8', 'MS_GJ', range(0, GOLEN).map(g => Math.round(Math.abs(Math.sin(g / 8 * Math.PI)) * 6)));
arr('u8', 'MS_DIM', range(0, GOLEN).map(g => Math.round(16 * Kk(g, 26, 48))));
// Kurobane: flying off on GO (select.js), and in at the start (the window does not rise here: it opens its shoji)
arr('s16', 'MS_KB', range(0, GOLEN).flatMap(g => { const k = inn(Kk(g, 2, 30)); return [Math.round(-8 - k * 120), Math.round(-R - 26 - k * 60)]; }));
const KBIN = 24; def('MS_KBIN', KBIN);
arr('s16', 'MS_KBI', range(0, KBIN).flatMap(t => { const k = 1 - out(Kk(t, 0, KBIN)); return [Math.round(-8 + k * 110), Math.round(-R - 22 - k * 70 + Math.sin(Kk(t, 0, KBIN) * Math.PI) * 6)]; }));
// the shoji: state (1..NSW, 0 open) for the frames since the choice changed, and at the start (shut, then opening)
const swState = sw => sw <= 0 ? 0 : SHO_W.indexOf(sw) + 1;
arr('u8', 'MS_SHS', range(0, 17).map(s => swState(Math.round((R + 2) * Math.sin(Kk(s, 0, 18) * Math.PI)))));
const SHO_OPEN = 12; def('MS_SHOPEN', SHO_OPEN);   // shut until then, then the last half of a close-and-open
def('MS_NSW', NSW);
// the little scenes
arr('u16', 'MS_RUN0', range(0, 419).map(t => Math.round(CX - R - 16 + t / 420 * (R * 2 + 32))));
arr('u16', 'MS_RUN1', range(0, 199).map(t => Math.round(CX - R - 16 + t / 200 * (R * 2 + 56))));
arr('u16', 'MS_RUN2', range(0, 239).map(t => Math.round(CX - R - 16 + t / 240 * (R * 2 + 56))));
arr('u8', 'MS_JUMP1', range(0, 17).map(p => Math.round(Math.sin(p / 18 * Math.PI) * 12)));
arr('u8', 'MS_JUMP3', range(0, 23).map(p => Math.round(Math.sin(p / 24 * Math.PI) * 16)));
arr('u8', 'MS_TUTX', range(0, 59).map(p => Math.round(CX - 30 + (p < 24 ? p : 24) * 0.9) - CX + 64));
arr('s8', 'MS_SIN', range(0, 255).map(i => Math.round(Math.sin(i / 256 * Math.PI * 2) * 127)));
// the veranda's grass sways (the browser: each clump its own phase; here the wind together): plane B's line scroll on
// the grass's lines, sheared as select.js susuki() bends a clump (its head by sw)
const GR_Y1 = VER_Y - FY, GR_N = 17; def('MS_GRY', GR_Y1 - GR_N); def('MS_GRN', GR_N);
arr('s8', 'MS_GSH', range(-2, 2).flatMap(sw => range(0, GR_N - 1).map(r => { const k = GR_N - r; return Math.round(sw * Math.min(k, 14) / 14); })));
arr('s8', 'MS_GSW', range(0, 250).map(t => Math.round(Math.sin(t / 40) * 2)));
// the sheen across the washi (SL.shine(x + 1, y + 6, CW - 2, CH0 - 7, t, '7', 100, 4)): its offset for t mod 100
{ const bw = CW - 2, bh = CH0 - 7, wd = 4, per = 100;
  arr('s16', 'MS_SHN', range(0, per - 1).map(P => { const ph = P / per * (bw + bh + wd * 2) - bh - wd; return ph > bw + wd ? -32768 : Math.round(ph); }));
  def('MS_SHBH', bh); def('MS_SHWD', wd); def('MS_SHBW', bw);
  // as sprites over the plaque (placed by its top left): the band whole (moved by its offset), cut by the washi's
  // edges where it crosses them (a frame for each such t, sent up when shown)
  const bx = X0 + 1, by = Y0 + 6;
  const band = (ph, clip) => { for (let yy = 0; yy < bh; yy++) { const sx = Math.round(bx + ph + (bh - yy));
    for (const q of [0, 1, 2, 3, wd + 2]) if (!clip || (sx + q >= bx && sx + q < bx + bw)) D.px(sx + q, by + yy, '7'); } };
  addFrame('band', () => band(0, false), bx, by, bh + wd + 8, bh, X0, Y0);
  const BF = [], BX = [];
  for (let P = 0; P < per; P++) {
    const ph = P / per * (bw + bh + wd * 2) - bh - wd, rp = Math.round(ph);
    if (ph > bw + wd) { BF.push(0xFFFF); BX.push(0); continue; }
    const whole = bx + rp + 1 >= bx && bx + rp + bh + wd + 2 < bx + bw;
    if (whole) { BF.push(FID.band); BX.push(rp); continue; }
    BF.push(addFrame('band' + P, () => band(ph, true), bx, by, bw, bh, X0, Y0, { ram: 'band' })); BX.push(0);
  }
  arr('u16', 'MS_BANDF', BF); arr('s16', 'MS_BANDX', BX); }

/* ---------------- the clouds: their dots for each x mod 8 (the dither stays put on the screen), and the night's dots
   of the cells they cross ---------------- */
const CLW = 8;   // bytes a row (cells from (x - 8) >> 3)
// rows from the first cloud row's top to its last row's bottom (whole cells: MS_CLT is the first cell row's line)
const CLBM = [[], []];
const CL_T8 = CL_TOP.map(t => t & ~7), CL_R = CL_TOP.map((t, k) => (((t + CL_H[k] - 1) >> 3) - (t >> 3) + 1));
{ const o = [];
  for (let k = 0; k < 2; k++) for (let s = 0; s < 8; s++) { const cv = frameCv(() => cloudShape(64 + s, CLOUD_Y[k])), bm = [];
    for (let r = 0; r < CL_R[k] * 8; r++) for (let j = 0; j < CLW; j++) { let b = 0; for (let x = 0; x < 8; x++) b = (b << 1) | (cv.get(56 + j * 8 + x, CL_T8[k] + r + FY) != null ? 1 : 0); o.push(b); bm.push(b); }
    CLBM[k][s] = bm; }
  arr('u8', 'MS_CLB', o); }
def('MS_CLW', CLW); def('MS_CLR0', CL_R[0]); def('MS_CLR1', CL_R[1]); def('MS_CLT0', CL_T8[0]); def('MS_CLT1', CL_T8[1]);
{ const rows = [...CLOUD_ROWS].sort((a, b) => a - b), kind = [], masks = [];
  for (const r of rows) for (let cx = 0; cx < BCX; cx++) {
    const m = []; let any = 0, all = 1; for (let y = 0; y < 8; y++) { let b = 0; for (let x = 0; x < 8; x++) { const s = !isWin(cx * 8 + x, r * 8 + y + FY); b = (b << 1) | (s ? 1 : 0); if (s) any = 1; else all = 0; } m.push(b); }
    if (!any) kind.push(0); else if (all) kind.push(1); else { kind.push(2 + masks.length / 8); masks.push(...m); }
  }
  if (kind.some(k => k > 255)) throw new Error('too many sky masks');
  arr('u8', 'MS_SKYR', range(0, BCY - 1).map(r => rows.includes(r) ? rows.indexOf(r) : 255));
  arr('u8', 'MS_SKYK', kind); arr('u8', 'MS_SKYM', masks.length ? masks : [0]); }

/* ---------------- VRAM: tile 0 empty; the RAM-kept plane tiles, the other plane tiles, the sprites' tiles, the GO seal's
   slot, the clouds' and the sheen's cells, then the game's sprite frames (spr_init) up to the planes' maps ---------------- */
const plane = [...TL.entries()];
const ramT = plane.filter(([, t]) => t.ram), restT = plane.filter(([, t]) => !t.ram);
let v = 1; for (const [, t] of ramT) t.idx = v++; for (const [, t] of restT) t.idx = v++;
const MSV_SPR = v; v += SPT.length;
const SEAL_N = Math.max(...FRAMES.filter(f => f.slot === 'seal').map(f => f.nt)); const MSV_SEAL = v; v += SEAL_N;
const BAND_N = Math.max(...FRAMES.filter(f => f.slot === 'band').map(f => f.nt)); const MSV_BAND = v; v += BAND_N;
const CL_CELLS = 8 * 3; const MSV_CLOUD = v; v += 2 * CL_CELLS;
const MSV_CACHE = v, CACHE_N = 1536 - v;
def('MSV_SPR', MSV_SPR); def('MSV_SEAL', MSV_SEAL); def('MSV_CLOUD', MSV_CLOUD); def('MS_CLCELLS', CL_CELLS); def('MSV_BAND', MSV_BAND); def('MSV_CACHE', MSV_CACHE); def('MS_CACHEN', CACHE_N);
def('MS_RAMT', ramT.length + SPR_RAM.length); def('MS_RAMP', ramT.length);   // RAM: the plane tiles (VRAM 1..), then the seal's
console.log('tiles: plane', plane.length, '(in RAM', ramT.length + ')', 'sprites', SPT.length, 'seal frames', SPR_RAM.length, '(slot', SEAL_N + ')', 'cache left', CACHE_N);
if (CACHE_N < 96) throw new Error('VRAM: only ' + CACHE_N + ' tiles left for the sprite cache');
const W_ = (k, hi) => k == null ? 0 : ((hi ? 0x8000 : 0) | (TL.get(k).pal << 13) | TL.get(k).idx);

/* ---------------- the maps ---------------- */
const BMAP = BK[0].map((k, i) => W_(k, highB[i]));
arr('u16', 'MS_BMAP', BMAP);
// the clouds' rows: the night's plain word of each (the cloud drawn over it ahead, select.c), and for each cloud, x mod 8
// and row the cells (j from (x - 8) >> 3) that have dots
{ const pl = [], jr = [];
  for (let k = 0; k < 2; k++) for (let r = 0; r < CL_R[k]; r++) { const R0 = (CL_T8[k] >> 3) + r, cnt = new Map();
    for (let cx = 0; cx < BCX; cx++) { const w = BMAP[R0 * BCX + cx]; cnt.set(w, (cnt.get(w) || 0) + 1); }
    pl.push([...cnt.entries()].sort((a, b) => b[1] - a[1])[0][0]); }
  for (let k = 0; k < 2; k++) for (let s = 0; s < 8; s++) for (let r = 0; r < CL_R[k]; r++) {
    let ja = 99, jb = -1; for (let j = 0; j < CLW; j++) { let any = 0; for (let y = 0; y < 8; y++) any |= CLBM[k][s][(r * 8 + y) * CLW + j]; if (any) { ja = Math.min(ja, j); jb = Math.max(jb, j); } }
    jr.push(jb < 0 ? 0xFF : ja | (jb << 4)); }
  arr('u16', 'MS_CLPL', pl); arr('u8', 'MS_CLJ', jr); }
{ const o = [], off = []; let prev = BK[0];
  for (let s = 1; s <= NK; s++) { const k = s % NK, cur = BK[k], ch = []; cur.forEach((kk, i) => { if (kk !== prev[i]) ch.push(i, W_(kk, highB[i])); }); off.push(o.length); o.push(ch.length / 2, ...ch); prev = cur; }
  arr('u16', 'MS_TW', o); arr('u16', 'MS_TWO', off); def('MS_NK', NK); }
const WMAP = []; for (let i = 0; i < BCY * WCOLS; i++) WMAP.push(W_(WS[0][i], true));
arr('u16', 'MS_WMAP', WMAP); def('MS_WC0', WC0); def('MS_WCOLS', WCOLS);
// the shoji: for each state, plane B's cells unlike the open window's ((cell, word) pairs), and the window plane's rows
// they cover, whole (state 0: open), written as one run a row
{ const o = [], off = [0];
  let wr0 = 99, wr1 = -1;
  for (let j = 1; j <= NSW; j++) {
    BS[j - 1].forEach((k, i) => { const hi = highB[i] || shoHiB[j - 1][i], w = W_(k, hi); if (w !== BMAP[i]) o.push(i, w); });
    WS[j].forEach((k, i) => { if (W_(k, true) !== WMAP[i]) { const r = (i / WCOLS) | 0; wr0 = Math.min(wr0, r); wr1 = Math.max(wr1, r); } });
    off.push(o.length / 2);
  }
  arr('u16', 'MS_SHD', o); arr('u16', 'MS_SHDO', off);
  const rows = []; for (let j = 0; j <= NSW; j++) for (let r = wr0; r <= wr1; r++) for (let c = 0; c < WCOLS; c++) rows.push(W_(WS[j][r * WCOLS + c], true));
  arr('u16', 'MS_SHW', rows); def('MS_SHR0', wr0); def('MS_SHRN', wr1 - wr0 + 1); }
// the hint: plane A's row cells left of WX, the window plane's right of it, for each nudge
{ const r0 = (HINT_Y - 2 - FY) >> 3, r1 = (HINT_Y + 9 - FY) >> 3, o = [];
  for (let n = 0; n < 2; n++) for (let r = r0; r <= r1; r++) for (let cx = 0; cx < BCX; cx++) o.push(cx < WC0 ? W_(AH[n][r * BCX + cx], true) : W_(WH[n][r * WCOLS + cx - WC0], true));
  arr('u16', 'MS_HINT', o); def('MS_HR0', r0); def('MS_HRN', r1 - r0 + 1); }
// the plaques' blocks: MS_PBI[i][on][variant] -> offset in MS_PBW (rows r0..r1 × MS_PCW); MS_JOINT[p1 on][p2 on]
{ const o = [], idx = new Array(4 * 2 * 2).fill(0), rows = [];
  for (const b of PB) { idx[(b.i * 2 + b.on) * 2 + (b.i === 3 ? b.v : b.i === 1 ? b.v - 1 : 0)] = o.length; for (const k of b.keys) o.push(W_(k, true)); }
  for (let i = 0; i < 4; i++) { const b = PB.find(q => q.i === i); rows.push(b.r0, b.r1); }
  arr('u16', 'MS_PBW', o); arr('u16', 'MS_PBI', idx); arr('u8', 'MS_PBR', rows);
  arr('u16', 'MS_JOINT', JOINT.flatMap(ks => ks.map(k => W_(k, true)))); }
arr('u8', 'MS_PL0', PTOP.map(y => y - 1)); def('MS_PLN', 42);

/* ---------------- sprite tables ---------------- */
arr('s16', 'MS_SP', PARTS.flatMap(p => [p.dx, p.dy, (((p.w - 1) << 2) | (p.h - 1)) << 8, (p.pal << 13) | (p.t + (p.slot === 'seal' ? MSV_SEAL : p.slot === 'band' ? MSV_BAND : MSV_SPR))]));
arr('u16', 'MS_SF', FRAMES.flatMap(f => [f.p0, f.n, f.ram ? f.t0 : 0xFFFF, f.nt]));
for (const f of FRAMES) def('MSF_' + f.name.toUpperCase(), FID[f.name]);
def('MS_NSF', FRAMES.length);

/* ---------------- the tiles, compressed (LZSS: a flag byte for 8 items, 1 = literal, 0 = 12-bit offset, 4-bit length + 3) ---------------- */
// word LZ (src/sel68k.s lz_dec): a flag word for 16 items, 1 = a literal word, 0 = a word: offset - 1 (12 bits, in
// words) << 4 | length - 2 (2..17 words)
function lz(words) {
  const out = [], n = words.length, head = new Map(), chains = new Int32Array(n).fill(-1); let i = 0;
  const key = p => words[p] * 65536 + words[p + 1];
  const ins = p => { if (p + 1 >= n) return; const k = key(p); const h = head.get(k); chains[p] = h == null ? -1 : h; head.set(k, p); };
  while (i < n) {
    const fpos = out.length; out.push(0); let flags = 0;
    for (let b = 0; b < 16 && i < n; b++) {
      let bl = 0, bo = 0;
      if (i + 1 < n) { let p = head.get(key(i)), tries = 0; while (p != null && p >= 0 && i - p <= 4096 && tries++ < 512) { let l = 0; while (l < 17 && i + l < n && words[p + l] === words[i + l]) l++; if (l > bl) { bl = l; bo = i - p; if (l === 17) break; } p = chains[p]; } }
      if (bl >= 2) { out.push(((bo - 1) << 4) | (bl - 2)); for (let q = 0; q < bl; q++) ins(i + q); i += bl; }
      else { flags |= 0x8000 >> b; out.push(words[i]); ins(i); i++; }
    }
    out[fpos] = flags;
  }
  return out;
}
const twords = ws => { const b = []; for (const w of ws) for (const v of w) b.push((v >>> 16) & 0xFFFF, v & 0xFFFF); return b; };
// the chunks: [kind, first tile (VRAM, or RAM index), tiles, offset] — kind 0: sent up to VRAM (through RAM at the
// start), 1: the RAM-kept plane tiles (at the start), 2: the RAM-kept sprite frames (a chunk a frame, after the start)
{ const chunks = [];
  chunks.push([1, 0, ramT.length, lz(twords(ramT.map(([, t]) => t.w)))]);
  const rest = restT.map(([, t]) => t.w).concat(SPT); let v0 = ramT.length + 1;
  for (let i = 0; i < rest.length; i += 256) { const part = rest.slice(i, i + 256); chunks.push([0, v0 + i, part.length, lz(twords(part))]); }
  for (let i = 0; i < SPR_RAM.length; i += 24) { const part = SPR_RAM.slice(i, i + 24); chunks.push([2, ramT.length + i, part.length, lz(twords(part))]); }
  let all = [], meta = [];
  for (const [k, ft, nt, w] of chunks) { meta.push(k, ft, nt, all.length >> 16, all.length & 0xFFFF); all = all.concat(w); }
  arr('u16', 'MS_LZ', all); arr('u16', 'MS_LZC', meta); def('MS_NLZ', chunks.length); def('MS_NLZ0', chunks.filter(c => c[0] !== 2).length);
  console.log('compressed tiles', all.length * 2, 'bytes (of', (ramT.length + SPR_RAM.length + rest.length) * 32 + ')'); }
arr('u16', 'MS_PAL', [0, 1].flatMap(p => PPAL[p].map((l, i) => i === 0 || l == null ? 0 : PO.mdWord(l))));
{ const e = []; for (let m = 0; m < 256; m++) { let v = 0; for (let b = 0; b < 8; b++) if (m & (0x80 >> b)) v |= 0xF << ((7 - b) * 4); e.push(v >>> 0); } arr('u32', 'MS_EXP', e); }

/* ---------------- out ---------------- */
fs.writeFileSync(path.join(OUT, 'modesel.h'), '/* generated by tools/modesel.js */\n#ifndef MODESEL_H\n#define MODESEL_H\n#include "md.h"\n' + H + '#endif\n');
fs.writeFileSync(path.join(OUT, 'modesel.c'), '/* generated by tools/modesel.js */\n#include "modesel.h"\n' + C);
module.exports.preview = { TL, BMAP, WMAP, ALLP, SPT, PARTS, FRAMES };
console.log('modesel.c', C.length, 'chars');
