// PETTANTAN! (Mega Drive): FM patches that sound like the Famicom/VRC6 waves.
//   node megadrive/mochi/tools/fmfit.js   -> megadrive/mochi/tools/fmpatches.json (music.js reads it)
// A steady-state model of a YM2612 channel in algorithm 4 (op1 with feedback -> op2, op3 -> op4; op2 + op4 out),
// run at the chip's own rate (53267 Hz), the modulation depth as MAME's fm2612 has it (a full-scale modulator moves the
// phase ±4 cycles, feedback FB moves it 2^(FB-7) cycles per unit of the two-sample sum). For each target wave (the 2A03
// pulse at its 4 duties, the VRC6 pulse at its 8, the VRC6 saw) a search over the multipliers, levels and feedback finds
// the patch whose first 24 harmonics are closest (in dB, louder harmonics weighted more). The carriers' levels give the
// patch's own loudness; the driver adds the note volume on top.
'use strict';
const fs = require('fs'), path = require('path');
const FS = 53267, F0 = 220;
const amp = tl => Math.pow(10, -tl * 0.75 / 20);
function render(p) {        // p: {fb, m1, t1, m2, t2, m3, t3, m4, t4}
  const N = Math.round(FS / F0) * 8, out = new Float64Array(N);
  const a1 = amp(p.t1), a2 = amp(p.t2), a3 = amp(p.t3), a4 = amp(p.t4);
  const fbk = p.fb ? Math.pow(2, p.fb - 7) : 0;
  let y1a = 0, y1b = 0;
  for (let n = 0; n < N; n++) {
    const ph = F0 * n / FS;   // cycles
    const y1 = a1 * Math.sin(2 * Math.PI * (p.m1 * ph + fbk * (y1a + y1b)));
    y1b = y1a; y1a = y1;
    const y2 = a2 * Math.sin(2 * Math.PI * (p.m2 * ph + 4 * y1));
    const y3 = a3 * Math.sin(2 * Math.PI * (p.m3 * ph));
    const y4 = a4 * Math.sin(2 * Math.PI * (p.m4 * ph + 4 * y3));
    out[n] = y2 + y4;
  }
  return out;
}
const H = 24;
function harmonics(w) {     // magnitudes of harmonics 1..H over the last whole periods (steady state)
  const per = FS / F0, n0 = Math.round(per * 2), n1 = w.length; const L = n1 - n0;
  const out = [];
  for (let h = 1; h <= H; h++) { let re = 0, im = 0; for (let n = n0; n < n1; n++) { const a = 2 * Math.PI * h * F0 * n / FS; re += w[n] * Math.cos(a); im += w[n] * Math.sin(a); } out.push(2 * Math.hypot(re, im) / L); }
  return out;
}
function target(kind, duty) {
  const out = [];
  for (let h = 1; h <= H; h++) {
    if (kind === 'saw') out.push(1 / h);
    else out.push(Math.abs(Math.sin(Math.PI * h * duty)) / h);
  }
  return out;
}
function cost(hm, tg) {
  // compare shapes: normalise both by their RMS, then a weighted dB distance
  const nrm = a => { const r = Math.sqrt(a.reduce((s, v) => s + v * v, 0)); return a.map(v => v / r); };
  const A = nrm(hm), B = nrm(tg); let c = 0;
  for (let i = 0; i < H; i++) {
    const da = 20 * Math.log10(A[i] + 1e-3), db = 20 * Math.log10(B[i] + 1e-3);
    const w = Math.max(B[i], A[i]) * (i < 8 ? 1.5 : 1);
    c += w * Math.abs(da - db);
  }
  return c;
}
function rms(w) { let s = 0; const n0 = Math.round(FS / F0 * 2); for (let n = n0; n < w.length; n++) s += w[n] * w[n]; return Math.sqrt(s / (w.length - n0)); }
function fit(tg, seed) {
  let rnd = seed; const R = () => ((rnd = (rnd * 1103515245 + 12345) >>> 0) / 4294967296);
  const MUL = [1, 2, 3, 4];
  const rand = () => ({ fb: (R() * 8) | 0, m1: MUL[(R() * 4) | 0], t1: (R() * 60) | 0, m2: 1, t2: (R() * 12) | 0, m3: MUL[(R() * 4) | 0], t3: (R() * 60) | 0, m4: 1, t4: (R() * 12) | 0 });
  const score = p => cost(harmonics(render(p)), tg);
  let best = null, bs = Infinity;
  for (let i = 0; i < 160; i++) { const p = rand(); const s = score(p); if (s < bs) { bs = s; best = p; } }
  // coordinate descent
  const steps = { fb: [-1, 1], m1: null, t1: [-4, -1, 1, 4], t2: [-2, -1, 1, 2], m3: null, t3: [-4, -1, 1, 4], t4: [-2, -1, 1, 2] };
  for (let round = 0; round < 12; round++) {
    let improved = false;
    for (const k of Object.keys(steps)) {
      const cands = steps[k] ? steps[k].map(d => best[k] + d) : MUL;
      for (const v of cands) {
        if (k === 'fb' && (v < 0 || v > 7)) continue;
        if (/^t/.test(k) && (v < 0 || v > 90)) continue;
        const p = Object.assign({}, best, { [k]: v }); const s = score(p);
        if (s < bs - 1e-9) { bs = s; best = p; improved = true; }
      }
    }
    if (!improved) break;
  }
  return { p: best, cost: bs };
}
function run() {
  const jobs = [];
  for (let d = 0; d < 4; d++) jobs.push(['p' + d, 'pulse', [0.125, 0.25, 0.5, 0.75][d]]);
  for (let d = 0; d < 8; d++) jobs.push(['v' + d, 'pulse', (d + 1) / 16]);
  jobs.push(['saw', 'saw', 0]);
  const out = {};
  for (const [name, kind, duty] of jobs) {
    const tg = target(kind, duty); let best = null;
    for (const seed of [1, 7, 42, 99, 1234]) { const r = fit(tg, seed); if (!best || r.cost < best.cost) best = r; }
    const w = render(best.p);
    out[name] = Object.assign({}, best.p, { rms: +rms(w).toFixed(4), cost: +best.cost.toFixed(2) });
    console.log(name, JSON.stringify(out[name]));
  }
  fs.writeFileSync(path.join(__dirname, 'fmpatches.json'), JSON.stringify(out, null, 1) + '\n');
}
module.exports = { render, harmonics, target, rms };
if (require.main === module) run();
