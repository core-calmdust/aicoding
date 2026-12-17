/* BIT8YTE — the tracker view: the song's notes as tracker rows, every channel side by side, edited from the keys.
   It is another view of the same notes as the piano roll (nothing is converted): a row is the grid's step, a note's
   start off the grid shows as Gxx, a gap after a note as --- (or === when the instrument has a release) on the row where
   the note stops, or Sxx inside a row. The velocity column is the note's velocity (00-7F, the articulation map picks its
   zone), the effects are the note's own: 0xy chord (fast arpeggio), 3xx slide (3FF = slur), 4xy vibrato, Vxx duty.
   A note rings until the next note or its cut, as in a tracker. */
(function () {
'use strict';
function fitText(g, t, w) { t = String(t || ''); if (g.measureText(t).width <= w) return t; while (t.length > 1 && g.measureText(t + '…').width > w) t = t.slice(0, -1); return t + '…'; }
const NOTE = ['C-', 'C#', 'D-', 'D#', 'E-', 'F-', 'F#', 'G-', 'G#', 'A-', 'A#', 'B-'];
const hx = (v, n) => Math.max(0, v | 0).toString(16).toUpperCase().padStart(n, '0').slice(-n);
const FX_KEY = { Digit0: '0', Digit3: '3', Digit4: '4', KeyV: 'V', KeyG: 'G', KeyS: 'S', Numpad0: '0', Numpad3: '3', Numpad4: '4',
  KeyA: 'A', KeyP: 'P', Digit8: '8', Numpad8: '8', KeyQ: 'Q', KeyR: 'R', KeyH: 'H', KeyI: 'I', KeyY: 'Y', KeyZ: 'Z', KeyX: 'X' };
// the tracker letter -> the note's effect it sets (CS.fxFits says which channels can play it)
const FX_FIELD = { 8: 'pan', A: 'vsl', P: 'fine', Q: 'ns', R: 'ns', H: 'sw', I: 'sw', Y: 'doff', Z: 'dz', X: 'rtg' };
const PAD = 8;
// the piano on the PC keys (as trackers have it): Z row the octave, Q row the octave above
const PIANO = {};
['KeyZ', 'KeyS', 'KeyX', 'KeyD', 'KeyC', 'KeyV', 'KeyG', 'KeyB', 'KeyH', 'KeyN', 'KeyJ', 'KeyM', 'Comma', 'KeyL', 'Period', 'Semicolon', 'Slash'].forEach((c, k) => { PIANO[c] = k; });
['KeyQ', 'Digit2', 'KeyW', 'Digit3', 'KeyE', 'KeyR', 'Digit5', 'KeyT', 'Digit6', 'KeyY', 'Digit7', 'KeyU', 'KeyI', 'Digit9', 'KeyO', 'Digit0', 'KeyP'].forEach((c, k) => { PIANO[c] = 12 + k; });
const HEXK = {}; for (let i = 0; i < 10; i++) { HEXK['Digit' + i] = i; HEXK['Numpad' + i] = i; } ['KeyA', 'KeyB', 'KeyC', 'KeyD', 'KeyE', 'KeyF'].forEach((c, k) => { HEXK[c] = 10 + k; });

class Tracker {
  constructor(app, cv) {
    this.app = app; this.cv = cv; this.g = cv.getContext('2d');
    this.row = 0; this.ci = 0; this.col = 0; this.top = 0; this.left = 0; this.pend = null; this.blk = null; this.anchor = null; this.clip = null;
    let o = {}; try { o = JSON.parse(localStorage.getItem('chipstudio-trk') || '{}') || {}; } catch (e) {}
    this.oct = o.oct != null ? o.oct : 4; this.step = o.step != null ? o.step : 1;
    // the sizes the zoom sliders set: the letters (across) and the rows (down), kept between visits
    let z = {}; try { z = JSON.parse(localStorage.getItem('chipstudio-zoom') || '{}') || {}; } catch (e) {}
    // [12-17 こあ「トラッカーの文字サイズをピアノロールと同じに」] 14px as the roll's (the old default 16 too)
    this.fs = z.tf > 0 && z.tf !== 16 ? z.tf : 14; this.zrh = z.trh > 0 ? z.trh : 20; this.cw = 7.2; this.sizes();
    new ResizeObserver(() => this.resize()).observe(cv.parentElement);
    this.zoom = window.StudioZoom.attach(cv.parentElement, {
      h: { get: () => this.fs, min: () => 11, max: () => 28, reset: () => this.setZoom(14, null), set: v => this.setZoom(v, null) },
      v: { get: () => this.RH, min: () => 14, max: () => 48, reset: () => this.setZoom(null, 20), set: v => this.setZoom(null, v) }
    });
    this.bind(); this.resize();
  }
  get S() { return this.app.S; }
  // the font, the row height (never below the letters), the header and the row numbers' gutter, from the zoom
  sizes() {
    this.font = '500 ' + Math.round(this.fs * 2) / 2 + 'px "JetBrains Mono", ui-monospace, monospace';
    this.g.font = this.font; this.cw = this.g.measureText('0').width || this.fs * 0.6;
    this.RH = Math.round(Math.max(this.zrh, this.fs * 1.15)); this.HDR = Math.max(27, Math.round(this.fs + 11)); this.GUT = Math.max(58, Math.round(this.cw * 4 + 14));
  }
  setZoom(fs, rh) {
    const mid = this.top + this.visRows() / 2;
    if (fs != null) this.fs = Math.max(11, Math.min(28, fs)); if (rh != null) this.zrh = Math.max(14, Math.min(48, rh));
    this.sizes(); this.top = Math.max(0, Math.round(mid - this.visRows() / 2));
    try { const z = JSON.parse(localStorage.getItem('chipstudio-zoom') || '{}'); z.tf = Math.round(this.fs * 10) / 10; z.trh = Math.round(this.zrh * 10) / 10; localStorage.setItem('chipstudio-zoom', JSON.stringify(z)); } catch (e) {}
    this.app.roll.drawNow();
  }
  keep() { try { localStorage.setItem('chipstudio-trk', JSON.stringify({ oct: this.oct, step: this.step })); } catch (e) {} }
  resize() {
    const c = this.cv, d = devicePixelRatio || 1, r = c.parentElement.getBoundingClientRect();
    const w = Math.max(10, Math.floor(r.width)), h = Math.max(10, Math.floor(r.height));
    if (c._w === w && c._h === h && c.width === Math.round(w * d)) return;
    c.style.width = w + 'px'; c.style.height = h + 'px'; c.width = Math.round(w * d); c.height = Math.round(h * d); c._w = w; c._h = h;
    this.sizes();
    if (this.app.roll) this.app.roll.drawNow();
  }
  /* ---------- the model, as rows ---------- */
  // rows: one a grid step (a 16th when the grid is a bar), placed by the song's tempo map; with the frame grid a row a frame
  rgs() { return this.S.snap === 'bar' ? 1 : this.app.gs(); }
  tm() { return this.app.tm(); }
  rt(r) { const g = this.rgs(); return g ? this.tm().at(r * g) : r; }
  tr(t) { const g = this.rgs(); return g ? Math.floor(this.tm().step(t) / g + 1e-9) : Math.floor(t); }
  rlen(r) { return Math.max(1, this.rt(r + 1) - this.rt(r)); }
  shiftT(t, rows) { const g = this.rgs(); return g ? this.tm().at(this.tm().step(t) + rows * g) : t + rows; }
  G() { return this.rlen(this.row); }
  nRows() { const s = this.app.song(); return Math.max(1, this.tr(Math.max(0, s.len - 1)) + 1); }
  // where a row falls: its bar (from 1), its place in the bar, and whether it starts the bar / a beat
  rowInfo(r) {
    const s = this.app.song(), tm = this.tm(), t = this.rt(r), st = tm.step(t) + 1e-9, b = Math.floor(st / s.bar);
    const r0 = this.tr(tm.at(b * s.bar)), q = Math.floor(st - b * s.bar), rb = this.tr(tm.at(b * s.bar + Math.floor(q / 4) * 4));
    return { bar: b + 1, idx: r - r0, first: r === r0, beat: r === rb };
  }
  // [12-18 こあ] with S.sameChip only the picked channel's chip (its bus: a stacked 2nd chip counts apart)
  chans() { const all = this.app.channels(); if (!this.app.S.sameChip) return all; const c = this.app.chan(); if (!c) return all; const k = CS.busKey(c), B = all.filter(x => CS.busKey(x) === k); return B.length ? B : all; }
  // every channel's groups (a chord is one group) with what each row shows
  build() {
    const s = this.app.song(), P = this.app.proj();
    return this.chans().map(ch => {
      const tr = s.tracks[ch.id], echo = !!(tr && tr.echo && tr.echo.src), mono = ch.kind === 'dpcm';
      const gs = CS.chordGroups(CS.trackNotes(s, ch.id), mono), starts = new Map(), ends = new Map();
      let maxFx = 0;
      gs.forEach((g, k) => {
        const n = g[0], d = g.reduce((a, b) => Math.max(a, b.d), 0), next = k + 1 < gs.length ? gs[k + 1][0].t : Infinity;
        const r = this.tr(n.t), e = { g, k, d, r, fx: this.fxOf(g, ch, r) };
        if (!starts.has(r)) starts.set(r, e); else starts.get(r).crowd = true;
        // a gap after the note: where it stops
        const end = n.t + d;
        if (end < next && end < s.len && (!mono || (n.fx && n.fx.dcut))) {   // (a DPCM note without a cut plays its sample out)
          const er = this.tr(end), eo = end - this.rt(er), I = P.insts[n.i], rel = !!(I && I.layers.some(L => L.vol && L.vol.rel >= 0));
          if (er === r) e.fx.push(['S', d]);
          else if (eo) ends.set(er, { e, fx: ['S', eo] });
          else ends.set(er, { e, cut: rel ? '===' : '---' });
        }
        maxFx = Math.max(maxFx, e.fx.length);
      });
      for (const [r, v] of ends) if (v.fx && starts.has(r)) maxFx = Math.max(maxFx, starts.get(r).fx.length + 1);
      const nfx = Math.max(2, Math.min(6, maxFx + 1));
      return { ch, echo, gs, starts, ends, nfx, w: (9 + 4 * nfx) * this.cw + PAD * 2 };
    });
  }
  fxOf(g, ch, r) {
    const n = g[0], fx = n.fx || {}, out = [], off = n.t - this.rt(r);
    if (off) out.push(['G', off]);
    if (g.length > 1) { const o = g.slice(1).map(m => m.p - n.p).filter(x => x > 0); out.push(['0', (Math.min(15, o[0] || 0) << 4) | Math.min(15, o[1] || 0), o.length > 2 || o.some(x => x > 15)]); }
    if (fx.slur) out.push(['3', 255]); else if (fx.port) out.push(['3', Math.min(254, fx.port)]);
    if (fx.vd) out.push(['4', (Math.min(15, fx.vs || 0) << 4) | Math.min(15, fx.vd)]);
    if (fx.duty != null && fx.duty >= 0) out.push(['V', fx.duty]);
    if (fx.vsl) out.push(['A', fx.vsl > 0 ? Math.min(15, fx.vsl) << 4 : Math.min(15, -fx.vsl)]);
    if (fx.fine) out.push(['P', Math.max(0, Math.min(255, 0x80 + fx.fine))]);
    if (fx.ns) out.push([fx.ns > 0 ? 'Q' : 'R', (Math.max(0, Math.min(15, Math.round(((fx.nss || 16) - 1) / 2))) << 4) | Math.min(15, Math.abs(fx.ns))]);
    if (fx.sw) out.push([fx.sw & 8 ? 'H' : 'I', fx.sw & 0x77]);
    if (fx.doff) out.push(['Y', fx.doff]);
    if (fx.dz != null) out.push(['Z', fx.dz]);
    if (fx.rtg) out.push(['X', fx.rtg]);
    if (fx.pan != null) out.push(['8', fx.pan < -33 ? 0x10 : fx.pan > 33 ? 0x01 : 0x11]);   // 8xy: x the left, y the right (10 left · 01 right · 11 both)
    return out;
  }
  // the group sounding at a frame (the one started last at or before it, while it lasts)
  playing(C, t) { let e = null; for (const g of C.gs) { if (g[0].t > t) break; e = g; } if (!e) return null; const d = e.reduce((a, b) => Math.max(a, b.d), 0); return e[0].t + d > t ? e : null; }
  /* ---------- geometry ---------- */
  layout(B) { let x = this.GUT - this.left; return B.map(C => { const r = { x, w: C.w }; x += C.w; return r; }); }
  colX(C, col) {   // the character a column starts at, and its width in characters
    if (col === 0) return [0, 3]; if (col <= 2) return [3 + col, 1]; if (col <= 4) return [4 + col, 1];
    const k = Math.floor((col - 5) / 3), j = (col - 5) % 3; return [10 + 4 * k + j, 1];
  }
  nCols(C) { return 5 + 3 * C.nfx; }
  visRows() { return Math.max(1, Math.floor((this.cv._h - this.HDR) / this.RH)); }
  scrollTo() {
    const v = this.visRows(), m = Math.min(4, Math.floor(v / 4));
    if (this.row < this.top + m) this.top = this.row - m; if (this.row > this.top + v - 1 - m) this.top = this.row - v + 1 + m;
    this.top = Math.max(0, Math.min(Math.max(0, this.nRows() + 8 - v), this.top));
    const B = this.B || this.build(), L = this.layout(B), c = L[this.ci]; if (!c) return;
    const W = this.cv._w;
    if (c.x < this.GUT) this.left -= this.GUT - c.x; else if (c.x + c.w > W) this.left += c.x + c.w - W;
    this.left = Math.max(0, this.left);
  }
  scrollToT(t) { const v = this.visRows(); this.top = Math.max(0, this.tr(t) - Math.floor(v / 2)); this.app.roll.dirty = true; }
  syncCh() { const B = this.chans(); const k = B.findIndex(c => c.id === this.S.ch); if (k >= 0 && k !== this.ci) { this.ci = k; this.col = Math.min(this.col, 4); this.pend = null; return true; } if (k < 0) this.ci = Math.min(this.ci, B.length - 1); return false; }
  /* ---------- drawing ---------- */
  draw() {
    const g = this.g, c = this.cv, d = devicePixelRatio || 1, W = c._w, H = c._h; g.setTransform(d, 0, 0, d, 0, 0);
    const moved = this.syncCh();
    if (this.zoom) this.zoom.sync();
    const A = this.app, s = A.song(), P = A.proj(); let B = this.B = this.build(), L = this.layout(B); const cw = this.cw;
    if (moved) { this.scrollTo(); L = this.layout(B); }
    { const mx = Math.max(0, B.reduce((a, C) => a + C.w, 0) + this.GUT - W); if (this.left > mx) { this.left = mx; L = this.layout(B); } }   // (fewer columns: the picked chip only)
    this.row = Math.min(this.row, this.nRows() - 1);
    const n = this.nRows(), vis = this.visRows() + 1, RI = [];
    for (let i = 0; i <= vis; i++) RI.push(this.rowInfo(this.top + i));
    const pos = A.playPos(), prow = this.tr(pos);
    if (A.playing && this.S.follow) { this.top = Math.max(0, prow - Math.floor(vis / 2)); }
    g.fillStyle = '#0d1117'; g.fillRect(0, 0, W, H);
    g.font = this.font; g.textBaseline = 'middle';
    const ry = r => this.HDR + (r - this.top) * this.RH;
    // rows: bars and beats lit, the play row, the cursor row, the block
    for (let i = 0; i < vis; i++) {
      const r = this.top + i, y = ry(r); if (y > H) break;
      if (r >= n) { g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(this.GUT, y, W - this.GUT, this.RH); continue; }
      if (RI[i].first) { g.fillStyle = 'rgba(255,255,255,.075)'; g.fillRect(this.GUT, y, W - this.GUT, this.RH); }
      else if (RI[i].beat) { g.fillStyle = 'rgba(255,255,255,.035)'; g.fillRect(this.GUT, y, W - this.GUT, this.RH); }
    }
    if (prow >= this.top && prow < this.top + vis) { g.fillStyle = A.playing ? 'rgba(94,224,192,.2)' : 'rgba(94,224,192,.07)'; g.fillRect(this.GUT, ry(prow), W - this.GUT, this.RH); }
    g.fillStyle = 'rgba(120,170,255,.09)'; g.fillRect(this.GUT, ry(this.row), W - this.GUT, this.RH);
    const bk = this.block();
    if (bk) { const x0 = L[bk.c0].x, x1 = L[bk.c1].x + L[bk.c1].w; g.fillStyle = 'rgba(110,150,255,.2)'; g.fillRect(x0, ry(bk.r0), x1 - x0, (bk.r1 - bk.r0 + 1) * this.RH); }
    // the channels
    B.forEach((C, k) => {
      const X = L[k].x; if (X > W || X + C.w < this.GUT) return;
      const col = A.chipColor(C.ch.chip), dim = C.echo ? 0.5 : 1;
      g.globalAlpha = dim;
      for (let i = 0; i < vis; i++) {
        const r = this.top + i, y = ry(r) + this.RH / 2 + 0.5; if (r >= n || y > H + this.RH) break;
        const st = C.starts.get(r), en = C.ends.get(r), x0 = X + PAD;
        const txt = (s2, ch, color) => { g.fillStyle = color; g.fillText(s2, x0 + ch * cw, y); };
        // a note ringing through the row: a thin bar in its instrument's colour
        const sg = st ? st.g : this.playingRow(C, r);
        if (sg) { const I = P.insts[sg[0].i]; g.fillStyle = CSColor.rgba(I ? I.color : '#999', st ? .9 : .35); g.fillRect(X + 2, ry(r) + (st ? 2 : 0), 2, this.RH - (st ? 2 : 0)); }
        const mu = st && st.g.every(m => m.mu); if (mu) g.globalAlpha = dim * 0.38;   // [12-17] a muted note (M): faint, not played
        if (st) {
          const nn = st.g[0], I = P.insts[nn.i];
          txt(this.noteText(C.ch, nn.p), 0, st.crowd ? '#ff9a6b' : '#e8edf3');
          txt(hx(nn.i, 2), 4, I ? CSColor.shade(I.color, .25) : '#aab');
          const top = st.g.reduce((a, b) => (b.v > a.v ? b : a), nn), li = I ? CS.layerOf(I, top.v) : 0, nl = I ? I.layers.length : 1;
          txt(hx(top.v, 2), 7, I && nl > 1 ? CSColor.shade(I.color, -0.25 + 0.6 * li / (nl - 1)) : '#9fd59f');
        } else {
          if (en && en.cut) for (let q = 0; q < 3; q++) txt(en.cut[q], q, '#ff8f80');   // one by one: the font would join === into a ligature
          else txt('...', 0, '#343c48');
          txt('..', 4, '#343c48'); txt('..', 7, '#343c48');
        }
        const fx = (st ? st.fx.slice() : []); if (en && en.fx) fx.push(en.fx);
        for (let j = 0; j < C.nfx; j++) {
          const f = fx[j], at = 10 + 4 * j, pd = this.pend && this.pend.ci === k && this.pend.row === r && this.pend.k === j ? this.pend : null;
          if (pd) { txt(pd.type, at, '#ffb84d'); txt(pd.hi != null ? hx(pd.hi, 1) + '.' : '..', at + 1, '#ffd99a'); }
          else if (f) { txt(f[0], at, f[0] === 'S' || f[0] === 'G' ? '#7fd0ff' : '#ffb84d'); txt(hx(f[1], 2), at + 1, f[2] ? '#ff7a6b' : '#ffd99a'); }
          else txt('...', at, '#343c48');
        }
        if (mu) g.globalAlpha = dim;
      }
      g.globalAlpha = 1;
      g.fillStyle = 'rgba(255,255,255,.07)'; g.fillRect(X + C.w - 1, this.HDR, 1, H - this.HDR);
    });
    // linked patterns: a bar down the column's right edge over each place, its name on the first row
    for (const Lk of s.links || []) {
      const k = B.findIndex(C2 => C2.ch.id === Lk.ch && !C2.echo); if (k < 0) continue;
      const X = L[k].x + B[k].w - 4, col = (window.ROLL_LINKC || ['#ffd166'])[Lk.id % (window.ROLL_LINKC || [0]).length];
      Lk.at.forEach((a, j) => {
        const r0 = this.tr(a), r1 = this.tr(a + Lk.len) - 1, y0 = Math.max(this.HDR, ry(r0)), y1 = Math.min(H, ry(r1) + this.RH); if (y1 <= y0) return;
        g.fillStyle = CSColor.rgba(col, .75); g.fillRect(X, y0 + 1, 2.5, y1 - y0 - 2);
        if (r0 >= this.top) { g.font = '700 12px Outfit, system-ui'; g.fillStyle = col; g.textAlign = 'right'; g.fillText(CS.links.name(Lk) + (j + 1), X - 2, ry(r0) + this.RH / 2 + 0.5); g.textAlign = 'left'; g.font = this.font; }
      });
    }
    // the cursor
    const C = B[this.ci];
    if (C && this.row >= this.top && this.row < this.top + vis) {
      const [ch, w] = this.colX(C, this.col), x = L[this.ci].x + PAD + ch * cw - 1;
      g.strokeStyle = '#5ee0c0'; g.lineWidth = 1.2; g.strokeRect(Math.round(x) + .5, ry(this.row) + .5, Math.round(w * cw + 2), this.RH - 1);
      g.fillStyle = 'rgba(94,224,192,.16)'; g.fillRect(x, ry(this.row), w * cw + 2, this.RH);
    }
    // the header: channel names
    g.fillStyle = '#0a0d12'; g.fillRect(0, 0, W, this.HDR); g.fillStyle = 'rgba(255,255,255,.1)'; g.fillRect(0, this.HDR - 1, W, 1);
    g.font = '700 14px Outfit, "Zen Kaku Gothic New", system-ui';
    B.forEach((C2, k) => {
      const X = L[k].x; if (X > W || X + C2.w < this.GUT) return; const on = k === this.ci, col = A.chipColor(C2.ch.chip);
      if (on) { g.fillStyle = 'rgba(255,255,255,.06)'; g.fillRect(X, 0, C2.w, this.HDR - 1); }
      g.fillStyle = col; g.fillRect(X + 4, 6, 3, this.HDR - 12);
      g.fillStyle = on ? '#fff' : '#aeb8c6'; g.fillText(fitText(g, CS.trackName(A.song(), C2.ch) + (C2.echo ? '  ECHO' : ''), C2.w - 16), X + 12, this.HDR / 2);
      const muted = this.S.solo.size ? !this.S.solo.has(C2.ch.id) : this.S.mute.has(C2.ch.id);
      if (muted) { g.fillStyle = 'rgba(13,17,23,.55)'; g.fillRect(X, this.HDR, C2.w, H - this.HDR); }
    });
    // the row numbers: the bar at its first row, else the row inside the bar (hex, as trackers count)
    g.fillStyle = '#0a0d12'; g.fillRect(0, 0, this.GUT, H); g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(this.GUT - 1, 0, 1, H);
    g.font = this.font; const lr = s.loop >= 0 ? this.tr(s.loop) : -1;
    for (let i = 0; i < vis; i++) {
      const r = this.top + i, y = ry(r) + this.RH / 2 + .5; if (r >= n + 8 || y > H + this.RH) break;
      const ri = RI[i] || this.rowInfo(r), first = ri.first;
      g.fillStyle = r >= n ? '#2a313b' : r === this.row ? '#5ee0c0' : first ? '#e8edf3' : ri.beat ? '#a7b1bf' : '#5d6878';
      g.fillText(first ? String(ri.bar).padStart(3, ' ') : '  ' + hx(ri.idx, 2).slice(-2), 4, y);
      if (r === lr) { g.fillStyle = '#5ee0c0'; g.fillRect(this.GUT - 4, ry(r) + 2, 2, this.RH - 4); }
    }
    g.fillStyle = '#6f7b8c'; g.font = '600 12px Outfit, system-ui'; g.fillText(this.rlen(this.top) + 'f', 6, this.HDR / 2);
  }
  playingRow(C, r) { return this.playing(C, this.rt(r)); }
  noteText(ch, p) { if (ch.kind === 'noise') return hx(15 - (p & 15), 1) + '-#'; if (ch.kind === 'opllr') return ['H.H', 'CYM', 'TOM', 'S.D', 'B.D'][p] || '???'; if (ch.kind === 'opnar') return ['H.H', 'TOP', 'TOM', 'RIM', 'S.D', 'B.D'][p] || '???'; if (ch.kind === 'dpcm') return 'S' + hx(p, 2); return NOTE[((p % 12) + 12) % 12] + Math.max(0, Math.floor(p / 12) - 1); }
  block() { const b = this.blk; if (!b) return null; return { r0: Math.min(b.r0, b.r1), r1: Math.max(b.r0, b.r1), c0: Math.min(b.c0, b.c1), c1: Math.max(b.c0, b.c1) }; }
  /* ---------- editing ---------- */
  C() { return (this.B || this.build())[this.ci]; }
  locked() { const C = this.C(); if (C && C.echo) { this.app.toast(T('echoLocked'), 2600); return true; } return false; }
  edit(fn) { this.app.S.sel.clear(); this.app.editNotes(fn); this.app.syncLen(); this.B = null; }
  move(dr, dc) {
    this.pend = null;
    if (dr) this.row = Math.max(0, Math.min(this.nRows() - 1, this.row + dr));
    if (dc) {
      const B = this.B || this.build(); let col = this.col + dc, ci = this.ci;
      if (col < 0) { if (ci > 0) { ci--; col = this.nCols(B[ci]) - 1; } else col = 0; }
      else if (col >= this.nCols(B[ci])) { if (ci < B.length - 1) { ci++; col = 0; } else col = this.nCols(B[ci]) - 1; }
      this.col = col; this.goCh(ci);
    }
    this.scrollTo(); this.app.roll.dirty = true;
  }
  goCh(ci) {
    const B = this.chans(); ci = Math.max(0, Math.min(B.length - 1, ci)); if (ci === this.ci && B[ci].id === this.S.ch) return;
    this.ci = ci; const A = this.app; A.S.ch = B[ci].id; A.S.sel.clear(); A.pickUsedInst(); A.refreshTracks(); A.panel.refresh();
  }
  advance() { this.row = Math.min(this.nRows() - 1, this.row + this.step); this.scrollTo(); }
  // a note at the cursor: on a row with a note its pitch changes; else a new note that rings until the next one (or the
  // cut of the note it interrupts)
  putNote(p, vel, chord, quiet) {
    if (this.locked()) return; const A = this.app, r = this.row, t0 = this.rt(r), C = this.C(), s = A.song();
    const st = C.starts.get(r);
    A.ensureInst();
    this.edit(() => {
      const tr = A.track();
      if (st && !chord) {
        const dp = p - st.g[0].p; for (const m of st.g) { m.p = this.clampP(C.ch, m.p + dp); m.i = A.S.inst; }
        return;
      }
      if (st && chord) { const n = st.g[0]; if (st.g.some(m => m.p === p)) return; tr.notes.push(Object.assign(CS.clone(n), { p: this.clampP(C.ch, p) })); return; }
      const prev = this.playing(C, t0), next = C.gs.find(g => g[0].t > t0);
      let end = next ? next[0].t : Math.max(t0 + this.rlen(r), s.len);
      if (prev) { const pe = prev[0].t + prev.reduce((a, b) => Math.max(a, b.d), 0); if (pe < end) end = pe; }
      tr.notes.push({ t: t0, d: Math.max(1, end - t0), p: this.clampP(C.ch, p), v: vel != null ? vel : A.S.vel, i: A.S.inst });
    });
    if (quiet) return; A.preview(this.clampP(C.ch, p), true, vel); clearTimeout(this.pvT); this.pvT = setTimeout(() => A.preview(null), 260);
  }
  clampP(ch, p) { if (ch.kind === 'noise') return Math.max(0, Math.min(15, p)); if (CS.isDrumK(ch.kind)) return Math.max(0, Math.min(CS.drumN(ch.kind) - 1, p)); if (ch.kind === 'dpcm') return Math.max(0, Math.min(Math.max(0, CS.smpOf(this.app.proj(), ch).length - 1), p)); return Math.max(0, Math.min(127, p)); }
  keyPitch(code) {
    const k = PIANO[code]; if (k == null) return null; const ch = this.C().ch;
    if (ch.kind === 'noise') return 15 - ((k + this.oct * 12) & 15);
    if (ch.kind === 'dpcm') return k;
    if (CS.isDrumK(ch.kind)) return CS.gmDrum(ch.kind, 36 + k);
    return (this.oct + 1) * 12 + k;
  }
  // a cut (---) at the cursor: the note sounding there stops at this row
  cut() {
    if (this.locked()) return; const r = this.row, t0 = this.rt(r), C = this.C();
    const st = C.starts.get(r), pl = this.playing(C, t0 - 1);
    this.edit(() => {
      const tr = this.app.track(); if (st) { const del = new Set(st.g); tr.notes = tr.notes.filter(m => !del.has(m)); }
      if (pl) for (const m of pl) { m.d = Math.max(1, t0 - m.t); if (C.ch.kind === 'dpcm') m.fx = Object.assign(m.fx || {}, { dcut: 1 }); }
    });
  }
  // Delete: the note on the row goes (the one before rings on, as in a tracker); on a cut, the cut goes
  clearCell() {
    if (this.locked()) return; const r = this.row, C = this.C(), s = this.app.song(), col = this.col;
    const st = C.starts.get(r), en = C.ends.get(r);
    if (col >= 5) { this.clearFx(); return; }
    if (col !== 0) return;
    this.edit(() => {
      const tr = this.app.track();
      if (st) {
        const k = st.k, prev = k > 0 ? C.gs[k - 1] : null, d = st.d, del = new Set(st.g);
        tr.notes = tr.notes.filter(m => !del.has(m));
        if (prev) { const pe = prev[0].t + prev.reduce((a, b) => Math.max(a, b.d), 0); if (pe >= st.g[0].t) for (const m of prev) m.d = st.g[0].t + d - m.t; }
      } else if (en && en.cut) {
        const k = en.e.k, next = k + 1 < C.gs.length ? C.gs[k + 1][0].t : s.len;
        for (const m of en.e.g) { m.d = Math.max(1, next - m.t); if (m.fx) { delete m.fx.dcut; if (!Object.keys(m.fx).length) delete m.fx; } }
      }
    });
  }
  // the effect columns: what the slot under the cursor holds
  slot() { const C = this.C(), st = C.starts.get(this.row), en = C.ends.get(this.row), k = Math.floor((this.col - 5) / 3); const fx = st ? st.fx.slice() : []; if (en && en.fx) fx.push(en.fx); return { C, st, en, k, f: fx[k] || null, fx }; }
  clearFx() { const { f } = this.slot(); if (!f) return; this.setFx(f[0], null); }
  // sets (or, with v null, clears) an effect on the row's note
  setFx(type, v) {
    if (this.locked()) return false; const A = this.app, r = this.row, t0 = this.rt(r), G = this.rlen(r), C = this.C(), s = A.song(), st = C.starts.get(r);
    if (type === 'S') {
      const en = C.ends.get(r);
      const pl = st && v != null ? st.g : this.playing(C, t0) || (en && en.fx ? en.e.g : null) || (st ? st.g : null);
      if (!pl) { A.toast(T('trkNoNote'), 2000); return false; }
      this.edit(() => {
        const k = C.gs.indexOf(pl), next = k + 1 < C.gs.length ? C.gs[k + 1][0].t : s.len;
        if (v == null) { for (const m of pl) m.d = Math.max(1, next - m.t); return; }
        const end = pl === (st && st.g) ? pl[0].t + Math.max(1, v) : t0 + Math.min(G - 1, v);
        for (const m of pl) m.d = Math.max(1, end - m.t);
      });
      return true;
    }
    if (!st) { A.toast(T('trkNoNote'), 2000); return false; }
    if (FX_FIELD[type] && !CS.fxFits(FX_FIELD[type], C.ch.kind, C.ch.id)) { A.toast(T('trkFxNo', { e: type }), 2200); return false; }
    const g = st.g, n = g[0];
    this.edit(() => {
      const tr = A.track(), fx = n.fx || (n.fx = {});
      if (type === 'G') { const t = t0 + (v == null ? 0 : Math.min(G - 1, v)), dt = t - n.t; for (const m of g) { m.t = t; m.d = Math.max(1, m.d - dt); } }
      else if (type === '0') {
        const del = new Set(g.slice(1)); tr.notes = tr.notes.filter(m => !del.has(m));
        const base = CS.clone(n); if (base.fx && !Object.keys(base.fx).length) delete base.fx;
        if (v) for (const o of [v >> 4, v & 15]) if (o) { const p = this.clampP(C.ch, n.p + o); if (!tr.notes.some(m => m.t === n.t && m.p === p)) tr.notes.push(Object.assign(CS.clone(base), { p })); }
      } else if (type === '3') { delete fx.port; delete fx.slur; if (v === 255) fx.slur = true; else if (v) fx.port = v; }
      else if (type === '4') { delete fx.vd; delete fx.vs; if (v && (v & 15)) { fx.vd = v & 15; fx.vs = v >> 4; } }
      else if (type === 'V') { delete fx.duty; if (v != null) fx.duty = Math.min(7, v); }
      else if (type === 'A') { delete fx.vsl; if (v) { const d = (v >> 4) - (v & 15); if (d) fx.vsl = d; } }
      else if (type === 'P') { delete fx.fine; if (v != null && v !== 0x80) fx.fine = v - 0x80; }
      else if (type === 'Q' || type === 'R') { delete fx.ns; delete fx.nss; if (v && (v & 15)) { fx.ns = (type === 'Q' ? 1 : -1) * (v & 15); fx.nss = (v >> 4) * 2 + 1; } }
      else if (type === 'H' || type === 'I') { delete fx.sw; if (v != null) fx.sw = (type === 'H' ? 0x88 : 0x80) | (v & 0x77); }
      else if (type === 'Y') { delete fx.doff; if (v) fx.doff = v & 0x3F; }
      else if (type === 'Z') { delete fx.dz; if (v != null) fx.dz = v & 0x7F; }
      else if (type === 'X') { delete fx.rtg; if (v) fx.rtg = v; }
      else if (type === '8') { delete fx.pan; if (v != null) { const l = v >> 4, r = v & 15; fx.pan = l && !r ? -100 : r && !l ? 100 : 0; } }
      if (!Object.keys(fx).length) delete n.fx;
      if (type !== '0' && type !== 'G') for (const m of g.slice(1)) { if (n.fx) m.fx = CS.clone(n.fx); else delete m.fx; }
    });
    return true;
  }
  hexIn(v) {
    if (this.locked()) return; const A = this.app, C = this.C(), st = C.starts.get(this.row), col = this.col;
    if (col === 1 || col === 2) {
      if (!st) return; const n = st.g[0], P = A.proj(), kind = C.ch.kind; let i = n.i; i = col === 1 ? (v << 4) | (i & 15) : (i & 0xF0) | v;
      // the high digit first: keep the low one when that instrument fits the channel, else the first that fits there
      if (col === 1 && !CS.instFits(P.insts[i], kind)) { for (let j = v << 4; j < (v << 4) + 16; j++) if (CS.instFits(P.insts[j], kind)) { i = j; break; } }
      if (!P.insts[i]) { A.toast(T('trkNoInst', { n: hx(i, 2) }), 1800); return; }
      if (kind !== 'dpcm' && !CS.instFits(P.insts[i], kind)) { A.toast(T('instNotFor', { n: hx(i, 2), k: CS.famName(P.insts[i].kind) }), 2200); return; }
      this.edit(() => { for (const m of st.g) m.i = i; }); A.S.inst = i; A.S.layer = 0; A.panel.refresh(['list', 'ed']); this.advance(); return;
    }
    if (col === 3 || col === 4) {
      if (!st) return; const top = st.g.reduce((a, b) => (b.v > a.v ? b : a), st.g[0]); let x = top.v; x = Math.min(127, col === 3 ? (Math.min(7, v) << 4) | (x & 15) : (x & 0xF0) | v);
      this.edit(() => { for (const m of st.g) m.v = x; }); this.advance(); return;
    }
    if (col >= 5) {
      const j = (col - 5) % 3; const { f, k } = this.slot();
      if (this.pend) {
        const pd = this.pend; if (pd.hi == null) { pd.hi = v; this.col = 5 + 3 * k + 2; return; }
        const val = (pd.hi << 4) | v; this.pend = null; if (this.setFx(pd.type, val)) { this.col = 5 + 3 * k; this.advance(); } return;
      }
      if (j === 0 || !f) return;
      const val = j === 1 ? (v << 4) | (f[1] & 15) : (f[1] & 0xF0) | v;
      if (this.setFx(f[0], val)) this.advance();
    }
  }
  fxType(type) {
    const { f, k, st } = this.slot();
    if (type !== 'S' && !st) { this.app.toast(T('trkNoNote'), 2000); return; }
    if (FX_FIELD[type] && !CS.fxFits(FX_FIELD[type], this.C().ch.kind, this.C().ch.id)) { this.app.toast(T('trkFxNo', { e: type }), 2200); return; }
    if (f && f[0] !== type) this.setFx(f[0], null);
    this.pend = { ci: this.ci, row: this.row, k, type, hi: null }; this.col = 5 + 3 * k + 1; this.app.roll.dirty = true;
  }
  // Insert pushes the channel's notes from the row down one row; Backspace pulls them up (the row above goes)
  shiftRows(dir) {
    if (this.locked()) return; const t0 = this.rt(this.row);
    // the notes move by a row in 16ths, so with a tempo change or groove they keep their place in the beat
    const mv = (m, k) => { const t = this.shiftT(m.t, k), e = this.shiftT(m.t + m.d, k); m.t = t; m.d = Math.max(1, e - t); };
    this.edit(() => {
      const tr = this.app.track();
      if (dir > 0) { const add = this.shiftT(t0, 1) - t0; for (const m of tr.notes) if (m.t >= t0) mv(m, 1); else if (m.t + m.d > t0) m.d += add; }
      else { if (this.row < 1) return; const a = this.rt(this.row - 1); tr.notes = tr.notes.filter(m => !(m.t >= a && m.t < t0)); for (const m of tr.notes) if (m.t >= t0) mv(m, -1); else if (m.t + m.d > a) m.d = Math.max(1, m.d - (t0 - a)); }
    });
    if (dir < 0 && this.row > 0) this.row--;
  }
  /* ---------- block copy and paste ---------- */
  blockNotes(bk, del) {
    const A = this.app, s = A.song(), B = this.B || this.build(), out = [], g0 = this.rgs(), tm = this.tm();
    for (let c = bk.c0; c <= bk.c1; c++) {
      const C = B[c]; if (!C) continue; const tA = this.rt(bk.r0), tB = this.rt(bk.r1 + 1);
      const tr = s.tracks[C.ch.id]; const N = C.echo || !tr ? [] : tr.notes.filter(m => m.t >= tA && m.t < tB);
      out.push(N.map(m => Object.assign(CS.clone(m), { t: g0 ? tm.step(m.t) - bk.r0 * g0 : m.t - tA })));   // t: 16ths into the block (frames with the frame grid)
      if (del && N.length && !C.echo) { const D = new Set(N); tr.notes = tr.notes.filter(m => !D.has(m)); }
    }
    return out;
  }
  copy(cut) {
    const bk = this.block() || { r0: this.row, r1: this.row, c0: this.ci, c1: this.ci };
    if (cut) { let got; this.edit(() => { got = this.blockNotes(bk, true); }); this.clip = { rows: bk.r1 - bk.r0 + 1, chans: got }; }
    else this.clip = { rows: bk.r1 - bk.r0 + 1, chans: this.blockNotes(bk, false) };
    this.app.toast(T('trkCopied', { r: this.clip.rows, c: this.clip.chans.length }), 1400);
  }
  paste() {
    if (!this.clip) return; const A = this.app, s = A.song(), B = this.B || this.build(), t0 = this.rt(this.row), tB = this.rt(this.row + this.clip.rows), g0 = this.rgs(), tm = this.tm();
    this.edit(() => {
      this.clip.chans.forEach((N, k) => {
        const C = B[this.ci + k]; if (!C || C.echo) return; const tr = s.tracks[C.ch.id] || (s.tracks[C.ch.id] = { notes: [] });
        tr.notes = tr.notes.filter(m => !(m.t >= t0 && m.t < tB));
        for (const m of N) tr.notes.push(Object.assign(CS.clone(m), { t: g0 ? tm.at(this.row * g0 + m.t) : m.t + t0, p: this.clampP(C.ch, m.p) }));
      });
    });
  }
  /* ---------- keys and the mouse ---------- */
  key(e) {
    const mod = e.ctrlKey || e.metaKey, code = e.code, A = this.app;
    const nav = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1], PageUp: [-16, 0], PageDown: [16, 0] }[e.key];
    if (nav && !mod && !e.altKey) {
      e.preventDefault();
      if (e.shiftKey && nav[0]) { if (!this.blk) this.blk = { r0: this.row, c0: this.ci, r1: this.row, c1: this.ci }; this.move(nav[0], 0); this.blk.r1 = this.row; this.blk.c1 = this.ci; return true; }
      if (e.shiftKey && nav[1]) { if (!this.blk) this.blk = { r0: this.row, c0: this.ci, r1: this.row, c1: this.ci }; this.goCh(this.ci + nav[1]); this.blk.c1 = this.ci; this.scrollTo(); this.app.roll.dirty = true; return true; }
      this.blk = null; this.move(nav[0], nav[1]); return true;
    }
    if (e.key === 'Tab') { e.preventDefault(); this.pend = null; this.blk = null; this.goCh(this.ci + (e.shiftKey ? -1 : 1)); this.col = 0; this.scrollTo(); A.roll.dirty = true; return true; }
    if (e.key === 'Home' && !mod) { e.preventDefault(); this.row = 0; this.scrollTo(); A.roll.dirty = true; return true; }
    if (e.key === 'End' && !mod) { e.preventDefault(); this.row = this.nRows() - 1; this.scrollTo(); A.roll.dirty = true; return true; }
    if (e.key === 'Escape') { if (this.pend || this.blk) { this.pend = null; this.blk = null; A.roll.dirty = true; return true; } return false; }
    if (mod && !e.shiftKey) {
      const k = e.key.toLowerCase();
      if (k === 'c' || k === 'x') { e.preventDefault(); if (k === 'x' && !A.recArmed) { A.toast(T('recToEdit'), 2600); return true; } this.copy(k === 'x'); return true; }
      if (k === 'v') { e.preventDefault(); if (!A.recArmed) { A.toast(T('recToEdit'), 2600); return true; } this.paste(); return true; }
      if (k === 'a') { e.preventDefault(); this.blk = { r0: 0, r1: this.nRows() - 1, c0: this.ci, c1: this.ci }; A.roll.dirty = true; return true; }
      return false;
    }
    if (mod || e.altKey) return false;
    if (e.code === 'Space') return false;
    // REC off: the piano keys only sound, nothing is typed into the pattern
    if (!A.recArmed) {
      const p = this.col === 0 ? this.keyPitch(code) : null;
      if (p != null) { e.preventDefault(); if (!e.repeat) { this.prevCode = code; A.preview(p, true, A.S.vel); } return true; }
      const typing = e.key === 'Delete' || e.key === 'Insert' || e.key === 'Backspace' || (this.col === 0 && (code === 'Digit1' || code === 'Backquote' || code === 'Minus' || code === 'Equal')) || (this.col > 0 && (HEXK[code] != null || FX_KEY[code]));
      if (typing) { e.preventDefault(); if (!this.toldRec) { this.toldRec = true; A.toast(T('recToEdit'), 2600); } return true; }
    }
    if (e.key === 'Delete' || (e.key === 'Backspace' && this.blk)) {
      e.preventDefault(); this.pend = null;
      if (this.blk) { const bk = this.block(); this.edit(() => { this.blockNotes(bk, true); }); this.blk = null; return true; }
      this.clearCell(); this.advance(); return true;
    }
    if (e.key === 'Insert') { e.preventDefault(); this.shiftRows(1); return true; }
    if (e.key === 'Backspace') { e.preventDefault(); this.shiftRows(-1); return true; }
    if (code === 'NumpadDivide' || code === 'BracketLeft') { e.preventDefault(); this.oct = Math.max(0, this.oct - 1); this.keep(); A.trkUI(); return true; }
    if (code === 'NumpadMultiply' || code === 'BracketRight') { e.preventDefault(); this.oct = Math.min(7, this.oct + 1); this.keep(); A.trkUI(); return true; }
    if (this.col === 0) {
      if (code === 'Digit1' || code === 'Backquote' || code === 'Minus') { e.preventDefault(); this.cut(); this.advance(); return true; }
      if (code === 'Equal') { e.preventDefault(); this.cut(); this.advance(); return true; }
      const p = this.keyPitch(code);
      if (p != null) { e.preventDefault(); if (!e.repeat) { this.putNote(p); this.advance(); } return true; }
      return false;
    }
    if (this.col >= 5 && (this.col - 5) % 3 === 0 && !this.pend && FX_KEY[code]) { e.preventDefault(); this.fxType(FX_KEY[code]); return true; }
    if (HEXK[code] != null) { e.preventDefault(); this.hexIn(HEXK[code]); A.roll.dirty = true; return true; }
    return false;
  }
  // a key on the MIDI keyboard writes at the cursor (keys held together write a chord), then the cursor steps on
  midiOn(p, vel, mates) {
    if (this.app.S.view !== 'tracker' || this.col !== 0) return false;
    if (mates) { const keep = this.row; this.row = mates.row; this.putNote(p, vel, true, true); this.row = keep; return true; }
    this.putNote(p, vel, false, true); const at = this.row; this.advance(); return { row: at };
  }
  hit(e) {
    const x = e.offsetX, y = e.offsetY, B = this.B || this.build(), L = this.layout(B);
    const row = Math.floor((y - this.HDR) / this.RH) + this.top;
    const ci = L.findIndex(c => x >= c.x && x < c.x + c.w); if (ci < 0) return null;
    const ch = (x - L[ci].x - PAD) / this.cw; let col = 0;
    if (ch >= 3.5 && ch < 6.5) col = ch < 5 ? 1 : 2; else if (ch >= 6.5 && ch < 9.5) col = ch < 8 ? 3 : 4;
    else if (ch >= 9.5) { const k = Math.min(B[ci].nfx - 1, Math.floor((ch - 9.5) / 4)), j = Math.max(0, Math.min(2, Math.floor(ch - 10 - 4 * k))); col = 5 + 3 * k + j; }
    return { row: Math.max(0, Math.min(this.nRows() - 1, row)), ci, col, hdr: y < this.HDR };
  }
  bind() {
    const cv = this.cv;
    cv.addEventListener('contextmenu', e => e.preventDefault());
    cv.addEventListener('pointerdown', e => {
      const h = this.hit(e); if (!h) return; this.pend = null;
      if (h.hdr) { this.goCh(h.ci); this.col = 0; this.app.roll.dirty = true; return; }
      if (e.shiftKey) { if (!this.blk) this.blk = { r0: this.row, c0: this.ci, r1: this.row, c1: this.ci }; this.blk.r1 = h.row; this.blk.c1 = h.ci; }
      else { this.blk = null; this.drag = { r0: h.row, c0: h.ci }; cv.setPointerCapture(e.pointerId); }
      this.row = h.row; this.col = h.col; this.goCh(h.ci); this.app.roll.dirty = true;
    });
    cv.addEventListener('pointermove', e => {
      if (!this.drag) return; const h = this.hit(e); if (!h) return;
      if (h.row !== this.drag.r0 || h.ci !== this.drag.c0) { this.blk = { r0: this.drag.r0, c0: this.drag.c0, r1: h.row, c1: h.ci }; this.app.roll.dirty = true; }
    });
    const up = () => { this.drag = null; }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    cv.addEventListener('dblclick', e => { const h = this.hit(e); if (h && !h.hdr) { this.app.seek(this.rt(h.row)); } });
    cv.addEventListener('wheel', e => {
      e.preventDefault();
      if (e.shiftKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) this.left = Math.max(0, this.left + (e.deltaX || e.deltaY));
      else this.top = Math.max(0, Math.min(Math.max(0, this.nRows() + 8 - this.visRows()), this.top + Math.sign(e.deltaY) * Math.max(1, Math.round(Math.abs(e.deltaY) / 30))));
      this.app.roll.dirty = true;
    }, { passive: false });
  }
}
window.StudioTracker = Tracker;
})();
