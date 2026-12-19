/* BIT8YTE — the instrument plugin window's own controls ([12-19 こあ「つまみの感じとかを右セクションと合わせようと
   しすぎ。もっと単体のプラグインとして考えていい。FM のパラメータはただでさえ多い上にレガシーなつくりなので、ADSR の
   表示をグラフィカルに操作できるようにするだけで大幅に操作性が上がる。最高峰のインストプラグインを作るイメージで、
   右セクションとの関係はパラメータ数と範囲だけ、くらいに留めて、一つ一つの UI を磨いて」]).
   The window's editor is the side panel's (inst.js: the same parameters and ranges, the same undo and automation); here
   its face is made over:
   - the envelope pad: an envelope's knobs (FM4 and OPLL operators, SID, S-DSP, SPU) become one drawn panel — a column a
     stage (attack, decay, sustain level, sustain rate, release; the operator's output level apart at the right), each
     column's bar its time (a log scale, 1 ms to 20 s: taller is longer) or its level, its value written on it (the
     chip's own times for the FMs, worked out from their rate tables at C4), the envelope's shape drawn across them.
     Drag a column up and down to set it (Shift: finely), the wheel steps it, a double-click puts the default back.
   - the window's knobs: larger, a ring of ticks, a cap; the FM algorithms in the operators' colours.
   The knobs stay the parameters' owners (inst.js knob .api: begin / set / end), the pads only drive them. */
(function () {
'use strict';
const h = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const NS = 'http://www.w3.org/2000/svg';

/* ---------- the chips' envelope times ---------- */
// the OPN/OPM increments (as fm4.js): 8 per rate
const INC = [0x00000000, 0x00000000, 0x10101010, 0x10101010, 0x10101010, 0x10101010, 0x11101110, 0x11101110];
for (let r = 8; r < 48; r += 4) INC.push(0x10101010, 0x10111010, 0x11101110, 0x11111110);
INC.push(0x11111111, 0x21112111, 0x21212121, 0x22212221, 0x22222222, 0x42224222, 0x42424242, 0x44424442,
  0x44444444, 0x84448444, 0x84848484, 0x88848884, 0x88888888, 0x88888888, 0x88888888, 0x88888888);
const incOf = (rate, i) => (INC[rate] >>> (4 * i)) & 15;
const incAvg = rate => { let s = 0; for (let i = 0; i < 8; i++) s += incOf(rate, i); return s / 8; };
// the envelope's clock: every third output sample (OPN2 7.67 MHz / 144, OPN 3.99 MHz / 72, OPM 3.58 MHz / 64)
const fmTick = chip => (chip === 'YM2151' ? 3579545 / 64 : chip === 'YM2203' ? 3993600 / 72 : 7670453 / 144) / 3;
// seconds for each stage of a four-operator envelope at C4 (key code 16): attack to full, decay to the sustain level,
// the sustain rate on to silence, release from full to silence; Infinity where the rate is 0
function fm4Times(v, chip) {
  const tick = fmTick(chip), ksr = 16 >> (3 - (v.KS || 0)), eff = r => (r === 0 ? 0 : Math.min(63, r + ksr));
  const per = rate => incAvg(rate) * Math.pow(2, Math.min(rate >> 2, 11) - 11);
  const lin = (reg, units) => { const r = eff(reg), p = per(r); return units <= 0 ? 0 : p > 0 ? units / p / tick : Infinity; };
  const sl = v.SL | 0, sus = (sl | ((sl + 1) & 0x10)) << 5;
  const atk = () => {
    if (!v.AR) return Infinity; const r = eff(v.AR * 2); if (r >= 62) return 0;
    const iv = Math.pow(2, 11 - Math.min(r >> 2, 11)); let e = 1023, n = 0;
    while (e > 0 && n < 20000) { e += (~e * incOf(r, n & 7)) >> 4; n++; }
    return n * iv / tick;
  };
  return { AR: atk(), DR: v.DR ? lin(v.DR * 2, sus) : Infinity, SR: v.SR ? lin(v.SR * 2, 1023 - sus) : Infinity, RR: lin(v.RR * 4 + 2, 1023) };
}
// the OPLL's (VRC7, the MSX's): its envelope runs every sample (3.58 MHz / 72); 128 steps of 0.375 dB
const OPLL_FS = 3579545 / 72;
function opllTimes(v) {
  const dec = (R, units) => { if (!R) return Infinity; const p = R < 13 ? 0.5 / Math.pow(2, 13 - R) : R === 13 ? 0.5 : R === 14 ? 1.5 : 2; return units / p / OPLL_FS; };
  const atk = R => {
    if (!R) return Infinity; if (R >= 15) return 0;
    const s = R < 12 ? 4 : R === 12 ? 3.5 : R === 13 ? 2.5 : 1.5, iv = R < 12 ? 2 * Math.pow(2, 13 - R) : 2; let e = 127, n = 0;
    while (e > 0 && n < 5000) { e -= Math.floor(e / Math.pow(2, s)) + 1; n++; }
    return n * iv / OPLL_FS;
  };
  return { AR: atk(v.AR), DR: dec(v.DR, (v.SL | 0) * 8), RR: dec(v.RR, 128) };
}
// a knob's own text as a time ("21ms", "1.7s", "∞", the hold): seconds
const parseT = s => { const m = /([\d.]+)\s*(ms|s)\b/.exec(String(s)); return m ? parseFloat(m[1]) / (m[2] === 'ms' ? 1000 : 1) : Infinity; };
const fmtT = t => (!isFinite(t) ? '∞' : t < 0.0005 ? '0ms' : t < 0.0995 ? (t < 0.00995 ? (t * 1000).toFixed(1) : Math.round(t * 1000)) + 'ms' : t < 9.95 ? t.toFixed(t < 1 ? 2 : 1) + 's' : Math.round(t) + 's');
// the bar of a time: a log scale, 1 ms at the floor, 20 s at the top (forever: full)
const T0 = Math.log(0.001), T1 = Math.log(20);
const barT = t => (!isFinite(t) ? 1 : t <= 0.001 ? 0.015 : Math.min(1, 0.015 + 0.985 * (Math.log(t) - T0) / (T1 - T0)));

/* the stages each kind's envelope has, by its knobs' labels: role (atk dec lvl sr rel out), the bar (0..1) and the text
   for a value. vals: the pad's knobs' values by label (a stage's time can depend on another, as a decay on the level). */
function stagesOf(kind, chip) {
  const time = (lab, key) => ({ bar: (v, V, o) => barT(key ? key(V)[lab] : parseT(o.fmt ? o.fmt(v) : v)), text: (v, V, o) => { const t = key ? key(V)[lab] : parseT(o.fmt ? o.fmt(v) : v); return key ? fmtT(t) : String(o.fmt ? o.fmt(v) : v); } });
  const db = (max, step) => ({ bar: v => 1 - v / max, text: v => (v ? '−' + (v * step).toFixed(step % 1 ? 1 : 0) + 'dB' : '0dB') });
  const own = f => ({ bar: f, text: (v, V, o) => String(o.fmt ? o.fmt(v) : v) });
  const holdT = (lab, key) => { const b = time(lab, key); return { bar: b.bar, text: (v, V, o) => { const s = b.text(v, V, o); return s === '∞' ? 'HOLD' : s; } }; };
  if (kind === 'fm4') { const k = V => fm4Times(V, chip); return { AR: ['atk', time('AR', k)], DR: ['dec', time('DR', k)], SL: ['lvl', db(15, 3)], SR: ['sr', holdT('SR', k)], RR: ['rel', time('RR', k)], TL: ['out', db(127, 0.75)] }; }
  if (kind === 'fm') return { AR: ['atk', time('AR', opllTimes)], DR: ['dec', time('DR', opllTimes)], SL: ['lvl', db(15, 3)], RR: ['rel', time('RR', opllTimes)], TL: ['out', db(63, 0.75)] };
  if (kind === 'sid') return { A: ['atk', time('A')], D: ['dec', time('D')], S: ['lvl', { bar: v => v / 15, text: v => Math.round(v / 15 * 100) + '%' }], R: ['rel', time('R')] };
  if (kind === 'brr') return { A: ['atk', time('A')], D: ['dec', time('D')], SL: ['lvl', own(v => (v + 1) / 8)], SR: ['sr', time('SR')], REL: ['rel', time('REL')], GAIN: ['lvl', own(v => v / 127)] };
  if (kind === 'vag') return { AR: ['atk', time('AR')], DR: ['dec', time('DR')], SL: ['lvl', own(v => (v + 1) / 16)], SR: ['sr', time('SR')], RR: ['rel', time('RR')] };
  return null;
}
const ORDER = { atk: 0, dec: 1, lvl: 2, sr: 3, rel: 4, out: 5 };

/* ---------- the envelope pad ---------- */
function envPad(V, cols, kind) {
  const wrap = h('div', 'envpad'), cv = h('canvas'); wrap.append(cv);
  const lbl = h('div', 'eplb'); for (const c of cols) { const s = h('span', c.role === 'out' ? 'out' : '', c.label); s.title = c.api.o.title || c.label; lbl.append(s); } wrap.append(lbl);
  wrap.style.setProperty('--n', cols.length);
  const vals = () => { const o = {}; for (const c of cols) o[c.label] = c.api.get(); return o; };
  let hot = -1, dragC = -1;
  const geo = () => { const W = cv._w, H = cv._h, gap = cols.some(c => c.role === 'out') ? 6 : 0, n = cols.length, cw = (W - gap) / n; return { W, H, cw, gap, top: 18, bot: H - 3, x: i => i * cw + (cols[i].role === 'out' ? gap : 0) }; };
  const draw = () => {
    if (!cv.isConnected) return;
    const g = V.fit(cv, draw), Q = V.Q, G = geo(), { W, H, cw, top, bot } = G, V0 = vals();
    const acc = getComputedStyle(wrap).getPropertyValue('--acc').trim() || '#5ee0c0', fz = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--fz')) || 1;
    g.clearRect(0, 0, W, H); g.fillStyle = Q.bg; g.fillRect(0, 0, W, H);
    // the floor lines (every quarter)
    g.fillStyle = Q.a(0.05); for (let k = 1; k < 4; k++) g.fillRect(0, Math.round(top + (bot - top) * k / 4), W, 1);
    let lvlOut = 1;
    cols.forEach((c, i) => {
      const x = G.x(i), v = c.api.get(), b = Math.max(0, Math.min(1, c.st.bar(v, V0, c.api.o))), y = bot - (bot - top) * b;
      if (c.role === 'out') lvlOut = b;
      if (i === hot || i === dragC) { g.fillStyle = Q.a(i === dragC ? 0.07 : 0.04); g.fillRect(x, 0, cw, H); }
      if (i) { g.fillStyle = Q.a(c.role === 'out' ? 0.16 : 0.08); g.fillRect(Math.round(x), 0, 1, H); }
      const col = c.role === 'out' ? '#dfe6ef' : acc;
      const gr = g.createLinearGradient(0, y, 0, bot); gr.addColorStop(0, col + (c.role === 'out' ? '55' : '70')); gr.addColorStop(1, col + '10');
      g.fillStyle = gr; g.fillRect(x + 1, y, cw - 1, bot - y);
      g.fillStyle = col; g.fillRect(x + 1, Math.round(y) - 1, cw - 1, 2);
      // the value: on the bar's top (inside the bar when it stands high)
      const s = c.st.text(v, V0, c.api.o); g.font = '600 ' + Math.round(10.5 * fz) + 'px ui-monospace, "JetBrains Mono", monospace'; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
      const ty = y - 5 < top + 2 ? y + 14 : y - 5; g.fillStyle = Q.tx; g.fillText(s, x + cw / 2, Math.max(12, ty), cw - 4);
    });
    // the envelope's shape across the stage columns (the output's level scales it)
    const st = cols.filter(c => c.role !== 'out'), amp = 0.18 + 0.82 * lvlOut, Y = l => bot - (bot - top) * l * amp;
    const susC = st.find(c => c.role === 'lvl'), sus = susC ? Math.max(0, Math.min(1, susC.st.bar(susC.api.get(), V0, susC.api.o))) : 1;
    const hasA = st.some(c => c.role === 'atk'), hasD = st.some(c => c.role === 'dec');
    let cur = hasA ? 0 : 1; const path = [];
    g.beginPath(); let first = true; const P = (x, y) => { if (first) { g.moveTo(x, y); first = false; } else g.lineTo(x, y); path.push([x, y]); };
    // a stage's move takes the part of its column its bar stands for (a short one steep, a long one the whole column)
    let wf = 1;
    const curve = (x0, x1, from, to, k) => { const xe = x0 + (x1 - x0) * wf; for (let s = 0; s <= 14; s++) { const u = s / 14, e = k ? 1 - Math.exp(-k * u) : u, n = k ? e / (1 - Math.exp(-k)) : u; P(x0 + (xe - x0) * u, Y(from + (to - from) * n)); } if (xe < x1) P(x1, Y(to)); };
    let relX = null;
    for (const c of st) {
      const i = cols.indexOf(c), x0 = G.x(i) + 1, x1 = G.x(i) + cw, tt = c.role === 'lvl' ? 0 : parseT(c.st.text(c.api.get(), V0, c.api.o));
      wf = c.role === 'lvl' || c.role === 'sr' ? 1 : Math.max(0.03, Math.min(1, c.st.bar(c.api.get(), V0, c.api.o)));
      if (c.role === 'atk') { if (!isFinite(tt)) curve(x0, x1, cur, cur, 0); else { curve(x0, x1, 0, 1, kind === 'fm4' || kind === 'fm' ? 4 : 0); cur = 1; } }
      else if (c.role === 'dec') { if (!isFinite(tt)) curve(x0, x1, cur, cur, 0); else { curve(x0, x1, cur, sus, 4); cur = sus; } }
      else if (c.role === 'lvl') { if (!hasD) cur = sus; curve(x0, x1, cur, cur, 0); }
      else if (c.role === 'sr') { const to = !isFinite(tt) ? cur : cur * (1 - Math.min(1, 0.6 / Math.max(tt, 0.001))); curve(x0, x1, cur, to, 3); cur = to; }
      else if (c.role === 'rel') { relX = x0; curve(x0, x1, cur, 0, 4); cur = 0; }
    }
    if (path.length) {
      g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 1.6; g.lineJoin = 'round'; g.stroke(); g.lineWidth = 1;
      g.beginPath(); g.moveTo(path[0][0], bot); for (const [x, y] of path) g.lineTo(x, y); g.lineTo(path[path.length - 1][0], bot); g.closePath(); g.fillStyle = 'rgba(255,255,255,.05)'; g.fill();
    }
    if (relX != null) { g.setLineDash([3, 3]); g.strokeStyle = Q.a(0.35); g.beginPath(); g.moveTo(relX + 0.5, top - 4); g.lineTo(relX + 0.5, bot); g.stroke(); g.setLineDash([]); }
  };
  const colAt = e => { const r = cv.getBoundingClientRect(), G = geo(), x = e.clientX - r.left; for (let i = cols.length - 1; i >= 0; i--) if (x >= G.x(i)) return i; return 0; };
  // a value for a bar height: the one whose bar comes nearest
  const fromY = (c, y) => {
    const G = geo(), want = Math.max(0, Math.min(1, (G.bot - y) / (G.bot - G.top))), o = c.api.o, V0 = vals(), st = o.step || 1;
    let best = c.api.get(), bd = 9;
    for (let v = o.min; v <= o.max; v += st) { V0[c.label] = v; const d = Math.abs(c.st.bar(v, V0, o) - want); if (d < bd - 1e-9) { bd = d; best = v; } }
    return best;
  };
  cv.addEventListener('pointermove', e => { if (dragC >= 0) return; const i = colAt(e); if (i !== hot) { hot = i; const c = cols[i]; cv.title = c.label + ' — ' + (c.api.o.title || ''); draw(); } });
  cv.addEventListener('pointerleave', () => { if (dragC < 0 && hot >= 0) { hot = -1; draw(); } });
  cv.addEventListener('pointerdown', e => {
    if (e.button !== 0) return; e.preventDefault(); cv.setPointerCapture(e.pointerId);
    const i = colAt(e), c = cols[i], r = cv.getBoundingClientRect(); dragC = i; c.api.begin();
    let y0 = e.clientY, v0 = c.api.get();
    if (!e.shiftKey) c.api.set(fromY(c, e.clientY - r.top)); draw();
    const mv = ev => {
      if (ev.shiftKey) { const o = c.api.o, span = o.max - o.min, d = Math.round((y0 - ev.clientY) / Math.max(3, 400 / span)) * (o.step || 1); c.api.set(v0 + d); }
      else { c.api.set(fromY(c, ev.clientY - cv.getBoundingClientRect().top)); y0 = ev.clientY; v0 = c.api.get(); }
      draw();
    };
    const up = () => { cv.removeEventListener('pointermove', mv); cv.removeEventListener('pointerup', up); cv.removeEventListener('pointercancel', up); dragC = -1; draw(); c.api.end(); };
    cv.addEventListener('pointermove', mv); cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  });
  cv.addEventListener('wheel', e => { e.preventDefault(); const c = cols[colAt(e)], o = c.api.o; c.api.begin(); c.api.set(c.api.get() + (e.deltaY < 0 ? 1 : -1) * (o.step || 1)); draw(); c.api.end(); }, { passive: false });
  cv.addEventListener('dblclick', e => { const c = cols[colAt(e)], o = c.api.o; if (o.def == null) return; c.api.begin(); c.api.set(o.def); draw(); c.api.end(); });
  wrap.draw = draw; requestAnimationFrame(draw);
  return wrap;
}

/* ---------- the SID's filter: the response (LP, BP, HP and their sums) at the cutoff and resonance; drag: x the cutoff,
   y the resonance ---------- */
function filterPad(V, cut, res, mode) {
  const wrap = h('div', 'fltpad'), cv = h('canvas'); wrap.append(cv); cv.title = 'CUT ↔ / RES ↕';
  const F0 = Math.log(30), F1 = Math.log(16000), fcOf = c => 30 + c * 5.8;   // (the 8580's cutoff: about linear)
  const draw = () => {
    if (!cv.isConnected) return;
    const g = V.fit(cv, draw), Q = V.Q, W = cv._w, H = cv._h, acc = getComputedStyle(wrap).getPropertyValue('--acc').trim() || '#5ee0c0';
    g.fillStyle = Q.bg; g.fillRect(0, 0, W, H);
    const fx = f => (Math.log(f) - F0) / (F1 - F0) * W, dbY = d => 8 + (H - 16) * (18 - d) / 60;
    g.fillStyle = Q.a(0.05); for (const f of [100, 1000, 10000]) g.fillRect(Math.round(fx(f)), 0, 1, H); g.fillRect(0, Math.round(dbY(0)), W, 1);
    g.font = '600 10px ui-monospace, monospace'; g.fillStyle = Q.mu; g.fillText('100', fx(100) + 3, H - 4); g.fillText('1k', fx(1000) + 3, H - 4); g.fillText('10k', fx(10000) + 3, H - 4);
    const fc = fcOf(cut.get()), q = 0.707 + res.get() / 15 * 2.6, md = mode();
    const pts = [];
    for (let px = 0; px <= W; px += 2) {
      const f = Math.exp(F0 + px / W * (F1 - F0)), x = f / fc, den = Math.sqrt((1 - x * x) ** 2 + (x / q) ** 2);
      let re = 0, im = 0; const d2 = (1 - x * x) ** 2 + (x / q) ** 2, a = (1 - x * x) / d2, b = -(x / q) / d2;   // 1 / (1 - x² + j x/q)
      if (md & 1) { re += a; im += b; } if (md & 2) { re -= b * x / q; im += a * x / q; } if (md & 4) { re -= a * x * x; im -= b * x * x; }
      const mag = Math.sqrt(re * re + im * im) || 1e-6; pts.push([px, dbY(Math.max(-42, Math.min(18, 20 * Math.log10(mag))))]); void den;
    }
    g.beginPath(); g.moveTo(0, H); for (const [x, y] of pts) g.lineTo(x, y); g.lineTo(W, H); g.closePath();
    const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, acc + '66'); gr.addColorStop(1, acc + '08'); g.fillStyle = gr; g.fill();
    g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.strokeStyle = acc; g.lineWidth = 1.8; g.stroke(); g.lineWidth = 1;
    // the handle: at the cutoff, as high as the resonance
    const hx = fx(fc), hy = 8 + (H - 16) * (1 - res.get() / 15);
    g.beginPath(); g.arc(hx, hy, 5.5, 0, 7); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 2; g.strokeStyle = acc; g.stroke(); g.lineWidth = 1;
    g.fillStyle = Q.tx; g.textAlign = hx > W - 90 ? 'right' : 'left'; g.fillText(Math.round(fc) + 'Hz · Q' + q.toFixed(1), hx + (hx > W - 90 ? -10 : 10), Math.max(12, hy - 8)); g.textAlign = 'left';
  };
  cv.addEventListener('pointerdown', e => {
    if (e.button !== 0) return; e.preventDefault(); cv.setPointerCapture(e.pointerId); cut.begin();   // (one undo step: the cutoff's begins the instruments' snapshot)
    const at = ev => { const r = cv.getBoundingClientRect(), u = Math.max(0, Math.min(1, (ev.clientX - r.left) / r.width)), f = Math.exp(F0 + u * (F1 - F0)); cut.set(Math.round((f - 30) / 5.8)); res.set(Math.round(15 * (1 - Math.max(0, Math.min(1, (ev.clientY - r.top - 8) / (r.height - 16)))))); draw(); };
    at(e);
    const up = () => { cv.removeEventListener('pointermove', at); cv.removeEventListener('pointerup', up); cv.removeEventListener('pointercancel', up); cut.end(); };
    cv.addEventListener('pointermove', at); cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  });
  wrap.draw = draw; requestAnimationFrame(draw); return wrap;
}

/* ---------- the window's knob ---------- */
/* [12-19 こあ「つまみは添付画像スタイルの方がかっこいい」(a flat ring with the value written inside)] the window's knob:
   no cap — a thin ring, the value's arc on it and a dot where it stands, the value in the middle, the name above */
function dressKnob(w) {
  const svg = w.querySelector('svg'); if (!svg || w.classList.contains('pk')) return w;
  const kp = svg.querySelector('.kp'); kp.setAttribute('x1', '17'); kp.setAttribute('x2', '17'); kp.setAttribute('y1', '4'); kp.setAttribute('y2', '4');   // (the pointer as a dot on the ring)
  w.classList.add('pk');
  return w;
}

/* ---------- making the editor over ---------- */
const OPC = ['#4fd1e0', '#b48cff', '#ffb14a', '#ff6b8b'];
function dress(V, E, ch) {
  const kind = ch.kind, map = stagesOf(kind, ch.chip);
  // the envelopes: each drawn envelope with its knobs becomes a pad
  if (map) for (const cv of [...E.querySelectorAll('canvas.adsr')]) {
    const box = cv.closest('.op') || cv.closest('.mod'); if (!box) continue;
    const cols = [];
    for (const k of box.querySelectorAll('.knob')) {
      if (!k.api || (k.closest('.op') || k.closest('.mod')) !== box) continue;
      const lab = k.api.o.label, s = map[lab]; if (!s) continue;
      cols.push({ label: lab, role: s[0], st: s[1], api: k.api, el: k });
    }
    if (cols.length < 2) continue;
    cols.sort((a, b) => ORDER[a.role] - ORDER[b.role]);
    const pad = envPad(V, cols, kind); cv.replaceWith(pad);
    for (const c of cols) c.el.remove();
    for (const r of box.querySelectorAll('.krow')) if (!r.children.length) r.remove();
    box.classList.add('haspad');
  }
  // the FM's algorithms: the operators in their colours (a carrier filled, a modulator ringed)
  for (const svg of E.querySelectorAll('svg.alg')) [...svg.querySelectorAll('rect')].forEach((r, k) => { r.style.setProperty('--oc', OPC[k]); });
  // the SID's filter: its response drawn, the cutoff and the resonance dragged on it
  for (const m of E.querySelectorAll('.mod')) {
    const ks = [...m.querySelectorAll('.knob')].filter(k => k.api), cut = ks.find(k => k.api.o.label === 'CUT'), res = ks.find(k => k.api.o.label === 'RES');
    if (kind === 'sid' && cut && res) { const fp = filterPad(V, cut.api, res.api, () => { const L = V.layer(); return (L && L.sid && L.sid.fmode) || 1; }); const r = cut.closest('.krow'); r.before(fp); }
  }
  // the FM4's head: the algorithms and, beside them, feedback and the LFO
  const algs = E.querySelector('.seg.algs');
  if (algs && algs.nextElementSibling && algs.nextElementSibling.classList.contains('krow')) { const r0 = algs.nextElementSibling, top = h('div', 'fmtop'); algs.before(top); top.append(algs, r0); }
  // the SSG-EG's list: named
  for (const sg of E.querySelectorAll('select.ssg')) { const l = h('label', 'ssgl'); l.append(h('span', '', 'SSG-EG')); sg.before(l); l.append(sg); }
  // the operators' parameters left beside the pad: one row
  for (const op of E.querySelectorAll('.op.haspad')) {
    const rows = [...op.querySelectorAll(':scope > .krow')]; if (rows.length < 2) continue;
    const one = h('div', 'krow iwopc'); for (const r of rows) { one.append(...r.children); r.remove(); }
    // the switches (AM; the OPLL's HALF VIB EG KSR) up in the operator's head, the knobs and the lists below the pad
    const hd = op.querySelector('.oph') || op.querySelector('.opn'), leds = [...one.querySelectorAll(':scope > .led')];
    if (hd && leds.length) { const sw = h('span', 'opsw'); sw.append(...leds); if (hd.classList.contains('oph')) hd.append(sw); else { const nh = h('div', 'oph'); hd.before(nh); nh.append(hd, sw); } }
    op.append(one);
  }
  /* [12-19 こあ「つまみ：左寄りになっててバランス悪いのでレイアウトをよく」] the knobs' rows spread over their card: as many
     even columns as the card's longest row, each knob centred in its own, so a shorter row's knobs stand under the
     longer's (the filter's LFO under its CUT) and nothing gathers at the left with the rest of the card empty */
  for (const box of E.querySelectorAll('.op, .mod')) {
    const rows = [...box.querySelectorAll('.krow')].filter(r => (r.closest('.op') || r.closest('.mod')) === box && !r.matches('.arp, .leds, .tight, .fmtop>.krow') && r.querySelector(':scope > .knob'));
    const n = Math.max(0, ...rows.map(r => r.children.length)); if (n < 2) continue;
    for (const r of rows) { r.classList.add('kspr'); r.style.setProperty('--kn', n); }
  }
}
/* ---------- the sections' heads: a number in the signal's order, the name in English, a line of what it is set to
   ([12-19 こあ「FM音源〜みたいなところも英語にして、こういう感じのデザイン性高いものに」: the master's effects' steps,
   plug.js flow) ---------- */
const pct = v => Math.round(v) + '%';
function sectionOf(V, title, m, kind) {
  const L = V.layer() || {}, I = V.inst() || {}, is = k => { try { return title === T(k); } catch (e) { return false; } };
  if (is('layers')) { const n = I.layers ? I.layers.length : 1; return ['ARTICULATION', n + (n > 1 ? ' ZONES' : ' ZONE') + ' · ' + (L.velVol === false ? 'VEL → VOL OFF' : 'CURVE ' + (L.curve || 1).toFixed(2))]; }
  if (is('macros')) { const on = [['vol', 'VOL'], ['arp', 'ARP'], ['pit', 'PITCH'], ['duty', kind === 'fm4' ? 'BRIGHT' : kind === 'fm' ? 'PATCH' : 'DUTY']].filter(([k]) => L[k]).map(([k, n]) => n + ' ' + L[k].v.length); return ['MACROS', on.join(' · ') || 'NONE']; }
  if (is('fm4')) { const F = L.fm || {}; return ['FM · 4 OPERATORS', 'ALG ' + (F.alg | 0) + ' · FB ' + (F.fb | 0) + (F.lfo ? ' · LFO ' + F.lfo : '')]; }
  if (is('opllPatch') || is('vrc7Patch')) { const pt = L.patch != null ? L.patch : 1, nms = CS.fmNames ? CS.fmNames(CS.hwFor(V.proj(), 'fm', V.chan())) : null; return ['FM · 2 OPERATORS', (pt ? 'ROM ' + pt + (nms && nms[pt] ? ' ' + String(nms[pt]).toUpperCase() : '') : 'CUSTOM') + (L.sus ? ' · SUS' : '')]; }
  if (is('voice')) { if (kind === 'noise') return ['VOICE', L.mode ? 'SHORT NOISE' : 'LONG NOISE']; const vp = kind === 'vpulse', d = Math.min(vp ? 7 : 3, L.d != null ? L.d : 2); return ['VOICE', 'DUTY ' + (vp ? (d + 1) + '/16' : ['12.5%', '25%', '50%', '75%'][d])]; }
  if (title === 'SID') { const S = L.sid || {}, w = ['TRI', 'SAW', 'PULSE', 'NOISE'].filter((x, i) => (S.w | 0) & (1 << i)); return ['VOICE', (w.join('+') || 'SILENT') + (S.ring ? ' · RING' : '') + (S.sync ? ' · SYNC' : '') + (S.w & 4 ? ' · PW ' + pct((S.pw | 0) / 40.95) : '')]; }
  if (is('sidFlt')) { const S = L.sid || {}; return ['FILTER', S.flt ? ['LP', 'BP', 'HP'].filter((x, i) => (S.fmode | 0) & (1 << i)).join('+') + ' · ' + Math.round(30 + (S.fc | 0) * 5.8) + ' Hz · RES ' + (S.res | 0) : 'BYPASS']; }
  if (is('spcSmp')) { const S = L.spc || {}, lib = CS.pcmOf(V.proj()), e = lib[S.smp]; return ['SAMPLE', S.noi ? 'NOISE' : (S.kit ? 'KIT · ' : '') + (e ? String(e.name || 'PCM ' + S.smp).toUpperCase() : 'NONE')]; }
  if (is('spcEnv')) { const S = L.spc || {}; return ['ENVELOPE', kind === 'vag' ? 'ADSR' : S.adsr ? 'ADSR' : 'GAIN ' + pct((S.gain | 0) / 1.27)]; }
  if (is('waves')) { const n = (L.waves && L.waves.length) || 1; return ['WAVETABLE', n + (n > 1 ? ' WAVES' : ' WAVE')]; }
  if (is('fdsMod')) return ['MODULATOR', 'FREQUENCY MOD'];
  if (title === 'SSG' || title === 'PSG' || title === '5B') { const md = L.ay != null ? L.ay : 1; return [title, ['TONE', 'NOISE', 'ENV'].filter((x, i) => md & (1 << i)).join(' + ') || 'OFF']; }
  if (is('chordArp')) return ['ARPEGGIO', (L.cspd || 1) + 'f'];
  if (m.querySelector('.rhy')) return ['DRUMS', CS.drumKeys ? CS.drumKeys(kind).length + ' VOICES' : ''];
  return [/^[\x20-\x7e]+$/.test(title) ? title.toUpperCase() : 'VOICE', ''];
}
function heads(V, E, kind) {
  // the window speaks the plugin's language: the operators' roles, the arpeggio's row, the macros' tabs in English
  const tr = (k, en) => { try { return [T(k), en]; } catch (e) { return [k, en]; } };
  const EN = new Map([tr('m_vol', 'VOLUME'), tr('m_arp', 'ARPEGGIO'), tr('m_pit', 'PITCH'), tr('m_duty', 'DUTY'), tr('m_mode', 'MODE'), tr('m_patch', 'PATCH'), tr('m_bright', 'BRIGHTNESS'), tr('m_wave', 'WAVE'), tr('m_mix', 'MIX'),
    tr('fm4Car', 'CARRIER'), tr('fm4Mod', 'MOD'), tr('fmMod', 'MODULATOR'), tr('fmCar', 'CARRIER'), tr('chordArp', 'CHORD ARP'), tr('chordSpd', 'SPEED'), tr('curve', 'CURVE')]);
  for (const e of E.querySelectorAll('.mtab > span, .op .opr, .op .opn, .krow.arp > .rl, .knob .kl')) { const t = EN.get(e.textContent); if (t) e.textContent = t; }
  let n = 0;
  for (const m of E.querySelectorAll('.mod.iwc')) {
    const hd = m.querySelector(':scope > .mhd'), b = hd && hd.querySelector(':scope > b'); if (!b) continue;
    const [lab, sum] = sectionOf(V, b.textContent, m, kind), nb = h('span', 'iwsh');
    nb.append(h('i', '', String(++n)), h('span', '', '')); nb.lastChild.append(h('b', '', lab), h('small', '', sum));
    nb.title = b.textContent; b.replaceWith(nb);
  }
}

/* ---------- the articulation map, drawn for the window: the velocity as a rising wedge, each zone a lit plate on it
   (the picked one glowing, its name and its range), the splits as handles, the picked zone's velocity → volume curve
   ([12-19 こあ「アーティキュレーションマップとかのデザインも見た目をよりカッコ良く」]). The x of a velocity is the side
   panel's (6 + v / 127 × (W − 12)): its dragging (inst.js bindZones) stays as it is ---------- */
const rgbOf = c => { const m = /^#?([0-9a-f]{6})$/i.exec(String(c).trim()); const n = m ? parseInt(m[1], 16) : 0x5ee0c0; return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const rgba = (c, a) => 'rgba(' + rgbOf(c).join(',') + ',' + a + ')';
function rr(g, x, y, w, hh, r) { r = Math.max(0, Math.min(r, w / 2, hh / 2)); g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + hh, r); g.arcTo(x + w, y + hh, x, y + hh, r); g.arcTo(x, y + hh, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function drawZonesPro() {
  const cv = this.zones; if (!cv) return; const g = this.fit(cv, () => { if (this.zones === cv) this.drawZones(); }), I = this.inst(), W = cv._w, H = cv._h, Q = this.Q;
  if (!I) return;
  const xv = v => 6 + v / 127 * (W - 12), top = 7, bot = H - 19, Ls = I.layers, nl = Ls.length, col = I.color || '#5ee0c0', acc = getComputedStyle(cv).getPropertyValue('--acc').trim() || col;
  g.clearRect(0, 0, W, H); g.fillStyle = Q.bg; g.fillRect(0, 0, W, H);
  // the grid: every 16
  for (let v = 0; v <= 128; v += 16) { g.fillStyle = Q.a(v % 64 ? 0.035 : 0.07); g.fillRect(Math.round(xv(Math.min(127, v))), top, 1, bot - top); }
  // the velocity: a wedge rising to the right
  const wedge = () => { g.beginPath(); g.moveTo(xv(0), bot); g.lineTo(xv(127), top + 2); g.lineTo(xv(127), bot); g.closePath(); };
  wedge(); g.fillStyle = Q.a(0.035); g.fill();
  Ls.forEach((L, k) => {
    const a = L.from, b = k + 1 < nl ? Ls[k + 1].from : 128, x0 = xv(a) + 1.5, x1 = xv(Math.min(127, b - (k + 1 < nl ? 0 : 0))) - 1.5, sel = k === this.S.layer, w = Math.max(2, x1 - x0);
    g.save(); rr(g, x0, top, w, bot - top, 6); g.clip();
    const gr = g.createLinearGradient(0, top, 0, bot); gr.addColorStop(0, rgba(col, sel ? 0.42 : 0.16)); gr.addColorStop(1, rgba(col, sel ? 0.1 : 0.04)); g.fillStyle = gr; g.fillRect(x0, top, w, bot - top);
    wedge(); const wg = g.createLinearGradient(0, top, 0, bot); wg.addColorStop(0, rgba(col, sel ? 0.75 : 0.3)); wg.addColorStop(1, rgba(col, sel ? 0.25 : 0.08)); g.fillStyle = wg; g.fill();
    if (sel) { g.fillStyle = 'rgba(255,255,255,.06)'; g.fillRect(x0, top, w, 1.5); }
    g.restore();
    rr(g, x0 + 0.5, top + 0.5, w - 1, bot - top - 1, 6); g.lineWidth = sel ? 1.6 : 1; g.strokeStyle = sel ? rgba(col, 0.95) : rgba(col, 0.32); if (sel) { g.shadowColor = rgba(col, 0.6); g.shadowBlur = 10; } g.stroke(); g.shadowBlur = 0; g.lineWidth = 1;
    // the zone's name and its range
    if (w > 34) {
      g.textBaseline = 'alphabetic'; g.textAlign = 'left';
      g.font = '700 ' + (sel ? 13 : 12) + 'px Outfit, "Zen Kaku Gothic New", system-ui'; g.fillStyle = sel ? '#fff' : Q.tx;
      const nm = L.name || 'Zone ' + (k + 1); let t = nm; while (t.length > 1 && g.measureText(t).width > w - 14) t = t.slice(0, -1); g.fillText(t === nm ? t : t + '…', x0 + 8, top + 18);
      if (w > 60 && bot - top > 44) { g.font = '600 10px ui-monospace, "JetBrains Mono", monospace'; g.fillStyle = sel ? rgba(col, 1) : Q.mu; g.fillText(a + '–' + (b - 1), x0 + 8, top + 32); }
    }
  });
  // the picked zone's velocity → volume
  const L = this.layer();
  if (L && L.velVol !== false) {
    const a = L.from, k = this.S.layer, b = k + 1 < nl ? Ls[k + 1].from : 128, y = v => bot - 3 - (bot - top - 8) * CS.velVol(v, L.curve || 1) / 15;
    const path = (v0, v1) => { g.beginPath(); for (let v = v0; v <= v1; v++) (v === v0 ? g.moveTo(xv(v), y(v)) : g.lineTo(xv(v), y(v))); };
    g.setLineDash([2, 3]); g.strokeStyle = Q.a(0.28); path(0, 127); g.stroke(); g.setLineDash([]);
    g.strokeStyle = '#fff'; g.lineWidth = 1.8; g.shadowColor = rgba(col, 0.9); g.shadowBlur = 6; path(a, Math.min(127, b - 1)); g.stroke(); g.shadowBlur = 0; g.lineWidth = 1;
  }
  // the splits: handles with their velocity
  for (let k = 1; k < nl; k++) {
    const x = xv(Ls[k].from); g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(x - 2.5, top - 2, 5, bot - top + 4); g.fillStyle = '#eef3f8'; g.fillRect(x - 1, top - 2, 2, bot - top + 4);
    rr(g, x - 4, (top + bot) / 2 - 9, 8, 18, 3); g.fillStyle = '#eef3f8'; g.fill(); g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(x - 1.5, (top + bot) / 2 - 4, 1, 8); g.fillRect(x + 0.5, (top + bot) / 2 - 4, 1, 8);
  }
  // an instrument being dragged over: where it would land
  if (this.dropV != null) {
    let k = 0; for (let i = 0; i < nl; i++) if (this.dropV >= Ls[i].from) k = i;
    const x0 = xv(Ls[k].from), x1 = xv(k + 1 < nl ? Ls[k + 1].from : 128), x = xv(this.dropV);
    g.strokeStyle = '#fff'; g.lineWidth = 2; g.setLineDash([4, 3]); rr(g, x0 + 2, top + 1, x1 - x0 - 4, bot - top - 2, 6); g.stroke(); g.setLineDash([]); g.lineWidth = 1;
    g.fillStyle = acc; g.fillRect(x - 1, top - 3, 2, bot - top + 6);
  }
  // the scale
  g.font = '600 10px ui-monospace, "JetBrains Mono", monospace'; g.textBaseline = 'alphabetic';
  const marks = [0, 32, 64, 96, 127].filter(v => !Ls.some((L2, k) => k > 0 && Math.abs(L2.from - v) < 10));
  for (const v of marks) { g.fillStyle = Q.mu; g.textAlign = v === 0 ? 'left' : v === 127 ? 'right' : 'center'; g.fillText(String(v), xv(v), H - 4); }
  for (let k = 1; k < nl; k++) { g.fillStyle = '#eef3f8'; g.textAlign = 'center'; g.fillText(String(Ls[k].from), xv(Ls[k].from), H - 4); }
  g.textAlign = 'left';
}
function install(V) { V.drawZones = drawZonesPro; V.drawCurve = function () { this.drawZones(); }; }
// [12-19 こあ「アーティキュレーションマップやマクロのデザイン性→右側にも移植」] the side panel draws its map the same way
// and heads its cards in English with their summary as the window does (the LED kept, no number: the side panel's cards)
if (window.StudioPanel) { window.StudioPanel.prototype.drawZones = drawZonesPro; window.StudioPanel.prototype.drawCurve = function () { this.drawZones(); }; }
function sideHeads(V, B) {
  const kind = (V.chan() || {}).kind;
  for (const hd of B.querySelectorAll(':scope > .mod > .mhd')) {
    const b = hd.querySelector(':scope > b'); if (!b || b.classList.contains('sdsh')) continue;
    const t = b.textContent;
    const [lab, sum] = sectionOf(V, t, hd.parentNode, kind);
    b.classList.add('sdsh'); b.title = t; b.textContent = lab; b.append(h('small', '', sum));
  }
  const EN = new Map([['m_vol', 'VOLUME'], ['m_arp', 'ARPEGGIO'], ['m_pit', 'PITCH'], ['m_duty', 'DUTY'], ['m_mode', 'MODE'], ['m_patch', 'PATCH'], ['m_bright', 'BRIGHTNESS'], ['m_wave', 'WAVE'], ['m_mix', 'MIX']].map(([k, e]) => [T(k), e]));
  EN.set(T('fm4Car'), 'CAR'); EN.set(T('fm4Mod'), 'MOD');   // (short: four operators side by side in the narrow panel)
  for (const e of B.querySelectorAll('.mtab > span, .op .opr')) { const x = EN.get(e.textContent); if (x) e.textContent = x; }
}

window.StudioInstPro = { dress, dressKnob, heads, install, sideHeads, fm4Times, opllTimes };
})();
