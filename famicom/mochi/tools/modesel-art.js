// PETTANTAN! (Famicom): the mode select's pictures, drawn by the arcade version's own helpers (bitbox/js/modesel.js,
// bitbox/js/stagecard.js and the art of bitbox/games/mochi/select.js) at the Famicom's layout (256 wide: smaller moon
// window, plaques 160 wide, the texts on the 8-dot grid so the letters share tiles). Prints JSON for tools/modesel.py:
//   { W, H, geo: {...}, layers: { name: "256*240 palette letters, '.' = nothing" } }
// Run through megadrive/mochi/tools/mdart.js (the arcade code against a fake canvas that records palette letters).
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const { load, FCanvas } = require('../../../megadrive/mochi/tools/mdart.js');
const A = load(), D = A.BB.D;
vm.runInContext(fs.readFileSync(path.join(__dirname, '../../../bitbox/js/stagecard.js'), 'utf8'), A.sb);
vm.runInContext(fs.readFileSync(path.join(__dirname, '../../../bitbox/js/modesel.js'), 'utf8'), A.sb, { filename: 'modesel.js' });
const K = A.sb.BBCard, SL = A.sb.BBSel;

const W = 256, H = 240;
// the moon window and the plaques (Famicom pixels; select.js: CX 263, CY 100, R 48, plaques 184 x 40 from 22, 38)
const CX = 216, CY = 100, R = 33, RW = 6;
const X0 = 8, Y0 = 32, CW = 160, CH = 40, PITCH = 48;
const GY = CY + 18;                 // the hill's top inside the window (the scenes stand on it)
// (the veranda in the last row of attribute blocks: the plaques fill the ones above). The TV shows lines 8-231 only
// (the site's player crops the same: arcade/retro/app.js view), so the title's outline starts at line 9 and the hint
// fills the veranda's visible lines 224-231 (its letters 224-230, the shadow on the floor): no lit edge above it,
// there is no line to spare for one (こあ2 2026-12-15「ファミコン、文字の下側が切れてる」)
const VER_Y = 224, HINT_Y = 224, TITLE_Y = 11;
const RIB_Y = 150, BEST_Y = 168;    // the ribbon (its text on row 19) and the best score line (row 21)
const MOON = { x: CX + 3, y: CY - 5, r: 26 };   // (big behind the hill, as the arcade's)

const cv = () => new FCanvas(W, H);
const draw = fn => { const c = cv(), prev = D.use(c.ctx); try { fn(c.ctx); } finally { D.use(prev); } return c; };
const inside = (x, y) => { const dx = x + 0.5 - CX, dy = y + 0.5 - CY; return dx * dx + dy * dy <= R * R; };
const susuki = (x, y, h, sw, c, c2) => { for (let k = 0; k < h; k++) D.px(x + Math.round(sw * k / h), y - k, c); D.rect(x + sw - 1, y - h - 3, 2, 4, c2); D.px(x + sw + 1, y - h - 2, c2); };
const rows = (c) => { let s = ''; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const l = c.get(x, y); s += l == null ? '.' : l; } return s; };

/* ---- select.js art(), at this R: the ring, the moon, the shoji panel ---- */
const ring = draw(() => {
  for (let y = CY - R - RW; y <= CY + R + RW; y++) for (let x = CX - R - RW; x <= CX + R + RW; x++) {
    const dx = x + 0.5 - CX, dy = y + 0.5 - CY, d = Math.sqrt(dx * dx + dy * dy);
    if (d > R + RW || d < R) continue;
    const a = Math.atan2(dy, dx);
    let k = d > R + RW - 1 ? 'f' : d < R + 1 ? 'm' : d < R + 2 ? 'n' : 'e';
    if (k === 'e') { if (dy < -d * 0.55 && d > R + 4) k = 'd'; else if (dy > d * 0.6 && d > R + 3) k = 'f'; if (((a * 18 + d * 0.7) | 0) % 9 === 0) k = 'd'; }
    D.px(x, y, k);
  }
});
const winInside = draw(() => {
  D.rect(CX - R, CY - R, R * 2, R * 2, '2');
  // the moon: the pale disc with soft craters (select.js's, scaled to r)
  const m = MOON, s = m.r / 48;
  for (let y = -m.r; y <= m.r; y++) for (let x = -m.r; x <= m.r; x++) if ((x + 0.5) ** 2 + (y + 0.5) ** 2 <= m.r * m.r) D.px(m.x + x, m.y + y, 'D');
  const crater = (cx, cy, r) => { cx = m.x - m.r + Math.round(cx * s); cy = m.y - m.r + Math.round(cy * s); r = Math.max(1, Math.round(r * s * 1.2)); for (let yy = -r; yy <= r; yy++) for (let xx = -r; xx <= r; xx++) if (xx * xx + yy * yy <= r * r) D.px(cx + xx, cy + yy, (xx + yy < -r * 0.6) ? 'D' : 'E'); };
  crater(30, 34, 6); crater(62, 26, 4); crater(70, 54, 5); crater(40, 64, 3); crater(22, 54, 2);
  // the hill and its grass
  D.rect(CX - R, GY, R * 2, R, 'k'); D.rect(CX - R, GY, R * 2, 1, 'j');
  for (let k = 0; k < 7; k++) susuki(CX - R + 6 + k * 10, GY + 1, 6 + (k * 3) % 5, 0, 'j', 'F');
});
const clipIn = c => { const o = cv(); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (inside(x, y) && c.get(x, y) != null) o.set(x, y, c.get(x, y)); return o; };
const over = (...cs) => { const o = cv(); for (const c of cs) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const l = c.get(x, y); if (l != null) o.set(x, y, l); } return o; };

/* ---- the night: the sky, stars (on the 8-dot grid's few spots: few tiles), the veranda and its grass ---- */
const PLQ = i => ({ x: X0, y: Y0 + i * PITCH });
const busy = (x, y) => (x >= X0 - 2 && x < X0 + CW + 2 && y >= Y0 - 2 && y < Y0 + 3 * PITCH + CH + 2) || (Math.hypot(x - CX, y - CY) < R + RW + 3) || y < 44 || y > 140 && x > 160;
const STARS = [];
for (let i = 0; i < 46; i++) { const x = (i * 97 + 13) % W, y = 8 + (i * 53 + 7) % 200; if (!busy(x, y) && y < VER_Y - 22) STARS.push({ i, x: (x & ~7) + [2, 5, 3, 6][i & 3], y: (y & ~7) + [3, 1, 5, 2][(i >> 2) & 3] }); }
const night = (tw) => draw(() => {
  D.rect(0, 0, W, H, '1');
  D.rect(0, 0, W, 18, '0'); K.dith(0, 18, W, 6, '0', 12); K.dith(0, 24, W, 8, '0', 5);   // (the dark top only in the title's rows: '0' is the night under the plaques)
  for (const s of STARS) { const on = (tw + s.i) % 3; if (s.i % 5 === 0) { D.px(s.x, s.y, on ? '7' : '9'); if (on === 2) { D.px(s.x - 1, s.y, '9'); D.px(s.x + 1, s.y, '9'); D.px(s.x, s.y - 1, '9'); D.px(s.x, s.y + 1, '9'); } } else if (on) D.px(s.x, s.y, '9'); }
  D.rect(0, VER_Y, W, H - VER_Y, 'f'); for (let x = 0; x < W; x += 32) D.rect(x, VER_Y, 1, H - VER_Y, '0');
  for (let k = 11; k < 16; k++) susuki(5 + k * 16 + [0, 3, 1, 4][k & 3], VER_Y, [9, 13, 8, 11][k & 3], (tw & 1) && (k & 3) === 1 ? 1 : 0, 'I', 'F');   // (a 64-dot repeat: few tiles)
});
const title = draw(() => K.big('SELECT MODE', X0 + CW / 2, TITLE_Y, { s: 2, fill: ['l', 'l', 'm', 'm', 'n', 'n', 'o'], hi: '7', ol: 'f', ol2: '1', sh: '0', sd: 1, a: 'c' }));
const hint = nud => draw(() => SL.hint(W / 2, HINT_Y, 'E', nud << 4, 'A / START = GO', 'f'));

/* ---- the plaques: lacquer (not chosen) and washi (chosen). The name (2x) and the first line at the same dots in both,
   so those rows' tiles are the same and only the palette changes; the washi adds its wave strip, the second line and
   the seal's square (its stars are sprites) ---- */
const MODES = [
  // (the continues are under the window now, not on the plaques: こあ2 2026-12-15, ARCADE has NORMAL's)
  { name: 'EASY', ic: 'heart', l1: 'GENTLE YOKAI', l2: '5 LIVES, 1 ROUND', lv: 1 },
  { name: 'NORMAL', ic: 'heart', l1: 'THE FULL GAME', l2: 'ROUNDS GET FASTER', lv: 2 },
  { name: 'ARCADE', ic: 'skull', l1: '+ KASA-OBAKE', l2: 'FOR EXPERTS', lv: 3 },
  { name: 'TUTORIAL', ic: 'book', l1: 'LEARN BY PLAYING', l2: '10 SHORT LESSONS', lv: 0 }];
const strip = (() => { const gm = Object.create(A.G); gm.lang = 'en'; gm.S = {}; return gm.cardStrip(); })();
const SEAL = { dx: CW - 21, dy: 3, w: 18 };
const plaque = (i, on) => draw(() => {
  const r = MODES[i], { x, y } = PLQ(i);
  if (on) {
    SL.box(x, y, CW, CH, 'D', '7', 'E', 'f');
    D.g.drawImage(strip, 0, 0, CW - 2, 4, x + 1, y + 1, CW - 2, 4); D.rect(x + 1, y + 5, CW - 2, 1, 'q');
    D.text(r.name, x + 8, y + 8, 'q', { s: 2, sh: 'E' });
    SL.icon(r.ic, x + 8, y + 25, r.ic === 'skull' ? 'f' : 'q', r.ic === 'heart' ? 's' : 'D');
    D.text(r.l1, x + 16, y + 25, 'f', { sh: false });
    D.text(r.l2, x + 8, y + 32, 'F', { sh: false });
  } else {
    SL.box(x, y, CW, CH, 'I', 'H', '1', '0'); D.rect(x + 2, y + 2, CW - 4, 1, 'v');
    D.text(r.name, x + 8, y + 8, '8', { s: 2, sh: '1' });
    SL.icon(r.ic, x + 8, y + 25, '9'); D.text(r.l1, x + 16, y + 25, '9', { sh: false });
    if (r.lv) SL.stars(x + CW - 6 - r.lv * 8, y + 1, r.lv, r.lv, '9', '9');   // (in the plaque's top row: the washi rewrites it)
  }
  const c = on ? 'm' : 'F'; D.px(x + 2, y + 2, c); D.px(x + CW - 3, y + 2, c); D.px(x + 2, y + CH - 3, c); D.px(x + CW - 3, y + CH - 3, c);
});

/* ---- under the window: the mode's name on a ribbon (text on row 19, from a column), BEST / NEW! / CLEARED! ---- */
const ribbon = i => draw(() => {
  // one width for all (the longest name's): its ends are the same tiles; the name centred in it on the 8-dot grid,
  // its letters and the band's lower edge on one row of tiles (row 19), the band's top on row 18's last two lines
  const name = MODES[i].name, tw = D.tw(name), w = D.tw('TUTORIAL') + 8, rx = CX - (w >> 1), h = 10, T = 4;
  const tx = rx + 4 + (((D.tw('TUTORIAL') - tw) >> 1) & ~7);
  D.rect(rx, RIB_Y, w, h, 'q'); D.rect(rx, RIB_Y, w, 1, 'p'); D.rect(rx, RIB_Y + h - 1, w, 1, 'r');
  for (let k = 0; k < T; k++) { D.rect(rx - T + k, RIB_Y + k + 1, T - k, 1, 'r'); D.rect(rx - T + k, RIB_Y + h - 2 - k, T - k, 1, 'r'); D.rect(rx + w, RIB_Y + k + 1, T - k, 1, 'r'); D.rect(rx + w, RIB_Y + h - 2 - k, T - k, 1, 'r'); }
  D.text(name, tx, RIB_Y + 2, 'D', { sh: false });
});
const BEST_X = (CX - 28) & ~7;    // the crown's column; the six digits follow (the ROM writes them)
const bestLine = draw(() => SL.icon('crown', BEST_X, BEST_Y, 'm', 'n'));
const digits = draw(() => { for (let d = 0; d < 10; d++) D.text(String(d), d * 8, 0, 'm', { sh: '1' }); });
const newL = k => draw(() => D.text('NEW!', CX, BEST_Y, k ? 'l' : 'm', { a: 'c', sh: '1' }));
const clearedL = draw(() => D.text('CLEARED!', CX, BEST_Y, 'B', { a: 'c', sh: '1' }));
// the continues (every mode's 2 here: game_new), two rows under BEST (row 23; CONT.: CONTINUE X 2 is wider than the warm blocks)
const CONT_Y = BEST_Y + 16;
const contLine = draw(() => { const ct = 'CONT. X 2', w = D.tw(ct) + 9, cx = Math.max(176, CX - (w >> 1)); if (cx + w > 256) throw Error('the continues: ' + w + ' dots from ' + cx); SL.icon('heart', cx, CONT_Y, 'm', 'n'); D.text(ct, cx + 9, CONT_Y, 'm', { sh: '1' }); });   // (in the warm attribute blocks: x 176..255, in BEST's colours)

/* ---- the shoji: two panels slide in from the sides over the window's inside (select.js art().sho at this R) ---- */
// panel widths: the panels' inner edges on the 8-dot grid (tiles shared between steps), the last one shut at the centre
const SHO_STEPS = [0, 17, R];
const shoji = sw => clipIn(draw(() => {
  const pw = R + 2;
  const panel = (x0, inner) => {   // inner: the moving edge's x (the lattice is laid from it, so it moves on the grid too)
    D.rect(x0, CY - R, pw, R * 2, 'E'); D.rect(x0 + 1, CY - R, pw - 2, R * 2, 'D');
    for (let x = inner % 8; x < W; x += 8) if (x >= x0 && x < x0 + pw) D.rect(x, CY - R, 1, R * 2, 'F');
    for (let y = 0; y < R * 2; y += 16) D.rect(x0, CY - R + y, pw, 1, 'F');
    D.rect(x0, CY - R, 2, R * 2, 'e'); D.rect(x0 + pw - 2, CY - R, 2, R * 2, 'e'); };
  if (sw > 0) { panel(CX - R - pw + sw, CX - R + sw); panel(CX + R - sw, CX + R - sw); }
}));

const base = (tw, nud) => over(night(tw), clipIn(winInside), ring, title, hint(nud));
const L = {};
for (let tw = 0; tw < 3; tw++) for (let nud = 0; nud < 2; nud++) L['base' + tw + nud] = rows(base(tw, nud));
for (let i = 0; i < 4; i++) { L['pl' + i + 'a'] = rows(plaque(i, false)); L['pl' + i + 'b'] = rows(plaque(i, true)); L['rib' + i] = rows(ribbon(i)); }
L.crown = rows(bestLine); L.cont = rows(contLine); L.digits = rows(digits); L.new0 = rows(newL(0)); L.new1 = rows(newL(1)); L.cleared = rows(clearedL);
SHO_STEPS.forEach((sw, j) => { if (sw) L['sho' + j] = rows(shoji(sw)); });
process.stdout.write(JSON.stringify({ W, H, geo: { CX, CY, R, RW, X0, Y0, CW, CH, PITCH, GY, VER_Y, HINT_Y, RIB_Y, BEST_Y, CONT_Y, BEST_X, MOON, SEAL, SHO_STEPS, modes: MODES }, layers: L }));
