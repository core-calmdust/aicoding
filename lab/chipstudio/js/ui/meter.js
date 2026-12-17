/* BIT8YTE — the meters (a floating window, opened from the small scope at the top right, the gear menu or P):
     SPECTRUM  1/3-octave LED bands, an FFT curve or a scrolling spectrogram, with a slope to tilt the highs up
     LEVEL     L / R peak and RMS, the loudness M / S bars, peak holds, the max true peak, the over lamp
     PHASE     a goniometer (the Lissajous: mono stands up, wide spreads), the phase correlation and the balance
     LOUDNESS  BS.1770 / EBU R128: momentary, short-term, integrated, LRA, max true peak, PLR, and their last minute
     VU        a pair of needles with a real VU's ballistics (300 ms), 0 VU at a reference level
   The sound is the worklet's output, after the master (what is heard). Light by design: the FFTs are the browser's
   AnalyserNodes, the loudness / true peak / RMS / correlation are counted on every sample by js/meterwk.js, everything
   is drawn on canvases (no page layout changes each frame), the still parts are drawn once a size, and nothing is
   joined to the sound or drawn while the window is closed (silence for a while: the drawing stops too).
   Its place, size, shown parts and options: localStorage 'chipstudio-meter'. */
(function () {
'use strict';
const LS = 'chipstudio-meter', MONO = "'JetBrains Mono', ui-monospace, monospace";
const BANDS = [20, 25, 31.5, 40, 50, 63, 80, 100, 125, 160, 200, 250, 315, 400, 500, 630, 800, 1000, 1250, 1600, 2000, 2500, 3150, 4000, 5000, 6300, 8000, 10000, 12500, 16000, 20000];
const BLBL = ['20', '25', '31', '40', '50', '63', '80', '100', '125', '160', '200', '250', '315', '400', '500', '630', '800', '1k', '1k2', '1k6', '2k', '2k5', '3k1', '4k', '5k', '6k3', '8k', '10k', '12k', '16k', '20k'];
const MODS = ['spec', 'lvl', 'phase', 'loud', 'vu'], MODN = { spec: 'SPECTRUM', lvl: 'LEVEL', phase: 'PHASE', loud: 'LOUDNESS', vu: 'VU' };
// the analyser's dB of a full-scale sine: its peak bin (Blackman: 0.42 / 2) and its power summed over the bins (Σw²/N = 0.3046, / 4)
const CAL_PK = 13.56, CAL_PW = 11.18;
const F_LO = 20, F_HI = 20000, LF = Math.log(F_HI / F_LO);
const pdb = v => v > 1e-13 ? 10 * Math.log10(v) : -130, adb = v => v > 1e-7 ? 20 * Math.log10(v) : -140;
const ABS_G = Math.pow(10, (-70 + 0.691) / 10), lufs = e => e > 0 ? -0.691 + 10 * Math.log10(e) : -Infinity;
// the level scale (dBFS → 0..1 of the height): more room near the top, as a desk's meters
const LVK = [[3, 1.04], [0, 1], [-3, .915], [-6, .835], [-9, .76], [-12, .69], [-18, .565], [-24, .455], [-30, .355], [-40, .215], [-50, .1], [-60, 0]];
const lvF = d => { if (d >= 3) return 1.04; for (let i = 1; i < LVK.length; i++) { const [a, fa] = LVK[i - 1], [b, fb] = LVK[i]; if (d >= b) return fb + (fa - fb) * (d - b) / (a - b); } return 0; };
const C = { bg: '#05080b', ink: '#7c918c', dim: '#4a5a57', grid: 'rgba(160,220,205,.07)', grid2: 'rgba(160,220,205,.13)', ac: '#5ee0c0', amb: '#f2c14e', red: '#ff5b57', unlit: 'rgba(94,224,192,.075)' };
const fmt = (v, d, w) => !isFinite(v) || v < -99 ? '−∞' : (v < 0 ? '−' : v > 0 && w ? '+' : '') + Math.abs(v).toFixed(d == null ? 1 : d);
const mk = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const rr = (g, x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
const off = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, w); c.height = Math.max(1, h); return c; };
// the LED colour of a level (dBFS): teal, amber from −18, red from −6
const ledCol = d => d >= -6 ? C.red : d >= -18 ? C.amb : C.ac;

class Meter {
  constructor(app) {
    this.app = app; this.open = false; this.o = this.load(); this.cv = {}; this.dirty = true; this.lastSig = 0;
    this.reset(true);
    addEventListener('resize', () => { if (this.open) this.place(); });
  }
  load() {
    let o = {}; try { o = JSON.parse(localStorage.getItem(LS) || '{}') || {}; } catch (e) {}
    const d = { w: 1060, h: 600, x: null, y: null, mods: { spec: 1, lvl: 1, phase: 1, loud: 1, vu: 1 }, spec: 'bands', slope: 3, target: -14, vuRef: -18, auto: 1 };
    o = Object.assign(d, o); o.mods = Object.assign({}, d.mods, o.mods); return o;
  }
  save() { clearTimeout(this.svT); this.svT = setTimeout(() => { try { localStorage.setItem(LS, JSON.stringify(this.o)); } catch (e) {} }, 300); }
  toggle() { if (this.open) this.close(); else this.show(); }
  /* ---------- the window ---------- */
  build() {
    const w = this.el = mk('div', 'mtw'); w.hidden = true; w.setAttribute('role', 'dialog');
    const hd = mk('div', 'mth');
    hd.append(mk('i', 'mti', '<svg viewBox="0 0 24 24"><path d="M3 18h18"/><path d="M5 18V11M9 18V6M13 18v-9M17 18V8M21 18v-4" stroke-width="2.4"/></svg>'), mk('b', '', 'METER'));
    const mods = mk('span', 'mtmods');
    for (const k of MODS) { const b = mk('button', 'mtc', MODN[k] === 'LOUDNESS' ? 'LOUD' : MODN[k] === 'SPECTRUM' ? 'SPEC' : MODN[k]); b.dataset.m = k; b.dataset.i18nTitle = 'mtShow'; b.onclick = () => { this.o.mods[k] = this.o.mods[k] ? 0 : 1; if (!MODS.some(m => this.o.mods[m])) this.o.mods[k] = 1; this.save(); this.layout(); }; mods.append(b); }
    const rs = mk('button', 'mtb2', '<svg viewBox="0 0 24 24"><path d="M4 12a8 8 0 1 0 2.4-5.7"/><path d="M4 4v4.5h4.5"/></svg>'); rs.dataset.i18nTitle = 'mtReset'; rs.onclick = () => this.reset();
    const cl = mk('button', 'mtb2', '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>'); cl.dataset.i18nTitle = 'mtClose'; cl.onclick = () => this.close();
    hd.append(mods, mk('span', 'sp'), rs, cl); w.append(hd);
    const body = mk('div', 'mtbody'), r1 = mk('div', 'mtr'), r2 = mk('div', 'mtr');
    this.sec = {};
    const sec = (k, opts) => {
      const s = mk('section', 'mtm m-' + k), hh = mk('header'); hh.append(mk('b', '', MODN[k]));
      if (opts) hh.append(...opts); s.append(hh); this.sec[k] = s; return s;
    };
    const seg = (key, vals, labels, tip) => {
      const g = mk('span', 'mtseg'); if (tip) g.dataset.i18nTitle = tip;
      vals.forEach((v, i) => { const b = mk('button', '', labels[i]); b.dataset.v = v; b.onclick = () => { this.o[key] = v; this.save(); this.segUI(); this.prep(); this.dirty = true; }; g.append(b); });
      g.dataset.k = key; return g;
    };
    const cvw = (k, cls) => { const d = mk('div', 'mtcv' + (cls ? ' ' + cls : '')), c = mk('canvas'); d.append(c); this.cv[k] = { el: c, g: c.getContext('2d'), w: 0, h: 0, dpr: 1 }; return d; };
    const spec = sec('spec', [seg('spec', ['bands', 'fft', 'gram'], ['1/3 OCT', 'FFT', 'GRAM'], 'mtMode'), seg('slope', [0, 3, 4.5], ['0', '3', '4.5 dB/oct'], 'mtSlope')]);
    spec.append(cvw('spec'));
    const lvl = sec('lvl'); lvl.append(cvw('lvl')); this.cv.lvl.el.dataset.i18nTitle = 'mtLvlH'; this.cv.lvl.el.onclick = () => this.reMax();
    const ph = sec('phase', [seg('auto', [1, 0], ['AUTO', '1:1'], 'mtAuto')]);
    const gw = cvw('gon', 'gon'); const ov = mk('canvas', 'ovl'); gw.append(ov); this.cv.gov = { el: ov, g: ov.getContext('2d'), w: 0, h: 0, dpr: 1 };
    ph.append(gw, cvw('cor', 'cor')); this.cv.cor.el.parentNode.dataset.i18nTitle = 'mtCorr';
    const loud = sec('loud', [seg('target', [-23, -16, -14, -9], ['−23', '−16', '−14', '−9 LUFS'], 'mtTarget')]); loud.append(cvw('loud'));
    const vu = sec('vu', [seg('vuRef', [-20, -18, -14, -12], ['−20', '−18', '−14', '−12 dBFS'], 'mtVuRef')]); vu.append(cvw('vu'));
    r1.append(spec, lvl, ph); r2.append(loud, vu); body.append(r1, r2); this.rows = [r1, r2]; w.append(body);
    const rz = mk('div', 'mtrz'); w.append(rz);
    document.body.append(w);
    this.drag(hd, false); this.drag(rz, true);
    // the canvases' sizes, watched (never read from the layout while drawing)
    this.ro = new ResizeObserver(es => { for (const e of es) { const c = Object.values(this.cv).find(c => c.el.parentNode === e.target); if (c) this.size(c, e.contentRect); else if (e.target === r1 || e.target === r2) this.rowSize(); } this.prep(); this.dirty = true; });
    for (const k in this.cv) if (k !== 'gov') this.ro.observe(this.cv[k].el.parentNode);
    this.ro.observe(r1); this.ro.observe(r2);
    this.segUI(); this.applyLang();
  }
  applyLang() { if (!this.el) return; const T = window.T; this.el.querySelectorAll('[data-i18n-title]').forEach(e => { e.title = T(e.dataset.i18nTitle); }); this.el.setAttribute('aria-label', T('k_meter')); }
  segUI() {
    this.el.querySelectorAll('.mtseg').forEach(g => { for (const b of g.children) b.classList.toggle('on', String(this.o[g.dataset.k]) === b.dataset.v); });
    this.el.querySelectorAll('.mtc').forEach(b => b.classList.toggle('on', !!this.o.mods[b.dataset.m]));
  }
  size(c, r) {
    const dpr = Math.min(2, devicePixelRatio || 1), W = Math.max(1, Math.round(r.width * dpr)), H = Math.max(1, Math.round(r.height * dpr));
    c.dpr = dpr; c.w = r.width; c.h = r.height;
    if (c.el.width !== W || c.el.height !== H) { c.el.width = W; c.el.height = H; }
    if (c === this.cv.gon) { const o = this.cv.gov; o.dpr = dpr; o.w = r.width; o.h = r.height; o.el.width = W; o.el.height = H; }
  }
  // the phase and VU parts keep their shape: their widths follow the row's height
  rowSize() {
    const [r1, r2] = this.rows, h1 = r1.clientHeight, h2 = r2.clientHeight;
    this.sec.phase.style.width = Math.round(Math.max(170, Math.min(380, h1 * 0.8))) + 'px';
    this.sec.vu.style.width = Math.round(Math.max(300, Math.min(700, (h2 - 30) * 2.9))) + 'px';
  }
  layout() {
    const M = this.o.mods;
    for (const k of MODS) this.sec[k].hidden = !M[k];
    this.rows[0].hidden = !(M.spec || M.lvl || M.phase); this.rows[1].hidden = !(M.loud || M.vu);
    // a row without its wide part: the narrow ones share the row
    this.rows[0].classList.toggle('nowide', !M.spec); this.rows[1].classList.toggle('nowide', !M.loud);
    this.segUI(); this.dirty = true;
  }
  place() {
    const o = this.o, W = innerWidth, H = innerHeight;
    const w = Math.max(520, Math.min(o.w, W - 16)), h = Math.max(320, Math.min(o.h, H - 16));
    let x = o.x == null ? W - w - 24 : o.x, y = o.y == null ? 70 : o.y;
    x = Math.max(8 - w + 120, Math.min(W - 120, x)); y = Math.max(0, Math.min(H - 44, y));
    Object.assign(this.el.style, { left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px' });
  }
  drag(el, resize) {
    el.addEventListener('pointerdown', e => {
      if (e.button !== 0 || (!resize && e.target.closest('button'))) return;
      e.preventDefault(); el.setPointerCapture(e.pointerId);
      const r = this.el.getBoundingClientRect(), x0 = e.clientX, y0 = e.clientY;
      const mv = ev => {
        const dx = ev.clientX - x0, dy = ev.clientY - y0;
        if (resize) { this.o.w = Math.max(520, Math.round(r.width + dx)); this.o.h = Math.max(320, Math.round(r.height + dy)); }
        else { this.o.x = Math.round(r.left + dx); this.o.y = Math.round(r.top + dy); }
        this.place();
      };
      const up = () => { el.removeEventListener('pointermove', mv); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up); this.save(); };
      el.addEventListener('pointermove', mv); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    });
  }
  async show() {
    if (!this.el) this.build();
    this.open = true; this.el.hidden = false; this.place(); this.layout(); this.dirty = true;
    const sb = document.getElementById('scope'); if (sb) sb.classList.add('on');
    if (!this.raf) this.raf = requestAnimationFrame(t => this.frame(t));
    const A = this.app.audio; A.init(); const ok = await A.ready;
    if (!ok || !this.open) return;
    await this.join();
  }
  close() {
    this.open = false; if (this.el) this.el.hidden = true;
    const sb = document.getElementById('scope'); if (sb) sb.classList.remove('on');
    this.part();
  }
  /* ---------- the sound: the analysers and the meters' worklet, joined to the output only while open ---------- */
  async join() {
    const A = this.app.audio, ctx = A.ctx, src = A.node; if (!ctx || !src) return;
    if (!this.an || this.an.context !== ctx) {
      this.an = ctx.createAnalyser(); this.an.fftSize = 8192; this.an.smoothingTimeConstant = 0; this.an.minDecibels = -160; this.an.maxDecibels = 0;
      this.sp = ctx.createChannelSplitter(2);
      this.aL = ctx.createAnalyser(); this.aR = ctx.createAnalyser(); for (const a of [this.aL, this.aR]) { a.fftSize = 2048; a.smoothingTimeConstant = 0; }
      this.sp.connect(this.aL, 0); this.sp.connect(this.aR, 1);
      this.fd = new Float32Array(this.an.frequencyBinCount).fill(-160); this.tL = new Float32Array(2048); this.tR = new Float32Array(2048);
      this.sr = ctx.sampleRate; this.prep();
    }
    if (!this.wk) {
      if (!this.wkP) this.wkP = ctx.audioWorklet.addModule('js/meterwk.js?v=' + (window.CS_V || 1));
      try { await this.wkP; } catch (e) { console.warn('meter worklet', e); return; }
      this.wk = new AudioWorkletNode(ctx, 'b8-meter', { numberOfInputs: 1, numberOfOutputs: 1, outputChannelCount: [1], channelCount: 2, channelCountMode: 'explicit', channelInterpretation: 'discrete' });
      this.wk.port.onmessage = e => this.block(e.data);
    }
    if (!this.open || this.joined) return;
    src.connect(this.an); src.connect(this.sp); src.connect(this.wk); this.wk.connect(ctx.destination); this.joined = true;
  }
  part() {
    if (!this.joined) return; const src = this.app.audio.node;
    try { src.disconnect(this.an); src.disconnect(this.sp); src.disconnect(this.wk); this.wk.disconnect(); } catch (e) {}
    this.joined = false;
  }
  /* [12-17 こあ] the sound made again (a new latency, Audio.setLatency): what hung on the old context goes, and an
     open window joins the new one */
  rejoin() {
    this.joined = false; this.wk = this.wkP = null;   // (the analysers stay to draw from until join makes new ones)
    const r = this.app.audio.ready; if (this.open && r) r.then(ok => { if (ok && this.open) this.join(); });
  }
  /* ---------- the numbers ---------- */
  reset(all) {
    const N = 150;   // 3 s of 20 ms blocks
    if (all || !this.ke) { this.ke = new Float64Array(N); this.sl = new Float64Array(N); this.srr = new Float64Array(N); this.lr = new Float64Array(N); this.nn = new Float64Array(N); this.bi = 0; this.bc = 0; this.hS = new Float32Array(600).fill(-Infinity); this.hM = new Float32Array(600).fill(-Infinity); this.hi = 0; }
    this.ints = []; this.sts = []; this.I = -Infinity; this.LRA = 0; this.reMax(); this.dirty = true;
  }
  // the maxima (the level boxes, M max, the over lamp): a click on the levels, the reset button, a play
  reMax() { this.tpMax = [0, 0]; this.mMax = -Infinity; this.overT = 0; this.over = 0; this.pkH = [[-140, 0], [-140, 0]]; this.dirty = true; }
  onPlay() { if (this.open) { this.ints = []; this.sts = []; this.I = -Infinity; this.LRA = 0; this.reMax(); } }
  // the master's peak before its soft knee (the mixer's own): over 1 is clipping that the knee bends
  pre(pk) { if (!pk || !this.open) return; const v = Math.max(pk[0], pk[1]); if (v > 1) { this.over = Math.max(this.over, v); this.overT = performance.now(); } }
  block(b) {
    const i = this.bi; this.ke[i] = b[0]; this.sl[i] = b[2]; this.srr[i] = b[3]; this.lr[i] = b[4]; this.nn[i] = b[11];
    this.bi = (i + 1) % this.ke.length; this.bc++;
    const fp = this.fpk || (this.fpk = new Float64Array(6));
    if (b[5] > fp[0]) fp[0] = b[5]; if (b[6] > fp[1]) fp[1] = b[6]; if (b[7] > fp[2]) fp[2] = b[7]; if (b[8] > fp[3]) fp[3] = b[8];
    fp[4] = b[9] / b[11]; fp[5] = b[10] / b[11];   // the VU's drive: the last block's rectified average
    if (b[7] > this.tpMax[0]) this.tpMax[0] = b[7]; if (b[8] > this.tpMax[1]) this.tpMax[1] = b[8];
    if (b[5] > 1e-5 || b[6] > 1e-5) this.lastSig = performance.now();
    if (this.bc % 5) return;
    // every 100 ms: the momentary (400 ms) and short-term (3 s) loudness, kept for the integrated, the LRA and the graph
    const M = this.win(20), S = this.win(150);
    this.M = lufs(M); this.S = lufs(S); if (this.M > this.mMax) this.mMax = this.M;
    this.hM[this.hi] = this.M; this.hS[this.hi] = this.S; this.hi = (this.hi + 1) % this.hS.length;
    if (this.app.playing) {
      if (M > ABS_G) this.ints.push(M);
      if (this.bc >= 150 && S > ABS_G) this.sts.push(S);
      this.I = this.gate(this.ints);
      if (this.bc % 50 === 0) this.LRA = this.lra(this.sts);
    }
  }
  win(k) { const N = this.ke.length; let e = 0, n = 0; for (let j = 1; j <= k; j++) { const i = (this.bi - j + N) % N; e += this.ke[i]; n += this.nn[i]; } return n ? e / n : 0; }
  sum(a, k) { const N = a.length; let s = 0, n = 0; for (let j = 1; j <= k; j++) { const i = (this.bi - j + N) % N; s += a[i]; n += this.nn[i]; } return n ? s / n : 0; }
  gate(L) {
    if (!L.length) return -Infinity; let s = 0; for (const e of L) s += e; const rel = s / L.length * 0.1;
    s = 0; let c = 0; for (const e of L) if (e > rel) { s += e; c++; } return c ? lufs(s / c) : -Infinity;
  }
  // EBU Tech 3342: the short-term values over the gates (−70 LUFS, 20 LU under their mean), 10th to 95th percentile
  lra(L) {
    if (L.length < 10) return 0; let s = 0; for (const e of L) s += e; const rel = s / L.length * 0.01;
    const v = []; for (const e of L) if (e > rel) v.push(lufs(e)); if (v.length < 2) return 0; v.sort((a, b) => a - b);
    const q = p => v[Math.min(v.length - 1, Math.max(0, Math.round(p * (v.length - 1))))]; return q(0.95) - q(0.1);
  }
  /* ---------- what each size needs: the scales, the still pictures ---------- */
  prep() {
    if (!this.el || !this.open) return;
    for (const k of ['spec', 'lvl', 'gon', 'cor', 'loud', 'vu']) { const c = this.cv[k]; if (c && c.w) c.bg = null; }
    this.spX = null; this.gramC = null;
  }
  /* ---------- drawing ---------- */
  frame(t) {
    this.raf = this.open ? requestAnimationFrame(t2 => this.frame(t2)) : 0;
    if (!this.open || document.hidden) return;
    const dt = this.lastT ? Math.min(0.1, (t - this.lastT) / 1000) : 1 / 60; this.lastT = t;
    // silence for 2 s, nothing left falling: the picture stays as it is and nothing is drawn
    const live = performance.now() - this.lastSig < 4000;
    if (!live && !this.dirty) return;
    this.dirty = false;
    const M = this.o.mods, fp = this.fpk || new Float64Array(6);
    if (this.an && (M.spec)) this.an.getFloatFrequencyData(this.fd);
    if (this.aL && M.phase) { this.aL.getFloatTimeDomainData(this.tL); this.aR.getFloatTimeDomainData(this.tR); }
    this.now = performance.now();
    if (M.spec) this.drawSpec(dt);
    if (M.lvl) this.drawLvl(dt, fp);
    if (M.phase) this.drawPhase(dt);
    if (M.loud) this.drawLoud();
    if (M.vu) this.drawVu(dt, fp);
    fp[0] = fp[1] = fp[2] = fp[3] = 0;
  }
  ctx(c) { const g = c.g; g.setTransform(c.dpr, 0, 0, c.dpr, 0, 0); return g; }
  /* SPECTRUM */
  specGeo(c) {
    const L = 30, B = 17, T = 6, R = 6; return { L, T, W: Math.max(10, c.w - L - R), H: Math.max(10, c.h - T - B) };
  }
  fx(f, W) { return Math.log(f / F_LO) / LF * W; }
  drawSpec(dt) {
    const c = this.cv.spec; if (!c.w || !this.fd) return; const mode = this.o.spec, G = this.specGeo(c);
    if (!c.bg || c.bgM !== mode) { c.bg = this.specBg(c, G, mode); c.bgM = mode; }
    const g = this.ctx(c); g.clearRect(0, 0, c.w, c.h); g.drawImage(c.bg, 0, 0, c.w, c.h);
    if (mode === 'bands') this.specBands(g, G, dt, c);
    else if (mode === 'fft') this.specFft(g, G, dt, c);
    else this.specGram(g, G, c);
  }
  dbRange() { return this.o.spec === 'bands' ? [-60, 0] : [-96, 0]; }
  specBg(c, G, mode) {
    const cv = off(c.el.width, c.el.height), g = cv.getContext('2d'); g.scale(c.dpr, c.dpr);
    const { L, T, W, H } = G, [lo, hi] = this.dbRange();
    rr(g, L, T, W, H, 4); g.fillStyle = C.bg; g.fill();
    g.font = '600 9.5px ' + MONO; g.textBaseline = 'middle'; g.textAlign = 'right';
    if (mode !== 'gram') {
      const st = (mode === 'bands' ? 10 : 12) * (H < 150 ? 2 : 1);
      for (let d = hi; d >= lo; d -= st) { const y = T + (hi - d) / (hi - lo) * H; g.fillStyle = d === hi ? C.grid2 : C.grid; g.fillRect(L, Math.round(y), W, 1); g.fillStyle = C.ink; g.fillText(d === 0 ? '0' : '−' + (-d), L - 5, Math.min(T + H - 4, Math.max(T + 4, y))); }
    }
    g.textAlign = 'center'; g.textBaseline = 'alphabetic';
    if (mode === 'bands') {
      const n = BANDS.length, bw = W / n, seg = this.segOf(H, lo, hi);
      for (let i = 0; i < n; i++) {
        const x = L + i * bw + 1.5, w = bw - 3;
        for (let k = 0; k < seg.n; k++) { g.fillStyle = C.unlit; g.fillRect(x, T + H - (k + 1) * seg.px + 1, w, seg.px - 1.2); }
        if (i % 2 === 0 || bw > 26) { g.fillStyle = C.ink; g.fillText(BLBL[i], L + (i + 0.5) * bw, T + H + 13); }
      }
      // the lit picture: every segment lit in its level's colour (drawn through a clip per band each frame)
      const lit = off(c.el.width, c.el.height), q = lit.getContext('2d'); q.scale(c.dpr, c.dpr);
      for (let i = 0; i < n; i++) {
        const x = L + i * bw + 1.5, w = bw - 3;
        for (let k = 0; k < seg.n; k++) { const d = lo + (k + 0.5) * seg.db; q.fillStyle = ledCol(d); q.fillRect(x, T + H - (k + 1) * seg.px + 1, w, seg.px - 1.2); }
      }
      // a soft sheen across the LEDs
      q.globalCompositeOperation = 'source-atop'; const sh = q.createLinearGradient(0, T, 0, T + H); sh.addColorStop(0, 'rgba(255,255,255,.18)'); sh.addColorStop(1, 'rgba(0,0,0,.12)'); q.fillStyle = sh; q.fillRect(L, T, W, H);
      c.lit = lit; c.seg = seg;
    } else if (mode === 'gram') {
      g.fillStyle = C.ink; g.textAlign = 'right'; g.fillText('NOW', L + W, T + H + 13); g.textAlign = 'left';
      g.fillText('−' + Math.round(W * c.dpr / 60) + ' s', L, T + H + 13);
      const ar = g.createLinearGradient(L + 60, 0, L + W - 40, 0); ar.addColorStop(0, 'rgba(160,220,205,0)'); ar.addColorStop(1, 'rgba(160,220,205,.25)'); g.fillStyle = ar; g.fillRect(L + 60, T + H + 9, W - 100, 1);
    } else {
      for (const f of [50, 100, 200, 500, 1000, 2000, 5000, 10000]) { const x = L + this.fx(f, W); g.fillStyle = C.grid; g.fillRect(Math.round(x), T, 1, H); }
      for (const f of [20, 30, 40, 60, 80, 300, 400, 600, 700, 800, 900, 3000, 4000, 6000, 7000, 8000, 9000]) { const x = L + this.fx(f, W); g.fillStyle = 'rgba(160,220,205,.035)'; g.fillRect(Math.round(x), T, 1, H); }
      g.fillStyle = C.ink; let lx = -99;
      for (const [f, s] of [[20, '20'], [50, '50'], [100, '100'], [200, '200'], [500, '500'], [1000, '1k'], [2000, '2k'], [5000, '5k'], [10000, '10k'], [20000, '20k']]) { const x = Math.max(L + 8, Math.min(L + W - 10, L + this.fx(f, W))); if (x - lx < 30) continue; g.fillText(s, x, T + H + 13); lx = x; }
    }
    return cv;
  }
  // LED segments: 1, 1.5, 2 or 3 dB each, never under 4 px
  segOf(H, lo, hi) { for (const db of [1, 1.5, 2, 3, 4]) { const n = Math.round((hi - lo) / db), px = H / n; if (px >= 4 || db === 4) return { db, n, px }; } }
  // the analyser's bins as dB, with the slope (tilted round 1 kHz), at a bin position (fractional: between two bins)
  binDb(p) { const fd = this.fd, i = Math.floor(p), f = p - i; const a = fd[Math.max(0, Math.min(fd.length - 1, i))], b = fd[Math.max(0, Math.min(fd.length - 1, i + 1))]; return (isFinite(a) ? a : -160) * (1 - f) + (isFinite(b) ? b : -160) * f; }
  slope(f) { return this.o.slope ? this.o.slope * Math.log2(f / 1000) : 0; }
  specBands(g, G, dt, c) {
    const n = BANDS.length, hz = this.sr / this.an.fftSize, fd = this.fd, [lo, hi] = this.dbRange();
    if (!this.bv || this.bv.length !== n) { this.bv = new Float32Array(n).fill(-140); this.bh = new Float32Array(n).fill(-140); this.bt = new Float32Array(n); }
    const { L, T, W, H } = G, bw = W / n, seg = c.seg;
    for (let i = 0; i < n; i++) {
      const fc = BANDS[i], f0 = fc / 1.122462, f1 = Math.min(this.sr / 2, fc * 1.122462);
      // the band's power: its bins (the edge bins in part), or its strongest bin when it is narrower than the bins
      const b0 = f0 / hz, b1 = f1 / hz; let p = 0, mx = -160;
      for (let k = Math.floor(b0); k <= Math.ceil(b1) && k < fd.length; k++) {
        const ov = Math.min(b1, k + 0.5) - Math.max(b0, k - 0.5); if (ov <= 0) continue;
        const d = fd[k]; if (!isFinite(d)) continue; p += Math.pow(10, d / 10) * Math.min(1, ov); if (d > mx) mx = d;
      }
      let v = Math.max(pdb(p) + CAL_PW, (b1 - b0 < 2 ? this.binDb(fc / hz) : mx) + CAL_PK) + this.slope(fc);
      if (fc > this.sr / 2) v = -140;
      // ballistics: up at once, down 26 dB/s; the hold: 1.4 s, then 14 dB/s
      const cur = this.bv[i] = Math.max(v, this.bv[i] - 26 * dt);
      if (cur >= this.bh[i]) { this.bh[i] = cur; this.bt[i] = this.now; } else if (this.now - this.bt[i] > 1400) this.bh[i] = Math.max(cur, this.bh[i] - 14 * dt);
      const x = L + i * bw, k = Math.max(0, Math.min(seg.n, Math.ceil((cur - lo) / seg.db - 0.15)));
      if (k > 0) { const y = T + H - k * seg.px; g.drawImage(c.lit, x * c.dpr, y * c.dpr, bw * c.dpr, k * seg.px * c.dpr, x, y, bw, k * seg.px); }
      const kh = Math.min(seg.n, Math.ceil((this.bh[i] - lo) / seg.db - 0.15));
      if (kh > 0 && kh > k) { const y = T + H - kh * seg.px + 1; g.fillStyle = this.bh[i] >= -6 ? C.red : '#ffe08a'; g.fillRect(x + 1.5, y, bw - 3, seg.px - 1.2); }
    }
  }
  // the columns of the curve: the bins each pixel covers (a pixel over many bins takes their strongest)
  colMap(W, n) {
    const hz = this.sr / this.an.fftSize, A = new Float32Array(n + 1);
    for (let x = 0; x <= n; x++) A[x] = F_LO * Math.exp(x / n * LF) / hz;
    return A;
  }
  colVal(A, x) {
    const b0 = A[x], b1 = A[x + 1], fd = this.fd;
    if (b1 - b0 < 1) return this.binDb((b0 + b1) / 2);
    let m = -160; for (let k = Math.floor(b0); k < Math.ceil(b1) && k < fd.length; k++) { const d = fd[k]; if (d > m) m = d; } return m;
  }
  specFft(g, G, dt, c) {
    const { L, T, W, H } = G, n = Math.max(32, Math.round(W / 2)), [lo, hi] = this.dbRange();
    if (!this.spX || this.spX.n !== n) { this.spX = { n, A: this.colMap(W, n), v: new Float32Array(n).fill(-160), h: new Float32Array(n).fill(-160), t: new Float32Array(n) }; }
    const S = this.spX, hz = this.sr / this.an.fftSize, Y = d => T + Math.max(0, Math.min(1, (hi - d) / (hi - lo))) * H;
    for (let x = 0; x < n; x++) {
      const f = (S.A[x] + S.A[x + 1]) / 2 * hz, v = this.colVal(S.A, x) + CAL_PK + this.slope(f);
      S.v[x] = Math.max(v, S.v[x] - 40 * dt);
      if (S.v[x] >= S.h[x]) { S.h[x] = S.v[x]; S.t[x] = this.now; } else if (this.now - S.t[x] > 1600) S.h[x] = Math.max(S.v[x], S.h[x] - 12 * dt);
    }
    // a light smoothing across neighbours for the picture (the numbers stay as measured)
    const sx = x => L + (x + 0.5) / n * W;
    g.save(); g.beginPath(); g.rect(L, T, W, H); g.clip();
    g.beginPath(); g.moveTo(L, T + H);
    for (let x = 0; x < n; x++) g.lineTo(sx(x), Y(S.v[x]));
    g.lineTo(L + W, T + H); g.closePath();
    if (!c.fill || c.fillH !== H) { const gr = g.createLinearGradient(0, T, 0, T + H); gr.addColorStop(0, 'rgba(255,120,110,.55)'); gr.addColorStop(0.22, 'rgba(242,193,78,.42)'); gr.addColorStop(0.45, 'rgba(94,224,192,.34)'); gr.addColorStop(1, 'rgba(94,224,192,.03)'); c.fill = gr; c.fillH = H; }
    g.fillStyle = c.fill; g.fill();
    g.beginPath(); for (let x = 0; x < n; x++) { const y = Y(S.v[x]); if (x) g.lineTo(sx(x), y); else g.moveTo(sx(x), y); }
    g.lineJoin = 'round'; g.strokeStyle = 'rgba(94,224,192,.22)'; g.lineWidth = 4; g.stroke(); g.strokeStyle = '#a8f5e2'; g.lineWidth = 1.3; g.stroke();
    g.beginPath(); for (let x = 0; x < n; x++) { const y = Y(S.h[x]); if (x) g.lineTo(sx(x), y); else g.moveTo(sx(x), y); }
    g.strokeStyle = 'rgba(242,193,78,.75)'; g.lineWidth = 1; g.setLineDash([2, 3]); g.stroke(); g.setLineDash([]);
    g.restore();
  }
  // the spectrogram: one column a frame into a ring (an off-screen picture), shown as its two halves
  specGram(g, G, c) {
    const { L, T, W, H } = G, d = c.dpr, PW = Math.max(8, Math.round(W * d)), PH = Math.max(8, Math.round(H * d));
    if (!this.gramC || this.gramC.width !== PW || this.gramC.height !== PH) {
      this.gramC = off(PW, PH); const q = this.gramC.getContext('2d'); q.fillStyle = C.bg; q.fillRect(0, 0, PW, PH); this.gx = 0;
      this.gramCol = q.createImageData(1, PH); this.gramA = this.colMap(PH, PH);
      if (!this.LUT) this.LUT = this.lut();
    }
    const q = this.gramC.getContext('2d'), col = this.gramCol.data, A = this.gramA, hz = this.sr / this.an.fftSize, LUT = this.LUT;
    for (let y = 0; y < PH; y++) {
      const x = PH - 1 - y, f = (A[x] + A[x + 1]) / 2 * hz, v = this.colVal(A, x) + CAL_PK + this.slope(f);
      const k = Math.max(0, Math.min(255, Math.round((v + 100) / 90 * 255))) * 3, o = y * 4;
      col[o] = LUT[k]; col[o + 1] = LUT[k + 1]; col[o + 2] = LUT[k + 2]; col[o + 3] = 255;
    }
    q.putImageData(this.gramCol, this.gx, 0); this.gx = (this.gx + 1) % PW;
    // newest at the right: the ring from gx on, then from 0 to gx
    const a = PW - this.gx;
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
    g.drawImage(this.gramC, this.gx, 0, a, PH, Math.round(L * d), Math.round(T * d), a, PH);
    if (this.gx) g.drawImage(this.gramC, 0, 0, this.gx, PH, Math.round(L * d) + a, Math.round(T * d), this.gx, PH);
    g.restore();
    // the frequency marks over it
    g.font = '600 9.5px ' + MONO; g.textAlign = 'right'; g.textBaseline = 'middle';
    for (const [f, s] of [[50, '50'], [100, '100'], [200, '200'], [500, '500'], [1000, '1k'], [2000, '2k'], [5000, '5k'], [10000, '10k']]) {
      const y = T + H - this.fx(f, H); g.fillStyle = 'rgba(255,255,255,.16)'; g.fillRect(L, Math.round(y), 6, 1); g.fillStyle = C.ink; g.fillText(s, L - 4, y);
    }
  }
  // the spectrogram's colours: night, deep teal, the accent, amber, white
  lut() {
    const S = [[0, [5, 8, 11]], [0.25, [14, 40, 52]], [0.48, [28, 120, 108]], [0.66, [94, 224, 192]], [0.84, [242, 193, 78]], [0.94, [255, 110, 90]], [1, [255, 245, 235]]];
    const o = new Uint8Array(256 * 3);
    for (let i = 0; i < 256; i++) { const t = i / 255; let j = 1; while (j < S.length - 1 && S[j][0] < t) j++; const [a, ca] = S[j - 1], [b, cb] = S[j], f = (t - a) / (b - a); for (let k = 0; k < 3; k++) o[i * 3 + k] = Math.round(ca[k] + (cb[k] - ca[k]) * f); }
    return o;
  }
  /* LEVEL */
  lvlGeo(c) {
    // L R | the scale | M S
    const T = 36, B = 18, H = Math.max(20, c.h - T - B), sc = 24, pad = 6, bw = Math.max(9, Math.min(24, (c.w - 16 - sc - 2 * pad) / 4.6)), gap = Math.max(3, Math.round(bw * 0.3));
    const x0 = Math.round((c.w - (4 * bw + 2 * gap + sc + 2 * pad)) / 2), x2 = x0 + 2 * bw + gap + 2 * pad + sc;
    return { T, H, bw, xs: [x0, x0 + bw + gap, x2, x2 + bw + gap], scx: x0 + 2 * bw + gap + pad + sc / 2 };
  }
  lvlBg(c, G) {
    const cv = off(c.el.width, c.el.height), g = cv.getContext('2d'); g.scale(c.dpr, c.dpr);
    const { T, H, bw, xs, scx } = G, Y = d => T + H - lvF(d) * H, tg = this.o.target;
    g.font = '600 9.5px ' + MONO; g.textAlign = 'center'; g.textBaseline = 'middle';
    let ly = -99; for (const d of [0, -3, -6, -9, -12, -18, -24, -30, -40, -50, -60]) { const y = Y(d); if (y - ly < 11) continue; ly = y; g.fillStyle = C.ink; g.fillText(d ? '−' + (-d) : '0', scx, y); g.fillStyle = C.grid2; g.fillRect(xs[1] + bw + 2, Math.round(y), 4, 1); g.fillRect(xs[2] - 6, Math.round(y), 4, 1); }
    xs.forEach((x, i) => {
      rr(g, x - 1.5, T - 1.5, bw + 3, H + 3, 3); g.fillStyle = '#020405'; g.fill(); g.strokeStyle = 'rgba(255,255,255,.07)'; g.lineWidth = 1; g.stroke();
      for (let y = T + H; y > T; y -= 3) { g.fillStyle = C.unlit; g.fillRect(x, y - 2, bw, 2); }
      g.fillStyle = i < 2 ? '#b9c6d3' : '#9fd8c8'; g.font = '700 10.5px ' + MONO; g.fillText(['L', 'R', 'M', 'S'][i], x + bw / 2, T + H + 11);
    });
    // the target on the loudness bars
    const yt = Y(tg); g.fillStyle = '#e8edf2'; for (const x of [xs[2], xs[3]]) { g.beginPath(); g.moveTo(x - 5, yt - 4); g.lineTo(x - 1, yt); g.lineTo(x - 5, yt + 4); g.fill(); }
    // the lit pictures: dBFS colours for L / R, loudness against the target for M / S (blue-green under, green at, amber, red over)
    const lit = off(c.el.width, c.el.height), q = lit.getContext('2d'); q.scale(c.dpr, c.dpr);
    xs.forEach((x, i) => {
      for (let y = T + H; y > T; y -= 3) {
        const f = (T + H - y + 1) / H; let d = 0; for (let j = 1; j < LVK.length; j++) { if (f >= LVK[j][1]) { const [a, fa] = LVK[j - 1], [b, fb] = LVK[j]; d = b + (a - b) * (f - fb) / (fa - fb); break; } }
        q.fillStyle = i < 2 ? ledCol(d) : d > tg + 3 ? C.red : d > tg + 1 ? C.amb : d > tg - 2 ? '#7ef0a0' : '#3fb7c8'; q.fillRect(x, y - 2, bw, 2);
      }
    });
    q.globalCompositeOperation = 'source-atop'; const sh = q.createLinearGradient(0, 0, c.w, 0); sh.addColorStop(0, 'rgba(255,255,255,.0)'); sh.addColorStop(0.5, 'rgba(255,255,255,.1)'); sh.addColorStop(1, 'rgba(0,0,0,.0)'); q.fillStyle = sh; q.fillRect(0, T, c.w, H);
    c.lit = lit; return cv;
  }
  drawLvl(dt, fp) {
    const c = this.cv.lvl; if (!c.w) return; const G = this.lvlGeo(c);
    if (!c.bg) c.bg = this.lvlBg(c, G);
    const g = this.ctx(c); g.clearRect(0, 0, c.w, c.h); g.drawImage(c.bg, 0, 0, c.w, c.h);
    const { T, H, bw, xs } = G, Y = d => T + H - Math.max(0, Math.min(1.0, lvF(d))) * H;
    // peaks fall 20 dB in 1.7 s (IEC 60268-18), RMS over 300 ms
    const pk = this.pk || (this.pk = [-140, -140]), rms = [adb(Math.sqrt(this.sum(this.sl, 15))), adb(Math.sqrt(this.sum(this.srr, 15)))];
    for (let ch = 0; ch < 2; ch++) {
      const v = adb(fp[ch]); pk[ch] = Math.max(v, pk[ch] - 11.8 * dt);
      const H2 = this.pkH[ch]; if (pk[ch] >= H2[0]) { H2[0] = pk[ch]; H2[1] = this.now; } else if (this.now - H2[1] > 2000) H2[0] = Math.max(pk[ch], H2[0] - 18 * dt);
      const x = xs[ch], yp = Y(pk[ch]), yr = Y(rms[ch]);
      const top = (y) => Math.round((y - T) / 3) * 3 + T;
      // the peak part dimmer, the RMS solid under it
      if (yp < T + H) { g.globalAlpha = 0.45; const y = top(yp); g.drawImage(c.lit, x * c.dpr, y * c.dpr, bw * c.dpr, (T + H - y) * c.dpr, x, y, bw, T + H - y); g.globalAlpha = 1; }
      if (yr < T + H) { const y = top(yr); g.drawImage(c.lit, x * c.dpr, y * c.dpr, bw * c.dpr, (T + H - y) * c.dpr, x, y, bw, T + H - y); }
      if (H2[0] > -60) { const y = Y(H2[0]); g.fillStyle = H2[0] >= -0.1 ? C.red : '#f4f7fa'; g.fillRect(x, Math.round(y) - 1, bw, 2); }
    }
    for (let j = 0; j < 2; j++) {
      const v = j ? this.S : this.M, x = xs[2 + j];
      if (isFinite(v) && v > -60) { const y = Math.round((Y(v) - T) / 3) * 3 + T; g.drawImage(c.lit, x * c.dpr, y * c.dpr, bw * c.dpr, (T + H - y) * c.dpr, x, y, bw, T + H - y); }
    }
    if (isFinite(this.mMax) && this.mMax > -60) { const y = Y(this.mMax); g.fillStyle = '#f4f7fa'; g.fillRect(xs[2], Math.round(y) - 1, bw, 2); }
    // the boxes on top: the max true peak of each side (red over 0 dBTP), the over lamp between, M / S now
    g.font = '700 11px ' + MONO; g.textAlign = 'center'; g.textBaseline = 'middle';
    const box = (x, w, s, hot, lab) => { rr(g, x, 3, w, 26, 4); g.fillStyle = hot ? 'rgba(255,91,87,.2)' : '#070b0e'; g.fill(); g.strokeStyle = hot ? 'rgba(255,91,87,.7)' : 'rgba(255,255,255,.09)'; g.lineWidth = 1; g.stroke(); g.fillStyle = hot ? '#ffd3cf' : '#e6ebf2'; g.font = '700 11px ' + MONO; g.fillText(s, x + w / 2, 20); g.fillStyle = C.dim; g.font = '600 7.5px ' + MONO; g.fillText(lab, x + w / 2, 9); };
    const tp = this.tpMax.map(adb), w2 = xs[1] + bw - xs[0] + 6, w3 = xs[3] + bw - xs[2] + 6;
    box(xs[0] - 3, w2, fmt(Math.max(tp[0], tp[1]), 1, 1), Math.max(tp[0], tp[1]) > -0.05, 'TP MAX');
    box(xs[2] - 3, w3, fmt(this.M, 1), isFinite(this.M) && this.M > this.o.target + 3, 'M LUFS');
    const lampOn = this.now - this.overT < 1600; g.beginPath(); g.arc((xs[1] + bw + xs[2]) / 2, 16, 5, 0, 7);
    g.fillStyle = lampOn ? C.red : '#2a1615'; g.fill(); if (lampOn) { g.fillStyle = 'rgba(255,91,87,.25)'; g.beginPath(); g.arc((xs[1] + bw + xs[2]) / 2, 16, 10, 0, 7); g.fill(); }
  }
  /* PHASE */
  drawPhase(dt) {
    const c = this.cv.gon, o = this.cv.gov; if (!c.w || !this.tL) return;
    const S = Math.min(c.w, c.h), cx = c.w / 2, cy = c.h / 2, R = S / 2 - 8;
    if (!c.bg) { c.bg = 1; this.gonOverlay(o, cx, cy, R); const g0 = this.ctx(c); g0.fillStyle = C.bg; g0.fillRect(0, 0, c.w, c.h); }
    const g = this.ctx(c);
    // the phosphor: the old trace fades
    g.globalCompositeOperation = 'source-over'; g.fillStyle = 'rgba(5,8,11,.30)'; g.fillRect(0, 0, c.w, c.h);
    const L = this.tL, Rr = this.tR, n = 1024, s0 = L.length - n;
    let m = 0; for (let i = s0; i < L.length; i += 4) { const a = Math.abs(L[i] + Rr[i]), b = Math.abs(L[i] - Rr[i]); if (a > m) m = a; if (b > m) m = b; }
    m *= Math.SQRT1_2;
    // auto: the trace kept near the circle (up at once, down slowly); 1:1: a full-scale mono signal touches it
    this.gEnv = Math.max(m, (this.gEnv || 0) * Math.pow(0.4, dt));
    const k = this.o.auto ? 0.92 * R / (Math.SQRT2 * Math.max(0.004, this.gEnv)) : R / 2;
    g.globalCompositeOperation = 'lighter'; g.beginPath();
    for (let i = s0; i < L.length; i++) { const l = L[i], r = Rr[i], x = cx + (r - l) * k, y = cy - (l + r) * k; if (i === s0) g.moveTo(x, y); else g.lineTo(x, y); }
    g.strokeStyle = 'rgba(94,224,192,.42)'; g.lineWidth = 1; g.stroke();
    g.globalCompositeOperation = 'source-over';
    // correlation (300 ms) and balance
    this.drawCor(dt);
  }
  gonOverlay(o, cx, cy, R) {
    const g = this.ctx(o); g.clearRect(0, 0, o.w, o.h);
    g.strokeStyle = 'rgba(160,220,205,.14)'; g.lineWidth = 1;
    g.beginPath(); g.arc(cx, cy, R, 0, Math.PI * 2); g.stroke();
    g.strokeStyle = 'rgba(160,220,205,.07)'; g.beginPath(); g.arc(cx, cy, R / 2, 0, Math.PI * 2); g.stroke();
    const d = R * Math.SQRT1_2; g.setLineDash([3, 4]);
    g.beginPath(); g.moveTo(cx - d, cy - d); g.lineTo(cx + d, cy + d); g.moveTo(cx + d, cy - d); g.lineTo(cx - d, cy + d); g.stroke(); g.setLineDash([]);
    g.strokeStyle = 'rgba(160,220,205,.11)'; g.beginPath(); g.moveTo(cx, cy - R); g.lineTo(cx, cy + R); g.moveTo(cx - R, cy); g.lineTo(cx + R, cy); g.stroke();
    g.font = '700 10px ' + MONO; g.fillStyle = C.ink; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('M', cx, cy - R - 0.5 + 9); g.fillText('L', cx - d - 6, cy - d - 6); g.fillText('R', cx + d + 6, cy - d - 6);
    g.fillStyle = C.dim; g.fillText('+S', cx - R + 10, cy - 8); g.fillText('−S', cx + R - 10, cy - 8);
    // a vignette: the glass's edge
    const v = g.createRadialGradient(cx, cy, R * 0.6, cx, cy, Math.max(o.w, o.h) * 0.75); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.55)'); g.fillStyle = v; g.fillRect(0, 0, o.w, o.h);
  }
  drawCor(dt) {
    const c = this.cv.cor; if (!c.w) return; const g = this.ctx(c); g.clearRect(0, 0, c.w, c.h);
    const sl = this.sum(this.sl, 15), sr = this.sum(this.srr, 15), lr = this.sum(this.lr, 15), q = Math.sqrt(sl * sr);
    const cor = q > 1e-10 ? Math.max(-1, Math.min(1, lr / q)) : 0, bal = sl + sr > 1e-10 ? Math.max(-1, Math.min(1, (sr - sl) / (sr + sl))) : 0;
    this.cor = this.cor == null ? cor : this.cor + (cor - this.cor) * Math.min(1, dt * 8);
    const bar = (y, v, lab, l, r, col) => {
      const x = 22, w = c.w - 44, h = 9, mid = x + w / 2;
      rr(g, x, y, w, h, 4.5); g.fillStyle = '#020405'; g.fill(); g.strokeStyle = 'rgba(255,255,255,.07)'; g.stroke();
      const e = mid + v * w / 2; g.fillStyle = col; g.fillRect(Math.min(mid, e), y + 2, Math.abs(e - mid), h - 4);
      g.fillStyle = '#f4f7fa'; g.fillRect(Math.round(e) - 1, y - 1, 2, h + 2);
      g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(mid, y + 1, 1, h - 2);
      g.font = '700 9.5px ' + MONO; g.textBaseline = 'middle'; g.fillStyle = C.ink; g.textAlign = 'right'; g.fillText(l, x - 4, y + h / 2); g.textAlign = 'left'; g.fillText(r, x + w + 4, y + h / 2);
      g.textAlign = 'center'; g.fillStyle = C.dim; g.font = '600 8px ' + MONO; g.fillText(lab, mid, y + h + 8);
    };
    const cc = this.cor;
    bar(5, cc, 'CORRELATION  ' + (cc >= 0 ? '+' : '−') + Math.abs(cc).toFixed(2), '−1', '+1', cc < -0.05 ? C.red : cc < 0.3 ? C.amb : C.ac);
    bar(32, bal, 'BALANCE', 'L', 'R', '#8fb4d8');
  }
  /* LOUDNESS */
  drawLoud() {
    const c = this.cv.loud; if (!c.w) return; const g = this.ctx(c); g.clearRect(0, 0, c.w, c.h);
    const tg = this.o.target, nw = Math.max(210, Math.min(340, c.w * 0.44)), H = c.h;
    // the numbers: the integrated large, the rest in a grid
    const col = v => !isFinite(v) ? '#6c7a86' : v > tg + 1 ? C.amb : v > tg - 1 ? '#7ef0a0' : '#c7e8f0';
    if (!this.tx || this.now - this.txT > 100) { this.txT = this.now; const tp = adb(Math.max(this.tpMax[0], this.tpMax[1])); this.tx = { I: this.I, M: this.M, S: this.S, LRA: this.LRA, TP: tp, PLR: isFinite(this.I) && tp > -100 ? tp - this.I : NaN, MM: this.mMax }; }
    const X = this.tx;
    rr(g, 2, 2, nw - 6, H - 4, 8); const bgr = g.createLinearGradient(0, 0, 0, H); bgr.addColorStop(0, '#0b1416'); bgr.addColorStop(1, '#060a0c'); g.fillStyle = bgr; g.fill(); g.strokeStyle = 'rgba(94,224,192,.12)'; g.stroke();
    const big = Math.max(20, Math.min(46, H * 0.26, nw * 0.16));
    g.textBaseline = 'alphabetic'; g.textAlign = 'left'; g.fillStyle = C.dim; g.font = '700 9px ' + MONO; g.fillText('INTEGRATED', 14, 18);
    g.textAlign = 'right'; g.fillText('LUFS', nw - 14, 18);
    g.font = '700 ' + big + 'px ' + MONO; g.fillStyle = col(X.I); g.textAlign = 'left'; g.fillText(fmt(X.I), 12, 18 + big * 0.95);
    if (isFinite(X.I)) { g.font = '700 11px ' + MONO; g.fillStyle = C.ink; g.textAlign = 'right'; const d = X.I - tg; g.fillText((d >= 0 ? '+' : '−') + Math.abs(d).toFixed(1) + ' LU', nw - 14, 18 + big * 0.95); }
    const gy = 26 + big * 1.05, cw = (nw - 26) / 3; let rh2 = 0; const rhF = () => rh2 || Math.max(24, (H - gy - 8) / 2);
    const cell = (i, lab, v, u, cl) => {
      const rh = rhF(), x = 13 + (i % 3) * cw, y = gy + Math.floor(i / 3) * rh;
      g.fillStyle = 'rgba(255,255,255,.06)'; g.fillRect(x, y, cw - 8, 1);
      const fs = Math.min(18, rh * 0.5, cw * 0.27);
      g.font = '700 8.5px ' + MONO; g.fillStyle = C.dim; g.textAlign = 'left'; g.fillText(lab, x, y + 12);
      g.font = '700 ' + fs + 'px ' + MONO; g.fillStyle = cl || '#e6ebf2'; g.fillText(v, x, y + 14 + fs);
      const vw = g.measureText(v).width; g.font = '600 8px ' + MONO; g.fillStyle = C.dim; if (vw + 4 + g.measureText(u).width < cw - 8) g.fillText(u, x + vw + 4, y + 14 + fs);
    };
    if (H - gy >= 76) {
      cell(0, 'M', fmt(X.M), 'LUFS', col(X.M)); cell(1, 'S', fmt(X.S), 'LUFS', col(X.S)); cell(2, 'LRA', X.LRA ? X.LRA.toFixed(1) : '—', 'LU');
      cell(3, 'TP MAX', fmt(X.TP, 1, 1), 'dBTP', X.TP > -1 ? C.red : null); cell(4, 'PLR', isFinite(X.PLR) ? X.PLR.toFixed(1) : '—', 'LU'); cell(5, 'M MAX', fmt(X.MM), 'LUFS', col(X.MM));
    } else if (H - gy >= 34) { rh2 = H - gy - 6; cell(0, 'S', fmt(X.S), 'LUFS', col(X.S)); cell(1, 'LRA', X.LRA ? X.LRA.toFixed(1) : '—', 'LU'); cell(2, 'TP MAX', fmt(X.TP, 1, 1), 'dBTP', X.TP > -1 ? C.red : null); }
    // the last minute: short-term filled, momentary as a line, the target with ±1 LU
    const gx = nw + 34, gw = c.w - gx - 8, gt = 8, gh = H - 24; if (gw < 40) return;
    const lo = Math.min(-48, tg - 30), hi = Math.max(0, tg + 9), Y = v => gt + (hi - Math.max(lo, Math.min(hi, v))) / (hi - lo) * gh;
    rr(g, gx, gt, gw, gh, 4); g.fillStyle = C.bg; g.fill();
    g.font = '600 9.5px ' + MONO; g.textAlign = 'right'; g.textBaseline = 'middle';
    const ys = gh < 120 ? 12 : 6; for (let v = Math.ceil(hi / ys) * ys; v >= lo; v -= ys) { const y = Y(v); if (y < gt + 2 || y > gt + gh - 2) continue; g.fillStyle = C.grid; g.fillRect(gx, Math.round(y), gw, 1); g.fillStyle = C.ink; g.fillText(v ? '−' + (-v) : '0', gx - 5, y); }
    g.fillStyle = 'rgba(126,240,160,.08)'; g.fillRect(gx, Y(tg + 1), gw, Y(tg - 1) - Y(tg + 1)); g.fillStyle = 'rgba(126,240,160,.55)'; g.fillRect(gx, Math.round(Y(tg)), gw, 1);
    const N = this.hS.length, st = gw / (N - 1);
    g.save(); g.beginPath(); g.rect(gx, gt, gw, gh); g.clip();
    g.beginPath(); let on = false;
    for (let j = 0; j < N; j++) { const v = this.hS[(this.hi + j) % N], x = gx + j * st; if (!isFinite(v) || v < lo) { if (on) { g.lineTo(x - st, gt + gh); on = false; } continue; } if (!on) { g.moveTo(x, gt + gh); on = true; } g.lineTo(x, Y(v)); }
    if (on) g.lineTo(gx + gw, gt + gh);
    const fg = g.createLinearGradient(0, gt, 0, gt + gh); fg.addColorStop(0, 'rgba(242,193,78,.5)'); fg.addColorStop(Math.max(0, Math.min(1, (Y(tg) - gt) / gh)), 'rgba(94,224,192,.42)'); fg.addColorStop(1, 'rgba(94,224,192,.04)'); g.fillStyle = fg; g.fill();
    g.beginPath(); on = false;
    for (let j = 0; j < N; j++) { const v = this.hM[(this.hi + j) % N], x = gx + j * st; if (!isFinite(v) || v < lo) { on = false; continue; } if (!on) { g.moveTo(x, Y(v)); on = true; } else g.lineTo(x, Y(v)); }
    g.strokeStyle = 'rgba(230,240,245,.55)'; g.lineWidth = 1; g.stroke();
    g.restore();
    g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillStyle = C.dim; g.font = '600 9px ' + MONO; if (gw > 120) g.fillText('−60 s', gx, H - 4); g.textAlign = 'right'; g.fillText('S  /  M', gx + gw, H - 4);
  }
  /* VU */
  vuGeo(c) { const n = 2, gap = 12, w = Math.min((c.w - gap) / n, (c.h - 4) * 1.75), h = Math.min(c.h - 4, w / 1.75), x0 = (c.w - (w * n + gap)) / 2; return { w, h, xs: [x0, x0 + w + gap], y: (c.h - h) / 2 }; }
  vuFace(c, G) {
    const cv = off(c.el.width, c.el.height), g = cv.getContext('2d'); g.scale(c.dpr, c.dpr);
    const gl = off(c.el.width, c.el.height), q = gl.getContext('2d'); q.scale(c.dpr, c.dpr);
    for (let i = 0; i < 2; i++) {
      const x = G.xs[i], y = G.y, w = G.w, h = G.h, P = this.vuPiv(G, i), R = P.r;
      // the bezel, the backlit face
      rr(g, x, y, w, h, 10); const bz = g.createLinearGradient(0, y, 0, y + h); bz.addColorStop(0, '#2b3340'); bz.addColorStop(1, '#141921'); g.fillStyle = bz; g.fill();
      const fx = x + 5, fy = y + 5, fw = w - 10, fh = h - 10;
      rr(g, fx, fy, fw, fh, 7); const fc = g.createRadialGradient(x + w / 2, y + h * 0.95, 4, x + w / 2, y + h * 0.7, w * 0.75); fc.addColorStop(0, '#fff3d6'); fc.addColorStop(0.55, '#efe2c2'); fc.addColorStop(1, '#cbbd99'); g.fillStyle = fc; g.fill();
      g.save(); rr(g, fx, fy, fw, fh, 7); g.clip();
      // the scale: VU marks (linear in voltage: +3 VU at the end), the red from 0, the per-cent marks under
      const ang = p => -0.82 + p * 1.64, pos = vu => Math.pow(10, vu / 20) / 1.4125;
      g.lineCap = 'butt';
      g.strokeStyle = '#d23a2e'; g.lineWidth = Math.max(3, R * 0.06); g.beginPath(); g.arc(P.x, P.y, R * 0.98, -Math.PI / 2 + ang(pos(0)), -Math.PI / 2 + ang(1)); g.stroke();
      g.strokeStyle = '#26211a'; g.lineWidth = 1.2; g.beginPath(); g.arc(P.x, P.y, R * 0.92, -Math.PI / 2 + ang(pos(-20)), -Math.PI / 2 + ang(pos(0))); g.stroke();
      g.strokeStyle = '#b8302a'; g.beginPath(); g.arc(P.x, P.y, R * 0.92, -Math.PI / 2 + ang(pos(0)), -Math.PI / 2 + ang(1)); g.stroke();
      g.textAlign = 'center'; g.textBaseline = 'middle';
      for (const v of [-20, -10, -7, -5, -3, -2, -1, 0, 1, 2, 3]) {
        const a = ang(pos(v)) - Math.PI / 2, ca = Math.cos(a), sa = Math.sin(a), big = v === 0 || v === -20 || v === 3 || v === -10;
        g.strokeStyle = v > 0 ? '#b8302a' : '#26211a'; g.lineWidth = big ? 2 : 1.4;
        g.beginPath(); g.moveTo(P.x + ca * R * 0.92, P.y + sa * R * 0.92); g.lineTo(P.x + ca * R * (big ? 1.06 : 1.02), P.y + sa * R * (big ? 1.06 : 1.02)); g.stroke();
        g.fillStyle = v >= 0 ? '#b8302a' : '#26211a'; g.font = (big ? '800 ' : '700 ') + Math.max(7.5, R * (big ? 0.115 : 0.095)) + 'px ' + MONO;
        g.fillText(v > 0 ? '+' + v : v < 0 ? String(-v) : '0', P.x + ca * R * 1.16, P.y + sa * R * 1.16);
      }
      for (let pc = 0; pc <= 100; pc += 20) {
        const a = ang(pc / 141.25) - Math.PI / 2, ca = Math.cos(a), sa = Math.sin(a);
        g.fillStyle = '#b8302a'; g.beginPath(); g.arc(P.x + ca * R * 0.83, P.y + sa * R * 0.83, 1.3, 0, 7); g.fill();
        g.font = '600 ' + Math.max(7, R * 0.085) + 'px ' + MONO; g.fillText(String(pc), P.x + ca * R * 0.73, P.y + sa * R * 0.73);
      }
      g.fillStyle = '#26211a'; g.font = '800 ' + Math.max(10, R * 0.2) + 'px ' + MONO; g.textAlign = 'left'; g.fillText('VU', fx + 10, fy + Math.max(10, R * 0.2) * 0.75 + 4);
      g.font = '700 ' + Math.max(8, R * 0.11) + 'px ' + MONO; g.textAlign = 'center'; g.fillText(i ? 'R' : 'L', x + w / 2, fy + fh - Math.max(8, R * 0.11) * 2.4);
      g.restore();
      // the glass: a soft reflection over the needle, the pivot's dark cover at the bottom
      q.save(); rr(q, fx, fy, fw, fh, 7); q.clip();
      const sh = q.createLinearGradient(fx, fy, fx + fw * 0.6, fy + fh); sh.addColorStop(0, 'rgba(255,255,255,.22)'); sh.addColorStop(0.45, 'rgba(255,255,255,.04)'); sh.addColorStop(0.46, 'rgba(255,255,255,0)'); q.fillStyle = sh; q.fillRect(fx, fy, fw, fh);
      const iv = q.createLinearGradient(0, fy, 0, fy + 10); iv.addColorStop(0, 'rgba(0,0,0,.35)'); iv.addColorStop(1, 'rgba(0,0,0,0)'); q.fillStyle = iv; q.fillRect(fx, fy, fw, 10);
      q.restore();
      q.beginPath(); q.ellipse(x + w / 2, fy + fh + 2, w * 0.14, fh * 0.2, 0, Math.PI, 0); const cap = q.createLinearGradient(0, fy + fh - fh * 0.2, 0, fy + fh); cap.addColorStop(0, '#3a4250'); cap.addColorStop(1, '#161b22'); q.fillStyle = cap; q.fill();
    }
    c.glass = gl; return cv;
  }
  vuPiv(G, i) { return { x: G.xs[i] + G.w / 2, y: G.y + G.h - 5 + G.h * 0.08, r: Math.min(G.w * 0.44, G.h * 0.78) }; }
  drawVu(dt, fp) {
    const c = this.cv.vu; if (!c.w) return; const G = this.vuGeo(c);
    if (!c.bg) c.bg = this.vuFace(c, G);
    const g = this.ctx(c); g.clearRect(0, 0, c.w, c.h); g.drawImage(c.bg, 0, 0, c.w, c.h);
    // the needles: a second-order system (300 ms to 99 %, about 1.5 % over), driven by the rectified average, 0 VU at the reference
    const ref = Math.pow(10, this.o.vuRef / 20), N = this.vn || (this.vn = [[0, 0], [0, 0]]);
    const steps = Math.max(1, Math.ceil(dt / 0.004)), h = dt / steps, z = 0.81, w = 13.4;
    for (let i = 0; i < 2; i++) {
      const tgt = Math.min(1.12, fp[4 + i] * 1.1107 / ref / 1.4125), n = N[i];
      for (let s = 0; s < steps; s++) { const a = w * w * (tgt - n[0]) - 2 * z * w * n[1]; n[1] += a * h; n[0] += n[1] * h; if (n[0] < -0.03) { n[0] = -0.03; n[1] = 0; } if (n[0] > 1.1) { n[0] = 1.1; n[1] = 0; } }
      const P = this.vuPiv(G, i), A = -Math.PI / 2 - 0.82 + Math.max(-0.03, n[0]) * 1.64, ca = Math.cos(A), sa = Math.sin(A);
      g.save(); rr(g, G.xs[i] + 5, G.y + 5, G.w - 10, G.h - 10, 7); g.clip();
      g.lineCap = 'round';
      g.strokeStyle = 'rgba(40,30,15,.22)'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(P.x + 3, P.y + 2); g.lineTo(P.x + 3 + ca * P.r * 1.02, P.y + 4 + sa * P.r * 1.02); g.stroke();
      g.strokeStyle = '#15120e'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(P.x, P.y); g.lineTo(P.x + ca * P.r * 1.03, P.y + sa * P.r * 1.03); g.stroke();
      g.restore();
      // the peak lamp: the true peak within 1 dB of full scale
      const hot = (fp[2 + i] > 0.891) ? (this['vl' + i] = this.now) : this['vl' + i]; const on = hot && this.now - hot < 900;
      const lx = G.xs[i] + G.w - 18, ly = G.y + 17; g.beginPath(); g.arc(lx, ly, 5, 0, 7); g.fillStyle = on ? '#ff4a3d' : '#5a1f1a'; g.fill();
      if (on) { const rg = g.createRadialGradient(lx, ly, 1, lx, ly, 13); rg.addColorStop(0, 'rgba(255,90,70,.6)'); rg.addColorStop(1, 'rgba(255,90,70,0)'); g.fillStyle = rg; g.beginPath(); g.arc(lx, ly, 13, 0, 7); g.fill(); }
      g.strokeStyle = 'rgba(0,0,0,.4)'; g.lineWidth = 1; g.beginPath(); g.arc(lx, ly, 5, 0, 7); g.stroke();
    }
    g.drawImage(c.glass, 0, 0, c.w, c.h);
    // a needle still moving keeps the drawing going
    if (Math.abs(N[0][1]) + Math.abs(N[1][1]) > 0.01 || N[0][0] > 0.005 || N[1][0] > 0.005) this.dirty = true;
  }
}
window.StudioMeter = Meter;
})();
