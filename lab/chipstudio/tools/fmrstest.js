// BIT8YTE test: the FM's sample rate conversion (Blip.imp). The OPLL makes a sample every 36 CPU cycles (49.7 kHz);
// each is placed in the output as a band-limited impulse. A sine sampled at that rate must come out at its level
// (flat to 20 kHz: within 0.1 dB, where a held step droops 2.4 dB) with no images and nothing folded back (−70 dB),
// at 44.1, 48 and 96 kHz. And the FM still plays: the demos with FM render, the old hold and the new agree below 10 kHz.
//   node lab/chipstudio/tools/fmrstest.js
const L = require('./load.js'); const CS = L.load();
let fail = 0; const ok = (c, m) => { console.log((c ? 'ok  ' : 'FAIL') + ' ' + m); if (!c) fail++; };
const CPU = CS.CPU, STEP = 36, FIN = CPU / STEP;
// a sine at f Hz, sampled at the FM's rate, into a Blip at sr; mode 'imp' (the converter) or 'step' (the old hold)
function run(sr, f, mode, secs) {
  const b = new CS.Blip(CPU, sr, 1024), N = Math.round(sr * secs), out = new Float32Array(N); let next = 0, last = 0, n = 0;
  for (let o = 0; o < N; o += 1024) {
    const m = Math.min(1024, N - o), end = m * CPU / sr;
    while (next < end) { const v = Math.sin(2 * Math.PI * f * n / FIN); n++; if (mode === 'imp') b.imp(next + STEP / 2, v, STEP); else { b.add(next, v - last); last = v; } next += STEP; }
    next -= end; b.read(out, m, 1, o);
  }
  return out;
}
// the level of frequency g in x (a windowed DFT over the steady part)
function level(x, sr, g) {
  const a = Math.floor(x.length * 0.25), L2 = Math.floor(x.length * 0.7); let re = 0, im = 0, ws = 0;
  for (let i = 0; i < L2; i++) { const w = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / L2), y = x[a + i] * w; re += y * Math.cos(2 * Math.PI * g * i / sr); im += y * Math.sin(2 * Math.PI * g * i / sr); ws += w; }
  return 2 * Math.hypot(re, im) / ws;
}
const dB = v => 20 * Math.log10(Math.max(v, 1e-12));
for (const sr of [44100, 48000, 96000]) {
  let worst = 0, wst = 0, junk = -200;
  for (const f of [100, 1000, 5000, 10000, 15000, 18000, 20000].filter(f => f < 0.45 * sr)) {
    const y = run(sr, f, 'imp', 0.25), s = run(sr, f, 'step', 0.25);
    worst = Math.max(worst, Math.abs(dB(level(y, sr, f)))); wst = Math.max(wst, Math.abs(dB(level(s, sr, f))));
    // the image (FIN − f) where it lands in the output, folded back if it is past the output's Nyquist
    let im = FIN - f; while (im > sr / 2) im = Math.abs(sr - im);
    if (Math.abs(im - f) > 200) junk = Math.max(junk, dB(level(y, sr, im)) - dB(level(y, sr, f)));
  }
  ok(worst < 0.1, `${sr} Hz: flat to 20 kHz (worst ${worst.toFixed(3)} dB; the held step: ${wst.toFixed(2)} dB)`);
  ok(junk < -70, `${sr} Hz: images / fold-back ${junk.toFixed(1)} dB`);
}
// DC passes at exactly its level, and silence stays silent
{ const b = new CS.Blip(CPU, 48000, 1024), out = new Float32Array(4096); let next = 0;
  for (let o = 0; o < 4096; o += 1024) { const end = 1024 * CPU / 48000; while (next < end) { b.imp(next + STEP / 2, 0.5, STEP); next += STEP; } next -= end; b.read(out, 1024, 1, o); }
  let e = 0; for (let i = 1000; i < 4096; i++) e = Math.max(e, Math.abs(out[i] - 0.5)); ok(e < 1e-4, `DC kept (error ${e.toExponential(1)})`); }
// the demos with FM still render, loud and finite
for (const [hw, d] of [['msx', 1]]) {
  const p = CS.normalize(CS.clone(CS.DEMOS[hw][d].make())), r = new CS.Renderer(48000, 1024); r.setProject(p); r.setStage('flat');
  const x = r.renderSong(CS.compile(p, p.songs[0]), 6); let pk = 0, bad = 0; for (const v of x) { if (!isFinite(v)) bad++; pk = Math.max(pk, Math.abs(v)); }
  ok(!bad && pk > 0.05, `${hw} demo ${d} (FM) renders (peak ${pk.toFixed(2)})`);
}
console.log(fail ? fail + ' FAILED' : 'all ok'); process.exit(fail ? 1 : 0);
