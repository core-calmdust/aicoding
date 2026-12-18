/* BIT8YTE — the chips' own effects as plugin windows (plug.js the frame and the controls):
   - S-DSP ECHO (song.dspEcho): the echo's impulse response as the chip makes it (the delay, the feedback through the
     8-tap FIR, the two volumes; worked out at 32 kHz each time a setting moves), the FIR's response and the gain of
     one trip round the loop (over 0 dB it grows), the eight taps drawn one by one, presets for the whole echo, the
     sound RAM it takes;
   - SPU REVERB (song.psxRev): the nine presets of the system library as tiles, each with its decay time measured by
     running the chip's own reverb formula (reverb() of js/core/psx.js at 22.05 kHz) on an impulse; the selected one's
     decay drawn for both sides; the return left and right (linked or not); the sound RAM.
   Both change the song: each change is one undo step and is heard at once. */
(function () {
'use strict';
const h = window.PlugH, P = window.Plugs, clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const A = () => P.app;
const song = () => A().song();
// a change to the song's effect: the undo ('song'), then the sequence sent again (the effects ride with the song)
const changeS = (fn, ph, id) => P.edit('song', fn, ph, live => { A().sendSong(); if (!live) A().refreshTracks(); const W = P.wins[id]; if (W) W.sync(); });

/* ---------------- S-DSP ECHO ---------------- */
const ECHO_PRESETS = [
  { n: 'Classic Hall (crisp)', g: 'Rooms', v: { edl: 5, efb: 56, evl: 44, evr: 40, fir: 'crisp' } },
  { n: 'Town Square', g: 'Rooms', v: { edl: 3, efb: 40, evl: 36, evr: 34, fir: 'crisp' } },
  { n: 'Short Slap', g: 'Rooms', v: { edl: 1, efb: 20, evl: 40, evr: 40, fir: 'soft' } },
  { n: 'Cathedral', g: 'Rooms', v: { edl: 8, efb: 84, evl: 38, evr: 36, fir: 'hall' } },
  { n: 'Dark Cavern', g: 'Space', v: { edl: 10, efb: 92, evl: 42, evr: 42, fir: 'dark' } },
  { n: 'Long Space', g: 'Space', v: { edl: 15, efb: 70, evl: 34, evr: 34, fir: 'soft' } },
  { n: 'Ping-Pong Wide', g: 'Space', v: { edl: 6, efb: 64, evl: 48, evr: -48, fir: 'crisp' } },
  { n: 'Thin Shimmer', g: 'Space', v: { edl: 4, efb: 60, evl: 30, evr: -30, fir: 'thin' } },
  { n: 'Telephone Band', g: 'Color', v: { edl: 2, efb: 48, evl: 44, evr: 44, fir: 'band' } },
  { n: 'Flat Repeat', g: 'Color', v: { edl: 6, efb: 64, evl: 40, evr: 40, fir: 'flat' } },
].map(p => ({ n: p.n, g: p.g, v: Object.assign({}, p.v, { fir: CS.FIR_PRESETS[p.v.fir].slice() }) }));
// the echo's impulse response at 32 kHz: [L, R] (Float32Array each), the length in samples
function echoIR(E, N) {
  const D = Math.max(1, E.edl * 512), buf = new Float32Array(D), hist = new Float32Array(8), fb = E.efb / 128, L = new Float32Array(N), R = new Float32Array(N), c = E.fir.map(v => v / 128);
  let w = 0;
  for (let n = 0; n < N; n++) {
    const d = buf[w]; for (let i = 7; i > 0; i--) hist[i] = hist[i - 1]; hist[0] = d;
    let f = 0; for (let i = 0; i < 8; i++) f += c[i] * hist[7 - i];
    L[n] = f * E.evl / 128; R[n] = f * E.evr / 128;
    let x = (n === 0 ? 1 : 0) + f * fb; if (x > 1) x = 1; else if (x < -1) x = -1;
    buf[w] = x; w = w + 1 === D ? 0 : w + 1;
  }
  return [L, R];
}
function echoWin() {
  const id = 'fx-echo', E = () => CS.echoOf(song()), body = h('div', 'pecho');
  const put = fn => { const e = E(); song().dspEcho = { on: e.on, edl: e.edl, efb: e.efb, evl: e.evl, evr: e.evr, fir: e.fir.slice() }; fn(song().dspEcho); };
  const ir = P.canvas('pdisp ir'), fr = P.canvas('pdisp fr');
  const top = h('div', 'prow'); const c1 = h('div', 'pcol'), c2 = h('div', 'pcol'); c1.style.flex = '1.35'; c2.style.flex = '1';
  c1.append(h('span', 'plbl', 'IMPULSE RESPONSE'), ir); c2.append(h('span', 'plbl', 'FIR · LOOP GAIN'), fr); top.append(c1, c2); body.append(top);
  const kn = o => P.knob(Object.assign({ get: () => o.at(E()), set: (v, ph) => { if (ph === 'start') return P.edit('song', null, 'start'); changeS(() => put(e => o.put(e, v)), ph, id); } }, o));
  const pct = v => Math.round(v / 128 * 100) + '%';
  const kD = kn({ label: 'DELAY', size: 'l', min: 0, max: 15, def: 5, step: 1, fmt: v => (v ? v * 16 : 0.125).toString().replace('0.125', '0.1') + ' ms', at: e => e.edl, put: (e, v) => { e.edl = v; } });
  const kF = kn({ label: 'FEEDBACK', size: 'l', min: -128, max: 127, def: 56, bip: 0, step: 1, fmt: pct, at: e => e.efb, put: (e, v) => { e.efb = v; } });
  const kL = kn({ label: 'VOLUME L', size: 'm', min: -128, max: 127, def: 44, bip: 0, step: 1, fmt: pct, at: e => e.evl, put: (e, v) => { e.evl = v; if (link) e.evr = clamp(Math.round(v * ratio), -128, 127); } });
  const kR = kn({ label: 'VOLUME R', size: 'm', min: -128, max: 127, def: 40, bip: 0, step: 1, fmt: pct, at: e => e.evr, put: (e, v) => { e.evr = v; if (link) e.evl = clamp(Math.round(v / (ratio || 1)), -128, 127); } });
  let link = false, ratio = 1;
  const lk = P.led({ label: 'LINK', title: T('fxLinkH'), get: () => link, set: v => { link = v; const e = E(); ratio = e.evl ? e.evr / e.evl : 1; } });
  const vc = h('div', 'pcol'); vc.style.cssText = 'gap:5px;justify-content:center'; vc.append(lk);
  // the FIR: presets, then the eight taps
  const firP = h('div', 'pfirp'), names = Object.keys(CS.FIR_PRESETS), fb = [];
  for (const nm of names) { const b = h('button', '', T('fir_' + nm)); b.onclick = () => changeS(() => put(e => { e.fir = CS.FIR_PRESETS[nm].slice(); })); fb.push([nm, b]); firP.append(b); }
  const taps = h('div', 'ptaps'), tc = [];
  for (let i = 0; i < 8; i++) {
    const t = h('div', 'ptap'), cv = P.canvas(''), v = h('b', '', ''); t.append(cv, v, h('small', '', 'C' + i)); taps.append(t); tc.push([cv, v]);
    const at = e2 => { const [, y] = cv.xy(e2); return clamp(Math.round((0.5 - y / cv.H) * 2 * 128), -128, 127); };
    cv.onpointerdown = e2 => { if (e2.button !== 0) return; e2.preventDefault(); cv.setPointerCapture(e2.pointerId); P.edit('song', null, 'start'); changeS(() => put(q => { q.fir[i] = at(e2); }), 'move', id);
      cv.onpointermove = ev => changeS(() => put(q => { q.fir[i] = at(ev); }), 'move', id);
      cv.onpointerup = cv.onpointercancel = () => { cv.onpointermove = cv.onpointerup = cv.onpointercancel = null; changeS(() => {}, 'end', id); }; };
    cv.ondblclick = () => changeS(() => put(q => { q.fir[i] = i === 0 ? 127 : 0; }));
    cv.title = T('fxTapH');
  }
  const firS = h('div', 'psec'); firS.style.flex = '1'; firS.append(h('div', 'psh', 'FIR FILTER · 8 TAPS'), firP, taps);
  const ctl = h('div', 'psec'); ctl.append(h('div', 'psh', 'ECHO'));
  const r1 = h('div', 'psr'); r1.append(kD, kF); const r2 = h('div', 'psr'); r2.append(kL, kR, vc); ctl.append(r1, r2);
  const bot = h('div', 'prow'); bot.append(ctl, firS); body.append(bot);
  // the footer: the sound RAM (the samples, the echo, the program) of 64 KB
  const ram = h('div', 'pram'), bar = h('div', 'bar'), key = h('div', 'k'); ram.append(bar, key); const loopN = h('span', 'pnote', '');
  const foot = h('div', ''); foot.style.display = 'contents'; foot.append(h('span', '', 'SOUND RAM'), ram, h('span', 'sp'), loopN);
  let irC = null, irK = '', drK = '';
  const draw = () => {
    const e = E(), k = JSON.stringify(e);
    // [12-18] nothing in it moves: drawn when the settings or the sizes change only
    const dk = k + '|' + [ir, fr, ...tc.map(c => c[0])].map(c => c.clientWidth + 'x' + c.clientHeight).join() + '|' + devicePixelRatio + '|' + ((ir.closest('.pw') || {}).style || {}).zoom;
    if (dk === drK) return; drK = dk;
    // the impulse response (up to 2 s, the envelope per pixel in dB)
    let g = ir.fit(), W = ir.W, H = ir.H; if (!W) return;
    const N = 64000; if (k !== irK) { irK = k; irC = echoIR(e, N); }
    g.fillStyle = '#080a0e'; g.fillRect(0, 0, W, H);
    for (const d of [-12, -24, -36, -48]) { const y = Math.round(-d / 54 * (H - 18)) + 14.5; g.strokeStyle = 'rgba(255,255,255,.04)'; g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); g.fillStyle = 'rgba(200,210,222,.3)'; g.font = '600 9px "JetBrains Mono", monospace'; g.fillText(d + ' dB', 4, y - 2); }
    for (let s = 0.25; s < 2; s += 0.25) { const x = Math.round(s / 2 * W) + 0.5; g.strokeStyle = s % 1 ? 'rgba(255,255,255,.025)' : 'rgba(255,255,255,.07)'; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); g.fillStyle = 'rgba(200,210,222,.35)'; g.fillText(s.toFixed(2).replace(/0$/, '') + ' s', x + 3, H - 4); }
    // the dry impulse at 0
    g.fillStyle = 'rgba(255,255,255,.7)'; g.fillRect(0, 14, 2, H - 32);
    const yb = H - 18;
    [[irC[0], '#b48cff'], [irC[1], '#7fe0ff']].forEach(([a, col], s) => {
      g.beginPath(); g.moveTo(0, yb);
      for (let x = 0; x < W; x++) { const i0 = Math.floor(x / W * N), i1 = Math.floor((x + 1) / W * N); let m = 0; for (let i = i0; i < i1; i++) { const v = Math.abs(a[i]); if (v > m) m = v; } const d = m > 1e-6 ? 20 * Math.log10(m) : -80, y = clamp(14 + (-d / 54) * (H - 32), 14, yb); g.lineTo(x, y); }
      g.lineTo(W, yb); g.closePath(); g.fillStyle = col + (s ? '30' : '38'); g.fill(); g.strokeStyle = col + 'aa'; g.lineWidth = 1; g.stroke();
    });
    g.font = '700 9px Outfit, sans-serif'; g.fillStyle = '#b48cff'; g.fillText('L', W - 28, 12); g.fillStyle = '#7fe0ff'; g.fillText('R', W - 16, 12);
    // the FIR's response and the loop's gain (×feedback) to 16 kHz
    g = fr.fit(); W = fr.W; H = fr.H; if (!W) return;
    g.fillStyle = '#080a0e'; g.fillRect(0, 0, W, H);
    const yd = d => clamp(10 + (6 - d) / 36 * (H - 26), 0, H);
    for (const d of [6, 0, -6, -12, -18, -24]) { const y = Math.round(yd(d)) + 0.5; g.strokeStyle = d === 0 ? 'rgba(255,255,255,.14)' : 'rgba(255,255,255,.04)'; g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); g.fillStyle = 'rgba(200,210,222,.3)'; g.font = '600 9px "JetBrains Mono", monospace'; g.fillText((d > 0 ? '+' : '') + d, 4, y - 2); }
    for (const f of [2, 4, 6, 8, 10, 12, 14]) { const x = Math.round(f / 16 * W) + 0.5; g.strokeStyle = 'rgba(255,255,255,.035)'; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); g.fillStyle = 'rgba(200,210,222,.3)'; g.fillText(f + 'k', x + 2, H - 4); }
    let mx = 0; const fg = [], lg = [];
    for (let x = 0; x <= W; x++) { const a = CS.firGain(e.fir, x / W * 0.5); mx = Math.max(mx, a); fg.push(a); lg.push(a * Math.abs(e.efb) / 128); }
    const line = (arr, col, wd, fill) => { g.beginPath(); arr.forEach((a, x) => { const y = yd(a > 1e-5 ? 20 * Math.log10(a) : -60); if (x) g.lineTo(x, y); else g.moveTo(x, y); }); if (fill) { g.lineTo(W, H); g.lineTo(0, H); g.closePath(); g.fillStyle = fill; g.fill(); } else { g.strokeStyle = col; g.lineWidth = wd; g.stroke(); } };
    const gd = g.createLinearGradient(0, 0, 0, H); gd.addColorStop(0, 'rgba(180,140,255,.28)'); gd.addColorStop(1, 'rgba(180,140,255,.02)'); line(fg, null, 0, gd);
    g.save(); g.shadowColor = '#b48cff'; g.shadowBlur = 8; line(fg, '#e2d4ff', 2); g.restore();
    const lo = mx * Math.abs(e.efb) / 128; g.save(); g.setLineDash([5, 4]); line(lg, lo >= 1 ? '#ff6b6b' : '#ffb547', 1.4); g.restore();
    g.font = '700 9px Outfit, sans-serif'; g.fillStyle = '#e2d4ff'; g.fillText('FIR', W - 92, 12); g.fillStyle = lo >= 1 ? '#ff6b6b' : '#ffb547'; g.fillText('LOOP ' + Math.round(lo * 100) + '%', W - 64, 12);
    // the taps
    for (let i = 0; i < 8; i++) {
      const [cv, v] = tc[i], tg = cv.fit(), w = cv.W, hh = cv.H; if (!w) continue; const x = e.fir[i], y0 = hh / 2, y = y0 - x / 128 * (hh / 2 - 3);
      tg.fillStyle = '#0a0d11'; tg.fillRect(0, 0, w, hh); tg.fillStyle = 'rgba(255,255,255,.08)'; tg.fillRect(0, Math.round(y0), w, 1);
      const gr = tg.createLinearGradient(0, y0, 0, y); gr.addColorStop(0, 'rgba(180,140,255,.25)'); gr.addColorStop(1, 'rgba(180,140,255,.85)'); tg.fillStyle = gr; tg.fillRect(5, Math.min(y, y0), w - 10, Math.abs(y - y0));
      tg.fillStyle = '#efe7ff'; tg.fillRect(3, y - 1, w - 6, 2);
      const s = String(x); if (v.textContent !== s) v.textContent = s;
    }
  };
  const sync = () => {
    for (const c of [kD, kF, kL, kR, lk]) c.upd(); const e = E(); const which = names.find(k => CS.FIR_PRESETS[k].every((v, i) => v === e.fir[i]));
    for (const [nm, b] of fb) b.classList.toggle('on', nm === which);
    const R = CS.sfcRam(A().P, song()), T0 = 65536, pc = v => (v / T0 * 100).toFixed(1) + '%';
    bar.innerHTML = ''; for (const [v, c] of [[R.prog, '#59626f'], [R.smp, '#7fe0ff'], [R.echo, '#b48cff']]) { const i = h('i'); i.style.cssText = `width:${pc(Math.min(v, T0))};background:${c}`; bar.append(i); }
    key.innerHTML = `<span><i style="background:#7fe0ff"></i>SMP ${(R.smp / 1024).toFixed(1)}K</span><span><i style="background:#b48cff"></i>ECHO ${(R.echo / 1024).toFixed(0)}K</span><span${R.all > T0 ? ' class="warn"' : ''}>${(R.all / 1024).toFixed(1)} / 64 KB</span>`;
    let mx = 0; for (let x = 0; x <= 64; x++) mx = Math.max(mx, CS.firGain(e.fir, x / 128)); const lo = mx * Math.abs(e.efb) / 128;
    loopN.textContent = T('echoLoop', { g: Math.round(lo * 100) }); loopN.classList.toggle('warn', lo >= 1);
  };
  return {
    id, name: 'S-DSP ECHO', kind: 'BIT8YTE · SFC SOUND CHIP', acc: '#b48cff', w: 900, body, foot, help: T('echoFirH'),
    valid: () => CS.hwOf(A().P) === 'sfc' || (CS.isMulti(A().P) && CS.unitsOf(A().P).some(u => u.hw === 'sfc')),
    power: { get: () => !!E().on, set: on => changeS(() => put(e => { e.on = on ? 1 : 0; }), null, id) },
    presets: ECHO_PRESETS, get: () => { const e = E(); return { edl: e.edl, efb: e.efb, evl: e.evl, evr: e.evr, fir: e.fir.slice() }; },
    set: v => changeS(() => put(e => { Object.assign(e, { edl: v.edl, efb: v.efb, evl: v.evl, evr: v.evr, fir: v.fir.slice() }); }), null, id),
    sync, tick: draw,
  };
}

/* ---------------- SPU REVERB ---------------- */
const irCache = {};
// the reverb's response to an impulse (both sides, 22.05 kHz, 3 s), by the chip's own formula
function spuIR(type) {
  if (irCache[type]) return irCache[type];
  const RV = CS.PSX_REV[type], S = new CS.SPU({ add() {} }, { add() {} }, CS.CPU), N = 22050 * 3, L = new Float32Array(N), R = new Float32Array(N);
  for (let k = 0; k < 32; k++) S.rv[k] = RV[1][k];
  S.setEsa((0x80000 - RV[0]) >> 3); S.attr = 0x80; S.evl = 0x7FFF; S.evr = 0x7FFF;
  for (let n = 0; n < N; n++) { const x = n === 0 ? 0x4000 : 0, o = S.reverb(x, x); L[n] = o[0] / 0x4000; R[n] = o[1] / 0x4000; }
  // the decay: the energy's backward sum (Schroeder), the time it takes to fall 60 dB (from the −5 … −25 dB slope)
  const e = new Float64Array(N); let s = 0; for (let n = N - 1; n >= 0; n--) { s += L[n] * L[n] + R[n] * R[n]; e[n] = s; }
  const db = n => 10 * Math.log10(e[n] / e[0] + 1e-30); let a = -1, b = -1; for (let n = 0; n < N; n++) { const d = db(n); if (a < 0 && d <= -5) a = n; if (b < 0 && d <= -25) { b = n; break; } }
  const rt = a >= 0 && b > a ? (b - a) / 22050 * 3 : null; let first = 0; for (let n = 0; n < N; n++) if (Math.abs(L[n]) + Math.abs(R[n]) > 1e-3) { first = n; break; }
  return (irCache[type] = { L, R, N, rt, pre: first / 22.05 });
}
function revWin() {
  const id = 'fx-rev', E = () => CS.psxRevOf(song()), body = h('div', 'pecho');
  const put = fn => { const e = E(); song().psxRev = { on: e.on, type: e.type, vl: e.vl, vr: e.vr }; fn(song().psxRev); };
  const ir = P.canvas('pdisp ir'); body.append(h('span', 'plbl', 'DECAY · ENERGY (L / R)'), ir);
  const tiles = h('div', 'prevt'), tb = [];
  for (const t of CS.PSX_REV_KEYS) {
    const b = h('button', ''), nm = h('b', '', T('rev_' + t)), sm = h('small', '', ''); b.append(nm, sm); tiles.append(b); tb.push([t, b, sm]);
    b.onclick = () => changeS(() => put(e => { e.type = t; }), null, id);
  }
  let link = true;
  const kn = o => P.knob(Object.assign({ get: () => o.at(E()), set: (v, ph) => { if (ph === 'start') return P.edit('song', null, 'start'); changeS(() => put(e => o.put(e, v)), ph, id); } }, o));
  const kL = kn({ label: 'RETURN L', size: 'l', min: 0, max: 127, def: 52, step: 1, fmt: v => Math.round(v / 127 * 100) + '%', at: e => e.vl, put: (e, v) => { const d = v - e.vl; e.vl = v; if (link) e.vr = clamp(e.vr + d, 0, 127); } });
  const kR = kn({ label: 'RETURN R', size: 'l', min: 0, max: 127, def: 52, step: 1, fmt: v => Math.round(v / 127 * 100) + '%', at: e => e.vr, put: (e, v) => { const d = v - e.vr; e.vr = v; if (link) e.vl = clamp(e.vl + d, 0, 127); } });
  const lk = P.led({ label: 'LINK', title: T('fxLinkH'), get: () => link, set: v => { link = v; } });
  const ret = h('div', 'psec'); ret.append(h('div', 'psh', 'RETURN')); const rr = h('div', 'psr'); const lc = h('div', 'pcol'); lc.style.justifyContent = 'center'; lc.append(lk); rr.append(kL, kR, lc); ret.append(rr);
  const ty = h('div', 'psec'); ty.style.flex = '1'; ty.append(h('div', 'psh', 'ROOM · SYSTEM LIBRARY PRESET'), tiles);
  const bot = h('div', 'prow'); bot.append(ty, ret); body.append(bot);
  const ram = h('div', 'pram'), bar = h('div', 'bar'), key = h('div', 'k'); ram.append(bar, key); const info = h('span', 'pnote', '');
  const foot = h('div', ''); foot.style.display = 'contents'; foot.append(h('span', '', 'SOUND RAM'), ram, h('span', 'sp'), info);
  let drK = '';
  const draw = () => {
    // [12-18] nothing in it moves: drawn when the settings or the size change only
    const dk = JSON.stringify(E()) + '|' + ir.clientWidth + 'x' + ir.clientHeight + '|' + devicePixelRatio + '|' + ((ir.closest('.pw') || {}).style || {}).zoom;
    if (dk === drK) return; drK = dk;
    const e = E(), I = spuIR(e.type), g = ir.fit(), W = ir.W, H = ir.H; if (!W) return;
    g.fillStyle = '#080a0e'; g.fillRect(0, 0, W, H);
    const yd = d => clamp(10 + (-d) / 66 * (H - 26), 10, H - 16);
    for (const d of [-12, -24, -36, -48, -60]) { const y = Math.round(yd(d)) + 0.5; g.strokeStyle = 'rgba(255,255,255,.04)'; g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); g.fillStyle = 'rgba(200,210,222,.3)'; g.font = '600 9px "JetBrains Mono", monospace'; g.fillText(d + ' dB', 4, y - 2); }
    for (let s = 0.5; s < 3; s += 0.5) { const x = Math.round(s / 3 * W) + 0.5; g.strokeStyle = 'rgba(255,255,255,.05)'; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); g.fillStyle = 'rgba(200,210,222,.35)'; g.fillText(s + ' s', x + 3, H - 4); }
    const gl = [e.vl / 127, e.vr / 127];
    [[I.L, '#6fb6ff', 0], [I.R, '#7fe0c2', 1]].forEach(([a, col, s]) => {
      g.beginPath(); g.moveTo(0, H - 16);
      for (let x = 0; x < W; x++) { const i0 = Math.floor(x / W * I.N), i1 = Math.max(i0 + 1, Math.floor((x + 1) / W * I.N)); let m = 0; for (let i = i0; i < i1; i++) { const v = Math.abs(a[i]); if (v > m) m = v; } m *= gl[s]; g.lineTo(x, yd(m > 1e-7 ? 20 * Math.log10(m) : -90)); }
      g.lineTo(W, H - 16); g.closePath(); g.fillStyle = col + (s ? '2a' : '34'); g.fill(); g.strokeStyle = col + 'aa'; g.lineWidth = 1; g.stroke();
    });
    g.font = '700 10px Outfit, sans-serif'; g.fillStyle = '#e6ebf2'; g.textAlign = 'right';
    g.fillText((I.rt ? 'RT60 ≈ ' + I.rt.toFixed(2) + ' s' : '') + '   PRE ' + I.pre.toFixed(1) + ' ms   ' + Math.round(CS.PSX_REV[e.type][0] / 1024) + ' KB', W - 8, 14); g.textAlign = 'left';
  };
  const sync = () => {
    const e = E(); for (const [t, b, sm] of tb) { b.classList.toggle('on', t === e.type); if (!sm.textContent) { const I = spuIR(t); sm.textContent = (I.rt ? I.rt.toFixed(1) + ' s · ' : '') + Math.round(CS.PSX_REV[t][0] / 1024) + ' KB'; } }
    for (const c of [kL, kR, lk]) c.upd();
    const R = CS.psxRam(A().P, song()), T0 = CS.SPU_RAM || 524288, pc = v => (v / T0 * 100).toFixed(1) + '%';
    bar.innerHTML = ''; for (const [v, c] of [[R.sys, '#59626f'], [R.smp, '#7fe0ff'], [R.rev, '#6fb6ff']]) { const i = h('i'); i.style.cssText = `width:${pc(Math.min(v, T0))};background:${c}`; bar.append(i); }
    key.innerHTML = `<span><i style="background:#7fe0ff"></i>SMP ${(R.smp / 1024).toFixed(1)}K</span><span><i style="background:#6fb6ff"></i>REV ${(R.rev / 1024).toFixed(0)}K</span><span${R.all > T0 ? ' class="warn"' : ''}>${(R.all / 1024).toFixed(1)} / 512 KB</span>`;
    info.textContent = T('fxRevSend');
  };
  return {
    id, name: 'SPU REVERB', kind: 'BIT8YTE · PS1 SOUND CHIP', acc: '#6fb6ff', w: 760, body, foot, help: T('revTypeH'),
    valid: () => CS.hwOf(A().P) === 'ps1' || (CS.isMulti(A().P) && CS.unitsOf(A().P).some(u => u.hw === 'ps1')),
    power: { get: () => !!E().on, set: on => changeS(() => put(e => { e.on = on ? 1 : 0; }), null, id) },
    presets: CS.PSX_REV_KEYS.map(t => ({ n: T('rev_' + t), v: { type: t, vl: CS.PSX_REV_DEF.vl, vr: CS.PSX_REV_DEF.vr } })),
    get: () => { const e = E(); return { type: e.type, vl: e.vl, vr: e.vr }; },
    set: v => changeS(() => put(e => { e.type = v.type; e.vl = v.vl; e.vr = v.vr; }), null, id),
    sync, tick: draw,
  };
}
window.FXWIN = { echo: () => P.open('fx-echo', echoWin), reverb: () => P.open('fx-rev', revWin), echoIR, spuIR };
})();
