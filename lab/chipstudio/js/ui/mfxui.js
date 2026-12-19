/* BIT8YTE — the master's inserts as plugin windows (js/core/mfx.js does the sound; plug.js the frame and the controls):
   - the slots on the mixer's master strip (EQ / COMP / LIMIT, in the chain's order): a click inserts one and opens its
     window, the LED switches it on / off (bypassed it still runs, so it comes back without a click), the right button
     a menu (open, bypass, remove). proj.mfx keeps the inserted ones; each change is one undo step and is heard at once;
   - MASTER EQ: eight bands on a spectrum (the inserts' input and the EQ's output), nodes dragged for frequency and
     gain, the wheel for Q (a cut's slope), double-click to add a band, Alt+click on / off, the right button its menu;
     natural or linear phase, a band on both sides, the mid or the side;
   - MASTER COMP: the level going in and out and the gain reduction over time, the static curve with the level on it,
     one parameter set (stereo, or linked) or two (L / R, M / S), the side chain's filter and emphasis, the character;
   - MASTER LIMIT: the output and the slow / fast / clip reduction over time, the three detection bands on the
     spectrum (their crossovers dragged, each band's look-ahead), the release and the transients, loudness (LUFS
     momentary, short-term, integrated) and true peak. */
(function () {
'use strict';
const h = window.PlugH, P = window.Plugs, clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const ACC = { eq: '#4fd6ff', comp: '#ffb547', lim: '#ff5f7e' };
const NAME = { eq: 'MASTER EQ', comp: 'MASTER COMP', lim: 'MASTER LIMIT' };
const A = () => P.app;
const FX = k => { const m = A().P.mfx; return m && m[k] ? m[k] : null; };
const SR = () => (A().audio && A().audio.ctx ? A().audio.ctx.sampleRate : 48000);
let rafPost = 0;
const send = () => { if (rafPost) return; rafPost = requestAnimationFrame(() => { rafPost = 0; A().audio.post({ type: 'mfx', mfx: A().P.mfx }); }); };
const sendNow = () => { if (rafPost) { cancelAnimationFrame(rafPost); rafPost = 0; } A().audio.post({ type: 'mfx', mfx: A().P.mfx }); };
// a change to an insert's parameters (k: eq / comp / lim) with the undo, the sound and the windows following
const change = (k, fn, ph) => P.edit('all', () => { const p = FX(k); if (p) fn(p); }, ph, live => { if (live) send(); else sendNow(); const W = P.wins['mfx-' + k]; if (W) W.sync(); slotsUpd(); });
// the latest report from the sound (the meters), once per report
const fxNow = () => { const L = A().audio && A().audio.last; return L && L.fx ? L : null; };

/* ---------------- the slots on the master strip ---------------- */
let slotsEl = null;
// (the strip's slots show what the project holds: also right as they are made, before they are on the page — they
// were left empty after a reload, 12-17 こあ「開き直すとプラグインが入った状態になってない」)
function slotsUpd() {
  if (!slotsEl || !P.app || !P.app.P) return;
  for (const b of slotsEl.children) { const k = b.dataset.k, p = FX(k); b.classList.toggle('ins', !!p); b.classList.toggle('on', !!(p && p.on)); b.classList.toggle('open', P.isOpen('mfx-' + k)); b.querySelector('em').textContent = p ? (p.on ? 'ON' : 'BYP') : ''; }
}
function insert(k) {
  // (a new COMP starts on its EASY page's middle-of-the-road setting: AMOUNT 30, the same gentle hold on any song)
  const a = A(); a.begin('all'); a.P.mfx = a.P.mfx || {}; const o = a.P.mfx[k] = CS.mfxNorm(k, k === 'comp' ? { easy: EZ } : k === 'lim' ? { easy: LEZ } : {});
  if (k === 'comp') o.p.forEach(c => easyApply(c, o.easy)); else if (k === 'lim') limEasy(o, o.easy);
  a.commit(); a.save(); sendNow(); slotsUpd();
}
function remove(k) {
  P.close('mfx-' + k); const a = A(); a.begin('all'); if (a.P.mfx) { delete a.P.mfx[k]; if (!Object.keys(a.P.mfx).length) delete a.P.mfx; } a.commit(); a.save(); sendNow(); slotsUpd();
}
function slots() {
  const box = h('div', 'mxfx'); slotsEl = box;
  for (const k of ['eq', 'comp', 'lim']) {
    const b = h('button', 'mxfs'); b.dataset.k = k; b.style.setProperty('--fc', ACC[k]);
    const led = h('i', 'l'); b.append(led, h('span', '', k === 'eq' ? 'EQ' : k === 'comp' ? 'COMP' : 'LIMIT'), h('em', '', ''));
    b.title = T('mfxSlotH');
    const hit = P.ledZone(b);
    b.onclick = e => {
      const p = FX(k);
      if (p && hit(e)) { change(k, q => { q.on = !q.on; }); return; }
      if (!p) insert(k);
      open(k);
    };
    b.oncontextmenu = e => {
      e.preventDefault(); const p = FX(k), m = h('div', 'pwmenu'); m.style.setProperty('--pa', ACC[k]);
      const it = (lab, fn, cls) => { const x = h('button', cls || '', ''); x.textContent = lab; x.onclick = () => { m.remove(); fn(); }; m.append(x); };
      if (!p) it(T('mfxInsert'), () => { insert(k); open(k); });
      else { it(T('mfxOpen'), () => open(k)); it(p.on ? T('mfxBypass') : T('mfxEnable'), () => change(k, q => { q.on = !q.on; })); m.append(h('hr')); it(T('mfxRemove'), () => remove(k), 'warn'); }
      P.menu(m, b);
    };
    box.append(b);
  }
  slotsUpd(); return box;
}
function open(k) { if (!FX(k)) insert(k); const W = P.open('mfx-' + k, () => (k === 'eq' ? eqWin() : k === 'comp' ? compWin() : limWin())); slotsUpd(); return W; }
// the window's frame options every insert shares
function frame(k, o) {
  return Object.assign({
    id: 'mfx-' + k, name: NAME[k], acc: ACC[k], valid: () => !!FX(k),
    power: { get: () => !!(FX(k) && FX(k).on), set: on => change(k, p => { p.on = on; }) },
    get: () => FX(k), norm: v => CS.mfxNorm(k, v),
    set: v => { const a = A(); a.begin('all'); const on = FX(k).on; a.P.mfx[k] = CS.mfxNorm(k, v); a.P.mfx[k].on = on; a.commit(); a.save(); sendNow(); slotsUpd(); },
    onClose: () => setTimeout(slotsUpd, 0),
  }, o);
}
// a knob on an insert's parameter (path: a getter and a setter on the insert's object)
/* [12-18 こあ「マスター：パラメータを選ぶでプラグインを選べるように」] o.ak names the knob's parameter (mfx.js MFX_PARS:
   a field of the insert, or a function giving the path past 'mfx.'): learn picks it for a line on the MASTER row
   (song.mfxAuto). With a line the knob shows the line at the play position, and turning it moves the whole line by as
   much (as the master fader trims its line); a linear-phase EQ is not automated (its kernel is made here, not per block) */
const MID = () => '@' + CS.BUS_M;
const lineOf = path => { const d = CS.mfxPar(path); if (!d || (d.sec === 'eq' && FX('eq') && FX('eq').ph === 'lin')) return null; const key = 'p:' + path, Pts = CS.autoPts(A().song(), MID(), key); return Pts ? { d, key, P: Pts } : null; };
let trim0 = null;
const trim = (L, v, ph) => {
  const a = A(), pos = a.playPos() || 0;
  if (ph === 'start') { P.edit('all', null, 'start'); trim0 = { key: L.key, u0: CS.autoAt(L.P, pos), orig: L.P.map(q => q.slice()) }; return; }
  const T0 = trim0 && trim0.key === L.key ? trim0 : { key: L.key, u0: CS.autoAt(L.P, pos), orig: L.P.map(q => q.slice()) };
  const du = L.d.to(v) - T0.u0;
  P.edit('all', () => { a.busTrack(MID()).auto[L.key] = T0.orig.map(q => { const r = q.slice(); r[1] = Math.round(clamp(q[1] + du, 0, 100) * 10) / 10; return r; }); }, ph, live => { a.touched(); if (!live) { trim0 = null; if (a.arr) a.arr.draw(); } });
};
const kk = (k, o) => {
  const path = o.ak ? () => (typeof o.ak === 'function' ? o.ak() : k + '.' + o.ak) : null, base = () => { const p = FX(k); return p ? o.at(p) : o.def; };
  return P.knob(Object.assign({
    set: (v, ph) => { const L = path && lineOf('mfx.' + path()); if (L) { trim(L, v, ph); return; } if (ph === 'start') return P.edit('all', null, 'start'); change(k, p => o.put(p, v), ph); },
    get: () => { const L = path && lineOf('mfx.' + path()); return L ? L.d.from(CS.autoAt(L.P, A().playPos() || 0)) : base(); },
    auto: path ? () => !!lineOf('mfx.' + path()) : null,
    mkOf: path ? () => { const d = CS.mfxPar('mfx.' + path()); if (!d) return null; if (d.sec === 'eq' && FX('eq') && FX('eq').ph === 'lin') return { no: T('mfxLinAuto') }; const L = lineOf('mfx.' + path()); return { k: 'p:mfx.' + path(), u: L ? CS.autoAt(L.P, A().playPos() || 0) : d.to(base()) }; } : null,
  }, o));
};
const sg = (k, o) => P.seg(Object.assign({ get: () => { const p = FX(k); return p ? o.at(p) : null; }, set: v => change(k, p => o.put(p, v)) }, o));
const ld = (k, o) => P.led(Object.assign({ get: () => { const p = FX(k); return p ? o.at(p) : false; }, set: v => change(k, p => o.put(p, v)) }, o));
const fmtDb = (v, d) => P.fmtDb(v, d) + ' dB';
const fmtMs = v => (v < 10 ? v.toFixed(2) : v < 100 ? v.toFixed(1) : Math.round(v)) + ' ms';
const fmtHzS = v => (v >= 1000 ? (v / 1000).toFixed(v >= 10000 ? 1 : 2) + 'k' : Math.round(v) + '');

/* ---------------- MASTER EQ ---------------- */
const BC = ['#ff6b6b', '#ffa94d', '#ffd43b', '#8ce99a', '#38d9a9', '#4dabf7', '#9775fa', '#f783ac'];
const BT_ICON = {
  hp: 'M1 11C4 11 5 3 8 3H15', ls: 'M1 9H5C7 9 8 4 10 4H15', pk: 'M1 8H5C7 8 7 2 8 2S9 8 11 8H15', hs: 'M1 8H6C8 8 9 3 11 3H15', lp: 'M1 3H8C11 3 12 11 15 11',
};
const ico = t => `<svg viewBox="0 0 16 12"><path d="${BT_ICON[t]}"/></svg>`;
const BT_NAME = { hp: 'LOW CUT', ls: 'LOW SHELF', pk: 'BELL', hs: 'HIGH SHELF', lp: 'HIGH CUT' };
const EQP = (n, bands, x, g) => ({ n, g, v: Object.assign({ bands: [0, 1, 2, 3, 4, 5, 6, 7].map(i => Object.assign({}, CS.MFX_DEF.eq.bands[i], bands[i] || {})) }, x || {}) });
const EQ_PRESETS = [
  EQP('Init', {}, null, 'Basic'),
  EQP('Sub Cleanup', { 0: { on: true, f: 28, s: 24 } }, null, 'Basic'),
  EQP('Gentle Air', { 0: { on: true, f: 22, s: 12 }, 6: { on: true, f: 12000, g: 1.5, q: 0.6 } }, null, 'Tone'),
  EQP('Warm Master', { 0: { on: true, f: 24, s: 18 }, 1: { on: true, f: 110, g: 1.2, q: 0.7 }, 4: { on: true, f: 3200, g: -1, q: 0.9 }, 7: { on: true, f: 19000, s: 12 } }, null, 'Tone'),
  EQP('Bright Master', { 0: { on: true, f: 26, s: 18 }, 3: { on: true, f: 320, g: -1, q: 1.1 }, 6: { on: true, f: 9000, g: 2, q: 0.65 } }, null, 'Tone'),
  EQP('Smile', { 0: { on: true, f: 24, s: 18 }, 1: { on: true, f: 90, g: 2, q: 0.7 }, 4: { on: true, f: 1800, g: -1.5, q: 0.6 }, 6: { on: true, f: 10000, g: 2.5, q: 0.7 } }, null, 'Tone'),
  EQP('Chip Smooth', { 4: { on: true, f: 2800, g: -2, q: 1.2 }, 5: { on: true, f: 6500, g: -1.5, q: 1.6 }, 7: { on: true, f: 16000, s: 12 } }, null, 'Chiptune'),
  EQP('Square Tamer', { 3: { on: true, f: 1200, g: -1, q: 1.5 }, 4: { on: true, f: 3600, g: -2.5, q: 2 }, 5: { on: true, f: 7200, g: -2, q: 2.5 } }, null, 'Chiptune'),
  EQP('FM Body', { 1: { on: true, f: 140, g: 1.5, q: 0.8 }, 2: { on: true, f: 420, g: -1.2, q: 1.2 }, 6: { on: true, f: 11000, g: 1.5, q: 0.7 } }, null, 'Chiptune'),
  EQP('Mono Bass (side cut)', { 0: { on: true, f: 140, s: 12, ch: 's' } }, null, 'M/S'),
  EQP('Wide Air (side shelf)', { 0: { on: true, f: 140, s: 12, ch: 's' }, 6: { on: true, f: 8000, g: 2.5, q: 0.7, ch: 's' } }, null, 'M/S'),
  EQP('Focus Center', { 3: { on: true, f: 900, g: 1.2, q: 0.8, ch: 'm' }, 4: { on: true, f: 3000, g: -1.2, q: 0.9, ch: 's' } }, null, 'M/S'),
  EQP('Linear Master', { 0: { on: true, f: 25, s: 24 }, 1: { on: true, f: 100, g: 1, q: 0.7 }, 6: { on: true, f: 11000, g: 1.5, q: 0.7 } }, { ph: 'lin' }, 'Linear phase'),
];
function eqWin() {
  const k = 'eq', body = h('div', 'peq'), cv = P.canvas('pdisp');
  let pref = {}; try { pref = JSON.parse(localStorage.getItem('chipstudio-eqview') || '{}') || {}; } catch (e) { /* */ }
  const V = { sel: 0, hov: -1, drag: -1, an: pref.an || 'both', R: pref.R || 12, curves: null, ck: '', cols: null, specIn: null, specEq: null, mx: -1, my: -1 };
  const savePref = () => { try { localStorage.setItem('chipstudio-eqview', JSON.stringify({ an: V.an, R: V.R })); } catch (e) { /* */ } };
  const F0 = 15, F1 = 24000, LF0 = Math.log(F0), LF = Math.log(F1) - LF0;
  const X = f => (Math.log(f) - LF0) / LF * cv.W, Fx = x => Math.exp(LF0 + clamp(x / cv.W, 0, 1) * LF);
  const Y = g => cv.H / 2 - g / V.R * (cv.H / 2 - 16), Gy = y => clamp((cv.H / 2 - y) / (cv.H / 2 - 16) * V.R, -30, 30);
  const band = i => FX(k).bands[i];
  const isCut = b => b.t === 'hp' || b.t === 'lp';
  // the response curves (each band, the mid / both, the side), computed again only when the EQ or the size changes
  const curves = () => {
    const eq = FX(k), key = JSON.stringify(eq) + cv.W + 'x' + cv.H + V.R; if (key === V.ck) return V.curves; V.ck = key;
    const N = Math.max(2, Math.round(cv.W / 2)), fs = new Float64Array(N + 1); for (let i = 0; i <= N; i++) fs[i] = Fx(i / N * cv.W);
    const per = eq.bands.map(b => { const a = new Float64Array(N + 1); for (let i = 0; i <= N; i++) a[i] = 20 * Math.log10(CS.mfxBandMag(b, fs[i])); return a; });
    const ms = eq.bands.some(b => b.on && b.ch !== 'st'), sum = side => { const a = new Float64Array(N + 1).fill(eq.out); eq.bands.forEach((b, j) => { if (b.on && (b.ch === 'st' || b.ch === side)) for (let i = 0; i <= N; i++) a[i] += per[j][i]; }); return a; };
    V.curves = { N, fs, per, ms, M: sum(ms ? 'm' : 'st'), S: ms ? sum('s') : null };
    return V.curves;
  };
  const nodeXY = i => { const b = band(i); return [X(b.f), isCut(b) ? Y(clamp(20 * Math.log10(CS.mfxBandMag(b, b.f)), -V.R, V.R)) : Y(clamp(b.g, -V.R * 1.05, V.R * 1.05))]; };
  const hit = (x, y) => { let best = -1, bd = 13 * 13; for (let i = 7; i >= 0; i--) { const b = band(i); if (!b.on && i !== V.sel) continue; const [nx, ny] = nodeXY(i), d = (nx - x) ** 2 + (ny - y) ** 2; if (d < bd) { bd = d; best = i; } } return best; };
  // the spectrum of one tap: log columns, the bins' maximum (or between two bins), a 4.5 dB/oct tilt, smoothed
  const spec = (an, prev) => {
    if (!an) return null; const n = an.frequencyBinCount; if (!V.buf || V.buf.length !== n) V.buf = new Float32Array(n);
    an.getFloatFrequencyData(V.buf); const bw = an.context.sampleRate / an.fftSize, W = Math.max(2, Math.round(cv.W / 2)), out = prev && prev.length === W + 1 ? prev : new Float32Array(W + 1).fill(-140), B = V.buf;
    for (let i = 0; i <= W; i++) {
      const x = i / W * cv.W, f = Fx(x), fa = Fx(x - 1), fb = Fx(x + 1), b0 = fa / bw, b1 = fb / bw; let v;
      if (b1 - b0 < 2) { const b = f / bw, j = Math.floor(b), t = b - j; v = j + 1 < n ? B[j] * (1 - t) + B[j + 1] * t : -140; }
      else { v = -200; for (let j = Math.floor(b0); j <= Math.min(n - 1, Math.ceil(b1)); j++) if (B[j] > v) v = B[j]; }
      v += 4.5 * Math.log2(f / 1000);
      const p = out[i]; out[i] = v > p ? p + (v - p) * 0.55 : p + (v - p) * 0.11;
    }
    return out;
  };
  const SY = v => (-6 - v) / 94 * cv.H;   // the spectrum's scale: −6 … −100 dB (tilted 4.5 dB/oct about 1 kHz)
  const drawSpec = (g, S, fill, line) => {
    const N = S.length - 1; g.beginPath(); g.moveTo(0, cv.H);
    for (let i = 0; i <= N; i++) g.lineTo(i / N * cv.W, clamp(SY(S[i]), -2, cv.H + 2));
    g.lineTo(cv.W, cv.H); g.closePath(); g.fillStyle = fill; g.fill();
    g.beginPath(); for (let i = 0; i <= N; i++) { const y = clamp(SY(S[i]), -2, cv.H + 2); if (i) g.lineTo(i / N * cv.W, y); else g.moveTo(0, y); } g.strokeStyle = line; g.lineWidth = 1; g.stroke();
  };
  const path = (g, a, N) => { g.beginPath(); for (let i = 0; i <= N; i++) { const y = Y(a[i]); if (i) g.lineTo(i / N * cv.W, y); else g.moveTo(0, y); } };
  /* [12-19 こあ「マスタリングプラグイン周りも減らせる負荷は減らしたい」] what moves on every frame is the spectra (and the
     readout): the grid under them and the curves, the labels and the nodes over them are drawn once into a picture of
     their own (again when the EQ, the size, the range or the band in hand changes), and each frame puts the two down
     around the spectra: the glow of the whole curve (a blur) was the frame's dearest part */
  const layer = (id, key, W, H, fn) => {
    const bw = cv.width, bh = cv.height; let L = V[id];
    if (!L) { L = V[id] = document.createElement('canvas'); L.key = null; }
    if (L.width !== bw || L.height !== bh) { L.width = bw; L.height = bh; L.key = null; }
    if (L.key !== key) { const c = L.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, bw, bh); c.setTransform(bw / W, 0, 0, bh / H, 0, 0); fn(c); L.key = key; }
    return L;
  };
  const under = (g, W, H) => {
    const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#0c1016'); bg.addColorStop(1, '#080a0e'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
    // the grid: decades and their 2 / 5, the dB lines
    g.lineWidth = 1;
    for (const f of [20, 30, 40, 50, 60, 70, 80, 90, 100, 200, 300, 400, 500, 600, 700, 800, 900, 1000, 2000, 3000, 4000, 5000, 6000, 7000, 8000, 9000, 10000, 20000]) {
      const x = Math.round(X(f)) + 0.5, major = [100, 1000, 10000].includes(f), mid = [20, 50, 200, 500, 2000, 5000, 20000].includes(f);
      g.strokeStyle = major ? 'rgba(255,255,255,.085)' : mid ? 'rgba(255,255,255,.05)' : 'rgba(255,255,255,.022)'; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke();
    }
    const st = V.R <= 6 ? 1 : V.R <= 12 ? 3 : 6;
    for (let d = -V.R; d <= V.R + 1e-9; d += st) { const y = Math.round(Y(d)) + 0.5; g.strokeStyle = d === 0 ? 'rgba(255,255,255,.14)' : 'rgba(255,255,255,.035)'; g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
  };
  const overL = (g, W, H) => {
    const eq = FX(k), st = V.R <= 6 ? 1 : V.R <= 12 ? 3 : 6;
    // the curves: each band (the selected one filled), then the whole
    const C = curves(), N = C.N;
    eq.bands.forEach((b, i) => {
      if (!b.on) return; const a = C.per[i], col = BC[i];
      if (i === V.sel || i === V.hov || i === V.drag) {
        g.beginPath(); g.moveTo(0, Y(0)); for (let j = 0; j <= N; j++) g.lineTo(j / N * W, Y(clamp(a[j], -V.R * 1.6, V.R * 1.6))); g.lineTo(W, Y(0)); g.closePath();
        g.fillStyle = col + '26'; g.fill();
      }
      path(g, Array.from(a, v => clamp(v, -V.R * 1.6, V.R * 1.6)), N); g.strokeStyle = col + (i === V.sel ? 'cc' : '66'); g.lineWidth = 1.2; g.stroke();
    });
    g.save(); g.shadowColor = 'rgba(79,214,255,.55)'; g.shadowBlur = 10;
    path(g, Array.from(C.M, v => clamp(v, -V.R * 1.6, V.R * 1.6)), N); g.strokeStyle = '#f3f8fc'; g.lineWidth = 2.2; g.stroke();
    g.restore();
    if (C.S) {
      g.save(); g.setLineDash([6, 4]); path(g, Array.from(C.S, v => clamp(v, -V.R * 1.6, V.R * 1.6)), N); g.strokeStyle = '#ffa8e0'; g.lineWidth = 1.8; g.stroke(); g.restore();
      g.font = '700 10px Outfit, sans-serif'; g.fillStyle = '#f3f8fc'; g.fillText('MID', W - 34, clamp(Y(C.M[N]) - 6, 12, H - 18)); g.fillStyle = '#ffa8e0'; g.fillText('SIDE', W - 34, clamp(Y(C.S[N]) + 14, 24, H - 6));
    }
    // the labels
    g.font = '600 10px "JetBrains Mono", monospace'; g.fillStyle = 'rgba(200,210,222,.42)'; g.textAlign = 'center';
    for (const [f, t] of [[20, '20'], [50, '50'], [100, '100'], [200, '200'], [500, '500'], [1000, '1k'], [2000, '2k'], [5000, '5k'], [10000, '10k'], [20000, '20k']]) g.fillText(t, X(f), H - 6);
    g.textAlign = 'right'; for (let d = -V.R; d <= V.R + 1e-9; d += st * (V.R > 12 ? 2 : 1)) { if (d === -V.R) continue; g.fillText((d > 0 ? '+' : '') + d, W - 6, Y(d) - 3); }
    g.textAlign = 'left';
    // the nodes
    for (let i = 0; i < 8; i++) {
      const b = eq.bands[i]; if (!b.on && i !== V.sel) continue;
      const [x, y] = nodeXY(i), col = BC[i], act = i === V.sel || i === V.hov || i === V.drag;
      if (act) { g.beginPath(); g.arc(x, y, 15, 0, 7); g.fillStyle = col + '22'; g.fill(); }
      g.beginPath(); g.arc(x, y, 8.5, 0, 7);
      if (b.on) { g.fillStyle = col; g.fill(); } else { g.fillStyle = '#0c1016'; g.fill(); g.strokeStyle = col; g.lineWidth = 1.5; g.stroke(); }
      if (i === V.sel) { g.beginPath(); g.arc(x, y, 11.5, 0, 7); g.strokeStyle = '#ffffff'; g.lineWidth = 1.4; g.stroke(); }
      g.fillStyle = b.on ? '#0a0d12' : col; g.font = '700 10px "JetBrains Mono", monospace'; g.textAlign = 'center'; g.fillText(String(i + 1), x, y + 3.5); g.textAlign = 'left';
      if (b.ch !== 'st') { g.font = '700 8.5px Outfit, sans-serif'; g.fillStyle = col; g.fillText(b.ch === 'm' ? 'M' : 'S', x + 10, y - 8); }
    }
  };
  const draw = () => {
    if (!FX(k)) return;
    const g = cv.fit(), W = cv.W, H = cv.H; if (!W) return;
    const eq = FX(k), sk = W + 'x' + H + ':' + cv.width + ':' + V.R + ':' + (document.fonts ? document.fonts.status : '');
    g.drawImage(layer('lU', sk, W, H, c => under(c, W, H)), 0, 0, W, H);
    // the spectra
    const au = A().audio;
    if (V.an !== 'off' && au && au.node) {
      if (V.an === 'both') { V.specIn = spec(au.analyser('in'), V.specIn); if (V.specIn) drawSpec(g, V.specIn, 'rgba(120,135,155,.10)', 'rgba(150,165,185,.22)'); }
      V.specEq = spec(au.analyser('eq'), V.specEq);
      if (V.specEq) { const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, 'rgba(79,214,255,.30)'); gr.addColorStop(1, 'rgba(79,214,255,.02)'); drawSpec(g, V.specEq, gr, 'rgba(120,225,255,.45)'); }
    }
    g.drawImage(layer('lO', sk + JSON.stringify(eq) + ':' + V.sel + ':' + V.hov + ':' + V.drag, W, H, c => overL(c, W, H)), 0, 0, W, H);
    // the readout of the band under the pointer (or being moved)
    const ri = V.drag >= 0 ? V.drag : V.hov;
    if (ri >= 0) {
      const b = eq.bands[ri], [x, y] = nodeXY(ri), L = [BT_NAME[b.t] + (b.ch !== 'st' ? ' · ' + (b.ch === 'm' ? 'MID' : 'SIDE') : ''), P.fmtHz(b.f) + '  ' + P.note(b.f), isCut(b) ? b.s + ' dB/oct' : P.fmtDb(b.g, 1) + ' dB   Q ' + b.q.toFixed(2)];
      g.font = '600 11px "JetBrains Mono", monospace'; const w = Math.max(...L.map(t => g.measureText(t).width)) + 18, hh = 50;
      let bx = x + 16, by = y - hh - 10; if (bx + w > W - 4) bx = x - 16 - w; if (by < 4) by = y + 16;
      g.fillStyle = 'rgba(14,18,24,.92)'; g.strokeStyle = BC[ri] + '88'; g.lineWidth = 1; g.beginPath(); g.roundRect(bx, by, w, hh, 7); g.fill(); g.stroke();
      g.fillStyle = BC[ri]; g.font = '700 9.5px Outfit, sans-serif'; g.fillText(L[0], bx + 9, by + 15);
      g.fillStyle = '#e6ebf2'; g.font = '600 11px "JetBrains Mono", monospace'; g.fillText(L[1], bx + 9, by + 30); g.fillText(L[2], bx + 9, by + 44);
    } else if (V.mx >= 0 && V.drag < 0) {   // the frequency under the pointer
      g.font = '600 10px "JetBrains Mono", monospace'; g.fillStyle = 'rgba(220,230,240,.55)'; const f = Fx(V.mx), t = P.fmtHz(f) + ' · ' + P.note(f).split(' ')[0];
      g.fillText(t, clamp(V.mx + 8, 4, W - g.measureText(t).width - 4), 14);
    }
  };
  // ---- the pointer on the display
  let dragS = null, wheelT = 0;
  cv.onpointermove = e => {
    const [x, y] = cv.xy(e); V.mx = x; V.my = y;
    if (dragS) {
      const b0 = dragS.b, fine = e.shiftKey ? 0.15 : 1, dx = (x - dragS.x) * fine, dy = (y - dragS.y) * fine;
      const f = clamp(Math.exp(Math.log(b0.f) + dx / cv.W * LF), 10, 30000), gg = isCut(b0) ? b0.g : clamp(b0.g + (Gy(dragS.y0 + dy) - Gy(dragS.y0)), -30, 30);
      change(k, p => { const b = p.bands[dragS.i]; b.f = +f.toPrecision(4); if (!isCut(b)) b.g = Math.round(gg * 10) / 10; }, 'move'); return;
    }
    const i = hit(x, y); if (i !== V.hov) { V.hov = i; cv.style.cursor = i >= 0 ? 'grab' : 'crosshair'; }
  };
  cv.onpointerleave = () => { if (!dragS) { V.hov = -1; V.mx = -1; } };
  cv.onpointerdown = e => {
    if (e.button !== 0) return; const [x, y] = cv.xy(e), i = hit(x, y); if (i < 0) return;
    e.preventDefault(); V.sel = i; selUpd();
    if (e.altKey) { change(k, p => { p.bands[i].on = !p.bands[i].on; }); return; }
    if (!band(i).on) { change(k, p => { p.bands[i].on = true; }); return; }
    cv.setPointerCapture(e.pointerId); V.drag = i; cv.style.cursor = 'grabbing';
    dragS = { i, x, y, y0: nodeXY(i)[1], b: Object.assign({}, band(i)) }; P.edit('all', null, 'start');
    cv.onpointerup = cv.onpointercancel = () => { cv.onpointerup = cv.onpointercancel = null; dragS = null; V.drag = -1; cv.style.cursor = 'grab'; change(k, () => {}, 'end'); };
  };
  cv.ondblclick = e => {
    const [x, y] = cv.xy(e), i = hit(x, y);
    if (i >= 0) { change(k, p => { p.bands[i].on = false; }); return; }
    // a new band where it was asked for: the free slot whose kind fits the place best
    const f = Fx(x), eq = FX(k), free = eq.bands.map((b, j) => j).filter(j => !eq.bands[j].on); if (!free.length) return;
    const want = f < 40 ? 'hp' : f > 16000 ? 'lp' : 'pk';
    let j = free.find(q => eq.bands[q].t === want); if (j == null) j = free.find(q => eq.bands[q].t === 'pk'); if (j == null) j = free[0];
    change(k, p => { const b = p.bands[j]; b.on = true; b.f = +f.toPrecision(4); if (b.t !== want && want !== 'pk' && b.t !== 'hp' && b.t !== 'lp') b.t = 'pk'; if (!isCut(b)) b.g = Math.round(Gy(y) * 10) / 10; });
    V.sel = j; selUpd();
  };
  cv.onwheel = e => {
    const [x, y] = cv.xy(e), i = hit(x, y) >= 0 ? hit(x, y) : -1; if (i < 0) return;
    e.preventDefault(); const up = e.deltaY < 0, b = band(i);
    if (!wheelT) P.edit('all', null, 'start'); clearTimeout(wheelT);
    change(k, p => { const q = p.bands[i]; if (isCut(q)) { const L = CS.MFX_SLOPES, n = L.indexOf(q.s); q.s = L[clamp(n + (up ? 1 : -1), 0, L.length - 1)]; } else q.q = +clamp(q.q * (up ? 1.08 : 1 / 1.08), 0.1, 30).toPrecision(3); }, 'move');
    wheelT = setTimeout(() => { wheelT = 0; change(k, () => {}, 'end'); }, 450);
    V.sel = i; selUpd(); void b;
  };
  cv.oncontextmenu = e => {
    e.preventDefault(); const [x, y] = cv.xy(e), i = hit(x, y); if (i < 0) return; V.sel = i; selUpd();
    const m = h('div', 'pwmenu'); m.style.setProperty('--pa', BC[i]); const b = band(i);
    const it = (lab, on, fn, cls) => { const q = h('button', (on ? 'on ' : '') + (cls || ''), ''); q.textContent = lab; q.onclick = () => { m.remove(); fn(); }; m.append(q); };
    m.append(h('div', 'pwmg', 'BAND ' + (i + 1)));
    for (const t of CS.MFX_BT) it(BT_NAME[t], b.t === t, () => change(k, p => { p.bands[i].t = t; }));
    m.append(h('hr'));
    for (const [c, lab] of [['st', 'STEREO'], ['m', 'MID'], ['s', 'SIDE']]) it(lab, b.ch === c, () => change(k, p => { p.bands[i].ch = c; }));
    m.append(h('hr'));
    it(b.on ? T('mfxBandOff') : T('mfxBandOn'), false, () => change(k, p => { p.bands[i].on = !p.bands[i].on; }));
    it(T('mfxBandReset'), false, () => change(k, p => { const d = CS.MFX_DEF.eq.bands[i]; Object.assign(p.bands[i], d, { on: p.bands[i].on }); }), 'warn');
    const r = cv.getBoundingClientRect(); const fake = { getBoundingClientRect: () => ({ left: e.clientX, right: e.clientX, top: e.clientY, bottom: e.clientY }) }; void r; P.menu(m, fake);
  };
  // ---- the layout: the display with the output column beside it, the bands as a row of tabs, the chosen band below
  const mOut = P.canvas('pmeter'), MB = { I: [P.ballistics(), P.ballistics()], O: [P.ballistics(), P.ballistics()], last: null, t0: 0 };
  const kO = kk(k, { ak: 'out', label: 'GAIN', size: 'l', min: -24, max: 24, def: 0, bip: 0, step: 0.1, fmt: v => P.fmtDb(v, 1) + ' dB', at: p => p.out, put: (p, v) => { p.out = v; } });
  // Pro-Q style: the display is the editor (double-click adds a point, drag moves it, wheel its Q); the chosen point's
  // few controls float at the display's foot
  const bk = o => kk(k, Object.assign({}, o, { ak: () => 'eq.b' + V.sel + '.' + o.f, at: p => o.at(p.bands[V.sel]), put: (p, v) => o.put(p.bands[V.sel], v), dis: o.dis ? () => o.dis(band(V.sel)) : null }));
  const lOn = P.led({ label: 'ON', get: () => band(V.sel).on, set: v => change(k, p => { p.bands[V.sel].on = v; }) });
  const sT = P.seg({ cls: 'ico', items: CS.MFX_BT.map(t => [t, `<span style="display:inline-grid">${ico(t)}</span>`, BT_NAME[t]]), get: () => band(V.sel).t, set: v => change(k, p => { p.bands[V.sel].t = v; }) });
  const kF = bk({ f: 'f', label: 'FREQ', size: 's', min: 10, max: 30000, def: 1000, map: 'log', fmt: v => (v >= 1000 ? (v / 1000).toFixed(v >= 10000 ? 1 : 2) + ' kHz' : v.toFixed(v < 100 ? 1 : 0) + ' Hz'), parse: s => { const v = parseFloat(s); return /k/i.test(s) ? v * 1000 : v; }, at: b => b.f, put: (b, v) => { b.f = +v.toPrecision(4); } });
  const kG = bk({ f: 'g', label: 'GAIN', size: 's', min: -30, max: 30, def: 0, bip: 0, step: 0.1, fmt: v => P.fmtDb(v, 1) + ' dB', at: b => b.g, put: (b, v) => { b.g = v; }, dis: b => b.t === 'hp' || b.t === 'lp' });
  const kQ = bk({ f: 'q', label: 'Q', size: 's', min: 0.1, max: 30, def: 1, map: 'log', fmt: v => v.toFixed(2), at: b => b.q, put: (b, v) => { b.q = +v.toPrecision(3); }, dis: b => b.t === 'hp' || b.t === 'lp' });
  const sS = P.seg({ items: CS.MFX_SLOPES.map(s => [s, String(s)]), get: () => band(V.sel).s, set: v => change(k, p => { p.bands[V.sel].s = v; }) });
  const sC = P.seg({ items: [['st', 'ST'], ['m', 'MID'], ['s', 'SIDE']], get: () => band(V.sel).ch, set: v => change(k, p => { p.bands[V.sel].ch = v; }) });
  const pop = h('div', 'peqpop'), tt = h('div', 'peqtt'), tn = h('b', '', ''), tk = h('small', '', '');
  const prv = h('button', 'pwib', '‹'), nxt = h('button', 'pwib', '›'); prv.title = nxt.title = T('mfxBandH');
  const step = d => { const on = FX(k).bands.map((b, j) => j).filter(j => band(j).on); if (!on.length) return; const n = on.indexOf(V.sel); V.sel = on[((n < 0 ? 0 : n + d) + on.length) % on.length]; selUpd(); };
  prv.onclick = () => step(-1); nxt.onclick = () => step(1);
  const nav = h('div', 'peqnav'); nav.append(prv, tt, nxt); tt.append(h('i'), tn, tk);
  const head = h('div', 'prow'); head.style.cssText = 'gap:8px;align-items:center'; head.append(nav, lOn);
  const slopeF = h('div', 'pfld'); slopeF.append(h('span', 'plbl', 'dB/OCT'), sS);
  const gq = h('div', 'pfgq'); gq.append(kG, kQ);
  const pl = h('div', 'pfld'); pl.append(h('span', 'plbl', 'PLACE'), sC);
  pop.append(head, h('i', 'pdv'), sT, h('i', 'pdv'), kF, gq, slopeF, h('i', 'pdv'), pl);
  const scr = P.screen(cv, pop); scr.classList.add('peqscr');
  const stage = h('div', 'pstage'); stage.append(scr, P.rail('OUTPUT', kO, mOut)); body.append(stage);
  const sPh = sg(k, { items: [['nat', 'NATURAL', T('mfxNatH')], ['lin', 'LINEAR', T('mfxLinH')]], at: p => p.ph, put: (p, v) => { p.ph = v; } });
  const sAn = P.seg({ items: [['both', 'PRE+POST'], ['post', 'POST'], ['off', 'OFF']], get: () => V.an, set: v => { V.an = v; savePref(); } });
  const sR = P.seg({ items: [[6, '±6'], [12, '±12'], [30, '±30']], get: () => V.R, set: v => { V.R = v; savePref(); } });
  const lat = h('b', '', '');
  const foot = h('div', ''); foot.style.display = 'contents'; foot.append(h('span', '', 'PHASE'), sPh, h('span', '', 'ANALYZER'), sAn, h('span', '', 'RANGE'), sR, h('span', 'sp'), h('span', '', 'LATENCY'), lat);
  const ctls = [lOn, sT, kF, kG, kQ, sS, sC, kO, sPh, sAn, sR];
  function selUpd() {
    const b = band(V.sel); pop.style.setProperty('--bc', BC[V.sel]); pop.style.setProperty('--pa', BC[V.sel]); tn.textContent = String(V.sel + 1); tk.textContent = BT_NAME[b.t] + (b.ch !== 'st' ? ' · ' + (b.ch === 'm' ? 'MID' : 'SIDE') : '');
    pop.classList.toggle('off', !b.on); const cut = isCut(b); gq.hidden = cut; slopeF.hidden = !cut;
    for (const c of ctls) c.upd();
  }
  const meter = t => {
    const L = fxNow(), dt = MB.t0 ? Math.min(0.1, (t - MB.t0) / 1000) : 0; MB.t0 = t;
    if (L && L !== MB.last) { MB.last = L; const io = L.fx.io && L.fx.io.eq; if (io) { MB.I[0].feed(io[0], t); MB.I[1].feed(io[1], t); MB.O[0].feed(io[2], t); MB.O[1].feed(io[3], t); } }
    for (const b of [...MB.I, ...MB.O]) b.step(dt, t);
    meters(mOut, [['IN', MB.I, '#9aa6b6'], ['OUT', MB.O, ACC.eq]]);
  };
  return frame(k, {
    w: 980, kind: 'BIT8YTE · 8-BAND MASTERING EQ', body, foot, presets: EQ_PRESETS, help: T('mfxEqH'),
    sync: () => { selUpd(); const eq = FX(k), sr = SR(), L = eq.ph === 'lin' ? 512 + (sr <= 50000 ? 16384 : sr <= 100000 ? 32768 : 65536) / 2 : sr < 88200 ? 127 : 0; lat.textContent = (L / sr * 1000).toFixed(1) + ' ms (' + L + ')'; },
    tick: t => { draw(); meter(t); },
  });
}

/* ---------------- MASTER COMP ---------------- */
const CPP = (n, p, x, g) => ({ n, g, v: Object.assign({ p: [Object.assign({}, CS.MFX_CP, p), Object.assign({}, CS.MFX_CP, (x && x.p1) || p)] }, x ? Object.assign({}, x, { p1: undefined }) : {}) });
const COMP_PRESETS = [
  CPP('Init', {}, null, 'Basic'),
  CPP('Master Glue', { thr: -20, ratio: 1.6, att: 30, rel: 300, knee: 8, gain: 1.5, hpf: 60, rms: 20, qtR: 1.3, mem: 25, tov: 30 }, null, 'Mastering'),
  CPP('Gentle 2:1', { thr: -18, ratio: 2, att: 25, rel: 400, knee: 6, gain: 1 }, null, 'Mastering'),
  CPP('Transparent Leveler', { thr: -26, ratio: 1.5, att: 80, rel: 1200, knee: 12, relax: 40, curve: 80, gain: 2, rms: 60, e2: 50, e2t: 1500, mem: 50 }, { gm: true }, 'Mastering'),
  CPP('Smooth Program (RMS)', { thr: -22, ratio: 1.8, att: 40, rel: 500, knee: 10, gain: 1.5, rms: 70, ldR: 0.7, qtR: 1.4, mem: 40, e2: 30 }, null, 'Mastering'),
  CPP('Three-Band Detector', { thr: -20, ratio: 2, att: 25, rel: 300, knee: 8, gain: 1.5, mb: true, x1: 150, x2: 3500, bw: [60, 100, 110], br: [70, 20, 0], bx: [0.6, 1, 1.5] }, null, 'Mastering'),
  CPP('Warm Glue (Hygge)', { thr: -16, ratio: 2, att: 30, rel: 350, knee: 8, chr: 'hygge', gain: 1 }, null, 'Mastering'),
  CPP('Tube Bus', { thr: -18, ratio: 2, att: 35, rel: 400, knee: 10, chr: 'tube', drv: 55, rms: 50, gain: 1 }, null, 'Character'),
  CPP('Bass Friendly', { thr: -20, ratio: 2, att: 30, rel: 300, knee: 8, hpf: 120, gain: 1 }, { lnk: 100 }, 'Mastering'),
  CPP('Upward Detail', { thr: -14, ratio: 1.5, att: 20, rel: 300, knee: 8, rms: 40, up: 6, uthr: -42, urat: 1.6 }, null, 'Mastering'),
  CPP('Chip Tamer (dip 3k)', { thr: -20, ratio: 2.5, att: 15, rel: 250, knee: 6, emT: 'dip', emF: 3000, emG: 6, gain: 1.5, tov: 40 }, null, 'Chiptune'),
  CPP('Square Lead Control', { thr: -22, ratio: 3, att: 8, rel: 180, knee: 4, emT: 'emph', emF: 2500, emG: 6, gain: 2 }, null, 'Chiptune'),
  CPP('Pulse Bass Safe', { thr: -20, ratio: 2.5, att: 20, rel: 250, knee: 6, gain: 1.5, mb: true, x1: 120, x2: 4000, bw: [55, 100, 100], br: [80, 20, 0], bx: [0.5, 1, 1.3] }, null, 'Chiptune'),
  CPP('Punchy Drums', { thr: -22, ratio: 4, att: 40, rel: 120, knee: 4, gain: 3, tov: -60, tpk: 5 }, null, 'Character'),
  CPP('Parallel Smash', { thr: -36, ratio: 8, att: 5, rel: 80, knee: 3, mix: 35, gain: 6, chr: 'diode', drv: 60 }, null, 'Character'),
  CPP('Fast Peak Catch', { thr: -10, ratio: 6, att: 2, rel: 60, knee: 2, tov: 80 }, { look: 2 }, 'Character'),
  CPP('Bright Air', { thr: -20, ratio: 2, att: 25, rel: 250, knee: 8, chr: 'bright', drv: 45, gain: 1 }, null, 'Character'),
  CPP('M/S Width Control', { thr: -20, ratio: 2, att: 25, rel: 300, knee: 6 }, { mode: 'ms', link: false, p1: { thr: -26, ratio: 3, att: 15, rel: 250, knee: 6 } }, 'M/S · L/R'),
  CPP('Dual Mono Glue', { thr: -20, ratio: 1.8, att: 30, rel: 300, knee: 8 }, { mode: 'lr', link: true, lnk: 50, lmax: 3 }, 'M/S · L/R'),
];
/* [12-19 こあ2「どれもお願いします」（最高峰のマスタリングコンプと比べて足りないもの）] the styles: how the detector, the timing and
   the colour behave, as one choice; the dynamics (threshold, ratio, attack, release, knee), the side chain's filter and
   the make-up are kept */
const CSD = { rms: 0, hold: 0, e2: 0, e2t: 600, e2s: 0, ldA: 1, ldR: 1, qtA: 1, qtR: 1, ldX: 6, mem: 0, tov: 0, tpk: 6, mb: false, x1: 200, x2: 3000, bw: [100, 100, 100], br: [0, 0, 0], bx: [1, 1, 1], up: 0, uthr: -40, urat: 1.5, chr: 'off', drv: 50, pre: false };
const CST = (n, g, v) => ({ n, g, v: Object.assign({}, CSD, v) });
const COMP_STYLES = [
  CST('Clean', 'Basic', {}),
  CST('Transparent', 'Mastering', { rms: 30, e2: 40, e2t: 900, mem: 30, tov: 40 }),
  CST('Program', 'Mastering', { rms: 50, ldR: 0.7, qtR: 1.4, mem: 40, e2: 30 }),
  CST('Bus Glue', 'Mastering', { rms: 20, ldA: 0.8, qtR: 1.3, mem: 25, tov: 30 }),
  CST('Smooth RMS', 'Mastering', { rms: 100, e2s: 8, mem: 20 }),
  CST('Leveler', 'Mastering', { rms: 80, hold: 30, e2: 60, e2t: 2500, mem: 60 }),
  CST('Bass Safe', 'Mastering', { mb: true, x1: 120, x2: 4000, bw: [55, 100, 100], br: [80, 20, 0], bx: [0.5, 1, 1.3] }),
  CST('Upward Detail', 'Mastering', { rms: 40, up: 6, uthr: -42, urat: 1.6 }),
  CST('Opto', 'Vintage', { rms: 60, ldR: 0.5, qtR: 2.5, mem: 70, e2: 50, e2t: 1800 }),
  CST('Vari-Mu', 'Vintage', { rms: 70, ldA: 0.7, ldR: 0.8, qtR: 1.5, e2: 40, chr: 'tube', drv: 40 }),
  CST('FET', 'Vintage', { ldA: 2, ldR: 1.6, qtR: 0.8, tov: -30, chr: 'diode', drv: 45 }),
  CST('Punch', 'Character', { tov: -70, tpk: 5, ldR: 1.4, qtR: 0.8 }),
  CST('Tight Low', 'Character', { mb: true, x1: 160, x2: 2500, bw: [130, 100, 80], br: [60, 20, 0], bx: [0.6, 1, 1.6] }),
  CST('Bright', 'Character', { rms: 30, chr: 'bright', drv: 45, tov: 30 }),
  CST('Chip Tamer', 'Chiptune', { mb: true, x1: 250, x2: 2500, bw: [80, 110, 140], br: [40, 0, 0], bx: [0.7, 1.2, 2], tov: 40 }),
];
const styleOf = c => { const eq = (a, b) => (Array.isArray(a) ? a.every((x, i) => Math.abs(x - b[i]) < 1e-6) : typeof a === 'number' ? Math.abs(a - b) < 1e-6 : a === b); for (const s of COMP_STYLES) if (Object.keys(CSD).every(f => eq(s.v[f], c[f]))) return s.n; return null; };
/* [12-19 こあ2「Tone〜のプラグインは音は良いが初心者にはハードルが高すぎる。設計思想を理解した上でツマミ類をワンノブ化、使いやすさを追求」]
   the EASY page: four knobs that set everything else (as a mastering engineer would turn the many together).
   AMOUNT: how much, the same on any song (the threshold follows the music's loudness: AUTO THR; the ratio, the knee,
   the memory and the make-up with it). SPEED: slow and gentle ↔ fast and tight (attack and release together).
   FEEL: punch (the transients let through) ↔ smooth (RMS, transients caught, a second slow envelope). COLOUR: the
   character's drive, in the colour chosen under it. The knobs keep where they were left (proj.mfx.comp.easy) */
const EZ = { amt: 30, spd: 50, feel: 0, col: 0, ct: 'tube' };
const easyApply = (c, e) => {
  const a = e.amt / 100, s = e.spd / 100, f = e.feel / 100;
  c.athr = true; c.auto = false;
  c.ratio = +(1.2 * Math.pow(5 / 1.2, a)).toFixed(2); c.thr = +(-6 - 18 * a).toFixed(1); c.knee = +(12 - 6 * a).toFixed(1);
  c.att = +(60 * Math.pow(3 / 60, s)).toPrecision(3); c.rel = +(900 * Math.pow(80 / 900, s)).toPrecision(3);
  c.mem = Math.round(30 * a);
  if (f >= 0) { c.rms = Math.round(70 * f); c.e2 = Math.round(40 * f); c.e2t = 1200; c.tov = Math.round(40 * f); }
  else { c.rms = 0; c.e2 = 0; c.e2t = 600; c.tov = Math.round(80 * f); }
  c.chr = e.col > 0.5 ? e.ct : 'off'; c.hygge = c.chr === 'hygge'; c.drv = e.col > 0.5 ? Math.round(e.col) : 50;
  // (the make-up: half of what a loud moment is turned down; with AUTO THR the music's mean sits near −20 at the detector, its loud moments near −10)
  c.gain = +(0.5 * CS.mfxCompGR(c, -10)).toFixed(1);
};
const OSL = { 1: 0, 2: 127, 4: 137, 8: 140 };   // (the oversamplers' latency, mfx.js MFX_OS)
function compWin() {
  const k = 'comp', body = h('div', 'pcmp');
  const hist = P.canvas('pdisp hist'), tf = P.canvas('pdisp tf'), mIn = P.canvas('pmeter'), mOut = P.canvas('pmeter');
  const HN = 300, H = { i: new Float32Array(HN).fill(-120), o: new Float32Array(HN).fill(-120), g0: new Float32Array(HN), g1: new Float32Array(HN), n: 0, last: null, gr: [0, 0] };
  const BI = [P.ballistics(), P.ballistics()], BO = [P.ballistics(), P.ballistics()], BG = [P.ballistics(40), P.ballistics(40)];
  // the reduction meter's ballistics (TRUE GR: as it is, VU: 300 ms both ways, PPM: 10 ms up, 12 dB a second down)
  const BP = [P.ballistics(12), P.ballistics(12)], VU = [0, 1].map(() => ({ v: 0, pk: 0, pt: 0, cl: false }));
  const p = () => FX(k);
  const dual = () => p().mode !== 'st' && !p().link;
  const names = () => (p().mode === 'ms' ? ['MID', 'SIDE'] : p().mode === 'lr' ? ['LEFT', 'RIGHT'] : ['STEREO', '']);
  // every per-channel control edits the set chosen at the page bar's right (two sets), else both at once
  let adv = 0; const J = () => (dual() ? adv : 0); const c0 = () => p().p[J()];
  const ak = o => kk(k, Object.assign({}, o, { ak: o.f ? () => 'comp.p' + J() + '.' + o.f : null, at: q => o.at(q.p[J()]), put: (q, v) => { o.put(q.p[J()], v); if (!dual()) o.put(q.p[1], v); } }));
  const aset = fn => change(k, q => { fn(q.p[J()]); if (!dual()) fn(q.p[1]); });
  const al = o => P.led(Object.assign({ get: () => !!o.at(c0()), set: v => aset(c => o.put(c, v)) }, o));
  const arr = (f, j, v) => c => { c[f] = c[f].slice(); c[f][j] = v; };
  // input → the curve and the history → output
  const kTh = ak({ f: 'thr', label: 'THRESHOLD', size: 'xl', min: -60, max: 0, def: -18, step: 0.1, fmt: v => (c0() && c0().athr ? 'AUTO ' + P.fmtDb(v, 1) : P.fmtDb(v, 1) + ' dB'), at: c => c.thr, put: (c, v) => { c.thr = v; } });
  const kMk = ak({ f: 'gain', label: 'MAKEUP', size: 'l', min: -20, max: 20, def: 0, bip: 0, step: 0.1, fmt: v => P.fmtDb(v, 1) + ' dB', at: c => c.gain, put: (c, v) => { c.gain = v; } });
  const lAu = al({ label: 'AUTO', title: T('mfxAutoH'), at: c => c.auto, put: (c, v) => { c.auto = v; } });
  const lGm = ld(k, { label: 'MATCH', title: T('mfxCgmH'), at: q => q.gm, put: (q, v) => { q.gm = v; } });
  const aur = h('div', 'prow pcaut'); aur.append(lAu, lGm);
  const kMx = ak({ f: 'mix', label: 'DRY / WET', size: 'm', min: 0, max: 100, def: 100, step: 1, fmt: v => Math.round(v) + '%', at: c => c.mix, put: (c, v) => { c.mix = v; } });
  const stage = h('div', 'pstage');
  const disp = h('div', 'prow pdual'); disp.append(P.screen(tf), P.screen(hist));
  stage.append(P.rail('INPUT', kTh, mIn), disp, P.rail('OUTPUT', kMk, aur, kMx, mOut)); body.append(stage);
  // ---- page 1, the main controls: the dynamics, the character, the side chain, the channels
  const pane = (...kids) => { const d = h('div', 'pfg'); d.append(...kids.filter(x => !x.classList.contains('pdv'))); return d; };
  const pane3 = (...kids) => { const d = pane(...kids); d.classList.add('pfg3'); return d; };
  const kRa = ak({ f: 'ratio', label: 'RATIO', size: 'l', min: 1, max: 20, def: 2, map: 'log', fmt: v => v.toFixed(v < 10 ? 2 : 1) + ' : 1', at: c => c.ratio, put: (c, v) => { c.ratio = +v.toFixed(2); } });
  const kAt = ak({ f: 'att', label: 'ATTACK', size: 'l', min: 0, max: 250, def: 25, map: 'pow', k: 3, fmt: fmtMs, at: c => c.att, put: (c, v) => { c.att = +v.toPrecision(3); } });
  const kRe = ak({ f: 'rel', label: 'RELEASE', size: 'l', min: 5, max: 2500, def: 400, map: 'log', fmt: fmtMs, at: c => c.rel, put: (c, v) => { c.rel = +v.toPrecision(3); } });
  const kKn = ak({ f: 'knee', label: 'KNEE', size: 'l', min: 0, max: 24, def: 6, step: 0.1, fmt: v => v.toFixed(1) + ' dB', at: c => c.knee, put: (c, v) => { c.knee = v; } });
  const kRx = ak({ f: 'relax', label: 'RELAX', size: 'l', min: 0, max: 100, def: 0, step: 1, fmt: v => Math.round(v) + '%', at: c => c.relax, put: (c, v) => { c.relax = v; } });
  const kCv = ak({ f: 'curve', label: 'REL. CURVE', size: 'l', min: 0, max: 100, def: 50, step: 1, fmt: v => (v < 1 ? 'LINEAR' : v > 99 ? 'LOG' : Math.round(v) + '%'), at: c => c.curve, put: (c, v) => { c.curve = v; } });
  const kGl = ak({ f: 'grl', label: 'GR LIMIT', size: 'l', min: 0, max: 30, def: 0, step: 0.1, fmt: v => (v < 0.05 ? 'OFF' : v.toFixed(1) + ' dB'), at: c => c.grl, put: (c, v) => { c.grl = v < 0.05 ? 0 : v; } });
  const CHR = [['off', 'OFF'], ['hygge', 'HYGGE'], ['tube', 'TUBE'], ['diode', 'DIODE'], ['bright', 'BRIGHT']];
  const sCh = P.seg({ cls: 'v', items: CHR.map(([v, l]) => [v, l, T(v === 'hygge' ? 'mfxHyggeH' : 'mfxChr_' + v)]), get: () => c0().chr, set: v => aset(c => { c.chr = v; c.hygge = v === 'hygge'; }) });
  const noChr = () => c0().chr === 'off';
  const kDr = ak({ label: 'DRIVE', size: 'l', min: 0, max: 100, def: 50, step: 1, title: T('mfxDrvH'), fmt: v => Math.round(v) + '%', at: c => c.drv, put: (c, v) => { c.drv = Math.round(v); }, dis: noChr });
  const lPre = al({ label: 'PRE', title: T('mfxPreH'), at: c => c.pre, put: (c, v) => { c.pre = v; }, dis: noChr });
  const chc = h('div', 'pcol pcchr'); chc.append(h('span', 'plbl', 'COLOUR'), sCh);
  const drc = h('div', 'pcol pcdrv'); drc.append(kDr, lPre);
  const kHp = ak({ f: 'hpf', label: 'HIGH-PASS', size: 'l', min: 0, max: 500, def: 0, map: 'pow', k: 2, fmt: v => (v < 1 ? 'OFF' : Math.round(v) + ' Hz'), at: c => c.hpf, put: (c, v) => { c.hpf = v < 1 ? 0 : Math.round(v); } });
  const sEm = P.seg({ cls: 'v', items: [['off', 'OFF'], ['emph', 'EMPHASIS'], ['dip', 'DIP'], ['lp', 'LOW-PASS']], get: () => c0().emT, set: v => aset(c => { c.emT = v; }) });
  const kEf = ak({ f: 'emF', label: 'FREQUENCY', size: 'l', min: 100, max: 16000, def: 2500, map: 'log', fmt: v => fmtHzS(v) + (v < 1000 ? ' Hz' : 'Hz'), at: c => c.emF, put: (c, v) => { c.emF = Math.round(v); }, dis: () => c0().emT === 'off' });
  const kEg = ak({ f: 'emG', label: 'AMOUNT', size: 'l', min: 0, max: 18, def: 6, step: 0.1, fmt: v => v.toFixed(1) + ' dB', at: c => c.emG, put: (c, v) => { c.emG = v; }, dis: () => { const t = c0().emT; return t === 'off' || t === 'lp'; } });
  const lS = ld(k, { label: 'LISTEN', title: T('mfxSclH'), at: q => q.scl, put: (q, v) => { q.scl = v; } }); lS.style.setProperty('--lc', '#ff8d80');
  // (a new mode starts at its own link: the stereo one wholly linked, the two-channel ones each on its own)
  const sM = sg(k, { cls: 'big', items: [['st', 'STEREO', T('mfxStH')], ['lr', 'L / R', T('mfxLrH')], ['ms', 'M / S', T('mfxMsH')]], at: q => q.mode, put: (q, v) => { if (q.mode !== v) q.lnk = v === 'st' ? 100 : 0; q.mode = v; } });
  const lL = ld(k, { label: 'SAME SETTINGS', title: T('mfxLinkH'), at: q => q.link, put: (q, v) => { q.link = v; if (v) q.p[1] = JSON.parse(JSON.stringify(q.p[0])); }, dis: () => p().mode === 'st' });
  const lSo = al({ label: 'SOLO', title: T('mfxSoloH'), at: c => c.solo, put: (c, v) => { c.solo = v; }, dis: () => p().mode === 'st' });
  const kLk = kk(k, { label: 'LINK', size: 'l', min: 0, max: 100, def: 100, step: 1, title: T('mfxLnkH'), fmt: v => Math.round(v) + '%', at: q => q.lnk, put: (q, v) => { q.lnk = Math.round(v); } });
  const kLm = kk(k, { label: 'LINK LIMIT', size: 'l', min: 0, max: 24, def: 0, step: 0.1, title: T('mfxLmaxH'), fmt: v => (v < 0.05 ? 'OFF' : v.toFixed(1) + ' dB'), at: q => q.lmax, put: (q, v) => { q.lmax = v < 0.05 ? 0 : +v.toFixed(1); }, dis: () => p().lnk >= 100 });
  const fld = (lab, el) => { const c = h('div', 'pfld'); c.append(h('span', 'plbl', lab), el); return c; };
  const mNote = h('div', 'pnote');
  const emc = h('div', 'pcol'); emc.style.gap = '4px'; emc.append(h('span', 'plbl', 'FILTER'), sEm);
  const stc = h('div', 'pcol'); stc.style.gap = '10px'; const stl = h('div', 'prow'); stl.style.cssText = 'gap:6px;align-items:center'; stl.append(lL, lSo);
  const stk = h('div', 'prow pclk'); stk.append(kLk, kLm);
  stc.append(fld('MODE', sM), stk, stl);
  const chrSum = c => [c.relax ? 'RELAX ' + Math.round(c.relax) + '%' : '', c.grl ? 'LIMIT ' + c.grl.toFixed(1) : '', c.chr !== 'off' ? c.chr.toUpperCase() + (c.pre ? ' PRE' : '') : ''].filter(Boolean).join(' · ') || 'CLEAN';
  const fl = P.flow('comp', [
    { id: 'dyn', label: 'DYNAMICS', body: pane(kRa, kAt, kRe, kKn), sum: () => { const c = c0(); return c.ratio.toFixed(1) + ':1 · ' + fmtMs(c.att) + ' / ' + fmtMs(c.rel); } },
    { id: 'chr', label: 'CHARACTER', fx: 1.5, body: pane3(kRx, kCv, kGl, chc, drc), sum: () => chrSum(c0()) },
    { id: 'sc', label: 'SIDE CHAIN', body: pane(kHp, h('i', 'pdv'), emc, kEf, kEg, h('i', 'pdv'), lS), sum: () => { const c = c0(); return (c.hpf ? 'HP ' + c.hpf + ' Hz' : 'FULL RANGE') + (c.emT !== 'off' ? ' · ' + { emph: 'EMPH', dip: 'DIP', lp: 'LP' }[c.emT] : '') + (c.sce.some(b => b.on) ? ' · EQ' : ''); } },
    { id: 'st', label: 'CHANNELS', fx: 1.5, body: (() => { const d = h('div', 'pcol'); d.style.gap = '10px'; d.append(stc, mNote); return d; })(), sum: () => ({ st: 'STEREO', lr: 'L / R', ms: 'MID / SIDE' }[p().mode] + ' · LINK ' + p().lnk + '%' + (p().lmax > 0 && p().lnk < 100 ? ' ≤' + p().lmax.toFixed(1) : '')) },
  ]);
  // ---- page 2, the detector: what it listens to (peak or RMS, held, ahead, three bands) and how fast it moves
  const nomb = () => !c0().mb;
  const kRm = ak({ label: 'PEAK ↔ RMS', size: 'l', min: 0, max: 100, def: 0, step: 1, title: T('mfxRmsH'), fmt: v => (v < 0.5 ? 'PEAK' : v > 99.5 ? 'RMS' : Math.round(v) + '%'), at: c => c.rms, put: (c, v) => { c.rms = Math.round(v); } });
  const kHo = ak({ label: 'HOLD', size: 'l', min: 0, max: 200, def: 0, map: 'pow', k: 2, title: T('mfxHoldH'), fmt: v => (v < 0.05 ? 'OFF' : fmtMs(v)), at: c => c.hold, put: (c, v) => { c.hold = v < 0.05 ? 0 : +v.toPrecision(3); } });
  const kLa = kk(k, { label: 'LOOK-AHEAD', size: 'l', min: 0, max: 20, def: 0, map: 'pow', k: 2, title: T('mfxLookH'), fmt: v => (v < 0.05 ? 'OFF' : v.toFixed(1) + ' ms'), at: q => q.look, put: (q, v) => { q.look = v < 0.05 ? 0 : +v.toFixed(1); } });
  const lAt = al({ label: 'AUTO THR', title: T('mfxAthrH'), at: c => c.athr, put: (c, v) => { c.athr = v; } });
  const lMb = al({ label: '3 BANDS', title: T('mfxMbH'), at: c => c.mb, put: (c, v) => { c.mb = v; } });
  const dlc = h('div', 'pcol pcled'); dlc.append(lAt, lMb);
  const kX1 = ak({ label: 'LOW | MID', size: 'm', min: 40, max: 1000, def: 200, map: 'log', fmt: v => fmtHzS(v) + (v < 1000 ? ' Hz' : 'Hz'), at: c => c.x1, put: (c, v) => { c.x1 = Math.round(v); if (c.x2 < c.x1 * 2) c.x2 = Math.min(12000, c.x1 * 2); }, dis: nomb });
  const kX2 = ak({ label: 'MID | HIGH', size: 'm', min: 1000, max: 12000, def: 3000, map: 'log', fmt: v => fmtHzS(v) + 'Hz', at: c => c.x2, put: (c, v) => { c.x2 = Math.max(Math.round(v), c.x1 * 2); }, dis: nomb });
  const bgr = h('div', 'pcbg'); bgr.append(h('i'), h('span', 'plbl', 'LOW'), h('span', 'plbl', 'MID'), h('span', 'plbl', 'HIGH'));
  const bks = [];
  for (const [f, lab, o] of [['bw', 'WEIGHT', { min: 0, max: 200, def: 100, step: 1, fmt: v => Math.round(v) + '%' }], ['br', 'RMS', { min: 0, max: 100, def: 0, step: 1, fmt: v => (v < 0.5 ? 'PEAK' : Math.round(v) + '%') }], ['bx', 'SPEED', { min: 0.1, max: 10, def: 1, bip: 1, map: 'log', fmt: v => '×' + v.toFixed(v < 1 ? 2 : 1) }]]) {
    bgr.append(h('span', 'plbl', lab));
    for (let j = 0; j < 3; j++) { const kb = ak(Object.assign({ label: '', size: 's', title: T('mfxBand_' + f), at: c => c[f][j], put: (c, v) => arr(f, j, f === 'bx' ? +v.toFixed(2) : Math.round(v))(c), dis: nomb }, o)); bks.push(kb); bgr.append(kb); }
  }
  const bnd = h('div', 'prow pcbands'); const bxr = h('div', 'pcol pcx'); bxr.append(kX1, kX2); bnd.append(bxr, bgr);
  const tm = (f, label, t) => ak({ label, size: 'l', min: 0.25, max: 4, def: 1, bip: 1, map: 'log', title: T(t), fmt: v => (Math.abs(v - 1) < 0.005 ? '×1' : '×' + v.toFixed(2)), at: c => c[f], put: (c, v) => { c[f] = Math.abs(v - 1) < 0.02 ? 1 : +v.toFixed(2); } });
  const kLA = tm('ldA', 'LOUD ATTACK', 'mfxLqH'), kLR = tm('ldR', 'LOUD RELEASE', 'mfxLqH'), kQA = tm('qtA', 'QUIET ATTACK', 'mfxLqH'), kQR = tm('qtR', 'QUIET RELEASE', 'mfxLqH');
  const kLX = ak({ label: 'LOUD FROM', size: 'l', min: 0, max: 24, def: 6, step: 0.1, title: T('mfxLdxH'), fmt: v => v.toFixed(1) + ' dB', at: c => c.ldX, put: (c, v) => { c.ldX = +v.toFixed(1); } });
  const kMe = ak({ label: 'MEMORY', size: 'l', min: 0, max: 100, def: 0, step: 1, title: T('mfxMemH'), fmt: v => (v < 0.5 ? 'OFF' : Math.round(v) + '%'), at: c => c.mem, put: (c, v) => { c.mem = Math.round(v); } });
  const xs = v => (Math.abs(v - 1) < 0.005 ? '' : '×' + v.toFixed(2));
  const fl2 = P.flow('comp2', [
    { id: 'det', label: 'DETECTOR', body: pane(kRm, kHo, kLa, dlc), sum: () => { const c = c0(); return [c.rms < 1 ? 'PEAK' : c.rms > 99 ? 'RMS' : 'RMS ' + c.rms + '%', c.hold ? 'HOLD ' + fmtMs(c.hold) : '', p().look ? 'AHEAD ' + p().look + ' ms' : '', c.athr ? 'AUTO' : ''].filter(Boolean).join(' · '); } },
    { id: 'bands', label: 'BANDS', fx: 1.7, body: bnd, sum: () => { const c = c0(); return c.mb ? fmtHzS(c.x1) + ' · ' + fmtHzS(c.x2) : 'OFF · FULL RANGE'; } },
    { id: 'tim', label: 'TIMING', fx: 1.25, body: pane3(kLA, kLR, kLX, kQA, kQR, kMe), sum: () => { const c = c0(); return [xs(c.ldA) || xs(c.ldR) ? 'LOUD ' + (xs(c.ldA) || '×1') + '/' + (xs(c.ldR) || '×1') : '', xs(c.qtA) || xs(c.qtR) ? 'QUIET ' + (xs(c.qtA) || '×1') + '/' + (xs(c.qtR) || '×1') : '', c.mem ? 'MEM ' + c.mem + '%' : ''].filter(Boolean).join(' · ') || 'AS SET'; } },
  ], 4);
  // ---- page 3, the shape of the reduction: transients, the second envelope, upward compression, the side chain's EQ
  const kTo = ak({ label: 'TRANSIENTS', size: 'l', min: -100, max: 100, def: 0, bip: 0, step: 1, title: T('mfxTovH'), fmt: v => (Math.abs(v) < 0.5 ? 'OFF' : (v > 0 ? 'CATCH ' : 'PASS ') + Math.round(Math.abs(v)) + '%'), at: c => c.tov, put: (c, v) => { c.tov = Math.abs(v) < 0.5 ? 0 : Math.round(v); } });
  const kTp = ak({ label: 'SENSITIVITY', size: 'l', min: 0, max: 24, def: 6, step: 0.1, title: T('mfxTpkH'), fmt: v => v.toFixed(1) + ' dB', at: c => c.tpk, put: (c, v) => { c.tpk = +v.toFixed(1); }, dis: () => !c0().tov });
  const kE2 = ak({ label: '2ND ENV', size: 'l', min: 0, max: 100, def: 0, step: 1, title: T('mfxE2H'), fmt: v => (v < 0.5 ? 'OFF' : Math.round(v) + '%'), at: c => c.e2, put: (c, v) => { c.e2 = Math.round(v); } });
  const kE2t = ak({ label: '2ND RELEASE', size: 'l', min: 0, max: 5000, def: 600, map: 'pow', k: 2, title: T('mfxE2H'), fmt: v => '+' + fmtMs(v), at: c => c.e2t, put: (c, v) => { c.e2t = +v.toPrecision(3); }, dis: () => !c0().e2 });
  const kSm = ak({ label: 'SMOOTH', size: 'l', min: 0, max: 100, def: 0, map: 'pow', k: 2, title: T('mfxSmH'), fmt: v => (v < 0.05 ? 'OFF' : fmtMs(v)), at: c => c.e2s, put: (c, v) => { c.e2s = v < 0.05 ? 0 : +v.toPrecision(3); } });
  const noUp = () => !(c0().up > 0);
  const kUp = ak({ label: 'RANGE', size: 'l', min: 0, max: 24, def: 0, step: 0.1, title: T('mfxUpH'), fmt: v => (v < 0.05 ? 'OFF' : '+' + v.toFixed(1) + ' dB'), at: c => c.up, put: (c, v) => { c.up = v < 0.05 ? 0 : +v.toFixed(1); } });
  const kUt = ak({ label: 'BELOW', size: 'l', min: -80, max: 0, def: -40, step: 0.1, title: T('mfxUpH'), fmt: v => P.fmtDb(v, 1) + ' dB', at: c => c.uthr, put: (c, v) => { c.uthr = +v.toFixed(1); }, dis: noUp });
  const kUr = ak({ label: 'RATIO', size: 'l', min: 1, max: 4, def: 1.5, map: 'log', title: T('mfxUpH'), fmt: v => '1 : ' + v.toFixed(2), at: c => c.urat, put: (c, v) => { c.urat = +v.toFixed(2); }, dis: noUp });
  // the side chain's EQ: four bands on a small curve, one edited at a time
  let sb = 0; const scb = () => c0().sce[sb];
  const scv = P.canvas('pdisp sce'), scs = P.screen(scv); scs.classList.add('pcsce');
  const sMod = (q, fn) => { for (const i of dual() ? [J()] : [0, 1]) { const c = q.p[i]; c.sce = c.sce.map((b, j) => (j === sb ? Object.assign({}, b, fn(b)) : b)); } };
  const sput = fn => change(k, q => sMod(q, fn));
  const sBn = P.seg({ items: [0, 1, 2, 3].map(j => [j, String(j + 1)]), get: () => sb, set: v => { sb = v; upd(); } });
  const lSb = P.led({ label: 'ON', get: () => scb().on, set: v => sput(() => ({ on: v })) });
  const sTy = P.seg({ items: [['hp', 'HP'], ['ls', 'LS'], ['pk', 'BELL'], ['hs', 'HS'], ['lp', 'LP']], get: () => scb().t, set: v => sput(() => ({ t: v, on: true })) });
  const sOff = () => !scb().on;
  const kSf = kk(k, { label: 'FREQ', size: 'm', min: 20, max: 20000, def: 1000, map: 'log', fmt: v => fmtHzS(v) + (v < 1000 ? ' Hz' : 'Hz'), at: () => scb().f, put: (q, v) => sMod(q, () => ({ f: Math.round(v) })), dis: sOff });
  const kSg = kk(k, { label: 'GAIN', size: 'm', min: -18, max: 18, def: 0, bip: 0, step: 0.1, fmt: v => P.fmtDb(v, 1) + ' dB', at: () => scb().g, put: (q, v) => sMod(q, () => ({ g: +v.toFixed(1) })), dis: () => sOff() || scb().t === 'hp' || scb().t === 'lp' });
  const kSq = kk(k, { label: 'Q', size: 'm', min: 0.1, max: 10, def: 0.7, map: 'log', fmt: v => v.toFixed(2), at: () => scb().q, put: (q, v) => sMod(q, () => ({ q: +v.toFixed(2) })), dis: sOff });
  const scr1 = h('div', 'prow pcsr'); scr1.append(sBn, lSb);
  const scr2 = h('div', 'prow pcsr'); scr2.append(kSf, kSg, kSq);
  const sce = h('div', 'pcol pcscd'); sce.append(scs, scr1, sTy, scr2);
  const fl3 = P.flow('comp3', [
    { id: 'env', label: 'ENVELOPE', fx: 1.25, body: pane3(kTo, kE2, kSm, kTp, kE2t), sum: () => { const c = c0(); return [c.tov ? (c.tov > 0 ? 'CATCH ' : 'PASS ') + Math.abs(c.tov) + '%' : '', c.e2 ? '2ND ' + c.e2 + '%' : '', c.e2s ? 'SMOOTH ' + fmtMs(c.e2s) : ''].filter(Boolean).join(' · ') || 'ONE ENVELOPE'; } },
    { id: 'up', label: 'UPWARD', body: pane(kUp, kUt, kUr), sum: () => { const c = c0(); return c.up > 0 ? '+' + c.up.toFixed(1) + ' dB < ' + c.uthr.toFixed(0) : 'OFF'; } },
    { id: 'sce', label: 'SIDE-CHAIN EQ', fx: 1.6, body: sce, sum: () => { const n = c0().sce.filter(b => b.on).length; return n ? n + ' BAND' + (n > 1 ? 'S' : '') : 'FLAT'; } },
  ], 7);
  // ---- page 0, EASY: four knobs over everything
  const ez = () => p().easy || EZ;
  const eset = (f, v, ph) => change(k, q => { q.easy = Object.assign({}, ez(), { [f]: v }); for (const i of dual() ? [J()] : [0, 1]) easyApply(q.p[i], q.easy); }, ph);
  const ek = (f, label, o) => P.knob(Object.assign({ label, size: 'xl', get: () => ez()[f], set: (v, ph) => { if (ph === 'start') return P.edit('all', null, 'start'); eset(f, v, ph); }, step: 1 }, o));
  const eAm = ek('amt', '\u00a0', { min: 0, max: 100, def: 30, fmt: v => Math.round(v) + '%', title: T('mfxEzAmt') });
  const eSp = ek('spd', '\u00a0', { min: 0, max: 100, def: 50, fmt: v => (v < 34 ? 'SLOW ' : v > 66 ? 'FAST ' : '') + Math.round(v) + '%', title: T('mfxEzSpd') });
  const eFe = ek('feel', 'PUNCH ↔ SMOOTH', { min: -100, max: 100, def: 0, bip: 0, fmt: v => (Math.abs(v) < 0.5 ? 'NEUTRAL' : (v < 0 ? 'PUNCH ' : 'SMOOTH ') + Math.round(Math.abs(v)) + '%'), title: T('mfxEzFeel') });
  const eCo = ek('col', '\u00a0', { min: 0, max: 100, def: 0, fmt: v => (v < 0.5 ? 'CLEAN' : Math.round(v) + '%'), title: T('mfxEzCol') });
  const eCt = P.seg({ items: [['tube', 'TUBE'], ['hygge', 'HYGGE'], ['diode', 'DIODE'], ['bright', 'BRIGHT']].map(([v, l]) => [v, l, T(v === 'hygge' ? 'mfxHyggeH' : 'mfxChr_' + v)]), get: () => ez().ct, set: v => eset('ct', v) });
  const ecard = (kb, note, ...more) => { const d = h('div', 'pcol pcez'); d.append(kb, h('div', 'pnote', note), ...more); return d; };
  const ESUM = { amt: () => { const c = c0(); return c.ratio.toFixed(1) + ':1 · ' + (c.athr ? 'AUTO THR' : P.fmtDb(c.thr, 0) + ' dB'); }, spd: () => { const c = c0(); return fmtMs(c.att) + ' / ' + fmtMs(c.rel); }, feel: () => { const c = c0(); return c.tov < 0 ? 'PASS ' + -c.tov + '%' : c.rms ? 'RMS ' + c.rms + '%' : 'PEAK'; }, col: () => { const c = c0(); return c.chr === 'off' ? 'CLEAN' : c.chr.toUpperCase() + ' ' + c.drv + '%'; } };
  const fl0 = P.flow('comp0', [
    { id: 'amt', label: 'AMOUNT', body: ecard(eAm, T('mfxEzAmt')), sum: ESUM.amt },
    { id: 'spd', label: 'SPEED', body: ecard(eSp, T('mfxEzSpd')), sum: ESUM.spd },
    { id: 'feel', label: 'FEEL', body: ecard(eFe, T('mfxEzFeel')), sum: ESUM.feel },
    { id: 'col', label: 'COLOUR', body: ecard(eCo, T('mfxEzCol'), eCt), sum: ESUM.col },
  ], ['◢', '»', '∿', '◐']);
  fl.hidden = fl2.hidden = fl3.hidden = true;
  // the page bar: the pages, the style, which set the controls edit (two sets)
  // (a fresh insert, or one last turned on the EASY page, opens there; one already set by hand on MAIN)
  const fresh0 = q => JSON.stringify(q.p) === JSON.stringify(CS.mfxNorm('comp', {}).p);
  let page = p().easy || fresh0(p()) ? 0 : 1; const FLS = [fl0, fl, fl2, fl3]; FLS.forEach((f, i) => { f.hidden = i !== page; });
  const pg = P.seg({ items: [[0, 'EASY'], [1, 'MAIN'], [2, 'DETECTOR'], [3, 'SHAPE']], get: () => page, set: v => { page = v; FLS.forEach((f, i) => { f.hidden = i !== page; }); upd(); } }); pg.title = T('mfxPageH');
  const styB = h('button', 'pcsty'); styB.title = T('mfxStyleH');
  styB.onclick = () => {
    const m = h('div', 'pwmenu'); m.style.setProperty('--pa', ACC.comp); const cur = styleOf(c0()); let g = null;
    for (const s of COMP_STYLES) { if (s.g !== g) { g = s.g; m.append(h('div', 'pwmg', g)); } const b = h('button', s.n === cur ? 'on' : '', s.n); b.onclick = () => { m.remove(); aset(c => { for (const f in s.v) c[f] = Array.isArray(s.v[f]) ? s.v[f].slice() : s.v[f]; c.hygge = c.chr === 'hygge'; }); }; m.append(b); }
    P.menu(m, styB);
  };
  const tab = P.seg({ items: [[0, 'A'], [1, 'B']], get: () => adv, set: v => { adv = v; upd(); } });
  const edw = h('div', 'prow pcedw'); edw.append(h('span', 'plbl', 'EDIT'), tab);
  const bar = h('div', 'pcbar'); bar.append(pg, h('span', 'sp'), h('span', 'plbl', 'STYLE'), styB, edw);
  body.append(bar, fl0, fl, fl2, fl3);
  const sQ = sg(k, { items: [[1, 'NORMAL'], [2, 'HIGH ×2'], [4, 'ULTRA ×4'], [8, 'MAX ×8']], at: q => q.q, put: (q, v) => { q.q = v; } }); sQ.title = T('mfxQH');
  const sMt = sg(k, { items: [['true', 'TRUE GR'], ['vu', 'VU'], ['ppm', 'PPM']], at: q => q.mtr, put: (q, v) => { q.mtr = v; } }); sMt.title = T('mfxMtrH');
  const lat = h('b', '', '');
  const foot = h('div', ''); foot.style.display = 'contents'; foot.append(h('span', '', 'QUALITY'), sQ, h('span', 'sp'), h('span', '', 'GR METER'), sMt, h('span', 'sp'), h('span', '', 'LATENCY'), lat);
  const ctl = [kTh, kMk, lAu, lGm, kMx, kRa, kAt, kRe, kKn, kRx, kCv, kGl, sCh, kDr, lPre, kHp, sEm, kEf, kEg, lS, sM, lL, lSo, kLk, kLm, kRm, kHo, kLa, lAt, lMb, kX1, kX2, ...bks, kLA, kLR, kQA, kQR, kLX, kMe,
    kTo, kTp, kE2, kE2t, kSm, kUp, kUt, kUr, sBn, lSb, sTy, kSf, kSg, kSq, sQ, sMt, tab, pg, eAm, eSp, eFe, eCo, eCt];
  function upd() {
    const d = dual(), N = names(); edw.hidden = !d; if (!d) adv = 0;
    tab.children[0].textContent = d ? N[0] : 'A'; tab.children[1].textContent = d ? N[1] : 'B';
    body.style.setProperty('--cc', J() ? '#ffd08a' : ACC.comp);
    for (const c of ctl) c.upd();
    lSo.hidden = p().mode === 'st'; for (const f of FLS) f.upd();
    styB.textContent = (styleOf(c0()) || 'CUSTOM').toUpperCase();
    const mt = { st: T('mfxStH'), lr: T('mfxLrH'), ms: T('mfxMsH') }[p().mode]; if (mNote.textContent !== mt) mNote.textContent = mt;
    const sr = SR(), q = p(), L = OSL[q.q] + Math.round(q.look / 1000 * sr); lat.textContent = (L / sr * 1000).toFixed(2) + ' ms (' + L + ')';
  }
  // ---- drawing: the history (in, out, reduction), the static curve, the side chain's EQ, the meters
  const dbY = (db, h0) => (1 - P.mY(db, -60)) * h0;
  const outOf = (c, x) => x - CS.mfxCompGR(c, x) + CS.mfxCompUp(c, x) + CS.mfxCompMk(c);
  const drawSce = () => {
    const g = scv.fit(), W = scv.W, Hh = scv.H; if (!W) return;
    const c = c0(), key = W + 'x' + Hh + ':' + scv.width + ':' + JSON.stringify(c.sce) + sb;
    if (H.sk === key) return; H.sk = key;
    g.fillStyle = '#080a0e'; g.fillRect(0, 0, W, Hh);
    const fx = f => Math.log(f / 20) / Math.log(1000) * W, yy = d => Hh / 2 - d / 20 * (Hh / 2 - 4);
    for (const f of [100, 1000, 10000]) { const x = Math.round(fx(f)) + 0.5; g.strokeStyle = 'rgba(255,255,255,.05)'; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, Hh); g.stroke(); }
    g.strokeStyle = 'rgba(255,255,255,.1)'; g.beginPath(); g.moveTo(0, Math.round(Hh / 2) + 0.5); g.lineTo(W, Math.round(Hh / 2) + 0.5); g.stroke();
    const fs = 48000, cs = c.sce.map(b => (b.on ? [CS.MFX_rbj(b.t, b.f, fs, b.q, b.g)] : null));
    g.beginPath();
    for (let i = 0; i <= W; i += 2) { const f = 20 * Math.pow(1000, i / W); let d = 0; for (const C of cs) if (C) d += CS.mfxCoefDb(C, f, fs); const y = clamp(yy(d), 1, Hh - 1); if (i) g.lineTo(i, y); else g.moveTo(i, y); }
    g.save(); g.strokeStyle = ACC.comp; g.lineWidth = 1.6; g.shadowColor = ACC.comp; g.shadowBlur = 5; g.stroke(); g.restore();
    c.sce.forEach((b, j) => { if (!b.on && j !== sb) return; const x = fx(b.f), y = clamp(yy(b.t === 'hp' || b.t === 'lp' ? 0 : b.g), 5, Hh - 5); g.beginPath(); g.arc(x, y, j === sb ? 5 : 3.5, 0, 7); g.fillStyle = j === sb ? (b.on ? '#fff' : 'rgba(255,255,255,.35)') : 'rgba(255,181,71,.7)'; g.fill(); if (j === sb) { g.fillStyle = '#080a0e'; g.font = '700 7px Outfit, sans-serif'; g.textAlign = 'center'; g.fillText(String(j + 1), x, y + 2.5); g.textAlign = 'left'; } });
  };
  const draw = t => {
    const q = p(); if (!q) return;
    const L = fxNow(), dt = H.t0 ? Math.min(0.1, (t - H.t0) / 1000) : 0; H.t0 = t;
    const fresh = !!(L && L !== H.last);
    if (L && L !== H.last) {
      H.last = L; const io = L.fx.io && L.fx.io.comp, gr = L.fx.comp || [0, 0];
      const ii = io ? Math.max(io[0], io[1]) : -120, oo = io ? Math.max(io[2], io[3]) : -120;
      H.n = (H.n + 1) % HN; H.i[H.n] = ii; H.o[H.n] = oo; H.g0[H.n] = gr[0]; H.g1[H.n] = gr[1]; H.gr = gr;
      if (io) { BI[0].feed(io[0], t); BI[1].feed(io[1], t); BO[0].feed(io[2], t); BO[1].feed(io[3], t); } BG[0].feed(gr[0], t); BG[1].feed(gr[1], t); BP[0].feed(gr[0], t); BP[1].feed(gr[1], t);
    }
    for (const b of [...BI, ...BO, ...BG, ...BP]) b.step(dt, t);
    VU.forEach((b, j) => { b.v += (Math.max(0, H.gr[j] || 0) - b.v) * (1 - Math.exp(-dt / 0.3)); if (b.v > b.pk) { b.pk = b.v; b.pt = t; } else if (t - b.pt > 1600) b.pk = Math.max(b.v, b.pk - 30 * dt); });
    if (page === 3) drawSce();
    // history
    /* [12-19 こあ「マスタリングプラグイン周りも減らせる負荷は減らしたい」] the history moves one step a report (30 a
       second): drawn again only then, or when the settings or the size change, not on each frame between */
    let g = hist.fit(); const W = hist.W, Hh = hist.H; if (!W) return;
    const hk = W + 'x' + Hh + ':' + hist.width + ':' + JSON.stringify(q);
    if (fresh || H.hk !== hk) { H.hk = hk;
    g.fillStyle = '#080a0e'; g.fillRect(0, 0, W, Hh);
    for (const d of [-6, -12, -18, -24, -36, -48]) { const y = Math.round(dbY(d, Hh)) + 0.5; g.strokeStyle = 'rgba(255,255,255,.04)'; g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); g.fillStyle = 'rgba(200,210,222,.3)'; g.font = '600 9.5px "JetBrains Mono", monospace'; g.fillText(String(d), 4, y - 2); }
    const area = (arr, fill, line) => {
      g.beginPath(); g.moveTo(W, Hh);
      for (let i = 0; i < HN; i++) { const j = (H.n - i + HN) % HN; g.lineTo(W - i / (HN - 1) * W, dbY(arr[j], Hh)); }
      g.lineTo(0, Hh); g.closePath(); g.fillStyle = fill; g.fill();
      if (line) { g.beginPath(); for (let i = 0; i < HN; i++) { const j = (H.n - i + HN) % HN, x = W - i / (HN - 1) * W, y = dbY(arr[j], Hh); if (i) g.lineTo(x, y); else g.moveTo(x, y); } g.strokeStyle = line; g.lineWidth = 1; g.stroke(); }
    };
    area(H.i, 'rgba(140,152,170,.16)', 'rgba(170,182,200,.28)');
    const og = g.createLinearGradient(0, 0, 0, Hh); og.addColorStop(0, 'rgba(255,181,71,.42)'); og.addColorStop(1, 'rgba(255,181,71,.05)'); area(H.o, og, 'rgba(255,200,120,.65)');
    // the threshold(s), and the upward one
    const thr = [q.p[0].thr, dual() ? q.p[1].thr : null];
    thr.forEach((T0, j) => { if (T0 == null) return; if (q.p[j].athr) { g.fillStyle = j ? '#ffd08a' : ACC.comp; g.font = '700 9px Outfit, sans-serif'; g.fillText('THR AUTO', W - 64, 24 + 12 * j); return; }   // (it follows the music: no fixed line)
      const y = Math.round(dbY(T0, Hh)) + 0.5; g.save(); g.setLineDash([4, 4]); g.strokeStyle = j ? 'rgba(255,208,138,.55)' : 'rgba(255,181,71,.6)'; g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); g.restore(); g.fillStyle = j ? '#ffd08a' : ACC.comp; g.font = '700 9px Outfit, sans-serif'; g.fillText('THR ' + P.fmtDb(T0, 1), W - 64, y - 3); });
    if (q.p[0].up > 0) { const y = Math.round(dbY(q.p[0].uthr, Hh)) + 0.5; g.save(); g.setLineDash([2, 4]); g.strokeStyle = 'rgba(120,220,160,.55)'; g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); g.restore(); g.fillStyle = '#7cdca0'; g.font = '700 9px Outfit, sans-serif'; g.fillText('UP ' + P.fmtDb(q.p[0].uthr, 0), W - 64, y - 3); }
    // the reduction from the top (×4 scale: 15 dB the whole height's quarter); the upward lift from the same line, in green
    const gy = d => Math.min(Hh, d / 24 * Hh);
    [[H.g0, '#ff6a5c'], [dual() ? H.g1 : null, '#ff9ce0']].forEach(([arr, col]) => {
      if (!arr) return; g.beginPath(); g.moveTo(W, 0);
      for (let i = 0; i < HN; i++) { const j = (H.n - i + HN) % HN; g.lineTo(W - i / (HN - 1) * W, gy(Math.max(0, arr[j]))); }
      g.lineTo(0, 0); g.closePath(); g.fillStyle = col + '30'; g.fill();
      g.beginPath(); for (let i = 0; i < HN; i++) { const j = (H.n - i + HN) % HN, x = W - i / (HN - 1) * W, y = gy(Math.max(0, arr[j])); if (i) g.lineTo(x, y); else g.moveTo(x, y); } g.strokeStyle = col; g.lineWidth = 1.6; g.stroke();
    });
    if (q.p[0].up > 0 || q.p[1].up > 0) { g.beginPath(); for (let i = 0; i < HN; i++) { const j = (H.n - i + HN) % HN, x = W - i / (HN - 1) * W, y = gy(Math.max(0, -Math.min(H.g0[j], dual() ? H.g1[j] : 0))); if (i) g.lineTo(x, y); else g.moveTo(x, y); } g.strokeStyle = '#7cdca0'; g.lineWidth = 1.4; g.stroke(); }
    g.fillStyle = 'rgba(255,120,110,.65)'; g.font = '700 9px Outfit, sans-serif'; g.fillText('GAIN REDUCTION', 6, 12);
    g.textAlign = 'right'; g.font = '600 9px "JetBrains Mono", monospace'; for (const d of [3, 6, 12]) { const y = gy(d); g.fillStyle = 'rgba(255,120,110,.18)'; g.fillRect(W - 26, Math.round(y), 26, 1); g.fillStyle = 'rgba(255,140,130,.55)'; g.fillText('−' + d, W - 4, y - 2); } g.textAlign = 'left';
    }
    // the static curve, with the level now on it
    // (the static curve's grid and curves: a picture of their own, again only when the settings or the size change)
    g = tf.fit(); const S = tf.W, sy = d => (1 - (d + 60) / 66) * S, sx = d => (d + 60) / 66 * S;
    const tk = S + ':' + tf.width + ':' + JSON.stringify(q.p) + dual() + ':' + (document.fonts ? document.fonts.status : '');
    if (!H.tl) H.tl = document.createElement('canvas');
    if (S && tf.width && (H.tl.width !== tf.width || H.tl.height !== tf.height || H.tk !== tk)) {
      H.tk = tk; H.tl.width = tf.width; H.tl.height = tf.height; const g2 = H.tl.getContext('2d'); g2.setTransform(tf.width / S, 0, 0, tf.height / S, 0, 0);
      (g => {
      g.fillStyle = '#080a0e'; g.fillRect(0, 0, S, S);
      for (let d = -60; d <= 6; d += 12) { g.strokeStyle = d === 0 ? 'rgba(255,255,255,.12)' : 'rgba(255,255,255,.04)'; g.beginPath(); g.moveTo(sx(d) + 0.5, 0); g.lineTo(sx(d) + 0.5, S); g.moveTo(0, sy(d) + 0.5); g.lineTo(S, sy(d) + 0.5); g.stroke(); }
      g.strokeStyle = 'rgba(255,255,255,.12)'; g.setLineDash([3, 3]); g.beginPath(); g.moveTo(sx(-60), sy(-60)); g.lineTo(sx(6), sy(6)); g.stroke(); g.setLineDash([]);
      [[q.p[0], ACC.comp], [dual() ? q.p[1] : null, '#ffd08a']].forEach(([c, col]) => {
        if (!c) return;
        g.beginPath(); for (let i = 0; i <= 132; i++) { const x = -60 + i / 2, y = outOf(c, x); if (i) g.lineTo(sx(x), sy(y)); else g.moveTo(sx(x), sy(y)); }
        g.save(); g.shadowColor = col; g.shadowBlur = 6; g.strokeStyle = col; g.lineWidth = 2; g.stroke(); g.restore();
      });
      g.fillStyle = 'rgba(200,210,222,.35)'; g.font = '700 8.5px Outfit, sans-serif'; g.fillText('IN →', S - 30, S - 6); if (q.p[0].athr) { g.fillStyle = ACC.comp; g.fillText('AUTO THR · RELATIVE TO THE MUSIC', 22, 14); } g.save(); g.translate(10, 34); g.rotate(-Math.PI / 2); g.fillText('OUT →', 0, 0); g.restore();
      })(g2);
    }
    if (S && H.tl.width) g.drawImage(H.tl, 0, 0, S, S);
    const lv = Math.max(BI[0].v, BI[1].v); if (lv > -60 && !q.p[0].athr) {   // (with AUTO THR the curve is relative to the music's level: no dot at the absolute one)
     const y = outOf(q.p[0], lv); g.beginPath(); g.arc(sx(lv), sy(y), 4.5, 0, 7); g.fillStyle = '#fff'; g.shadowColor = '#fff'; g.shadowBlur = 8; g.fill(); g.shadowBlur = 0; }
    // the meters: in L R, GR (in the chosen ballistics), out L R
    meters(mIn, [['IN', BI, '#9aa6b6']]); meters(mOut, [[q.mtr === 'vu' ? 'VU' : q.mtr === 'ppm' ? 'PPM' : 'GR', q.mtr === 'vu' ? VU : q.mtr === 'ppm' ? BP : BG, '#ff6a5c', true], ['OUT', BO, ACC.comp]]);
  };
  return frame(k, { w: 980, kind: 'BIT8YTE · MASTERING COMPRESSOR', body, foot, presets: COMP_PRESETS, help: T('mfxCompH'), sync: upd, tick: draw });
}
// a set of vertical meters: [label, [ballistics ×2], colour, reduction (from the top, never above it)]; LED segments
// with a dB scale between the pairs, the peak held, the number under each pair
function meters(cv, groups) {
  const g = cv.fit(), W = cv.W, H = cv.H; if (!W) return;
  g.clearRect(0, 0, W, H);
  const top = 18, bot = H - 20, n = groups.length, gw = W / n, span = bot - top;
  groups.forEach(([lab, B, col, gr], gi) => {
    const cx = gi * gw + gw / 2, bw = Math.min(11, (gw - 22) / 2), x0 = cx - bw - 1.5;
    g.fillStyle = 'rgba(200,210,222,.5)'; g.font = '700 8.5px Outfit, sans-serif'; g.textAlign = 'center'; g.fillText(lab, cx, 11);
    B.forEach((b, j) => {
      const x = x0 + j * (bw + 3);
      g.fillStyle = '#07090c'; g.fillRect(x - 1, top - 1, bw + 2, span + 2);
      if (gr) {
        const v = Math.max(0, b.v), hh = Math.min(1, v / 24) * span;
        if (hh > 0.5) { const gd = g.createLinearGradient(0, top, 0, top + span); gd.addColorStop(0, col); gd.addColorStop(1, '#7a1028'); g.fillStyle = gd; g.fillRect(x, top, bw, hh); }
        if (b.pk > 0.05) { const ph = Math.min(1, b.pk / 24) * span; g.fillStyle = '#fff'; g.fillRect(x, top + ph - 1, bw, 1.5); }
      } else {
        const u = P.mY(b.v, -60), hh = u * span;
        if (hh > 0.5) { const gd = g.createLinearGradient(0, bot, 0, top); gd.addColorStop(0, col + '88'); gd.addColorStop(0.72, col); gd.addColorStop(0.9, '#ffd43b'); gd.addColorStop(1, '#ff5f5f'); g.fillStyle = gd; g.fillRect(x, bot - hh, bw, hh); }
        if (b.pk > -60) { const py = bot - P.mY(b.pk, -60) * span; g.fillStyle = b.pk > 0 ? '#ff5f5f' : '#e6ebf2'; g.fillRect(x, py - 1, bw, 1.5); }
      }
      // the segments: a dark line every 3 px
      g.fillStyle = 'rgba(7,9,12,.7)'; g.beginPath(); for (let y = top + 2; y < bot; y += 3) g.rect(x, y, bw, 1); g.fill();   // (one fill for all)
    });
    // the scale at the pair's right
    g.font = '600 7.5px "JetBrains Mono", monospace'; g.textAlign = 'left'; g.fillStyle = 'rgba(200,210,222,.32)';
    const sx = x0 + 2 * bw + 6;
    if (gr) for (const d of [0, 3, 6, 12, 24]) { const y = top + Math.min(1, d / 24) * span; g.fillRect(sx - 2, Math.round(y), 2, 1); g.fillText(String(d), sx + 1, y + 3); }
    else for (const d of [0, -6, -12, -24, -48]) { const y = bot - P.mY(d, -60) * span; g.fillRect(sx - 2, Math.round(y), 2, 1); g.fillText(String(-d), sx + 1, y + 3); }
    const pk = Math.max(B[0].pk, B[1].pk); g.textAlign = 'center';
    g.fillStyle = gr ? '#ff9d92' : pk > 0 ? '#ff6b6b' : '#c9d2dc'; g.font = '600 9.5px "JetBrains Mono", monospace';
    g.fillText(gr ? (pk > 0.05 ? '−' + pk.toFixed(1) : '0.0') : P.fmtDb(pk, 1), cx, H - 5); g.textAlign = 'left';
  });
}

/* ---------------- MASTER LIMIT ---------------- */
/* [12-19 こあ2「ワンノブ化、使いやすさを追求」] the LIMIT's EASY page: LOUDNESS (the gain, with the loudness it gives
   and a target to match), STYLE (clean and open ↔ dense and loud: the release, how much the fast stage and the clipper
   take), PUNCH (how much of the transients is kept: their sensitivity, boost, the fast stage and the clipper for them),
   CEILING (the true-peak ceiling for where it goes). The knobs keep where they were left (proj.mfx.lim.easy) */
const LEZ = { loud: 0, sty: 30, pun: 50, ceil: -1 };
const limEasy = (q, e) => {
  const s = e.sty / 100, u = e.pun / 100;
  q.gain = +(+e.loud).toFixed(1); q.out = e.ceil; q.tp = true;
  q.rel = +(600 * Math.pow(80 / 600, s)).toPrecision(3); q.auto = Math.round(80 - 30 * s); q.bal = Math.round(60 - 30 * s);
  q.clip = s > 0.5 ? +((s - 0.5) * 6).toFixed(1) : 0;
  q.tThr = +(8 - 5 * u).toFixed(1); q.tBoost = Math.round(60 * u); q.tFast = Math.round(60 * u); q.tClip = q.clip > 0 ? Math.round(50 * u) : 0;
};
const LMP = (n, v, g) => ({ n, g, v });
const LIM_PRESETS = [
  LMP('Init', {}, 'Basic'),
  LMP('Transparent −1 dBTP', { gain: 4, out: -1, rel: 400, auto: 70, bal: 55 }, 'Basic'),
  LMP('Loud & Clean', { gain: 8, out: -1, rel: 220, auto: 70, bal: 40 }, 'Loud'),
  LMP('Aggressive', { gain: 12, out: -0.8, rel: 120, auto: 60, clip: 2, tClip: 30 }, 'Loud'),
  LMP('Club −0.3', { gain: 9, out: -0.3, rel: 80, auto: 80, bal: 35 }, 'Loud'),
  LMP('Punch Preserve', { gain: 6, out: -1, tThr: 4, tBoost: 30, tFast: 40 }, 'Transients'),
  LMP('Soft Clip Edge', { gain: 6, out: -1, clip: 3, ca: 3000 }, 'Transients'),
  LMP('Streaming Safe', { gain: 5, out: -1, rel: 350, auto: 75, bal: 50 }, 'Delivery'),
  LMP('Chiptune Safe', { gain: 3, out: -0.5, fa: 120, rel: 300 }, 'Delivery'),
  LMP('Bass-Stable (Fast Above)', { gain: 7, out: -1, fa: 180, rel: 250 }, 'Delivery'),
];
function limWin() {
  const k = 'lim', body = h('div', 'plim'), p = () => FX(k);
  const hist = P.canvas('pdisp hist'), bands = P.canvas('pdisp bands'), mIn = P.canvas('pmeter'), mOut = P.canvas('pmeter');
  const HN = 360, Hs = { o: new Float32Array(HN).fill(-120), s: new Float32Array(HN), f: new Float32Array(HN), c: new Float32Array(HN), n: 0, last: null };
  const BI = [P.ballistics(), P.ballistics()], BO = [P.ballistics(), P.ballistics()], BS = [P.ballistics(30), P.ballistics(30)], BF = [P.ballistics(30), P.ballistics(30)], BG = [P.ballistics(30), P.ballistics(30)];
  let loud = null, tpMax = -120;
  // input → the history → output (the ceiling)
  const kGn = kk(k, { ak: 'gain', label: 'GAIN', size: 'xl', min: 0, max: 24, def: 0, step: 0.1, fmt: v => '+' + v.toFixed(1) + ' dB', at: q => q.gain, put: (q, v) => { q.gain = v; } });
  const kOt = kk(k, { ak: 'out', label: 'CEILING', size: 'l', min: -12, max: 0, def: -1, step: 0.1, fmt: v => P.fmtDb(v, 1) + ' dB', at: q => q.out, put: (q, v) => { q.out = v; } });
  const lTp = ld(k, { label: 'TRUE PEAK', title: T('mfxTpH'), at: q => q.tp, put: (q, v) => { q.tp = v; } });
  const lu = h('div', 'plufs'), cell = (lab, cls) => { const d = h('div', cls || ''), n = h('span', 'pnum', '—'); d.append(h('span', 'plbl', lab), n); lu.append(d); return n; };
  const nI = cell('INTEGRATED', 'big'), nS = cell('SHORT-TERM'), nM = cell('MOMENTARY'), nT = cell('TRUE PEAK'), nR = cell('REDUCTION');
  const rst = h('button', 'pbtn', 'RESET'); rst.title = T('mfxLoudReset'); rst.onclick = () => { A().audio.post({ type: 'mfx', mfx: A().P.mfx, resetLoud: true }); tpMax = -120; BO.forEach(b => { b.pk = -120; b.cl = false; }); };
  lu.append(rst);
  const C = h('div', 'pcol pmain'); C.append(P.screen(hist), lu);
  const stage = h('div', 'pstage'); stage.append(P.rail('INPUT', kGn, mIn), C, P.rail('OUTPUT', kOt, lTp, mOut)); body.append(stage);
  // the workflow: how it releases, what it does with transients, the look-ahead per band, the clipper and the filters
  const pane = (...kids) => { const d = h('div', 'pfg'); d.append(...kids.filter(x => !x.classList.contains('pdv'))); return d; };
  const kRl = kk(k, { ak: 'rel', label: 'RELEASE', size: 'l', min: 10, max: 8000, def: 300, map: 'log', fmt: fmtMs, at: q => q.rel, put: (q, v) => { q.rel = +v.toPrecision(3); } });
  const kAu = kk(k, { ak: 'auto', label: 'AUTO RELEASE', size: 'l', min: 0, max: 100, def: 60, step: 1, fmt: v => Math.round(v) + '%', at: q => q.auto, put: (q, v) => { q.auto = v; } });
  const kBl = kk(k, { ak: 'bal', label: 'SLOW ↔ FAST', size: 'l', min: 0, max: 100, def: 50, step: 1, bip: 50, fmt: v => (v < 49.5 ? 'SLOW ' + Math.round((50 - v) * 2) : v > 50.5 ? 'FAST ' + Math.round((v - 50) * 2) : 'CENTER'), at: q => q.bal, put: (q, v) => { q.bal = v; }, title: T('mfxBalH') });
  const kTt = kk(k, { ak: 'tThr', label: 'SENSITIVITY', size: 'l', min: 0, max: 24, def: 6, step: 0.1, fmt: v => v.toFixed(1) + ' dB', at: q => q.tThr, put: (q, v) => { q.tThr = v; }, title: T('mfxTrH') });
  const kTb = kk(k, { ak: 'tBoost', label: 'BOOST', size: 'l', min: 0, max: 100, def: 0, step: 1, fmt: v => Math.round(v) + '%', at: q => q.tBoost, put: (q, v) => { q.tBoost = v; } });
  const kTf = kk(k, { ak: 'tFast', label: 'TO FAST', size: 'l', min: 0, max: 100, def: 0, step: 1, fmt: v => Math.round(v) + '%', at: q => q.tFast, put: (q, v) => { q.tFast = v; } });
  const kTc = kk(k, { ak: 'tClip', label: 'TO CLIP', size: 'l', min: 0, max: 100, def: 0, step: 1, fmt: v => Math.round(v) + '%', at: q => q.tClip, put: (q, v) => { q.tClip = v; } });
  const kCl = kk(k, { ak: 'clip', label: 'CLIPPER', size: 'l', min: 0, max: 6, def: 0, step: 0.1, fmt: v => (v < 0.05 ? 'OFF' : v.toFixed(1) + ' dB'), at: q => q.clip, put: (q, v) => { q.clip = v < 0.05 ? 0 : v; } });
  const kCa = kk(k, { ak: 'ca', label: 'CLIP ABOVE', size: 'l', min: 0, max: 8000, def: 0, map: 'pow', k: 2, fmt: v => (v < 1 ? 'OFF' : fmtHzS(v) + (v < 1000 ? ' Hz' : 'Hz')), at: q => q.ca, put: (q, v) => { q.ca = v < 1 ? 0 : Math.round(v); }, title: T('mfxCaH') });
  const kFa = kk(k, { ak: 'fa', label: 'FAST ABOVE', size: 'l', min: 0, max: 2000, def: 0, map: 'pow', k: 2, fmt: v => (v < 1 ? 'OFF' : Math.round(v) + ' Hz'), at: q => q.fa, put: (q, v) => { q.fa = v < 1 ? 0 : Math.round(v); }, title: T('mfxFaH') });
  const sOs = sg(k, { cls: 'v pos2', items: [[1, '1×'], [2, '2×'], [4, '4×'], [8, '8×'], [16, '16×'], [32, '32×']], at: q => q.os, put: (q, v) => { q.os = v; } }); sOs.title = T('mfxOsH');
  const osc = h('div', 'pcol'); osc.style.gap = '4px'; osc.append(h('span', 'plbl', 'OVERSAMPLING'), sOs);
  const bandsPane = h('div', 'pcol'); bandsPane.style.cssText = 'flex:1;gap:6px'; bandsPane.append(P.screen(bands));
  const fl = P.flow('lim', [
    { id: 'rel', label: 'RELEASE', body: pane(kRl, kAu, h('i', 'pdv'), kBl), sum: () => { const q = p(); return fmtMs(q.rel) + ' · AUTO ' + Math.round(q.auto) + '%'; } },
    { id: 'tr', label: 'TRANSIENTS', body: pane(kTt, h('i', 'pdv'), kTb, kTf, kTc), sum: () => { const q = p(); return [q.tBoost ? 'BOOST ' + Math.round(q.tBoost) : '', q.tFast ? 'FAST ' + Math.round(q.tFast) : '', q.tClip ? 'CLIP ' + Math.round(q.tClip) : ''].filter(Boolean).join(' · ') || 'SENS ' + q.tThr.toFixed(1) + ' dB'; } },
    { id: 'la', label: 'LOOK-AHEAD', wide: true, body: bandsPane, sum: () => { const q = p(); return q.la.map(v => v.toFixed(1)).join(' / ') + ' ms'; } },
    { id: 'clip', label: 'CLIP & FILTER', body: pane(kCl, kCa, h('i', 'pdv'), kFa, h('i', 'pdv'), osc), sum: () => { const q = p(); return (q.clip ? 'CLIP ' + q.clip.toFixed(1) + ' dB' : 'NO CLIP') + ' · ' + q.os + '×'; } },
  ]);
  // ---- EASY: four controls over everything
  const ez = () => p().easy || LEZ;
  const eset = (f, v, ph) => change(k, q => { q.easy = Object.assign({}, ez(), { [f]: v }); limEasy(q, q.easy); }, ph);
  const ek = (f, label, o) => P.knob(Object.assign({ label, size: 'xl', get: () => ez()[f], set: (v, ph) => { if (ph === 'start') return P.edit('all', null, 'start'); eset(f, v, ph); } }, o));
  const eLo = ek('loud', '\u00a0', { min: 0, max: 24, def: 0, step: 0.1, fmt: v => '+' + v.toFixed(1) + ' dB', title: T('mfxEzLoud') });
  const eSt = ek('sty', 'CLEAN ↔ DENSE', { min: 0, max: 100, def: 30, step: 1, fmt: v => Math.round(v) + '%', title: T('mfxEzSty') });
  const ePu = ek('pun', '\u00a0', { min: 0, max: 100, def: 50, step: 1, fmt: v => Math.round(v) + '%', title: T('mfxEzPun') });
  const eCe = P.seg({ cls: 'v', items: [[-1, '−1.0 dBTP'], [-0.5, '−0.5 dBTP'], [-0.3, '−0.3 dBTP'], [-0.1, '−0.1 dBTP']], get: () => ez().ceil, set: v => eset('ceil', v) });
  const eLu = h('div', 'pezlu'), eLuN = h('b', '', '—'); eLu.append(h('span', 'plbl', 'INTEGRATED'), eLuN, h('small', '', 'LUFS'));
  const sTg = sg(k, { items: [[-23, '−23'], [-16, '−16'], [-14, '−14'], [-11, '−11'], [-9, '−9']], at: q => q.tgt, put: (q, v) => { q.tgt = v; } }); sTg.title = T('mfxTgtH');
  const bTg = h('button', 'pbtn', 'MATCH'); bTg.title = T('mfxMatchH');
  bTg.onclick = () => { const I = loud && loud.i; if (!(I > -70)) { bTg.classList.add('warn'); setTimeout(() => bTg.classList.remove('warn'), 900); return; } const v = clamp(Math.round((ez().loud + p().tgt - I) * 10) / 10, 0, 24); eset('loud', v); A().audio.post({ type: 'mfx', mfx: A().P.mfx, resetLoud: true }); };
  const tgr = h('div', 'prow pcsr'); tgr.append(sTg, bTg);
  const ecard = (kb, note, ...more) => { const d = h('div', 'pcol pcez'); d.append(kb, ...more, h('div', 'pnote', note)); return d; };
  const fl0 = P.flow('lim0', [
    { id: 'loud', label: 'LOUDNESS', fx: 1.35, body: ecard(eLo, T('mfxEzLoud'), eLu, tgr), sum: () => '+' + p().gain.toFixed(1) + ' dB · TARGET ' + p().tgt + ' LUFS' },
    { id: 'sty', label: 'STYLE', body: ecard(eSt, T('mfxEzSty')), sum: () => { const q = p(); return fmtMs(q.rel) + (q.clip ? ' · CLIP ' + q.clip.toFixed(1) : ''); } },
    { id: 'pun', label: 'PUNCH', body: ecard(ePu, T('mfxEzPun')), sum: () => { const q = p(); return 'SENS ' + q.tThr.toFixed(1) + ' · BOOST ' + q.tBoost + '%'; } },
    { id: 'ceil', label: 'CEILING', body: ecard(eCe, T('mfxEzCeil')), sum: () => { const q = p(); return P.fmtDb(q.out, 1) + (q.tp ? ' dBTP' : ' dB'); } },
  ], ['◢', '»', '∿', '◐']);
  // ---- ADVANCED: the stereo link, the release's shape, the transients' detector, the dither
  const kLT = kk(k, { label: 'TRANSIENTS', size: 'l', min: 0, max: 100, def: 100, step: 1, title: T('mfxLkTH'), fmt: v => Math.round(v) + '%', at: q => q.lkT, put: (q, v) => { q.lkT = Math.round(v); } });
  const kLR = kk(k, { label: 'RELEASE', size: 'l', min: 0, max: 100, def: 100, step: 1, title: T('mfxLkRH'), fmt: v => Math.round(v) + '%', at: q => q.lkR, put: (q, v) => { q.lkR = Math.round(v); } });
  const lLo = ld(k, { label: 'LINKED LOWS', title: T('mfxLloH'), at: q => q.llo, put: (q, v) => { q.llo = v; }, dis: () => p().lkT >= 100 });
  const kRC = kk(k, { label: 'CURVE', size: 'l', min: 0, max: 100, def: 100, step: 1, title: T('mfxRcvH'), fmt: v => (v < 0.5 ? 'LINEAR' : v > 99.5 ? 'EXP' : Math.round(v) + '%'), at: q => q.rCv, put: (q, v) => { q.rCv = Math.round(v); } });
  const kRH = kk(k, { label: 'SOFT HOLD', size: 'l', min: 0, max: 200, def: 0, map: 'pow', k: 2, title: T('mfxRhH'), fmt: v => (v < 0.5 ? 'OFF' : fmtMs(v)), at: q => q.rHold, put: (q, v) => { q.rHold = v < 0.5 ? 0 : Math.round(v); } });
  const kTD = kk(k, { label: 'DURATION', size: 'l', min: 2, max: 60, def: 12, map: 'log', title: T('mfxTdurH'), fmt: fmtMs, at: q => q.tDur, put: (q, v) => { q.tDur = +v.toPrecision(3); } });
  const kTS = kk(k, { label: 'SOFTEN', size: 'l', min: 0, max: 100, def: 0, step: 1, title: T('mfxTsoH'), fmt: v => (v < 0.5 ? 'OFF' : Math.round(v) + '%'), at: q => q.tSoft, put: (q, v) => { q.tSoft = Math.round(v); } });
  const kTH = kk(k, { label: 'DETECT ABOVE', size: 'l', min: 0, max: 2000, def: 0, map: 'pow', k: 2, title: T('mfxThpH'), fmt: v => (v < 1 ? 'FULL' : Math.round(v) + ' Hz'), at: q => q.tHp, put: (q, v) => { q.tHp = v < 1 ? 0 : Math.round(v); } });
  const lTL = ld(k, { label: 'FOCUS', title: T('mfxTlsH'), at: q => q.tLsn, put: (q, v) => { q.tLsn = v; } }); lTL.style.setProperty('--lc', '#ff8d80');
  const sDi = sg(k, { cls: 'v', items: [['off', 'OFF'], ['tpdf', 'TPDF'], ['ns1', 'SHAPED'], ['ns2', 'ULTRA SHAPED']], at: q => q.dith, put: (q, v) => { q.dith = v; } }); sDi.title = T('mfxDithH');
  const dic = h('div', 'pcol pcez'); dic.append(sDi, h('div', 'pnote', T('mfxDithH')));
  const ledc = (...x) => { const d = h('div', 'pcol pcled'); d.append(...x); return d; };
  const fl2 = P.flow('lim2', [
    { id: 'lnk', label: 'STEREO LINK', body: (() => { const d = h('div', 'pcol pcez'), r = h('div', 'prow pcx'); r.append(kLT, kLR); d.append(r, lLo); return d; })(), sum: () => { const q = p(); return q.lkT >= 100 && q.lkR >= 100 ? 'LINKED' : 'TR ' + q.lkT + '% · REL ' + q.lkR + '%'; } },
    { id: 'rsh', label: 'RELEASE SHAPE', body: pane(kRC, kRH), sum: () => { const q = p(); return (q.rCv >= 100 ? 'EXP' : q.rCv <= 0 ? 'LINEAR' : 'CURVE ' + q.rCv + '%') + (q.rHold ? ' · HOLD ' + fmtMs(q.rHold) : ''); } },
    { id: 'tdet', label: 'TRANSIENT DETECTOR', fx: 1.3, body: pane(kTD, kTS, kTH, ledc(lTL)), sum: () => { const q = p(); return fmtMs(q.tDur) + (q.tSoft ? ' · SOFT ' + q.tSoft + '%' : '') + (q.tHp ? ' · > ' + q.tHp + ' Hz' : ''); } },
    { id: 'dith', label: 'DITHER', body: dic, sum: () => ({ off: 'OFF', tpdf: 'TPDF', ns1: 'SHAPED', ns2: 'ULTRA SHAPED' }[p().dith]) },
  ], 4);
  const fresh0 = q => { const d = CS.mfxNorm('lim', {}); return ['gain', 'rel', 'auto', 'bal', 'clip', 'tThr', 'tBoost', 'tFast', 'tClip', 'out'].every(f => d[f] === q[f]); };
  let page = p().easy || fresh0(p()) ? 0 : 1; const FLS = [fl0, fl, fl2]; FLS.forEach((f, i) => { f.hidden = i !== page; });
  const pg = P.seg({ items: [[0, 'EASY'], [1, 'MAIN'], [2, 'ADVANCED']], get: () => page, set: v => { page = v; FLS.forEach((f, i) => { f.hidden = i !== page; }); upd(); } }); pg.title = T('mfxPageLH');
  const bar = h('div', 'pcbar'); bar.append(pg);
  body.append(bar, fl0, fl, fl2);
  const lD = ld(k, { label: 'DELTA', title: T('mfxDeltaH'), at: q => q.delta, put: (q, v) => { q.delta = v; } }); lD.style.setProperty('--lc', '#ff8d80');
  const lG = ld(k, { label: 'GAIN MATCH', title: T('mfxGmH'), at: q => q.gm, put: (q, v) => { q.gm = v; } });
  const lat = h('b', '', '');
  const foot = h('div', ''); foot.style.display = 'contents'; foot.append(h('span', '', 'LISTEN'), lD, lG, h('span', 'sp'), h('span', '', 'LATENCY'), lat);
  const ctl = [kGn, kOt, lTp, kRl, kAu, kBl, kCl, kTt, kTb, kTf, kTc, kFa, kCa, sOs, lD, lG, eLo, eSt, ePu, eCe, sTg, kLT, kLR, lLo, kRC, kRH, kTD, kTS, kTH, lTL, sDi, pg];
  const upd = () => {
    for (const c of ctl) c.upd(); for (const f of FLS) f.upd();
    const q = p(), sr = SR(), Ls = Math.round(0.005 * sr), Df = Math.round(0.01 * sr), os = { 1: 0, 2: 127, 4: 137, 8: 140, 16: 142, 32: 143 }[q.os], Lz = Math.round(0.001 * sr);
    const lt = (8 + Ls - 1) + (8 + Df) + os + (96 + Lz - 1); lat.textContent = (lt / sr * 1000).toFixed(1) + ' ms';
  };
  // the bands strip: the spectrum of the output, the crossovers (dragged), each band's look-ahead (drag up / down; Alt: its transient time)
  const F0 = 20, F1 = 20000, LF0 = Math.log(F0), LF = Math.log(F1) - LF0, X = f => (Math.log(f) - LF0) / LF * bands.W, Fx = x => Math.exp(LF0 + clamp(x / bands.W, 0, 1) * LF);
  let spec = null, bdrag = null, buf = null;
  const bandAt = x => { const q = p(), f = Fx(x); return f < q.x1 ? 0 : f < q.x2 ? 1 : 2; };
  bands.onpointerdown = e => {
    if (e.button !== 0) return; const [x, y] = bands.xy(e), q = p(), d1 = Math.abs(x - X(q.x1)), d2 = Math.abs(x - X(q.x2)); e.preventDefault(); bands.setPointerCapture(e.pointerId);
    P.edit('all', null, 'start');
    if (Math.min(d1, d2) < 8) bdrag = { kind: d1 < d2 ? 'x1' : 'x2' };
    else { const b = bandAt(x), tr = y > bands.H / 2; bdrag = { kind: 'la', b, tr, y, v: (tr ? q.lt : q.la)[b] }; }
    bands.onpointermove = ev => {
      const [x2, y2] = bands.xy(ev);
      if (bdrag.kind === 'la') { const v = clamp(bdrag.v + (bdrag.y - y2) * (ev.shiftKey ? 0.005 : 0.03), 0, 10); change(k, q2 => { (bdrag.tr ? q2.lt : q2.la)[bdrag.b] = Math.round(v * 100) / 100; }, 'move'); }
      else { const f = Fx(x2); change(k, q2 => { if (bdrag.kind === 'x1') q2.x1 = Math.round(clamp(f, 40, Math.min(1200, q2.x2 / 1.5))); else q2.x2 = Math.round(clamp(f, Math.max(800, q2.x1 * 1.5), 12000)); }, 'move'); }
    };
    bands.onpointerup = bands.onpointercancel = () => { bands.onpointermove = bands.onpointerup = bands.onpointercancel = null; bdrag = null; change(k, () => {}, 'end'); };
  };
  bands.onmousemove = e => { const [x] = bands.xy(e), q = p(); bands.style.cursor = Math.min(Math.abs(x - X(q.x1)), Math.abs(x - X(q.x2))) < 8 ? 'ew-resize' : 'ns-resize'; };
  bands.ondblclick = e => { const [x, y] = bands.xy(e), b = bandAt(x), tr = y > bands.H / 2; change(k, q => { (tr ? q.lt : q.la)[b] = (tr ? CS.MFX_DEF.lim.lt : CS.MFX_DEF.lim.la)[b]; }); };
  bands.title = T('mfxBandsH');
  const draw = t => {
    const q = p(); if (!q) return;
    const Lr = fxNow(), dt = Hs.t0 ? Math.min(0.1, (t - Hs.t0) / 1000) : 0; Hs.t0 = t;
    const fresh = !!(Lr && Lr !== Hs.last);
    if (Lr && Lr !== Hs.last) {
      Hs.last = Lr; const io = Lr.fx.io && Lr.fx.io.lim, m = Lr.fx.lim || { s: 0, f: 0, c: 0 };
      Hs.n = (Hs.n + 1) % HN; Hs.o[Hs.n] = io ? Math.max(io[2], io[3]) : -120; Hs.s[Hs.n] = m.s; Hs.f[Hs.n] = m.f; Hs.c[Hs.n] = m.c;
      if (io) { BI[0].feed(io[0], t); BI[1].feed(io[1], t); BO[0].feed(io[2], t); BO[1].feed(io[3], t); } BS[0].feed(m.s, t); BF[0].feed(m.f, t); BS[1].feed(m.s, t); BF[1].feed(m.f, t); BG[0].feed(m.s + m.f, t); BG[1].feed(m.s + m.f, t);
      loud = Lr.fx.loud; if (loud && loud.tp > tpMax) tpMax = loud.tp;
    }
    for (const b of [...BI, ...BO, ...BS, ...BF, ...BG]) b.step(dt, t);
    meters(mIn, [['IN', BI, '#9aa6b6']]); meters(mOut, [['GR', BG, '#ff5f7e', true], ['OUT', BO, '#96c8ff']]);
    // history: the output's level (as a waveform's envelope, mirrored) and the reduction from the top
    // (the history moves one step a report: drawn again only then, or when the settings or the size change)
    let g = hist.fit(); const W = hist.W, H = hist.H; if (!W) return;
    const hk = W + 'x' + H + ':' + hist.width + ':' + q.out + ':' + q.tp + ':' + (document.fonts ? document.fonts.status : '');
    if (fresh || Hs.hk !== hk) { Hs.hk = hk;
    g.fillStyle = '#080a0e'; g.fillRect(0, 0, W, H);
    const cy = H * 0.62, amp = H * 0.36, ly = db => P.mY(db, -48) * amp;
    g.strokeStyle = 'rgba(255,255,255,.05)'; g.beginPath(); g.moveTo(0, cy + 0.5); g.lineTo(W, cy + 0.5); g.stroke();
    const ceil = ly(q.out); g.save(); g.setLineDash([5, 4]); g.strokeStyle = 'rgba(255,95,126,.55)'; g.beginPath(); g.moveTo(0, cy - ceil); g.lineTo(W, cy - ceil); g.moveTo(0, cy + ceil); g.lineTo(W, cy + ceil); g.stroke(); g.restore();
    g.fillStyle = ACC.lim; g.font = '700 9px Outfit, sans-serif'; g.fillText('CEILING ' + P.fmtDb(q.out, 1) + (q.tp ? ' dBTP' : ' dB'), W - 108, cy - ceil - 4);
    const og = g.createLinearGradient(0, cy - amp, 0, cy + amp); og.addColorStop(0, 'rgba(150,200,255,.55)'); og.addColorStop(0.5, 'rgba(150,200,255,.16)'); og.addColorStop(1, 'rgba(150,200,255,.55)');
    g.beginPath(); for (let i = 0; i < HN; i++) { const j = (Hs.n - i + HN) % HN, x = W - i / (HN - 1) * W; g.lineTo(x, cy - ly(Hs.o[j])); } for (let i = HN - 1; i >= 0; i--) { const j = (Hs.n - i + HN) % HN, x = W - i / (HN - 1) * W; g.lineTo(x, cy + ly(Hs.o[j])); } g.closePath(); g.fillStyle = og; g.fill();
    // reduction: slow (deep red), fast on top of it (bright), clip marks
    const gy = d => Math.min(H * 0.48, d / 12 * H * 0.48);
    const red = (arr, base, col, fillA) => {
      g.beginPath(); g.moveTo(W, gy(base ? base[Hs.n] : 0));
      for (let i = 0; i < HN; i++) { const j = (Hs.n - i + HN) % HN; g.lineTo(W - i / (HN - 1) * W, gy(arr[j] + (base ? base[j] : 0))); }
      for (let i = HN - 1; i >= 0; i--) { const j = (Hs.n - i + HN) % HN; g.lineTo(W - i / (HN - 1) * W, gy(base ? base[j] : 0)); }
      g.closePath(); g.fillStyle = col + fillA; g.fill();
    };
    red(Hs.s, null, '#c2253f', 'cc'); red(Hs.f, Hs.s, '#ff5f7e', 'ee');
    // the deepest reduction in each sixth of the history, as a number at its place (Uni-L's peak labels)
    g.font = '700 9px "JetBrains Mono", monospace'; g.textAlign = 'center';
    for (let c = 0; c < 6; c++) { let bi = -1, bv = 0.3; for (let i = Math.round(c * HN / 6); i < Math.round((c + 1) * HN / 6); i++) { const j = (Hs.n - i + HN) % HN, v = Hs.s[j] + Hs.f[j]; if (v > bv) { bv = v; bi = i; } } if (bi < 0) continue; const x = clamp(W - bi / (HN - 1) * W, 16, W - 16), y = gy(bv) + 11; g.fillStyle = 'rgba(8,10,14,.75)'; g.fillRect(x - 15, y - 9, 30, 12); g.fillStyle = '#ffb3c0'; g.fillText('−' + bv.toFixed(1), x, y); }
    g.textAlign = 'left';
    for (let i = 0; i < HN; i++) { const j = (Hs.n - i + HN) % HN; if (Hs.c[j] > 0.05) { const x = W - i / (HN - 1) * W; g.fillStyle = '#ffd43b'; g.fillRect(x - 1, 0, 2, 4 + Math.min(10, Hs.c[j] * 4)); } }
    g.fillStyle = 'rgba(255,140,160,.7)'; g.font = '700 9px Outfit, sans-serif'; g.fillText('SLOW', 6, 12); g.fillStyle = '#ff9db0'; g.fillText('FAST', 40, 12); g.fillStyle = '#ffd43b'; g.fillText('CLIP', 74, 12);
    }
    // the bands strip
    g = bands.fit(); const BW = bands.W, BH = bands.H; if (BW) {
    g.fillStyle = '#080a0e'; g.fillRect(0, 0, BW, BH);
    const au = A().audio, an = au && au.node ? au.analyser('out') : null;
    if (an) {
      const n = an.frequencyBinCount; if (!buf || buf.length !== n) buf = new Float32Array(n); an.getFloatFrequencyData(buf); const bw = an.context.sampleRate / an.fftSize, N = Math.round(BW / 2);
      if (!spec || spec.length !== N + 1) spec = new Float32Array(N + 1).fill(-140);
      for (let i = 0; i <= N; i++) { const f = Fx(i / N * BW), fa = Fx((i - 1) / N * BW), fb = Fx((i + 1) / N * BW); let v = -200; const b0 = Math.floor(fa / bw), b1 = Math.min(n - 1, Math.ceil(fb / bw)); if (b1 - b0 < 2) { const b = f / bw, j = Math.floor(b), tt = b - j; v = j + 1 < n ? buf[j] * (1 - tt) + buf[j + 1] * tt : -140; } else for (let j = b0; j <= b1; j++) if (buf[j] > v) v = buf[j]; v += 4.5 * Math.log2(f / 1000); spec[i] = v > spec[i] ? spec[i] + (v - spec[i]) * 0.5 : spec[i] + (v - spec[i]) * 0.1; }
      const sy = v => clamp((6 - v) / 96 * BH, 0, BH);
      g.beginPath(); g.moveTo(0, BH); for (let i = 0; i <= N; i++) g.lineTo(i / N * BW, sy(spec[i])); g.lineTo(BW, BH); g.closePath(); g.fillStyle = 'rgba(255,95,126,.14)'; g.fill();
    }
    // (the bands' tints, crossovers and numbers: a picture of their own over the spectrum, again only when they change)
    const bk = BW + 'x' + BH + ':' + bands.width + ':' + q.x1 + ':' + q.x2 + ':' + q.la.join() + ':' + q.lt.join() + ':' + (document.fonts ? document.fonts.status : '');
    if (!Hs.bl) Hs.bl = document.createElement('canvas');
    if (Hs.bl.width !== bands.width || Hs.bl.height !== bands.height || Hs.bk !== bk) {
      Hs.bk = bk; Hs.bl.width = bands.width; Hs.bl.height = bands.height; const g2 = Hs.bl.getContext('2d'); g2.setTransform(bands.width / BW, 0, 0, bands.height / BH, 0, 0);
      (g => {
      const xs = [0, X(q.x1), X(q.x2), BW], cols = ['#ff8a5c', '#ff5f7e', '#c77dff'];
      for (let b = 0; b < 3; b++) {
        const x0 = xs[b], x1 = xs[b + 1], cx = (x0 + x1) / 2;
        g.fillStyle = cols[b] + '12'; g.fillRect(x0, 0, x1 - x0, BH);
        g.textAlign = 'center'; g.fillStyle = cols[b]; g.font = '700 8.5px Outfit, sans-serif'; g.fillText(['LOW', 'MID', 'HIGH'][b] + ' LOOK-AHEAD', cx, 13);
        g.font = '600 14px "JetBrains Mono", monospace'; g.fillStyle = '#eef2f6'; g.fillText(q.la[b].toFixed(2) + ' ms', cx, 34);
        g.font = '700 8.5px Outfit, sans-serif'; g.fillStyle = 'rgba(200,210,222,.5)'; g.fillText('TRANSIENT', cx, BH / 2 + 16); g.font = '600 12px "JetBrains Mono", monospace'; g.fillStyle = '#c9d2dc'; g.fillText(q.lt[b].toFixed(2) + ' ms', cx, BH / 2 + 32);
        g.textAlign = 'left';
      }
      for (const [x, f] of [[X(q.x1), q.x1], [X(q.x2), q.x2]]) { g.fillStyle = '#eef2f6'; g.fillRect(Math.round(x) - 1, 0, 2, BH); g.font = '600 9.5px "JetBrains Mono", monospace'; g.fillStyle = 'rgba(238,242,246,.75)'; g.fillText(fmtHzS(f), x + 4, BH - 5); }
      g.strokeStyle = 'rgba(255,255,255,.05)'; g.beginPath(); g.moveTo(0, BH / 2 + 0.5); g.lineTo(BW, BH / 2 + 0.5); g.stroke();
      })(g2);
    }
    if (Hs.bl.width && Hs.bl.height) g.drawImage(Hs.bl, 0, 0, BW, BH);
    }
    // loudness numbers (written only when they change)
    if (loud) {
      const f = v => (v > -70 ? v.toFixed(1) : '—'), set = (el, s) => { if (el.textContent !== s) el.textContent = s; };
      set(nI, f(loud.i)); set(nS, f(loud.s)); set(nM, f(loud.m)); set(nT, tpMax > -120 ? P.fmtDb(tpMax, 1) : '—'); nT.parentNode.classList.toggle('warn', tpMax > q.out + 0.05);
      set(nR, (BS[0].pk + BF[0].pk > 0.05 ? '−' + (BS[0].v + BF[0].v).toFixed(1) : '0.0')); set(eLuN, f(loud.i));
      eLu.classList.toggle('ok', loud.i > -70 && Math.abs(loud.i - q.tgt) < 0.6);
    }
  };
  return frame(k, { w: 1000, kind: 'BIT8YTE · MASTERING LIMITER', body, foot, presets: LIM_PRESETS, help: T('mfxLimH'), sync: upd, tick: draw });
}

window.MFXUI = { slots, slotsUpd, open, insert, remove, ACC, easyApply };
})();
