/* BIT8YTE — the master inserts in the renderer (Renderer.setFx / prime, CS.fxOut; the exports use them):
   node lab/chipstudio/tools/mfxrendtest.js
   - every insert there but bypassed: the export is the same samples as with none (the chain's delay is primed away)
   - the limiter on, pushed: no sample over the ceiling; the master fader after it
   - normalize keeps only the inserted ones, complete */
'use strict';
const L = require('./load.js'); const CS = L.load();
let bad = 0; const ok = (c, m) => { console.log((c ? '  ok   ' : '  FAIL ') + m); if (!c) bad++; };
const SECS = 6;
function render(p, fx) {
  const d = CS.wav.span; const s = p.songs[0], C = CS.compile(p, s), r = new CS.Renderer(48000, 1024); r.setProject(p); r.setStage(CS.HW[CS.hwOf(p)].stages[0]);
  if (fx) r.setFx(p);
  return r.stereo ? r.renderSong2(C, SECS) : [r.renderSong(C, SECS)];
}
for (const hw of ['fc', 'sfc', 'md', 'multi']) {
  const D = (CS.DEMOS[hw] || [])[0]; if (!D) { ok(false, hw + ': no demo'); continue; }
  const p = CS.normalize(JSON.parse(JSON.stringify(D.make())));
  const a = render(p, false);
  p.mfx = { eq: { on: false, ph: 'lin', bands: [{ t: 'hs', on: true, f: 8000, g: 6 }] }, comp: { on: false, p: [{ thr: -40, ratio: 8 }] }, lim: { on: false, gain: 12 } };
  const b = render(p, true); let e = 0;
  for (let k = 0; k < a.length; k++) for (let i = 0; i < a[k].length; i++) e = Math.max(e, Math.abs(a[k][i] - b[k][i]));
  ok(e < 2e-6, `${hw} ${D.name || D.id}: all bypassed = no inserts (max diff ${e.toExponential(1)})`);
  p.mfx = { lim: { gain: 18, out: -1 } }; p.master = 100;
  const c = render(p, true); let pk = 0; for (const x of c) for (let i = 0; i < x.length; i++) pk = Math.max(pk, Math.abs(x[i]));
  ok(20 * Math.log10(pk) <= -1 + 1e-3, `${hw}: limiter +18 dB → sample peak ${(20 * Math.log10(pk)).toFixed(3)} dBFS (ceiling −1)`);
  p.master = 50; const h = render(p, true); let ph = 0; for (const x of h) for (let i = 0; i < x.length; i++) ph = Math.max(ph, Math.abs(x[i]));
  ok(Math.abs(ph / pk - 0.5) < 1e-6, `${hw}: master 50 % after the limiter: peak ×${(ph / pk).toFixed(6)}`);
}
{
  const p = CS.normalize({ hw: 'fc', mfx: { comp: { p: [{ thr: -30 }] }, eq: null, junk: 1 } });
  ok(p.mfx && !p.mfx.eq && !p.mfx.junk && p.mfx.comp.p[0].thr === -30 && p.mfx.comp.p[1].ratio === 2, 'normalize: only the inserted, complete');
  const q = CS.normalize({ hw: 'fc', mfx: {} }); ok(!('mfx' in q), 'normalize: none inserted → no mfx');
}
console.log(bad ? `${bad} FAILED` : 'all ok'); process.exit(bad ? 1 : 0);
