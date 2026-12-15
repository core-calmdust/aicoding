/* BIT8YTE — the piano roll and the velocity lane under it (canvases; the arrangement above them is arrange.js, drawn
   in the same frame).
   x: frames (zoom zx px a frame, scroll sx frames); y: rows from the top (zoom zy px a row, scroll sy rows).
   A melodic channel's rows are MIDI notes (row 0 = note 127); noise has its 16 periods (row 0 = #0, the highest);
   DPCM has one row per sample. The lane's bars are coloured by the articulation layer each note's velocity picks, and
   the selected instrument's layer borders are drawn across the lane, so a velocity is seen as the sound it chooses. */
(function () {
'use strict';
const KEYW = 72, RULER = 26;
const LINKC = ['#ffd166', '#7ad7ff', '#ff9ad5', '#9be37a', '#c3a6ff', '#ffab76'];
// a lane name cut to the key column's width, with an ellipsis
function fitText(g, t, w) { t = String(t || ''); if (g.measureText(t).width <= w) return t; while (t.length > 1 && g.measureText(t + '…').width > w) t = t.slice(0, -1); return t + '…'; }
const isBlack = p => [1, 3, 6, 8, 10].includes(((p % 12) + 12) % 12);
const shade = (hex, k) => { const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255; const f = v => Math.round(k >= 0 ? v + (255 - v) * k : v * (1 + k)); return `rgb(${f(r)},${f(g)},${f(b)})`; };
const rgba = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };
window.CSColor = { shade, rgba };

class Roll {
  constructor(app, cv, lane) {
    this.app = app; this.cv = cv; this.lane = lane;
    this.g = cv.getContext('2d'); this.lg = lane.getContext('2d');
    this.zx = 4; this.zy = 13; this.sx = 0; this.sy = 40; this.drag = null; this.hover = null; this.dirty = true;
    this.bind();
    new ResizeObserver(() => this.resize()).observe(cv.parentElement);
    new ResizeObserver(() => this.resize()).observe(lane.parentElement);
    this.resize();
    // the zoom sliders in the roll's corner: frames across about the middle, rows down about the middle
    this.zoom = window.StudioZoom.attach(cv.parentElement, {
      h: { get: () => this.zx, min: () => 0.15, max: () => 40, reset: () => this.app.fitView(),
        set: v => { const w = this.cv._w - KEYW, c = this.sx + w / 2 / this.zx; this.zx = v; this.sx = c - w / 2 / this.zx; this.clampScroll(); this.drawNow(); } },
      v: { get: () => this.zy, min: () => 6, max: () => 32, reset: () => { this.setZy(13); },
        set: v => this.setZy(v) }
    });
    // the loop always goes on: a drawing that throws once must not leave the roll blank and dead (the error is shown
    // in the console and the next change draws again)
    // in the console and drawn on the roll). A canvas whose GPU memory the browser took back (a lost context: blank,
    // every drawing ignored) is drawn again when it comes back, and made anew if it does not.
    const loop = () => {
      requestAnimationFrame(loop);
      const ar = this.app.arr, ag = ar && ar.g;
      if ([this.g, this.lg, ag].some(g => g && g.isContextLost && g.isContextLost())) { if (++this.lost > 45) { this.renew(); if (ar) ar.renew(); } return; }
      this.lost = 0;
      if (!this.dirty) return; this.dirty = false;
      try { this.draw(); this.fails = 0; } catch (e) { this.fails = (this.fails || 0) + 1; if (this.fails <= 3) console.error('BIT8YTE roll:', e); this.drawErr(e); }
    };
    this.lost = 0;
    requestAnimationFrame(loop);
  }
  get S() { return this.app.S; }
  // new canvases in place of ones whose context is lost (the listeners and the contexts go with them)
  renew() {
    this.lost = 0;
    for (const k of ['cv', 'lane']) { const o = this[k], n = o.cloneNode(false); o.replaceWith(n); this[k] = n; }
    this.g = this.cv.getContext('2d'); this.lg = this.lane.getContext('2d');
    this.bind(); this.resize(); this.dirty = true;
  }
  // what went wrong, on the roll itself (so a report can say it), the next change tries again
  drawErr(e) {
    try {
      const g = this.g, d = devicePixelRatio || 1; g.setTransform(d, 0, 0, d, 0, 0);
      g.fillStyle = '#0d1117'; g.fillRect(0, 0, this.cv._w, 60); g.fillStyle = '#ff8f80'; g.font = '15px monospace';
      g.fillText('draw error: ' + String(e && e.message || e).slice(0, 160), 12, 24);
      g.fillText(String(e && e.stack || '').split('\n').slice(1, 3).join(' ').replace(/\s+/g, ' ').slice(0, 200), 12, 44);
    } catch (e2) {}
  }
  resize() {
    const d = devicePixelRatio || 1;
    for (const c of [this.cv, this.lane]) {
      const r = c.parentElement.getBoundingClientRect(); const w = Math.max(10, Math.floor(r.width)), h = Math.max(10, Math.floor(r.height));
      // the bitmap only when its size changes (setting it clears the canvas)
      if (c._w === w && c._h === h && c.width === Math.round(w * d) && c.height === Math.round(h * d)) continue;
      c.style.width = w + 'px'; c.style.height = h + 'px'; c.width = Math.round(w * d); c.height = Math.round(h * d); c._w = w; c._h = h;
    }
    this.clampScroll(); this.drawNow();
  }
  // draw at once (a resize clears the canvases: waiting for the next frame would show them blank, a flicker while a
  // divider is dragged). ResizeObserver runs before the paint, so this lands in the same frame.
  drawNow() { if (!this.app.trk || !this.app.panel) { this.dirty = true; return; } this.dirty = false; try { this.draw(); } catch (e) { console.error('BIT8YTE roll:', e); this.drawErr(e); } }
  /* ---------- rows ---------- */
  kind() { return this.app.chan().kind; }
  rows() {
    const k = this.kind();
    if (k === 'noise') return { n: 16, pitch: r => r, row: p => p, label: r => '#' + r.toString(16).toUpperCase() + (r === 0 ? ' ▲' : r === 15 ? ' ▼' : ''), black: r => r % 2 === 1 };
    if (k === 'dpcm') { const S = this.app.proj().samples; const n = Math.max(1, S.length); return { n, pitch: r => r, row: p => p, label: r => S[r] ? S[r].name : '—', black: r => r % 2 === 1 }; }
    return { n: 128, pitch: r => 127 - r, row: p => 127 - p, label: r => { const p = 127 - r; return p % 12 === 0 ? CS.noteName(p) : ''; }, black: r => isBlack(127 - r) };
  }
  setZy(v) { const h = this.cv._h - RULER, c = this.sy + h / 2 / this.zy; this.zy = v; this.sy = c - h / 2 / this.zy; this.clampScroll(); this.drawNow(); }
  drumZy() { const k = this.kind(); if (k !== 'noise' && k !== 'dpcm') return this.zy; return Math.max(this.zy, Math.min(34, (this.cv._h - RULER) / this.rows().n)); }
  tx(t) { return KEYW + (t - this.sx) * this.zx; }
  // the tempo map before the top: the first beat's length carried back
  stepX(tm, t) { return t >= 0 ? tm.step(t) : t * 4 / (tm.at(4) - tm.at(0)); }
  atX(tm, x) { return x >= 0 ? tm.at(x) : Math.round(x * (tm.at(4) - tm.at(0)) / 4); }
  xt(x) { return (x - KEYW) / this.zx + this.sx; }
  ry(r) { return RULER + (r - this.sy) * this.drumZy(); }
  yr(y) { return Math.floor((y - RULER) / this.drumZy() + this.sy); }
  clampScroll() {
    // a value gone bad (NaN, infinite) would leave every coordinate NaN and the grid's loops without an end: reset it
    const ok = v => typeof v === 'number' && isFinite(v);
    if (!ok(this.zx) || this.zx <= 0) this.zx = 4; if (!ok(this.zy) || this.zy <= 0) this.zy = 13;
    if (!ok(this.sx)) this.sx = 0; if (!ok(this.sy)) this.sy = 40;
    const R = this.rows(), vis = (this.cv._h - RULER) / this.drumZy();
    this.sy = Math.max(0, Math.min(Math.max(0, R.n - vis), this.sy));
    const song = this.app.song(); const maxT = Math.max(song.len, 1) + 64 * CS.TM(song).len(song.len);
    this.sx = Math.max(-this.preT(), Math.min(Math.max(0, maxT - (this.cv._w - KEYW) / this.zx), this.sx));
  }
  // bar 0: one bar before the song's top, the run-up a recording counts in over (nothing is written there)
  preT() { const s = this.app.song(), tm = CS.TM(s); return Math.round(s.bar * (tm.at(4) - tm.at(0)) / 4); }
  centerOn(notes) {
    const R = this.rows(); if (R.n <= 16 || this.kind() === 'dpcm') { this.sy = 0; return; }
    if (!notes.length) { this.sy = R.row(76); return; }
    let lo = 127, hi = 0; for (const n of notes) { lo = Math.min(lo, n.p); hi = Math.max(hi, n.p); }
    const vis = (this.cv._h - RULER) / this.zy; this.sy = R.row(Math.round((lo + hi) / 2)) - vis / 2; this.clampScroll();
  }
  snap(t, round) { return this.app.snapT(t, round); }
  /* ---------- hit testing ---------- */
  // an echo channel's own notes are put aside: nothing to pick or edit, and what it plays is drawn instead (shown())
  echo() { const tr = this.app.song().tracks[this.app.S.ch]; return tr && tr.echo && tr.echo.src ? tr.echo : null; }
  notes() { return this.echo() ? [] : this.app.track().notes; }
  shown() { return this.echo() ? CS.trackNotes(this.app.song(), this.app.S.ch) : this.app.track().notes; }
  noteAt(x, y) {
    const t = this.xt(x), r = this.yr(y), R = this.rows(); const p = R.pitch(r); const N = this.notes();
    for (let i = N.length - 1; i >= 0; i--) { const n = N[i]; if (n.p === p && t >= n.t && t < n.t + Math.max(n.d, 1 / this.zx * 4)) return n; }
    return null;
  }
  // a note's edge under the pointer, to drag its length: the right end (also just past it, so a short note can be
  // grabbed) or, on a note wide enough, the left end (the start moves, the end stays). → { n, side: 'r' | 'l' } or null
  edgeAt(x, y) {
    const r = this.yr(y), R = this.rows(), p = R.pitch(r), N = this.notes();
    for (let i = N.length - 1; i >= 0; i--) {
      const n = N[i]; if (n.p !== p) continue;
      const xs = this.tx(n.t), xe = this.tx(n.t + n.d), w = xe - xs, zr = Math.max(4, Math.min(10, w * 0.35));
      if (x >= xe - zr && x <= xe + 5) return { n, side: 'r' };
      if (w >= 18 && x >= xs && x <= xs + Math.min(6, w * 0.2)) return { n, side: 'l' };
    }
    return null;
  }
  startResize(ed, t) {
    const S = this.S, A = this.app, n = ed.n;
    if (!S.sel.has(n)) { S.sel.clear(); S.sel.add(n); }
    A.begin(); this.drag = ed.side === 'r' ? { type: 'resize', base: [...S.sel].map(m => [m, m.d]), t0: t } : { type: 'lresize', base: [...S.sel].map(m => [m, m.t, m.d]), t0: t, lead: n };
    A.onSel();
  }
  /* ---------- drawing ---------- */
  draw() {
    const A = this.app, v = A.S.view;
    if (v === 'tracker' && A.trk) A.trk.draw(); else if (v === 'roll') { this.drawRoll(); this.drawLane(); }
    if (A.arr) A.arr.draw();
  }
  drawRoll() {
    if (![this.sx, this.zx, this.sy, this.zy].every(v => isFinite(v))) this.clampScroll();
    if (this.zoom) this.zoom.sync();
    const g = this.g, c = this.cv, d = devicePixelRatio || 1, W = c._w, H = c._h; g.setTransform(d, 0, 0, d, 0, 0);
    const S = this.S, song = this.app.song(), R = this.rows(), zy = this.drumZy(), ch = this.app.chan();
    g.fillStyle = '#0d1117'; g.fillRect(0, 0, W, H);
    const r0 = Math.max(0, Math.floor(this.sy)), r1 = Math.min(R.n - 1, Math.ceil(this.sy + (H - RULER) / zy));
    // row bands
    for (let r = r0; r <= r1; r++) {
      const y = this.ry(r);
      g.fillStyle = R.black(r) ? '#0f141b' : '#141a23'; g.fillRect(KEYW, y, W - KEYW, zy);
      if (R.n === 128 && (127 - r) % 12 === 0) { g.fillStyle = 'rgba(255,255,255,.07)'; g.fillRect(KEYW, y + zy - 1, W - KEYW, 1); }
      else { g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(KEYW, y + zy - 1, W - KEYW, 1); }
    }
    // bar 0, before the top: shaded (the recording's run-up)
    { const x0 = this.tx(0); if (x0 > KEYW) { g.fillStyle = 'rgba(0,0,0,.42)'; g.fillRect(KEYW, RULER, x0 - KEYW, H); g.fillStyle = 'rgba(255,93,93,.5)'; g.fillRect(Math.round(x0) - 1, RULER, 1.5, H); } }
    // beyond the song's end
    const xe = this.tx(song.len); if (xe < W) { g.fillStyle = 'rgba(0,0,0,.38)'; g.fillRect(Math.max(KEYW, xe), RULER, W - xe, H); }
    // grid: frames → 16ths → beats → bars
    // grid lines from the tempo map: a 16th's place moves with tempo changes and grooves
    const tm = this.app.tm(), gsn = this.app.gs(), t16 = tm.len(Math.max(0, this.xt(KEYW))), bar = song.bar * t16;
    const tA = this.xt(KEYW), tB = this.xt(W);
    const lineAt = (unit, col) => {   // unit: 16ths (0: every frame)
      g.strokeStyle = col; g.beginPath();
      if (!unit) { if (this.zx < 4) return; for (let t = Math.ceil(tA); t <= tB; t++) { const x = Math.round(this.tx(t)) + 0.5; g.moveTo(x, RULER); g.lineTo(x, H); } }
      else { if (unit * t16 * this.zx < 4) return; const k0 = Math.ceil(this.stepX(tm, tA) / unit - 1e-9); if (!isFinite(k0) || !isFinite(tB)) return; for (let k = k0; k < k0 + 20000; k++) { const t = tm.at(k * unit); if (!(t <= tB)) break; const x = Math.round(this.tx(t)) + 0.5; g.moveTo(x, RULER); g.lineTo(x, H); } }
      g.stroke();
    };
    g.lineWidth = 1;
    if (this.zx >= 6) lineAt(0, 'rgba(255,255,255,.025)');
    if (gsn) lineAt(gsn, 'rgba(255,255,255,.05)'); lineAt(4, 'rgba(255,255,255,.09)'); lineAt(song.bar, 'rgba(160,190,255,.22)');
    // tempo changes: a mark on the ruler's line
    const tch = (song.tempo || []).filter(c => c && c.at > 0);
    // loop region marker
    if (song.loop >= 0) { const xl = this.tx(song.loop); if (xl >= KEYW && xl <= W) { g.fillStyle = 'rgba(94,224,192,.5)'; g.fillRect(Math.round(xl), RULER, 1.5, H); } }
    // linked patterns of this channel: a faint band over each place
    const links = this.echo() ? [] : (song.links || []).filter(L => L.ch === ch.id);
    for (const L of links) for (const a of L.at) {
      const x0 = Math.max(KEYW, this.tx(a)), x1 = Math.min(W, this.tx(a + L.len)); if (x1 <= x0) continue;
      const col = LINKC[L.id % LINKC.length]; g.fillStyle = rgba(col, .05); g.fillRect(x0, RULER, x1 - x0, H - RULER);
      g.fillStyle = rgba(col, .45); if (this.tx(a) >= KEYW) g.fillRect(Math.round(this.tx(a)), RULER, 1, H - RULER); if (this.tx(a + L.len) <= W) g.fillRect(Math.round(this.tx(a + L.len)) - 1, RULER, 1, H - RULER);
    }
    // ghost notes of the other channels
    const cl = (x) => Math.max(KEYW, x);
    if (S.ghost && R.n === 128) {
      for (const c2 of this.app.channels()) {
        if (c2.id === ch.id || c2.kind === 'noise' || c2.kind === 'dpcm') continue;
        const tn = CS.trackNotes(song, c2.id); if (!tn.length) continue;
        g.fillStyle = rgba(this.app.chipColor(c2.chip), .16);
        for (const n of this.visible(tn, tA, tB)) { const r = R.row(n.p); if (r < r0 || r > r1) continue; const x = this.tx(n.t), w = Math.max(2, n.d * this.zx); g.fillRect(cl(x), this.ry(r) + 2, Math.max(0, x + w - cl(x)), zy - 4); }
      }
    }
    // notes
    const P = this.app.proj(), sel = S.sel;
    g.font = '600 13px Outfit, system-ui, sans-serif'; g.textBaseline = 'middle';
    const echo = this.echo();
    for (const n of this.visible(this.shown(), tA, tB)) {
      const r = R.row(n.p); if (r < r0 - 1 || r > r1 + 1) continue;
      const I = P.insts[n.i], col = I ? I.color : '#999', li = I ? CS.layerOf(I, n.v) : 0, nl = I ? I.layers.length : 1;
      const x = this.tx(n.t), w = Math.max(3, n.d * this.zx), y = this.ry(r);
      const k = nl > 1 ? -0.25 + 0.5 * li / (nl - 1) : 0;
      const on = sel.has(n);
      g.fillStyle = on ? '#ffffff' : shade(col, k * 0.6 - 0.05 + (n.v / 127 - 0.6) * 0.25);
      const xs = cl(x), ws = x + w - xs; if (ws <= 0) continue;
      if (echo) {   // a repeat: as faint as it is quiet, outlined, not to be picked
        g.globalAlpha = 0.25 + 0.6 * (n.ea != null ? n.ea : 1); roundRect(g, xs, y + 1, ws, zy - 2, Math.min(4, zy / 3)); g.fill(); g.globalAlpha = 1;
        g.strokeStyle = rgba(col, 0.9); g.setLineDash([4, 3]); roundRect(g, xs + 0.5, y + 1.5, ws - 1, zy - 3, Math.min(4, zy / 3)); g.stroke(); g.setLineDash([]);
        continue;
      }
      roundRect(g, xs, y + 1, ws, zy - 2, Math.min(4, zy / 3)); g.fill();
      g.fillStyle = on ? shade(col, -0.2) : 'rgba(0,0,0,.28)'; g.fillRect(xs, y + zy - 3, ws, 2);
      if (on) { g.strokeStyle = shade(col, 0.1); g.lineWidth = 1.5; roundRect(g, xs + 0.75, y + 1.75, ws - 1.5, zy - 3.5, 3); g.stroke(); g.lineWidth = 1; }
      if (n.fx && (n.fx.slur || n.fx.port)) { g.fillStyle = on ? '#000' : 'rgba(255,255,255,.8)'; g.fillRect(xs, y + 2, 2, zy - 4); }
      if (w > 34 && zy >= 11) { g.fillStyle = on ? 'rgba(0,0,0,.75)' : 'rgba(0,0,0,.62)'; const lab = R.n === 128 ? CS.noteName(n.p) : R.label(n.p); g.fillText(lab, xs + 4, y + zy / 2); }
    }
    // fast arpeggios made visible: a chord's notes are joined, and the pitch that sounds each frame (the chord's order
    // plus the instrument's own arp macro) is drawn as a stepping line; an instrument whose arp macro loops shows its
    // chord tones as faint outlines
    if (R.n === 128 && ch.kind !== 'dpcm') this.drawArps(g, P, R, r0, r1, zy, tA, tB, cl);
    // the places' tags (drag: move the place · Ctrl/Alt-drag: a linked copy · click: select its notes)
    this.tags = [];
    g.font = '700 13px Outfit, system-ui'; g.textBaseline = 'middle';
    for (const L of links) L.at.forEach((a, k) => {
      const col = LINKC[L.id % LINKC.length], D = this.drag, live = D && D.type === 'place' && D.L === L && D.k === k && D.b != null && D.b !== a;
      const lab = CS.links.name(L) + ' ' + (k + 1) + '/' + L.at.length, tw = g.measureText(lab).width + 14;
      const x = this.tx(a), y = RULER + 3; if (x + tw < KEYW || x > W) return;
      g.globalAlpha = live && !D.copy ? 0.35 : 1;
      g.fillStyle = rgba(col, .9); roundRect(g, Math.max(KEYW + 1, x + 2), y, tw, 15, 4); g.fill();
      g.fillStyle = '#0b0f15'; g.fillText(lab, Math.max(KEYW + 1, x + 2) + 7, y + 8); g.globalAlpha = 1;
      this.tags.push({ x: Math.max(KEYW + 1, x + 2), y, w: tw, h: 15, L, k });
      if (live) {   // where it goes
        const bx0 = this.tx(D.b), bx1 = this.tx(D.b + L.len);
        g.fillStyle = rgba(col, D.ok ? .14 : .06); g.fillRect(Math.max(KEYW, bx0), RULER, Math.max(0, bx1 - Math.max(KEYW, bx0)), H - RULER);
        g.strokeStyle = D.ok ? col : '#ff7a6b'; g.setLineDash([5, 4]); g.strokeRect(Math.max(KEYW, bx0) + .5, RULER + .5, Math.max(0, bx1 - Math.max(KEYW, bx0)) - 1, H - RULER - 1); g.setLineDash([]);
        g.fillStyle = rgba(col, .9); roundRect(g, Math.max(KEYW + 1, bx0 + 2), y, tw, 15, 4); g.fill(); g.fillStyle = '#0b0f15'; g.fillText((D.copy ? '+ ' : '') + CS.links.name(L), Math.max(KEYW + 1, bx0 + 2) + 7, y + 8);
      }
    });
    if (echo) {   // which part this channel repeats
      const tx = T('echoFrom', { s: CS.trackName(song, CS.CH.find(c => c.id === echo.src) || { id: echo.src, short: echo.src }) });
      g.font = '700 14.5px Outfit, "Zen Kaku Gothic New", system-ui'; const tw = g.measureText(tx).width + 18;
      g.fillStyle = 'rgba(11,15,21,.85)'; roundRect(g, KEYW + 8, RULER + 8, tw, 22, 6); g.fill();
      g.strokeStyle = this.app.chipColor(ch.chip); roundRect(g, KEYW + 8.5, RULER + 8.5, tw - 1, 21, 6); g.stroke();
      g.fillStyle = '#e6ebf2'; g.textBaseline = 'middle'; g.fillText(tx, KEYW + 17, RULER + 19.5);
    }
    // the drawing in progress
    const D = this.drag;
    if (D && D.type === 'rubber') { const x0 = Math.min(D.x0, D.x1), y0 = Math.min(D.y0, D.y1); g.fillStyle = 'rgba(94,224,192,.12)'; g.strokeStyle = 'rgba(94,224,192,.8)'; g.fillRect(x0, y0, Math.abs(D.x1 - D.x0), Math.abs(D.y1 - D.y0)); g.strokeRect(x0 + .5, y0 + .5, Math.abs(D.x1 - D.x0), Math.abs(D.y1 - D.y0)); }
    // hover cursor (pen)
    if (this.hover && !D && (S.toolL === 'draw' || S.toolR === 'draw')) { const h = this.hover; g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(this.tx(h.t), this.ry(h.r), this.app.grid(h.t) * this.zx, zy); }
    // playhead
    const pos = this.app.playPos();
    if (pos != null) { const x = Math.round(this.tx(pos)) + .5; if (x >= KEYW && x <= W) { g.strokeStyle = '#5ee0c0'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, RULER); g.lineTo(x, H); g.stroke(); g.lineWidth = 1; } }
    // keyboard
    g.fillStyle = '#0a0d12'; g.fillRect(0, RULER, KEYW, H - RULER);
    const lit = this.app.litPitch();
    if (R.n === 128) { g.fillStyle = '#d9dee6'; g.fillRect(0, RULER, KEYW - 1, H - RULER); }
    for (let r = r0; r <= r1; r++) {
      const y = this.ry(r), p = R.pitch(r);
      if (R.n === 128) {
        const b = isBlack(p), on = lit === p;
        if (!b) { g.fillStyle = on ? '#5ee0c0' : '#d9dee6'; g.fillRect(0, y, KEYW - 1, zy); if (((p % 12) === 0 || (p % 12) === 5)) { g.fillStyle = '#9aa2ad'; g.fillRect(0, y + zy - 1, KEYW - 1, 1); } }
        else { g.fillStyle = on ? '#5ee0c0' : '#1a1f28'; g.fillRect(0, y, KEYW * 0.6, zy); g.fillStyle = '#b9c0ca'; g.fillRect(KEYW * 0.6, y + zy / 2, KEYW * 0.4 - 1, 1); }
        if (!b) { g.fillStyle = on ? '#123' : '#59606b'; g.font = '600 12px Outfit, system-ui'; if (p % 12 === 0 || zy >= 15) { g.fillText(CS.noteName(p), KEYW - 26, y + zy / 2); } }
      } else {
        g.fillStyle = lit === p ? '#5ee0c0' : r % 2 ? '#141922' : '#1a202a'; g.fillRect(0, y, KEYW, zy - 1);
        g.fillStyle = lit === p ? '#012' : '#aab4c3'; g.font = '600 13px Outfit, system-ui'; g.fillText(fitText(g, R.label(r), KEYW - 10), 6, y + zy / 2);
      }
    }
    g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(KEYW - 1, RULER, 1, H);
    // ruler
    g.fillStyle = '#10151d'; g.fillRect(0, 0, W, RULER); g.fillStyle = 'rgba(255,255,255,.1)'; g.fillRect(0, RULER - 1, W, 1);
    g.font = '600 14px Outfit, system-ui'; g.fillStyle = '#8b97a8';
    const bstep = bar * this.zx < 34 ? (bar * this.zx < 12 ? 8 : 4) : 1;
    for (let b = Math.max(-1, Math.floor(this.stepX(tm, tA) / song.bar)); this.atX(tm, b * song.bar) <= tB; b++) {
      const x = this.tx(this.atX(tm, b * song.bar)); if (x < KEYW - 2) continue;
      g.fillStyle = 'rgba(255,255,255,.2)'; g.fillRect(Math.round(x), b % bstep ? 16 : 8, 1, RULER - (b % bstep ? 16 : 8));
      if (b % bstep === 0) { g.fillStyle = '#9aa6b8'; g.fillText(String(b + 1), x + 4, 10); }
    }
    for (const c of tch) { const x = this.tx(tm.at(c.at)); if (x < KEYW || x > W) continue; g.fillStyle = '#ffb84d'; g.fillRect(Math.round(x), 2, 1.5, 10); g.font = '600 12px Outfit, system-ui'; g.fillText(c.groove ? c.groove.join(' ') : c.t16 + 'f', x + 4, 6); g.font = '600 14px Outfit, system-ui'; }
    if (song.loop >= 0) { const xl = this.tx(song.loop); if (xl >= KEYW - 8) { g.fillStyle = '#5ee0c0'; g.beginPath(); g.moveTo(xl, 14); g.lineTo(xl + 9, 19); g.lineTo(xl, 24); g.fill(); g.fillRect(xl, 12, 1.5, 12); } }
    { const xl = this.tx(song.len); if (xl >= KEYW - 8 && xl < W + 8) { g.fillStyle = '#ff7a6b'; g.beginPath(); g.moveTo(xl, 14); g.lineTo(xl - 9, 19); g.lineTo(xl, 24); g.fill(); g.fillRect(xl - 1.5, 12, 1.5, 12); } }
    if (pos != null) { const x = this.tx(pos); if (x >= KEYW) { g.fillStyle = '#5ee0c0'; g.beginPath(); g.moveTo(x - 5, 13); g.lineTo(x + 5, 13); g.lineTo(x, 22); g.fill(); } }
    g.fillStyle = '#10151d'; g.fillRect(0, 0, KEYW, RULER);
    g.fillStyle = this.app.chipColor(ch.chip); g.font = '700 14.5px Outfit, system-ui'; g.fillText(fitText(g, CS.trackName(song, ch), KEYW - 12), 8, RULER / 2);
  }
  // the arp offsets a note group plays, frame by frame over its length (macro release is not followed: the editor's look)
  arpFrames(L, chord, d) {
    const sq = chord && chord.length > 1 ? CS.chordSeq(chord, L.cdir || 0) : null, spd = Math.max(1, L.cspd || 1), m = L.arp && L.arp.v.length ? L.arp : null;
    if (!sq && !m) return null;
    const lp = m && m.loop != null && m.loop >= 0 && (m.rel == null || m.rel < 0 || m.loop < m.rel) ? m.loop : -1, out = new Array(d);
    for (let f = 0; f < d; f++) {
      let a = 0;
      if (m) { const Lm = m.v.length; a = f < Lm ? m.v[f] : lp >= 0 ? m.v[lp + (f - lp) % (Lm - lp)] : m.v[Lm - 1]; }
      if (sq) a += sq[Math.floor(f / spd) % sq.length];
      out[f] = a;
    }
    return { off: out, loops: !!sq || lp >= 0 };
  }
  drawArps(g, P, R, r0, r1, zy, tA, tB, cl) {
    const notes = this.visible(this.shown(), tA, tB); if (!notes.length) return;
    const groups = []; for (const n of notes) { const gr = groups[groups.length - 1]; if (gr && gr[0].t === n.t) gr.push(n); else groups.push([n]); }
    for (const gr of groups) {
      gr.sort((a, b) => a.p - b.p);
      const n = gr[0], I = P.insts[n.i]; if (!I) continue;
      const top = gr.reduce((a, b) => (b.v > a.v ? b : a), n), L = I.layers[CS.layerOf(I, top.v)];
      const d = gr.reduce((a, b) => Math.max(a, b.d), 0), x0 = this.tx(n.t), col = I.color;
      if (gr.length > 1) {   // the chord's bracket
        const ya = this.ry(R.row(gr[gr.length - 1].p)) + 2, yb = this.ry(R.row(n.p)) + zy - 2;
        if (x0 - 4 >= KEYW) { g.fillStyle = shade(col, 0.35); g.fillRect(Math.round(x0) - 4, ya, 2, yb - ya); g.fillRect(Math.round(x0) - 4, ya, 4, 2); g.fillRect(Math.round(x0) - 4, yb - 2, 4, 2); }
      }
      const A = this.arpFrames(L, gr.length > 1 ? gr.map(m => m.p - n.p) : null, d); if (!A) continue;
      // chord tones the instrument's looping arp adds: faint outlines on their rows
      if (gr.length === 1 && A.loops) {
        const seen = new Set(A.off); seen.delete(0);
        g.strokeStyle = rgba(col, 0.55); g.setLineDash([3, 3]);
        for (const o of seen) { const r = R.row(n.p + o); if (r < r0 - 1 || r > r1 + 1) continue; const xs = cl(x0), w = x0 + Math.max(3, d * this.zx) - xs; if (w > 0) { roundRect(g, xs + 0.5, this.ry(r) + 1.5, w - 1, zy - 3, 3); g.stroke(); } }
        g.setLineDash([]);
      }
      // the stepping line: one step a frame, readable once a frame is a couple of pixels wide
      // (a one-shot attack arp on a single note is left out: it would only scribble over the melody)
      if (this.zx >= 1.5 && (gr.length > 1 || A.loops)) {
        const step = this.zx * (gr.length > 1 ? Math.max(1, L.cspd || 1) : 1);
        g.strokeStyle = step < 4 ? 'rgba(255,255,255,.42)' : 'rgba(255,255,255,.75)'; g.lineWidth = 1.25; g.beginPath(); let started = false;
        for (let f = 0; f < d; f++) {
          const xa = this.tx(n.t + f), xb = this.tx(n.t + f + 1); if (xb < KEYW) continue; if (xa > this.cv._w) break;
          const y = this.ry(R.row(n.p + A.off[f])) + zy / 2;
          if (!started) { g.moveTo(Math.max(KEYW, xa), y); started = true; } else g.lineTo(xa, y);
          g.lineTo(xb, y);
        }
        g.stroke(); g.lineWidth = 1;
      }
    }
  }
  visible(N, tA, tB) {
    // the notes are kept sorted by start: a binary search finds the first that may be seen
    let lo = 0, hi = N.length; const t0 = tA - 4096; while (lo < hi) { const m = (lo + hi) >> 1; if (N[m].t < t0) lo = m + 1; else hi = m; }
    const out = []; for (let i = lo; i < N.length && N[i].t <= tB; i++) if (N[i].t + N[i].d >= tA) out.push(N[i]);
    return out;
  }
  drawLane() {
    if (this.S.laneMode === 'vol') return this.drawAuto();
    const g = this.lg, c = this.lane, d = devicePixelRatio || 1, W = c._w, H = c._h; g.setTransform(d, 0, 0, d, 0, 0);
    g.fillStyle = '#0b0f15'; g.fillRect(0, 0, W, H);
    const top = 8, bot = H - 6, hh = bot - top, vy = v => bot - v / 127 * hh;
    const P = this.app.proj(), I = P.insts[this.S.inst];
    // the selected instrument's layers as bands across the lane
    if (I) {
      const Ls = I.layers;
      Ls.forEach((L, k) => {
        const a = L.from, b = k + 1 < Ls.length ? Ls[k + 1].from - 1 : 127;
        const y0 = vy(b + 0.5), y1 = vy(a - 0.5);
        g.fillStyle = rgba(I.color, k === this.S.layer ? 0.1 : 0.045); g.fillRect(KEYW, y0, W - KEYW, y1 - y0);
        if (k > 0) { g.strokeStyle = rgba(I.color, .55); g.setLineDash([4, 4]); g.beginPath(); g.moveTo(KEYW, Math.round(y1) + .5); g.lineTo(W, Math.round(y1) + .5); g.stroke(); g.setLineDash([]); }
      });
    }
    const song = this.app.song(), tA = this.xt(KEYW), tB = this.xt(W);
    const sel = this.S.sel;
    for (const n of this.visible(this.notes(), tA, tB)) {
      const J = P.insts[n.i]; const col = J ? J.color : '#999', li = J ? CS.layerOf(J, n.v) : 0, nl = J ? J.layers.length : 1;
      const x = this.tx(n.t); if (x < KEYW - 2) continue;
      const k = nl > 1 ? -0.35 + 0.7 * li / (nl - 1) : 0;
      const y = vy(n.v), on = sel.has(n);
      g.fillStyle = on ? '#fff' : shade(col, k); g.fillRect(Math.round(x), y, Math.max(2, Math.min(6, n.d * this.zx - 1)), bot - y);
      g.beginPath(); g.arc(x + 1.5, y, 3, 0, Math.PI * 2); g.fill();
    }
    // the layer names, at the keyboard's place
    g.fillStyle = '#0a0d12'; g.fillRect(0, 0, KEYW, H); g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(KEYW - 1, 0, 1, H);
    g.font = '600 12.5px Outfit, "Zen Kaku Gothic New", system-ui'; g.textBaseline = 'middle';
    if (I) I.layers.forEach((L, k) => {
      const a = L.from, b = k + 1 < I.layers.length ? I.layers[k + 1].from - 1 : 127;
      const nl = I.layers.length, sh = nl > 1 ? -0.35 + 0.7 * k / (nl - 1) : 0;
      const y0 = vy(b + 0.5), y1 = vy(a - 0.5);
      g.fillStyle = shade(I.color, sh); g.fillRect(4, y0 + 1, 3, Math.max(2, y1 - y0 - 2));
      const ym = Math.max((y0 + y1) / 2, Math.min(y1 - 7, 32));   // (below the lane's mode buttons)
      if (y1 - y0 > 11 && ym > 26) { g.fillStyle = '#b8c2d0'; g.fillText((L.name || '').slice(0, 8), 10, ym); }
    });
    const pos = this.app.playPos(); if (pos != null) { const x = Math.round(this.tx(pos)) + .5; if (x >= KEYW) { g.strokeStyle = 'rgba(94,224,192,.7)'; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); } }
    if (this.drag && this.drag.type === 'vel' && this.drag.rel) { const D = this.drag, x = this.tx(D.held.t), y = vy(D.held.v); g.font = '600 12px "JetBrains Mono", monospace'; g.textBaseline = 'bottom'; const tx = D.held.v + ((D.dv || 0) ? '  (' + (D.dv > 0 ? '+' : '') + D.dv + ')' : ''), lx = Math.min(W - 100, x + 8), ly = Math.max(18, y - 4), tw = g.measureText(tx).width; g.fillStyle = 'rgba(10,13,18,.85)'; g.fillRect(lx - 3, ly - 15, tw + 6, 17); g.fillStyle = '#fff'; g.fillText(tx, lx, ly); }
    if (this.drag && this.drag.type === 'vel' && this.drag.line) { const D = this.drag; g.strokeStyle = '#5ee0c0'; g.beginPath(); g.moveTo(D.x0, D.y0); g.lineTo(D.x1, D.y1); g.stroke(); }
  }
  /* ---------- the volume automation in the lane (track.auto.vol: [[tick, %]], 0-150, 100 as written) ---------- */
  autoY(gv) { const H = this.lane._h, top = 8, bot = H - 6; return bot - gv / CS.AUTO_MAX * (bot - top); }
  autoV(y) { const H = this.lane._h, top = 8, bot = H - 6; return Math.max(0, Math.min(CS.AUTO_MAX, Math.round((bot - y) / (bot - top) * CS.AUTO_MAX))); }
  autoPts() { const tr = this.app.track(); return tr && tr.auto && tr.auto.vol && tr.auto.vol.length ? tr.auto.vol : null; }
  drawAuto() {
    const g = this.lg, c = this.lane, d = devicePixelRatio || 1, W = c._w, H = c._h; g.setTransform(d, 0, 0, d, 0, 0);
    g.fillStyle = '#0b0f15'; g.fillRect(0, 0, W, H);
    const P = this.autoPts(), AC = '#f2c14e', song = this.app.song(), tA = this.xt(KEYW), tB = this.xt(W);
    // the scale: 0, 50, 100 (as written, brighter), 150
    for (const v of [0, 50, 100, 150]) { const y = Math.round(this.autoY(v)) + .5; g.strokeStyle = v === 100 ? 'rgba(255,255,255,.16)' : 'rgba(255,255,255,.06)'; g.setLineDash(v === 100 ? [] : [3, 4]); g.beginPath(); g.moveTo(KEYW, y); g.lineTo(W, y); g.stroke(); }
    g.setLineDash([]);
    // the notes' velocities, faint, so the line is drawn against the music
    const P2 = this.app.proj(), bot = H - 6, vy = v => bot - v / 127 * (bot - 8);
    for (const n of this.visible(this.notes(), tA, tB)) { const J = P2.insts[n.i], x = this.tx(n.t); if (x < KEYW - 2) continue; g.fillStyle = rgba(J ? J.color : '#999', .11); g.fillRect(Math.round(x), vy(n.v), Math.max(2, Math.min(n.d * this.zx, 1e4)), bot - vy(n.v)); }
    // past the end: darker
    const xe = this.tx(song.len); if (xe < W) { g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(Math.max(KEYW, xe), 0, W - Math.max(KEYW, xe), H); }
    g.save(); g.beginPath(); g.rect(KEYW, 0, W - KEYW, H); g.clip();
    if (P) {
      const path = () => { g.beginPath(); g.moveTo(KEYW, this.autoY(CS.autoAt(P, tA))); autoPath(P, tA, tB, (t, v) => g.lineTo(Math.max(KEYW, Math.min(W, this.tx(t))), this.autoY(v)), 3 / this.zx); g.lineTo(W, this.autoY(CS.autoAt(P, tB))); };
      path(); g.lineTo(W, bot); g.lineTo(KEYW, bot); g.closePath(); g.fillStyle = rgba(AC, .1); g.fill();
      path(); g.strokeStyle = AC; g.lineWidth = 2; g.stroke(); g.lineWidth = 1;
      const hv = this.autoHover, dg = this.drag && this.drag.type === 'auto' ? this.drag.pt : null, sel = this.autoSelOf();
      if (this.zx * 4 > 3 || P.length < 400) P.forEach(q => { const x = this.tx(q[0]); if (x < KEYW - 4 || x > W + 4) return; const y = this.autoY(q[1]), on = q === hv || q === dg, pk = sel.has(q); g.fillStyle = on || pk ? '#fff' : AC; const r = on || pk ? 3 : 2; g.fillRect(Math.round(x) - r, Math.round(y) - r, r * 2, r * 2); if (pk) { g.strokeStyle = AC; g.strokeRect(Math.round(x) - 4.5, Math.round(y) - 4.5, 9, 9); } });
      if (hv || dg) { const q = dg || hv, x = this.tx(q[0]), y = this.autoY(q[1]); g.font = '600 12px "JetBrains Mono", monospace'; g.textBaseline = 'bottom'; g.fillStyle = '#fff'; g.fillText(Math.round(q[1]) + '%', Math.min(W - 40, x + 6), Math.max(16, y - 4)); }
    } else {
      const y = Math.round(this.autoY(100)) + .5; g.strokeStyle = rgba(AC, .45); g.setLineDash([6, 5]); g.beginPath(); g.moveTo(KEYW, y); g.lineTo(W, y); g.stroke(); g.setLineDash([]);
    }
    g.restore();
    if (this.drag && this.drag.type === 'auto' && this.drag.mode === 'band') { const D = this.drag; g.fillStyle = 'rgba(242,193,78,.1)'; g.strokeStyle = 'rgba(242,193,78,.8)'; g.fillRect(Math.min(D.x0, D.x1), Math.min(D.y0, D.y1), Math.abs(D.x1 - D.x0), Math.abs(D.y1 - D.y0)); g.strokeRect(Math.min(D.x0, D.x1) + .5, Math.min(D.y0, D.y1) + .5, Math.abs(D.x1 - D.x0), Math.abs(D.y1 - D.y0)); }
    if (this.drag && this.drag.type === 'auto' && this.drag.line) { const D = this.drag; g.strokeStyle = '#fff'; g.setLineDash([4, 3]); g.beginPath(); g.moveTo(D.x0, D.y0); g.lineTo(D.x1, D.y1); g.stroke(); g.setLineDash([]); }
    // the scale's numbers at the keyboard's place
    g.fillStyle = '#0a0d12'; g.fillRect(0, 0, KEYW, H); g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(KEYW - 1, 0, 1, H);
    g.font = '600 11.5px "JetBrains Mono", monospace'; g.textBaseline = 'middle'; g.textAlign = 'right';
    for (const v of [0, 50, 100]) { const y = this.autoY(v); if (y < 28 || (H < 70 && v === 50)) continue; g.fillStyle = v === 100 ? '#d6dde7' : '#6f7b8c'; g.fillText(v + '%', KEYW - 6, Math.max(7, Math.min(H - 7, y))); }
    g.textAlign = 'left';
    const pos = this.app.playPos(); if (pos != null) { const x = Math.round(this.tx(pos)) + .5; if (x >= KEYW) { g.strokeStyle = 'rgba(94,224,192,.7)'; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); } }
  }
  autoHit(x, y) { const P = this.autoPts(); if (!P) return null; let best = null, bd = 7; for (const q of P) { const dx = Math.abs(this.tx(q[0]) - x); if (dx > 7) continue; const dd = Math.hypot(dx, this.autoY(q[1]) - y); if (dd < bd) { bd = dd; best = q; } } return best; }
  // the segment whose line passes near (x, y): its starting point (the one that carries the bend)
  autoSeg(x, y) {
    const P = this.autoPts(); if (!P || P.length < 2) return null; const t = this.xt(x);
    const k = P.findIndex(q => q[0] > t) - 1; if (k < 0 || k + 1 >= P.length) return null;
    return Math.abs(this.autoY(CS.autoAt(P, t)) - y) <= 6 ? P[k] : null;
  }
  // the points the drawing makes: what was between `a` and `b` goes, then `pts` go in (a channel with none starts at 100)
  autoSet(a, b, pts) {
    const tr = this.app.track(), A = tr.auto || (tr.auto = {}); let P = A.vol && A.vol.length ? A.vol : [[0, 100]];
    const lo = Math.min(a, b), hi = Math.max(a, b);
    P = P.filter(q => q[0] < lo || q[0] > hi).concat(pts.map(q => [q[0], q[1]])); P.sort((p, q) => p[0] - q[0]);
    A.vol = P; return P;
  }
  // the line cleaned (autoClean / autoTrim make new points): the picks follow by their ticks
  autoTidy() {
    const tr = this.app.track(); if (!tr.auto) return; const ts = new Set([...(this.autoSel || [])].map(q => q[0]));
    CS.autoClean(tr); CS.autoTrim(tr); const P = this.autoPts(); this.autoSel = new Set(P ? P.filter(q => ts.has(q[0])) : []);
  }
  autoSelOf() { const P = this.autoPts(); if (!this.autoSel || !P) return (this.autoSel = new Set()); for (const q of [...this.autoSel]) if (!P.includes(q)) this.autoSel.delete(q); return this.autoSel; }
  // the selected points taken away (Delete / Backspace while the lane shows the volume line)
  autoDelete() {
    const sel = this.autoSelOf(), tr = this.app.track(); if (!sel.size || !tr.auto || !tr.auto.vol) return false;
    this.app.begin(); tr.auto.vol = tr.auto.vol.filter(q => !sel.has(q)); sel.clear(); if (!tr.auto.vol.length) delete tr.auto.vol; CS.autoClean(tr); CS.autoTrim(tr);
    this.app.commit(); this.app.touched(); return true;
  }
  autoDown(e) {
    const x = e.offsetX, y = e.offsetY, S = this.S, A = this.app; if (x < KEYW) return;
    const tool = e.button === 2 ? S.toolR : e.button === 0 ? S.toolL : null; if (!tool) return;
    const song = A.song(), tAt = xx => Math.max(0, Math.min(song.len, Math.round(this.xt(xx))));
    this.lane.setPointerCapture(e.pointerId);
    const sel = this.autoSelOf(), hit = this.autoHit(x, y);
    if (tool === 'select') {
      // a point: picked (Shift adds to the picks) and the picks dragged together; the line between two points: bent;
      // anywhere else: a box that picks the points in it. A point is put in only by a double-click.
      if (hit) {
        if (e.shiftKey) { if (sel.has(hit)) sel.delete(hit); else sel.add(hit); } else if (!sel.has(hit)) { sel.clear(); sel.add(hit); }
        if (!sel.has(hit)) { this.drag = { type: 'auto', mode: 'none' }; this.dirty = true; return; }
        A.begin(); this.drag = { type: 'auto', mode: 'move', pt: hit, x0: x, y0: y, orig: [...sel].map(q => [q, q[0], q[1]]) }; this.dirty = true; return;
      }
      const seg = this.autoSeg(x, y);
      if (seg) { A.begin(); const P = this.autoPts(), nx = P[P.indexOf(seg) + 1]; this.drag = { type: 'auto', mode: 'bend', seg, c0: seg[2] || 0, y0: y, up: nx[1] >= seg[1] }; return; }
      if (!e.shiftKey) sel.clear();
      this.drag = { type: 'auto', mode: 'band', x0: x, y0: y, x1: x, y1: y, keep: new Set(sel) }; this.dirty = true; return;
    }
    A.begin();
    if (tool === 'erase') { this.drag = { type: 'auto', mode: 'erase', x0: x }; this.autoMove(e); return; }
    // the pen: a line drawn freehand (Shift: a straight line from where it started)
    const t0 = tAt(x), v0 = this.autoV(y);
    this.drag = { type: 'auto', mode: 'draw', line: e.shiftKey, x0: x, y0: y, x1: x, y1: y, t0, v0, lt: t0, lx: x };
    this.autoSet(t0, t0, [[t0, v0]]); A.touched();
  }
  autoMove(e) {
    const D = this.drag, x = e.offsetX, y = e.offsetY, A = this.app;
    if (!D) {
      if (this.S.laneMode !== 'vol') return;
      const h = this.autoHit(x, y); if (h !== this.autoHover) { this.autoHover = h; this.dirty = true; }
      const sel = this.S.toolL === 'select';
      this.lane.style.cursor = x <= KEYW ? 'default' : h ? (sel ? 'grab' : 'default') : sel && this.autoSeg(x, y) ? 'ns-resize' : this.S.toolL === 'draw' ? 'crosshair' : 'default';
      return;
    }
    if (D.type !== 'auto') return;
    const song = A.song(), tAt = xx => Math.max(0, Math.min(song.len, Math.round(this.xt(xx)))), tr = A.track();
    if (D.mode === 'move') {
      // the picks move together: by the grid (Alt: free) for the one held, within the points around them
      const P = tr.auto.vol, sel = this.autoSelOf(), held = D.orig.find(o => o[0] === D.pt);
      let dt = Math.round((e.altKey ? this.xt(x) - this.xt(D.x0) + held[1] : this.snap(this.xt(x) - this.xt(D.x0) + held[1], true)) - held[1]);
      const dv = this.autoV(y) - this.autoV(D.y0);
      let lo = -Infinity, hi = Infinity;
      for (const [q, t0] of D.orig) {
        const k = P.indexOf(q); let j = k - 1; while (j >= 0 && sel.has(P[j])) j--; let m = k + 1; while (m < P.length && sel.has(P[m])) m++;
        lo = Math.max(lo, (j >= 0 ? P[j][0] + 1 : 0) - t0); hi = Math.min(hi, (m < P.length ? P[m][0] - 1 : song.len) - t0);
      }
      dt = Math.max(lo, Math.min(hi, dt));
      for (const [q, t0, v0] of D.orig) { q[0] = t0 + dt; q[1] = Math.max(0, Math.min(CS.AUTO_MAX, v0 + dv)); }
      P.sort((a, b) => a[0] - b[0]);
    } else if (D.mode === 'bend') {
      const c = Math.max(-1, Math.min(1, D.c0 + (y - D.y0) / 70 * (D.up ? 1 : -1)));
      if (Math.abs(c) < 0.03) D.seg.length = 2; else D.seg[2] = Math.round(c * 100) / 100;
    } else if (D.mode === 'band') {
      D.x1 = x; D.y1 = y; const sel = this.autoSelOf(), P = this.autoPts() || [];
      const xa = Math.min(D.x0, x), xb = Math.max(D.x0, x), ya = Math.min(D.y0, y), yb = Math.max(D.y0, y);
      sel.clear(); for (const q of D.keep) sel.add(q);
      for (const q of P) { const qx = this.tx(q[0]), qy = this.autoY(q[1]); if (qx >= xa && qx <= xb && qy >= ya && qy <= yb) sel.add(q); }
      this.dirty = true; return;
    } else if (D.mode === 'erase') {
      const a = this.xt(Math.min(D.x0, x) - 4), b = this.xt(Math.max(D.x0, x) + 4);
      if (tr.auto && tr.auto.vol) { tr.auto.vol = tr.auto.vol.filter(q => q[0] < a || q[0] > b); if (!tr.auto.vol.length) delete tr.auto.vol; }
    } else if (D.mode === 'draw') {
      D.x1 = x; D.y1 = y; const t = tAt(x), v = this.autoV(y);
      if (D.line) this.autoSet(D.t0, t, [[D.t0, D.v0], [t, v]]);
      else {
        if (Math.abs(x - D.lx) < 3 && t !== D.t0) { const P = tr.auto.vol, last = P.find(q => q[0] === D.lt); if (last) { last[1] = v; } }
        else { this.autoSet(D.lt, t, [[D.lt, CS.autoAt(tr.auto.vol, D.lt)], [t, v]]); D.lt = t; D.lx = x; }
      }
    } else return;
    A.touched(); this.dirty = true;
  }
  autoUp() {
    const D = this.drag; if (!D || D.type !== 'auto') return; this.drag = null;
    if (D.mode === 'none' || D.mode === 'band') { this.dirty = true; return; }
    this.autoTidy(); this.app.commit(); this.app.touched(); this.dirty = true;
  }
  /* ---------- input ---------- */
  bind() {
    const cv = this.cv, lane = this.lane;
    cv.addEventListener('contextmenu', e => e.preventDefault()); lane.addEventListener('contextmenu', e => e.preventDefault());
    for (const c of [cv, lane]) c.addEventListener('contextrestored', () => { this.dirty = true; });
    cv.addEventListener('pointerdown', e => this.down(e)); cv.addEventListener('pointermove', e => this.move(e)); cv.addEventListener('pointerup', e => this.up(e));
    cv.addEventListener('pointercancel', e => this.up(e)); cv.addEventListener('pointerleave', () => { this.hover = null; this.dirty = true; });
    lane.addEventListener('pointerdown', e => this.laneDown(e)); lane.addEventListener('pointermove', e => this.laneMove(e)); lane.addEventListener('pointerup', e => this.laneUp(e));
    // the volume line, by a double-click: on a point it takes it away, anywhere else it puts one there (on the grid)
    lane.addEventListener('dblclick', e => {
      if (this.S.laneMode !== 'vol' || e.offsetX < KEYW) return; const tr = this.app.track(), h = this.autoHit(e.offsetX, e.offsetY); this.app.begin();
      if (h) { tr.auto.vol = tr.auto.vol.filter(q => q !== h); if (!tr.auto.vol.length) delete tr.auto.vol; this.autoSelOf().delete(h); }
      else { const song = this.app.song(), t = Math.max(0, Math.min(song.len, Math.round(e.altKey ? this.xt(e.offsetX) : this.snap(this.xt(e.offsetX), true)))), q = [t, this.autoV(e.offsetY)]; this.autoSet(t, t, [q]); const sel = this.autoSelOf(); sel.clear(); sel.add(q); }
      this.autoTidy(); this.autoHover = null; this.app.commit(); this.app.touched();
    });
    lane.addEventListener('pointerleave', () => { if (this.autoHover) { this.autoHover = null; this.dirty = true; } });
    const wheel = e => {
      e.preventDefault();
      if (e.ctrlKey || e.metaKey) { const x = e.offsetX, t = this.xt(x); this.zx = Math.max(0.15, Math.min(40, this.zx * Math.exp(-e.deltaY * 0.0022))); this.sx = t - (x - KEYW) / this.zx; }
      else if (e.altKey) { const y = e.offsetY, r = (y - RULER) / this.zy + this.sy; this.zy = Math.max(6, Math.min(32, this.zy * Math.exp(-e.deltaY * 0.002))); this.sy = r - (y - RULER) / this.zy; }
      else if (e.shiftKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) this.sx += (e.deltaX || e.deltaY) / this.zx;
      else this.sy += e.deltaY / this.drumZy() * 0.6;
      this.clampScroll(); this.dirty = true; this.app.onView();
    };
    cv.addEventListener('wheel', wheel, { passive: false }); lane.addEventListener('wheel', e => { if (e.ctrlKey || e.shiftKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) wheel(e); else e.preventDefault(); }, { passive: false });
  }
  pt(e) { return { x: e.offsetX, y: e.offsetY }; }
  down(e) {
    const { x, y } = this.pt(e), S = this.S, A = this.app;
    if (this.autoSel && this.autoSel.size) { this.autoSel.clear(); this.dirty = true; }
    this.cv.setPointerCapture(e.pointerId); A.ensureAudio();
    if (y < RULER) {   // the ruler: loop marker, end marker, or the play position
      const song = A.song(), xl = this.tx(song.loop), xe = this.tx(song.len);
      if (song.loop >= 0 && Math.abs(x - xl - 4) < 8) this.drag = { type: 'loop' };
      else if (Math.abs(x - xe + 4) < 8) this.drag = { type: 'end' };
      else { this.drag = { type: 'seek' }; A.seek(Math.max(0, this.snap(this.xt(x), true))); }
      return;
    }
    const tg = (this.tags || []).find(q => x >= q.x && x <= q.x + q.w && y >= q.y && y <= q.y + q.h);
    if (tg && e.button === 0) {
      const s = A.song(), a = tg.L.at[tg.k]; S.sel = new Set(CS.links.inReg(s.tracks[tg.L.ch], a, tg.L.len)); A.onSel();
      this.drag = { type: 'place', L: tg.L, k: tg.k, a, t0: this.xt(x), copy: e.ctrlKey || e.metaKey || e.altKey, b: null, ok: true }; this.dirty = true; return;
    }
    if (x < KEYW) { const p = this.rows().pitch(this.yr(y)); this.drag = { type: 'key', p }; A.preview(p, true); return; }
    if (this.echo()) { A.toast(T('echoLocked'), 2600); return; }
    const t = this.xt(x), r = this.yr(y), R = this.rows(); if (r < 0 || r >= R.n) return;
    const n = this.noteAt(x, y);
    // each mouse button has its own tool (S.toolL / S.toolR: select, pen, eraser)
    const tool = e.button === 2 ? S.toolR : e.button === 0 ? S.toolL : null; if (!tool) return;
    if (tool === 'erase') { A.begin(); this.drag = { type: 'erase' }; if (n) A.removeNotes([n]); return; }
    const ed = !e.shiftKey ? this.edgeAt(x, y) : null;
    if (ed) { this.startResize(ed, t); return; }
    if (tool === 'select' || e.shiftKey && !n) {
      if (n) { this.startMove(n, x, y, e); return; }
      if (!e.shiftKey && !e.ctrlKey) S.sel.clear();
      this.drag = { type: 'rubber', x0: x, y0: y, x1: x, y1: y, base: new Set(S.sel) }; A.onSel(); this.dirty = true; return;
    }
    // pen: on a note, a drag moves it and a click without moving takes it away
    if (n) {
      this.startMove(n, x, y, e); this.drag.pen = true; return;
    }
    const t0 = Math.max(0, this.snap(t)), p = R.pitch(r);
    A.ensureInst(); A.begin();
    const nn = A.addNote({ t: t0, d: S.len, p, v: S.vel, i: S.inst });
    S.sel.clear(); S.sel.add(nn); A.onSel();
    this.drag = { type: 'create', n: nn, t0 }; A.preview(p, true, nn.v);
    this.dirty = true;
  }
  startMove(n, x, y, e) {
    const S = this.S, A = this.app;
    if (!S.sel.has(n)) { if (!e.shiftKey && !e.ctrlKey) S.sel.clear(); S.sel.add(n); } else if (e.ctrlKey && !e.altKey) {}
    A.begin();
    const copy = e.ctrlKey || e.metaKey;
    if (copy) { const copies = A.duplicateNotes([...S.sel]); S.sel.clear(); copies.forEach(c => S.sel.add(c)); n = copies[0] || n; }
    this.drag = { copy, type: 'move', base: [...S.sel].map(m => [m, m.t, m.p]), t0: this.xt(x), r0: this.yr(y), lead: n, lp: n.p };
    A.onSel(); A.preview(n.p, true, n.v); this.dirty = true;
  }
  move(e) {
    const { x, y } = this.pt(e), D = this.drag, A = this.app, R = this.rows();
    if (!D && (this.tags || []).some(q => x >= q.x && x <= q.x + q.w && y >= q.y && y <= q.y + q.h)) { this.cv.style.cursor = 'grab'; if (this.hover) { this.hover = null; this.dirty = true; } return; }
    if (!D) { if (x > KEYW && y > RULER) { const r = this.yr(y); this.hover = { t: Math.max(0, this.snap(this.xt(x))), r }; const n = this.noteAt(x, y); this.cv.style.cursor = this.edgeAt(x, y) ? 'ew-resize' : n ? 'grab' : this.S.toolL === 'draw' ? 'crosshair' : this.S.toolL === 'erase' ? 'not-allowed' : 'default'; } else { this.hover = null; this.cv.style.cursor = y < RULER ? 'pointer' : 'default'; } this.dirty = true; return; }
    const t = this.xt(x);
    if (D.type === 'seek') { A.seek(Math.max(0, this.snap(t, true))); }
    else if (D.type === 'loop') { A.setLoop(Math.max(0, Math.min(A.song().len - 1, this.snap(t, true)))); }
    else if (D.type === 'end') { A.setEnd(Math.max(A.tm().at(4), this.snap(t, true))); }
    else if (D.type === 'key') { const p = R.pitch(this.yr(y)); if (p !== D.p && p != null && this.yr(y) >= 0 && this.yr(y) < R.n) { D.p = p; A.preview(p, true); } }
    else if (D.type === 'create') { const end = Math.max(D.t0 + 1, this.snap(t, true)); D.n.d = Math.max(1, end - D.t0); if (end <= D.t0) D.n.d = this.app.grid(D.t0); A.touched(); }
    else if (D.type === 'resize') { const dd = this.snap(t, true) - this.snap(D.t0, true); for (const [m, d0] of D.base) m.d = Math.max(1, d0 + dd); A.touched(); }
    else if (D.type === 'lresize') {   // the start to the grid, the end stays
      const lt = D.base.find(b => b[0] === D.lead) || D.base[0]; let dt = this.snap(lt[1] + (t - D.t0), true) - lt[1];
      for (const [, t0, d0] of D.base) { dt = Math.max(dt, -t0); dt = Math.min(dt, d0 - 1); }
      for (const [m, t0, d0] of D.base) { m.t = t0 + dt; m.d = d0 - dt; }
      A.touched();
    }
    else if (D.type === 'move') {
      const lt = D.base.find(b => b[0] === D.lead) || D.base[0]; let dt = this.snap(lt[1] + (t - D.t0), true) - lt[1]; const dr = this.yr(y) - D.r0;
      let minT = Infinity; for (const [, t0] of D.base) minT = Math.min(minT, t0); if (minT + dt < 0) dt = -minT;
      for (const [m, t0, p0] of D.base) { m.t = t0 + dt; const r = Math.max(0, Math.min(R.n - 1, R.row(p0) + dr)); m.p = R.pitch(r); }
      if (dt || dr) D.moved = true;
      if (D.lead.p !== D.lp) { D.lp = D.lead.p; A.preview(D.lead.p, true, D.lead.v); }
      A.touched();
    }
    else if (D.type === 'rubber') {
      D.x1 = x; D.y1 = y; const S = this.S; S.sel = new Set(D.base);
      const ta = this.xt(Math.min(D.x0, x)), tb = this.xt(Math.max(D.x0, x)), ra = this.yr(Math.min(D.y0, y)), rb = this.yr(Math.max(D.y0, y));
      for (const n of this.notes()) { const r = R.row(n.p); if (r >= ra && r <= rb && n.t < tb && n.t + n.d > ta) S.sel.add(n); }
      A.onSel();
    }
    else if (D.type === 'erase') { const n = this.noteAt(x, y); if (n) A.removeNotes([n]); }
    else if (D.type === 'place') {
      D.b = Math.max(0, this.snap(D.a + (t - D.t0), true)); D.copy = e.ctrlKey || e.metaKey || e.altKey;
      D.ok = CS.links.free(A.song(), D.L.ch, D.b, D.L.len, D.copy ? null : { L: D.L, k: D.k });
    }
    this.dirty = true;
  }
  up(e) {
    const D = this.drag; this.drag = null; const A = this.app;
    if (!D) return;
    if (D.type === 'key') A.preview(null);
    if (D.type === 'create') { this.S.len = D.n.d; A.preview(null); A.commit(); A.syncLen(); }
    else if (D.type === 'move' && D.pen && !D.moved && !D.copy) { A.preview(null); this.S.sel.delete(D.lead); A.removeNotes([D.lead]); A.commit(); A.onSel(); }
    else if (D.type === 'move' || D.type === 'resize' || D.type === 'lresize') { A.preview(null); if (D.type === 'lresize') A.sortTrack(A.track()); A.commit(); }
    else if (D.type === 'erase') A.commit();
    else if (D.type === 'loop' || D.type === 'end') A.commitSong();
    else if (D.type === 'place' && D.b != null && D.b !== D.a) A.movePlace(D.L, D.k, D.b, D.copy);
    this.dirty = true;
  }
  laneY(y) { const H = this.lane._h, top = 8, bot = H - 6; return Math.max(0, Math.min(127, Math.round((bot - y) / (bot - top) * 127))); }
  laneDown(e) {
    if (this.S.laneMode === 'vol') return this.autoDown(e);
    const x = e.offsetX, y = e.offsetY; if (x < KEYW || this.echo()) return;
    this.lane.setPointerCapture(e.pointerId); this.app.begin();
    // a bar of the selected notes grabbed: all the selected notes go up and down together, each from its own velocity
    // (a click on it changes nothing); anywhere else the drag draws the velocities as before
    const sel = this.S.sel, held = sel.size > 1 && !e.shiftKey ? this.notes().find(n => sel.has(n) && Math.abs(this.tx(n.t) + 1.5 - x) <= 5) : null;
    if (held) { this.drag = { type: 'vel', rel: true, y0: y, held, orig: [...sel].map(n => [n, n.v]) }; this.dirty = true; return; }
    this.drag = { type: 'vel', x0: x, y0: y, x1: x, y1: y, line: e.shiftKey };
    this.laneMove(e);
  }
  laneMove(e) {
    if (this.S.laneMode === 'vol' || (this.drag && this.drag.type === 'auto')) return this.autoMove(e);
    const D = this.drag; if (!D || D.type !== 'vel') { if (!D && this.S.sel.size > 1) { const x = e.offsetX, sel = this.S.sel; this.lane.style.cursor = x > KEYW && this.notes().some(n => sel.has(n) && Math.abs(this.tx(n.t) + 1.5 - x) <= 5) ? 'ns-resize' : 'default'; } return; }
    const x = e.offsetX, y = e.offsetY, S = this.S;
    if (D.rel) {
      const dv = this.laneY(y) - this.laneY(D.y0); D.dv = dv;
      for (const [n, v] of D.orig) n.v = Math.max(1, Math.min(127, v + dv));
      this.app.touched(); this.dirty = true; return;
    }
    const from = D.line ? D.x0 : (D.px != null ? D.px : x), to = x;
    const fy = D.line ? D.y0 : (D.py != null ? D.py : y);
    D.x1 = x; D.y1 = y;
    const ta = this.xt(Math.min(from, to) - 3), tb = this.xt(Math.max(from, to) + 3);
    for (const n of this.notes()) {
      if (n.t < ta || n.t > tb) continue; if (S.sel.size && !S.sel.has(n)) continue;
      const xn = this.tx(n.t); const k = to === from ? 1 : (xn - from) / (to - from);
      const yy = to === from ? y : fy + (y - fy) * Math.max(0, Math.min(1, k));
      n.v = this.laneY(yy);
    }
    D.px = x; D.py = y; this.app.touched(); this.dirty = true;
  }
  laneUp() { if (this.drag && this.drag.type === 'auto') return this.autoUp(); if (this.drag && this.drag.type === 'vel') { this.drag = null; this.app.commit(); if (this.app.panel) this.app.panel.refresh(['note']); this.dirty = true; } }
}
// the volume line from tA to tB as (tick, value) steps: the points, and a curved segment in pieces `step` ticks long
function autoPath(P, tA, tB, fn, step) {
  step = Math.max(0.5, step || 1);
  for (let k = 0; k < P.length; k++) {
    const a = P[k], b = P[k + 1];
    if (b && b[0] < tA) continue; if (a[0] > tB) { fn(a[0], a[1]); break; }
    fn(a[0], a[1]);
    if (b && a[2]) for (let t = Math.max(a[0], tA) + step; t < Math.min(b[0], tB + step); t += step) fn(t, a[1] + (b[1] - a[1]) * CS.autoBend((t - a[0]) / (b[0] - a[0]), a[2]));
  }
}
window.ROLL_AUTOPATH = autoPath;
function roundRect(g, x, y, w, h, r) { if (!(w > 0) || !(h > 0)) { g.beginPath(); return; } r = Math.max(0, Math.min(r, w / 2, h / 2)); g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
window.StudioRoll = Roll; window.ROLL_KEYW = KEYW; window.ROLL_LINKC = LINKC;
})();
