/* BIT8YTE — the master effects' checks (js/core/mfx.js): node lab/chipstudio/tools/mfxtest.js [--quick] [--js]
   (the chains are the WebAssembly ones, b8mfx.js, unless --js: the scripts')
   - the oversamplers: a sine back out equal to the input delayed (no loss in the passband), the stopband
   - the EQ, natural: every band's digital magnitude against its analog prototype, 20 Hz - 20 kHz, at 44.1 / 48 / 96 kHz
   - the EQ, linear phase: its impulse response symmetric, its magnitude the analog one, its latency
   - the compressor: transparent at ratio 1 (null against the delayed input), its static curve on steady tones
   - the limiter: nothing over the ceiling (true peak, 4× measured on its own) on loud noise, drums and bass; below the
     threshold it is transparent (null)
   - the chain: every insert bypassed = the input delayed by the latency; the loudness meter on the EBU test tones */
'use strict';
const path = require('path');
global.CS = {}; if (!process.argv.includes('--js')) { require(path.join(__dirname, '../js/core/b8mfx.js')); require(path.join(__dirname, '../js/core/wasm.js')); }
require(path.join(__dirname, '../js/core/mfx.js'));
const quick = process.argv.includes('--quick');
let bad = 0; const ok = (c, m) => { console.log((c ? '  ok   ' : '  FAIL ') + m); if (!c) bad++; };
const dB = x => 20 * Math.log10(Math.max(1e-30, x));
let seed = 12345; const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };

// ---- oversamplers
console.log('oversampling');
for (const Q of [2, 4, 8, 16, 32]) {
  const os = new CS.MFX_OS(Q), sr = 48000, N = 8192, f = 15000, x = new Float64Array(N), y = new Float64Array(N);
  for (let i = 0; i < N; i++) x[i] = 0.5 * Math.sin(2 * Math.PI * f * i / sr);
  for (let o = 0; o < N; o += 128) { const u = os.up(x.subarray(o, o + 128), 128); const v = new Float64Array(u.subarray(0, 128 * Q)); os.down(v, 128, y.subarray(o, o + 128)); }
  let e = 0, s = 0; const L = os.lat; for (let i = 2000; i < N; i++) { e += (y[i] - x[i - L]) ** 2; s += x[i - L] ** 2; }
  ok(Number.isInteger(L) && 10 * Math.log10(e / s) < -80, `×${Q}: latency ${L} samples, 15 kHz through: error ${(10 * Math.log10(e / s)).toFixed(1)} dB`);
}
{ // stopband: an up-sampled 15 kHz sine has nothing at its image (96k − 15k)
  const os = new CS.MFX_OS(2), N = 4096, x = new Float64Array(N); for (let i = 0; i < N; i++) x[i] = Math.sin(2 * Math.PI * 15000 * i / 48000);
  const u = os.up(x, N), re = new Float64Array(8192), im = new Float64Array(8192); for (let i = 0; i < 8192; i++) re[i] = u[i] * (0.5 - 0.5 * Math.cos(2 * Math.PI * i / 8192));
  CS.mfxFFT(re, im, false); const mag = k => Math.hypot(re[k], im[k]), sig = mag(Math.round(15000 / 96000 * 8192)), img = mag(Math.round(33000 / 96000 * 8192));
  ok(dB(img / sig) < -110, `×2 image rejection ${dB(img / sig).toFixed(1)} dB`);
}

// ---- EQ natural: digital vs analog
console.log('EQ natural (magnitude-matched)');
const freqs = []; for (let f = 20; f <= 20000; f *= 1.02) freqs.push(f);
const bandSet = [
  { t: 'pk', f: 1000, g: 6, q: 1 }, { t: 'pk', f: 12000, g: 4, q: 0.7 }, { t: 'pk', f: 16000, g: -6, q: 2 }, { t: 'pk', f: 40, g: 5, q: 0.5 }, { t: 'pk', f: 5000, g: -12, q: 8 },
  { t: 'ls', f: 100, g: 4, q: 0.71 }, { t: 'ls', f: 2000, g: -3, q: 0.5 }, { t: 'hs', f: 10000, g: 3, q: 0.71 }, { t: 'hs', f: 16000, g: 2.5, q: 0.71 }, { t: 'hs', f: 800, g: -4, q: 1.2 },
  { t: 'hp', f: 30, s: 24 }, { t: 'hp', f: 25, s: 48 }, { t: 'hp', f: 120, s: 18 }, { t: 'lp', f: 18000, s: 12 }, { t: 'lp', f: 15000, s: 36 }, { t: 'lp', f: 21000, s: 6 }, { t: 'hp', f: 1500, s: 6 },
].map(b => Object.assign({ on: true, g: 0, q: 0.71, s: 24, ch: 'st' }, b));
for (const sr of [88200, 96000, 192000]) {   // (the rates the natural EQ runs at: 2× at 44.1 / 48 kHz)
  let worst = 0, wb = '';
  for (const b of bandSet) {
    const C = CS.mfxBandCoefs(b, sr);
    for (const f of freqs) {
      if (f > sr * 0.45) continue;
      const a = 20 * Math.log10(CS.mfxBandMag(b, f)), d = CS.mfxCoefDb(C, f, sr);
      if (a < -30) continue;   // (deep in a cut's stopband the dB difference means nothing)
      const e = Math.abs(a - d) * (a > -12 ? 1 : 0.2); if (e > worst) { worst = e; wb = `${b.t} ${b.f} Hz ${b.g || ''} @${f.toFixed(0)} Hz: ${a.toFixed(2)} / ${d.toFixed(2)}`; }
    }
  }
  ok(worst < 0.25, `${sr} Hz: worst |digital − analog| ${worst.toFixed(3)} dB (above −12 dB; ×0.2 to −30 dB) (${wb})`);
}
{ // a bilinear bell at 16 kHz would be far off: the matched one is not
  const b = bandSet[2], C = CS.mfxBandCoefs(b, 44100), d = CS.mfxCoefDb(C, 16000, 44100), w = CS.mfxCoefDb(C, 19000, 44100), a = 20 * Math.log10(CS.mfxBandMag(b, 19000));
  ok(Math.abs(d - -6) < 0.05, `16 kHz bell −6 dB even at 1× 44.1 kHz: ${d.toFixed(3)} dB at its frequency`); void w; void a;
}
{ // stability: every pole inside
  let st = true; for (const sr of [44100, 48000, 88200, 96000, 192000]) for (const b of bandSet) for (const c of CS.mfxBandCoefs(b, sr)) { const a1 = c[3], a2 = c[4]; if (!(Math.abs(a2) < 1 && Math.abs(a1) < 1 + a2)) st = false; }
  ok(st, 'every section stable');
}
// the EQ run as a whole (gliding, M/S): an impulse through, its spectrum against the analog sum
function irSpectrum(chain, sr, N, side) {
  const L = new Float32Array(N), R = new Float32Array(N); L[0] = 1; R[0] = side === 's' ? -1 : 1;
  for (let o = 0; o < N; o += 128) chain.process(L.subarray(o, o + 128), R.subarray(o, o + 128), 128);
  const re = new Float64Array(N), im = new Float64Array(N); for (let i = 0; i < N; i++) re[i] = side === 's' ? (L[i] - R[i]) / 2 : side === 'm' ? (L[i] + R[i]) / 2 : L[i];
  CS.mfxFFT(re, im, false); return { re, im, L };
}
for (const ph of ['nat', 'lin']) {
  console.log('EQ ' + ph + ' (whole, M/S)');
  const sr = 48000, eq = CS.mfxNorm('eq', { ph, bands: [{ t: 'hp', on: true, f: 30, s: 24 }, { t: 'ls', on: true, f: 90, g: 2 }, { t: 'pk', on: true, f: 300, g: -3, q: 1.5, ch: 'm' }, { t: 'pk', on: true, f: 900, g: 0 }, { t: 'pk', on: true, f: 3000, g: 2, q: 0.8, ch: 's' }, { t: 'pk', on: false }, { t: 'hs', on: true, f: 12000, g: 3 }, { t: 'lp', on: true, f: 20000, s: 12 }] });
  const ch = new CS.MasterChain(sr, { eq, comp: null, lim: null }, { inline: true });
  const N = 65536;
  for (const side of ['m', 's']) {
    const { re, im } = irSpectrum(new CS.MasterChain(sr, { eq, comp: null, lim: null }, { inline: true }), sr, N, side);
    let worst = 0, at = 0;
    for (const f of freqs) { if (f < 40 && ph === 'lin') continue; const k = Math.round(f / sr * N), m = dB(Math.hypot(re[k], im[k])), a = CS.mfxEqDb(eq, k * sr / N, side); if (a < -30) continue; const e = Math.abs(m - a) * (a > -12 ? 1 : 0.2); if (e > worst) { worst = e; at = f; } }
    ok(worst < (ph === 'lin' ? 0.1 : 0.25), `${side} at 48 kHz: worst error ${worst.toFixed(3)} dB (at ${at.toFixed(0)} Hz)`);
  }
  if (ph === 'lin') {
    const { L } = irSpectrum(new CS.MasterChain(sr, { eq, comp: null, lim: null }, { inline: true }), sr, N, 'm');
    const c = ch.lat; let asym = 0, pk = 0, pi = 0; for (let i = 1; i < 6000; i++) asym = Math.max(asym, Math.abs(L[c + i] - L[c - i])); for (let i = 0; i < N; i++) if (Math.abs(L[i]) > pk) { pk = Math.abs(L[i]); pi = i; }
    ok(asym < 1e-6 && pi === c, `linear phase: peak at ${pi} (latency ${c}), asymmetry ${asym.toExponential(1)}`);
  }
}

// ---- compressor
console.log('compressor');
for (const q of [1, 2, 4]) {
  const sr = 48000, comp = CS.mfxNorm('comp', { q, p: [{ ratio: 1, thr: -30 }] }), ch = new CS.MasterChain(sr, { eq: null, comp, lim: null });
  const N = 24000, L = new Float32Array(N), R = new Float32Array(N), x = new Float32Array(N), y = new Float32Array(N);
  const ph = Array.from({ length: 60 }, () => rnd() * 6.3); for (let i = 0; i < N; i++) { let a = 0, b = 0; for (let k = 0; k < 60; k++) { const f = 30 * Math.pow(19000 / 30, k / 59); a += Math.sin(2 * Math.PI * f * i / sr + ph[k]); b += Math.cos(2 * Math.PI * f * 1.01 * i / sr + ph[k]); } L[i] = x[i] = a * 0.03; R[i] = y[i] = b * 0.02; }
  for (let o = 0; o < N; o += 128) ch.process(L.subarray(o, o + 128), R.subarray(o, o + 128), 128);
  let e = 0, s = 0; const D = ch.lat; for (let i = 3000; i < N; i++) { e += (L[i] - x[i - D]) ** 2 + (R[i] - y[i - D]) ** 2; s += x[i - D] ** 2 + y[i - D] ** 2; }
  ok(10 * Math.log10(e / s) < (q === 1 ? -200 : -85), `×${q} ratio 1:1 null against the input delayed ${D}: ${(10 * Math.log10(e / s)).toFixed(1)} dB (60 tones 30 Hz - 19 kHz)`);
}
{ // the static curve: a 1 kHz tone at a steady level, the output level after it settles
  const sr = 48000, rows = [];
  let worst = 0;
  for (const lvl of [-40, -24, -18, -12, -6]) {
    const P = { thr: -18, ratio: 4, knee: 0, att: 5, rel: 50, curve: 100 }, comp = CS.mfxNorm('comp', { q: 2, p: [P] }), ch = new CS.MasterChain(sr, { eq: null, comp, lim: null });
    const N = 48000, a = Math.pow(10, lvl / 20), L = new Float32Array(N), R = new Float32Array(N); for (let i = 0; i < N; i++) L[i] = R[i] = a * Math.sin(2 * Math.PI * 1000 * i / sr);
    for (let o = 0; o < N; o += 128) ch.process(L.subarray(o, o + 128), R.subarray(o, o + 128), 128);
    let pk = 0; for (let i = N - 4800; i < N; i++) pk = Math.max(pk, Math.abs(L[i]));
    const want = lvl > -18 ? -18 + (lvl + 18) / 4 : lvl, got = dB(pk); rows.push(`${lvl}→${got.toFixed(2)}`); worst = Math.max(worst, Math.abs(got - want));
  }
  ok(worst < 0.3, `4:1 at −18 dB (hard knee): ${rows.join(', ')} (worst ${worst.toFixed(2)} dB off the curve)`);
}

{ // the full compressor (look-ahead, link, the extended detector): transparent at 1:1, the same static curve, the upward lift, gain match
  const sr = 48000, tone = (lvl, N) => { const a = Math.pow(10, lvl / 20), L = new Float32Array(N), R = new Float32Array(N); for (let i = 0; i < N; i++) L[i] = R[i] = a * Math.sin(2 * Math.PI * 1000 * i / sr); return [L, R]; };
  const run = (o, L, R) => { const ch = new CS.MasterChain(sr, { eq: null, comp: CS.mfxNorm('comp', o), lim: null }); for (let k = 0; k < L.length; k += 128) ch.process(L.subarray(k, k + 128), R.subarray(k, k + 128), 128); return ch; };
  const pkEnd = (L, n) => { let m = 0; for (let i = L.length - n; i < L.length; i++) m = Math.max(m, Math.abs(L[i])); return dB(m); };
  { const N = 24000, L = new Float32Array(N), R = new Float32Array(N), x = new Float32Array(N), y = new Float32Array(N);
    for (let i = 0; i < N; i++) { L[i] = x[i] = 0.3 * Math.sin(i * 0.031) + 0.1 * (rnd() - 0.5); R[i] = y[i] = 0.2 * Math.cos(i * 0.017) + 0.1 * (rnd() - 0.5); }
    const o = { q: 1, look: 10, lnk: 60, p: [{ ratio: 1, thr: -30, rms: 50, hold: 5 }] }, ch = run(o, L, R), D = ch.lat;
    let e = 0, s = 0; for (let i = 3000; i < N; i++) { e += (L[i] - x[i - D]) ** 2 + (R[i] - y[i - D]) ** 2; s += x[i - D] ** 2 + y[i - D] ** 2; }
    ok(CS.mfxCompFull(CS.mfxNorm('comp', o), sr) && D === 480 && 10 * Math.log10(e / s) < -200, `full, look-ahead 10 ms, 1:1: latency ${D}, null ${(10 * Math.log10(e / s)).toFixed(1)} dB`); }
  { let worst = 0; const rows = [];
    for (const lvl of [-40, -18, -6]) { const [L, R] = tone(lvl, 48000); run({ q: 2, lnk: 99, p: [{ thr: -18, ratio: 4, knee: 0, att: 5, rel: 50, curve: 100 }] }, L, R);
      const want = lvl > -18 ? -18 + (lvl + 18) / 4 : lvl, got = pkEnd(L, 4800); rows.push(`${lvl}→${got.toFixed(2)}`); worst = Math.max(worst, Math.abs(got - want)); }
    ok(worst < 0.3, `full, 4:1 at −18 dB: ${rows.join(', ')} (worst ${worst.toFixed(2)} dB)`); }
  { const [L, R] = tone(-55, 96000); run({ q: 1, p: [{ ratio: 1, thr: 0, up: 12, uthr: -40, urat: 2, rel: 50 }] }, L, R); const got = pkEnd(L, 4800);
    ok(Math.abs(got - (-47.5)) < 0.6, `upward 2:1 under −40 dB: −55 → ${got.toFixed(2)} dB (curve −47.5)`); }
  { const [L, R] = tone(-6, 96000); run({ q: 1, gm: true, p: [{ thr: -30, ratio: 4, knee: 0, att: 5, rel: 50 }] }, L, R); const got = pkEnd(L, 4800);
    ok(Math.abs(got - (-6)) < 0.5, `gain match: −6 dB through 4:1 at −30 → ${got.toFixed(2)} dB`); }
}

// ---- limiter
console.log('limiter');
function tpOf(L, R, from) { const t = [new CS.MFX_TP(), new CS.MFX_TP()]; let m = 0; for (let i = from || 0; i < L.length; i++) { m = Math.max(m, t[0].run(L[i]), t[1].run(R[i])); } return m; }
// an independent true-peak measure: brute-force windowed sinc (±96 taps, Kaiser) at 32 points between samples near the loud ones,
// flat to 23.5 kHz at 48 kHz (what a DAC's reconstruction passes; right at the Nyquist frequency "between the samples" is not defined)
function tp16(L, from, cut) {
  cut = cut || 1; const H = 128, U = 32, I0 = x => { let s = 1, t = 1; for (let k = 1; k < 50; k++) { t *= (x / (2 * k)) ** 2; s += t; } return s; }, b = 12, nb = I0(b);
  const win = d => { const r = d / (H + 1); return Math.abs(r) >= 1 ? 0 : I0(b * Math.sqrt(1 - r * r)) / nb; };
  let m = 0;
  for (let n = from + H; n < L.length - H - 1; n++) {
    const a = Math.abs(L[n]); if (a > m) m = a;
    if (Math.max(a, Math.abs(L[n + 1])) < 0.6 * m && Math.max(a, Math.abs(L[n + 1])) < 0.5) continue;
    for (let u = 1; u < U; u++) { const t = u / U; let s = 0; for (let k = -H; k <= H + 1; k++) { const d = t - k; s += L[n + k] * cut * (Math.sin(Math.PI * d * cut) / (Math.PI * d * cut)) * win(d); } if (Math.abs(s) > m) m = Math.abs(s); }
  }
  return m;
}
const sigs = {
  noise: i => (rnd() * 2 - 1) * (0.6 + 0.4 * Math.sin(i / 3000)),
  drums: i => { const t = i % 12000, k = Math.exp(-t / 900) * Math.sin(2 * Math.PI * 55 * t / 48000 * (1 + 2 * Math.exp(-t / 300))), s = (i + 6000) % 24000 < 3000 ? (rnd() * 2 - 1) * Math.exp(-((i + 6000) % 24000) / 700) : 0; return 1.6 * k + 1.2 * s + 0.2 * Math.sin(i / 7); },
  bass: i => 0.9 * Math.sin(2 * Math.PI * 41 * i / 48000) + 0.6 * Math.sin(2 * Math.PI * 82.4 * i / 48000 + 1) + 0.3 * (rnd() * 2 - 1) * (i % 6000 < 200 ? 1 : 0),
  hf: i => 0.8 * Math.sin(2 * Math.PI * 11025.7 * i / 48000) * (1 + 0.5 * Math.sin(i / 500)),
};
const limCases = [
  { name: 'default', p: { gain: 6 } }, { name: 'loud', p: { gain: 14, rel: 80, auto: 100 } }, { name: 'sample peak', p: { gain: 10, tp: false } },
  { name: 'fast above', p: { gain: 10, fa: 150 } }, { name: 'clip 3 dB, clip above', p: { gain: 12, clip: 3, ca: 2000, os: 8 } }, { name: 'transients', p: { gain: 10, tBoost: 100, tFast: 100, tClip: 100, tThr: 3 } },
  { name: 'short look-ahead', p: { gain: 12, la: [0, 0, 0], lt: [0, 0, 0], bal: 100 } }, { name: '−0.3 ceiling, ×1', p: { gain: 9, out: -0.3, os: 1 } },
];
for (const c of limCases) for (const sn of quick ? ['drums'] : Object.keys(sigs)) {
  const sr = 48000, lim = CS.mfxNorm('lim', c.p), ch = new CS.MasterChain(sr, { eq: null, comp: null, lim });
  const N = quick ? 48000 : 96000, L = new Float32Array(N), R = new Float32Array(N), g = sigs[sn];
  for (let i = 0; i < N; i++) { const v = g(i); L[i] = v; R[i] = sn === 'noise' ? g(i) : v * 0.9; }
  for (let o = 0; o < N; o += 128) ch.process(L.subarray(o, o + 128), R.subarray(o, o + 128), 128);
  const C = Math.pow(10, lim.out / 20); let sp = 0; for (let i = 0; i < N; i++) sp = Math.max(sp, Math.abs(L[i]), Math.abs(R[i]));
  const tp = Math.max(tp16(L, ch.lat + 100), tp16(R, ch.lat + 100));
  const lim2 = lim.tp ? 0.05 : 2;
  ok(sp <= C * 1.000001 && dB(tp) - lim.out < lim2, `${c.name} · ${sn}: sample peak ${dB(sp).toFixed(2)} dB, true peak ${dB(tp).toFixed(2)} dBTP (ceiling ${lim.out})`);
}
{ // transparent below the threshold
  const sr = 48000, lim = CS.mfxNorm('lim', { gain: 0, out: -1 }), ch = new CS.MasterChain(sr, { eq: null, comp: null, lim });
  const N = 48000, L = new Float32Array(N), R = new Float32Array(N), x = new Float32Array(N); for (let i = 0; i < N; i++) L[i] = R[i] = x[i] = 0.3 * Math.sin(2 * Math.PI * 440 * i / sr) + 0.1 * Math.sin(2 * Math.PI * 7311 * i / sr) + 0.05 * Math.sin(2 * Math.PI * 17003 * i / sr);
  for (let o = 0; o < N; o += 128) ch.process(L.subarray(o, o + 128), R.subarray(o, o + 128), 128);
  let e = 0, s = 0; const D = ch.lat; for (let i = 3000; i < N; i++) { e += (L[i] - x[i - D]) ** 2; s += x[i - D] ** 2; }
  ok(10 * Math.log10(e / s) < -85, `under the threshold: null ${(10 * Math.log10(e / s)).toFixed(1)} dB (latency ${D} = ${(D / 48).toFixed(2)} ms)`);
}

// ---- the chain
console.log('chain');
{
  const sr = 44100, m = CS.mfxOf({ mfx: { eq: { on: false, bands: [{ t: 'hp', on: true, f: 200 }] }, comp: { on: false, p: [{ ratio: 10, thr: -40 }] }, lim: { on: false, gain: 12 } } });
  const ch = new CS.MasterChain(sr, m, { inline: true }), N = 44100, L = new Float32Array(N), R = new Float32Array(N), x = new Float32Array(N);
  for (let i = 0; i < N; i++) L[i] = R[i] = x[i] = 0.5 * Math.sin(2 * Math.PI * 100 * i / sr);
  for (let o = 0; o < N; o += 128) ch.process(L.subarray(o, o + 128), R.subarray(o, o + 128), 128);
  let e = 0; const D = ch.lat; for (let i = D; i < N; i++) e = Math.max(e, Math.abs(L[i] - x[i - D]));
  ok(e < 1e-6, `all bypassed: the input delayed ${D} exactly (max diff ${e.toExponential(1)})`);
}
{ // EBU Tech 3341: a 1 kHz stereo sine at −23 dBFS reads −23 LUFS (±0.1)
  for (const sr of [44100, 48000, 96000]) {
    const Ld = new CS.MFX_Loud(sr), N = sr * 20, a = Math.pow(10, -23 / 20), L = new Float64Array(N); for (let i = 0; i < N; i++) L[i] = a * Math.sin(2 * Math.PI * 1000 * i / sr);
    Ld.run(L, L, N); const m = Ld.meters();
    ok(Math.abs(m.i + 23) < 0.1 && Math.abs(m.s + 23) < 0.1, `${sr} Hz: −23 dBFS 1 kHz → I ${m.i.toFixed(2)} S ${m.s.toFixed(2)} M ${m.m.toFixed(2)} LUFS, TP ${m.tp.toFixed(2)}`);
  }
}
{ // speed: the full chain at 48 kHz, one second of sound
  const sr = 48000, m = CS.mfxOf({ mfx: { eq: { bands: [{ t: 'pk', on: true, f: 1000, g: 2 }, { t: 'hs', on: true, f: 9000, g: 2 }] }, comp: { q: 4 }, lim: { gain: 6, os: 4 } } });
  for (const ph of ['nat', 'lin']) {
    m.eq.ph = ph; const ch = new CS.MasterChain(sr, m, { inline: true }), L = new Float32Array(128), R = new Float32Array(128);
    const t0 = process.hrtime.bigint(); for (let k = 0; k < sr / 128; k++) { for (let i = 0; i < 128; i++) { L[i] = Math.sin(k * 128 + i); R[i] = L[i]; } ch.process(L, R, 128); }
    const ms = Number(process.hrtime.bigint() - t0) / 1e6; console.log(`  info EQ ${ph} + comp ×4 + limiter ×4: ${ms.toFixed(0)} ms for 1 s (${(ms / 10).toFixed(1)} % of a core), latency ${ch.lat} samples`);
  }
}
console.log(bad ? `${bad} FAILED` : 'all ok'); process.exit(bad ? 1 : 0);
