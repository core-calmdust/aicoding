/* BIT8YTE — the buses' DAC models as plugin windows (12-18 こあ「それぞれのバスにそれぞれの音源DACを模したプラグイン」;
   the sound: js/core/dac.js, render.js setDac). A fixed slot at the top of each chip's bus strip in the mixer, off by
   default: the dot switches the model on / off, a click opens its window (plug.js), a right-click its menu. The window:
   the chip's models as the presets (the machine's own first), the converter's transfer (its steps, the drive's bend)
   and the circuit's response with the noise floor under it, the steps CONVERTER · CIRCUIT · NOISE side by side, and
   MIX (the ratio of the model to the chip as it was) with OUT at the right. Its settings are the song's
   (song.dac[busKey]): each change is one undo step and is heard at once; the WAV and the video follow, the NSF, VGM
   and ROM are the chip itself. */
(function () {
'use strict';
const h = window.PlugH, P = window.Plugs, clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
// (the mixer is built before the plugin windows are set up: its app is the one handed over until Plugs has it)
let app0 = null;
const A = () => P.app || app0;
const song = () => A().song();
const chipOf = k => CS.dacChip(k), hwOf = k => CS.dacHw(A().P, k);
// a bus's settings, complete (the model's values under what the song stores)
const cur = k => CS.dacNorm(CS.dacGet(song(), k), chipOf(k), hwOf(k));
const has = k => !!CS.dacModels(chipOf(k)).length;
const isOn = k => !!(CS.dacGet(song(), k) && CS.dacGet(song(), k).on);
// a change: the undo ('song'), the song sent again (compile carries song.dac to the sound), the slots and the window
const change = (k, fn, ph) => P.edit('song', () => { const s = song(), v = cur(k); fn(v); (s.dac || (s.dac = {}))[k] = v; }, ph, live => { A().sendSong(); const W = P.wins['dac-' + k]; if (W) W.sync(); upd(); });
const reset = k => P.edit('song', () => { const s = song(); if (s.dac) { delete s.dac[k]; if (!Object.keys(s.dac).length) delete s.dac; } }, null, () => { A().sendSong(); const W = P.wins['dac-' + k]; if (W) W.sync(); upd(); });
const label = k => { const m = /_(\d+)$/.exec(k); return chipOf(k) + (m ? '\u00B2' : ''); };
const model = k => { const v = cur(k); return CS.dacModel(chipOf(k), v.m, hwOf(k)); };

/* ---------------- the slots on the bus strips (and the channels' places under them) ---------------- */
const slotsOn = new Set();
function upd() {
  for (const el of slotsOn) { if (!el.isConnected) { slotsOn.delete(el); continue; } el.upd(); }
  for (const el of document.querySelectorAll('.mxdr[data-bk]')) el.classList.toggle('on', isOn(el.dataset.bk));
}
function slot(k, app) {
  if (app) app0 = app;
  const b = h('button', 'mxfs mxdac'), led = h('i', 'l'), nm = h('em', '', '');
  b.append(led, h('span', '', 'DAC'), nm); b.title = T('dacSlotH'); b.style.setProperty('--fc', A().chipColor(chipOf(k)));
  b.upd = () => { const on = isOn(k), m = model(k); b.classList.toggle('ins', true); b.classList.toggle('on', on); b.classList.toggle('open', P.isOpen('dac-' + k)); const t = on && m ? m.n.split(' · ').pop() : 'OFF'; if (nm.textContent !== t) nm.textContent = t; };
  const hit = P.ledZone(b);
  b.onclick = e => { if (hit(e)) { change(k, v => { v.on = !v.on; }); return; } open(k); };
  b.oncontextmenu = e => {
    e.preventDefault(); const m = h('div', 'pwmenu'); m.style.setProperty('--pa', A().chipColor(chipOf(k)));
    const it = (lab, fn, cls) => { const x = h('button', cls || '', ''); x.textContent = lab; x.onclick = () => { m.remove(); fn(); }; m.append(x); };
    it(T('mfxOpen'), () => open(k)); it(isOn(k) ? T('dacOff') : T('mfxEnable'), () => change(k, v => { v.on = !v.on; }));
    m.append(h('hr')); it(T('dacReset'), () => reset(k), 'warn');
    P.menu(m, b);
  };
  slotsOn.add(b); b.upd(); return b;
}
// a channel strip's place under its bus's slot (the faders line up); lit while its bus goes through a model
function gap(k, app) {
  if (app) app0 = app; const d = h('div', 'mxdr'); if (k && has(k)) { d.dataset.bk = k; d.classList.toggle('on', isOn(k)); d.style.setProperty('--fc', A().chipColor(chipOf(k))); } return d; }

/* ---------------- the window ---------------- */
function open(k) { const W = P.open('dac-' + k, () => win(k)); upd(); return W; }
const fmtHz = v => (v >= 1000 ? (v / 1000).toFixed(v >= 10000 ? 1 : 2) + ' kHz' : Math.round(v) + ' Hz');
const QT_N = { lin: 'LINEAR', flt: 'FLOAT', lad: 'LADDER', r2r: 'R-2R' };
function win(k) {
  const chip = chipOf(k), hw = hwOf(k), acc = A().chipColor(chip), id = 'dac-' + k, body = h('div', 'pdac');
  const stereo = !!(CS.HW[hw] && CS.HW[hw].stereo) && !(hw === 'pc88');
  const v = () => cur(k);
  const kn = o => P.knob(Object.assign({ get: () => o.at ? o.at(v()) : v()[o.f], set: (x, ph) => { if (ph === 'start') return P.edit('song', null, 'start'); change(k, s => { s[o.f] = o.put ? o.put(x) : x; }, ph); } }, o));
  // the displays: the converter's transfer, the circuit's response over the noise floor
  const tf = P.canvas('pdisp dtf'), fr = P.canvas('pdisp dfr');
  const c1 = h('div', 'pcol'), c2 = h('div', 'pcol'); c1.append(h('span', 'plbl', 'TRANSFER'), P.screen(tf)); c2.append(h('span', 'plbl', 'RESPONSE · NOISE FLOOR'), P.screen(fr)); c2.style.flex = '1';
  const disp = h('div', 'prow pdacd'); disp.append(c1, c2);
  // OUTPUT: the ratio (big) and the model's level
  const kMix = kn({ f: 'mix', label: 'MIX', size: 'xl', min: 0, max: 100, def: 100, step: 1, fmt: x => Math.round(x) + '%', title: T('dacMixH') });
  const kOut = kn({ f: 'out', label: 'OUT', size: 'l', min: -12, max: 12, def: 0, bip: 0, step: 0.1, fmt: x => P.fmtDb(x, 1) + ' dB' });
  const stage = h('div', 'pstage'); stage.append(disp, P.rail('OUTPUT', kMix, kOut)); body.append(stage);
  // 1 CONVERTER
  const sQt = P.seg({ cls: 'v', items: CS.DAC_QT.map(q => [q, QT_N[q]]), get: () => v().qt, set: q => change(k, s => { s.qt = q; }), dis: () => v().bits <= 0 }); sQt.title = T('dacTypeH');
  const kBits = kn({ f: 'bits', label: 'BITS', size: 'l', min: 0, max: 16, def: 0, step: 1, fmt: x => (x < 1 ? 'OFF' : Math.round(x) + (v().qt === 'flt' ? ' bit M' : ' bit')) });
  const kMm = kn({ f: 'mm', label: 'MISMATCH', size: 'l', min: 0, max: 100, def: 0, step: 1, fmt: x => (x < 1 ? 'IDEAL' : '2R ' + (2 + x / 100 * 0.4).toFixed(2) + 'R'), dis: () => v().qt !== 'r2r' || v().bits <= 0 });
  const kRate = kn({ f: 'rate', label: 'HOLD RATE', size: 'l', min: 0, max: 96000, def: 0, map: 'pow', k: 2.4, fmt: x => (x < 500 ? 'OFF' : fmtHz(x)), put: x => (x < 500 ? 0 : Math.round(x / 25) * 25) });
  const lMux = P.led({ label: 'MUX', title: T('dacMuxH'), get: () => v().mux, set: on => change(k, s => { s.mux = on; }) });
  const qc = h('div', 'pcol'); qc.style.gap = '4px'; qc.append(h('span', 'plbl', 'TYPE'), sQt);
  // 2 CIRCUIT
  const kHp = kn({ f: 'hp', label: 'LOW CUT', size: 'l', min: 0, max: 500, def: 0, map: 'pow', k: 2, fmt: x => (x < 1 ? 'OFF' : Math.round(x) + ' Hz'), put: x => (x < 1 ? 0 : Math.round(x)) });
  const kLp = kn({ f: 'lp', label: 'HIGH CUT', size: 'l', min: 1000, max: 20000, def: 20000, map: 'log', fmt: x => (x >= 19950 ? 'OFF' : fmtHz(x)), put: x => (x >= 19950 ? 20000 : Math.round(x / 10) * 10) });
  const kRes = kn({ f: 'res', label: 'RESONANCE', size: 'l', min: 0, max: 100, def: 0, step: 1, fmt: x => Math.round(x) + '%', dis: () => v().lp >= 20000 });
  const kDr = kn({ f: 'drive', label: 'DRIVE', size: 'l', min: 0, max: 100, def: 0, step: 1, fmt: x => (x < 1 ? 'OFF' : Math.round(x) + '%') });
  const kAs = kn({ f: 'asym', label: 'ASYMMETRY', size: 'l', min: -100, max: 100, def: 0, bip: 0, step: 1, fmt: x => (x > 0 ? '+' : x < 0 ? '−' : '') + Math.abs(Math.round(x)) + '%', dis: () => v().drive < 1 });
  const kXt = stereo ? kn({ f: 'xt', label: 'CROSSTALK', size: 'l', min: 0, max: 30, def: 0, step: 0.5, fmt: x => (x < 0.5 ? 'OFF' : x.toFixed(1) + '%') }) : null;
  // 3 NOISE
  const dbK = (f, lab) => kn({ f, label: lab, size: 'l', min: -120, max: -30, def: -120, step: 1, fmt: x => (x <= -119.5 ? 'OFF' : Math.round(x) + ' dB') });
  const kHs = dbK('hiss', 'HISS'), kHu = dbK('hum', 'HUM');
  const sHf = P.seg({ items: [[50, '50 Hz'], [60, '60 Hz']], get: () => v().hf, set: x => change(k, s => { s.hf = x; }), dis: () => v().hum <= -120 }); sHf.title = T('dacHfH');
  const kBz = kn({ f: 'buzz', label: 'BUZZ', size: 'l', min: 0, max: 100, def: 0, step: 1, fmt: x => Math.round(x) + '%', dis: () => v().hum <= -120 });
  const hc = h('div', 'pcol'); hc.style.gap = '4px'; hc.append(h('span', 'plbl', 'MAINS'), sHf);
  const pane = (...kids) => { const d = h('div', 'pfg'); d.append(...kids.filter(Boolean)); return d; };
  const pane3 = (...kids) => { const d = pane(...kids); d.classList.add('pfg3'); return d; };
  const fl = P.flow('dac', [
    { id: 'cv', label: 'CONVERTER', body: pane(qc, kBits, kMm, kRate, chip === 'N163' ? lMux : null), sum: () => { const s = v(); return (s.bits > 0 ? s.bits + ' BIT ' + QT_N[s.qt] : 'NO STEPS') + (s.rate > 0 ? ' · ' + fmtHz(s.rate) : '') + (chip === 'N163' && s.mux ? ' · MUX' : ''); } },
    { id: 'ck', label: 'CIRCUIT', wide: true, body: pane3(kHp, kLp, kRes, kDr, kAs, kXt), sum: () => { const s = v(); return [s.hp ? 'LC ' + s.hp : '', s.lp < 20000 ? 'HC ' + fmtHz(s.lp) : '', s.drive ? 'DRIVE ' + s.drive + '%' : ''].filter(Boolean).join(' · ') || 'CLEAN'; } },
    { id: 'nz', label: 'NOISE', body: pane(kHs, kHu, hc, kBz), sum: () => { const s = v(); return [s.hiss > -120 ? 'HISS ' + s.hiss : '', s.hum > -120 ? 'HUM ' + s.hum + ' @' + s.hf : ''].filter(Boolean).join(' · ') || 'SILENT'; } },
  ]);
  body.append(fl);
  const ctl = [kMix, kOut, sQt, kBits, kMm, kRate, lMux, kHp, kLp, kRes, kDr, kAs, kXt, kHs, kHu, sHf, kBz].filter(Boolean);
  // the footer: the model and the bus fader's place
  const mn = h('b', '', ''), note = h('span', 'pnote', T('dacNote'));
  const foot = h('div', ''); foot.style.display = 'contents'; foot.append(h('span', '', 'MODEL'), mn, h('span', 'sp'), note);
  const sync = () => { for (const c of ctl) c.upd(); fl.upd(); const m = model(k); mn.textContent = m ? m.n : '—'; };

  /* ---- drawing (nothing moves: drawn again when the settings or the size change) ---- */
  let drK = '';
  const fx = new CS.DacFx(0);
  const draw = () => {
    const s = v(), dk = JSON.stringify(s) + '|' + [tf, fr].map(c => c.clientWidth + 'x' + c.clientHeight).join() + '|' + devicePixelRatio + '|' + ((tf.closest('.pw') || {}).style || {}).zoom;
    if (dk === drK) return; drK = dk;
    const SR = 48000, C = CS.dacCoefs(s, chip, SR, 0, hw); fx.set(C);
    // the transfer: the input (−1 … 1 of the chip's full scale) to the converter's steps, then the drive's bend
    let g = tf.fit(), W = tf.W, H = tf.H; if (!W) return;
    g.fillStyle = '#080a0e'; g.fillRect(0, 0, W, H);
    const pad = 10, X = x => pad + (x + 1) / 2 * (W - 2 * pad), Y = y => H / 2 - y * (H / 2 - pad);
    g.strokeStyle = 'rgba(255,255,255,.05)'; g.lineWidth = 1;
    for (let i = -4; i <= 4; i++) { const x = Math.round(X(i / 4)) + 0.5, y = Math.round(Y(i / 4)) + 0.5; g.beginPath(); g.moveTo(x, pad); g.lineTo(x, H - pad); g.moveTo(pad, y); g.lineTo(W - pad, y); g.stroke(); }
    g.strokeStyle = 'rgba(255,255,255,.14)'; g.setLineDash([3, 3]); g.beginPath(); g.moveTo(X(-1), Y(-1)); g.lineTo(X(1), Y(1)); g.stroke(); g.setLineDash([]);
    const N = Math.max(200, Math.round(W * 2)), stp = x => (C[5] ? fx.q(x) : x), bend = y => (C[9] ? (Math.tanh(C[9] * (y + C[10])) - C[11]) * C[12] : y);
    const path = f => { g.beginPath(); for (let i = 0; i <= N; i++) { const x = -1 + 2 * i / N, y = clamp(f(x), -1.05, 1.05); if (i) g.lineTo(X(x), Y(y)); else g.moveTo(X(x), Y(y)); } };
    if (C[9]) { path(x => bend(stp(x))); g.strokeStyle = 'rgba(255,255,255,.38)'; g.lineWidth = 1.2; g.stroke(); }
    path(stp); g.save(); g.shadowColor = acc; g.shadowBlur = 6; g.strokeStyle = acc; g.lineWidth = 1.8; g.stroke(); g.restore();
    g.font = '700 9px Outfit, sans-serif'; g.fillStyle = acc; g.fillText(s.bits > 0 && C[5] ? s.bits + ' BIT · ' + QT_N[s.qt] : 'NO STEPS', 8, 13);
    if (C[9]) { g.fillStyle = 'rgba(255,255,255,.5)'; g.fillText('+ DRIVE', 8, 25); }
    // a zoom on the steps round zero (where a converter's coarseness shows first)
    if (C[5]) {
      const zw = Math.min(70, W * 0.36), zh = zw * 0.8, zx = W - zw - 8, zy = H - zh - 8, zr = 4 / Math.max(2, C[6]);
      g.fillStyle = 'rgba(8,10,14,.92)'; g.strokeStyle = 'rgba(255,255,255,.12)'; g.fillRect(zx, zy, zw, zh); g.strokeRect(zx + 0.5, zy + 0.5, zw - 1, zh - 1);
      g.beginPath(); for (let i = 0; i <= 160; i++) { const x = -zr + 2 * zr * i / 160, y = clamp(stp(x) / zr, -1.2, 1.2), px = zx + i / 160 * zw, py = zy + zh / 2 - y * (zh / 2 - 4); if (i) g.lineTo(px, py); else g.moveTo(px, py); }
      g.strokeStyle = acc; g.lineWidth = 1.4; g.stroke(); g.fillStyle = 'rgba(200,210,222,.45)'; g.font = '600 8px "JetBrains Mono", monospace'; g.fillText('×' + Math.round(1 / zr), zx + 4, zy + 10);
    }
    // the response: the hold's sinc, the low cut, the low pass (20 Hz – 20 kHz, −48 … +12 dB) over the hiss and the hum
    g = fr.fit(); W = fr.W; H = fr.H; if (!W) return;
    g.fillStyle = '#080a0e'; g.fillRect(0, 0, W, H);
    const fX = f => Math.log(f / 20) / Math.log(1000) * W, dY = d => clamp(12 + (12 - d) / 132 * (H - 26), 0, H - 14);
    for (const d of [12, 0, -12, -24, -48, -72, -96, -120]) { const y = Math.round(dY(d)) + 0.5; g.strokeStyle = d === 0 ? 'rgba(255,255,255,.14)' : 'rgba(255,255,255,.04)'; g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); g.fillStyle = 'rgba(200,210,222,.3)'; g.font = '600 9px "JetBrains Mono", monospace'; g.fillText((d > 0 ? '+' : '') + d, 4, y - 2); }
    for (const f of [50, 100, 200, 500, 1000, 2000, 5000, 10000]) { const x = Math.round(fX(f)) + 0.5; g.strokeStyle = 'rgba(255,255,255,.035)'; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); g.fillStyle = 'rgba(200,210,222,.3)'; g.fillText(f >= 1000 ? f / 1000 + 'k' : String(f), x + 2, H - 3); }
    const resp = f => {
      const w = 2 * Math.PI * f / SR; let m = 1;
      if (C[7]) { const r = s.rate, u = Math.PI * f / r; m *= Math.abs(u < 1e-6 ? 1 : Math.sin(u) / u); }
      if (C[8]) { const a = C[8], cw = Math.cos(w), sw = Math.sin(w); const nr = a * (1 - cw), ni = a * sw, dr = 1 - a * cw, di = a * sw; m *= Math.sqrt((nr * nr + ni * ni) / (dr * dr + di * di)); }
      if (C[13]) { const c1 = Math.cos(w), s1 = Math.sin(w), c2 = Math.cos(2 * w), s2 = Math.sin(2 * w); const nr = C[14] + C[15] * c1 + C[16] * c2, ni = -(C[15] * s1 + C[16] * s2), dr = 1 + C[17] * c1 + C[18] * c2, di = -(C[17] * s1 + C[18] * s2); m *= Math.sqrt((nr * nr + ni * ni) / (dr * dr + di * di)); }
      return m * C[3];
    };
    // the noise floor: the hiss shaped by the circuit (its level in a third-octave-ish band, for the eye), the hum's lines
    if (s.hiss > -120) {
      g.beginPath(); g.moveTo(0, H);
      for (let x = 0; x <= W; x += 2) { const f = 20 * Math.pow(1000, x / W), d = s.hiss - 10 + 20 * Math.log10(Math.max(1e-9, resp(f) / C[3])); g.lineTo(x, dY(d)); }
      g.lineTo(W, H); g.closePath(); const gd = g.createLinearGradient(0, 0, 0, H); gd.addColorStop(0, 'rgba(160,170,190,.28)'); gd.addColorStop(1, 'rgba(160,170,190,.04)'); g.fillStyle = gd; g.fill();
    }
    if (s.hum > -120) {
      for (let hh = 1; hh <= 6; hh++) { const a = hh === 1 ? 1 : s.buzz / 100 / hh; if (a <= 0) continue; const f = s.hf * hh, x = Math.round(fX(f)) + 0.5, d = 20 * Math.log10(a * C[21] / Math.SQRT2 + 1e-12) + 20 * Math.log10(Math.max(1e-9, resp(f) / C[3])); g.strokeStyle = 'rgba(255,190,90,.7)'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, H - 14); g.lineTo(x, dY(d)); g.stroke(); }
      g.lineWidth = 1;
    }
    g.beginPath(); for (let x = 0; x <= W; x++) { const f = 20 * Math.pow(1000, x / W), d = 20 * Math.log10(Math.max(1e-9, resp(f))); if (x) g.lineTo(x, dY(d)); else g.moveTo(x, dY(d)); }
    g.save(); g.shadowColor = acc; g.shadowBlur = 8; g.strokeStyle = acc; g.lineWidth = 2; g.stroke(); g.restore();
    g.font = '700 9px Outfit, sans-serif'; g.textAlign = 'right'; g.fillStyle = acc; g.fillText('CIRCUIT', W - 8, 13);
    if (s.hiss > -120) { g.fillStyle = 'rgba(190,200,214,.7)'; g.fillText('HISS', W - 8, 25); }
    if (s.hum > -120) { g.fillStyle = 'rgba(255,190,90,.85)'; g.fillText('HUM ' + s.hf + ' Hz', W - 8, 37); }
    g.textAlign = 'left';
  };
  const presets = CS.dacModels(chip).map(m => ({ n: m.n, v: Object.assign(CS.dacPreset(m), { on: 0 }) }));
  return {
    id, name: label(k) + ' DAC', kind: 'BIT8YTE · HARDWARE OUTPUT MODEL', acc, w: 980, body, foot, help: T('dacH'),
    valid: () => { const p = A().P; return !!p && CS.channels(p).some(c => CS.busKey(c) === k); },
    power: { get: () => isOn(k), set: on => change(k, s => { s.on = on; }) },
    presets, norm: x => CS.dacNorm(x, chip, hw),
    get: () => { const s = v(); s.on = false; return s; },   // (the keys in the model's order, as norm gives them: the preset menu compares them as text)
    set: x => change(k, s => { const on = s.on; Object.assign(s, CS.dacNorm(x, chip, hw)); s.on = on; }),
    sync, tick: draw, onClose: () => setTimeout(upd, 0),
  };
}
window.DACUI = { slot, gap, open, upd, has };
})();
