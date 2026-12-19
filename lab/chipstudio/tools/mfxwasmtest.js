/* BIT8YTE — the master's inserts in WebAssembly (native/src/mfx.c, mfx.js WChain) against the scripts' (MasterChain
   with opt.js): node lab/chipstudio/tools/mfxwasmtest.js [--secs N] [--only text]
   Each case runs both on the same signal (music-like: tones, noise bursts, hard transients, silences), changes the
   settings on the way (gliding EQ bands, bypasses, a new linear-phase kernel, the limiter's look-ahead, reset), and
   wants the same samples, the same taps and the same meters, to the bit. Prints each one's speed. */
'use strict';
const path = require('path'), D = path.join(__dirname, '../js/core/');
global.CS = {}; require(D + 'b8mfx.js'); require(D + 'wasm.js'); require(D + 'mfx.js');
const CS = global.CS;
const arg = k => (process.argv.includes(k) ? process.argv[process.argv.indexOf(k) + 1] : null);
const SECS = +(arg('--secs') || 4), ONLY = arg('--only');
let fail = 0; const ok = (c, m) => { console.log((c ? 'ok  ' : 'FAIL') + ' ' + m); if (!c) fail++; };
if (!CS.WM) { console.log('FAIL the engine did not load'); process.exit(1); }
const N = (k, p) => CS.mfxNorm(k, p);
// the signal: block b (n samples) of a deterministic piece, both sides
function sig(sr) {
  let s = 12345, ph = 0, ph2 = 0, env = 0, t = 0;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647 - 0.5;
  return (L, R, n) => {
    for (let i = 0; i < n; i++, t++) {
      const sec = t / sr, bar = Math.floor(sec * 2) % 8;
      if (t % Math.round(sr / 4) === 0) env = 1; env *= 0.9995;
      ph += 2 * Math.PI * (55 * (1 + (bar & 3))) / sr; ph2 += 2 * Math.PI * 1760 / sr;
      let a = 0.6 * Math.sin(ph) + 0.25 * Math.sin(ph2) * (bar & 1) + env * rnd() * (bar < 6 ? 1.6 : 0), b = 0.55 * Math.sin(ph * 1.003) + 0.3 * rnd() * env;
      if (bar === 7 && sec % 0.5 > 0.25) a = b = 0;   // (silence)
      if (t % 9973 === 0) { a = 1.9; b = -1.7; }   // (a hard spike)
      L[i] = a; R[i] = b;
    }
  };
}
const same = (a, b) => { if (a.length !== b.length) return false; for (let i = 0; i < a.length; i++) if (!(a[i] === b[i] || (a[i] !== a[i] && b[i] !== b[i]))) return false; return true; };
function meq(a, b, p) {
  if (typeof a === 'number') return a === b || (a !== a && b !== b) ? null : p + ' ' + a + ' / ' + b;
  if (Array.isArray(a)) { for (let i = 0; i < a.length; i++) { const r = meq(a[i], b[i], p + '[' + i + ']'); if (r) return r; } return null; }
  if (a && typeof a === 'object') { for (const k of Object.keys(a)) { if (!(k in b)) return p + '.' + k + ' missing'; const r = meq(a[k], b[k], p + '.' + k); if (r) return r; } return null; }
  return a === b ? null : p;
}
/* one case: m the inserts; ev(b) changes at block b (returns new settings, or 'reset', or 'kernel'); blk the block size */
function run(name, sr, m, ev, o) {
  if (ONLY && !name.includes(ONLY)) return null;
  o = o || {}; const blk = o.blk || 128, mono = !!o.mono, nb = Math.ceil(SECS * sr / blk);
  const res = [];
  for (const w of [false, true]) {
    const ch = new CS.MasterChain(sr, m, { inline: true, js: !w }); if (w !== !!ch.wasm) { ok(false, name + ': the wrong chain'); return; }
    ch.taps = [new Float32Array(blk), new Float32Array(blk)];
    const g = sig(sr), L = new Float32Array(blk), R = new Float32Array(blk), out = [], taps = [], mets = []; let ms = 0, cur = m;
    for (let b = 0; b < nb; b++) {
      const e = ev && ev(b, cur);
      if (e === 'reset') ch.reset(); else if (e === 'loud') ch.resetLoud(); else if (e) { cur = e; ch.set(e); }
      g(L, R, blk); const t0 = process.hrtime.bigint();
      ch.process(L, mono ? null : R, blk, ch.taps); ms += Number(process.hrtime.bigint() - t0) / 1e6;
      out.push(L.slice()); if (!mono) out.push(R.slice()); taps.push(ch.taps[0].slice(), ch.taps[1].slice());
      if (b % 50 === 49) mets.push(ch.meters());
    }
    if (ch.free) ch.free();
    res.push({ out, taps, mets, ms });
  }
  const [J, W] = res; let bad = -1;
  for (let i = 0; i < J.out.length; i++) if (!same(J.out[i], W.out[i])) { bad = i; break; }
  let tb = -1; for (let i = 0; i < J.taps.length; i++) if (!same(J.taps[i], W.taps[i])) { tb = i; break; }
  const mb = meq(J.mets, W.mets, 'meters');
  let peak = 0; for (const x of J.out) for (const v of x) peak = Math.max(peak, Math.abs(v));
  ok(bad < 0 && tb < 0 && !mb, name + ': ' + (bad < 0 && tb < 0 && !mb ? 'the same samples, taps and meters' : bad >= 0 ? 'samples differ from block ' + (mono ? bad : bad >> 1) : tb >= 0 ? 'taps differ from block ' + (tb >> 1) : mb) +
    ' (peak ' + peak.toFixed(3) + ') — script ' + (J.ms / SECS).toFixed(1) + ' ms/s, wasm ' + (W.ms / SECS).toFixed(1) + ' ms/s (×' + (J.ms / W.ms).toFixed(1) + ')');
  return { J: J.ms, W: W.ms };
}
const EQ = { bands: [{ t: 'hp', on: true, f: 35, s: 24 }, { t: 'ls', on: true, f: 110, g: 3 }, { t: 'pk', on: true, f: 900, g: -4, q: 2 }, { t: 'pk', on: true, f: 3200, g: 2.5, ch: 's' }, { t: 'hs', on: true, f: 12000, g: 2, ch: 'm' }, { t: 'lp', on: true, f: 19000, s: 48 }] };
const all = { eq: N('eq', EQ), comp: N('comp', { p: [{ thr: -24, ratio: 4, att: 5, rel: 120 }] }), lim: N('lim', { gain: 8 }) };
let tJ = 0, tW = 0; const sum = r => { if (r) { tJ += r.J; tW += r.W; } };
for (const sr of [44100, 48000, 96000]) sum(run('all three, ' + sr, sr, all));
sum(run('EQ natural, gliding bands and gain', 48000, { eq: N('eq', EQ), comp: null, lim: null }, (b, c) => {
  if (b % 60 !== 30) return null; const e = JSON.parse(JSON.stringify(c.eq)), k = (b / 60) | 0;
  e.bands[2].f = [900, 2400, 300, 5000][k % 4]; e.bands[2].g = [-4, 6, -12, 3][k % 4]; e.bands[1].q = [0.71, 2, 0.4][k % 3]; e.out = [0, -3, 2][k % 3];
  if (k === 2) { e.bands[5].s = 12; e.bands[0].on = false; } if (k === 3) { e.bands[3].ch = 'st'; e.bands[6].on = true; e.bands[6].t = 'pk'; }
  if (k === 4) e.bands[2].t = 'ls';
  return { eq: N('eq', e), comp: null, lim: null };
}));
sum(run('EQ linear phase, a new kernel (crossfade)', 48000, { eq: N('eq', Object.assign({ ph: 'lin' }, EQ)), comp: null, lim: null }, (b, c) => {
  if (b !== 200 && b !== 205) return null; const e = JSON.parse(JSON.stringify(c.eq)); e.bands[2].g = b === 200 ? 9 : -9; e.bands[3].ch = 'st'; return { eq: N('eq', e), comp: null, lim: null };
}));
sum(run('EQ linear phase, mid / side, 44.1 kHz', 44100, { eq: N('eq', Object.assign({ ph: 'lin' }, EQ)), comp: null, lim: null }));
for (const [mode, link] of [['st', true], ['lr', false], ['ms', false], ['lr', true]])
  for (const q of [1, 2, 4])
    sum(run('comp ' + mode + (link ? ' linked' : '') + ' ×' + q, 48000, { eq: null, lim: null, comp: N('comp', { mode, link, q, p: [{ thr: -26, ratio: 6, att: 1, rel: 80, knee: 3, hpf: 80, emT: 'emph', relax: 40, grl: 8, curve: 20, hygge: true, mix: 80, auto: true }, { thr: -20, ratio: 3, att: 30, rel: 600, emT: 'lp', emF: 4000, solo: mode === 'ms' }] }) }));
sum(run('comp: side chain listen, dip, settings moving', 44100, { eq: null, lim: null, comp: N('comp', { scl: true, p: [{ emT: 'dip', emG: 9 }] }) }, (b, c) => b % 70 === 35 ? { eq: null, lim: null, comp: N('comp', { scl: b > 200, mode: 'lr', link: b < 300, p: [{ thr: -30 + b / 20, ratio: 2 + b / 100, hpf: b % 2 ? 0 : 120, emT: ['off', 'emph', 'dip', 'lp'][b % 4] }, { thr: -12, hygge: true }] }) } : null));
// [12-20] the full compressor: every part of it, each mode, and the settings moving
const FULL = { rms: 40, hold: 15, e2: 60, e2t: 900, e2s: 5, ldA: 0.5, ldR: 2, qtA: 1.5, qtR: 0.7, ldX: 4, mem: 60, tov: 70, tpk: 4, mb: true, x1: 150, x2: 4000, bw: [80, 120, 60], br: [50, 20, 0], bx: [0.5, 1, 3],
  up: 4, uthr: -42, urat: 2, athr: true, chr: 'tube', drv: 70, pre: true, sce: [{ on: true, t: 'ls', f: 90, g: 4, q: 0.8 }, { on: true, t: 'pk', f: 900, g: -5, q: 2 }, { on: false }, { on: true, t: 'hs', f: 8000, g: 3, q: 0.7 }] };
for (const [mode, link, lnk] of [['st', true, 100], ['st', true, 55], ['lr', false, 30], ['ms', false, 0], ['lr', true, 100]])
  for (const q of [1, 4, 8])
    sum(run('comp full ' + mode + ' link ' + lnk + ' ×' + q, 48000, { eq: null, lim: null, comp: N('comp', { mode, link, q, lnk, lmax: mode === 'lr' ? 4 : 0, look: q === 4 ? 3 : 0, gm: q === 8, p: [Object.assign({ thr: -28, ratio: 5, att: 3, rel: 120, knee: 4, hpf: 60, emT: 'dip', mix: 85 }, FULL), Object.assign({ thr: -22, ratio: 2, att: 20, rel: 300 }, FULL, { chr: 'bright', mb: false, rms: 80, tov: -60 })] }) }));
for (const chr of ['hygge', 'diode', 'bright'])
  sum(run('comp full: character ' + chr + ', after', 44100, { eq: null, lim: null, comp: N('comp', { p: [{ thr: -20, ratio: 3, chr, drv: 90 }] }) }));
sum(run('comp full: look-ahead 12 ms, listen, settings moving', 48000, { eq: null, lim: null, comp: N('comp', { look: 12, p: [FULL] }) }, (b, c) => b % 50 === 25 ? { eq: null, lim: null, comp: N('comp', { look: 12, scl: b % 200 === 25, lnk: (b * 7) % 100, p: [Object.assign({}, FULL, { thr: -30 + (b % 20), chr: ['off', 'tube', 'diode'][b % 3], mb: b % 100 < 50, tov: (b % 3 - 1) * 50 })] }) } : null));
for (const os of [1, 2, 4, 8, 16, 32]) sum(run('limiter ×' + os, 48000, { eq: null, comp: null, lim: N('lim', { os, gain: 12, clip: 2, tClip: 50, tFast: 40, tBoost: 30 }) }));
// [12-19] the full limiter (Uni-L's link and release): unlinked, part-linked with the lows unlinked, the release shaped, the transients' detector, the listen; Fast Above and sample peak
sum(run('limiter full: unlinked', 48000, { eq: null, comp: null, lim: N('lim', { gain: 10, lkT: 0, lkR: 0, clip: 1, tClip: 30 }) }));
sum(run('limiter full: link 30/70, lows unlinked, Fast Above, sample peak', 44100, { eq: null, comp: null, lim: N('lim', { gain: 9, lkT: 30, lkR: 70, llo: false, fa: 150, tp: false }) }));
sum(run('limiter full: release curve and hold, transients softened and filtered', 48000, { eq: null, comp: null, lim: N('lim', { gain: 8, rCv: 20, rHold: 40, tSoft: 60, tHp: 400, tDur: 25, tBoost: 40, tFast: 50 }) }));
sum(run('limiter full: transient listen, settings moving', 48000, { eq: null, comp: null, lim: N('lim', { gain: 8, tLsn: true, lkT: 50 }) }, (b, c) => b % 40 === 20 ? { eq: null, comp: null, lim: N('lim', { gain: 6 + (b % 5), tLsn: b % 3 === 0, lkT: b % 100, lkR: (b * 7) % 100, llo: b % 2 === 0, rCv: b % 100, rHold: b % 60, tSoft: b % 50, tHp: b % 4 ? 0 : 200, rel: 50 + b }) } : null));
sum(run('limiter: Fast Above, Clip Above, no true peak, delta', 44100, { eq: null, comp: null, lim: N('lim', { gain: 10, fa: 180, ca: 3000, clip: 3, tp: false, delta: true }) }));
sum(run('limiter: gain match, settings moving (look-ahead, bands)', 48000, { eq: null, comp: null, lim: N('lim', { gain: 6, gm: true }) }, (b, c) => b % 40 === 20 ? { eq: null, comp: null, lim: N('lim', { gain: 4 + (b % 7), gm: true, la: [2 + b % 5, 1, 0.5], lt: [1, 0.2 + (b % 3) / 10, 0.15], x1: 150 + b % 300, fa: b % 3 ? 0 : 150, ca: b % 2 ? 0 : 5000, rel: 50 + b, auto: b % 100, out: -0.3 - (b % 4) }) } : null));
sum(run('all three, bypasses and reset', 48000, all, (b, c) => {
  if (b === 400) return 'reset'; if (b === 500) return 'loud';
  if (b % 80 !== 40) return null; const k = (b / 80) | 0, x = JSON.parse(JSON.stringify(c));
  x.eq.on = k % 2 === 0; x.comp.on = k % 3 !== 1; x.lim.on = k !== 3; return x;
}));
sum(run('all three, mono, 1024-sample blocks', 44100, all, null, { mono: true, blk: 1024 }));
sum(run('all three, 37-sample blocks', 48000, all, null, { blk: 37 }));
console.log('all: script ' + tJ.toFixed(0) + ' ms, wasm ' + tW.toFixed(0) + ' ms (×' + (tJ / tW).toFixed(2) + ')');
console.log(fail ? fail + ' FAILED' : 'all ok'); process.exit(fail ? 1 : 0);
