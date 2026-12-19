/* BIT8YTE — plugin windows: the master's inserts (mfxui.js) and the chips' own effects (fxwin.js) open as floating
   windows the way a DAW opens a plugin — over the work, several at once, moved by their title bar, each remembering
   where it was. This file is their frame and their controls:
   - the window (Plugs.win): a title bar with the power switch, the name, the preset menu (◂ ▸ to step), A / B
     comparison (A→B copies), undo / redo, the size (80 / 100 / 125 %) and close; a footer for the plugin's own;
   - a knob (Plugs.knob): drag up / down (Shift or Ctrl / ⌘: finer), double-click or Alt+click for the default, click the
     value to type one, the wheel when the mixer's "move faders with the wheel" is on; a whole drag is one undo step;
   - a segmented switch, an LED button, meters and canvases sized for the screen's pixels.
   The windows draw their moving parts (spectra, meters, histories) on canvases in one animation loop, only while open. */
(function () {
'use strict';
const h = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const LS = 'chipstudio-plugwin';
const ZMIN = 0.6, ZMAX = 2;   // the windows' scale range (the corner drag)
const store = () => { try { return JSON.parse(localStorage.getItem(LS) || '{}') || {}; } catch (e) { return {}; } };
const keep = (id, o) => { try { const s = store(); s[id] = Object.assign(s[id] || {}, o); localStorage.setItem(LS, JSON.stringify(s)); } catch (e) { /* private mode */ } };
const ICON = {
  power: '<svg viewBox="0 0 24 24"><path d="M12 3v8"/><path d="M6.4 6.6a8 8 0 1 0 11.2 0"/></svg>',
  close: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  undo: '<svg viewBox="0 0 24 24"><path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/></svg>',
  redo: '<svg viewBox="0 0 24 24"><path d="M15 14l5-5-5-5"/><path d="M20 9H10a6 6 0 0 0 0 12h3"/></svg>',
  prev: '<svg viewBox="0 0 24 24"><path d="M15 6l-6 6 6 6"/></svg>',
  next: '<svg viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg>',
  menu: '<svg viewBox="0 0 24 24"><path d="M7 10l5 5 5-5"/></svg>',
  help: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M9.6 9.3a2.5 2.5 0 1 1 3.3 2.4c-.6.3-.9.8-.9 1.5v.4"/><path d="M12 17h.01"/></svg>',
};

/* ---------- the value maps: a parameter's range as 0 – 1 on the knob ---------- */
function mapOf(o) {
  const lo = o.min, hi = o.max;
  if (o.map === 'log') { const a = Math.log(lo), b = Math.log(hi); return { to: v => (Math.log(clamp(v, lo, hi)) - a) / (b - a), from: u => Math.exp(a + clamp(u, 0, 1) * (b - a)) }; }
  if (o.map === 'pow') { const k = o.k || 2; return { to: v => Math.pow((clamp(v, lo, hi) - lo) / (hi - lo), 1 / k), from: u => lo + Math.pow(clamp(u, 0, 1), k) * (hi - lo) }; }
  return { to: v => (clamp(v, lo, hi) - lo) / (hi - lo), from: u => lo + clamp(u, 0, 1) * (hi - lo) };
}
const snap = (v, o) => { if (o.step) v = Math.round(v / o.step) * o.step; else if (o.map === 'log') { const d = Math.pow(10, Math.floor(Math.log10(Math.abs(v) || 1)) - 2); v = Math.round(v / d) * d; } return clamp(+v.toFixed(6), o.min, o.max); };

const A0 = P => P.app;
const Plugs = {
  wins: {}, z: 60, app: null, ak: new Set(),
  init(app) { this.app = app; },
  /* [12-17 こあ「ctrl+w でフォーカスを当てているプラグインウィンドウを消したい」] the floating windows (plugins and the
     meters) in the order they were last touched: the key 'winClose' (keys.js) closes the one in front. Each is { el, close } */
  stack: [],
  front(w) { const S = this.stack, i = S.indexOf(w); if (i >= 0) S.splice(i, 1); S.push(w); if (w.el) w.el.style.zIndex = ++this.z; for (const id in this.wins) this.wins[id].el.classList.toggle('top', this.wins[id] === w); },
  gone(w) { const S = this.stack, i = S.indexOf(w); if (i >= 0) S.splice(i, 1); const t = S[S.length - 1]; for (const id in this.wins) this.wins[id].el.classList.toggle('top', this.wins[id] === t); },
  closeTop() { const S = this.stack; while (S.length && !(S[S.length - 1].el && S[S.length - 1].el.isConnected && !S[S.length - 1].el.hidden)) S.pop(); const t = S[S.length - 1]; if (!t) return false; t.close(); return true; },
  wheelOK(e) { const A = this.app; return !!(A && A.S.mixWheel) && Math.abs(e.deltaY) > Math.abs(e.deltaX); },
  // a window by id: raised if open, else made by make() (which returns the options for win())
  open(id, make) { const W = this.wins[id]; if (W) { W.raise(); W.flash(); return W; } return this.win(make()); },
  close(id) { const W = this.wins[id]; if (W) W.close(); },
  isOpen(id) { return !!this.wins[id]; },
  // after an undo, a new project, a song change: every window shows the parameters again (or closes when its target is gone)
  refresh() { for (const id in this.wins) { const W = this.wins[id]; if (W.o.valid && !W.o.valid()) W.close(); else W.sync(); } if (this.app && this.app.mix && this.app.mix.fxSlots) this.app.mix.fxSlots(); if (window.DACUI) window.DACUI.upd(); },
  /* [12-18 こあ「M4 Pro でも GPU を食っている」] the windows' pictures (the spectra, the gain histories, the meters) were
     drawn again on every frame of the display (120 a second on a ProMotion screen), and so was a window with nothing
     moving in it (the echo's and the reverb's responses), playing or not, for as long as any window stayed open. Now:
     at most 60 a second, only while sound comes (or for 4 s after it stops, the meters falling) or after a touch, a
     change of the settings, a resize (poke); with none of these no frame is asked for at all. */
  poke() { this.dirt = true; this.loop(); },
  // a report from the sound (audio.js, 30 a second): something to show while it is not silent
  heard(d) { const pk = d && d.pk; if (A0(this) && (A0(this).playing || pk && Math.max(pk[0], pk[1]) > 1e-4)) { this.sigT = performance.now(); this.loop(); } },
  /* [12-19 こあ「GPU 負荷も」] something in the windows that moves by itself (a window's tick: the meters, the spectra; the
     knobs that follow the master's lines while playing): only then are frames asked for. The sounds' windows (instwin.js)
     and the sampler have none, and a frame asked for at every refresh made the page put itself together each time */
  moves() { const A = this.app; for (const id in this.wins) { const W = this.wins[id]; if (W && W.o.tick) return true; } return !!(A && A.playing && A.song().mfxAuto && this.ak.size); },
  loop() {
    if (this.raf || !Object.keys(this.wins).length || !this.moves()) return;
    const step = t => { this.raf = 0; const ids = Object.keys(this.wins); if (!ids.length) return;
      const A = this.app, live = !!(A && A.playing) || performance.now() - (this.sigT || 0) < 4000;
      if (!live && !this.dirt) { this.lastT = 0; return; }
      if (!this.moves()) { this.lastT = 0; this.dirt = false; return; }
      if (this.lastT && t - this.lastT < 1000 / 60 - 4 && !this.dirt) { this.raf = requestAnimationFrame(step); return; }
      this.lastT = t; this.dirt = false;
      if (A && A.playing && A.song().mfxAuto) for (const e of this.ak) { if (e.isConnected) e.upd(); else this.ak.delete(e); } for (const id of ids) { const W = this.wins[id]; if (W && W.o.tick && !document.hidden) W.o.tick(t, W); } this.raf = requestAnimationFrame(step); };
    this.raf = requestAnimationFrame(step);
  },

  /* ---------- the window ----------
     o: { id, name, kind (the small brand line), acc (the accent colour), w (width), body (element), foot (element),
          power: { get(), set(on) }, presets: [{ n, v }], get() (the settings), set(v) (put them, one undo step),
          sync() (show the settings again), tick(t, W), valid(), help (tooltip), onClose() } */
  win(o) {
    const self = this, el = h('div', 'pw'), hd = h('div', 'pwh'), bd = h('div', 'pwb'), ft = h('div', 'pwf');
    el.style.setProperty('--pa', o.acc || '#5ee0c0'); el.style.width = o.w + 'px'; el.dataset.id = o.id;
    const pw = h('button', 'pwpow', ICON.power); pw.title = T('plugPow');
    const nm = h('div', 'pwnm'); nm.append(h('b', '', o.name), h('small', '', o.kind || ''));
    // presets: ◂ the name ▾ ▸
    const pr = h('div', 'pwpr'), pp = h('button', 'pwib', ICON.prev), pn = h('button', 'pwib', ICON.next), pl = h('button', 'pwpl');
    pp.title = T('plugPrev'); pn.title = T('plugNext'); pl.title = T('plugPresets'); pl.append(h('span', '', ''), h('i', '', ICON.menu)); pr.append(pp, pl, pn);
    // A / B
    const ab = h('div', 'pwab'), bA = h('button', 'on', 'A'), bB = h('button', '', 'B'), cp = h('button', 'cp', 'A→B'); ab.append(bA, bB, cp);
    bA.title = bB.title = T('plugAB'); cp.title = T('plugABcp');
    const un = h('button', 'pwib', ICON.undo), re = h('button', 'pwib', ICON.redo); un.title = T('undo'); re.title = T('redo');
    const sz = h('button', 'pwsz', '100%'); sz.title = T('plugSize');
    const hl = h('button', 'pwib', ICON.help); hl.title = o.help || ''; hl.tabIndex = -1;
    const cl = h('button', 'pwib pwx', ICON.close); cl.title = T('close');
    hd.append(pw, nm, h('span', 'pwsp'), pr, ab, h('i', 'pwdv'), un, re, h('i', 'pwdv'), sz, hl, cl);
    if (!o.presets || !o.presets.length) pr.hidden = true;
    if (!o.get) ab.hidden = true;
    bd.append(o.body); if (o.foot) ft.append(o.foot); else ft.hidden = true;
    // the size: dragged from the corner (any scale; the window keeps its proportions, like a plugin's resizable editor)
    const gr = h('div', 'pwgr', '<svg viewBox="0 0 12 12"><path d="M10.5 2.5 2.5 10.5M10.5 6.5 6.5 10.5"/></svg>'); gr.title = T('plugGrip');
    el.append(hd, bd, ft, gr); document.body.append(el);
    const W = {
      o, el, bd, ft, ab: { cur: 'A', A: null, B: null },
      raise() { self.front(W); },
      flash() { el.classList.remove('fl'); void el.offsetWidth; el.classList.add('fl'); },
      close() { if (o.onClose) o.onClose(); el.remove(); delete self.wins[o.id]; self.gone(W); self.app && self.app.mix && self.app.mix.fxSlots && self.app.mix.fxSlots(); },
      sync() {
        if (o.power) { const on = !!o.power.get(); pw.classList.toggle('on', on); el.classList.toggle('byp', !on); }
        if (o.presets) { const key = v => JSON.stringify(Object.assign({}, v, { on: 0 })), cur = key(o.get()), k = o.presets.findIndex(p => key(o.norm ? o.norm(p.v) : p.v) === cur); pl.firstChild.textContent = k >= 0 ? o.presets[k].n : (W.pn ? W.pn + ' *' : T('plugCustom')); W.pk = k; }
        if (o.sync) o.sync(W);
        self.poke();
      },
      zoom(z) { W.z = z; el.style.zoom = z; sz.textContent = Math.round(z * 100) + '%'; W.fit(); self.poke(); },
      // a new scale with the window's top-left corner staying where it is on the screen
      scale(z) { const r = el.getBoundingClientRect(); W.z = z; el.style.zoom = z; el.style.left = r.left / z + 'px'; el.style.top = r.top / z + 'px'; sz.textContent = Math.round(z * 100) + '%'; },
      redraw() { if (F && o.scaleGrip) W.fsize(W.fw, W.fh); if (o.resized) o.resized(W); else W.sync(); self.poke(); },
      fit() { const r = el.getBoundingClientRect(), vw = innerWidth, vh = innerHeight; let x = r.left, y = r.top; x = clamp(x, 8 - r.width + 120, vw - 120); y = clamp(y, 4, vh - 44); if (x !== r.left || y !== r.top) { el.style.left = x / (W.z || 1) + 'px'; el.style.top = y / (W.z || 1) + 'px'; } },
    };
    this.wins[o.id] = W;
    /* [12-19 こあ「サンプラーみたいな…サイズも変更できるように」] o.free = { w, h, minW, minH }: a window whose corner sets
       its width and its body's height (its contents laid out again, a bigger waveform), not its scale */
    const F = o.free, fmax = () => [Math.max(F.minW, innerWidth / (W.z || 1) - 24), Math.max(F.minH, innerHeight / (W.z || 1) - 90)];
    W.fsize = (w, hh) => { const [mw, mh] = fmax(); W.fw = Math.round(clamp(w, F.minW, mw)); W.fh = Math.round(clamp(hh, F.minH, mh)); el.style.width = W.fw + 'px'; bd.style.height = W.fh + 'px'; };
    if (F) { const s0 = store()[o.id] || {}; el.classList.add('free'); W.fsize(o.scaleGrip ? F.w : s0.fw || F.w, s0.fh || F.h); if (!o.scaleGrip) gr.title = T('plugGripSz'); }
    // where it was (else cascaded from the middle), its size
    const s = store()[o.id] || {}, z = s.z >= ZMIN && s.z <= ZMAX ? s.z : 1;
    W.zoom(z);
    if (s.x != null) { el.style.left = s.x + 'px'; el.style.top = s.y + 'px'; }
    else { const n = Object.keys(this.wins).length - 1, r = el.getBoundingClientRect(); el.style.left = Math.max(10, (innerWidth - r.width) / 2 + n * 28) / z + 'px'; el.style.top = Math.max(10, (innerHeight - r.height) / 2 - 40 + n * 28) / z + 'px'; }
    W.fit();
    // moving it by its title bar
    hd.onpointerdown = e => {
      if (e.button !== 0 || e.target.closest('button,select,input')) return;
      e.preventDefault(); W.raise(); hd.setPointerCapture(e.pointerId); const zz = W.z || 1, x0 = e.clientX, y0 = e.clientY, l0 = parseFloat(el.style.left), t0 = parseFloat(el.style.top);
      /* [12-19 こあ「プラグインウィンドウをドラッグで移動したりすると CPU 負荷がかなりかかってる」] the move as a transform
         on the window's own layer (.mv: will-change), once a frame: the page is not laid out nor the window painted again
         for every pointer event (left / top had the whole window and its shadow repainted each time); left / top at
         the end */
      el.classList.add('mv'); let dx = 0, dy = 0, raf = 0;
      const put = () => { raf = 0; el.style.transform = 'translate3d(' + dx + 'px,' + dy + 'px,0)'; };
      hd.onpointermove = ev => { dx = (ev.clientX - x0) / zz; dy = Math.max(4 / zz - t0, (ev.clientY - y0) / zz); if (!raf) raf = requestAnimationFrame(put); };
      hd.onpointerup = hd.onpointercancel = () => {
        hd.onpointermove = hd.onpointerup = hd.onpointercancel = null; if (raf) cancelAnimationFrame(raf); raf = 0;
        el.style.transform = ''; el.style.left = l0 + dx + 'px'; el.style.top = t0 + dy + 'px'; el.classList.remove('mv'); W.fit(); keep(o.id, { x: parseFloat(el.style.left), y: parseFloat(el.style.top) });
      };
    };
    el.addEventListener('pointerdown', () => W.raise(), true);
    for (const ev of ['pointerdown', 'pointermove', 'pointerup', 'pointerleave', 'pointerout', 'wheel', 'input', 'change', 'keydown', 'click', 'dblclick']) el.addEventListener(ev, () => { if (!el.classList.contains('mv') && !el.classList.contains('rs')) self.poke(); }, { capture: true, passive: true });   // (not while it is moved or sized: nothing in it changes)
    cl.onclick = () => W.close();
    sz.onclick = () => { const L = [0.8, 1, 1.25], z2 = L.find(v => v > W.z + 0.001) || L[0]; W.scale(z2); W.fit(); keep(o.id, { z: z2 }); W.redraw(); };
    // the corner: drag to scale (the pointer's move along the window's diagonal; near 100 % it snaps), double-click: 100 %
    gr.onpointerdown = e => {
      if (e.button !== 0) return; e.preventDefault(); e.stopPropagation(); W.raise(); gr.setPointerCapture(e.pointerId);
      /* [12-19 こあ「プラグインインストのサイズを変更したときに拡大縮小されず」] o.scaleGrip: a free window (its height
         fitted to its contents by its owner) whose corner scales it as the others' do */
      if (F && !o.scaleGrip) {   // (a free window: the corner follows the pointer)
        const zz = W.z || 1, w0 = W.fw, h0 = W.fh, x0 = e.clientX, y0 = e.clientY; let nw = w0, nh = h0, raf = 0; el.classList.add('rs');
        const apply = () => { raf = 0; W.fsize(nw, nh); W.redraw(); };
        gr.onpointermove = ev => { nw = w0 + (ev.clientX - x0) / zz; nh = h0 + (ev.clientY - y0) / zz; if (!raf) raf = requestAnimationFrame(apply); };
        gr.onpointerup = gr.onpointercancel = () => { gr.onpointermove = gr.onpointerup = gr.onpointercancel = null; if (raf) { cancelAnimationFrame(raf); apply(); } el.classList.remove('rs'); W.fit(); keep(o.id, { fw: W.fw, fh: W.fh }); W.redraw(); };
        return;
      }
      const r = el.getBoundingClientRect(), z0 = W.z || 1, x0 = e.clientX, y0 = e.clientY, d2 = r.width * r.width + r.height * r.height;
      let want = z0, raf = 0; el.classList.add('rs');
      const apply = () => { raf = 0; if (Math.abs(want - W.z) > 1e-4) { W.scale(want); W.redraw(); } };
      gr.onpointermove = ev => {
        const f = ((r.width + ev.clientX - x0) * r.width + (r.height + ev.clientY - y0) * r.height) / d2;
        let z = clamp(z0 * f, ZMIN, ZMAX); if (Math.abs(z - 1) < 0.025 && !ev.shiftKey) z = 1;
        want = Math.round(z * 100) / 100; if (!raf) raf = requestAnimationFrame(apply);
      };
      gr.onpointerup = gr.onpointercancel = () => { gr.onpointermove = gr.onpointerup = gr.onpointercancel = null; if (raf) { cancelAnimationFrame(raf); apply(); } el.classList.remove('rs'); W.fit(); keep(o.id, { z: W.z, x: parseFloat(el.style.left), y: parseFloat(el.style.top) }); W.redraw(); };
    };
    gr.ondblclick = () => { if (F && !o.scaleGrip) { W.fsize(F.w, F.h); W.fit(); keep(o.id, { fw: W.fw, fh: W.fh }); W.redraw(); return; } W.scale(1); W.fit(); keep(o.id, { z: 1, x: parseFloat(el.style.left), y: parseFloat(el.style.top) }); W.redraw(); };
    un.onclick = () => this.app.undo(); re.onclick = () => this.app.redo();
    if (o.power) pw.onclick = () => { o.power.set(!o.power.get()); W.sync(); }; else pw.disabled = true;
    // presets
    const choose = k => { const p = o.presets[k]; if (!p) return; W.pn = p.n; o.set(JSON.parse(JSON.stringify(p.v))); W.sync(); };
    pp.onclick = () => choose(((W.pk >= 0 ? W.pk : 0) - 1 + o.presets.length) % o.presets.length);
    pn.onclick = () => choose(((W.pk >= 0 ? W.pk : -1) + 1) % o.presets.length);
    pl.onclick = () => {
      const m = h('div', 'pwmenu'); m.style.setProperty('--pa', o.acc);
      let grp = null;
      o.presets.forEach((p, k) => {
        if (p.g && p.g !== grp) { grp = p.g; m.append(h('div', 'pwmg', p.g)); }
        const b = h('button', k === W.pk ? 'on' : '', ''); b.textContent = p.n; b.onclick = () => { m.remove(); choose(k); }; m.append(b);
      });
      Plugs.menu(m, pl);
    };
    // A / B: the other slot's settings come in, these go into this one's
    const swap = to => { if (W.ab.cur === to) return; W.ab[W.ab.cur] = JSON.stringify(o.get()); W.ab.cur = to; bA.classList.toggle('on', to === 'A'); bB.classList.toggle('on', to === 'B'); if (W.ab[to]) o.set(JSON.parse(W.ab[to])); W.sync(); };
    bA.onclick = () => swap('A'); bB.onclick = () => swap('B');
    cp.onclick = () => { const other = W.ab.cur === 'A' ? 'B' : 'A'; W.ab[other] = JSON.stringify(o.get()); cp.classList.add('ok'); setTimeout(() => cp.classList.remove('ok'), 500); };
    const upd = () => { cp.textContent = W.ab.cur === 'A' ? 'A→B' : 'B→A'; }; bA.addEventListener('click', upd); bB.addEventListener('click', upd);
    W.raise(); W.sync(); this.loop();
    requestAnimationFrame(() => { if (o.resized) o.resized(W); this.poke(); });
    if (this.app && this.app.mix && this.app.mix.fxSlots) this.app.mix.fxSlots();
    return W;
  },
  /* [12-18 こあ「オンオフの判定エリアが狭い、左側をクリックしたらオンオフ」] a slot's power: its whole left part (the
     dot and round it, LED_W css px), lit on hover. Wired on a slot button: hit(e) says whether a click is there */
  LED_W: 26,
  ledZone(b) {
    const at = e => { const r = b.getBoundingClientRect(), z = r.width / (b.offsetWidth || r.width || 1); return e.clientX - r.left < this.LED_W * z; };
    b.addEventListener('pointermove', e => b.classList.toggle('lh', at(e)));
    b.addEventListener('pointerleave', () => b.classList.remove('lh'));
    return at;
  },
  // a small menu under an element (closes on a click elsewhere)
  menu(m, at) {
    document.querySelectorAll('.pwmenu').forEach(x => x.remove());
    document.body.append(m); const r = at.getBoundingClientRect(), mr = m.getBoundingClientRect();
    m.style.left = clamp(r.left, 6, innerWidth - mr.width - 6) + 'px'; m.style.top = (r.bottom + 4 + mr.height > innerHeight ? Math.max(6, r.top - mr.height - 4) : r.bottom + 4) + 'px';
    m.style.zIndex = this.z + 10;
    const off = e => { if (!m.contains(e.target)) { m.remove(); removeEventListener('pointerdown', off, true); } };
    setTimeout(() => addEventListener('pointerdown', off, true), 0);
    return m;
  },

  /* ---------- a knob ----------
     o: { label, min, max, def, get(), set(v, phase: 'start' | 'move' | 'end' | 'once'), fmt(v), map: 'lin' | 'log' | 'pow',
          step, size: 'xl' | 'l' | 'm' | 's', bip (the value the arc starts from), title, unit, parse(str) } */
  knob(o) {
    const M = mapOf(o), S = { xl: 74, l: 58, m: 46, s: 36 }[o.size || 'm'], el = h('div', 'pk pk-' + (o.size || 'm'));
    const R = S / 2, rT = R - 4, a0 = -135, a1 = 135, rad = a => (a - 90) * Math.PI / 180, P = (a, r) => [R + r * Math.cos(rad(a)), R + r * Math.sin(rad(a))];
    const arc = (A, B, r) => { if (B < A) [A, B] = [B, A]; const p = P(A, r), q = P(B, r); return `M${p[0].toFixed(2)} ${p[1].toFixed(2)}A${r} ${r} 0 ${B - A > 180 ? 1 : 0} 1 ${q[0].toFixed(2)} ${q[1].toFixed(2)}`; };
    const ns = 'http://www.w3.org/2000/svg', sv = document.createElementNS(ns, 'svg'); sv.setAttribute('viewBox', `0 0 ${S} ${S}`);
    const mk = (t, a) => { const e = document.createElementNS(ns, t); for (const k in a) e.setAttribute(k, a[k]); sv.append(e); return e; };
    Plugs.defs(); const big = o.size === 'xl' || o.size === 'l';
    mk('circle', { class: 'pkw', cx: R, cy: R, r: rT + 2.6 });
    mk('path', { class: 'pkt', d: arc(a0, a1, rT) });
    const va = mk('path', { class: 'pka', d: '' });
    // ticks around the rim (11; the ends and the middle longer), the body (a machined cap: knurled edge, a dished top), the pointer
    let tk = '', tl = ''; for (let i = 0; i <= 10; i++) { const a = a0 + (a1 - a0) * i / 10, e = i === 0 || i === 5 || i === 10, p = P(a, R + 1.6), q = P(a, R - (e ? 1.6 : 0.6)); (e ? (tl += `M${p[0].toFixed(2)} ${p[1].toFixed(2)}L${q[0].toFixed(2)} ${q[1].toFixed(2)}`) : (tk += `M${p[0].toFixed(2)} ${p[1].toFixed(2)}L${q[0].toFixed(2)} ${q[1].toFixed(2)}`)); }
    mk('path', { class: 'pkk', d: tk }); mk('path', { class: 'pkk e', d: tl });
    const rb = rT - 4.5; mk('circle', { class: 'pkb', cx: R, cy: R, r: rb });
    if (big) mk('circle', { class: 'pkn', cx: R, cy: R, r: rb - 1.3, 'stroke-dasharray': (Math.PI * 2 * (rb - 1.3) / Math.round(rb * 2.2)).toFixed(3) + ' ' + (Math.PI * 2 * (rb - 1.3) / Math.round(rb * 2.2)).toFixed(3) });
    mk('circle', { class: 'pkr', cx: R, cy: R, r: rb - 0.6 });
    mk('circle', { class: 'pkc', cx: R, cy: R, r: rb * (big ? 0.66 : 0.72) });
    const ptr = mk('line', { class: 'pkp', x1: R, y1: R - rb * (big ? 0.42 : 0.3), x2: R, y2: R - rb + 2.4 });
    const lab = h('span', 'pkl', o.label || ''), val = h('span', 'pkv', '');
    el.append(lab, sv, val); if (o.title) el.title = o.title;
    let cur = null;
    const show = v => {
      cur = v; const u = M.to(v), a = a0 + (a1 - a0) * u, ub = o.bip != null ? M.to(o.bip) : 0, ab = a0 + (a1 - a0) * ub;
      va.setAttribute('d', Math.abs(a - ab) < 0.3 ? '' : arc(ab, a, rT)); ptr.setAttribute('transform', `rotate(${a.toFixed(2)} ${R} ${R})`);
      const t = o.fmt ? o.fmt(v) : String(v); if (val.textContent !== t) val.textContent = t;
    };
    el.upd = () => { const v = o.get(); if (v !== cur) show(v); el.classList.toggle('dis', !!(o.dis && o.dis())); if (o.auto) el.classList.toggle('pauto', o.auto()); };
    // an automatable knob (the master's inserts): learn picks it (data-mk, mkOf), and while the song plays it follows its line
    if (o.mkOf) { el.dataset.mk = ''; el.mkOf = o.mkOf; Plugs.ak.add(el); }
    el.upd();
    const put = (v, ph) => { v = snap(v, o); o.set(v, ph); show(v); };
    sv.onpointerdown = e => {
      if (e.button !== 0) return; e.preventDefault();
      if (e.altKey) { o.set(o.def, 'once'); show(o.def); return; }
      sv.setPointerCapture(e.pointerId); el.classList.add('drag'); o.set(cur, 'start');
      let u = M.to(cur), y0 = e.clientY, x0 = e.clientX;
      sv.onpointermove = ev => {
        const fine = ev.shiftKey || ev.ctrlKey || ev.metaKey, k = fine ? 1 / 1200 : 1 / 220, d = (y0 - ev.clientY) + (ev.clientX - x0) * 0.35;
        y0 = ev.clientY; x0 = ev.clientX; u = clamp(u + d * k, 0, 1); put(M.from(u), 'move');
      };
      sv.onpointerup = sv.onpointercancel = () => { sv.onpointermove = sv.onpointerup = sv.onpointercancel = null; el.classList.remove('drag'); o.set(cur, 'end'); };
    };
    sv.ondblclick = () => { o.set(o.def, 'once'); show(o.def); };
    sv.onwheel = e => { if (!Plugs.wheelOK(e)) return; e.preventDefault(); const k = (e.shiftKey ? 0.004 : 0.02) * (e.deltaY < 0 ? 1 : -1); const v = snap(M.from(M.to(cur) + k), o); o.set(v, 'once'); show(v); };
    // the value typed in
    val.onclick = () => {
      if (val.querySelector('input')) return;
      const i = h('input', 'pkin'); i.value = o.fmt ? o.fmt(cur).replace(/[^\d.\-+−]/g, '').replace('−', '-') : cur; val.textContent = ''; val.append(i); i.focus(); i.select();
      const fin = ok => { if (ok) { let v = o.parse ? o.parse(i.value) : parseFloat(i.value.replace('−', '-')); if (Number.isFinite(v)) { v = snap(v, o); o.set(v, 'once'); cur = null; } } i.remove(); cur = null; el.upd(); };
      i.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') fin(true); else if (e.key === 'Escape') fin(false); };
      i.onblur = () => fin(true);
    };
    return el;
  },
  // the knobs' shared paints (one hidden SVG: its gradients are used by every knob)
  defs() {
    if (document.getElementById('pk-defs')) return;
    const d = h('div', ''); d.innerHTML = '<svg id="pk-defs" width="0" height="0" style="position:absolute;width:0;height:0" aria-hidden="true"><defs>'
      + '<radialGradient id="pkB" cx="50%" cy="22%" r="85%"><stop offset="0" stop-color="#454e5c"/><stop offset=".42" stop-color="#2a313c"/><stop offset="1" stop-color="#151a21"/></radialGradient>'
      + '<radialGradient id="pkC" cx="50%" cy="80%" r="90%"><stop offset="0" stop-color="#323a46"/><stop offset=".7" stop-color="#1f252e"/><stop offset="1" stop-color="#191e26"/></radialGradient>'
      + '<linearGradient id="pkR" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".34"/><stop offset=".45" stop-color="#fff" stop-opacity=".03"/><stop offset="1" stop-color="#000" stop-opacity=".5"/></linearGradient>'
      + '<radialGradient id="pkW" cx="50%" cy="50%" r="50%"><stop offset=".72" stop-color="#05070a" stop-opacity=".0"/><stop offset=".86" stop-color="#05070a" stop-opacity=".75"/><stop offset="1" stop-color="#05070a" stop-opacity=".2"/></radialGradient>'
      + '</defs></svg>';
    document.body.append(d.firstChild);
  },
  /* a workflow: every step at once, side by side in the signal's order (numbered, an arrow between them), each with a
     live summary of its settings. steps: [{ id, label, sum() → text, body, wide }]; el.extra: a bar above them (shown
     when it holds something visible) */
  flow(key, steps, n0) {   // (n0: the first step's number less one, for a second page of steps; or the steps' own marks)
    const el = h('div', 'pflow'), row = h('div', 'pflowr'); el.extra = h('div', 'pflowx'); el.append(el.extra, row);
    const sums = steps.map((s, i) => {
      const st = h('div', 'pstep' + (s.wide ? ' wide' : '')), hd = h('div', 'psteph'), sm = h('small', '', ''); if (s.fx) st.style.flex = s.fx + ' 1 0';
      hd.append(h('i', '', Array.isArray(n0) ? n0[i] : String(i + 1 + (n0 || 0))), h('b', '', s.label), sm); s.body.classList.add('pstepb'); st.append(hd, s.body); row.append(st); return sm;
    });
    el.upd = () => steps.forEach((s, i) => { const t = s.sum ? s.sum() : ''; if (sums[i].textContent !== t) sums[i].textContent = t; });
    el.upd(); return el;
  },
  // a display in its bezel (a glass sheen over it)
  screen(...kids) { const s = h('div', 'pscr'); s.append(...kids); return s; },
  // a column of the signal's way through the plugin: INPUT at the left, OUTPUT at the right
  rail(title, ...kids) { const r = h('div', 'prail'); r.append(h('div', 'prailh', title), ...kids.filter(Boolean)); return r; },
  /* a segmented switch: o: { items: [[value, label, title?]], get(), set(v), cls } */
  seg(o) {
    const el = h('div', 'pseg' + (o.cls ? ' ' + o.cls : '')); const bs = [];
    for (const [v, lab, tip] of o.items) { const b = h('button', '', lab); if (tip) b.title = tip; b.onclick = () => { if (o.get() !== v) { o.set(v); el.upd(); } }; bs.push([v, b]); el.append(b); }
    el.upd = () => { const c = o.get(); for (const [v, b] of bs) b.classList.toggle('on', v === c); el.classList.toggle('dis', !!(o.dis && o.dis())); };
    el.upd(); return el;
  },
  /* an LED button: o: { label, get(), set(on), title } */
  led(o) {
    const b = h('button', 'pled', ''); b.append(h('i'), h('span', '', o.label)); if (o.title) b.title = o.title;
    b.onclick = () => { o.set(!o.get()); b.upd(); };
    b.upd = () => { b.classList.toggle('on', !!o.get()); b.classList.toggle('dis', !!(o.dis && o.dis())); };
    b.upd(); return b;
  },
  // a labelled group of controls
  sec(title, ...kids) { const s = h('div', 'psec'); if (title) s.append(h('div', 'psh', title)); const r = h('div', 'psr'); r.append(...kids.filter(Boolean)); s.append(r); return s; },
  /* a canvas that keeps its backing store at the screen's pixels (the window's size and zoom included): fit() → ctx in
     CSS pixels, or null when unchanged size is not needed; xy(e) → the pointer in CSS pixels */
  canvas(cls) {
    const cv = h('canvas', cls || ''), g = cv.getContext('2d');
    /* [12-19 こあ「マスタリングプラグイン周りも減らせる負荷は減らしたい」] the size on screen from a ResizeObserver, not read
       on every frame (clientWidth after the play line's DOM changes is a layout forced each frame); the rounded corners
       are the drawing's own (a clip, see PlugH.rclip), the canvas square to the compositor */
    let sz = null; try { new ResizeObserver(() => { sz = null; }).observe(cv); } catch (e) {}
    cv.fit = () => { if (!sz) sz = [cv.clientWidth, cv.clientHeight]; const [W, H] = sz, pw = cv.closest('.pw'), z = pw ? +(pw.style.zoom || 1) : 1, d = (window.devicePixelRatio || 1) * z, bw = Math.round(W * d), bh = Math.round(H * d); if (cv.width !== bw || cv.height !== bh) { cv.width = bw; cv.height = bh; cv._cr = null; } h.rclip(cv, g, bw / Math.max(1, W), bh / Math.max(1, H), W, H); cv.W = W; cv.H = H; return g; };
    cv.xy = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * cv.clientWidth, (e.clientY - r.top) / r.height * cv.clientHeight]; };
    return cv;
  },
  /* meter helpers: dB → 0 – 1 on a meter scaled from lo to 0 (with a gentler top), and the colours */
  mY: (db, lo) => (db <= lo ? 0 : db >= 0 ? 1 : Math.pow((db - lo) / -lo, 1.35)),
  // a level smoother with a peak hold: feed(dB) when a report comes, get() for a frame
  ballistics(fall) {
    const b = { v: -120, pk: -120, pt: 0, cl: false };
    b.feed = (x, t) => { if (x > b.v) b.v = x; if (x > b.pk) { b.pk = x; b.pt = t; } if (x > 0) b.cl = true; };
    b.step = (dt, t) => { b.v = Math.max(-120, b.v - (fall || 26) * dt); if (t - b.pt > 1600) b.pk = Math.max(b.v, b.pk - 30 * dt); };
    return b;
  },
  fmtDb: (v, d) => (v <= -119 ? '−∞' : (v > 0.0049 ? '+' : v < -0.0049 ? '−' : '') + Math.abs(v).toFixed(d == null ? 1 : d)),
  fmtHz: v => (v >= 1000 ? (v / 1000).toFixed(v >= 10000 ? 1 : 2) + ' kHz' : v.toFixed(v < 100 ? 1 : 0) + ' Hz'),
  note: f => { const n = Math.round(12 * Math.log2(f / 440)) + 69, N = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'], c = Math.round((12 * Math.log2(f / 440) + 69 - n) * 100); return N[(n % 12 + 12) % 12] + (Math.floor(n / 12) - 1) + (c ? (c > 0 ? ' +' : ' ') + c + '¢' : ''); },
  /* a parameter edit with the app's undo (scope: 'all' for the project, 'song' for the song): 'start' opens one step that
     'end' closes (a drag), 'move' only changes; anything else is a step of its own. after(live) sends it to the sound */
  edit(scope, fn, ph, after) {
    const A = this.app;
    if (ph === 'start') { if (!this.pend) { A.begin(scope); this.pend = true; } return; }
    if (ph === 'move') { fn(); if (after) after(true); return; }
    if (ph === 'end') { fn(); if (this.pend) { this.pend = false; A.commit(); } if (after) after(false); A.save(); return; }
    if (this.pend) { this.pend = false; A.commit(); }
    A.begin(scope); fn(); A.commit(); if (after) after(false); A.save();
  },
};
window.Plugs = Plugs;
/* a canvas's rounded corners cut by itself: the CSS radius (--cr, read once per size) taken out of the four corners
   (transparent) once the drawing in hand is done (a microtask), the transform set (sx, sy: backing pixels per CSS
   pixel). Four small fills: a clip of the whole drawing to a rounded rectangle would be a mask on every frame */
h.rclip = (cv, g, sx, sy, W, H) => {
  g.setTransform(sx, 0, 0, sy, 0, 0);
  if (cv._cr == null) cv._cr = parseFloat(getComputedStyle(cv).getPropertyValue('--cr')) || 0;
  const r = Math.min(cv._cr, W / 2, H / 2); if (!(r > 0) || cv._rq) return;
  cv._rq = true;
  queueMicrotask(() => {
    cv._rq = false; g.save(); g.setTransform(sx, 0, 0, sy, 0, 0); g.globalCompositeOperation = 'destination-out'; g.globalAlpha = 1; g.beginPath();
    const P = Math.PI;
    g.moveTo(0, 0); g.lineTo(r, 0); g.arc(r, r, r, -P / 2, -P, true); g.closePath();
    g.moveTo(W, 0); g.lineTo(W, r); g.arc(W - r, r, r, 0, -P / 2, true); g.closePath();
    g.moveTo(W, H); g.lineTo(W - r, H); g.arc(W - r, H - r, r, P / 2, 0, true); g.closePath();
    g.moveTo(0, H); g.lineTo(0, H - r); g.arc(r, H - r, r, P, P / 2, true); g.closePath();
    g.fill(); g.restore();
  });
};
window.PlugH = h;
})();
