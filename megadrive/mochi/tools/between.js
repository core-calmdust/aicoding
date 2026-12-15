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

// a sprite's palette: under the shadow (the screens between stages dim the play with the VDP's shadow mode, draw.c bg_dim)
// a sprite pixel of P3's colours 14 and 15 is not a colour but the shadow / highlight operator (it showed the dimmed play
// through Kurobane's eyes and nose on CONTINUE), so a sprite in P3 keeps to colours 1..13
const SPRP = (L, hw) => hw === 3 ? L.map((l, i) => i >= 14 ? null : l) : L;
/* ---------------- tiles ---------------- */
const tiles = [], tkey = new Map();
let PALS = SL;   // the palettes (as letters by index) cells are cut in: P2 and P3, or a screen's own P3 (THE END: all four)
let PBASE = 2;   // the hardware palette of PALS[0]
function cellOf(cv, x0, y0, fp) {   // -> null (empty) or { words, pal } (fp: in that palette)
  let any = false; for (let y = 0; y < 8 && !any; y++) for (let x = 0; x < 8; x++) if (cv.get(x0 + x, y0 + y) != null) { any = true; break; }
  if (!any) return null;
  let best = 0, be = 1e18;
  for (let p = 0; p < PALS.length; p++) { if (fp != null && p !== fp) continue; let e = 0; for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const l = cv.get(x0 + x, y0 + y); if (l != null) e += near(l, PALS[p])[1]; } if (e < be) { be = e; best = p; } }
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
/* ---------------- a planned screen: its tiles go into VRAM ahead of time (o.cols: map runs down the columns and by DMA, below), a few a frame, and stay there ----------------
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
  const { cx, cy, cw, ch, B } = o, regions = o.regions || [];
  // o.chunks: [[VRAM tile, n], ...] instead of o.pool (slots there, relative to VT_TEXT as u16: pl_run's sums wrap)
  const SV = o.chunks ? [].concat(...o.chunks.map(([v, n]) => Array.from({ length: n }, (_, i) => (v + i - 704) & 0xFFFF))) : null;
  const [pv, pn] = o.chunks ? [0, SV.length] : o.pool, sv = sl => SV ? SV[sl] : pv + sl;
  const reg = (x, y, t) => regions.find(r => t >= r.from && !(t >= r.until) && x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h);
  const words = new Map();
  const F = o.times.map(t => {
    const cv = o.draw(t), cells = [];
    for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) {
      const ax = cx + x, ay = cy + y;
      if (reg(ax, ay, t)) { cells.push(undefined); continue; }
      if (o.base) { const b = o.base(ax, ay, cv); if (b != null) { cells.push('=' + b); continue; } }   // (a word of its own: the cell as something else shows it)
      const c = cellOf(cv, ax * 8, ay * 8 + YOFF); if (!c) { cells.push(null); continue; }
      const k = c.w.join(',') + '/' + c.pal; words.set(k, c); cells.push(k);
    }
    return { t, cells, cv };
  });
  // each tile's time on screen: [first, end) (end: the first frame without it; Infinity: still there at the end)
  const life = new Map();
  F.forEach((f, i) => { const nt = i + 1 < F.length ? F[i + 1].t : Infinity; for (const k of new Set(f.cells)) if (k && k[0] !== '=') { const l = life.get(k); if (!l) life.set(k, { first: f.t, end: nt }); else l.end = nt; } });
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
  const ev = []; let prev = o.init ? o.init.words.slice() : new Array(cw * ch).fill(0), nUp = 0, nMap = 0, maxUp = 0, maxMap = 0, nDma = 0, maxDma = 0;
  const fAt = new Map(F.map(f => [f.t, f]));
  for (let t = o.tUp; t <= t1; t++) {
    const up = (ups.get(t) || []).sort((a, b) => a[1] - b[1]), runs = [];
    for (const [k, sl] of up) { const r = runs[runs.length - 1]; if (r && ((r[1] + r[2]) & 0xFFFF) === sv(sl)) r[2]++; else runs.push([UP.length, sv(sl), 1]); UP.push(words.get(k).w); }
    const f = fAt.get(t), mruns = [];
    if (f) {
      const cur = f.cells.map((k, i) => k === undefined ? undefined : k === null ? 0 : k[0] === '=' ? ((+k.slice(1) - 704) & 0xFFFF) : (((0x8000 | ((PBASE + words.get(k).pal) << 13)) + sv(slotOf.get(k))) & 0xFFFF));
      // a region given back at until: its cells stay as the canvas left them (its map words, its tiles) until the picture changes them
      for (const r of regions) if (r.until === t) for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) { const i = (y - cy) * cw + (x - cx); if (i >= 0 && i < cur.length) prev[i] = cur[i]; }
      // columns first (draw.c pl_run: a run with 0x80 in its count goes down the column, the VDP stepping a row): the
      // edges of a scroll unrolling change a few cells in every row, one run a row cost the 68000 ~1 line each
      const done = new Uint8Array(cw * ch);
      if (o.cols) for (let x = 0; x < cw; x++) {
        let y = 0;
        while (y < ch) {
          const i0 = y * cw + x; if (!(cur[i0] !== undefined && cur[i0] !== prev[i0])) { y++; continue; }
          let e = y, nch = 1, yy = y + 1, gap = 0;
          for (; yy < ch; yy++) { const i = yy * cw + x, w = cur[i]; if (w === undefined) break; if (w !== prev[i]) { e = yy; nch++; gap = 0; } else if (++gap > 2) break; }
          if (nch >= 4) { const run = { c: ((cy + y) << 8) | (cx + x), w: [], v: 1 }; for (let k = y; k <= e; k++) { const i = k * cw + x; run.w.push(cur[i]); prev[i] = cur[i]; done[i] = 1; } mruns.push(run); }
          y = e + 1;
        }
      }
      for (let y = 0; y < ch; y++) {
        let run = null, gap = 0;
        for (let x = 0; x < cw; x++) {
          const i = y * cw + x, w = cur[i], changed = w !== undefined && w !== prev[i] && !done[i];
          if (changed) { if (run && gap <= 2) { for (let g = x - gap; g < x; g++) run.w.push(prev[y * cw + g]); run.w.push(w); } else { run = { c: ((cy + y) << 8) | (cx + x), w: [w] }; mruns.push(run); } gap = 0; }
          else if (run) { gap++; if (w === undefined || gap > 2) { run = null; } }
          if (w !== undefined) prev[i] = w;
        }
      }
      // (a gap cell copied along must be a planner cell: runs are cut at region cells above)
    }
    if (!runs.length && !mruns.length) continue;
    ev.push(t, runs.length); for (const r of runs) ev.push(...r);
    // runs of 4 or more words none of which is the play's own: the VDP's DMA takes them from the ROM as they are (0x40;
    // pl_run: a call each, where the 68000 copying them into the map queue cost ~4 lines a run)
    ev.push(mruns.length); for (const r of mruns) { const dm = o.cols && r.w.length >= 4 && r.w.every(w => w !== 0); if (dm) nDma++;
      ev.push(r.c, r.w.length | (r.v ? 0x80 : 0) | (dm ? 0x40 : 0), ...(dm ? r.w.map(w => (w + 704) & 0xFFFF) : r.w)); }
    maxDma = Math.max(maxDma, o.cols ? mruns.filter(r => r.w.length >= 4 && r.w.every(w => w !== 0)).length : 0); nDma = 0;
    const nm = mruns.reduce((a, r) => a + r.w.length, 0); nUp += up.length; nMap += nm; maxUp = Math.max(maxUp, up.length); maxMap = Math.max(maxMap, nm);
  }
  ev.push(0x7FFF);   // (the end: times are signed, uploads can come before the screen's frame 0)
  const peak = Math.max(...F.map(f => new Set(f.cells.filter(k => k && k[0] !== '=')).size));
  console.log(name.padEnd(8), `tiles ${life.size} (on screen at once ≤ ${peak}, pool ${pn}), uploads ${nUp} (≤ ${maxUp}/frame), map words ${nMap} (≤ ${maxMap}/frame, DMA runs ≤ ${maxDma}/frame), ${ev.length * 2} bytes`);
  // the regions' own streams (canvas cells): their picture at from, sent stage frames ahead, then the changes
  const rs = regions.map(r => {
    const rev = []; let rprev = null;
    const picAt = tt => { const f = F.filter(g => g.t <= tt).pop() || F[0], out = []; for (let y = 0; y < r.h; y++) for (let x = 0; x < r.w; x++) out.push(tileRef(cellOf(f.cv, (r.x + x) * 8, (r.y + y) * 8 + YOFF, r.p0 && r.p0.includes(r.y + y) ? 0 : null))); return out; };
    for (const tt of [r.from].concat(F.map(f => f.t).filter(t => t > r.from && !(t >= r.until)))) {
      const cur = picAt(tt), chg = [];
      cur.forEach((v, i) => { if (rprev ? v !== rprev[i] : v !== 0xFFFF) chg.push(((i / r.w | 0) << 8) | (i % r.w), v); });
      if (chg.length && tt === r.from && r.chunk) { const t0 = Math.max(0, r.from - (r.stage || 0)); for (let k = 0, j = 0; k < chg.length; k += 2 * r.chunk, j++) { const part = chg.slice(k, k + 2 * r.chunk); if (t0 + j >= r.from) throw new Error(r.name + ': its picture does not go up before from'); rev.push(t0 + j, part.length / 2, ...part); } }   // (the picture a chunk of cells a frame: bt_cells costs ~1 line a cell)
      else if (chg.length) rev.push(tt === r.from ? Math.max(0, r.from - (r.stage || 0)) : tt, chg.length / 2, ...chg);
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

/* ---------------- STAGE CLEAR: the IOU scroll (draw.c draw_clear), as the arcade tells it since PR #6214 ----------------
   In the arcade's screen coordinates (YOFF 16: the Mega Drive's line 0 is the arcade's 16): the paper x 20..300, y 40..196,
   canvas cells x 2..37, y 2..22 (the rollers sit each in one cell as it unrolls from the middle a cell a side at a time).
   Inside: STAGE n (run time) at 59, CLEAR! bouncing in letter by letter at 69, the King nodding at the right, the skewer
   under Pyon (a sprite, hopping), the five debts of the round (their boxes here, the paid ones red: sprites), the ledger
   (a canvas: the stage's name, the bonus, the soroban whose beads are pictures a rod at a time, the score, the brush
   stroke through the name), the souls of the dango flying into the soroban (sprites), the PAID seal and its sparkles. */
const CL = { textY: 59, letY: 69, kingX: 254, kingY: 58, skX: 72, skY: 120, ledX: 142, ledY: 102, bonY: 113, scoreY: 157, sorX: 146, sorY: 124,
  sealX: 266, sealY: 132, sealR: 16, pyX: 34, pyY: 102, debX: 36, debY: 150, debLY: 141, soulX: 196, soulY: 138, soulFY: 64,
  cx: 2, cy: 2, cw: 36, ch: 21, y0: 40, y1: 196 };
const CLEAR_STY = { s: 3, fill: ['p', 'p', 'q', 'q', 'q', 'r', 'r'], hi: 't', ol: 'f', ol2: 'D', sh: 'E', sd: 2, a: 'c' };
function clearHw(t) { const hw = Math.round(140 * K.out(K.k(t, 24, 44))); if (hw < 4) return 0; return Math.min(140, 156 - 8 * Math.round((156 - hw) / 8)); }   // the roller on a cell
// the arcade's soroban (screens.js soroban): beads 0: none (the rods' pictures put them in), else the value v on all of them
function soroban(x, y, v, k, beads) {
  if (k <= 0) return;
  const w = 98, h = 30, by = y + 10, g = D.g;
  if (k < 1) { g.save(); g.beginPath(); g.rect(x, y, w * K.out(k), h + 2); g.clip(); }
  D.rect(x + 2, y + 2, w, h, 'E'); D.rect(x, y, w, h, 'e'); D.rect(x + 2, y + 2, w - 4, h - 4, 'f'); D.rect(x, y, w, 1, 'c'); D.rect(x, by, w, 2, 'e'); D.rect(x, by, w, 1, 'c');
  const ds = D.num(v, 5);
  for (let i = 0; i < 5; i++) {
    const rx = x + 11 + i * 19, d = +ds[i], five = d >= 5, a = d % 5;
    D.rect(rx, y + 2, 1, h - 4, 'F');
    if (beads) {
      const bead = (yy, on) => { D.rect(rx - 2, yy, 5, 1, on ? 'p' : 'c'); D.rect(rx - 3, yy + 1, 7, 1, on ? 'q' : 'd'); D.rect(rx - 2, yy + 2, 5, 1, on ? 'r' : 'e'); };
      bead(five ? by - 3 : y + 2, five);
      for (let j = 0; j < 4; j++) bead(j < a ? by + 2 + j * 3 : y + h - 2 - (4 - j) * 3, j < a);
    }
    D.px(rx, by, 'm');
  }
  if (k < 1) g.restore();
}
const CL_ROD = [19, 21, 24, 26, 28], CL_RODY = 13;   // each rod's beads: cells x .. x + 1, y 13..16 (the arcade's 120..151)
// the debts' ink: the arcade's 'F' (brown) is in neither sprite palette (P2 took it as green, P3 as rust, so a box's cells
// came out mixed, the pink soul orange); 'E' (the boxes' paper), the souls' colours and 'r' (the BONUS's dark red) are P2's
const CL_INK = 'r';
function clearPic(t, seal, o) {   // o: { st: the stage (1..5) for the previews (STAGE n, the name, the debts paid), nod: the King nodding, sor: the soroban's value (beads) }
  o = o || {};
  return pic(g => {
    const hw = clearHw(t); if (!hw) return;
    const x0 = 160 - hw, x1 = 160 + hw, { y0, y1 } = CL;
    g.scrollPaper(x0, x1, y0, y1, 3);
    if (o.st) D.text('STAGE ' + o.st, 160, CL.textY, 'e', { a: 'c', sh: false });
    K.big('CLEAR!', 160, CL.letY, Object.assign({}, CLEAR_STY, { fx: i => { const k = K.k(t, 36 + i * 3, 50 + i * 3); return k <= 0 ? { hide: 1 } : { dy: -(1 - K.bounce(k)) * 18 }; } }));
    if (t > 40) { D.spr((t > 60 && t < 140) || o.nod ? 'king1' : 'king0', CL.kingX, CL.kingY); g.skewer(CL.skX, CL.skY, K.k(t, 56, 80), 2); }
    if (o.st && t > 90) { D.text(A.STAGES[o.st - 1].name, CL.ledX, CL.ledY, 'F', { sh: false }); D.text('BONUS', CL.ledX, CL.bonY, 'f', { sh: false }); }
    if (t > 90) soroban(CL.sorX, CL.sorY, o.sor || 0, K.k(t, 90, 104), o.sor != null);
    // the five debts of the round (the paid ones' red: sprites at run time)
    if (t > 70) {
      for (let i = 0; i < 5; i++) {
        const bx = CL.debX + i * 18, by = CL.debY; if (t <= 70 + i * 4) continue;
        D.rect(bx, by, 14, 14, 'E'); D.frame(bx, by, 14, 14, CL_INK); D.text(String(i + 1), bx + 7, by + 4, CL_INK, { a: 'c', sh: false });
        if (o.st && i < o.st - 1) clearBox(bx, by, i);
      }
      if (t > 92) D.text('DEBTS', CL.debX, CL.debLY, CL_INK, { sh: false });
    }
    if (seal != null) g.sealRound(CL.sealX, CL.sealY, CL.sealR, ['PAID'], seal);
    D.g.restore();
    g.scrollRollers(x0, x1, y0, y1);
  });
}
function clearBox(bx, by, i) { D.rect(bx + 1, by + 1, 12, 12, 'q'); D.frame(bx + 2, by + 2, 10, 10, 'D'); D.px(bx + 1, by + 1, 'E'); D.px(bx + 12, by + 12, 'E'); D.text(String(i + 1), bx + 7, by + 4, 'D', { a: 'c', sh: false }); }
const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
YOFF = 16;
// the text row (STAGE n / ROUND r  STAGE n, under the bouncing letters) and the ledger are canvases (run time); the
// ledger's row of SCORE in P2 (a canvas cell takes the palette of what is drawn last: the text's; the soroban's 'e' -> 'r')
const CL_REG = [{ name: 'cltext', x: 11, y: 5, w: 18, h: 2, from: 0 }, { name: 'ledger', x: 17, y: 10, w: 14, h: 9, from: 91, stage: 30, p0: [17] }];
const CL_POOL = 496 - 36 - 14 * 9;   // VRAM: the plan's tiles VT_TEXT + 0..333, the text row's canvas 334..369, the ledger's 370..495
const PL_CLEAR = plan('clear', { cx: CL.cx, cy: CL.cy, cw: CL.cw, ch: CL.ch, times: range(0, 141), draw: t => clearPic(t, null), pool: [0, CL_POOL], B: 24, tUp: 0, regions: CL_REG, cols: 1 });
// the text row's plain paper (before the letters come): the run-time STAGE n goes under the letters (draw.c cl_text)
const CL_BASE = (() => { const r = CL_REG[0], cv = clearPic(30, null), o = []; for (let y = 0; y < r.h; y++) for (let x = 0; x < r.w; x++) o.push(tileRef(cellOf(cv, (r.x + x) * 8, (r.y + y) * 8 + YOFF))); return o; })();
// the seal, slammed down when the bonus has been counted in (t from clearT, at least 231): its tiles go up from t 142;
// the King nods on over the 60 frames after it
const SEAL_PRE = 20, SEAL_N = 60;
const PL_SEAL = plan('seal', { cx: CL.cx, cy: CL.cy, cw: CL.cw, ch: CL.ch, times: range(-SEAL_PRE, SEAL_N), draw: d => clearPic(141, d < 0 ? null : K.k(d, 0, 6), { nod: d >= 0 && d < SEAL_N && (d >> 3) & 1 }), pool: [0, CL_POOL], B: 24, tUp: -SEAL_PRE, cols: 1,
  regions: CL_REG.map(r => Object.assign({}, r, { from: -1000 })), init: PL_CLEAR.state });
{ const e = PL_SEAL.ev, pre = [], post = []; let i = 0;
  while (e[i] !== 0x7FFF) { let j = i + 2 + e[i + 1] * 3; const nm = e[j]; j++; for (let k = 0; k < nm; k++) j += 2 + (e[j + 1] & 0x3F); (e[i] < 0 ? pre : post).push(e[i] < 0 ? e[i] + 142 + SEAL_PRE : e[i], ...e.slice(i + 1, j)); i = j; }
  PL_SEAL.pre = { name: 'sealpre', ev: pre.concat(0x7FFF) }; PL_SEAL.ev = post.concat(0x7FFF); }
// the soroban's rods: for each, its 10 pictures (0..9) on the paper; a rod's beads go in once the frame's wipe has passed it
const CL_RODS = CL_ROD.map((cx, i) => pics('rod' + i, cx, CL_RODY, 2, 4, range(0, 9).map(d => () => clearPic(141, null, { sor: d * 11111 }))));
const CL_RODT = CL_ROD.map(cx => { for (let t = 91; ; t++) if (CL.sorX + 98 * K.out(K.k(t, 90, 104)) >= (cx + 2) * 8 || t >= 104) return t; });
// the sprites (tiles at the end of the sprites' cache, draw.c CL_SV): a soul (3 colours, 2 × 2), its trail's dots, the
// sparkles' two colours, the paid debts' red boxes (2 × 2), the stamp's dither (2 × 2, four of them make the square)
const CL_SPR = (() => {
  const tiles = [], at = {};
  const bestPal = cv => { let best = 0, be = 1e18; for (let p = 0; p < 2; p++) { let e = 0; for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const l = cv.get(x, y); if (l != null) e += near(l, SPRP(PALS[p], PBASE + p))[1]; } if (e < be) { be = e; best = p; } } return best; };
  const add = (name, cw, ch, draw) => { const cv = pic(draw), p = bestPal(cv); at[name] = { at: tiles.length, pal: PBASE + p };
    for (let x = 0; x < cw; x++) for (let y = 0; y < ch; y++) { const w = []; for (let r = 0; r < 8; r++) { let v = 0; for (let c = 0; c < 8; c++) { const l = cv.get(x * 8 + c, y * 8 + r); v = (v << 4) | (l == null ? 0 : near(l, SPRP(PALS[p], PBASE + p))[0]); } w.push(v >>> 0); } tiles.push(w); } };
  ['s', 'D', 'g'].forEach((c, j) => add('soul' + j, 2, 2, () => { K.disc(5, 5, 4, CL_INK); K.disc(5, 5, 3, c); D.px(4, 3, '7'); D.px(4, 5, '1'); D.px(6, 5, '1'); }));
  add('dot1', 1, 1, () => K.disc(2, 2, 1, '6')); add('dot2', 1, 1, () => K.disc(2, 2, 2, '5'));
  add('sparkm', 1, 1, () => D.rect(0, 0, 2, 2, 'm')); add('sparkl', 1, 1, () => D.rect(0, 0, 2, 2, 'l'));
  for (let i = 0; i < 5; i++) add('box' + i, 2, 2, () => clearBox(-1, -1, i));
  add('stamp', 2, 2, () => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) if (!((x + y) & 1)) D.px(x, y, 'q'); });
  const seen = new Map(); at.tail = { at: 0, pal: PBASE };
  const add1 = cv => { const w = []; for (let r = 0; r < 8; r++) { let v = 0; for (let c = 0; c < 8; c++) { const l = cv.get(c, r); v = (v << 4) | (l == null ? 0 : near(l, PALS[0])[0]); } w.push(v >>> 0); } const k = w.join(','); if (!seen.has(k)) { seen.set(k, tiles.length); tiles.push(w); } return seen.get(k); };
  return { tiles, at, add1 };
})();
// the souls' flight (screens.js drawClear): soul j (one every 4 frames from 230) at each of its 22 frames, x, y (Mega Drive)
const CL_SOUL = [];
for (let j = 0; j < 32; j++) for (let a = 0; a < 22; a++) {
  const k = a / 22, fx = 40 + (j * 73) % 240, fy = CL.soulFY, e = k * k, sx = CL.soulX, sy = CL.soulY;
  CL_SOUL.push(Math.round(fx + (sx - fx) * e + Math.sin(k * 6 + j) * 10 * (1 - k)), Math.round(fy + (sy - fy) * e - Math.sin(k * Math.PI) * 18) - 16);
}
// the PAID seal's sparkles: for each stage, frame (0..23 from clearT + 6) and sparkle, its corner from the seal's middle
const CL_SPK = [];
for (let s = 0; s < 5; s++) for (let f = 0; f < 24; f++) { const k = f / 24, r = K.rnd(s + 9); for (let i = 0; i < 10; i++) { const a = r() * 6.3, d = 18 + k * (16 + r() * 16); CL_SPK.push(Math.floor(Math.cos(a) * d), Math.floor(Math.sin(a) * d)); } }
// Pyon's hop (the arcade's (t >> 4) & 1 ? -|round(sin(t / 5) * 3)| : 0), the stroke through the name (K.out over 8 frames, /256)
const CL_HOP = range(0, 511).map(t => (t >> 4) & 1 ? Math.abs(Math.round(Math.sin(t / 5) * 3)) : 0);
// the stroke's width for each stage and frame (0..8 from clearT + 10); past the ledger's right edge (x 248) its end is a sprite
const CL_STRW = [], CL_TAIL = [];
for (let s = 0; s < 5; s++) { const tw = D.tw(A.STAGES[s].name);
  for (let d = 0; d <= 8; d++) { const k = K.out(d / 8), w = Math.round((tw + 6) * k), lx = CL.ledX, ly = CL.ledY; CL_STRW.push(w);
    if (lx - 3 + w <= 248) { CL_TAIL.push(0xFF); continue; }
    const cv = pic(() => { D.text(A.STAGES[s].name, lx, ly, '8', { sh: false }); D.rect(lx - 3, ly + 3, w, 2, 'q'); D.rect(lx - 2, ly + 5, Math.max(0, w - 4), 1, 'r'); if (k >= 1) D.px(lx + w - 3, ly + 2, 'q'); });
    const sub = pic(() => { for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const l = cv.get(248 + x, 104 + y); if (l != null) D.px(x, y, l); } });
    CL_TAIL.push(CL_SPR.add1(sub)); } }
// the stage's name past the ledger's right edge (MOCHI WORKSHOP's P: 142 + 14 × 8 > 248; こあ2「数字のところも変」, it read
// WORKSHOI): two sprites at x 248, the rows above the stroke's (CL_NTOP) and the stroke's row with no stroke yet (CL_NBOT);
// the stroke's tails (CL_TAIL) carry the name's pixels under the stroke too
const CL_NTOP = [], CL_NBOT = [];
for (let s = 0; s < 5; s++) {
  const nm = A.STAGES[s].name, cv = pic(() => D.text(nm, CL.ledX, CL.ledY, '8', { sh: false }));   // ('8': the ledger canvas's BT_PC_NAME)
  const part = y0 => { let any = false; const sub = pic(() => { for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const l = cv.get(248 + x, y0 + y); if (l != null) { D.px(x, y, l); any = true; } } }); return any ? CL_SPR.add1(sub) : 0xFF; };
  CL_NTOP.push(part(96)); CL_NBOT.push(part(104)); }
save(clearPic(141, 1, { st: 3, sor: 3000 }), PREV + '/bt_clear.png'); save(clearPic(44, null, { st: 1 }), PREV + '/bt_clear44.png');
YOFF = 0;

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

/* ---------------- CONTINUE? and GAME OVER as told since the arcade's PR #6214: tools/btstory.js ---------------- */
function cutCell(cv, x0, y0, p) {   // the cell's 8 words in palette PALS[p], or null when it is empty
  let any = false; for (let y = 0; y < 8 && !any; y++) for (let x = 0; x < 8; x++) if (cv.get(x0 + x, y0 + y) != null) { any = true; break; }
  if (!any) return null;
  const w = []; for (let y = 0; y < 8; y++) { let v = 0; for (let x = 0; x < 8; x++) { const l = cv.get(x0 + x, y0 + y); v = (v << 4) | (l == null ? 0 : near(l, PALS[p])[0]); } w.push(v >>> 0); }
  return w;
}
const tileRefP = (w, p) => tileRef({ w, pal: p });
const STORY = require('./btstory.js')({ A, D, K, FCanvas, pic, cutCell, tileRefP, near, SL, range, save, PREV, plan, pics, setYoff: v => { YOFF = v; } });
/* ---------------- the stage card (draw.c draw_intro), as the arcade tells it since PR #6214 (game.js drawIntro) -------
   In the arcade's screen coordinates (YOFF 16). Kurobane swoops in and pulls the notice open by its right roller (16..38),
   sits on the roller's cap, and flies off as it rolls up (132..150); on it STAGE n in red lacquer bouncing in letter by
   letter, the Mochi King nodding, his seal slammed down with the number, the stage's name on a ribbon, his word typed
   out in ink with his signature, and what is owed: the dango (× n) and the mugshots of the debtors dropping in.
   The scroll is a plan for each language (the Japanese notice is taller); what differs by stage are pictures in two
   canvases (the number and the seal's: IN_B; the ribbon: in IN_A, where the word and ROUND r are written at run time);
   Kurobane, the dango and the mugshots are sprites. */
const IN = { y0: 44, sigT: { en: 96, ja: 90 } };   // (the Japanese signature 2 lines lower than the arcade's qy + 18: clear of IN_A, where the word is written)
const inY1 = ja => ja ? 198 : 182, inQy = () => IN.y0 + 24 + 48, inRy = ja => inQy() + (ja ? 40 : 28);
function inHw(t) { const open = K.out(K.k(t, 18, 38)) * (1 - K.inn(K.k(t, 132, 150))), hw = Math.round(148 * open); if (hw < 4) return 0; return Math.min(148, 156 - 8 * Math.round((156 - hw) / 8)); }   // the roller on a cell
const IN_STY = { s: 3, fill: ['p', 'p', 'q', 'q', 'q', 'r', 'r'], hi: 't', ol: 'f', ol2: 'D', sh: 'E', sd: 2 };
function introPic(t, o) {   // o: { ja, st: the stage (0..4) whose number, seal and ribbon are on it, -1: none }
  return pic(g => {
    const hw = inHw(t); if (!hw) return;
    const ja = o.ja, y0 = IN.y0, y1 = inY1(ja), x0 = 160 - hw, x1 = 160 + hw, T = t - 16, by = y0 + 24, gg = D.g;
    D.rect(x0, y0 + 4, hw * 2, y1 - y0 - 8, 'D');
    gg.save(); gg.beginPath(); gg.rect(x0, y0, hw * 2, y1 - y0); gg.clip();
    D.rect(x0, y0 + 4, hw * 2, 1, 'E'); D.rect(x0, y1 - 5, hw * 2, 1, 'E');
    gg.drawImage(g.cardStrip(), 0, 0, 320, 10, 0, y0 + 2, 320, 10); gg.drawImage(g.cardStrip(), 0, 0, 320, 10, 0, y1 - 12, 320, 10);
    D.rect(0, y0 + 13, 320, 1, 'q'); D.rect(0, y0 + 15, 320, 1, 'q'); D.rect(0, y1 - 14, 320, 1, 'q'); D.rect(0, y1 - 16, 320, 1, 'q');
    for (let x = 0; x < 320; x += 23) { D.px(x, y0 + 30 + (x * 7) % 80, 'E'); D.px(x + 9, y0 + 24 + (x * 13) % 90, 'E'); }   // fibres in the washi
    const st = 'STAGE ' + (o.st < 0 ? 1 : o.st + 1);
    K.big(st, 160, by, Object.assign({}, IN_STY, { a: 'c', fx: i => { if (i === 6 && o.st < 0) return { hide: 1 }; const k = K.k(T, 16 + i * 3, 30 + i * 3); return k <= 0 ? { hide: 1 } : { dy: -(1 - K.bounce(k)) * 18 }; } }));
    if (T > 26) D.spr(T > 50 && T < 120 && (T >> 3) & 1 ? 'king1' : 'king0', 22, by - 6);
    if (T > 44) {
      const k = K.k(T, 44, 50), sz = Math.round(24 + (1 - k) * 14), sx = 274 - (sz >> 1), sy = by + 10 - (sz >> 1);
      if (k < 1) D.rect(sx + 3, sy + 3, sz, sz, 'E');
      D.rect(sx, sy, sz, sz, 'q'); D.frame(sx + 2, sy + 2, sz - 4, sz - 4, 'D'); D.px(sx, sy, 'D'); D.px(sx + sz - 1, sy + sz - 1, 'D'); D.px(sx + sz - 1, sy + 3, 'p'); D.px(sx + 4, sy + sz - 1, 'p');
      if (k >= 1) { g.kingCrest(274, by + 10); D.rect(sx + 5, sy + 6, 1, 3, 'p');   // (the King's crest, not the number: the arcade's game.js kingCrest)
        D.rect(sx + sz - 7, sy + sz - 9, 2, 1, 'p'); }
    }
    if (T > 34 && o.st >= 0) {
      const name = A.STAGES[o.st].name, ry = by + 28, w = D.tw(name) + 28, k = K.out(K.k(T, 34, 46)), rw = Math.round(w * k), rx = 160 - (rw >> 1);
      D.rect(rx, ry, rw, 13, 'H'); D.rect(rx, ry + 1, rw, 1, 'm'); D.rect(rx, ry + 11, rw, 1, 'm');
      for (let i = 0; i < 6; i++) { D.rect(rx - 8 + i, ry + 1 + i, 8 - i, 1, 'I'); D.rect(rx - 8 + i, ry + 11 - i, 8 - i, 1, 'I'); D.rect(rx + rw, ry + 1 + i, 8 - i, 1, 'I'); D.rect(rx + rw, ry + 11 - i, 8 - i, 1, 'I'); }
      if (k >= 1) D.text(name, 160, ry + 3, 'm', { a: 'c', sh: 'I' });
    }
    const qy = inQy();
    if (T > IN.sigT[ja ? 'ja' : 'en']) { if (ja) g.jtext(A.consts.JA.sig, 300, qy + 20, 'q', { a: 'r', layers: [['q', 0, 0]] }); else D.text('- MOCHI KING', 300, qy + 13, 'q', { a: 'r', sh: false }); }
    gg.restore();
    for (const rx of [x0 - 4, x1 - 4]) {
      D.rect(rx, y0, 8, y1 - y0, 'e'); D.rect(rx + 1, y0, 2, y1 - y0, 'd'); D.rect(rx + 6, y0, 1, y1 - y0, 'f');
      D.rect(rx - 1, y0 - 4, 10, 5, 'm'); D.rect(rx - 1, y0 - 4, 10, 1, 'l'); D.rect(rx - 1, y0, 10, 1, 'n');
      D.rect(rx - 1, y1 - 1, 10, 5, 'm'); D.rect(rx - 1, y1 - 1, 10, 1, 'l'); D.rect(rx - 1, y1 + 3, 10, 1, 'n');
    }
  });
}
YOFF = 16;
const inCells = (cv, x, y, w, h) => { const o = []; for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++) { const c = cellOf(cv, (x + xx) * 8, (y + yy) * 8 + YOFF); o.push(c ? c.w.join(',') + '/' + c.pal : ''); } return o; };
// the cells the stage's number and seal change (IN_B), and the ribbon's (rows 10..11 of IN_A)
const IN_DIG = range(51, 66), IN_RIB = range(50, 62);
const inBox = (ts, rows) => { let x0 = 99, x1 = -1, y0 = 99, y1 = -1;
  for (const t of ts) { const gen = inCells(introPic(t, { ja: false, st: -1 }), 0, 0, 40, 28);
    for (let s = 0; s < 5; s++) { const c = inCells(introPic(t, { ja: false, st: s }), 0, 0, 40, 28); c.forEach((k, i) => { const x = i % 40, y = i / 40 | 0; if (k !== gen[i] && rows(y)) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } }); } }
  return { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 }; };
const IN_FROM = 44, IN_UNTIL = 132;   // (and give them back as it rolls up: the canvas's cells left as they are, the plan writing only the ends that change, where the canvas cost ~250 lines a frame)
   // (the canvases take their cells from the plan once the scroll is open: while it unrolls their rows' maps and tiles every frame cost the V-blank ~60 lines; their pictures go up hidden from 30 / 34)
const IN_B = Object.assign({ name: 'inb', from: IN_FROM, stage: 8, chunk: 20, until: IN_UNTIL }, inBox(IN_DIG.concat([80]), y => y < 10));
const IN_R = inBox(IN_RIB.concat([80]), y => y >= 10 && y <= 11);
const IN_A = { en: { name: 'inae', x: 1, y: 10, w: 38, h: 4, from: IN_FROM, stage: 14, chunk: 24, until: IN_UNTIL }, ja: { name: 'inaj', x: 1, y: 10, w: 38, h: 5, from: IN_FROM, stage: 14, chunk: 24, until: IN_UNTIL } };
if (IN_R.x < 1 || IN_R.x + IN_R.w > 39) throw new Error('intro: the ribbon outside IN_A');
if (IN_B.y + IN_B.h > 10) throw new Error('intro: the number and seal reach the ribbon');
// the signatures must stay out of IN_A (the plan draws them; the word is written in IN_A at run time)
for (const ja of [0, 1]) { const a = IN_A[ja ? 'ja' : 'en'], c0 = inCells(introPic(80, { ja, st: -1 }), a.x, a.y, a.w, a.h), c1 = inCells(introPic(120, { ja, st: -1 }), a.x, a.y, a.w, a.h); if (c0.join() !== c1.join()) throw new Error('intro: the signature reaches IN_A (' + (ja ? 'ja' : 'en') + ')'); }
const IN_POOL = 496 - IN_A.ja.w * IN_A.ja.h - IN_B.w * IN_B.h;   // VRAM: the plan's tiles VT_TEXT + 0.., then IN_A's canvas, then IN_B's
const IN_CY = 3, IN_CH = { en: 19, ja: 21 };   // rows 3..21 (..23): the caps at y0 - 4 and y1 + 3
const PL_IN = ['en', 'ja'].map(l => plan('in' + l, { cx: 0, cy: IN_CY, cw: 40, ch: IN_CH[l], times: range(0, 150), draw: t => introPic(t, { ja: l === 'ja', st: -1 }), pool: [0, IN_POOL], B: 24, tUp: 0, regions: [IN_A[l], IN_B], cols: 1 }));
// the stage's pictures: the number bouncing in and the seal slammed (t 51..66), the ribbon unfolding (t 50..62)
const IN_PB = pics('indig', IN_B.x, IN_B.y, IN_B.w, IN_B.h, [].concat(...range(0, 4).map(s => IN_DIG.map(t => () => introPic(t, { ja: false, st: s }))), [() => introPic(IN_FROM, { ja: false, st: -1 })]));   // (last: the card without the stage's, as the canvas has it before: the first picture is the cells that differ from it)
const IN_PR = pics('inrib', IN_R.x, IN_R.y, IN_R.w, IN_R.h, [].concat(...range(0, 4).map(s => IN_RIB.map(t => () => introPic(t, { ja: false, st: s }))), [() => introPic(IN_FROM, { ja: false, st: -1 })]));
// Kurobane: for each frame, x, y (Mega Drive) and his frame (0, 1 flying, 2, 3 sitting, 0xFF none)
const IN_TG = [];
for (let t = 0; t <= 150; t++) {
  const hw = inHw(t), y0 = IN.y0; let x, y, f;
  if (t < 18) { const k = K.out(t / 18); x = 330 - (330 - 152) * k; y = -24 + (y0 - 24 + 24) * k - Math.sin(k * Math.PI) * 10; f = (t >> 2) & 1; }
  else if (t < 140) { x = 160 + hw - 20; y = y0 - 26 + (t > 40 ? Math.round(Math.sin(t / 10)) : 0); f = t < 40 || t > 132 ? (t >> 2) & 1 : 2 + ((t >> 4) & 1); }
  else { const k = K.inn(K.k(t, 140, 150)); x = 160 + hw - 20 - k * 120; y = y0 - 26 - k * 70; f = (t >> 2) & 1; }
  if (!hw && !(t < 20 || t > 140)) f = 0xFF;
  IN_TG.push(Math.round(x), Math.round(y) - 16, f);
}
// the sprites: each debtor's mugshot (its frame, the yokai in it, the pin: 3 × 3 cells), the letters of X n (in red ink)
const IN_YK = ['tanuki0', 'wisp0', 'crow0', 'kasa0', 'oni0', 'daruma0'];
const IN_SPR = (() => {
  const tiles = [], at = {};
  const add = (name, cw, ch, draw) => { const cv = pic(draw); let best = 0, be = 1e18; for (let p = 0; p < 2; p++) { let e = 0; for (let y = 0; y < ch * 8; y++) for (let x = 0; x < cw * 8; x++) { const l = cv.get(x, y); if (l != null) e += near(l, SPRP(PALS[p], PBASE + p))[1]; } if (e < be) { be = e; best = p; } }
    at[name] = { at: tiles.length, pal: PBASE + best };
    for (let x = 0; x < cw; x++) for (let y = 0; y < ch; y++) { const w = []; for (let r = 0; r < 8; r++) { let v = 0; for (let c = 0; c < 8; c++) { const l = cv.get(x * 8 + c, y * 8 + r); v = (v << 4) | (l == null ? 0 : near(l, SPRP(PALS[best], PBASE + best))[0]); } w.push(v >>> 0); } tiles.push(w); } };
  IN_YK.forEach((sp, i) => add('mug' + i, 3, 3, () => {
    const mx = 0, my = 1, gg = D.g; D.rect(mx + 1, my + 1, 18, 18, 'E'); D.rect(mx, my, 18, 18, 'F'); D.rect(mx + 1, my + 1, 16, 16, '9');
    const c = A.BB.sprCanvas(sp), big = c.width > 16;
    gg.save(); gg.beginPath(); gg.rect(mx + 1, my + 1, 16, 16); gg.clip(); gg.drawImage(c, big ? 4 : 0, big ? 1 : 0, 16, 16, mx + 1, my + 1 + (big ? 0 : 1), 16, 16); gg.restore();
    D.px(mx + 8, my - 1, 'F');
  }));
  for (const ch of 'X0123456789') add('ch' + ch, 1, 1, () => D.text(ch, 0, 0, 'q', { sh: 'E' }));
  return { tiles, at };
})();
const IN_BNC = range(0, 8).map(d => Math.round((1 - K.bounce(d / 8)) * 10));
save(introPic(100, { ja: false, st: 2 }), PREV + '/bt_intro.png'); save(introPic(100, { ja: true, st: 4 }), PREV + '/bt_introja.png'); save(introPic(28, { ja: false, st: 0 }), PREV + '/bt_intro28.png');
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
function endBase(ph, st, ks) {   // ph: the stars' step (0..6); st: 0 the mallet up, 1 down with sparks, 2 down; ks: the King chewing (0..3: frame ks & 1, bob ks >> 1)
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
    D.spr((ks || 0) & 1 ? 'king1' : 'king0', 194, 80 + ((ks || 0) >> 1));   // the King chewing the first of the mochi
  });
}
const E_BASE = (() => {
  const W = 40, H = 28, cells = cv => { const o = []; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) o.push(cellOf(cv, x * 8, y * 8 + YOFF)); return o; };
  const ref = cells(endBase(0, 0)), phs = range(0, 6).map(p => cells(endBase(p, 0))), sts = range(0, 2).map(st => cells(endBase(0, st)));
  const tl = [], tk = new Map(), word = c => { if (!c) return 0; const k = c.w.join(','); let i = tk.get(k); if (i == null) { i = tl.length; tl.push(c.w); tk.set(k, i); } return (c.pal << 13) | (1 + i); };
  const map = ref.map(word), key = c => c ? c.w.join(',') + '/' + c.pal : '';
  const varying = sets => { const v = new Set(); sets.forEach(cs => cs.forEach((c, i) => { if (key(c) !== key(sets[0][i])) v.add(i); })); return [...v].sort((a, b) => a - b); };
  const kss = range(0, 3).map(k => cells(endBase(0, 0, k)));
  const vs = varying(phs), vp = varying(sts), vk = varying(kss);
  if (vs.some(i => vp.includes(i))) throw new Error('THE END: a star twinkles in a cell the pounding changes');
  if (vk.some(i => vp.includes(i) || vs.includes(i))) throw new Error('THE END: the King in a cell the stars or the pounding change');
  // each state as the changes from the one before it (the states come round in order): runs along a row (cell, n, words)
  const ev = (sets, cellsOf) => sets.map((cs, si) => { const pv = sets[(si + sets.length - 1) % sets.length], o = [], ch = cellsOf.filter(i => key(cs[i]) !== key(pv[i]));
    let nr = 0; for (let j = 0; j < ch.length; ) { let k = j; while (k + 1 < ch.length && ch[k + 1] === ch[k] + 1 && (ch[k + 1] % 40) !== 0) k++; o.push(ch[j], k - j + 1); for (let q = j; q <= k; q++) o.push(word(cs[ch[q]])); nr++; j = k + 1; }
    return [nr].concat(o); });
  const eph = ev(phs, vs), est = ev(sts, vp), eks = ev(kss, vk);
  if (tl.length > 703) throw new Error('THE END: ' + tl.length + ' tiles for the night (VRAM 1..703)');
  console.log('theend   night tiles', tl.length, 'stars cells', vs.length, 'pounding cells', vp.length, 'king cells', vk.length);
  return { tl, map, eph, est, eks };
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
// the fireworks, the King's crumbs and the cast's balloons (draw.c draw_theend): sprite tiles in the night's free VRAM
// (after its BT_EN_NT tiles). A firework (the arcade's firework(j, f)) is a rising spark, a flash, then twelve embers
// flying out on a ring that droops: each ember an 8 × 8 sprite, its 2 × 2 head with two dots of its trail inward while
// the ring is growing (the arcade's 24 embers and their inner dots, in the sprites the screen can take). Embers inside the
// moon's halo are not drawn (the arcade draws the moon over them).
const FW_SETS = [['m', 'l', 'n'], ['p', 's', 'q'], ['x', '6', 'y'], ['g', 'B', 'h'], ['w', 's', 'u']], FW_N = 16, FW_NJ = 20;
const E_FW = (() => {
  const tiles = [], pals = {};
  const bestPal = ls => { let best = 2, be = 1e18; for (const p of [2, 3]) { const e = ls.reduce((a, l) => a + near(l, PALS[p])[1], 0); if (e < be) { be = e; best = p; } } return best; };
  const cut = (cv, cw, ch, p) => { for (let x = 0; x < cw; x++) for (let y = 0; y < ch; y++) { const w = []; for (let r = 0; r < 8; r++) { let v = 0; for (let c = 0; c < 8; c++) { const l = cv.get(x * 8 + c, y * 8 + r); v = (v << 4) | (l == null ? 0 : near(l, PALS[p])[0]); } w.push(v >>> 0); } tiles.push(w); } };
  const add = (name, ls, cw, ch, draw) => { const p = bestPal(ls); pals[name] = { at: tiles.length, pal: p }; cut(pic(draw), cw, ch, p); };
  add('rise', ['l', 'n'], 1, 1, () => { D.rect(3, 0, 1, 3, 'l'); D.px(3, 4, 'n'); });
  add('crumb', ['D', '7'], 1, 1, () => { K.disc(4, 4, 2, 'D'); D.px(3, 3, '7'); });
  add('crumb3', ['D', '7'], 1, 1, () => { K.disc(4, 4, 3, 'D'); D.px(3, 3, '7'); });
  add('balloon', ['F', 'p', 'l'], 1, 2, () => { D.rect(4, 5, 1, 10, 'F'); K.disc(4, 3, 3, 'p'); D.px(3, 2, 'l'); });
  const FL = range(0, 5).map(e => 6 - e / 64 * 50);
  pals.flash = { at: tiles.length, pal: bestPal(['D']) };
  for (const r of FL) cut(pic(() => K.disc(8, 8, r, 'D')), 2, 2, pals.flash.pal);
  // the embers: [set][kind][angle]; kinds: 0 head cols[1] + trail, 1 head cols[0] + trail, 2 head cols[0], 3 head cols[2]
  const ang = i => i / FW_N * Math.PI * 2, HP = range(0, FW_N - 1).map(i => [Math.round(2.5 + 2.5 * Math.cos(ang(i))), Math.round(2.5 + 2.5 * Math.sin(ang(i)))]);
  pals.emb = { at: tiles.length, pal: [] };
  for (const cols of FW_SETS) {
    const p = bestPal(cols); pals.emb.pal.push(p);
    for (let kind = 0; kind < 4; kind++) for (let i = 0; i < FW_N; i++) cut(pic(() => {
      const [hx, hy] = HP[i], c = kind === 0 ? cols[1] : kind === 3 ? cols[2] : cols[0];
      if (kind < 2) { D.px(Math.round(hx + 0.5 - 3 * Math.cos(ang(i))), Math.round(hy + 0.5 - 3 * Math.sin(ang(i))), cols[0]); D.px(Math.round(hx + 0.5 - 6 * Math.cos(ang(i))), Math.round(hy + 0.5 - 6 * Math.sin(ang(i))), cols[2]); }
      D.rect(hx, hy, 2, 2, c);
    }), 1, 1, p);
  }
  // each firework of the round of FW_NJ: its centre (the screen's y), its ring's radius - 28, its colours
  const J = [];
  for (let j = 0; j < FW_NJ; j++) { const r = K.rnd(j * 31 + 5), side = j & 1, x = side ? 236 + r() * 70 : 14 + r() * 70, y = 26 + r() * 60; J.push(Math.round(x), Math.round(y) - 16, Math.round(r() * 10), (j * 3) % 5); }
  // each ember's sprite corner from the centre, for each radius and frame of the burst (the droop in it)
  const OFS = [];
  for (let ri = 0; ri <= 10; ri++) for (let e = 0; e < 64; e++) { const k = e / 64, R = (28 + ri) * K.out(Math.min(1, k * 1.8)), droop = k * k * 18;
    for (let i = 0; i < FW_N; i++) OFS.push(Math.floor(Math.cos(ang(i)) * R) - HP[i][0], Math.floor(Math.sin(ang(i)) * R + droop) - HP[i][1]); }
  const RISE = range(0, 15).map(f => Math.round(K.out(f / 16) * 256));
  const MOON = range(0, 66).map(dy => Math.floor(Math.sqrt(66 * 66 - dy * dy)));
  console.log('theend   fireworks tiles', tiles.length);
  return { tiles, pals, J, OFS, RISE, MOON };
})();
save(endScroll(86), PREV + '/bt_end_scroll.png'); save(endBase(0, 1), PREV + '/bt_end_night.png');
PALS = SAVE_PALS; PBASE = 2; YOFF = 0;

/* ---------------- output ---------------- */
const streams = STORY.STREAMS.concat(PL_CLEAR.rs, PL_END.rs, CL_RODS, PL_IN[0].rs, PL_IN[1].rs.filter(r => { if (r.name !== 'inb') return true; if (r.ev.join() !== PL_IN[0].rs.find(q => q.name === 'inb').ev.join()) throw new Error('intro: IN_B differs by language'); return false; }), [IN_PB, IN_PR]);
const plans = [PL_CLEAR, PL_SEAL, PL_SEAL.pre, PL_END].concat(PL_IN, STORY.PLANS);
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
h += `#define BT_CL_POOL ${CL_POOL}\n#define BT_SEAL_PRE ${SEAL_PRE}\n`;
for (const [pre, R] of [['CL', CL_REG]]) for (const r of R) h += `#define BT_R_${r.name.toUpperCase()} ${r.x}, ${r.y}, ${r.w}, ${r.h}\n`;
for (const [k, v] of Object.entries(CL)) h += `#define BT_CL_${k.toUpperCase()} ${/Y$|^y[01]$/.test(k) ? v - 16 : v}\n`;
// CLEAR's sprites, the souls' flight, the sparkles, Pyon's hop, the stroke, when each rod's beads go in
c += `const u32 BT_CL_SPR[${CL_SPR.tiles.length * 8}] = {${CL_SPR.tiles.flat().map(v => "0x" + (v >>> 0).toString(16)).join(",")}};\n`; h += `extern const u32 BT_CL_SPR[];\n#define BT_CL_NSPR ${CL_SPR.tiles.length}\n`;
for (const [n, v] of Object.entries(CL_SPR.at)) h += `#define BT_CLS_${n.toUpperCase()} ${v.at}\n#define BT_CLP_${n.toUpperCase()} ${v.pal}\n`;
c += `const s16 BT_CL_SOUL[${CL_SOUL.length}] = {${CL_SOUL.join(',')}};\n`; h += 'extern const s16 BT_CL_SOUL[];\n';
c += `const s8 BT_CL_SPK[${CL_SPK.length}] = {${CL_SPK.join(',')}};\n`; h += 'extern const s8 BT_CL_SPK[];\n';
c += `const u8 BT_CL_HOP[512] = {${CL_HOP.join(',')}};\nconst u8 BT_CL_STRW[45] = {${CL_STRW.join(',')}};\nconst u8 BT_CL_TAIL[45] = {${CL_TAIL.join(',')}};\nconst u8 BT_CL_NTOP[5] = {${CL_NTOP.join(',')}};\nconst u8 BT_TXMAP[16] = {${SL[0].map(l => l == null ? 0 : near(l, SL[1])[0]).join(',')}};   /* a P2 colour index -> the nearest in P3 (draw.c cl_cell: STAGE n's pixels in a cell of CLEAR!'s letters) */\nconst u8 BT_CL_NBOT[5] = {${CL_NBOT.join(',')}};\nconst u8 BT_CL_RODT[5] = {${CL_RODT.join(',')}};\n`;
h += 'extern const u8 BT_CL_HOP[512];\nextern const u8 BT_CL_STRW[45];\nextern const u8 BT_CL_TAIL[45];\nextern const u8 BT_CL_NTOP[5];\nextern const u8 BT_TXMAP[16];\nextern const u8 BT_CL_NBOT[5];\nextern const u8 BT_CL_RODT[5];\n';
h += `#define BT_SEAL_N ${SEAL_N}\n`;
// CONTINUE's smoke (draw.c): for each tenth of a pixel up the column (0..699), its rise in pixels and the reach of its sway (eighths of a pixel)
c += `const u8 BT_SMOKE[1400] = {${range(0, 699).map(ph => [Math.floor(ph / 10), Math.round((20 + Math.floor(ph / 9)) * 0.8)].join(',')).join(',')}};\n`; h += 'extern const u8 BT_SMOKE[1400];\n';
// the run-time colours on the censer canvas (its own P3): the incense stick and its glowing tip
// (above the censer the stick's cells hold only it and the ash: P2, which has the greens; its dark side in '1')
for (const [n, l] of [['SMOKE0', '6'], ['SMOKE1', '8'], ['SMOKE2', '9']]) { const j = l === 'j' ? 1 : near(l, SL[0])[0]; h += `#define BT_P2_${n} ${j}   /* '${l}' -> '${SL[0][j]}' */\n`; }
c += `const s8 BT_CO_YO[19] = {${range(0, 18).map(t => Math.round((1 - K.out(K.k(t, 0, 18))) * 30 / 8) * 8).join(',')}};\n`; h += 'extern const s8 BT_CO_YO[19];\n';
// the run-time texts' colours, in P2 (a canvas tile takes the palette of its last pixel: the paper's palette)
for (const [n, l] of [['INK', 'f'], ['NAME', '8'], ['RED', 'q'], ['RED2', 'r'], ['PALE', 'E'], ['PAPER', 'D'], ['STAGE', 'e']]) h += `#define BT_PC_${n} 0x${(0x20 | near(l, SL[0])[0]).toString(16)}   /* '${l}' -> '${SL[0][near(l, SL[0])[0]]}' */\n`;
// THE END: the night's tiles and map (words: palette << 13 | VRAM tile), the stars' steps and the pounding's states
// (each: the runs of cells it changes from the one before: count, then cell index, n, n words; _IX: where each starts), the sprites' tiles (the cloud's two sprites, then the petals)
const hx32 = a => a.flat().map(v => '0x' + (v >>> 0).toString(16).padStart(8, '0')).join(',');
c += `const u32 BT_EN_TILES[${E_BASE.tl.length * 8}] = {${hx32(E_BASE.tl)}};\n`;
c += `const u16 BT_EN_MAP[1120] = {${E_BASE.map.join(',')}};\n`;
for (const [n, sets] of [['STARS', E_BASE.eph], ['POUND', E_BASE.est], ['KING', E_BASE.eks]]) { const ix = []; let o = 0; for (const e of sets) { ix.push(o); o += e.length; }
  c += `const u16 BT_EN_${n}[${o}] = {${sets.flat().join(',')}};\nconst u16 BT_EN_${n}_IX[${ix.length}] = {${ix.join(',')}};\n`; h += `extern const u16 BT_EN_${n}_IX[];\n`; }
c += `const u32 BT_EN_SPR[${E_SPR.tiles.length * 8}] = {${hx32(E_SPR.tiles)}};\n`;
c += `const u32 BT_EN_FW[${E_FW.tiles.length * 8}] = {${hx32(E_FW.tiles)}};\n`; h += 'extern const u32 BT_EN_FW[];\n';
c += `const u16 BT_EN_PX[18] = {${range(0, 17).map(i => (i * 6784) % 42240).join(',')}};\nconst u16 BT_EN_PY[18] = {${range(0, 17).map(i => (i * 2368) % 16000).join(',')}};\nconst u8 BT_EN_PC[18] = {${range(0, 17).map(i => i % 3).join(',')}};\n`;
c += `const s16 BT_EN_PSIN[256] = {${range(0, 255).map(a => Math.floor(Math.round(16384 * Math.sin(a * 2 * Math.PI / 256)) * 10 / 128)).join(',')}};\n`;
h += 'extern const u16 BT_EN_PX[18];\nextern const u16 BT_EN_PY[18];\nextern const u8 BT_EN_PC[18];\nextern const s16 BT_EN_PSIN[256];\n';
c += `const s16 BT_FW_J[${E_FW.J.length}] = {${E_FW.J.join(',')}};\n`; h += 'extern const s16 BT_FW_J[];\n';
c += `const s8 BT_FW_OFS[${E_FW.OFS.length}] = {${E_FW.OFS.join(',')}};\n`; h += 'extern const s8 BT_FW_OFS[];\n';
c += `const u16 BT_FW_RISEK[16] = {${E_FW.RISE.join(',')}};\nconst u8 BT_FW_MOON[67] = {${E_FW.MOON.join(',')}};\nconst u8 BT_FW_EPAL[5] = {${E_FW.pals.emb.pal.join(',')}};\n`;
h += 'extern const u16 BT_FW_RISEK[16];\nextern const u8 BT_FW_MOON[67];\nextern const u8 BT_FW_EPAL[5];\n';
h += `#define BT_EN_FWN ${E_FW.tiles.length}\n#define BT_FW_NJ ${FW_NJ}\n#define BT_FW_N ${FW_N}\n`;
for (const k of ['rise', 'crumb', 'crumb3', 'balloon', 'flash']) h += `#define BT_FW_${k.toUpperCase()} ${E_FW.pals[k].at}\n#define BT_FW_P${k.toUpperCase()} ${E_FW.pals[k].pal}\n`;
h += `#define BT_FW_EMB ${E_FW.pals.emb.at}\n`;
if (E_BASE.tl.length + E_FW.tiles.length > 703) throw new Error('THE END: the night and the fireworks need ' + (E_BASE.tl.length + E_FW.tiles.length) + ' tiles (VRAM 1..703)');
h += `extern const u32 BT_EN_TILES[];\nextern const u16 BT_EN_MAP[];\nextern const u16 BT_EN_STARS[];\nextern const u16 BT_EN_POUND[];\nextern const u16 BT_EN_KING[];\nextern const u32 BT_EN_SPR[];\n`;
h += `#define BT_EN_NT ${E_BASE.tl.length}\n#define BT_EN_NSPR ${E_SPR.tiles.length}\n`;
h += `#define BT_EN_CPAL ${E_SPR.cpal}\n#define BT_EN_PPAL0 ${E_SPR.ppal[0]}\n#define BT_EN_PPAL1 ${E_SPR.ppal[1]}\n#define BT_EN_POOL ${EN_POOL}\n#define BT_EN_SCORE_PC 0x${EN_SCORE_PC.toString(16)}\n`;
for (const r of EN_REG) h += `#define BT_R_${r.name.toUpperCase()} ${r.x}, ${r.y}, ${r.w}, ${r.h}\n`;
for (const [k, v] of Object.entries(EN)) h += `#define BT_EN_${k.toUpperCase()} ${v}\n`;
// the stage card: its regions, pool, Kurobane's path, the sprites' tiles (mugshots, the letters of X n), the mugshots' drop
for (const r of [IN_A.en, IN_A.ja, IN_B]) h += `#define BT_R_${r.name.toUpperCase()} ${r.x}, ${r.y}, ${r.w}, ${r.h}\n`;
h += `#define BT_IN_FROM ${IN_FROM}\n#define BT_IN_UNTIL ${IN_UNTIL}\n#define BT_IN_POOL ${IN_POOL}\n#define BT_IN_CY ${IN_CY}\n#define BT_IN_CH_EN ${IN_CH.en}\n#define BT_IN_CH_JA ${IN_CH.ja}\n#define BT_IN_NA_JA ${IN_A.ja.w * IN_A.ja.h}\n#define BT_IN_NA_EN ${IN_A.en.w * IN_A.en.h}\n`;
h += `#define BT_IN_DIG0 ${IN_DIG[0]}\n#define BT_IN_NDIG ${IN_DIG.length}\n#define BT_IN_RIB0 ${IN_RIB[0]}\n#define BT_IN_NRIB ${IN_RIB.length}\n#define BT_IN_SIGT_EN ${IN.sigT.en + 16}\n#define BT_IN_SIGT_JA ${IN.sigT.ja + 16}\n`;
h += `#define BT_IN_QY_EN ${inQy() - 16}\n#define BT_IN_RY_EN ${inRy(false) - 16}\n#define BT_IN_RY_JA ${inRy(true) - 16}\n`;
c += `const s16 BT_IN_TG[${IN_TG.length}] = {${IN_TG.join(',')}};\n`; h += 'extern const s16 BT_IN_TG[];\n';
c += `const u32 BT_IN_SPR[${IN_SPR.tiles.length * 8}] = {${IN_SPR.tiles.flat().map(v => '0x' + (v >>> 0).toString(16)).join(',')}};\n`; h += `extern const u32 BT_IN_SPR[];\n#define BT_IN_NSPR ${IN_SPR.tiles.length}\n`;
for (const [n, v] of Object.entries(IN_SPR.at)) h += `#define BT_INS_${n.toUpperCase()} ${v.at}\n#define BT_INP_${n.toUpperCase()} ${v.pal}\n`;
c += `const u8 BT_IN_BNC[9] = {${IN_BNC.join(',')}};\n`; h += 'extern const u8 BT_IN_BNC[9];\n';
c += STORY.out.c; h += STORY.out.h;
h += '#endif\n';
// READY!: the banner draw.c drew at run time (banner_open: the box, its frame, the letters at 2× with their shadow) as
// tiles made here, a DMA from the ROM when it opens (drawn, it cost ~400 lines the frame the stage card or a life lost
// hands over to it). The same pixels: canvas.c cv_rect / cv_frame / cv_text (sc 2), the 7×7 font of data/texts.c, in P2
{ const tx = fs.readFileSync(path.join(OUT, 'texts.c'), 'utf8'), arr = n => tx.match(new RegExp(n + '\\[\\d+\\] = \\{([^}]*)\\}'))[1].split(',').map(Number);
  const FB = arr('FONT_BITS'), FI = arr('FONT_IDX'), txt = 'READY!', tw = txt.length * 16 - 2, w = tw + 24, x = 160 - (w >> 1), y = 88, hh = 26;
  const cx0 = x >> 3, cy0 = y >> 3, cw = ((x + w + 7) >> 3) - cx0, ch = ((y + hh + 7) >> 3) - cy0, px = new Map(), M = 14, K = 1;   // (P2: 'm' 14, '1' 1)
  const put = (X, Y, v) => px.set(X + ',' + Y, v);
  for (let Y = y; Y < y + hh; Y++) for (let X = x; X < x + w; X++) put(X, Y, Y === y || Y === y + hh - 1 || X === x || X === x + w - 1 ? M : K);
  const x0 = 160 - (tw >> 1);
  for (const [dx, dy, v] of [[2, 2, K], [0, 0, M]]) for (let k = 0; k < txt.length; k++) { const g = FB.slice(FI[txt.charCodeAt(k)] * 7, FI[txt.charCodeAt(k)] * 7 + 7); for (let r = 0; r < 7; r++) for (let i = 0; i < 7; i++) if (g[r] & (64 >> i)) for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) put(x0 + k * 16 + i * 2 + a + dx, y + 6 + r * 2 + b + dy, v); }
  const T = []; for (let cy = 0; cy < ch; cy++) for (let cx = 0; cx < cw; cx++) for (let r = 0; r < 8; r++) { let v = 0; for (let i = 0; i < 8; i++) v = (v << 4) | (px.get(((cx0 + cx) * 8 + i) + ',' + ((cy0 + cy) * 8 + r)) || 0); T.push(v >>> 0); }
  c += `const u32 BT_READY_T[${T.length}] = {${T.join(',')}};\n`;
  h += `extern const u32 BT_READY_T[];\n#define BT_READY_BOX ${x}, ${y}, ${w}, ${hh}\n#define BT_READY_N ${cw * ch}\n`; }
fs.writeFileSync(path.join(OUT, 'between.c'), c); fs.writeFileSync(path.join(OUT, 'between.h'), h);
console.log('tiles', tiles.length, '(' + (tiles.length * 32 / 1024).toFixed(1) + ' KB), uploads', UP.length, '(' + (UP.length * 32 / 1024).toFixed(1) + ' KB)');
