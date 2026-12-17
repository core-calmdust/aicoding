/* BIT8YTE — the MASTER row's lines on the inserts' knobs (song.mfxAuto, CS.mfxAutoRun): node lab/chipstudio/tools/mfxautotest.js
   - a flat line at the knob's own value = no line (same samples)
   - the limiter's GAIN line 0 → +12 dB: the second half louder than with no line, the first half the same
   - a line at a travel u plays as the knob turned there (the line = the settings changed by hand)
   - a linear-phase EQ's lines are not applied; clean keeps only known keys, u in 0 … 100 */
'use strict';
const L = require('./load.js'); const CS = L.load();
let bad = 0; const ok = (c, m) => { console.log((c ? '  ok   ' : '  FAIL ') + m); if (!c) bad++; };
const SECS = 4;
function render(p) { const s = p.songs[0], C = CS.compile(p, s), r = new CS.Renderer(48000, 1024); r.setProject(p); r.setStage(CS.HW[CS.hwOf(p)].stages[0]); r.setFx(p); return r.stereo ? r.renderSong2(C, SECS) : [r.renderSong(C, SECS)]; }
const diff = (a, b, i0, i1) => { let e = 0; for (let k = 0; k < a.length; k++) for (let i = i0 || 0; i < (i1 || a[k].length); i++) e = Math.max(e, Math.abs(a[k][i] - b[k][i])); return e; };
const rms = (a, i0, i1) => { let s = 0, n = 0; for (const x of a) for (let i = i0; i < i1; i++) { s += x[i] * x[i]; n++; } return Math.sqrt(s / n); };
for (const hw of ['fc', 'md', 'multi']) {
  const D = (CS.DEMOS[hw] || [])[0]; const p = CS.normalize(JSON.parse(JSON.stringify(D.make()))); const s = p.songs[0];
  p.mfx = { comp: { p: [{ thr: -24, ratio: 3 }] }, lim: { gain: 0, out: -1 } }; const base = render(p);
  const d = CS.mfxPar('mfx.lim.gain'), dt = CS.mfxPar('mfx.comp.p0.thr');
  s.mfxAuto = { 'p:mfx.lim.gain': [[0, d.to(0)], [s.len, d.to(0)]], 'p:mfx.comp.p0.thr': [[0, dt.to(-24)]] }; CS.mfxAutoClean(s);
  ok(diff(base, render(p)) < 1e-6, `${hw}: flat lines at the knobs' values = no lines`);
  const n = base[0].length, half = n >> 1;
  // a ramp starting late: 0 dB until the tick that is 2 s in, then +12 dB
  const r = new CS.Renderer(48000, 1024); r.setProject(p); const C = CS.compile(p, s); r.seq.load(C); r.seq.start(0); let tk = 0; const B = 1024; for (let i = 0; i < 2 * 48000; i += B) { r.render(new Float32Array(B), B, 0, new Float32Array(B)); } tk = r.seq.tick;
  s.mfxAuto = { 'p:mfx.lim.gain': [[0, d.to(0)], [tk, d.to(0)], [tk + 1, d.to(12)]] };
  const up = render(p), q = Math.round(n * 0.45);
  ok(diff(base, up, 0, q) < 1e-6, `${hw}: before the line moves: the same samples`);
  ok(rms(up, half + 4800, n) > rms(base, half + 4800, n) * 1.4, `${hw}: GAIN line at +12 dB: louder (rms ×${(rms(up, half + 4800, n) / rms(base, half + 4800, n)).toFixed(2)})`);
  // the line held at +6 dB from the start = the knob set to +6
  s.mfxAuto = { 'p:mfx.lim.gain': [[0, d.to(6)]] }; const byLine = render(p); delete s.mfxAuto;
  p.mfx.lim.gain = 6; const byKnob = render(p); p.mfx.lim.gain = 0;
  ok(diff(byLine, byKnob) < 1e-6, `${hw}: a line at +6 dB = the knob at +6 dB (max diff ${diff(byLine, byKnob).toExponential(1)})`);
}
{
  const D = CS.DEMOS.fc[0], p = CS.normalize(JSON.parse(JSON.stringify(D.make()))), s = p.songs[0];
  p.mfx = { eq: { ph: 'lin', bands: [{ t: 'pk', on: true, f: 1000, g: 0 }] } }; const a = render(p);
  s.mfxAuto = { 'p:mfx.eq.b0.g': [[0, CS.mfxPar('mfx.eq.b0.g').to(12)]] }; ok(diff(a, render(p)) < 1e-6, 'linear-phase EQ: its lines are not applied');
  s.mfxAuto = { 'p:mfx.lim.junk': [[0, 5]], 'p:mfx.lim.gain': [[3.6, 120], [-4, -3], ['x', 1]], vol: [[0, 1]] }; CS.mfxAutoClean(s);
  ok(JSON.stringify(s.mfxAuto) === JSON.stringify({ 'p:mfx.lim.gain': [[0, 0], [4, 100]] }), 'clean: known keys, whole ticks, 0 … 100 → ' + JSON.stringify(s.mfxAuto));
  ok(CS.autoFits('p:mfx.lim.gain', '@master') && !CS.autoFits('p:mfx.lim.gain', CS.channels(p)[0].id) && !CS.autoFits('p:mfx.lim.gain', '@2A03'), 'only the MASTER row takes the inserts\' lines');
  ok(CS.autoPts(s, '@master', 'p:mfx.lim.gain').length === 2 && CS.autoR('p:mfx.lim.gain', '@master').hi === 100, 'autoPts / autoR on the MASTER row');
}
console.log(bad ? `${bad} FAILED` : 'all ok'); process.exit(bad ? 1 : 0);
