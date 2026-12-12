// PETTANTAN! (Mega Drive): the screens between stages, after the arcade version's design (bitbox/games/mochi/game.js
// drawClear / drawContinue / drawOver, PR #6152), made ahead of time as cell animations.
//   node megadrive/mochi/tools/between.js   -> megadrive/mochi/data/between.c, between.h (+ /tmp/mdt/bt_*.png previews)
// Each screen is drawn with the browser's own pieces (the scroll's paper and rollers, the red lacquer lettering, the
// king's seal, the skewer of dango...) at Mega Drive positions, once for every frame of its animation, and cut into 8×8
// cells in the sprite palettes P2/P3 (the play overlay's colours; tools/gfx.js), each cell taking the one of the two
// that matches it best. The ROM keeps, for each frame, only the cells that changed since the frame before
// (BT_*_EV: t, n, then n pairs of cell (y << 8 | x) and tile (index | palette << 13, 0xFFFF = empty)), and copies
// them into the overlay canvas (src/draw.c bt_play). What moves smoothly or changes with the game (Pyon, the numbers,
// the texts) is drawn at run time on top. Run again when gfx.js changes the sprite palettes.
const fs = require('fs'), path = require('path'), vm = require('vm');
const { load, FCanvas } = require('./mdart.js');
const PO = require('./palopt.js');
const png = require('./png.js');
const A = load(), D = A.BB.D, G = A.G;
PO.setPal(A.PAL);
vm.runInContext(fs.readFileSync(path.join(__dirname, '../../../bitbox/js/stagecard.js'), 'utf8'), A.sb);
const K = A.sb.BBCard;
const OUT = path.join(__dirname, '../data'), PREV = '/tmp/mdt'; fs.mkdirSync(PREV, { recursive: true });

// the sprite palettes, as letters by index (read back from the generated gfx.c)
const gfxc = fs.readFileSync(path.join(OUT, 'gfx.c'), 'utf8');
const PW = gfxc.match(/PAL_SPR\[32\] = \{([^}]*)\}/)[1].split(',').map(Number);
const SL = [0, 1].map(p => PW.slice(p * 16, p * 16 + 16).map((w, i) => i === 0 ? null : Object.keys(A.PAL).find(l => PO.mdWord(l) === w)));
const near = (l, s) => { const i = s.indexOf(l); if (i > 0) return [i, 0]; let b = 1, bd = 1e9; for (let k = 1; k < 16; k++) { if (!s[k]) continue; const d = PO.dist(l, s[k]); if (d < bd) { bd = d; b = k; } } return [b, bd]; };

/* ---------------- tiles ---------------- */
const tiles = [], tkey = new Map();
let PALS = SL;   // the palettes (as letters by index) cells are cut in: P2 and P3, or a screen's own P3 (THE END: all four)
let PBASE = 2;   // the hardware palette of PALS[0]
function cellOf(cv, x0, y0) {   // -> null (empty) or { words, pal }
  let any = false; for (let y = 0; y < 8 && !any; y++) for (let x = 0; x < 8; x++) if (cv.get(x0 + x, y0 + y) != null) { any = true; break; }
  if (!any) return null;
  let best = 0, be = 1e18;
  for (let p = 0; p < PALS.length; p++) { let e = 0; for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const l = cv.get(x0 + x, y0 + y); if (l != null) e += near(l, PALS[p])[1]; } if (e < be) { be = e; best = p; } }
  const w = []; for (let y = 0; y < 8; y++) { let v = 0; for (let x = 0; x < 8; x++) { const l = cv.get(x0 + x, y0 + y); v = (v << 4) | (l == null ? 0 : near(l, PALS[best])[0]); } w.push(v >>> 0); }
  return { w, pal: best };
}
function tileRef(c) {
  if (!c) return 0xFFFF;
  const k = c.w.join(','); let i = tkey.get(k);
  if (i == null) { i = tiles.length; tiles.push(c.w); tkey.set(k, i); }
  return i | ((PBASE + c.pal) << 13);   // (the hardware palette: bits 13..14)
}

/* ---------------- a screen: its canvas rectangle (cells), and a picture for each frame ---------------- */
let YOFF = 0;   // the pictures' y of the Mega Drive's top line (16: drawn in the arcade's screen coordinates)
function stream(name, cx, cy, cw, ch, frames, draw) {   // frames: the t values, in order; draw(t) -> FCanvas
  const ev = []; let prev = new Array(cw * ch).fill(0xFFFF), n = 0, prevImg = null;
  for (const t of frames) {
    const cv = draw(t), cur = [];
    for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) cur.push(tileRef(cellOf(cv, (cx + x) * 8, (cy + y) * 8 + YOFF)));
    const ch_ = []; cur.forEach((r, i) => { if (r !== prev[i]) ch_.push(((i / cw | 0) << 8) | (i % cw), r); });
    if (ch_.length) { ev.push(t, ch_.length / 2, ...ch_); n += ch_.length / 2; }
    prev = cur; prevImg = cv;
  }
  ev.push(0xFFFF);
  console.log(name.padEnd(8), 'tiles so far', tiles.length, 'frames', frames.length, 'cell writes', n, 'events', ev.length * 2, 'bytes');
  return { name, cx, cy, cw, ch, ev };
}
/* ---------------- a planned screen: its tiles go into VRAM ahead of time, a few a frame, and stay there ----------------
   The V-blank moves only ~2.5 KB (~80 tiles) a frame, so copying every changed cell's tile (the canvas way) cannot keep up
   with a scroll unrolling or a seal slamming down. Here the tool knows every frame in advance: it gives each distinct
   tile of the screen a VRAM slot (from the screen's pool) for as long as it is on screen, sends it up to B a frame
   before it is first needed (from tUp on, while the slot is free), and the frames themselves are only plane A map
   words (BT_*_PL: t, uploads (first tile in BT_UP, VRAM tile, count), map runs (cell y << 8 | x, count, words: 0 = the
   play's own cell)). Rectangles of cells that the game draws on (texts, numbers, the incense) are canvases instead
   ("regions": from their time on their cells are the canvas's, filled in ahead from the region's stream). */
const UP = [];   // the uploaded tiles in the order they go up (a frame's runs are consecutive here: one DMA each)
const upStats = [];
function plan(name, o) {
  const { cx, cy, cw, ch, B } = o, [pv, pn] = o.pool, regions = o.regions || [];
  const reg = (x, y, t) => regions.find(r => t >= r.from && x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h);
  const words = new Map();
  const F = o.times.map(t => {
    const cv = o.draw(t), cells = [];
    for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) {
      const ax = cx + x, ay = cy + y;
      if (reg(ax, ay, t)) { cells.push(undefined); continue; }
      const c = cellOf(cv, ax * 8, ay * 8 + YOFF); if (!c) { cells.push(null); continue; }
      const k = c.w.join(',') + '/' + c.pal; words.set(k, c); cells.push(k);
    }
    return { t, cells, cv };
  });
  // each tile's time on screen: [first, end) (end: the first frame without it; Infinity: still there at the end)
  const life = new Map();
  F.forEach((f, i) => { const nt = i + 1 < F.length ? F[i + 1].t : Infinity; for (const k of new Set(f.cells)) if (k) { const l = life.get(k); if (!l) life.set(k, { first: f.t, end: nt }); else l.end = nt; } });
  // residency: slots, uploads
  const slotOf = new Map(), slotKey = new Array(pn).fill(null), slotEnd = new Array(pn).fill(-Infinity);
  if (o.init) for (const [k, sl] of o.init.slotOf) { if (life.has(k)) { slotOf.set(k, sl); slotKey[sl] = k; slotEnd[sl] = life.get(k).end; } }
  if (o.init) for (const sl of o.init.keep || []) { slotEnd[sl] = Infinity; }   // (slots the screen before still shows, outside these frames' cells)
  const queue = [...life.entries()].filter(([k]) => !slotOf.has(k)).sort((a, b) => a[1].first - b[1].first);
  const ups = new Map();   // t -> [[key, slot]]
  let cursor = 0, qi = 0; const t1 = F[F.length - 1].t;
  for (let t = o.tUp; t <= t1; t++) {
    let n = 0;
    while (qi < queue.length && n < B) {
      const [k, l] = queue[qi];
      let sl = -1; for (let j = 0; j < pn; j++) { const s2 = (cursor + j) % pn; if (slotEnd[s2] <= t) { sl = s2; break; } }
      if (sl < 0) break;
      if (l.first < t) throw new Error(`${name}: tile needed at t ${l.first} not up by then (pool ${pn}, ${B} a frame)`);
      slotOf.set(k, sl); slotKey[sl] = k; slotEnd[sl] = l.end; cursor = sl + 1;
      (ups.get(t) || ups.set(t, []).get(t)).push([k, sl]); qi++; n++;
    }
    upStats.push(n);
  }
  if (qi < queue.length) throw new Error(`${name}: ${queue.length - qi} tiles never went up`);
  // the events
  const ev = []; let prev = o.init ? o.init.words.slice() : new Array(cw * ch).fill(0), nUp = 0, nMap = 0, maxUp = 0, maxMap = 0;
  const fAt = new Map(F.map(f => [f.t, f]));
  for (let t = o.tUp; t <= t1; t++) {
    const up = (ups.get(t) || []).sort((a, b) => a[1] - b[1]), runs = [];
    for (const [k, sl] of up) { const r = runs[runs.length - 1]; if (r && r[1] + r[2] === pv + sl) r[2]++; else runs.push([UP.length, pv + sl, 1]); UP.push(words.get(k).w); }
    const f = fAt.get(t), mruns = [];
    if (f) {
      const cur = f.cells.map((k, i) => k === undefined ? undefined : k === null ? 0 : (0x8000 | ((PBASE + words.get(k).pal) << 13) | (pv + slotOf.get(k))));
      for (let y = 0; y < ch; y++) {
        let run = null, gap = 0;
        for (let x = 0; x < cw; x++) {
          const i = y * cw + x, w = cur[i], changed = w !== undefined && w !== prev[i];
          if (changed) { if (run && gap <= 2) { for (let g = x - gap; g < x; g++) run.w.push(prev[y * cw + g]); run.w.push(w); } else { run = { c: ((cy + y) << 8) | (cx + x), w: [w] }; mruns.push(run); } gap = 0; }
          else if (run) { gap++; if (w === undefined || gap > 2) { run = null; } }
          if (w !== undefined) prev[i] = w;
        }
      }
      // (a gap cell copied along must be a planner cell: runs are cut at region cells above)
    }
    if (!runs.length && !mruns.length) continue;
    ev.push(t, runs.length); for (const r of runs) ev.push(...r);
    ev.push(mruns.length); for (const r of mruns) ev.push(r.c, r.w.length, ...r.w);
    const nm = mruns.reduce((a, r) => a + r.w.length, 0); nUp += up.length; nMap += nm; maxUp = Math.max(maxUp, up.length); maxMap = Math.max(maxMap, nm);
  }
  ev.push(0x7FFF);   // (the end: times are signed, uploads can come before the screen's frame 0)
  const peak = Math.max(...F.map(f => new Set(f.cells.filter(k => k)).size));
  console.log(name.padEnd(8), `tiles ${life.size} (on screen at once ≤ ${peak}, pool ${pn}), uploads ${nUp} (≤ ${maxUp}/frame), map words ${nMap} (≤ ${maxMap}/frame), ${ev.length * 2} bytes`);
  // the regions' own streams (canvas cells): their picture at from, sent stage frames ahead, then the changes
  const rs = regions.map(r => {
    const rev = []; let rprev = null;
    const picAt = tt => { const f = F.filter(g => g.t <= tt).pop() || F[0], out = []; for (let y = 0; y < r.h; y++) for (let x = 0; x < r.w; x++) out.push(tileRef(cellOf(f.cv, (r.x + x) * 8, (r.y + y) * 8 + YOFF))); return out; };
    for (const tt of [r.from].concat(F.map(f => f.t).filter(t => t > r.from))) {
      const cur = picAt(tt), chg = [];
      cur.forEach((v, i) => { if (rprev ? v !== rprev[i] : v !== 0xFFFF) chg.push(((i / r.w | 0) << 8) | (i % r.w), v); });
      if (chg.length) rev.push(tt === r.from ? Math.max(0, r.from - (r.stage || 0)) : tt, chg.length / 2, ...chg);
      rprev = cur;
    }
    rev.push(0xFFFF);
    console.log('  region', r.name.padEnd(6), `${r.w}×${r.h} from ${r.from}: ${rev.length * 2} bytes`);
    return { name: r.name, ev: rev };
  });
  const last = F[F.length - 1];
  return { name, ev, rs, state: { slotOf, words: prev, last } };
}
// a picture drawn with the browser's pieces; g is the game object the pieces are methods of
function pic(fn) { const cv = new FCanvas(320, 240), prev = D.use(cv.ctx), g = Object.create(G); try { fn(g); } finally { D.use(prev); } return cv; }
const save = (cv, f) => { const b = []; for (let y = 0; y < 224; y++) for (let x = 0; x < 320; x++) { const l = cv.get(x, y); const h = l == null ? '#282840' : A.PAL[l]; b.push(parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)); } png.write(f, 320, 224, Buffer.from(b)); };

/* ---------------- STAGE CLEAR: the IOU scroll (draw.c draw_clear) ----------------
   The arcade's scroll (280 × 128 at y 50) made 96 tall to fit the overlay's 496 tiles: canvas cells x 2..37, y 6..18.
   Paper x 20..300, y 52..148; the rollers sit each in one cell (x 16..24, 296..304) as it unrolls from the middle a cell
   a side at a time. Inside: STAGE n (run time) at 69, CLEAR! 78..103 bouncing in letter by letter, the king nodding at
   the right, the skewer at the left under Pyon (a sprite, run time), the ledger (run time) in the middle, the PAID seal. */
const CL = { textY: 69, ledX: 138, ledY: 104, cx: 2, cy: 6, cw: 36, ch: 13, y0: 52, y1: 148, letY: 78, kingX: 254, kingY: 69, skX: 68, skY: 108, sealX: 270, sealY: 116, sealR: 15 };
const CLEAR_STY = { s: 3, fill: ['p', 'p', 'q', 'q', 'q', 'r', 'r'], hi: 't', ol: 'f', ol2: 'D', sh: 'E', sd: 2, a: 'c' };
function clearHw(t) { const hw = Math.round(140 * K.out(K.k(t, 24, 44))); if (hw < 4) return 0; return Math.min(140, 156 - 8 * Math.round((156 - hw) / 8)); }   // the roller on a cell
function clearPic(t, seal, st) {   // st: the stage (1..5) whose STAGE n is written on it, 0 = none (later rounds: run time)
  return pic(g => {
    const hw = clearHw(t); if (!hw) return;
    const x0 = 160 - hw, x1 = 160 + hw, { y0, y1 } = CL;
    g.scrollPaper(x0, x1, y0, y1, 3);
    if (st) D.text('STAGE ' + st, 160, CL.textY, 'e', { a: 'c', sh: false });
    if (st && t > 90) { D.text(A.STAGES[st - 1].name, CL.ledX, CL.ledY, 'F', { sh: false }); D.text('BONUS', CL.ledX, CL.ledY + 9, 'f', { sh: false }); }   // the ledger's fixed words (its numbers: run time)
    K.big('CLEAR!', 160, CL.letY, Object.assign({}, CLEAR_STY, { fx: i => { const k = K.k(t, 36 + i * 3, 50 + i * 3); return k <= 0 ? { hide: 1 } : { dy: -(1 - K.bounce(k)) * 18 }; } }));
    if (t > 40) { D.spr(t > 60 && t < 140 && (t >> 3) & 1 ? 'king1' : 'king0', CL.kingX, CL.kingY); g.skewer(CL.skX, CL.skY, K.k(t, 56, 80), 2); }
    if (seal != null) g.sealRound(CL.sealX, CL.sealY, CL.sealR, ['PAID'], seal);
    D.g.restore();
    g.scrollRollers(x0, x1, y0, y1);
  });
}
const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
// the text row (STAGE n / ROUND r  STAGE n, under the bouncing letters) and the ledger are canvases (run time)
const CL_REG = [{ name: 'cltext', x: 11, y: 8, w: 18, h: 2, from: 0 }, { name: 'ledger', x: 17, y: 13, w: 14, h: 4, from: 91, stage: 30 }];
const CL_POOL = 404;   // VRAM: the plan's tiles VT_TEXT + 0..403, the text row's canvas 404..439, the ledger's 440..495
const PL_CLEAR = plan('clear', { cx: CL.cx, cy: CL.cy, cw: CL.cw, ch: CL.ch, times: range(0, 141), draw: t => clearPic(t, null, 0), pool: [0, CL_POOL], B: 24, tUp: 0, regions: CL_REG });
// the text row's plain paper (before the letters come): the run-time STAGE n goes under the letters (draw.c cl_text)
const CL_BASE = (() => { const r = CL_REG[0], cv = clearPic(30, null, 0), o = []; for (let y = 0; y < r.h; y++) for (let x = 0; x < r.w; x++) o.push(tileRef(cellOf(cv, (r.x + x) * 8, (r.y + y) * 8))); return o; })();
// the seal, slammed down when the bonus has been counted in (t from clearT, at least 231): its tiles go up from t 142
const SEAL_PRE = 20;
const PL_SEAL = plan('seal', { cx: CL.cx, cy: CL.cy, cw: CL.cw, ch: CL.ch, times: range(-SEAL_PRE, 6), draw: d => clearPic(141, d < 0 ? null : K.k(d, 0, 6), 0), pool: [0, CL_POOL], B: 24, tUp: -SEAL_PRE,
  regions: CL_REG.map(r => Object.assign({}, r, { from: -1000 })), init: PL_CLEAR.state });
{ const e = PL_SEAL.ev, pre = [], post = []; let i = 0;
  while (e[i] !== 0x7FFF) { let j = i + 2 + e[i + 1] * 3; const nm = e[j]; j++; for (let k = 0; k < nm; k++) j += 2 + e[j + 1]; (e[i] < 0 ? pre : post).push(e[i] < 0 ? e[i] + 142 + SEAL_PRE : e[i], ...e.slice(i + 1, j)); i = j; }
  PL_SEAL.pre = { name: 'sealpre', ev: pre.concat(0x7FFF) }; PL_SEAL.ev = post.concat(0x7FFF); }
save(clearPic(141, 1, 1), PREV + '/bt_clear.png'); save(clearPic(44, null, 1), PREV + '/bt_clear44.png');

/* a set of pictures of one rectangle of cells (a digit, a tablet swinging): the ROM copies a whole picture in when it
   changes (BT_*_PIC: cx, cy, cw, ch, then cw × ch tile refs for each picture) */
function pics(name, cx, cy, cw, ch, draws) {   // (the same picture twice is kept once: BT_*_IX gives each draw's picture)
  const out = [cx, cy, cw, ch], seen = new Map(), ix = [];
  for (const d of draws) {
    const cv = d(), refs = []; for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) refs.push(tileRef(cellOf(cv, (cx + x) * 8, (cy + y) * 8 + YOFF)));
    const k = refs.join(','); if (!seen.has(k)) { seen.set(k, seen.size); out.push(...refs); } ix.push(seen.get(k));
  }
  console.log(name.padEnd(8), 'pictures', draws.length, '(' + seen.size + ' different)', (out.length * 2) + ' bytes', 'tiles so far', tiles.length);
  return { name, ev: out, pic: 1, ix };
}
// a screen's own P3 (it replaces the sprites' P3 while the screen is up: the play's sprites are not drawn then). Slots
// 1 and 13..15 stay ('1', and the HUD's text colours); the rest go to the colours its pictures use most that P2 lacks.
function ownP3(cvs, keep) {
  const H = {}; for (const cv of cvs) for (const l of cv.buf) if (l != null && SL[0].indexOf(l) < 1) H[l] = (H[l] || 0) + 1;
  const pick = (keep || []).concat(Object.keys(H).sort((a, b) => H[b] - H[a])).filter((l, i, a) => a.indexOf(l) === i && SL[1].slice(13).indexOf(l) < 0 && l !== '1').slice(0, 11);
  const p = [null, '1'].concat(pick); while (p.length < 13) p.push('1'); return p.concat(SL[1].slice(13));
}

/* ---------------- CONTINUE?: the arcade's drawContinue (draw.c draw_continue), in the arcade's screen coordinates ----
   Canvas ov: cells x 9..30, y 2..18 (the plaque on its strings, the rope with the two votive tablets); canvas ov2:
   x 29..33, y 12..22 (the brass censer; the incense stick is drawn on it at run time). Pyon, the smoke, CREDIT n and the
   arrow are sprites / run time. The plaque, tablets and censer drop in over 18 frames (one stream a canvas); then the
   digit (with its pop each second) and the tablets (the chosen one swinging) are pictures. */
YOFF = 16;
const CO = { cx: 9, cy: 2, cw: 22, ch: 17, c2x: 29, c2y: 12, c2w: 5, c2h: 11 };
function contPic(t, o) {
  return pic(g => {
    const OY = 16, n = o.n != null ? o.n : Math.max(0, 9 - Math.floor(t / 60)), cs = o.cs || 0;
    const k = K.out(K.k(t, 0, 18)), yo = Math.round((1 - k) * 30 / 8) * 8;   // in whole cells: the same tiles, only the map moves (the V-blank could not send a new set of tiles a frame)
    const px = 76, py = 34 - yo, pw = 168, ph = 74;
    if (o.plaque) {
      for (const rx of [px + 30, px + pw - 31]) D.rect(rx, OY, 1, py - OY, 'F');
      D.rect(px + 3, py + 3, pw, ph, '0'); D.rect(px, py, pw, ph, 'e'); D.rect(px + 2, py + 2, pw - 4, ph - 4, 'd'); D.rect(px + 4, py + 4, pw - 8, ph - 8, 'c');
      for (let i = 0; i < 7; i++) D.rect(px + 8 + ((i * 41) % (pw - 40)), py + 10 + i * 8, 14 + (i * 5) % 12, 1, 'd');
      D.rect(px, py, pw, 1, 'b'); D.rect(px, py + ph - 1, pw, 1, 'f');
      for (const [nx, ny] of [[px + 6, py + 6], [px + pw - 7, py + 6], [px + 6, py + ph - 7], [px + pw - 7, py + ph - 7]]) { D.rect(nx - 1, ny - 1, 3, 3, 'n'); D.px(nx - 1, ny - 1, 'l'); }
      K.big('CONTINUE?', 160, py + 9, { s: 2, fill: ['D', 'D', 'a', 'a', 'G', 'b', 'b'], ol: 'f', sh: 'e', sd: 1, a: 'c' });
      if (!o.noDigit) {
        const f = o.pop != null ? 0 : (t % 60) / 60, pop = o.pop != null ? o.pop / 4 : f < 0.1 ? (1 - f / 0.1) : 0, late = n <= 3;
        K.big(String(n), 160, py + 30 - Math.round(pop * 4), { s: 5, fill: late ? ['p', 'p', 'q', 'q', 'q', 'r', 'r'] : ['l', 'l', 'm', 'm', 'n', 'n', 'o'], hi: late ? 't' : 'D', ol: 'f', ol2: late ? 'D' : 'e', sh: '0', sd: 2, a: 'c' });
      }
    }
    if (o.censer) {
      const cx = 252, cy = 178 - yo;
      D.rect(cx - 13, cy - 2, 27, 3, 'n'); D.rect(cx - 12, cy + 1, 25, 8, 'm'); D.rect(cx - 10, cy + 9, 21, 3, 'n'); D.rect(cx - 12, cy + 1, 25, 1, 'l'); D.rect(cx - 9, cy + 12, 3, 3, 'o'); D.rect(cx + 7, cy + 12, 3, 3, 'o');
      for (let x = cx - 8; x < cx + 9; x += 4) D.px(x, cy + 5, 'o');
      D.rect(cx - 9, cy - 3, 19, 1, 'E');
      for (let i = 0; i < 4; i++) D.px(cx - 6 + i * 4, cy - 4, 'E');
      if (o.stick) { const len = Math.round(52 * Math.max(0, 1 - t / 600)); D.rect(cx, cy - 3 - len, 1, len, 'i'); D.rect(cx + 1, cy - 3 - len, 1, len, 'j'); const tip = cy - 4 - len; D.rect(cx, tip, 2, 2, (t >> 2) & 1 ? 'p' : 'o'); D.px(cx, tip - 1, 'l'); }
    }
    const ry = 126 - yo;
    if (o.rope) for (let x = 70; x < 212; x += 2) D.px(x, ry + Math.round(Math.sin((x - 70) / 142 * Math.PI) * 4), (x >> 1) & 1 ? 'm' : 'n');
    [['YES', 108], ['NO', 172]].forEach(([w, x], i) => {
      if (!o.tab || !o.tab[i]) return;
      const on = cs === i, tt = o.ph != null ? o.ph : t, sw = on ? Math.sin(tt / 7) * 1.5 : 0, G2 = D.g;
      G2.save(); G2.translate(x, ry + 4); G2.rotate(sw * 0.05);
      D.rect(-1, 0, 1, 4, 'F');
      const w2 = 40, h2 = 26, x2 = -w2 / 2, y2 = 4;
      D.rect(x2 + 2, y2 + 2, w2, h2, '0');
      D.rect(x2 + 4, y2, w2 - 8, 1, on ? 'b' : 'd'); D.rect(x2 + 2, y2 + 1, w2 - 4, 1, on ? 'b' : 'd'); D.rect(x2, y2 + 2, w2, h2 - 2, on ? 'b' : 'd');
      D.rect(x2 + 2, y2 + 4, w2 - 4, h2 - 6, on ? 'a' : 'c'); D.rect(x2, y2 + h2 - 1, w2, 1, 'f');
      D.text(w, 0, y2 + 11, on ? 'q' : 'e', { a: 'c', sh: false });
      if (on) D.rect(x2 + 4, y2 + 6, 3, 3, 'q');
      G2.restore();
    });
  });
}
const ALL = { plaque: 1, censer: 1, rope: 1, tab: [1, 1] };
{
  const sample = [0, 6, 12, 18].map(t => contPic(t, ALL)).concat([contPic(200, ALL), contPic(30, Object.assign({ cs: 1 }, ALL)), contPic(30, Object.assign({ n: 2 }, ALL))]);
  PALS = SL;   // (no palette of its own: P3 also colours scenery cells on some stages, which stay on screen)
}
const P3_CONT = PALS[1];
// one plan for the plaque, the tablets and the censer rising (t from CO_T0 in draw.c; its tiles go up from t 0); from
// t 18 on the digit, the tablets and the censer are canvases
const CO_REG = [{ name: 'rdigit', x: 15, y: 5, w: 10, h: 6, from: 18, stage: 12 }, { name: 'rtabs', x: 9, y: 13, w: 16, h: 6, from: 18, stage: 16 }, { name: 'rcenser', x: 29, y: 12, w: 5, h: 11, from: 18, stage: 11 }];   // (their pictures go into the hidden canvases on frames the plan's own work is light: t 2, 6, 7)
const CO_POOL = 285;   // VRAM: VT_TEXT + 0..284, the digit 285..344, the tablets 345..440, the censer 441..495
const PL_CONT = plan('cont', { cx: 9, cy: 2, cw: 25, ch: 21, times: range(0, 18), draw: t => contPic(t, { plaque: 1, rope: 1, tab: [1, 1], pop: 0, ph: 0, censer: 1, stick: 1 }), pool: [0, CO_POOL], B: 24, tUp: -11, regions: CO_REG });
// the digit: 0..9, each popping up 4, 2, 0 px (pictures n * 3 + 0..2) — over the plaque, without the tablets
const DG = { cx: 15, cy: 5, cw: 10, ch: 6 };
const P_DIGIT = pics('digit', DG.cx, DG.cy, DG.cw, DG.ch, [].concat(...range(0, 9).map(n => [0, 2, 4].map(pop => () => contPic(60, { plaque: 1, n, pop })))));
// the tablets: YES then NO, each off, then on swinging (44 phases of sin(t / 7))
const TB = { cy: 13, cw: 7, ch: 6, x: [10, 18] };
const P_TAB = [0, 1].map(i => pics('tab' + i, TB.x[i], TB.cy, TB.cw, TB.ch, [() => contPic(60, { rope: 1, tab: i ? [0, 1] : [1, 0], cs: 1 - i })].concat(range(0, 43).map(ph => () => contPic(60, { rope: 1, tab: i ? [0, 1] : [1, 0], cs: i, ph })))));
save(contPic(200, ALL), PREV + '/bt_cont.png');

/* ---------------- GAME OVER: the arcade's drawOver (draw.c draw_gameover), in the arcade's screen coordinates ----------
   The king's square seal slams GAME OVER down (canvas ov: cells x 11..27, y 3..20; it starts 1.25× as big, not 1.5×, to
   fit the 496 overlay tiles), its red chips are sprites, the two lines under it are canvas ov2 (cells x 10..29, y 20..23).
   The three banks of clouds rolling in are plane B (high priority, so over the shadow; the far scenery goes when they
   come, the frame the shadow does): a picture of a bank at plane x 24 (BT_CLOUD_MAP, its tiles in the sprites' VRAM,
   which nothing uses then), each bank's lines scrolled on their own (line scroll). The middle bank sits 18 px lower than
   the arcade's, clear of the top one's lines (a line has one scroll). They start when the shadow comes on (t 13). */
const GO = { cx: 11, cy: 3, cw: 17, ch: 18, tx: 10, ty: 20, tw: 20, th: 4, t0: 13 };
function overStone(t) {
  return pic(g => {
    const r = K.rnd(41);
    if (t < 20) return;
    const k = K.k(t, 20, 27), sz = Math.round(108 * (1 + (1 - k) * 0.25)), sx = 160 - (sz >> 1), sy = 112 - (sz >> 1);   // (the shake after the slam: the whole screen, draw.c)
    const ghost = k < 1;
    const R = (x, y, w, h, c) => { if (!ghost) return D.rect(x, y, w, h, c); for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) if ((xx + yy) & 1) D.px(xx, yy, c); };   // the arcade's half alpha: a dither
    R(sx + 3, sy + 3, sz, sz, '1'); R(sx, sy, sz, sz, 'q');
    const F = (x, y, w, h, c) => { R(x, y, w, 1, c); R(x, y + h - 1, w, 1, c); R(x, y, 1, h, c); R(x + w - 1, y, 1, h, c); };
    F(sx + 4, sy + 4, sz - 8, sz - 8, 'D'); F(sx + 5, sy + 5, sz - 10, sz - 10, 'D');
    if (ghost) return;
    for (let i = 0; i < 26; i++) { const e = r() * 4 | 0, p = r() * sz; D.px(e === 0 ? sx + p : e === 1 ? sx + p : e === 2 ? sx : sx + sz - 1, e === 0 ? sy : e === 1 ? sy + sz - 1 : sy + p, '1'); }
    const sty = { s: 3, fill: ['D'], ol: 'r', a: 'c' };
    K.big('GAME', 160, sy + 22, sty); K.big('OVER', 160, sy + 54, sty);
    D.rect(sx + 14, sy + 48, sz - 28, 1, 's');
  });
}
// the red chips flying off it (after the 26 worn-edge draws of the same random): sprites, MD coordinates
const CHIPS = (() => { const r = K.rnd(41); for (let i = 0; i < 26 * 2; i++) r(); const o = []; for (let i = 0; i < 9; i++) { const a = r() * 6.3, d = 108 * 0.6 + r() * 14; o.push([Math.floor(160 + Math.cos(a) * d), Math.floor(112 + Math.sin(a) * d) - 16, 1 + (r() * 2 | 0), 1 + (r() * 2 | 0)]); } return o; })();
const GO_POOL = 416;   // VRAM: VT_TEXT + 0..415, the text's canvas 416..495
const PL_STONE = plan('stone', { cx: GO.cx, cy: GO.cy, cw: GO.cw, ch: GO.ch, times: range(0, 34), draw: overStone, pool: [0, GO_POOL], B: 24, tUp: 0 });
// the clouds: bank b's picture with its left end at plane x 24 (MD rows: 16..63, 64..111, 144..199), moonlit cumulus
// (tools/clouds.js; banks 0 and 2 come from the left so their right ends taper, bank 1 from the right). Their tiles go
// at the end of the sprites' VRAM (the stream's 64 and the cache's top, draw.c GO_VT; the HUD's frames need the 36 left
// below): the same tile flipped is kept once, and then the closest tiles are merged (the one used least into its
// nearest, by brightness) until they fit CLOUD_MAX.
const CLOUD_MAX = 300;
const CROWS = [[2, 6], [8, 6], [18, 7]];   // each bank's cell rows (first, count)
const CSEED = [11, 23, 37], CDIR = [1, -1, 1];
const cloudTiles = [], ckey = new Map(), cloudMap = [];
{ const CL = require('./clouds.js'), cells = [];
  CROWS.forEach(([r0, n], b) => {
    const W = 256 - 24, H = n * 8, px = CL.bank(W, H, CSEED[b], CDIR[b]);
    const cv = pic(() => { for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (px[y][x]) D.px(24 + x, r0 * 8 + 16 + y, px[y][x]); });
    for (let ry = r0; ry < r0 + n; ry++) for (let cx = 0; cx < 32; cx++) cells.push(cellOf(cv, cx * 8, ry * 8 + 16));
  });
  // the cells' pixels as words, with their flips
  const hf = w => w.map(v => { let o = 0; for (let i = 0; i < 8; i++) o = (o << 4) | ((v >>> (i * 4)) & 15); return o >>> 0; });
  const vf = w => w.slice().reverse();
  const U = [], uk = new Map(), ref = cells.map(c => {
    if (!c) return null;
    const vs = [[c.w, 0], [hf(c.w), 0x800], [vf(c.w), 0x1000], [vf(hf(c.w)), 0x1800]];
    for (const [w, f] of vs) { const i = uk.get(c.pal + ':' + w.join(',')); if (i != null) { U[i].n++; return [i, f]; } }
    uk.set(c.pal + ':' + c.w.join(','), U.length); U.push({ w: c.w, pal: c.pal, n: 1 }); return [U.length - 1, 0];
  });
  // brightness of each pixel (null: clear) and the distance between two tiles
  const lum = l => { const h = A.PAL[l]; const v = parseInt(h.slice(1), 16); return 0.3 * (v >> 16) + 0.59 * ((v >> 8) & 255) + 0.11 * (v & 255); };
  const px = U.map(u => { const o = []; for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const i = (u.w[y] >>> (28 - x * 4)) & 15; o.push(i ? lum(PALS[u.pal][i]) : -1); } return o; });
  const dist = (a, b) => { let d = 0; const A2 = px[a], B2 = px[b]; for (let i = 0; i < 64; i++) { const p = A2[i], q = B2[i]; d += (p < 0) !== (q < 0) ? 400 : Math.abs(p - q); } return d; };
  const alive = U.map(() => true), into = U.map((_, i) => i), nn = U.map(() => [-1, 1e18]);
  const findNN = i => { let b = -1, bd = 1e18; for (let j = 0; j < U.length; j++) if (j !== i && alive[j] && U[j].pal === U[i].pal) { const d = dist(i, j); if (d < bd) { bd = d; b = j; } } nn[i] = [b, bd]; };
  U.forEach((_, i) => findNN(i));
  let live = U.length;
  while (live > CLOUD_MAX) {
    let bi = -1, bc = 1e18; for (let i = 0; i < U.length; i++) if (alive[i] && nn[i][0] >= 0) { const c = nn[i][1] * U[i].n; if (c < bc) { bc = c; bi = i; } }
    const j = nn[bi][0]; alive[bi] = false; into[bi] = j; U[j].n += U[bi].n; live--;
    for (let i = 0; i < U.length; i++) if (alive[i] && nn[i][0] === bi) findNN(i);
  }
  const root = i => { while (into[i] !== i) i = into[i]; return i; };
  const idx = U.map(() => -1);
  U.forEach((u, i) => { if (alive[i]) { idx[i] = cloudTiles.length; cloudTiles.push(u.w); } });
  ref.forEach(r => { if (!r) { cloudMap.push(0); return; } const i = root(r[0]); cloudMap.push(0x8000 | ((2 + U[i].pal) << 13) | r[1] | idx[i]); });   // (+ GO_VT at run time)
  console.log('clouds   cells', cells.filter(c => c).length, 'unique (with flips)', U.length);
  // preview: the three banks as cut
  { const pv = new FCanvas(320, 224); let oy = 0, k = 0;
    CROWS.forEach(([, n]) => { for (let ry = 0; ry < n; ry++) for (let cx = 0; cx < 32; cx++) { const m = cloudMap[k++]; if (!m) continue;
        const t = cloudTiles[m & 0x7ff], pal = (m >> 13) & 3, fh = m & 0x800, fv = m & 0x1000;
        for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const sy = fv ? 7 - y : y, sx = fh ? 7 - x : x, i = (t[sy] >>> (28 - sx * 4)) & 15; if (i) pv.set(cx * 8 + x, oy + ry * 8 + y, PALS[pal - 2][i]); } }
      oy += n * 8 + 8; });
    save(pv, PREV + '/bt_clouds.png'); }
}
console.log('clouds   tiles', cloudTiles.length, 'map', cloudMap.length * 2, 'bytes');
YOFF = 0;

/* ---------------- THE END: the arcade's drawTheEnd (draw.c draw_theend), in the arcade's screen coordinates ----------
   A screen of its own once the game is won. Plane B is the night with the moon and Pyon's mortar, all its tiles loaded
   at once with the display off (VRAM 1..703); the stars' twinkle (7 steps of 16 frames) and the pounding (up / down
   with sparks / down) only swap map words. Pyon is a sprite; the golden clouds and the falling petals are sprites too
   (their tiles in the sprites' VRAM). The scroll is a plan on plane A (high priority: over the sprites), its SCORE n a
   canvas. The cells take whichever of the four palettes fits: P0/P1 the menus' (screens.c MENU_P0/P1), P2/P3 the
   sprites'. */
const scrc = fs.readFileSync(path.join(__dirname, '../src/screens.c'), 'utf8');
const MP = ['MENU_P0', 'MENU_P1'].map(n => scrc.match(new RegExp(n + '\\[\\] = "([^"]*)"'))[1].split('').map((l, i) => i === 0 ? null : l === ' ' ? 'I' : l));
const SAVE_PALS = PALS;
PALS = [MP[0], MP[1], SL[0], SL[1]]; PBASE = 0; YOFF = 16;
const BAYER4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];   // (stagecard.js BAYER)
const EN = { y0: 148, y1: 230, cx: 5, cy: 16, cw: 30, ch: 11, pyX: 104, pyY: 84 - 16 };
function endBase(ph, st) {   // ph: the stars' step (0..6); st: 0 the mallet up, 1 down with sparks, 2 down
  return pic(g => {
    D.rect(0, 0, 320, 240, '1'); for (let y = 0; y < 120; y++) for (let x = 0; x < 320; x++) if (BAYER4[(y & 3) * 4 + (x & 3)] < 8) D.px(x, y, '2');   // (K.dim: a canvas pattern, which FCanvas lacks)
    for (let i = 0; i < 60; i++) { const x = (i * 97 + 13) % 320, y = (i * 61 + 7) % 240; if ((ph + i) % 7) D.px(x, y, i % 3 ? '3' : '5'); }
    K.disc(160, 92, 66, '2'); K.disc(160, 92, 60, '3'); K.disc(160, 92, 54, 'E'); K.disc(158, 90, 52, 'D'); K.disc(150, 80, 10, 'E'); K.disc(184, 106, 7, 'E'); K.disc(176, 70, 5, 'E');
    const hit = st > 0;
    D.spr('usu', 142, 106, { s: 2 }); D.spr(hit ? 'usu_mochi_flat' : 'usu_mochi', 148, 96, { s: 2 });
    const hx = 150, hy = hit ? 84 : 52;
    for (let i = 0; i <= 12; i++) { const u = i / 12; D.rect(Math.round(134 + (hx + 6 - 134) * u), Math.round(108 + (hy + 8 - 108) * u), 2, 2, i & 1 ? 'c' : 'd'); }
    D.spr('kine', hx - 8, hy, { s: 2 });
    if (st === 1) { K.spark(170, 98, 3, 'D', 'l'); K.spark(184, 92, 2, 'D', 'l'); }
  });
}
const E_BASE = (() => {
  const W = 40, H = 28, cells = cv => { const o = []; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) o.push(cellOf(cv, x * 8, y * 8 + YOFF)); return o; };
  const ref = cells(endBase(0, 0)), phs = range(0, 6).map(p => cells(endBase(p, 0))), sts = range(0, 2).map(st => cells(endBase(0, st)));
  const tl = [], tk = new Map(), word = c => { if (!c) return 0; const k = c.w.join(','); let i = tk.get(k); if (i == null) { i = tl.length; tl.push(c.w); tk.set(k, i); } return (c.pal << 13) | (1 + i); };
  const map = ref.map(word), key = c => c ? c.w.join(',') + '/' + c.pal : '';
  const varying = sets => { const v = new Set(); sets.forEach(cs => cs.forEach((c, i) => { if (key(c) !== key(sets[0][i])) v.add(i); })); return [...v].sort((a, b) => a - b); };
  const vs = varying(phs), vp = varying(sts);
  if (vs.some(i => vp.includes(i))) throw new Error('THE END: a star twinkles in a cell the pounding changes');
  // each state as the changes from the one before it (the states come round in order): runs along a row (cell, n, words)
  const ev = (sets, cellsOf) => sets.map((cs, si) => { const pv = sets[(si + sets.length - 1) % sets.length], o = [], ch = cellsOf.filter(i => key(cs[i]) !== key(pv[i]));
    let nr = 0; for (let j = 0; j < ch.length; ) { let k = j; while (k + 1 < ch.length && ch[k + 1] === ch[k] + 1 && (ch[k + 1] % 40) !== 0) k++; o.push(ch[j], k - j + 1); for (let q = j; q <= k; q++) o.push(word(cs[ch[q]])); nr++; j = k + 1; }
    return [nr].concat(o); });
  const eph = ev(phs, vs), est = ev(sts, vp);
  if (tl.length > 703) throw new Error('THE END: ' + tl.length + ' tiles for the night (VRAM 1..703)');
  console.log('theend   night tiles', tl.length, 'stars cells', vs.length, 'pounding cells', vp.length);
  return { tl, map, eph, est };
})();
function endHw(t) { const hw = Math.round(112 * K.out(K.k(t, 10, 34))); if (hw < 4) return 0; return Math.min(116, 4 + 8 * Math.round((hw - 4) / 8)); }   // (the roller on a cell)
function endScroll(t) {
  return pic(g => {
    const hw = endHw(t); if (!hw) return;
    const x0 = 160 - hw, x1 = 160 + hw, { y0, y1 } = EN;
    g.scrollPaper(x0, x1, y0, y1, 7);
    if (t > 30) K.big('THE END', 160, y0 + 20, { s: 2, fill: ['p', 'p', 'q', 'q', 'q', 'r', 'r'], hi: 't', ol: 'f', ol2: 'D', sh: 'E', sd: 1, a: 'c', fx: i => { const k = K.k(t, 30 + i * 3, 42 + i * 3); return k <= 0 ? { hide: 1 } : { dy: -(1 - K.bounce(k)) * 12 }; } });
    if (t > 60) D.text('THANK YOU FOR PLAYING!', 160, y0 + 41, 'f', { a: 'c', sh: 'E' });   // (SCORE n: run time)
    if (t > 80) g.sealRound(x1 - 22, y0 + 23, 12, ['END'], K.k(t, 80, 86), -0.2);
    D.g.restore();
    g.scrollRollers(x0, x1, y0, y1);
  });
}
const EN_REG = [{ name: 'escore', x: 12, y: 23, w: 16, h: 2, from: 61, stage: 20 }];
const EN_POOL = 464;   // VRAM: the plan's tiles VT_TEXT + 0..463, SCORE's canvas 464..495
const PL_END = plan('theend', { cx: EN.cx, cy: EN.cy, cw: EN.cw, ch: EN.ch, times: range(0, 86), draw: endScroll, pool: [0, EN_POOL], B: 24, tUp: 1, regions: EN_REG });
// SCORE n's colour: the ink nearest 'F' in the palette its paper took
const EN_SCORE_PC = (() => { const r = EN_REG[0], cv = endScroll(86), ps = new Set(); for (let y = 0; y < r.h; y++) for (let x = 0; x < r.w; x++) { const c = cellOf(cv, (r.x + x) * 8, (r.y + y) * 8 + YOFF); if (c) ps.add(c.pal); }
  if (ps.size !== 1) throw new Error('THE END: SCORE\'s paper in ' + ps.size + ' palettes'); const p = [...ps][0]; return (p << 4) | near('F', PALS[p])[0]; })();
// the sprites: a golden cloud (7 × 3 cells: a 4 × 3 sprite and a 3 × 3 one; its picture's corner 7 px left and 12 up of
// the arcade's x, y) and the two petals, each in the palette that fits it best
const E_SPR = (() => {
  const cloud = pic(() => { const x = 7, y = 12; for (let k = 0; k < 4; k++) { const d = k === 1 || k === 2 ? 4 : 0; K.disc(x + k * 12, y - d, 7, 'n'); K.disc(x + k * 12 - 1, y - 2 - d, 5, 'm'); } D.rect(x - 6, y + 3, 48, 3, 'n'); });
  const petal = v => pic(() => { D.rect(0, 0, 2, 1, 's'); D.px(v, 1, 't'); });
  const cut = (cv, cw, ch) => {   // one palette for the whole sprite; the tiles column by column (the VDP's order)
    let best = 0, be = 1e18; for (let p = 0; p < 4; p++) { let e = 0; for (let y = 0; y < ch * 8; y++) for (let x = 0; x < cw * 8; x++) { const l = cv.get(x, y); if (l != null) e += near(l, PALS[p])[1]; } if (e < be) { be = e; best = p; } }
    const t = []; for (let x = 0; x < cw; x++) for (let y = 0; y < ch; y++) { const w = []; for (let r = 0; r < 8; r++) { let v = 0; for (let c = 0; c < 8; c++) { const l = cv.get(x * 8 + c, y * 8 + r); v = (v << 4) | (l == null ? 0 : near(l, PALS[best])[0]); } w.push(v >>> 0); } t.push(w); }
    return { t, pal: best };
  };
  const ca = cut(cloud, 7, 3), p0 = cut(petal(0), 1, 1), p1 = cut(petal(1), 1, 1);
  // (the cloud's columns 0..3 are sprite A's 12 tiles, 4..6 sprite B's 9: column-major already)
  return { tiles: ca.t.concat(p0.t, p1.t), cpal: ca.pal, ppal: [p0.pal, p1.pal] };
})();
save(endScroll(86), PREV + '/bt_end_scroll.png'); save(endBase(0, 1), PREV + '/bt_end_night.png');
PALS = SAVE_PALS; PBASE = 2; YOFF = 0;

/* ---------------- output ---------------- */
const streams = [P_DIGIT, P_TAB[0], P_TAB[1]].concat(PL_CLEAR.rs, PL_CONT.rs, PL_END.rs);
const plans = [PL_CLEAR, PL_SEAL, PL_SEAL.pre, PL_CONT, PL_STONE, PL_END];
let c = '/* generated by megadrive/mochi/tools/between.js — do not edit */\n#include "../src/md.h"\n#include "between.h"\n';
c += `const u32 BT_TILES[${tiles.length * 8}] = {${tiles.flat().map(v => '0x' + (v >>> 0).toString(16).padStart(8, '0')).join(',')}};\n`;
c += `const u32 BT_UP[${UP.length * 8}] = {${UP.flat().map(v => '0x' + (v >>> 0).toString(16).padStart(8, '0')).join(',')}};\n`;
for (const s of streams) c += `const u16 BT_${s.name.toUpperCase()}_EV[${s.ev.length}] = {${s.ev.map(v => v & 0xFFFF).join(',')}};\n`;
for (const s of plans) c += `const u16 BT_${s.name.toUpperCase()}_PL[${s.ev.length}] = {${s.ev.map(v => v & 0xFFFF).join(',')}};\n`;
let h = '/* generated by megadrive/mochi/tools/between.js — do not edit */\n#ifndef BETWEEN_H\n#define BETWEEN_H\nextern const u32 BT_TILES[];\nextern const u32 BT_UP[];\n';
for (const s of streams) h += `extern const u16 BT_${s.name.toUpperCase()}_EV[];\n`;
for (const s of plans) h += `extern const u16 BT_${s.name.toUpperCase()}_PL[];\n`;
c += `const u16 BT_CLTEXT_BASE[${CL_BASE.length}] = {${CL_BASE.join(',')}};\n`; h += `extern const u16 BT_CLTEXT_BASE[];\n`;
for (const s of streams) if (s.ix) { c += `const u8 BT_${s.name.toUpperCase()}_IX[${s.ix.length}] = {${s.ix.join(',')}};\n`; h += `extern const u8 BT_${s.name.toUpperCase()}_IX[];\n`; }
h += `#define BT_CL_POOL ${CL_POOL}\n#define BT_CO_POOL ${CO_POOL}\n#define BT_GO_POOL ${GO_POOL}\n#define BT_SEAL_PRE ${SEAL_PRE}\n`;
for (const [pre, R] of [['CL', CL_REG], ['CO', CO_REG]]) for (const r of R) h += `#define BT_R_${r.name.toUpperCase()} ${r.x}, ${r.y}, ${r.w}, ${r.h}\n`;
for (const [k, v] of Object.entries(CL)) h += `#define BT_CL_${k.toUpperCase()} ${v}\n`;
for (const [k, v] of Object.entries(CO)) h += `#define BT_CO_${k.toUpperCase()} ${v}\n`;
for (const [k, v] of Object.entries(GO)) h += `#define BT_GO_${k.toUpperCase()} ${v}\n`;
c += `const u32 BT_CLOUD_TILES[${cloudTiles.length * 8}] = {${cloudTiles.flat().map(v => '0x' + (v >>> 0).toString(16).padStart(8, '0')).join(',')}};\n`;
// CONTINUE's smoke (draw.c): for each tenth of a pixel up the column (0..699), its rise in pixels and the reach of its sway (eighths of a pixel)
c += `const u8 BT_SMOKE[1400] = {${range(0, 699).map(ph => [Math.floor(ph / 10), Math.round((20 + Math.floor(ph / 9)) * 0.8)].join(',')).join(',')}};\n`; h += 'extern const u8 BT_SMOKE[1400];\n';
c += `const u16 BT_CLOUD_MAP[${cloudMap.length}] = {${cloudMap.join(',')}};\n`;
c += `const s16 BT_CHIPS[${CHIPS.length * 4}] = {${CHIPS.flat().join(',')}};\n`;
h += `#define BT_CLOUD_N ${cloudTiles.length}\nextern const u32 BT_CLOUD_TILES[];\nextern const u16 BT_CLOUD_MAP[];\nextern const s16 BT_CHIPS[];\n#define BT_CHIP_N ${CHIPS.length}\n`;
h += `/* each bank's cell rows: ${JSON.stringify(CROWS)} */\n`;
// the run-time colours on the censer canvas (its own P3): the incense stick and its glowing tip
// (above the censer the stick's cells hold only it and the ash: P2, which has the greens; its dark side in '1')
for (const [n, l] of [['STICK', 'i'], ['STICK2', 'j'], ['TIP', 'p'], ['TIP2', 'o'], ['TIPHI', 'l'], ['SMOKE0', '6'], ['SMOKE1', '8'], ['SMOKE2', '9']]) { const j = l === 'j' ? 1 : near(l, SL[0])[0]; h += `#define BT_P2_${n} ${j}   /* '${l}' -> '${SL[0][j]}' */\n`; }
c += `const s8 BT_CO_YO[19] = {${range(0, 18).map(t => Math.round((1 - K.out(K.k(t, 0, 18))) * 30 / 8) * 8).join(',')}};\n`; h += 'extern const s8 BT_CO_YO[19];\n';
h += `#define BT_DG_CX ${DG.cx}\n#define BT_TB_N 45\n`;
// the run-time texts' colours, in P2 (a canvas tile takes the palette of its last pixel: the paper's palette)
for (const [n, l] of [['INK', 'f'], ['NAME', '8'], ['RED', 'q'], ['PALE', 'E'], ['PAPER', 'D'], ['STAGE', 'e']]) h += `#define BT_PC_${n} 0x${(0x20 | near(l, SL[0])[0]).toString(16)}   /* '${l}' -> '${SL[0][near(l, SL[0])[0]]}' */\n`;
// THE END: the night's tiles and map (words: palette << 13 | VRAM tile), the stars' steps and the pounding's states
// (each: the runs of cells it changes from the one before: count, then cell index, n, n words; _IX: where each starts), the sprites' tiles (the cloud's two sprites, then the petals)
const hx32 = a => a.flat().map(v => '0x' + (v >>> 0).toString(16).padStart(8, '0')).join(',');
c += `const u32 BT_EN_TILES[${E_BASE.tl.length * 8}] = {${hx32(E_BASE.tl)}};\n`;
c += `const u16 BT_EN_MAP[1120] = {${E_BASE.map.join(',')}};\n`;
for (const [n, sets] of [['STARS', E_BASE.eph], ['POUND', E_BASE.est]]) { const ix = []; let o = 0; for (const e of sets) { ix.push(o); o += e.length; }
  c += `const u16 BT_EN_${n}[${o}] = {${sets.flat().join(',')}};\nconst u16 BT_EN_${n}_IX[${ix.length}] = {${ix.join(',')}};\n`; h += `extern const u16 BT_EN_${n}_IX[];\n`; }
c += `const u32 BT_EN_SPR[${E_SPR.tiles.length * 8}] = {${hx32(E_SPR.tiles)}};\n`;
h += `extern const u32 BT_EN_TILES[];\nextern const u16 BT_EN_MAP[];\nextern const u16 BT_EN_STARS[];\nextern const u16 BT_EN_POUND[];\nextern const u32 BT_EN_SPR[];\n`;
h += `#define BT_EN_NT ${E_BASE.tl.length}\n#define BT_EN_NSPR ${E_SPR.tiles.length}\n`;
h += `#define BT_EN_CPAL ${E_SPR.cpal}\n#define BT_EN_PPAL0 ${E_SPR.ppal[0]}\n#define BT_EN_PPAL1 ${E_SPR.ppal[1]}\n#define BT_EN_POOL ${EN_POOL}\n#define BT_EN_SCORE_PC 0x${EN_SCORE_PC.toString(16)}\n`;
for (const r of EN_REG) h += `#define BT_R_${r.name.toUpperCase()} ${r.x}, ${r.y}, ${r.w}, ${r.h}\n`;
for (const [k, v] of Object.entries(EN)) h += `#define BT_EN_${k.toUpperCase()} ${v}\n`;
h += '#endif\n';
fs.writeFileSync(path.join(OUT, 'between.c'), c); fs.writeFileSync(path.join(OUT, 'between.h'), h);
console.log('tiles', tiles.length, '(' + (tiles.length * 32 / 1024).toFixed(1) + ' KB), uploads', UP.length, '(' + (UP.length * 32 / 1024).toFixed(1) + ' KB)');
