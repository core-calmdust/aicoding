/* サムクロス — the board: a canvas grid of clue tiles and white cells. Tap a cell to choose it, the number pad (app.js) puts a digit
   or a pencil mark in it; the runs of the chosen cell are tinted, a run that adds up lights its clue, a run that cannot add up any
   more turns its clue red. Variants draw their own marks: × before a product clue, ? for a hidden clue, a soft grey disc in the
   even cells (偶数マス), a small chevron on the wall between two cells (大小). Same API shape as the other puzzle boards
   (create / thumb / SCENES / sceneOf / PALETTES / stops / journey), so app.js keeps the portal's frame. */
(function () {
'use strict';
const HE = window.SumEngine;
const now = () => performance.now();
const ease = { out: t => 1 - Math.pow(1 - t, 3), back: t => { const c = 1.9; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); } };
const hex = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16));
const rgb = (c, a) => a == null ? `rgb(${c.map(v => Math.round(v)).join(',')})` : `rgba(${c.map(v => Math.round(v)).join(',')},${a})`;
const mix = (a, b, f) => a.map((v, i) => v + (b[i] - v) * f);
const FONT = (w, px) => `${w} ${px}px Jost, 'Zen Maru Gothic', system-ui, sans-serif`;

// ------------------------------------------------------------------ the six looks of the board (a level's group of ten picks one)
// blk / blk2: the clue tiles (top / bottom of their gradient); clue: their numbers; cell: a white cell; hl: the chosen cell's runs;
// sel: the chosen cell's ring; ink: the player's digits; memo: pencil marks; ok / bad: a run that adds up / cannot; acc: chips, glow
const SCENES = {
  mint:  { blk: '#2f7a72', blk2: '#22605a', clue: '#ffffff', cell: '#fbfefd', line: '#cfe5df', hl: '#e2f3ec', sel: '#f2b84b', ink: '#1f4f4a', memo: '#5f8d87', ok: '#4dbb95', bad: '#e2685a', acc: '#2b97a0', bg: '#e4f1ee', name: 'mint' },
  sky:   { blk: '#33689c', blk2: '#264f7a', clue: '#ffffff', cell: '#fbfcff', line: '#d2def0', hl: '#e4edfa', sel: '#f2b84b', ink: '#21406a', memo: '#62799c', ok: '#4dafc0', bad: '#e2685a', acc: '#3d7fd0', bg: '#e5edf7', name: 'sky' },
  peach: { blk: '#b9664a', blk2: '#954d36', clue: '#fffaf5', cell: '#fffaf6', line: '#f0dcd0', hl: '#fbe9de', sel: '#e0a23a', ink: '#6a3424', memo: '#a07462', ok: '#64b48c', bad: '#d9473c', acc: '#e08a5e', bg: '#f6ebe4', name: 'peach' },
  lilac: { blk: '#6c5a9c', blk2: '#53447d', clue: '#ffffff', cell: '#fcfbff', line: '#e0daf0', hl: '#eee8fb', sel: '#f2b84b', ink: '#40336a', memo: '#7b6fa0', ok: '#5cb39c', bad: '#e2685a', acc: '#8a6ed0', bg: '#eeeaf7', name: 'lilac' },
  sand:  { blk: '#8d6c3e', blk2: '#6f532d', clue: '#fffbf0', cell: '#fffdf6', line: '#ece2c8', hl: '#f6eed6', sel: '#d98f3a', ink: '#553f20', memo: '#8f7a55', ok: '#6aae7c', bad: '#d9473c', acc: '#c49a3e', bg: '#f3ede0', name: 'sand' },
  night: { blk: '#16223a', blk2: '#0f182b', clue: '#cfe0ff', cell: '#2a3a5a', line: '#3a4c70', hl: '#34486e', sel: '#ffcf78', ink: '#eef3ff', memo: '#a7b8d8', ok: '#6fd6b0', bad: '#ff7f73', acc: '#7fb0ff', bg: '#182339', dark: 1, name: 'night' },
};
const SC_ORDER = ['mint', 'sky', 'peach', 'lilac', 'sand', 'night'];
const sceneOf = g => SC_ORDER[Math.floor((g | 0) / 10) % SC_ORDER.length];
const colOf = {}; for (const k in SCENES) { colOf[k] = {}; for (const c in SCENES[k]) if (typeof SCENES[k][c] === 'string' && SCENES[k][c][0] === '#') colOf[k][c] = hex(SCENES[k][c]); }

function rr(g, x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
const clueText = (R) => R.op === 'h' ? '?' : (R.op === 'p' ? '×' : '') + R.c;

// one clue tile (also the thumbnails' and the rules' pictures): the gradient, the diagonal, the across number up right, the down number down left
function drawClue(g, T, x, y, c, P, o, st, hot) {
  const C = colOf[T.name], gap = Math.max(1, c * .045), w = c - gap * 2;
  const gr = g.createLinearGradient(x, y, x + c * .4, y + c); gr.addColorStop(0, T.blk); gr.addColorStop(1, T.blk2);
  g.fillStyle = gr; rr(g, x + gap, y + gap, w, w, c * .16); g.fill();
  if (!o || (o.a < 0 && o.d < 0)) return;
  g.save(); g.strokeStyle = rgb(C.clue, .32); g.lineWidth = Math.max(1, c * .03);
  g.beginPath(); g.moveTo(x + gap + c * .1, y + gap + c * .1); g.lineTo(x + c - gap - c * .1, y + c - gap - c * .1); g.stroke();
  const num = (r, cx, cy) => { const R = P.runs[r], s = clueText(R), len = s.length, fs = c * (len >= 4 ? .24 : len === 3 ? .28 : .34);
    const state = st ? HE.runState(P, st, r) : ''; let col = C.clue;
    if (state === 'ok') col = mix(C.ok, [255, 255, 255], .35); else if (state === 'bad') col = mix(C.bad, [255, 255, 255], .2);
    if (hot && hot.has(r)) { g.fillStyle = rgb(C.clue, .16); g.beginPath(); g.arc(cx, cy, c * .2, 0, 7); g.fill(); }
    g.fillStyle = rgb(col); g.font = FONT(700, fs); g.fillText(s, cx, cy + fs * .04);
    if (state === 'ok') { g.strokeStyle = rgb(col, .9); g.lineWidth = Math.max(1, c * .025); g.beginPath(); g.moveTo(cx - fs * .45, cy + fs * .62); g.lineTo(cx + fs * .45, cy + fs * .62); g.stroke(); } };
  g.textAlign = 'center'; g.textBaseline = 'middle';
  if (o.a >= 0) num(o.a, x + c * .68, y + c * .3);
  if (o.d >= 0) num(o.d, x + c * .32, y + c * .7);
  g.restore();
}

// ------------------------------------------------------------------ the live board
function create(cv, opts) {
  opts = opts || {};
  const g = cv.getContext('2d');
  if (getComputedStyle(cv).position === 'static') cv.style.position = 'relative';
  let T = SCENES[opts.theme] || SCENES.mint, P = null, st = null;
  let W = 0, H = 0, dpr = 1, cell = 40, ox = 0, oy = 0;
  let raf = 0, sel = -1, cleared = false, hintFx = null, clearFx = null, press = null;
  let fixCap = 0, fixTop = 0, frameOn = false;
  const pops = new Map();   // cell → { t0, kind: 'put'|'bad'|'erase' }
  const glow = new Map();   // run → t0 (it just added up)
  const flash = new Map();  // cell → { t0, col }
  const hap = p => { if (opts.haptics && opts.haptics() && navigator.vibrate) try { navigator.vibrate(p); } catch (e) {} };
  const SND = () => opts.sound || null;

  function fitBox(aw, ah, cap) { const c = Math.max(8, Math.min((aw) / P.W, (ah) / P.H, cap || 1e9)); return { cell: c, w: Math.floor(c * P.W), h: Math.floor(c * P.H), tr: false }; }
  function layout() {
    const R0 = cv.getBoundingClientRect(); W = R0.width; H = R0.height;
    dpr = Math.min(window.devicePixelRatio || 1, 3);
    cv.width = Math.max(1, Math.round(W * dpr)); cv.height = Math.max(1, Math.round(H * dpr));
    if (!P || W < 24 || H < 24) return;
    layout.n = (layout.n || 0) + 1;
    const top = opts.topGap ? Math.max(0, opts.topGap() | 0) : 0, bot = opts.botGap ? Math.max(0, opts.botGap() | 0) : 0;
    if (!opts.mini && frameOn) { const T0 = Math.min(fixTop, H * .3), f = fitBox(W, H - T0, fixCap || 1e9); cell = f.cell; ox = (W - f.w) / 2; oy = T0 + (H - T0 - f.h) / 2; }
    else { const pad = opts.mini ? Math.max(6, Math.min(W, H) * .04) : Math.max(8, Math.min(W, H) * .035), cap = opts.cellMax || (opts.mini ? 64 : 76);
      cell = Math.max(8, Math.min((W - pad * 2) / P.W, (H - top - bot - pad * 2) / P.H, cap)); ox = (W - cell * P.W) / 2; oy = top + (H - top - bot - cell * P.H) / 2; }
    draw();
  }
  const cx = g0 => ox + (g0 % P.W) * cell, cy = g0 => oy + Math.floor(g0 / P.W) * cell;

  // ---------------------------------------------------------- drawing
  function draw() {
    if (!P) return; draw.n = (draw.n || 0) + 1;
    const t = now(), C = colOf[T.name];
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
    // the frame under the grid
    g.fillStyle = T.blk2; rr(g, ox - cell * .04, oy - cell * .04, cell * P.W + cell * .08, cell * P.H + cell * .08, cell * .24); g.fill();
    const hot = new Set(); if (sel >= 0 && !cleared) for (const r of P.cr[sel]) if (r >= 0) hot.add(r);
    const hotCells = new Set(); hot.forEach(r => P.runs[r].cells.forEach(i => hotCells.add(i)));
    const bad = st ? HE.clashes(P, st) : new Set();
    const gap = Math.max(1, cell * .045), rad = cell * .16;
    for (let gg = 0; gg < P.W * P.H; gg++) {
      const x = cx(gg), y = cy(gg), i = P.at[gg];
      if (i < 0) { drawClue(g, T, x, y, cell, P, P.clue.get(gg), st, hot); continue; }
      // the cell: its paper, the tint of the chosen runs, the clear wave
      let base = C.cell; if (hotCells.has(i)) base = C.hl;
      let sc = 1; const pp = pops.get(i); if (pp) { const f = Math.min(1, (t - pp.t0) / 260); sc = pp.kind === 'put' ? .9 + .1 * ease.back(f) : 1; if (f >= 1) pops.delete(i); }
      if (clearFx) { const d = (Math.floor(gg / P.W) + gg % P.W) * 45, f = Math.max(0, Math.min(1, (t - clearFx.t0 - d) / 420)); if (f > 0 && f < 1) { base = mix(base, C.ok, Math.sin(f * Math.PI) * .55); sc = 1 + Math.sin(f * Math.PI) * .06; } }
      const fl = flash.get(i); if (fl) { const f = (t - fl.t0) / 700; if (f >= 1) flash.delete(i); else base = mix(base, fl.col, Math.sin(Math.min(1, f) * Math.PI) * .6); }
      const w = (cell - gap * 2) * sc, xx = x + cell / 2 - w / 2, yy = y + cell / 2 - w / 2;
      g.fillStyle = rgb(base); rr(g, xx, yy, w, w, rad); g.fill();
      if (P.par[i] === 2) { g.fillStyle = T.dark ? 'rgba(255,255,255,.1)' : rgb(C.blk, .13); g.beginPath(); g.arc(x + cell / 2, y + cell / 2, w * .36, 0, 7); g.fill(); }
      // the hint's cell: a golden ring that breathes
      if (hintFx && hintFx.i === i) { const a = .55 + .45 * Math.sin(t / 220); g.strokeStyle = hintFx.kind === 'wrong' ? rgb(C.bad, a) : rgb(hex('#f2b84b'), a); g.lineWidth = Math.max(2, cell * .07); rr(g, xx + 1.5, yy + 1.5, w - 3, w - 3, rad); g.stroke(); }
      if (i === sel && !cleared) { g.strokeStyle = T.sel; g.lineWidth = Math.max(2, cell * .075); rr(g, xx + g.lineWidth / 2, yy + g.lineWidth / 2, w - g.lineWidth, w - g.lineWidth, rad * .9); g.stroke(); }
      const v = st ? st.v[i] : 0;
      g.textAlign = 'center'; g.textBaseline = 'middle';
      if (v) { const fs = cell * .56 * sc; g.font = FONT(600, fs); g.fillStyle = bad.has(i) ? T.bad : (cleared ? rgb(mix(C.ink, C.ok, .35)) : T.ink); g.fillText(String(v), x + cell / 2, y + cell / 2 + fs * .05); }
      else if (st && st.m[i]) { const fs = cell * .22; g.font = FONT(600, fs); g.fillStyle = T.memo;
        for (let d = 1; d <= 9; d++) if (st.m[i] & (1 << d)) { const a = (d - 1) % 3, b = Math.floor((d - 1) / 3); g.fillText(String(d), x + cell * (.25 + a * .25), y + cell * (.26 + b * .25)); } }
    }
    // the inequality chevrons on the walls (the point is at the smaller cell)
    for (const q of P.iq) { const ga = P.cells[q.lo], gb = P.cells[q.hi], ax = cx(ga) + cell / 2, ay = cy(ga) + cell / 2, bx = cx(gb) + cell / 2, by = cy(gb) + cell / 2;
      const mx = (ax + bx) / 2, my = (ay + by) / 2, ux = Math.sign(ax - bx), uy = Math.sign(ay - by), s = cell * .12;
      const okq = st && st.v[q.lo] && st.v[q.hi] ? st.v[q.lo] < st.v[q.hi] : null;
      g.save(); g.translate(mx, my); g.fillStyle = T.dark ? '#16223a' : '#ffffff'; g.beginPath(); g.arc(0, 0, s * 1.35, 0, 7); g.fill();
      g.strokeStyle = okq === false ? T.bad : T.blk; g.lineWidth = Math.max(1.6, cell * .05); g.lineCap = 'round'; g.lineJoin = 'round';
      g.beginPath(); g.moveTo(-uy * s * .9 - ux * s * .45, -ux * s * .9 - uy * s * .45); g.lineTo(ux * s * .55, uy * s * .55); g.lineTo(uy * s * .9 - ux * s * .45, ux * s * .9 - uy * s * .45); g.stroke(); g.restore(); }
    // a run that just added up: a soft light along it
    glow.forEach((t0, r) => { const f = (t - t0) / 650; if (f >= 1) { glow.delete(r); return; } const R = P.runs[r], a = P.cells[R.cells[0]], b = P.cells[R.cells[R.n - 1]];
      const x0 = cx(a) + gap, y0 = cy(a) + gap, x1 = cx(b) + cell - gap, y1 = cy(b) + cell - gap, p = ease.out(f);
      const gr = R.dir ? g.createLinearGradient(0, y0, 0, y1) : g.createLinearGradient(x0, 0, x1, 0);
      gr.addColorStop(Math.max(0, p - .25), rgb(C.ok, 0)); gr.addColorStop(p, rgb(C.ok, .45 * (1 - f * .6))); gr.addColorStop(Math.min(1, p + .02), rgb(C.ok, 0));
      g.fillStyle = gr; rr(g, x0, y0, x1 - x0, y1 - y0, rad); g.fill(); });
    if (pops.size || glow.size || flash.size || hintFx || (clearFx && t - clearFx.t0 < (P.W + P.H) * 45 + 500)) loop();
  }
  function loop() { if (raf) return; raf = requestAnimationFrame(() => { raf = 0; draw(); }); }
  const kick = () => loop();

  // ---------------------------------------------------------- moves
  function after(i, kind, d) {
    hintFx = null;
    if (kind === 'put' && d) { pops.set(i, { t0: now(), kind: 'put' });
      for (const r of P.cr[i]) if (r >= 0 && HE.runState(P, st, r) === 'ok') { glow.set(r, now()); const S = SND(); if (S && S.run) S.run(); hap(12); }
      if (HE.clashes(P, st).has(i)) { const S = SND(); if (S && S.bad) S.bad(); hap([8, 40, 8]); } }
    if (opts.onMove) opts.onMove(st, { type: kind, i, d });
    if (HE.done(P, st)) { cleared = true; sel = -1; clearFx = { t0: now() }; const S = SND(); if (S && S.clear) setTimeout(() => S.clear(), 120); hap([20, 60, 30]); if (opts.onDone) setTimeout(() => opts.onDone(st), 60); }
    kick();
  }
  // a digit from the pad (0 erases); memo: pencil mark instead
  function input(d, memo) {
    if (!P || cleared || sel < 0) return false;
    let ok;
    if (!d) ok = HE.clearCell(P, st, sel);
    else if (memo && !st.v[sel]) ok = HE.toggleMark(P, st, sel, d);
    else if (st.v[sel] === d) ok = HE.clearCell(P, st, sel);
    else ok = HE.setDigit(P, st, sel, d, opts.tidy ? opts.tidy() : true);
    if (!ok) return false;
    const S = SND(); if (S) { if (!d || (!memo && !st.v[sel])) S.erase && S.erase(); else if (memo && !st.v[sel]) S.memo && S.memo(); else S.put && S.put(d); }
    hap(6); after(sel, d && !memo ? (st.v[sel] ? 'put' : 'erase') : (d ? 'memo' : 'erase'), st.v[sel]); return true;
  }
  function select(i, quiet) { if (i === sel) return; sel = i; if (!quiet) { const S = SND(); if (S && S.tap) S.tap(); } if (opts.onSelect) opts.onSelect(i); kick(); }
  // the arrows: the next white cell that way (jumping over clue tiles)
  function step(dx, dy) { if (!P) return; if (sel < 0) { select(0); return; } let g0 = P.cells[sel], x = g0 % P.W, y = Math.floor(g0 / P.W);
    for (let k = 0; k < Math.max(P.W, P.H); k++) { x += dx; y += dy; if (x < 0 || y < 0 || x >= P.W || y >= P.H) return; const i = P.at[y * P.W + x]; if (i >= 0) { select(i); return; } } }

  // ---------------------------------------------------------- pointer: tap a cell (a drag moves the choice along)
  const loc = ev => { const R0 = cv.getBoundingClientRect(); return [ev.clientX - R0.left, ev.clientY - R0.top]; };
  const cellAt = (x, y) => { const gx = Math.floor((x - ox) / cell), gy = Math.floor((y - oy) / cell); if (gx < 0 || gy < 0 || gx >= P.W || gy >= P.H) return -1; return P.at[gy * P.W + gx]; };
  const onDown = ev => { if (opts.passive || !P || cleared) return; if (ev.button > 0) return; ev.preventDefault(); try { cv.setPointerCapture(ev.pointerId); } catch (e) {} const [x, y] = loc(ev), i = cellAt(x, y); press = { id: ev.pointerId }; if (i >= 0) select(i); };
  const onMove = ev => { if (!press) return; const [x, y] = loc(ev), i = cellAt(x, y); if (i >= 0 && i !== sel) select(i, true); };
  const onUp = () => { press = null; };
  cv.addEventListener('pointerdown', onDown); cv.addEventListener('pointermove', onMove); cv.addEventListener('pointerup', onUp); cv.addEventListener('pointercancel', onUp);
  cv.addEventListener('contextmenu', ev => ev.preventDefault());
  let ro = null; if (window.ResizeObserver) { ro = new ResizeObserver(() => { clearTimeout(ro.t); ro.t = setTimeout(layout, 40); }); ro.observe(cv); }

  return {
    load(p, s) { P = p; st = s || HE.newState(P); cleared = false; sel = -1; hintFx = null; clearFx = null; pops.clear(); glow.clear(); flash.clear(); layout(); },
    reset() { if (!P) return; st.v.fill(0); st.m.fill(0); st.hist.length = 0; cleared = false; clearFx = null; hintFx = null; const S = SND(); if (S && S.erase) S.erase(); if (opts.onMove) opts.onMove(st, { type: 'reset' }); kick(); },
    undo() { if (!P || cleared) return false; const h = HE.undo(P, st); if (!h) return false; hintFx = null; const i = h[0][0]; sel = i; pops.set(i, { t0: now(), kind: 'erase' }); const S = SND(); if (S && S.erase) S.erase(); if (opts.onMove) opts.onMove(st, { type: 'back', i }); kick(); return true; },
    input, select: i => select(i, true), step,
    get sel() { return sel; },
    // the hint: a wrong digit flashes red; a step rings the cell to read (and chooses it)
    showHint(h) { if (!h || !P) return; if (h.kind === 'wrong') { flash.set(h.i, { t0: now(), col: colOf[T.name].bad }); hintFx = { kind: 'wrong', i: h.i }; sel = h.i; }
      else if (h.kind === 'step') { hintFx = { kind: 'step', i: h.i }; sel = h.i; if (opts.onSelect) opts.onSelect(h.i); }
      const S = SND(); if (S && S.hint) S.hint(); kick(); },
    setTheme(k) { T = SCENES[k] || SCENES.mint; kick(); },
    setPalette() {}, resize: layout,
    // PC: the frame for an area (aw × ah, cells at most cap px) — the board is cut to the grid itself
    frameFor(p, aw, ah, cap, top) { top = top || 0; const P0 = P; P = p; const f = fitBox(aw, ah - top, cap); P = P0; fixCap = cap; fixTop = top; frameOn = true; f.h += top; return f; },
    unframe() { frameOn = false; fixCap = 0; fixTop = 0; },
    destroy() { if (ro) ro.disconnect(); cancelAnimationFrame(raf); cv.removeEventListener('pointerdown', onDown); cv.removeEventListener('pointermove', onMove); cv.removeEventListener('pointerup', onUp); cv.removeEventListener('pointercancel', onUp); P = null; },
    // a programmatic move (the demo, the rules course): a digit with the same animation and sound
    set(i, d) { if (!P || cleared) return false; sel = i; const ok = d ? HE.setDigit(P, st, i, d, true) : HE.clearCell(P, st, i); if (!ok) return false; const S = SND(); if (S && S.put && d) S.put(d); after(i, d ? 'put' : 'erase', d); return true; },
    mark(i, d) { if (!P || cleared) return false; sel = i; const ok = HE.toggleMark(P, st, i, d); if (ok) after(i, 'memo', 0); return ok; },
    hintAt(i) { hintFx = i < 0 ? null : { kind: 'step', i }; kick(); },
    redraw: kick,
    get state() { return st; }, get puzzle() { return P; }, get penActive() { return false; }, get cleared() { return cleared; }, get turned() { return false; },
    localXY: i => { const gg = P.cells[i]; return [cx(gg) + cell / 2, cy(gg) + cell / 2]; },
    nodeXY: i => { const R0 = cv.getBoundingClientRect(), gg = P.cells[i]; return [R0.left + cx(gg) + cell / 2, R0.top + cy(gg) + cell / 2]; },
    clueXY: r => { const R = P.runs[r], gg = R.cg, R0 = cv.getBoundingClientRect(); return [R0.left + cx(gg) + cell * (R.dir ? .32 : .68), R0.top + cy(gg) + cell * (R.dir ? .7 : .3)]; },
    get metrics() { return { cell, ox, oy, layouts: layout.n | 0, draws: draw.n | 0 }; },
  };
}

// ------------------------------------------------------------------ a small still picture (lists, cards)
// opts: { ink: 0..1 (how much of the answer to show), num (clue numbers when the cells are big enough), at: a box of a shared canvas, pad }
function thumb(cv, P, scene, o) {
  o = o || {}; const T = SCENES[scene] || SCENES.mint, C = colOf[T.name];
  let g, w, h, d;
  if (o.at) { d = o.at.d; g = cv.getContext('2d'); g.setTransform(d, 0, 0, d, o.at.x * d, o.at.y * d); w = o.at.w; h = o.at.h; }
  else { const R0 = cv.getBoundingClientRect();
    if (!(R0.width > 2 && R0.height > 2)) {
      cv._thumbReq = [P, scene, o];
      if (typeof ResizeObserver === 'function') {
        if (!cv._thumbRO) { cv._thumbRO = new ResizeObserver(() => { const r = cv.getBoundingClientRect(); if (r.width > 2 && r.height > 2 && cv._thumbReq) { const q = cv._thumbReq; cv._thumbReq = null; cv._thumbRO.disconnect(); cv._thumbRO = null; thumb(cv, q[0], q[1], q[2]); } }); cv._thumbRO.observe(cv); }
      } else { const n2 = (o._tries | 0) + 1; if (n2 < 40) requestAnimationFrame(() => thumb(cv, P, scene, Object.assign({}, o, { _tries: n2 }))); }
      return; }
    if (cv._thumbRO) { cv._thumbRO.disconnect(); cv._thumbRO = null; } cv._thumbReq = null;
    w = R0.width; h = R0.height; d = Math.min(window.devicePixelRatio || 1, 3); cv.width = Math.round(w * d); cv.height = Math.round(h * d); g = cv.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); }
  if (!(w > 2 && h > 2)) return;
  g.save(); g.beginPath(); g.rect(0, 0, w, h); g.clip();
  g.fillStyle = T.bg; g.fillRect(0, 0, w, h);
  const pad = o.pad != null ? o.pad : Math.max(4, Math.min(w, h) * .07);
  const c = Math.min((w - pad * 2) / P.W, (h - pad * 2) / P.H), x0 = (w - c * P.W) / 2, y0 = (h - c * P.H) / 2;
  const n = o.ink == null ? 0 : o.ink, nShow = Math.round(P.N * n), big = c >= 15 && o.num !== false;
  g.fillStyle = T.blk2; rr(g, x0 - c * .04, y0 - c * .04, c * P.W + c * .08, c * P.H + c * .08, c * .24); g.fill();
  const gap = Math.max(.5, c * .05);
  for (let gg = 0; gg < P.W * P.H; gg++) { const x = x0 + (gg % P.W) * c, y = y0 + Math.floor(gg / P.W) * c, i = P.at[gg];
    if (i < 0) { if (big) drawClue(g, T, x, y, c, P, P.clue.get(gg), null, null); else { g.fillStyle = T.blk; rr(g, x + gap, y + gap, c - gap * 2, c - gap * 2, c * .16); g.fill(); } continue; }
    const on = i < nShow; g.fillStyle = on ? rgb(mix(C.cell, C.ok, .22)) : T.dark ? rgb(mix(C.cell, C.clue, .28)) : T.cell;   // (night: the empty cells lifted, or a small card reads as one dark block) rr(g, x + gap, y + gap, c - gap * 2, c - gap * 2, c * .16); g.fill();
    if (P.par[i] === 2) { g.fillStyle = T.dark ? 'rgba(255,255,255,.1)' : rgb(C.blk, .13); g.beginPath(); g.arc(x + c / 2, y + c / 2, c * .3, 0, 7); g.fill(); }
    if (on && big) { g.fillStyle = T.ink; g.font = FONT(600, c * .52); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(P.ans[i]), x + c / 2, y + c / 2 + c * .03); }
    else if (on && c >= 5) { g.fillStyle = rgb(C.ink, .55); g.beginPath(); g.arc(x + c / 2, y + c / 2, c * .12, 0, 7); g.fill(); } }
  g.restore();
}

// the scene as a "theme" for the page's chips and ribbons (the level intro, the clear of a level): four colours of the board
const PALETTES = SC_ORDER.map(k => ({ k }));
const palOfStage = g => SC_ORDER.indexOf(sceneOf(g));
const palOfDaily = (d, k) => { let h = 7; for (const c of d + k) h = (h * 31 + c.charCodeAt(0)) % 100003; return h % SC_ORDER.length; };
function stops(_, k) { const C = colOf[SC_ORDER[(k | 0) % SC_ORDER.length]]; return [mix(C.cell, C.blk, .25), C.acc, C.blk, C.ok]; }
function journey(_, k) { const S = stops(_, k), out = []; for (let i = 0; i <= 64; i++) { const f = i / 64 * 3, j = Math.min(2, Math.floor(f)); out.push(mix(S[j], S[j + 1], f - j)); } return out; }
window.SumBoard = { create, thumb, drawClue, SCENES, SC_ORDER, sceneOf, PALETTES, palOfStage, palOfDaily, stops, journey };
})();
