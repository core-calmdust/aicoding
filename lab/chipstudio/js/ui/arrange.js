/* BIT8YTE — the arrangement (the canvas above the editor): every channel a row, the song's bars across. Each bar that
   holds notes shows them small; linked places (CS.links) are framed in their link's colour; the band is what the
   editor below shows. Blocks of channels × bars are picked with a drag (Shift: grow it) and then copied, cut, pasted
   (also as linked copies), duplicated, moved (drag; Ctrl / Alt: a copy) or cleared, and bars put in or taken out of
   the whole song; the edits themselves are CS.arr (js/core/arrange.js), through the App (undo). A click picks the
   channel and brings its bar into the editor; the ruler moves the play position. Folded (the toolbar button) it is a
   thin overview of the song. */
(function () {
'use strict';
const HEAD = 70, RULER = 18;
const LINKC = ['#ffd166', '#7ad7ff', '#ff9ad5', '#9be37a', '#c3a6ff', '#ffab76'];
const rgba = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };
function fitText(g, t, w) { t = String(t || ''); if (g.measureText(t).width <= w) return t; while (t.length > 1 && g.measureText(t + '…').width > w) t = t.slice(0, -1); return t + '…'; }

class Arrange {
  constructor(app, cv) {
    this.app = app; this.cv = cv; this.g = cv.getContext('2d');
    this.fit = true; this.zx = 1; this.sx = 0; this.sy = 0; this.sel = null; this.drag = null;
    this.bind();
    new ResizeObserver(() => this.resize()).observe(cv.parentElement);
    this.resize();
  }
  get S() { return this.app.S; }
  get mini() { return this.cv.parentElement.classList.contains('mini') || this.cv._h < 56; }
  renew() { const n = this.cv.cloneNode(false); this.cv.replaceWith(n); this.cv = n; this.g = n.getContext('2d'); this.bind(); this.resize(); }
  resize() {
    const c = this.cv, d = devicePixelRatio || 1, r = c.parentElement.getBoundingClientRect();
    const w = Math.max(10, Math.floor(r.width)), h = Math.max(10, Math.floor(r.height));
    if (!(c._w === w && c._h === h && c.width === Math.round(w * d) && c.height === Math.round(h * d))) { c.style.width = w + 'px'; c.style.height = h + 'px'; c.width = Math.round(w * d); c.height = Math.round(h * d); c._w = w; c._h = h; }
    try { this.draw(); } catch (e) { console.error('BIT8YTE arrange:', e); }
  }
  /* ---------- geometry ---------- */
  rows() { return this.app.channels(); }
  top() { return this.mini ? 0 : RULER; }
  rh() { const n = Math.max(1, this.rows().length), av = this.cv._h - this.top() - 1; return this.mini ? av / n : Math.max(12, Math.min(30, av / n)); }
  over() { return Math.max(0, this.rows().length * this.rh() - (this.cv._h - this.top() - 1)); }
  barF() { const s = this.app.song(), tm = this.app.tm(); return tm.at(s.bar) - tm.at(0); }
  // the frames shown when the whole song fits (one bar more: room to paste after the end)
  span() { const s = this.app.song(); return Math.max(1, s.len) + (this.mini ? 0 : this.barF()); }
  fitZ() { return (this.cv._w - HEAD - 6) / this.span(); }
  clamp() {
    if (this.fit || !(this.zx > 0) || !isFinite(this.zx)) { this.zx = this.fitZ(); this.sx = 0; this.fit = true; }
    const z0 = this.fitZ(); if (this.zx <= z0 * 1.0001) { this.zx = z0; this.fit = true; }
    this.zx = Math.min(this.zx, 4);
    const vis = (this.cv._w - HEAD) / this.zx, lim = this.span() + this.barF() * 16;
    this.sx = Math.max(0, Math.min(Math.max(0, lim - vis), this.sx || 0));
    this.sy = Math.max(0, Math.min(this.over(), this.sy || 0));
  }
  tx(t) { return HEAD + (t - this.sx) * this.zx; }
  xt(x) { return (x - HEAD) / this.zx + this.sx; }
  barAt(b) { return this.app.tm().at(b * this.app.song().bar); }
  barOf(t) { return Math.max(0, Math.floor(this.app.tm().step(Math.max(0, t)) / this.app.song().bar + 1e-9)); }
  nBars() { const s = this.app.song(); return Math.max(1, Math.ceil(this.app.tm().step(s.len) / s.bar - 1e-9)); }
  ry(r) { return this.top() + r * this.rh() - this.sy; }
  yr(y) { return Math.floor((y - this.top() + this.sy) / this.rh()); }
  cell(x, y) { const n = this.rows().length; return { r: Math.max(0, Math.min(n - 1, this.yr(y))), b: this.barOf(this.xt(Math.max(HEAD, x))) }; }
  inSel(r, b) { const q = this.sel; return !!q && r >= q.r0 && r <= q.r1 && b >= q.b0 && b < q.b1; }
  // the selection, clipped to the rows there are now (the chips on and off change them)
  block() {
    const q = this.sel, R = this.rows(); if (!q) return null;
    const r0 = Math.max(0, Math.min(R.length - 1, q.r0)), r1 = Math.max(r0, Math.min(R.length - 1, q.r1));
    return { r0, r1, b0: q.b0, b1: Math.max(q.b0 + 1, q.b1), ids: R.slice(r0, r1 + 1).map(c => c.id), a: this.barAt(q.b0), e: this.barAt(Math.max(q.b0 + 1, q.b1)) };
  }
  setSel(q) { this.sel = q; this.app.roll.dirty = true; }
  /* ---------- drawing ---------- */
  draw() {
    const g = this.g, c = this.cv, d = devicePixelRatio || 1, W = c._w, H = c._h; g.setTransform(d, 0, 0, d, 0, 0);
    this.clamp();
    const A = this.app, S = this.S, song = A.song(), tm = A.tm(), R = this.rows(), rh = this.rh(), top = this.top(), mini = this.mini;
    g.fillStyle = '#0a0d12'; g.fillRect(0, 0, W, H);
    const tA = this.xt(HEAD), tB = this.xt(W), bA = this.barOf(tA), bB = this.barOf(tB) + 1, nb = this.nBars();
    g.save(); g.beginPath(); g.rect(HEAD, top, W - HEAD, H - top); g.clip();
    // past the end: darker
    const xe = this.tx(song.len); if (xe < W) { g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(Math.max(HEAD, xe), top, W - Math.max(HEAD, xe), H - top); }
    // rows: the current channel lit, every other one a shade apart
    R.forEach((ch, k) => {
      const y = this.ry(k); if (y > H || y + rh < top) return;
      if (ch.id === S.ch) { g.fillStyle = 'rgba(255,255,255,.055)'; g.fillRect(HEAD, y, W - HEAD, rh); }
      else if (k % 2) { g.fillStyle = 'rgba(255,255,255,.018)'; g.fillRect(HEAD, y, W - HEAD, rh); }
    });
    // bar lines (each 4th brighter); skipped when bars get too thin
    const pxBar = this.barF() * this.zx, every = pxBar >= 5 ? 1 : pxBar * 4 >= 5 ? 4 : 16;
    for (let b = bA; b <= bB; b++) {
      if (b % every) continue; const x = Math.round(this.tx(this.barAt(b))) + .5; if (x < HEAD) continue;
      g.fillStyle = b % 4 === 0 ? 'rgba(255,255,255,.12)' : 'rgba(255,255,255,.05)'; g.fillRect(x - .5, top, 1, H - top);
    }
    // the notes, each bar that holds some a lit cell; an echo channel plays what it echoes (faint)
    for (let k = 0; k < R.length; k++) {
      const ch = R[k], y = this.ry(k); if (y > H || y + rh < top) continue;
      const tr = song.tracks[ch.id] || { notes: [] }, echo = !!(tr.echo && tr.echo.src), N = echo ? CS.trackNotes(song, ch.id) : tr.notes;
      if (!N.length) continue;
      const col = A.chipColor(ch.chip), muted = S.solo.size ? !S.solo.has(ch.id) : S.mute.has(ch.id);
      let lo = 127, hi = 0; for (const n of N) { if (n.p < lo) lo = n.p; if (n.p > hi) hi = n.p; }
      const span = Math.max(1, hi - lo), ih = rh - (mini ? 1 : 5), nh = Math.max(1, Math.min(3, ih / (span + 1) * 1.6));
      if (!mini && pxBar >= 5) {
        let last = -1; g.fillStyle = rgba(col, muted ? .04 : .09);
        for (const n of N) { if (n.t + n.d < tA || n.t > tB) continue; const b = this.barOf(n.t); if (b === last) continue; last = b; const x0 = this.tx(this.barAt(b)), x1 = this.tx(this.barAt(b + 1)); g.fillRect(x0 + 1, y + 1, x1 - x0 - 1, rh - 2); }
      }
      g.fillStyle = rgba(col, (echo ? .45 : .9) * (muted ? .4 : 1));
      for (const n of N) {
        if (n.t > tB) break; if (n.t + n.d < tA) continue;
        const x = this.tx(n.t), py = mini ? y + rh * 0.2 : y + (mini ? 0 : 2.5) + (hi - n.p) / span * (ih - nh);
        g.fillRect(x, mini ? py : py, Math.max(1, n.d * this.zx - (pxBar > 40 ? .5 : 0)), mini ? Math.max(1, rh * 0.6) : nh);
      }
    }
    // linked places: a frame in the link's colour, its letter at the top left
    if (!mini) {
      g.font = '700 9.5px Outfit, system-ui'; g.textBaseline = 'top';
      for (const L of song.links || []) {
        const k = R.findIndex(c => c.id === L.ch); if (k < 0) continue; const y = this.ry(k), col = LINKC[L.id % LINKC.length];
        for (const a of L.at) {
          const x0 = this.tx(a), x1 = this.tx(a + L.len); if (x1 < HEAD || x0 > W) continue;
          g.strokeStyle = rgba(col, .8); g.lineWidth = 1; g.strokeRect(Math.round(x0) + 1.5, Math.round(y) + 1.5, Math.max(2, x1 - x0 - 3), rh - 3);
          if (x1 - x0 > 14 && rh >= 14) { g.fillStyle = col; g.fillText(CS.links.name(L), x0 + 4, y + 2.5); }
        }
      }
    }
    // what the editor shows
    const TK = S.view === 'tracker' && A.trk, RL = A.roll;
    if (S.view !== 'mixer') {
      const v0 = TK ? TK.rt(TK.top) : RL.sx, v1 = TK ? TK.rt(TK.top + TK.visRows()) : RL.xt(RL.cv._w);
      const x0 = this.tx(Math.max(0, v0)), x1 = this.tx(v1), k = R.findIndex(c => c.id === S.ch);
      g.fillStyle = 'rgba(255,255,255,.045)'; g.fillRect(x0, top, Math.max(2, x1 - x0), H - top);
      if (k >= 0 && !mini) { g.strokeStyle = 'rgba(255,255,255,.5)'; g.strokeRect(Math.round(x0) + .5, Math.round(this.ry(k)) + .5, Math.max(3, x1 - x0), rh - 1); }
      else if (mini) { g.strokeStyle = 'rgba(255,255,255,.5)'; g.strokeRect(Math.round(x0) + .5, .5, Math.max(3, x1 - x0), H - 1); }
    }
    // the selection, and where a drag would put it
    const B = this.block();
    if (B && !mini) {
      const x0 = this.tx(B.a), x1 = this.tx(B.e), y0 = this.ry(B.r0), y1 = this.ry(B.r1 + 1);
      g.fillStyle = 'rgba(94,224,192,.13)'; g.fillRect(x0, y0, x1 - x0, y1 - y0);
      g.strokeStyle = '#5ee0c0'; g.lineWidth = 1.5; g.strokeRect(Math.round(x0) + .75, Math.round(y0) + .75, x1 - x0 - 1.5, y1 - y0 - 1.5); g.lineWidth = 1;
      const D = this.drag;
      if (D && D.type === 'move' && D.moved && (D.dr || D.db)) {
        const a = this.barAt(B.b0 + D.db), e = this.barAt(B.b1 + D.db), q0 = this.ry(B.r0 + D.dr), q1 = this.ry(B.r1 + 1 + D.dr);
        g.fillStyle = D.copy ? 'rgba(255,209,102,.12)' : 'rgba(94,224,192,.10)'; g.fillRect(this.tx(a), q0, this.tx(e) - this.tx(a), q1 - q0);
        g.strokeStyle = D.copy ? '#ffd166' : '#5ee0c0'; g.setLineDash([5, 4]); g.strokeRect(Math.round(this.tx(a)) + .5, Math.round(q0) + .5, this.tx(e) - this.tx(a) - 1, q1 - q0 - 1); g.setLineDash([]);
      }
    }
    // loop point and the play position
    if (song.loop >= 0) { const x = this.tx(song.loop); g.fillStyle = 'rgba(94,224,192,.45)'; g.fillRect(Math.round(x), top, 1.5, H - top); }
    const pos = A.playPos(); if (pos != null && pos >= 0) { g.fillStyle = '#5ee0c0'; g.fillRect(Math.round(this.tx(pos)), 0, 1.5, H); }
    g.restore();
    // the ruler: bar numbers (counted from 1), the end and the loop marks
    if (!mini) {
      g.fillStyle = '#0d1117'; g.fillRect(HEAD, 0, W - HEAD, RULER); g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(HEAD, RULER - 1, W - HEAD, 1);
      g.font = '600 10.5px Outfit, system-ui'; g.textBaseline = 'middle';
      const step = [1, 2, 4, 8, 16, 32, 64, 128].find(k => pxBar * k >= 26) || 256;
      g.save(); g.beginPath(); g.rect(HEAD, 0, W - HEAD, RULER); g.clip();
      for (let b = Math.floor(bA / step) * step; b <= bB; b += step) {
        const x = this.tx(this.barAt(b)); g.fillStyle = b < nb ? '#8d99aa' : '#4b5563'; g.fillRect(Math.round(x), RULER - 6, 1, 5); g.fillText(String(b + 1), x + 3, RULER / 2 - 1);
      }
      g.fillStyle = '#ff8f80'; const xe2 = this.tx(song.len); g.fillRect(Math.round(xe2) - 1, 0, 2, RULER);
      if (song.loop >= 0) { const xl = this.tx(song.loop); g.fillStyle = '#5ee0c0'; g.beginPath(); g.moveTo(xl, 2); g.lineTo(xl + 7, 2); g.lineTo(xl, 10); g.closePath(); g.fill(); }
      g.restore();
    }
    // the names
    g.fillStyle = '#0a0d12'; g.fillRect(0, 0, HEAD, H); g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(HEAD - 1, 0, 1, H);
    if (mini) { g.fillStyle = '#6f7b8c'; g.font = '600 10.5px Outfit, system-ui'; g.textBaseline = 'middle'; g.fillText(A.fmtTime(song.len), 6, H / 2); return; }
    g.fillStyle = '#6f7b8c'; g.font = '600 10px Outfit, system-ui'; g.textBaseline = 'middle'; g.fillText(A.fmtTime(song.len), 6, RULER / 2);
    g.save(); g.beginPath(); g.rect(0, top, HEAD, H - top); g.clip();
    g.font = '600 ' + Math.min(11.5, rh * 0.62).toFixed(1) + 'px Outfit, system-ui'; g.textBaseline = 'middle';
    R.forEach((ch, k) => {
      const y = this.ry(k); if (y > H || y + rh < top) return;
      const on = ch.id === S.ch, muted = S.solo.size ? !S.solo.has(ch.id) : S.mute.has(ch.id), col = A.chipColor(ch.chip);
      if (on) { g.fillStyle = 'rgba(255,255,255,.07)'; g.fillRect(0, y, HEAD - 1, rh); }
      g.fillStyle = col; g.globalAlpha = muted ? .35 : 1; g.fillRect(4, y + 2, 3, rh - 4);
      g.fillStyle = on ? '#fff' : '#aab4c3'; g.fillText(fitText(g, ch.short, HEAD - 16), 12, y + rh / 2 + .5); g.globalAlpha = 1;
    });
    g.restore();
    if (this.over() > 0) { const av = H - top, k = av / (av + this.over()); g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(HEAD - 4, top + this.sy * k, 2, av * k); }
  }
  /* ---------- input ---------- */
  bind() {
    const cv = this.cv;
    cv.addEventListener('contextmenu', e => e.preventDefault());
    cv.addEventListener('contextrestored', () => { this.app.roll.dirty = true; });
    cv.addEventListener('pointerdown', e => this.down(e)); cv.addEventListener('pointermove', e => this.move(e));
    cv.addEventListener('pointerup', e => this.up(e)); cv.addEventListener('pointercancel', e => this.up(e));
    cv.addEventListener('dblclick', e => this.dbl(e));
    cv.addEventListener('wheel', e => {
      e.preventDefault(); const x = e.offsetX;
      if (e.ctrlKey || e.metaKey) { const t = this.xt(Math.max(HEAD, x)); this.fit = false; this.zx = this.zx * Math.exp(-e.deltaY * 0.0022); this.clamp(); this.sx = t - (Math.max(HEAD, x) - HEAD) / this.zx; }
      else if (e.shiftKey || Math.abs(e.deltaX) > Math.abs(e.deltaY) || this.over() <= 0) { if (this.fit) return; this.sx += (e.deltaX || e.deltaY) / this.zx; }
      else this.sy += e.deltaY * 0.5;
      this.clamp(); this.app.roll.dirty = true;
    }, { passive: false });
  }
  // the editor below brought to frame t (the roll: t near the left; the tracker: its row in the middle)
  go(t, centre) {
    const A = this.app, R = A.roll;
    if (A.S.view === 'tracker' && A.trk) { A.trk.scrollToT(Math.max(0, t)); return; }
    const vis = (R.cv._w - 66) / R.zx; R.sx = centre ? t - vis / 2 : t - Math.min(vis * 0.04, R.zx > 0 ? 12 / R.zx : 0); R.clampScroll(); R.dirty = true;
  }
  down(e) {
    const x = e.offsetX, y = e.offsetY, A = this.app; A.ensureAudio(); this.cv.focus({ preventScroll: true });
    this.cv.setPointerCapture(e.pointerId);
    if (this.mini) { this.drag = { type: 'nav' }; this.go(this.xt(x), true); return; }
    if (y < RULER && x >= HEAD) { if (e.button !== 0) return; this.drag = { type: 'seek' }; A.seek(Math.max(0, A.snapT(this.xt(x), true))); return; }
    const R = this.rows(), { r, b } = this.cell(x, y);
    if (x < HEAD) {   // a name: the channel, and its whole row picked
      if (e.button !== 0 && e.button !== 2) return;
      A.pickChannel(R[r].id);
      if (e.shiftKey && this.sel) this.setSel(Object.assign({}, this.sel, { r0: Math.min(this.sel.r0, r), r1: Math.max(this.sel.r1, r) }));
      else this.setSel({ r0: r, r1: r, b0: 0, b1: this.nBars(), ar: r, ab: 0 });
      if (e.button === 2) this.menu(e.clientX, e.clientY);
      return;
    }
    if (e.button === 2) { if (!this.inSel(r, b)) this.setSel({ r0: r, r1: r, b0: b, b1: b + 1, ar: r, ab: b }); this.menu(e.clientX, e.clientY); return; }
    if (e.button !== 0) return;
    if (this.inSel(r, b) && !e.shiftKey) { this.drag = { type: 'move', r, b, dr: 0, db: 0, moved: false, copy: e.ctrlKey || e.metaKey || e.altKey }; return; }
    if (e.shiftKey && this.sel) { const q = this.sel; this.drag = { type: 'sel', ar: q.ar != null ? q.ar : q.r0, ab: q.ab != null ? q.ab : q.b0, r, b, moved: true }; this.pick(r, b); return; }
    this.drag = { type: 'sel', ar: r, ab: b, r, b, moved: false }; this.pick(r, b);
  }
  pick(r, b) { const D = this.drag; this.setSel({ r0: Math.min(D.ar, r), r1: Math.max(D.ar, r), b0: Math.min(D.ab, b), b1: Math.max(D.ab, b) + 1, ar: D.ar, ab: D.ab }); }
  move(e) {
    const D = this.drag; if (!D) return; const x = e.offsetX, y = e.offsetY;
    if (D.type === 'nav') { this.go(this.xt(x), true); return; }
    if (D.type === 'seek') { this.app.seek(Math.max(0, this.app.snapT(this.xt(x), true))); return; }
    const { r, b } = this.cell(x, y);
    if (D.type === 'sel') { if (r !== D.r || b !== D.b) { D.moved = true; D.r = r; D.b = b; } this.pick(r, b); return; }
    if (D.type === 'move') {
      const q = this.block(), n = this.rows().length; if (!q) return;
      const dr = Math.max(-q.r0, Math.min(n - 1 - q.r1, r - D.r)), db = Math.max(-q.b0, b - D.b);
      if (dr !== D.dr || db !== D.db) { D.dr = dr; D.db = db; D.moved = true; }
      D.copy = e.ctrlKey || e.metaKey || e.altKey; this.app.roll.dirty = true;
    }
  }
  up(e) {
    const D = this.drag; this.drag = null; if (!D) return;
    const A = this.app, R = this.rows();
    if ((D.type === 'sel' && !D.moved) || (D.type === 'move' && !D.moved)) {
      // a click: the channel, its bar in the editor (and the block made that one cell)
      const r = D.r, b = D.b; this.setSel({ r0: r, r1: r, b0: b, b1: b + 1, ar: r, ab: b });
      if (R[r]) A.pickChannel(R[r].id); this.go(this.barAt(b));
    } else if (D.type === 'move' && (D.dr || D.db)) A.arrMove(D.dr, D.db, D.copy);
    A.roll.dirty = true;
  }
  // a double-click: the cell's notes selected in the editor (the mixer gives way to it)
  dbl(e) {
    if (this.mini || e.offsetX < HEAD || e.offsetY < RULER) { if (e.offsetY < RULER && !this.mini) { this.fit = true; this.app.roll.dirty = true; } return; }
    const A = this.app, { r, b } = this.cell(e.offsetX, e.offsetY), ch = this.rows()[r]; if (!ch) return;
    if (A.S.view === 'mixer') A.setView(A.editView || 'roll');
    A.pickChannel(ch.id); const a = this.barAt(b), z = this.barAt(b + 1);
    A.S.sel = new Set(A.track().notes.filter(n => n.t >= a && n.t < z)); A.onSel(); this.go(a); A.roll.dirty = true;
  }
  menu(cx, cy) {
    const A = this.app, m = document.querySelector('#menu'); m.innerHTML = '';
    const item = (k, fn, key, off) => { const b = document.createElement('button'); b.className = 'row'; b.innerHTML = '<span>' + T(k) + '</span>' + (key ? '<kbd>' + key + '</kbd>' : ''); if (off) b.disabled = true; b.onclick = () => { m.hidden = true; fn(); this.cv.focus({ preventScroll: true }); }; m.append(b); };
    const hr = () => m.append(document.createElement('hr')), clip = !A.aclip;
    item('arrCopy', () => A.arrCopy(false), 'Ctrl+C'); item('arrCut', () => A.arrCopy(true), 'Ctrl+X');
    item('arrPaste', () => A.arrPaste(false), 'Ctrl+V', clip); item('arrPasteLink', () => A.arrPaste(true), 'Ctrl+Shift+V', clip);
    hr(); item('arrDup', () => A.arrDup(false), 'Ctrl+D'); item('arrDupLink', () => A.arrDup(true), 'Ctrl+L'); item('arrDel', () => A.arrClear(), 'Delete');
    hr(); item('arrIns', () => A.arrBars(1)); item('arrRem', () => A.arrBars(-1));
    hr(); item('arrAll', () => this.selAll(), 'Ctrl+A');
    m.hidden = false; const r = m.getBoundingClientRect();
    m.style.left = Math.max(4, Math.min(innerWidth - r.width - 4, cx)) + 'px'; m.style.top = Math.max(4, Math.min(innerHeight - r.height - 4, cy)) + 'px';
  }
  selAll() { const n = this.rows().length; this.setSel({ r0: 0, r1: n - 1, b0: 0, b1: this.nBars(), ar: 0, ab: 0 }); }
  focused() { return document.activeElement === this.cv; }
  // the keys while the arrangement has the focus (true: taken)
  key(e) {
    if (!this.focused()) return false;
    const A = this.app, mod = e.ctrlKey || e.metaKey, k = e.key.toLowerCase();
    if (mod && k === 'c') { e.preventDefault(); A.arrCopy(false); return true; }
    if (mod && k === 'x') { e.preventDefault(); A.arrCopy(true); return true; }
    if (mod && k === 'v') { e.preventDefault(); A.arrPaste(e.shiftKey || e.altKey); return true; }
    if (mod && k === 'd') { e.preventDefault(); A.arrDup(false); return true; }
    if (mod && k === 'l') { e.preventDefault(); A.arrDup(true); return true; }
    if (mod && k === 'a') { e.preventDefault(); this.selAll(); return true; }
    if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); A.arrClear(); return true; }
    if (e.key === 'Escape') { this.setSel(null); return false; }
    if (!mod && ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key) && this.sel) {
      e.preventDefault(); const q = Object.assign({}, this.sel), n = this.rows().length, dx = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0, dy = e.key === 'ArrowUp' ? -1 : e.key === 'ArrowDown' ? 1 : 0;
      if (e.shiftKey) { q.b1 = Math.max(q.b0 + 1, q.b1 + dx); q.r1 = Math.max(q.r0, Math.min(n - 1, q.r1 + dy)); }
      else { const w = q.b1 - q.b0, hgt = q.r1 - q.r0; q.b0 = Math.max(0, q.b0 + dx); q.b1 = q.b0 + w; q.r0 = Math.max(0, Math.min(n - 1 - hgt, q.r0 + dy)); q.r1 = q.r0 + hgt; }
      q.ar = q.r0; q.ab = q.b0; this.setSel(q); const R = this.rows(); if (dy && !e.shiftKey && R[q.r0]) A.pickChannel(R[q.r0].id); if (dx) this.go(this.barAt(q.b0));
      return true;
    }
    return false;
  }
  // while playing with follow on, a zoomed-in arrangement keeps the play position in sight
  follow(t) { if (this.fit || this.mini) return; const vis = (this.cv._w - HEAD) / this.zx; if (t < this.sx || t > this.sx + vis * 0.95) { this.sx = Math.max(0, t - vis * 0.05); this.clamp(); } }
}
window.StudioArrange = Arrange;
})();
