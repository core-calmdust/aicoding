/* BIT8YTE — the piano roll and the velocity lane under it (canvases; the arrangement above them is arrange.js, drawn
   in the same frame).
   x: frames (zoom zx px a frame, scroll sx frames); y: rows from the top (zoom zy px a row, scroll sy rows).
   A melodic channel's rows are MIDI notes (row 0 = note 127); noise has its 16 periods (row 0 = #0, the highest);
   DPCM has one row per sample. The lane's bars are coloured by the articulation layer each note's velocity picks, and
   the selected instrument's layer borders are drawn across the lane, so a velocity is seen as the sound it chooses. */
(function () {
'use strict';
const FRAMEZ = 6;   // px a frame from which every frame has its grid line and the notes snap to frames
const KEYW = 72, RULER = 26;
// the lane under the roll keeps a wider head (its line's picker, settings and scale, in a larger type) over the
// run-up before bar 1: the time axis is the roll's
const LANEW = 124;
const LINKC = ['#ffd166', '#7ad7ff', '#ff9ad5', '#9be37a', '#c3a6ff', '#ffab76'];
// a lane name cut to the key column's width, with an ellipsis
function fitText(g, t, w) { t = String(t || ''); if (g.measureText(t).width <= w) return t; while (t.length > 1 && g.measureText(t + '…').width > w) t = t.slice(0, -1); return t + '…'; }
const isBlack = p => [1, 3, 6, 8, 10].includes(((p % 12) + 12) % 12);
const shade = (hex, k) => { const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255; const f = v => Math.round(k >= 0 ? v + (255 - v) * k : v * (1 + k)); return `rgb(${f(r)},${f(g)},${f(b)})`; };
const rgba = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };
window.CSColor = { shade, rgba };
/* [12-19 こあ「B8 の負荷、削れるところがあるか」] the play lines are thin elements over the canvases, not drawn in them. A
   canvas that changes is handed to the compositor whole (a new picture of the screen's size, three of them, 30 times a
   second), even when only a strip of it was drawn again; and an element moved from the page's script (a transform
   written at each frame) makes the page work out its layers again at each frame (~4 ms here). So while the song plays
   the line runs as an animation of the compositor's own (Web Animations, transform, linear: the play position moves at
   the frame rate, so a view's x moves at zx · FPS px/s), started again only when it strays a pixel from where the
   position says (a jump, a loop, a scroll, a zoom); the page's layers then stay as they are from frame to frame. Each
   line sits in a box that clips it to its canvas's area (right of the keys / the list, under the ruler); the colour,
   width and span are the ones the canvas drew. Nothing is written to the page while nothing changed. */
class PlayLine {
  /* kind: 'r' the roll's (1.5 px stroke at x + .5, its mark in the ruler), 'l' the lane's (1 px at x + .5, 70 %), 'a' the
     arrangement's (1.5 px from x). The line is drawn once into a small canvas (a strip 14 px wide, one device pixel
     high, stretched down the span) by the very calls the big canvas made, so it looks as it did, at any pixel ratio */
  constructor(cv, kind) {
    const b = this.box = document.createElement('i'), e = this.el = document.createElement('i'), l = this.cl = document.createElement('canvas');
    b.className = 'phc'; e.className = 'phl'; b.setAttribute('aria-hidden', 'true'); e.append(l); b.append(e); cv.after(b);
    if (kind === 'r') { this.cm = document.createElement('canvas'); this.cm.className = 'phm'; e.append(this.cm); }
    this.kind = kind; this.dpr = 0; this.bk = ''; this.lk = ''; this.an = null; this.on = null;
  }
  paint() {
    const d = devicePixelRatio || 1; if (d === this.dpr) return; this.dpr = d;
    const W = PlayLine.W, r = PlayLine.R, l = this.cl, k = this.kind;
    l.width = Math.round(W * d); l.height = 1; l.style.width = W + 'px';
    const g = l.getContext('2d'); g.setTransform(d, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, 1);
    if (k === 'a') { g.fillStyle = '#5ee0c0'; g.fillRect(r, 0, 1.5, 1); }
    else { g.strokeStyle = k === 'r' ? '#5ee0c0' : 'rgba(94,224,192,.7)'; g.lineWidth = k === 'r' ? 1.5 : 1; g.beginPath(); g.moveTo(r + .5, -1); g.lineTo(r + .5, 2); g.stroke(); }
    const m = this.cm; if (m) {
      m.width = Math.round(W * d); m.height = Math.round(10 * d); m.style.width = W + 'px'; m.style.height = '10px';
      const h = m.getContext('2d'); h.setTransform(d, 0, 0, d, 0, 0); h.fillStyle = '#5ee0c0'; h.beginPath(); h.moveTo(r - 5, 0); h.lineTo(r + 5, 0); h.lineTo(r, 9); h.fill();
    }
  }
  /* on: shown; B: the clip box [x0, y0, x1, y1] in the canvas's CSS px; x: where the line stands now (the x the canvas
     drew it from: tx of the position, rounded while standing), y0 … y1 its span (the mark sits at 13 px, over the
     roll's ruler); v: px per ms while the song plays (0: standing) */
  set(on, B, x, y0, y1, v) {
    const b = this.box, e = this.el; if (!b.isConnected) return;
    if (on !== this.on) { this.on = on; b.style.visibility = on ? '' : 'hidden'; }
    if (!on) { this.halt(); return; }
    this.paint();
    const bk = B.join(); if (bk !== this.bk) { this.bk = bk; Object.assign(b.style, { left: B[0] + 'px', top: B[1] + 'px', width: Math.max(0, B[2] - B[0]) + 'px', height: Math.max(0, B[3] - B[1]) + 'px' }); this.halt(); }
    const lk = (y0 - B[1]) + ' ' + (y1 - y0); if (lk !== this.lk) { this.lk = lk; Object.assign(this.cl.style, { top: (y0 - B[1]) + 'px', height: Math.max(0, y1 - y0) + 'px' }); if (this.cm) this.cm.style.top = (13 - B[1]) + 'px'; }
    let lx = x - PlayLine.R - B[0]; const now = performance.now(), A = this.an;
    if (v > 0 && typeof e.animate === 'function') {
      // (running where it should be: the reports reach the page some ms early or late, so the place they give wanders
      // by that much; the animation keeps the steady pace and is started again only past it, at a jump, a scroll, a zoom)
      // A.e: the reports' mean offset from it; past a pixel it starts again from the mean, not from one report
      let x0 = lx;
      if (A && A.v === v) {
        const pr = A.x + v * (now - A.t), err = pr - lx;
        if (Math.abs(err) < 1.5 + v * 40) { A.e = A.n ? A.e * 0.8 + err * 0.2 : err; A.n++; if (A.n < 8 || Math.abs(A.e) < 1 + v * 10) return; x0 = pr - A.e; }
      }
      lx = x0; this.halt(true);
      // (in steps of a device pixel at most 30 a second, as the reports came: the compositor makes a frame only when one is
      // taken; each step's place is the one its middle reaches, so the line is no later than the position on average)
      const D = Math.max(200, Math.min(20000, (B[2] - x) / v + 250)), n = Math.max(1, Math.round(Math.min(v * D * (devicePixelRatio || 1), D / 33.3))), h = n > 1 ? v * D / n / 2 : 0;
      try { const an = e.animate([{ transform: 'translateX(' + (lx + h).toFixed(2) + 'px)' }, { transform: 'translateX(' + (lx + h + v * D).toFixed(2) + 'px)' }], { duration: D, easing: n > 1 ? 'steps(' + n + ', jump-none)' : 'linear', fill: 'forwards' }); this.an = { a: an, x: lx, t: now, v, e: 0, n: 0 }; }
      catch (err) { this.an = null; this.still(lx); }
      return;
    }
    this.halt(); this.still(lx);
  }
  still(lx) { const t = 'translateX(' + lx.toFixed(2) + 'px)'; if (this.st !== t) { this.st = t; this.el.style.transform = t; } }
  halt(keep) { if (this.an) { try { this.an.a.cancel(); } catch (e) {} this.an = null; if (!keep) this.st = null; } }
}
PlayLine.W = 14; PlayLine.R = 6;   // (the strip's width, the line's x in it)
window.CSPlayLine = PlayLine;

class Roll {
  constructor(app, cv, lane) {
    this.app = app; this.cv = cv; this.lane = lane;
    this.g = cv.getContext('2d'); this.lg = lane.getContext('2d');
    this.plR = new PlayLine(cv, 'r'); this.plL = new PlayLine(lane, 'l');
    this.zx = 4; this.zy = 13; this.sx = 0; this.sy = 40; this.drag = null; this.hover = null; this.dirty = true; this.ae = new window.StudioAutoEdit(app);
    this.bind();
    new ResizeObserver(() => this.resize()).observe(cv.parentElement);
    new ResizeObserver(() => this.resize()).observe(lane.parentElement);
    this.resize();
    // the zoom sliders in the roll's corner: frames across about the middle, rows down about the middle
    this.zoom = window.StudioZoom.attach(cv.parentElement, {
      h: { get: () => this.zx, min: () => 0.15, max: () => 40, reset: () => this.app.fitView(),
        set: v => { const w = this.cv._w - this.kw(), c = this.sx + w / 2 / this.zx; this.zx = v; this.sx = c - w / 2 / this.zx; this.clampScroll(); this.drawNow(); } },
      v: { get: () => this.zy, min: () => 6, max: () => 32, reset: () => { this.setZy(13); },
        set: v => this.setZy(v) }
    });
    // [12-18 こあ「M4 Pro でも GPU を食っている」] a frame only when there is something to draw: a change sets dirty
    // (the setter asks for the frame), a play position report sets posDirty (drawPos: the play line's strips only).
    // A loop asked for on every frame of the display made the page lay out and commit its layers 60–120 times a second
    // while nothing moved. A drawing that throws once does not leave the roll blank and dead (the error is shown in the
    // console and drawn on the roll; the next change draws again). A canvas whose GPU memory the browser took back (a
    // lost context: blank, every drawing ignored) is drawn again when it comes back, and made anew if it does not:
    // looked at once a second while idle (lost), every frame while it stays lost.
    this.loopF = () => {
      this.raf = 0;
      const ar = this.app.arr, ag = ar && ar.g;
      if ([this.g, this.lg, ag].some(g => g && g.isContextLost && g.isContextLost())) { this.wasLost = true; if (++this.lost > 45) { this.renew(); if (ar) ar.renew(); } else this.kick(); return; }
      this.lost = 0; if (this.wasLost) { this.wasLost = false; this._dirty = true; }
      if (this._dirty) { this._dirty = false; this.posDirty = false; try { this.draw(); this.fails = 0; } catch (e) { this.fails = (this.fails || 0) + 1; if (this.fails <= 3) console.error('BIT8YTE roll:', e); this.drawErr(e); } }
      else if (this.posDirty) { this.posDirty = false; try { this.drawPos(); } catch (e) { console.error('BIT8YTE roll:', e); this._dirty = true; this.kick(); } }
    };
    this.lost = 0; this.ph = {};
    setInterval(() => { const ar = this.app.arr, ag = ar && ar.g; if ([this.g, this.lg, ag].some(g => g && g.isContextLost && g.isContextLost())) this.kick(); }, 1000);
    this.kick();
  }
  get dirty() { return !!this._dirty; }
  set dirty(v) { this._dirty = !!v; if (v) this.kick(); }
  // the play position moved (App.onPos): the next frame moves the play lines
  posMoved() { this.posDirty = true; this.kick(); }
  kick() { if (!this.raf && this.loopF) this.raf = requestAnimationFrame(this.loopF); }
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
  drawNow() { if (!this.app.trk || !this.app.panel) { this.dirty = true; return; } this._dirty = false; this.posDirty = false; try { this.draw(); } catch (e) { console.error('BIT8YTE roll:', e); this.drawErr(e); } }
  /* ---------- rows ---------- */
  kind() { return this.app.chan().kind; }
  rows() {
    const k = this.kind();
    if (k === 'noise') return { n: 16, pitch: r => r, row: p => p, label: r => '#' + r.toString(16).toUpperCase() + (r === 0 ? ' ▲' : r === 15 ? ' ▼' : ''), black: r => r % 2 === 1 };
    if (CS.isDrumK(k)) return { n: CS.drumN(k), pitch: r => r, row: p => p, label: r => CS.drumName(k, r), black: r => r % 2 === 1 };
    if (k === 'dpcm') { const S = CS.smpOf(this.app.proj(), this.app.chan()); const n = Math.max(1, S.length); return { n, pitch: r => r, row: p => p, label: r => S[r] ? S[r].name : '—', black: r => r % 2 === 1 }; }
    return { n: 128, pitch: r => 127 - r, row: p => 127 - p, label: r => { const p = 127 - r; return p % 12 === 0 ? CS.noteName(p) : ''; }, black: r => isBlack(127 - r) };
  }
  setZy(v) { const h = this.cv._h - RULER, c = this.sy + h / 2 / this.zy; this.zy = v; this.sy = c - h / 2 / this.zy; this.clampScroll(); this.drawNow(); }
  drumZy() { const k = this.kind(); if (!CS.ROWK[k]) return this.zy; return Math.max(this.zy, Math.min(34, (this.cv._h - RULER) / this.rows().n)); }
  // noise / DPCM rows are named, not keyed: their column is as wide as the lane's head
  kw() { return CS.ROWK[this.kind()] ? LANEW : KEYW; }
  tx(t) { return this.kw() + (t - this.sx) * this.zx; }
  // the tempo map before the top: the first beat's length carried back
  stepX(tm, t) { return t >= 0 ? tm.step(t) : t * 4 / (tm.at(4) - tm.at(0)); }
  atX(tm, x) { return x >= 0 ? tm.at(x) : Math.round(x * (tm.at(4) - tm.at(0)) / 4); }
  xt(x) { return (x - this.kw()) / this.zx + this.sx; }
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
    this.sx = Math.max(-this.preT(), Math.min(Math.max(0, maxT - (this.cv._w - this.kw()) / this.zx), this.sx));
  }
  // bar 0: one bar before the song's top, the run-up a recording counts in over (nothing is written there)
  preT() { const s = this.app.song(), tm = CS.TM(s); return Math.round(s.bar * (tm.at(4) - tm.at(0)) / 4); }
  centerOn(notes) {
    const R = this.rows(); if (R.n <= 16 || CS.ROWK[this.kind()]) { this.sy = 0; return; }
    if (!notes.length) { this.sy = R.row(76); return; }
    let lo = 127, hi = 0; for (const n of notes) { lo = Math.min(lo, n.p); hi = Math.max(hi, n.p); }
    const vis = (this.cv._h - RULER) / this.zy; this.sy = R.row(Math.round((lo + hi) / 2)) - vis / 2; this.clampScroll();
  }
  // [12-16 こあ「細かいグリッド間をノートが移動できない」] zoomed in far enough that every frame has its line (FRAMEZ), the
  // notes go to those lines: the grid is what is drawn
  snap(t, round) { if (this.zx >= FRAMEZ) return round ? Math.round(t) : Math.floor(t + 1e-9); return this.app.snapT(t, round); }
  /* ---------- hit testing ---------- */
  // an echo channel's own notes are put aside: nothing to pick or edit, and what it plays is drawn instead (shown())
  echo() { const tr = this.app.song().tracks[this.app.S.ch]; return tr && tr.echo && tr.echo.src ? tr.echo : null; }
  notes() { return this.echo() ? [] : this.only(this.app.track().notes); }
  shown() { return this.echo() ? this.only(CS.trackNotes(this.app.song(), this.app.S.ch)) : this.only(this.app.track().notes); }
  drawQuant(g, R, r0, r1, zy, W, cl) {
    const A = this.app, plan = A.qPreview(), mine = new Set(this.shown()); A.qz.count(plan);
    g.save(); g.lineWidth = 1.5;
    for (const m of plan) {
      const n = m.n; if (!mine.has(n)) continue; const r = R.row(n.p); if (r < r0 - 1 || r > r1 + 1) continue;
      const y = this.ry(r), xo = this.tx(n.t), xn = this.tx(m.t), wn = Math.max(3, m.d * this.zx);
      if (Math.max(xo, xn) + wn < this.kw() || Math.min(xo, xn) > W) continue;
      const xs = cl(xn), ws = xn + wn - xs; if (ws <= 0) continue;
      g.fillStyle = 'rgba(94,224,192,.22)'; roundRect(g, xs, y + 1, ws, zy - 2, Math.min(4, zy / 3)); g.fill();
      g.strokeStyle = '#5ee0c0'; roundRect(g, xs + .75, y + 1.75, ws - 1.5, zy - 3.5, Math.min(4, zy / 3)); g.stroke();
      if (xn >= this.kw()) { g.fillStyle = '#5ee0c0'; g.fillRect(Math.round(xn) - 1, y - 2, 2, zy + 4); }   // the new start, standing out of the row
      if (Math.abs(xn - xo) >= 5) {   // from where it starts now
        const ym = y + zy / 2, a = cl(xo), b = cl(xn); if (a !== b) { g.strokeStyle = 'rgba(94,224,192,.85)'; g.beginPath(); g.moveTo(a, ym); g.lineTo(b, ym); g.stroke();
          const dir = b > a ? 1 : -1, hs = Math.min(4, zy / 2.5); g.fillStyle = '#5ee0c0'; g.beginPath(); g.moveTo(b, ym); g.lineTo(b - dir * hs, ym - hs); g.lineTo(b - dir * hs, ym + hs); g.closePath(); g.fill(); }
      }
    }
    g.restore();
  }
  // a region picked alone in the arrangement: only its notes (those that start in it) are shown and edited here
  focus() { const A = this.app; return A.arr && A.S.view !== 'tracker' ? A.arr.regionFocus() : null; }
  // the picked region's edge near x ('a' its start, 'e' its end), or null
  redgeAt(x, y) {
    const f = this.focus(); if (!f || y <= RULER || x < this.kw()) return null;
    const da = Math.abs(x - this.tx(f.a)), de = Math.abs(x - this.tx(f.e)); if (Math.min(da, de) > 5) return null;
    return de < da || (de === da && x > this.tx(f.e)) ? 'e' : 'a';
  }
  only(N) { const f = this.focus(), sel = this.S.sel; return f ? N.filter(n => (n.t >= f.a && n.t < f.e) || sel.has(n)) : N; }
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
    if (A.tagBegin) A.tagBegin();
    if (v === 'tracker' && A.trk) A.trk.draw(); else if (v === 'roll') { this.drawRoll(); this.drawLane(); this.phSet('roll'); this.phSet('lane'); }
    if (A.arr) { A.arr.draw(); this.phSet('arr'); }
    if (A.insp) A.insp.sync();   // (the inspector's region and notes follow the picks and the edits)
    if (A.tagEnd) A.tagEnd();
  }
  /* [12-18 こあ「GPU を食っている」] a frame in which only the play position moved: each canvas is not drawn whole again
     (three canvases the size of the screen, 30 times a second, at the display's pixel ratio), only the strips the play
     line left and reached (the roll's keyboard column too when the lit key changed), each by the same drawing code under
     a clip, so what is seen is just what a whole drawing gives. A canvas whose view changed since its last whole
     drawing (scrolled by follow, zoomed, resized, another channel) is drawn whole. The tracker is drawn whole. */
  phOf(k) {
    const A = this.app, d = devicePixelRatio || 1, pos = A.playPos(), ar = A.arr;
    if (k === 'roll') return { sig: [this.cv._w, this.cv._h, d, this.sx, this.zx, this.sy, this.zy, this.drumZy(), this.kw(), A.S.ch, A.S.view].join(), x: pos == null ? null : this.tx(pos), lit: A.litPitch() };
    if (k === 'lane') return { sig: [this.lane._w, this.lane._h, d, this.sx, this.zx, A.S.ch, A.S.view, A.laneK()].join(), x: pos == null ? null : this.tx(pos) };
    // (the arrangement also shows the editor's span, on the current channel's row: the roll's or the tracker's scroll)
    const TK = A.S.view === 'tracker' && A.trk;
    return { sig: [ar.cv._w, ar.cv._h, d, ar.sx, ar.zx, ar.sy, ar.mini ? 1 : 0, ar.hw, ar.fit ? 1 : 0, A.S.view, A.S.ch, TK ? TK.top + ':' + TK.visRows() : this.sx + ':' + this.zx + ':' + this.cv._w].join(), x: pos == null || pos < 0 ? null : ar.tx(pos) };
  }
  // where each canvas's play line was last drawn (its drawing writes it, whoever asked for the drawing)
  phSet(k) { this.ph[k] = this.phOf(k); }
  // the play lines (PlayLine): where a whole drawing put them (the roll's 1.5 px stroke at x + .5 from the ruler down,
  // with its mark in the ruler; the lane's 1 px one over all of it), from the play position and the view now
  // (playing: the position now, moved on from the last report as livePos does; standing: the play line's place)
  linePos() { const A = this.app, p = A.playPos(); if (!A.playing || p == null) return p; if (p >= 0) return A.livePos(); return p + Math.max(0, Math.min(0.1, (performance.now() - A.posStamp) / 1000)) * CS.FPS; }
  lineV(zx) { return this.app.playing ? zx * CS.FPS / 1000 : 0; }
  // (standing: on the whole pixel the canvas drew it at; running: where the position is)
  lineX(x) { return this.app.playing ? x : Math.round(x); }
  placeR() { const pos = this.linePos(), c = this.cv, k = this.kw(), x = pos == null ? 0 : this.lineX(this.tx(pos)); this.plR.set(pos != null && c._w > k, [k, 13, c._w, c._h], x, RULER, c._h, this.lineV(this.zx)); }
  placeL() { const pos = this.linePos(), c = this.lane, x = pos == null ? 0 : this.lineX(this.tx(pos)); this.plL.set(pos != null && c._w > LANEW, [LANEW, 0, c._w, c._h], x, 0, c._h, this.lineV(this.zx)); }
  placeAll() { const A = this.app; if (A.S.view === 'roll') { this.placeR(); this.placeL(); } if (A.arr && A.arr.placePh) A.arr.placePh(); }
  drawPos() {
    const A = this.app, v = A.S.view;
    if (A.tagBegin) A.tagBegin();
    if (v === 'tracker' && A.trk) A.trk.draw();
    else if (v === 'roll') { this.posPart('roll', this.cv, this.g, () => this.drawRoll()); this.posPart('lane', this.lane, this.lg, () => this.drawLane()); }
    if (A.arr) this.posPart('arr', A.arr.cv, A.arr.g, st => { A.arr.strip = st; try { A.arr.draw(); } finally { A.arr.strip = false; } });
    this.placeAll();
    if (A.tagEnd) A.tagEnd();
  }
  posPart(k, cv, g, fn) {
    const P = this.ph[k], N = this.phOf(k);
    if (!P || P.sig !== N.sig) { fn(false); this.ph[k] = N; return; }
    // (the play line itself is an element: placeAll moves it; only the roll's keyboard column is drawn, when the lit key changed)
    const X = [];
    if (k === 'roll' && this.phLit !== N.lit) X.push([0, this.kw()]);
    if (!X.length) return;
    // device pixel columns, the overlapping ones merged: each drawn under a clip of one whole-pixel rectangle (a clip of
    // two rectangles at once is a mask, whose edges come out a shade apart from a whole drawing's)
    const d = devicePixelRatio || 1, C = X.map(([x, w]) => [Math.max(0, Math.floor(x * d)), Math.min(cv.width, Math.ceil((x + w) * d))]).filter(c => c[1] > c[0]).sort((p, q) => p[0] - q[0]), M = [];
    for (const c of C) { const l = M[M.length - 1]; if (l && c[0] <= l[1]) l[1] = Math.max(l[1], c[1]); else M.push(c.slice()); }
    for (const [a, b] of M) { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.beginPath(); g.rect(a, 0, b - a, cv.height); g.clip(); try { fn(true); } finally { g.restore(); } }
    this.ph[k] = N;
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
      g.fillStyle = R.black(r) ? '#0f141b' : '#141a23'; g.fillRect(this.kw(), y, W - this.kw(), zy);
      if (R.n === 128 && (127 - r) % 12 === 0) { g.fillStyle = 'rgba(255,255,255,.07)'; g.fillRect(this.kw(), y + zy - 1, W - this.kw(), 1); }
      else { g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(this.kw(), y + zy - 1, W - this.kw(), 1); }
    }
    // bar 0, before the top: shaded (the recording's run-up)
    { const x0 = this.tx(0); if (x0 > this.kw()) { g.fillStyle = 'rgba(0,0,0,.42)'; g.fillRect(this.kw(), RULER, x0 - this.kw(), H); g.fillStyle = 'rgba(255,93,93,.5)'; g.fillRect(Math.round(x0) - 1, RULER, 1.5, H); } }
    // beyond the song's end
    const xe = this.tx(song.len); if (xe < W) { g.fillStyle = 'rgba(0,0,0,.38)'; g.fillRect(Math.max(this.kw(), xe), RULER, W - xe, H); }
    // a region picked alone: the rest of the channel shaded
    const A = this.app, DE = this.drag && this.drag.type === 'redge' ? this.drag : null; let f = this.focus(); if (f && DE) { const [a2, e2] = A.arr.edgeSpan(DE); f = { a: A.arr.barAt(a2), e: A.arr.barAt(e2) }; }
    {
      if (f) { const xa = Math.max(this.kw(), this.tx(f.a)), xb = Math.min(W, this.tx(f.e)); g.fillStyle = 'rgba(0,0,0,.34)'; if (xa > this.kw()) g.fillRect(this.kw(), RULER, xa - this.kw(), H); if (xb < W) g.fillRect(Math.max(this.kw(), xb), RULER, W - Math.max(this.kw(), xb), H); } }
    // grid: frames → 16ths → beats → bars
    // grid lines from the tempo map: a 16th's place moves with tempo changes and grooves
    const tm = this.app.tm(), gsn = this.app.gs(), t16 = tm.len(Math.max(0, this.xt(this.kw()))), bar = song.bar * t16;
    const tA = this.xt(this.kw()), tB = this.xt(W);
    const lineAt = (unit, col) => {   // unit: 16ths (0: every frame)
      g.strokeStyle = col; g.beginPath();
      if (!unit) { if (this.zx < 4) return; for (let t = Math.ceil(tA); t <= tB; t++) { const x = Math.round(this.tx(t)) + 0.5; g.moveTo(x, RULER); g.lineTo(x, H); } }
      else { if (unit * t16 * this.zx < 4) return; const k0 = Math.ceil(this.stepX(tm, tA) / unit - 1e-9); if (!isFinite(k0) || !isFinite(tB)) return; for (let k = k0; k < k0 + 20000; k++) { const t = tm.at(k * unit); if (!(t <= tB)) break; const x = Math.round(this.tx(t)) + 0.5; g.moveTo(x, RULER); g.lineTo(x, H); } }
      g.stroke();
    };
    g.lineWidth = 1;
    if (this.zx >= FRAMEZ) lineAt(0, 'rgba(255,255,255,.045)');   // (every frame: the snap then)
    if (gsn) lineAt(gsn, 'rgba(255,255,255,.05)'); lineAt(4, 'rgba(255,255,255,.09)'); lineAt(song.bar, 'rgba(160,190,255,.22)');
    // tempo changes: a mark on the ruler's line
    const tch = (song.tempo || []).filter(c => c && c.at > 0);
    // loop region marker
    { const C = this.app.cycF(); if (C) { const xa = Math.max(this.kw(), this.tx(C[0])), xb = Math.min(W, this.tx(C[1])); if (xb > xa) { g.fillStyle = 'rgba(255,205,80,.035)'; g.fillRect(xa, RULER, xb - xa, H - RULER); g.fillStyle = 'rgba(255,205,80,.42)'; if (this.tx(C[0]) >= this.kw()) g.fillRect(Math.round(xa), RULER, 1, H - RULER); if (this.tx(C[1]) <= W) g.fillRect(Math.round(xb) - 1, RULER, 1, H - RULER); } } }
    if (song.loop >= 0) { const xl = this.tx(song.loop); if (xl >= this.kw() && xl <= W) { g.fillStyle = 'rgba(94,224,192,.5)'; g.fillRect(Math.round(xl), RULER, 1.5, H); } }
    // linked patterns of this channel: a faint band over each place
    const links = this.echo() ? [] : (song.links || []).filter(L => L.ch === ch.id);
    for (const L of links) for (const a of L.at) {
      const x0 = Math.max(this.kw(), this.tx(a)), x1 = Math.min(W, this.tx(a + L.len)); if (x1 <= x0) continue;
      const col = LINKC[L.id % LINKC.length]; g.fillStyle = rgba(col, .05); g.fillRect(x0, RULER, x1 - x0, H - RULER);
      g.fillStyle = rgba(col, .45); if (this.tx(a) >= this.kw()) g.fillRect(Math.round(this.tx(a)), RULER, 1, H - RULER); if (this.tx(a + L.len) <= W) g.fillRect(Math.round(this.tx(a + L.len)) - 1, RULER, 1, H - RULER);
    }
    // ghost notes of the other channels
    const cl = (x) => Math.max(this.kw(), x);
    if (S.ghost && R.n === 128) {
      for (const c2 of this.app.channels()) {
        if (c2.id === ch.id || CS.ROWK[c2.kind]) continue;
        if (S.sameChip && CS.busKey(c2) !== CS.busKey(ch)) continue;   // [12-18 こあ] the picked chip's channels only
        const tn = CS.playNotes(song, c2.id); if (!tn.length) continue;
        g.fillStyle = rgba(this.app.chipColor(c2.chip), S.ghostA || .16);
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
      const on = sel.has(n), mu = !echo && n.mu;
      g.fillStyle = on ? '#ffffff' : shade(col, k * 0.6 - 0.05 + (n.v / 127 - 0.6) * 0.25);
      const xs = cl(x), ws = x + w - xs; if (ws <= 0) continue;
      if (mu) {   // [12-17 こあ] a muted note (M): grey and hollow, its colour only on the outline; picked, a white one
        const rad = Math.min(4, zy / 3);
        g.fillStyle = on ? 'rgba(255,255,255,.38)' : 'rgba(120,128,140,.26)'; roundRect(g, xs, y + 1, ws, zy - 2, rad); g.fill();
        g.strokeStyle = on ? '#ffffff' : rgba(col, .55); g.lineWidth = on ? 1.5 : 1; roundRect(g, xs + .5, y + 1.5, ws - 1, zy - 3, rad); g.stroke(); g.lineWidth = 1;
        if (zy >= 7 && ws > 8 && !(w > 34 && zy >= 11)) { g.strokeStyle = on ? 'rgba(255,255,255,.55)' : 'rgba(170,178,190,.4)'; g.beginPath(); g.moveTo(xs + 3, y + zy / 2 + .5); g.lineTo(xs + ws - 3, y + zy / 2 + .5); g.stroke(); }
        if (w > 34 && zy >= 11) { const lab = R.n === 128 ? CS.noteName(n.p) : R.label(n.p); g.fillStyle = on ? '#fff' : 'rgba(190,198,210,.8)'; g.fillText(lab, xs + 4, y + zy / 2); }
        continue;
      }
      if (echo) {   // a repeat: as faint as it is quiet, outlined, not to be picked
        g.globalAlpha = 0.25 + 0.6 * (n.ea != null ? n.ea : 1); roundRect(g, xs, y + 1, ws, zy - 2, Math.min(4, zy / 3)); g.fill(); g.globalAlpha = 1;
        g.strokeStyle = rgba(col, 0.9); g.setLineDash([4, 3]); roundRect(g, xs + 0.5, y + 1.5, ws - 1, zy - 3, Math.min(4, zy / 3)); g.stroke(); g.setLineDash([]);
        continue;
      }
      const fs = g.fillStyle; g.fillStyle = 'rgba(0,0,0,.35)'; roundRect(g, xs + 1, y + 2.5, ws, zy - 2, Math.min(4, zy / 3)); g.fill();   // a shadow under it
      g.fillStyle = fs; roundRect(g, xs, y + 1, ws, zy - 2, Math.min(4, zy / 3)); g.fill();
      g.fillStyle = on ? shade(col, -0.2) : 'rgba(0,0,0,.28)'; g.fillRect(xs, y + zy - 3, ws, 2);
      if (!on && ws > 6 && zy >= 8) { g.fillStyle = 'rgba(255,255,255,.26)'; g.fillRect(xs + 3, y + 2, ws - 6, 1); }   // the light along its top
      if (on) { g.strokeStyle = shade(col, 0.1); g.lineWidth = 1.5; roundRect(g, xs + 0.75, y + 1.75, ws - 1.5, zy - 3.5, 3); g.stroke(); g.lineWidth = 1; }
      if (n.fx && (n.fx.slur || n.fx.port)) { g.fillStyle = on ? '#000' : 'rgba(255,255,255,.8)'; g.fillRect(xs, y + 2, 2, zy - 4); }
      if (w > 34 && zy >= 11) { g.fillStyle = on ? 'rgba(0,0,0,.75)' : 'rgba(0,0,0,.62)'; const lab = R.n === 128 ? CS.noteName(n.p) : R.label(n.p); g.fillText(lab, xs + 4, y + zy / 2); }
    }
    // [12-17] the quantize's preview: while its controls are pointed at (quantui.js), where each note would go
    if (A.qz) { if (!echo && A.qz.live()) this.drawQuant(g, R, r0, r1, zy, W, cl); else A.qz.count(); }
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
      const x = this.tx(a), y = RULER + 3; if (x + tw < this.kw() || x > W) return;
      g.globalAlpha = live && !D.copy ? 0.35 : 1;
      g.fillStyle = rgba(col, .9); roundRect(g, Math.max(this.kw() + 1, x + 2), y, tw, 15, 4); g.fill();
      g.fillStyle = '#0b0f15'; g.fillText(lab, Math.max(this.kw() + 1, x + 2) + 7, y + 8); g.globalAlpha = 1;
      this.tags.push({ x: Math.max(this.kw() + 1, x + 2), y, w: tw, h: 15, L, k });
      if (live) {   // where it goes
        const bx0 = this.tx(D.b), bx1 = this.tx(D.b + L.len);
        g.fillStyle = rgba(col, D.ok ? .14 : .06); g.fillRect(Math.max(this.kw(), bx0), RULER, Math.max(0, bx1 - Math.max(this.kw(), bx0)), H - RULER);
        g.strokeStyle = D.ok ? col : '#ff7a6b'; g.setLineDash([5, 4]); g.strokeRect(Math.max(this.kw(), bx0) + .5, RULER + .5, Math.max(0, bx1 - Math.max(this.kw(), bx0)) - 1, H - RULER - 1); g.setLineDash([]);
        g.fillStyle = rgba(col, .9); roundRect(g, Math.max(this.kw() + 1, bx0 + 2), y, tw, 15, 4); g.fill(); g.fillStyle = '#0b0f15'; g.fillText((D.copy ? '+ ' : '') + CS.links.name(L), Math.max(this.kw() + 1, bx0 + 2) + 7, y + 8);
      }
    });
    if (echo) {   // which part this channel repeats
      const tx = T('echoFrom', { s: CS.trackName(song, CS.chan(echo.src) || { id: echo.src, short: echo.src }) });
      g.font = '700 14.5px Outfit, "Zen Kaku Gothic New", system-ui'; const tw = g.measureText(tx).width + 18;
      g.fillStyle = 'rgba(11,15,21,.85)'; roundRect(g, this.kw() + 8, RULER + 8, tw, 22, 6); g.fill();
      g.strokeStyle = this.app.chipColor(ch.chip); roundRect(g, this.kw() + 8.5, RULER + 8.5, tw - 1, 21, 6); g.stroke();
      g.fillStyle = '#e6ebf2'; g.textBaseline = 'middle'; g.fillText(tx, this.kw() + 17, RULER + 19.5);
    }
    // the drawing in progress
    const D = this.drag;
    if (D && D.type === 'cyc') { const C = this.app.cycF(true); if (C) this.app.cycTag(this.cv, Math.max(this.kw(), Math.min(W, this.tx(C[D.k === 'a' ? 0 : 1]))), RULER - 6); }
    if (D && D.type === 'rubber') { const x0 = Math.min(D.x0, D.x1), y0 = Math.min(D.y0, D.y1); g.fillStyle = 'rgba(94,224,192,.12)'; g.strokeStyle = 'rgba(94,224,192,.8)'; g.fillRect(x0, y0, Math.abs(D.x1 - D.x0), Math.abs(D.y1 - D.y0)); g.strokeRect(x0 + .5, y0 + .5, Math.abs(D.x1 - D.x0), Math.abs(D.y1 - D.y0)); }
    // while a note is moved, drawn or stretched: the help tag (what is done, where the note is, its pitch and length, how
    // far it went)
    if (D && ['move', 'create', 'resize', 'lresize'].includes(D.type)) {
      const lead = D.type === 'create' ? D.n : D.type === 'resize' ? (D.base[0] && D.base[0][0]) : D.lead;
      if (lead) {
        const A = this.app, R = this.rows(), pn = p => R.n === 128 ? CS.noteName(p) : (R.label(R.row(p)) || CS.noteName(p)), rows = [];
        const b = D.base && D.base.find(q => q[0] === lead), n = D.base ? D.base.length : 1;
        let title, end = false;
        if (D.type === 'move') {
          title = T(D.copy ? 'dtCopy' : 'dtMove') + (n > 1 ? ' ×' + n : '');
          rows.push([T('dtPos'), A.fmtPos(lead.t)], [T('dtPitch'), pn(lead.p)]);
          if (b) { const dp = lead.p - b[2]; rows.push([T('dtDelta'), (lead.t < b[1] ? '−' : '+') + A.fmtLen(Math.min(lead.t, b[1]), Math.abs(lead.t - b[1])) + (dp ? '  ' + (dp > 0 ? '+' : '−') + Math.abs(dp) + ' ' + T('dtSemi') : ''), true]); }
        } else if (D.type === 'create') { title = T('dtNew'); rows.push([T('dtPos'), A.fmtPos(lead.t)], [T('dtPitch'), pn(lead.p)], [T('dtLenL'), A.fmtLen(lead.t, lead.d)]); }
        else { end = D.type === 'resize'; title = T(end ? 'dtLen' : 'dtStart') + (n > 1 ? ' ×' + n : ''); rows.push(end ? [T('dtEndPos'), A.fmtPos(lead.t + lead.d)] : [T('dtPos'), A.fmtPos(lead.t)], [T('dtLenL'), A.fmtLen(lead.t, lead.d), true], [T('dtPitch'), pn(lead.p)]); }
        const x = end ? this.tx(lead.t + lead.d) : this.tx(lead.t), y = this.ry(R0row(this, lead)) + this.zy;
        A.tag({ title, color: (A.P.insts[lead.i] && A.P.insts[lead.i].color) || '#5ee0c0', rows, cv: this.cv, x: Math.max(this.kw(), Math.min(W, x)), y });
      }
    }
    // hover cursor (pen)
    if (this.hover && !D && S.toolL === 'scissors' && this.hover.n) { const h = this.hover, x = Math.round(this.tx(h.t)) + .5, y = this.ry(R0row(this, h.n)); g.strokeStyle = '#fff'; g.setLineDash([3, 2]); g.beginPath(); g.moveTo(x, y - 3); g.lineTo(x, y + this.zy + 3); g.stroke(); g.setLineDash([]); }
    if (D && D.type === 'zoom') { const x0 = Math.min(D.x0, D.x1), y0 = Math.min(D.y0, D.y1); g.strokeStyle = '#ffd166'; g.setLineDash([5, 4]); g.strokeRect(x0 + .5, y0 + .5, Math.abs(D.x1 - D.x0), Math.abs(D.y1 - D.y0)); g.setLineDash([]); }
    if (this.hover && !D && S.toolL === 'draw') { const h = this.hover; g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(this.tx(h.t), this.ry(h.r), this.app.grid(h.t) * this.zx, zy); }
    // playhead
    const pos = this.app.playPos();
    // the picked region's edges (drag one to lengthen or shorten the region)
    if (f) for (const [sd, t] of [['a', f.a], ['e', f.e]]) {
      const x = this.tx(t); if (x < this.kw() || x > W) continue; const on = DE ? DE.side === sd : this.hredge === sd;
      g.fillStyle = on ? '#fff' : 'rgba(255,255,255,.32)'; g.fillRect(Math.round(x) - (on ? 1 : 0), RULER, on ? 2 : 1, H - RULER);
      if (on) { g.beginPath(); const yh = RULER + 2; if (sd === 'a') { g.moveTo(x, yh); g.lineTo(x + 7, yh); g.lineTo(x, yh + 9); } else { g.moveTo(x, yh); g.lineTo(x - 7, yh); g.lineTo(x, yh + 9); } g.fill(); }
      if (on && DE) A.arr.edgeTag(DE, ...A.arr.edgeSpan(DE), this.cv, x, RULER + 12);
    }
    this.placeR();   // (the play line: an element over the canvas, PlayLine)
    // keyboard
    g.fillStyle = '#0a0d12'; g.fillRect(0, RULER, this.kw(), H - RULER);
    const lit = this.app.litPitch(); this.phLit = lit;
    if (R.n === 128) { g.fillStyle = '#d9dee6'; g.fillRect(0, RULER, this.kw() - 1, H - RULER); }
    for (let r = r0; r <= r1; r++) {
      const y = this.ry(r), p = R.pitch(r);
      if (R.n === 128) {
        const b = isBlack(p), on = lit === p;
        if (!b) { g.fillStyle = on ? '#5ee0c0' : '#d9dee6'; g.fillRect(0, y, this.kw() - 1, zy); if (((p % 12) === 0 || (p % 12) === 5)) { g.fillStyle = '#9aa2ad'; g.fillRect(0, y + zy - 1, this.kw() - 1, 1); } }
        else { g.fillStyle = on ? '#5ee0c0' : '#1a1f28'; g.fillRect(0, y, this.kw() * 0.6, zy); g.fillStyle = '#b9c0ca'; g.fillRect(this.kw() * 0.6, y + zy / 2, this.kw() * 0.4 - 1, 1); }
        if (!b) { g.fillStyle = on ? '#123' : '#59606b'; g.font = '600 12px Outfit, system-ui'; if (p % 12 === 0 || zy >= 15) { g.fillText(CS.noteName(p), this.kw() - 26, y + zy / 2); } }
      } else {
        g.fillStyle = lit === p ? '#5ee0c0' : r % 2 ? '#141922' : '#1a202a'; g.fillRect(0, y, this.kw(), zy - 1);
        g.fillStyle = lit === p ? '#012' : '#aab4c3'; g.font = '600 14px Outfit, system-ui'; g.fillText(fitText(g, R.label(r), this.kw() - 12), 6, y + zy / 2);
      }
    }
    g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(this.kw() - 1, RULER, 1, H);
    // ruler
    g.fillStyle = '#10151d'; g.fillRect(0, 0, W, RULER); g.fillStyle = 'rgba(255,255,255,.1)'; g.fillRect(0, RULER - 1, W, 1);
    this.app.cycBand(g, q => this.tx(q), this.kw(), W, 0, RULER);
    g.font = '600 14px Outfit, system-ui'; g.fillStyle = '#8b97a8';
    const bstep = bar * this.zx < 34 ? (bar * this.zx < 12 ? 8 : 4) : 1;
    for (let b = Math.max(-1, Math.floor(this.stepX(tm, tA) / song.bar)); this.atX(tm, b * song.bar) <= tB; b++) {
      const x = this.tx(this.atX(tm, b * song.bar)); if (x < this.kw() - 2) continue;
      g.fillStyle = 'rgba(255,255,255,.2)'; g.fillRect(Math.round(x), b % bstep ? 16 : 8, 1, RULER - (b % bstep ? 16 : 8));
      if (b % bstep === 0) { g.fillStyle = '#9aa6b8'; g.fillText(String(b + 1), x + 4, 10); }
    }
    for (const c of tch) { const x = this.tx(tm.at(c.at)); if (x < this.kw() || x > W) continue; g.fillStyle = '#ffb84d'; g.fillRect(Math.round(x), 2, 1.5, 10); g.font = '600 12px Outfit, system-ui'; g.fillText(c.groove ? c.groove.join(' ') : c.t16 + 'f', x + 4, 6); g.font = '600 14px Outfit, system-ui'; }
    if (song.loop >= 0) { const xl = this.tx(song.loop); if (xl >= this.kw() - 8) { g.fillStyle = '#5ee0c0'; g.beginPath(); g.moveTo(xl, 14); g.lineTo(xl + 9, 19); g.lineTo(xl, 24); g.fill(); g.fillRect(xl, 12, 1.5, 12); } }
    { const xl = this.tx(song.len); if (xl >= this.kw() - 8 && xl < W + 8) { g.fillStyle = '#ff7a6b'; g.beginPath(); g.moveTo(xl, 14); g.lineTo(xl - 9, 19); g.lineTo(xl, 24); g.fill(); g.fillRect(xl - 1.5, 12, 1.5, 12); } }
    // (the play position's mark in the ruler: the play line's own, PlayLine .phr::before)
    g.fillStyle = '#10151d'; g.fillRect(0, 0, this.kw(), RULER);
    g.fillStyle = this.app.chipColor(ch.chip); g.font = '700 14.5px Outfit, system-ui'; g.fillText(fitText(g, CS.trackName(song, ch), this.kw() - 12), 8, RULER / 2);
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
    const notes = this.visible(this.shown(), tA, tB).filter(n => !n.mu); if (!notes.length) return;
    const groups = []; for (const n of notes) { const gr = groups[groups.length - 1]; if (gr && gr[0].t === n.t) gr.push(n); else groups.push([n]); }
    for (const gr of groups) {
      gr.sort((a, b) => a.p - b.p);
      const n = gr[0], I = P.insts[n.i]; if (!I) continue;
      const top = gr.reduce((a, b) => (b.v > a.v ? b : a), n), L = I.layers[CS.layerOf(I, top.v)];
      const d = gr.reduce((a, b) => Math.max(a, b.d), 0), x0 = this.tx(n.t), col = I.color;
      if (gr.length > 1) {   // the chord's bracket
        const ya = this.ry(R.row(gr[gr.length - 1].p)) + 2, yb = this.ry(R.row(n.p)) + zy - 2;
        if (x0 - 4 >= this.kw()) { g.fillStyle = shade(col, 0.35); g.fillRect(Math.round(x0) - 4, ya, 2, yb - ya); g.fillRect(Math.round(x0) - 4, ya, 4, 2); g.fillRect(Math.round(x0) - 4, yb - 2, 4, 2); }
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
          const xa = this.tx(n.t + f), xb = this.tx(n.t + f + 1); if (xb < this.kw()) continue; if (xa > this.cv._w) break;
          const y = this.ry(R.row(n.p + A.off[f])) + zy / 2;
          if (!started) { g.moveTo(Math.max(this.kw(), xa), y); started = true; } else g.lineTo(xa, y);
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
    if (this.autoOn()) return this.drawAuto();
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
        g.fillStyle = rgba(I.color, k === this.S.layer ? 0.1 : 0.045); g.fillRect(LANEW, y0, W - LANEW, y1 - y0);
        if (k > 0) { g.strokeStyle = rgba(I.color, .55); g.setLineDash([4, 4]); g.beginPath(); g.moveTo(LANEW, Math.round(y1) + .5); g.lineTo(W, Math.round(y1) + .5); g.stroke(); g.setLineDash([]); }
      });
    }
    const song = this.app.song(), tA = this.xt(LANEW), tB = this.xt(W);
    const sel = this.S.sel;
    for (const n of this.visible(this.notes(), tA, tB)) {
      const J = P.insts[n.i]; const col = J ? J.color : '#999', li = J ? CS.layerOf(J, n.v) : 0, nl = J ? J.layers.length : 1;
      const x = this.tx(n.t); if (x < LANEW - 2) continue;
      const k = nl > 1 ? -0.35 + 0.7 * li / (nl - 1) : 0;
      const y = vy(n.v), on = sel.has(n);
      g.globalAlpha = n.mu ? 0.3 : 1;
      g.fillStyle = on ? '#fff' : n.mu ? '#7a8392' : shade(col, k); g.fillRect(Math.round(x), y, Math.max(2, Math.min(6, n.d * this.zx - 1)), bot - y);
      g.beginPath(); g.arc(x + 1.5, y, 3, 0, Math.PI * 2); g.fill(); g.globalAlpha = 1;
    }
    // the layer names, at the keyboard's place
    g.fillStyle = '#0a0d12'; g.fillRect(0, 0, LANEW, H); g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(LANEW - 1, 0, 1, H);
    g.font = '600 14px Outfit, "Zen Kaku Gothic New", system-ui'; g.textBaseline = 'middle';
    if (I) I.layers.forEach((L, k) => {
      const a = L.from, b = k + 1 < I.layers.length ? I.layers[k + 1].from - 1 : 127;
      const nl = I.layers.length, sh = nl > 1 ? -0.35 + 0.7 * k / (nl - 1) : 0;
      const y0 = vy(b + 0.5), y1 = vy(a - 0.5);
      g.fillStyle = shade(I.color, sh); g.fillRect(4, y0 + 1, 3, Math.max(2, y1 - y0 - 2));
      const ym = Math.max((y0 + y1) / 2, Math.min(y1 - 8, 44));   // (below the lane's mode buttons)
      if (y1 - y0 > 13 && ym > 36) { g.fillStyle = '#b8c2d0'; g.fillText((L.name || '').slice(0, 12), 12, ym); }
    });
    this.placeL();
    if (this.drag && this.drag.type === 'vel' && this.drag.rel) { const D = this.drag, x = this.tx(D.held.t), y = vy(D.held.v); g.font = '600 12px "JetBrains Mono", monospace'; g.textBaseline = 'bottom'; const tx = D.held.v + ((D.dv || 0) ? '  (' + (D.dv > 0 ? '+' : '') + D.dv + ')' : ''), lx = Math.min(W - 100, x + 8), ly = Math.max(18, y - 4), tw = g.measureText(tx).width; g.fillStyle = 'rgba(10,13,18,.85)'; g.fillRect(lx - 3, ly - 15, tw + 6, 17); g.fillStyle = '#fff'; g.fillText(tx, lx, ly); }
    if (this.drag && this.drag.type === 'vel' && this.drag.line) { const D = this.drag; g.strokeStyle = '#5ee0c0'; g.beginPath(); g.moveTo(D.x0, D.y0); g.lineTo(D.x1, D.y1); g.stroke(); }
  }
  /* ---------- the channel's automation lines in the lane (track.auto[k]: vol / exp / mod / pb / pan; autoedit.js) ---------- */
  autoOn() { return this.app.laneK() !== 'vel'; }
  laneV() {
    const A = this.app, k = A.laneK(), H = this.lane._h, G = window.StudioAutoEdit.geom(k, 8, H - 6, this.S.ch), song = A.song();
    return Object.assign({ id: this.S.ch, k, track: () => A.track(), tx: t => this.tx(t), xt: x => this.xt(x), x0: LANEW, x1: this.lane._w, len: song.len, snap: t => this.snap(t, true) }, G);
  }
  autoSelOf() { return this.ae.selOf(this.laneV()); }
  autoDelete() { const r = this.ae.del(this.laneV()); this.dirty = true; return r; }
  drawAuto() {
    const g = this.lg, c = this.lane, d = devicePixelRatio || 1, W = c._w, H = c._h; g.setTransform(d, 0, 0, d, 0, 0);
    g.fillStyle = '#0b0f15'; g.fillRect(0, 0, W, H);
    const song = this.app.song(), tA = this.xt(LANEW), tB = this.xt(W), V = this.laneV(), AE = window.StudioAutoEdit;
    // the notes' velocities, faint, so the line is drawn against the music
    const P2 = this.app.proj(), bot = H - 6, vy = v => bot - v / 127 * (bot - 8);
    for (const n of this.visible(this.notes(), tA, tB)) { const J = P2.insts[n.i], x = this.tx(n.t); if (x < LANEW - 2) continue; g.fillStyle = rgba(J ? J.color : '#999', .11); g.fillRect(Math.round(x), vy(n.v), Math.max(2, Math.min(n.d * this.zx, 1e4)), bot - vy(n.v)); }
    // past the end: darker
    const xe = this.tx(song.len); if (xe < W) { g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(Math.max(LANEW, xe), 0, W - Math.max(LANEW, xe), H); }
    this.ae.draw(V, { g, x0: LANEW, x1: W, top: 8, bot, fill: true, points: true, scale: true });
    // the scale's numbers at the keyboard's place
    g.fillStyle = '#0a0d12'; g.fillRect(0, 0, LANEW, H); g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(LANEW - 1, 0, 1, H);
    g.font = '600 14px "JetBrains Mono", monospace'; g.textBaseline = 'middle'; g.textAlign = 'right';
    const Lk = AE.look(V.k, V.id), marks = Lk.marks.filter((v, i) => H >= 90 || v === Lk.main || i === 0 || i === Lk.marks.length - 1);
    const lm = this.lane.parentElement.querySelector('.lmode'), cb = lm ? lm.offsetTop + lm.offsetHeight + 8 : 40;   // (under the picker and its settings, the CC field)
    for (const v of marks) { const y = V.y(v); if (y < cb) continue; g.fillStyle = v === Lk.main ? '#d6dde7' : '#6f7b8c'; g.fillText(this.ae.label(V, v), LANEW - 6, Math.max(7, Math.min(H - 7, y))); }
    g.textAlign = 'left';
    this.placeL();
  }
  autoDown(e) {
    const x = e.offsetX, y = e.offsetY, S = this.S; if (x < LANEW) return;
    let tool = e.button === 0 || window.StudioKeys.ctrlClick(e) ? S.toolL : null; if (!tool) return; if (!['select', 'draw', 'erase', 'curve'].includes(tool)) tool = 'select';
    this.lane.setPointerCapture(e.pointerId); this.ae.down(this.laneV(), e, tool, x, y); this.dirty = true;
  }
  autoMove(e) {
    const x = e.offsetX, y = e.offsetY, V = this.laneV();
    if (!this.ae.drag) { const tl = this.S.toolL, o = this.ae.over(V, x, y, ['select', 'draw', 'erase', 'curve'].includes(tl) ? tl : 'select'); this.lane.style.cursor = x <= LANEW ? 'default' : o.cursor; if (o.changed) this.dirty = true; return; }
    if (this.ae.move(V, e, x, y)) this.dirty = true;
  }
  autoUp() { if (this.ae.up()) this.dirty = true; }
  // the ring's middle on the lane: the line's menu (copy / cut the picked points, paste where it was opened, delete, pick all)
  laneMenu(e) {
    const A = this.app, T = window.T, m = document.querySelector('#menu'), V = this.laneV(), nm = A.autoName(V.k, V.id), n = this.autoSelOf().size, at = Math.max(0, this.snap(this.xt(e.offsetX), true));
    m.innerHTML = ''; m.classList.remove('secm'); delete m.dataset.k;
    const item = (txt, fn, key, off) => { const b = document.createElement('button'); b.className = 'row'; b.innerHTML = '<span></span>' + (key ? '<kbd>' + key + '</kbd>' : ''); b.firstChild.textContent = txt; if (off) b.disabled = true; b.onclick = () => { m.hidden = true; fn(); this.dirty = true; }; m.append(b); };
    item(T('mAutoCopy', { k: nm }), () => A.autoCopy(this.ae, this.laneV(), false), 'Ctrl+C', !n);
    item(T('mAutoCut', { k: nm }), () => A.autoCopy(this.ae, this.laneV(), true), 'Ctrl+X', !n);
    item(T('mAutoPaste', { k: nm }), () => A.laneAutoPaste(at), 'Ctrl+V', !A.autoClip);
    item(T('mAutoDel', { k: nm }), () => this.autoDelete(), 'Delete', !n);
    m.append(document.createElement('hr'));
    item(T('mAutoAll', { k: nm }), () => { const P = this.ae.pts(this.laneV()); this.ae.sel = new Set(P || []); }, '', !this.ae.pts(V));
    m.hidden = false; const r = m.getBoundingClientRect();
    m.style.left = Math.max(4, Math.min(innerWidth - r.width - 4, e.clientX)) + 'px'; m.style.top = Math.max(4, Math.min(innerHeight - r.height - 4, e.clientY)) + 'px';
  }
  /* ---------- input ---------- */
  bind() {
    const cv = this.cv, lane = this.lane;
    cv.addEventListener('contextmenu', e => e.preventDefault()); lane.addEventListener('contextmenu', e => e.preventDefault());
    for (const c of [cv, lane]) c.addEventListener('contextrestored', () => { this.dirty = true; });
    // a right press on the notes or the lane opens the ring of tools (toolring.js)
    if (this.app.ring) { this.app.ring.attach(cv, e => e.offsetX > this.kw() && e.offsetY > RULER); const lm = e => this.laneMenu(e); lm.when = () => this.autoOn(); this.app.ring.attach(lane, e => e.offsetX > LANEW, lm); }
    cv.addEventListener('dblclick', e => { if (e.offsetY < RULER && e.offsetX > this.kw()) this.app.cycDbl(e.offsetX, t => this.tx(t)); });   // the loop range: on / off
    cv.addEventListener('pointerdown', e => this.down(e)); cv.addEventListener('pointermove', e => this.move(e)); cv.addEventListener('pointerup', e => this.up(e));
    cv.addEventListener('pointercancel', e => this.up(e)); cv.addEventListener('pointerleave', () => { this.hover = null; this.hredge = null; this.dirty = true; });
    lane.addEventListener('pointerdown', e => this.laneDown(e)); lane.addEventListener('pointermove', e => this.laneMove(e)); lane.addEventListener('pointerup', e => this.laneUp(e));
    // the volume line, by a double-click: on a point it takes it away, anywhere else it puts one there (on the grid)
    lane.addEventListener('dblclick', e => { if (!this.autoOn() || e.offsetX < LANEW) return; this.ae.dbl(this.laneV(), e.offsetX, e.offsetY, e); this.dirty = true; });
    lane.addEventListener('pointerleave', () => { if (this.ae.hover) { this.ae.hover = null; this.dirty = true; } });
    const wheel = e => {
      e.preventDefault();
      if (e.ctrlKey || e.metaKey) { const x = e.offsetX, t = this.xt(x); this.zx = Math.max(0.15, Math.min(40, this.zx * Math.exp(-e.deltaY * 0.0022))); this.sx = t - (x - this.kw()) / this.zx; }
      else if (e.altKey) { const y = e.offsetY, r = (y - RULER) / this.zy + this.sy; this.zy = Math.max(6, Math.min(32, this.zy * Math.exp(-e.deltaY * 0.002))); this.sy = r - (y - RULER) / this.zy; }
      else if (e.shiftKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) this.sx += (e.deltaX || e.deltaY) / this.zx;
      else this.sy += e.deltaY / this.drumZy() * 0.6;
      this.clampScroll(); this.dirty = true; this.app.onView();
    };
    for (const ev of ['keydown', 'keyup']) window.addEventListener(ev, e => { if (this.drag && this.drag.type === 'move' && e.key === 'Alt') { e.preventDefault(); this.copyMode(e); } });   // ⌥ pressed or let go mid-drag (not to the menu bar)
    cv.addEventListener('wheel', wheel, { passive: false }); lane.addEventListener('wheel', e => { if (e.ctrlKey || e.shiftKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) wheel(e); else e.preventDefault(); }, { passive: false });
  }
  pt(e) { return { x: e.offsetX, y: e.offsetY }; }
  down(e) {
    const { x, y } = this.pt(e), S = this.S, A = this.app;
    if (this.ae.sel.size) { this.ae.sel.clear(); this.dirty = true; }
    this.cv.setPointerCapture(e.pointerId); A.ensureAudio();
    if (y < RULER) {   // the ruler: loop marker, end marker, or the play position
      const song = A.song(), xl = this.tx(song.loop), xe = this.tx(song.len);
      if (song.loop >= 0 && Math.abs(x - xl - 4) < 8) this.drag = { type: 'loop' };
      else if (Math.abs(x - xe + 4) < 8) this.drag = { type: 'end' };
      else if (A.cycHit(x, t => this.tx(t))) this.drag = { type: 'cyc', k: A.cycHit(x, t => this.tx(t)) };
      else { this.drag = { type: 'seek', x0: x }; A.seek(Math.max(0, this.snap(this.xt(x), true))); }
      return;
    }
    const tg = (this.tags || []).find(q => x >= q.x && x <= q.x + q.w && y >= q.y && y <= q.y + q.h);
    if (tg && e.button === 0) {
      const s = A.song(), a = tg.L.at[tg.k]; S.sel = new Set(CS.links.inReg(s.tracks[tg.L.ch], a, tg.L.len)); A.onSel();
      this.drag = { type: 'place', L: tg.L, k: tg.k, a, t0: this.xt(x), copy: e.ctrlKey || e.metaKey || e.altKey, b: null, ok: true }; this.dirty = true; return;
    }
    if (x < this.kw()) { const p = this.rows().pitch(this.yr(y)); this.drag = { type: 'key', p }; A.preview(p, true); return; }
    if (this.echo()) { A.toast(T('echoLocked'), 2600); return; }
    const t = this.xt(x), r = this.yr(y), R = this.rows(); if (r < 0 || r >= R.n) return;
    const n = this.noteAt(x, y);
    // the left button works with the tool picked (S.toolL; the right one opens the ring of tools, toolring.js)
    let tool = e.button === 0 ? S.toolL : null; if (!tool) return;
    if (tool === 'curve') tool = 'select';   // (the curve tool bends automation lines; on notes it selects)
    if (tool === 'zoom') { this.drag = { type: 'zoom', x0: x, y0: y, x1: x, y1: y, out: e.altKey }; return; }
    if (tool === 'scissors') { if (n) this.cutNotes(n, this.snap(t, true)); return; }
    if (tool === 'glue') { if (n) this.glueNotes(n); return; }
    if (tool === 'velocity') {
      if (!n) return; if (!S.sel.has(n)) { S.sel.clear(); S.sel.add(n); A.onSel(); }
      A.begin(); this.drag = { type: 'velo', y0: y, lead: n, base: [...S.sel].map(m => [m, m.v]) }; A.preview(n.p, true, n.v); this.dirty = true; return;
    }
    if (tool === 'erase') { A.begin(); this.drag = { type: 'erase' }; if (n) A.removeNotes([n]); return; }
    const ed = !e.shiftKey ? this.edgeAt(x, y) : null;
    // the picked region's edge (away from a note): drag to lengthen or shorten the region
    if (!n && !ed && !e.shiftKey && (tool === 'select' || tool === 'draw')) { const sd = this.redgeAt(x, y), RE = sd && A.arr.focusEdge(sd); if (RE) { this.drag = Object.assign({ type: 'redge', to: sd === 'a' ? RE.Rg.a : RE.Rg.e, moved: false }, RE); this.cv.style.cursor = 'ew-resize'; this.dirty = true; return; } }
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
  /* ---------- scissors, glue, the zoom tool ---------- */
  // a note cut at t (the grid): both halves keep its pitch, velocity and instrument; picked notes the cut crosses are cut too
  cutNotes(n, t) {
    const S = this.S, A = this.app, list = S.sel.has(n) ? [...S.sel] : [n], hit = list.filter(m => m.t < t && m.t + m.d > t);
    if (!hit.length) return; A.begin(); const add = [];
    for (const m of hit) { const c = CS.clone(m); c.t = t; c.d = m.t + m.d - t; m.d = t - m.t; if (c.fx) { delete c.fx.port; delete c.fx.ns; delete c.fx.nss; if (!Object.keys(c.fx).length) delete c.fx; } add.push(c); }
    const tr = A.track(); tr.notes.push(...add); A.sortTrack(tr); S.sel.clear(); for (const m of hit) S.sel.add(m); for (const c of add) S.sel.add(c);
    A.commit(); A.onSel(); A.touched(); this.dirty = true;
  }
  // a note joined to the next note of its pitch (picked notes: each run of the same pitch joined into one)
  glueNotes(n) {
    const S = this.S, A = this.app, N = this.notes().slice().sort((a, b) => a.t - b.t), gone = new Set();
    const groups = [];
    if (S.sel.has(n) && S.sel.size > 1) { const by = new Map(); for (const m of N) if (S.sel.has(m)) { if (!by.has(m.p)) by.set(m.p, []); by.get(m.p).push(m); } for (const g of by.values()) if (g.length > 1) groups.push(g); }
    else { const nx = N.find(m => m !== n && m.p === n.p && m.t > n.t); if (nx) groups.push([n, nx]); }
    if (!groups.length) return; A.begin();
    for (const g of groups) { const a = g[0], e = Math.max(...g.map(m => m.t + m.d)); a.d = e - a.t; for (const m of g.slice(1)) gone.add(m); }
    A.removeNotes([...gone]); S.sel.clear(); for (const g of groups) S.sel.add(g[0]); A.commit(); A.onSel(); this.dirty = true;
  }
  // the zoom tool: a box fills the roll with what it holds; a click zooms in on the place (Alt: out)
  zoomTo(D) {
    const W = this.cv._w, H = this.cv._h, w = Math.abs(D.x1 - D.x0), h = Math.abs(D.y1 - D.y0);
    if (w < 6 && h < 6) {
      const t = this.xt(D.x0), r = (D.y0 - RULER) / this.zy + this.sy, f = D.out ? 1 / 1.6 : 1.6;
      this.zx = Math.max(0.15, Math.min(40, this.zx * f)); this.sx = t - (D.x0 - this.kw()) / this.zx;
      if (!this.drumMode || !this.drumMode()) { this.zy = Math.max(6, Math.min(32, this.zy * f)); this.sy = r - (D.y0 - RULER) / this.zy; }
    } else {
      const ta = this.xt(Math.min(D.x0, D.x1)), tb = this.xt(Math.max(D.x0, D.x1)), ra = (Math.min(D.y0, D.y1) - RULER) / this.zy + this.sy, rb = (Math.max(D.y0, D.y1) - RULER) / this.zy + this.sy;
      if (w >= 6) { this.zx = Math.max(0.15, Math.min(40, (W - this.kw()) / Math.max(1, tb - ta))); this.sx = ta; }
      if (h >= 6) { this.zy = Math.max(6, Math.min(32, (H - RULER) / Math.max(1, rb - ra))); this.sy = ra; }
    }
    this.clampScroll(); this.dirty = true; this.app.onView();
  }
  startMove(n, x, y, e) {
    const S = this.S, A = this.app;
    if (!S.sel.has(n)) { if (!e.shiftKey && !e.ctrlKey) S.sel.clear(); S.sel.add(n); } else if (e.ctrlKey && !e.altKey) {}
    A.begin();
    this.drag = { copy: false, type: 'move', base: [...S.sel].map(m => [m, m.t, m.p]), t0: this.xt(x), r0: this.yr(y), lead: n, lp: n.p };
    this.copyMode(e);
    A.onSel(); A.preview(n.p, true, n.v); this.dirty = true;
  }
  /* [12-16 こあ「ノートのコピーは command じゃなくて alt option＋ドラッグ」] a move with Alt (⌥) held is a copy, whenever the key
     is held during the drag (pressed before or after the drag starts; let go, it is a move again): the notes being
     dragged go where they are dropped, and copies stay where they were */
  copyMode(e) {
    const D = this.drag, A = this.app; if (!D || D.type !== 'move') return;
    const on = !!e.altKey; if (on === D.copy) return;
    if (on) { D.left = A.duplicateNotes(D.base.map(([m]) => m)); D.left.forEach((c, i) => { c.t = D.base[i][1]; c.p = D.base[i][2]; }); A.sortTrack(A.track()); }
    else if (D.left) { A.removeNotes(D.left); D.left = null; }
    D.copy = on; A.touched(); this.dirty = true;
  }
  move(e) {
    const { x, y } = this.pt(e), D = this.drag, A = this.app, R = this.rows();
    if (!D && (this.tags || []).some(q => x >= q.x && x <= q.x + q.w && y >= q.y && y <= q.y + q.h)) { this.cv.style.cursor = 'grab'; if (this.hover) { this.hover = null; this.dirty = true; } return; }
    if (!D) { if (x > this.kw() && y > RULER) { const r = this.yr(y); const n = this.noteAt(x, y), tl = this.S.toolL; this.hover = { t: Math.max(0, tl === 'scissors' ? this.snap(this.xt(x), true) : this.snap(this.xt(x))), r, n: tl === 'scissors' ? n : null }; const he = !n && (tl === 'select' || tl === 'draw') && !this.edgeAt(x, y) ? this.redgeAt(x, y) : null; this.hredge = he; this.cv.style.cursor = ['select', 'draw', 'curve'].includes(tl) ? (this.edgeAt(x, y) || he ? 'ew-resize' : tl !== 'select' ? window.StudioRing.cursor(tl) : n ? 'grab' : 'default')   /* [12-17 こあ「ペンを選んだ時にポインタがペンに」] */ : tl === 'velocity' && n ? 'ns-resize' : window.StudioRing.cursor(tl); } else { this.hover = null; this.hredge = null; this.cv.style.cursor = y < RULER ? (x > this.kw() && A.cycHit(x, q => this.tx(q)) ? 'ew-resize' : 'pointer') : 'default'; } this.dirty = true; return; }
    if (D.type === 'redge') { A.arr.edgeTo(D, A.arr.barNearT(this.xt(x))); this.dirty = true; return; }
    const t = this.xt(x);
    if (D.type === 'seek' && Math.abs(x - D.x0) > 5) { D.type = 'cyc'; D.k = 'new'; D.t0 = this.xt(D.x0); }   // a drag on the ruler: the loop range
    if (D.type === 'cyc') { A.cycDrag(D, t, e.ctrlKey || e.metaKey); this.dirty = true; return; }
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
      this.copyMode(e);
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
    else if (D.type === 'zoom') { D.x1 = x; D.y1 = y; }
    else if (D.type === 'velo') { const dv = Math.round((D.y0 - y) / 2); D.dv = dv; for (const [m, v0] of D.base) m.v = Math.max(1, Math.min(127, v0 + dv)); A.touched(); if (A.panel) A.panel.refresh(['note']); }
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
    if (D.type === 'redge') { A.arr.edgeUp(D, true); this.dirty = true; return; }
    if (D.type === 'create') { this.S.len = D.n.d; A.preview(null); A.commit(); A.syncLen(); }
    else if (D.type === 'move' && D.pen && !D.moved && !D.copy) { A.preview(null); this.S.sel.delete(D.lead); A.removeNotes([D.lead]); A.commit(); A.onSel(); }
    else if (D.type === 'move' || D.type === 'resize' || D.type === 'lresize') { A.preview(null); if (D.type === 'lresize') A.sortTrack(A.track()); A.commit(); }
    else if (D.type === 'erase') A.commit();
    else if (D.type === 'velo') { A.preview(null); A.commit(); }
    else if (D.type === 'zoom') this.zoomTo(D);
    else if (D.type === 'loop' || D.type === 'end') A.commitSong();
    else if (D.type === 'cyc') A.cycUp();
    else if (D.type === 'place' && D.b != null && D.b !== D.a) A.movePlace(D.L, D.k, D.b, D.copy);
    this.dirty = true;
  }
  laneY(y) { const H = this.lane._h, top = 8, bot = H - 6; return Math.max(0, Math.min(127, Math.round((bot - y) / (bot - top) * 127))); }
  laneDown(e) {
    if (this.autoOn()) return this.autoDown(e);
    const x = e.offsetX, y = e.offsetY; if (x < LANEW || this.echo()) return;
    this.lane.setPointerCapture(e.pointerId); this.app.begin();
    // a bar of the selected notes grabbed: all the selected notes go up and down together, each from its own velocity
    // (a click on it changes nothing); anywhere else the drag draws the velocities as before
    const sel = this.S.sel, held = sel.size > 1 && !e.shiftKey ? this.notes().find(n => sel.has(n) && Math.abs(this.tx(n.t) + 1.5 - x) <= 5) : null;
    if (held) { this.drag = { type: 'vel', rel: true, y0: y, held, orig: [...sel].map(n => [n, n.v]) }; this.dirty = true; return; }
    this.drag = { type: 'vel', x0: x, y0: y, x1: x, y1: y, line: e.shiftKey };
    this.laneMove(e);
  }
  laneMove(e) {
    if (this.autoOn() || this.ae.drag) return this.autoMove(e);
    const D = this.drag; if (!D || D.type !== 'vel') { if (!D && this.S.sel.size > 1) { const x = e.offsetX, sel = this.S.sel; this.lane.style.cursor = x > LANEW && this.notes().some(n => sel.has(n) && Math.abs(this.tx(n.t) + 1.5 - x) <= 5) ? 'ns-resize' : 'default'; } return; }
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
  laneUp() { if (this.ae.drag) return this.autoUp(); if (this.drag && this.drag.type === 'vel') { this.drag = null; this.app.commit(); if (this.app.panel) this.app.panel.refresh(['note']); this.dirty = true; } }
}

function R0row(roll, n) { return roll.rows().row(n.p); }
function roundRect(g, x, y, w, h, r) { if (!(w > 0) || !(h > 0)) { g.beginPath(); return; } r = Math.max(0, Math.min(r, w / 2, h / 2)); g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
window.StudioRoll = Roll; window.ROLL_KEYW = KEYW; window.ROLL_LINKC = LINKC;
})();
