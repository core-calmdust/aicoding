// BIT8YTE test: the sound engine in WebAssembly (native/src → js/core/b8core.js, js/core/wasm.js) against the scripts'
// chips: every demo of every hardware rendered both ways, both sides, sample for sample; then the same with channels
// muted, the bus faders moved, the declick off, another output stage and the master. Prints each one's speed.
//   node lab/chipstudio/tools/wasmtest.js [--secs N] [--only hw]   (N: seconds of each song, all when left out)
const L = require('./load.js'); const CS = L.load();
const arg = k => (process.argv.includes(k) ? process.argv[process.argv.indexOf(k) + 1] : null);
const SECS = arg('--secs') ? +arg('--secs') : 0, ONLY = arg('--only');
let fail = 0; const ok = (c, m) => { console.log((c ? 'ok  ' : 'FAIL') + ' ' + m); if (!c) fail++; };
if (!CS.W) { console.log('FAIL the engine did not load'); process.exit(1); }
const SR = 44100;
function render(p, s, wasm, tweak) {
  CS.noWasm = !wasm;
  const C = CS.compile(p, s), r = new CS.Renderer(SR, 1024); r.setProject(p); r.setStage(CS.HW[CS.hwOf(p)].stages[0]);
  if (tweak) tweak(r, C, p);
  const span = SECS || CS.wav.span(C) / CS.FPS, t0 = process.hrtime.bigint();
  const out = r.renderSong2(C, span), ms = Number(process.hrtime.bigint() - t0) / 1e6;
  if (r.free) r.free(); CS.noWasm = false;
  return { out, ms, span, peak: r.peak.slice() };
}
function cmp(a, b) {
  let n = 0, mx = 0, first = -1;
  for (let k = 0; k < 2; k++) for (let i = 0; i < a[k].length; i++) { const d = Math.abs(a[k][i] - b[k][i]); if (d > 0) { n++; if (first < 0) first = i; } if (d > mx) mx = d; }
  return { n, mx, first };
}
let tJ = 0, tW = 0;
const songs = [];
for (const hw of CS.HW_PICK) { if (ONLY && hw !== ONLY) continue; for (const d of CS.DEMOS[hw] || []) songs.push([hw, d]); }
for (const [hw, d] of songs) {
  const p = CS.normalize(JSON.parse(JSON.stringify(d.make()))), s = p.songs[0];
  const J = render(p, s, false), W = render(p, s, true), c = cmp(J.out, W.out);
  tJ += J.ms; tW += W.ms;
  const same = c.n === 0 && J.peak[0] === W.peak[0] && J.peak[1] === W.peak[1];
  ok(same, hw + '/' + d.id + ': ' + J.span.toFixed(1) + ' s, ' + (same ? 'the same samples' : c.n + ' samples differ (max ' + c.mx.toExponential(2) + ', first at ' + (c.first / SR).toFixed(3) + ' s; peaks ' + J.peak.map(x => x.toFixed(4)) + ' / ' + W.peak.map(x => x.toFixed(4)) + ')') +
    ' — script ' + J.ms.toFixed(0) + ' ms, wasm ' + W.ms.toFixed(0) + ' ms (×' + (J.ms / W.ms).toFixed(1) + ')');
}
// the controls: one song a hardware, each changed
const tweaks = {
  mute: (r, C, p) => { const ids = CS.channels(p).map(c => c.id); r.setMute(new Set(ids.filter((_, i) => i % 2))); },
  bus: (r, C) => { const B = {}; for (const k of Object.keys(C.bus || {}).concat(['2A03', 'VRC6', 'DMG', 'HuC6280', 'PSG', 'SCC', 'OPLL', 'YM2612', 'SN76489', 'YM2203', 'YM2608', 'YM2610', 'YM2151', 'PCM8', 'SID', 'S-DSP', 'Paula', 'AY8910', 'K005289', 'SPU'])) B[k] = 0.37; C.bus = B; },
  declick: r => r.setDeclick(false),
  flat: r => r.setStage('flat'),
  master: r => { r.master = 1.7; },
};
const seen = new Set();
for (const [hw, d] of songs) {
  if (seen.has(hw)) continue; seen.add(hw);
  const p = CS.normalize(JSON.parse(JSON.stringify(d.make()))), s = p.songs[0];
  for (const k in tweaks) {
    const J = render(p, s, false, tweaks[k]), W = render(p, s, true, tweaks[k]), c = cmp(J.out, W.out);
    ok(c.n === 0, hw + '/' + d.id + ' ' + k + ': ' + (c.n === 0 ? 'the same samples' : c.n + ' differ (max ' + c.mx.toExponential(2) + ')'));
  }
}
console.log('script ' + (tJ / 1000).toFixed(1) + ' s, wasm ' + (tW / 1000).toFixed(1) + ' s: ×' + (tJ / tW).toFixed(2));
console.log(fail ? fail + ' FAILED' : 'all ok'); process.exit(fail ? 1 : 0);
