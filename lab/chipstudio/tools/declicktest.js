// BIT8YTE test: the declick (proj.declick, on unless false; Renderer.setDeclick). One held note on each channel of
// every machine: with it on, the output's mean while the note sounds stays near 0 (no DC step when it starts or
// stops); with it off the chips' own offsets show (the check that the test can see them). The triangle, DPCM/DDA
// and FM are left as they are (their level is the sound itself, or the chip has no offset).
//   node lab/chipstudio/tools/declicktest.js
const L = require('./load.js'); const CS = L.load();
let fail = 0; const ok = (c, m) => { console.log((c ? 'ok  ' : 'FAIL') + ' ' + m); if (!c) fail++; };
const SR = 48000, FR = 800;   // samples per frame (60 Hz)
const SKIP = new Set(['tri', 'dpcm', 'fm', 'opllr']);
const KIND = { mpulse: 'pulse' };
function one(hw, chips, c, dc) {
  const p = CS.normalize(CS.newProject(hw)); Object.assign(p.chips, chips); p.declick = dc;
  const s = p.songs[0], hat = c.kind === 'noise' ? p.insts.findIndex(I => I.kind === 'noise' && /hat/i.test(I.name)) : -1;   // (a fast noise: a slow one's LFSR sits a while after its start)
  const k = hat >= 0 ? hat : Math.max(0, p.insts.findIndex(I => I.kind === (KIND[c.kind] || c.kind)));
  for (const Ly of p.insts[k].layers) { Ly.vol = { v: [15], loop: -1, rel: -1 }; Ly.arp = null; }   // held at full: a sustain to measure
  s.tracks = { [c.id]: { notes: [{ t: 8, d: 12, p: c.kind === 'noise' ? 4 : 57, v: 100, i: k }] } };
  const C = CS.compile(p, s), N = C.ch[c.id][0], a = N[0], b = N[0] + N[2];
  const r = new CS.Renderer(SR, FR); r.setProject(p); r.setStage('flat'); r.h1 = 1; r.h2 = 0;   // no high-pass: the DC as the chips make it
  r.seq.load(C); r.seq.start(0);
  const n = b + 40, Lo = new Float32Array(FR * n), Ro = new Float32Array(FR * n); for (let i = 0; i < n; i++) r.render(Lo, FR, i * FR, Ro);
  // the sustain: its mean against its swing; the silence after: its mean
  // against the level before the note (a machine's constant offset, e.g. the 2A03's DPCM level, is no click)
  let z = 0; for (let i = (a - 6) * FR; i < (a - 1) * FR; i++) z += Lo[i]; z /= 5 * FR; for (let i = 0; i < Lo.length; i++) Lo[i] -= z;
  const s0 = (a + 4) * FR, s1 = (b - 2) * FR; let m = 0, e = 0, q = 0;
  for (let i = s0; i < s1; i++) m += Lo[i]; m /= s1 - s0;
  for (let i = s0; i < s1; i++) e += (Lo[i] - m) ** 2; e = Math.sqrt(e / (s1 - s0));
  for (let i = (n - 8) * FR; i < n * FR; i++) q += Lo[i]; q /= 8 * FR;
  return { m, e, q };
}
let seenOff = 0;
const FC = { VRC6: true, MMC5: true, N163: true, '5B': true, FDS: true };
for (const hw of ['fc', 'gb', 'pce', 'msx']) {
  const chips = hw === 'fc' ? FC : {}, seen = new Set();
  for (const c of CS.CH) {
    if (c.hw !== hw || SKIP.has(c.kind) || c.copy > 1) continue;
    const key = c.chip + c.kind; if (seen.has(key)) continue; seen.add(key);
    const on = one(hw, chips, c, undefined), off = one(hw, chips, c, false); if (Math.abs(off.m) > 0.2 * off.e) seenOff++;
    if (on.e < 1e-4) { ok(false, hw + ' ' + c.id + ': the note sounds'); continue; }
    ok(Math.abs(on.m) < 0.08 * on.e && Math.abs(on.q) < 1e-3, hw + ' ' + c.id + ' (' + c.kind + '): on, the mean while it sounds ' + (on.m / on.e).toFixed(3) + ' of its swing (off: ' + (off.m / off.e).toFixed(3) + '), silence after ' + on.q.toExponential(1));
    ok(Math.abs(on.e / off.e - 1) < 0.02, hw + ' ' + c.id + ': the sound itself the same (swing ' + (on.e / off.e).toFixed(3) + ' × off)');
  }
}
ok(seenOff >= 8, 'off: the chips\' own offsets are there to take off (' + seenOff + ' channels with a mean over 0.2 of their swing)');
console.log(fail ? fail + ' FAIL' : 'all ok'); process.exit(fail ? 1 : 0);
