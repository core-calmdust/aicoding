// BIT8YTE — the SID (js/core/sid.js) against its data sheet: the pitch of each wave, the envelope's times (attack,
// decay to the sustain level, release), the filter's three modes, hard sync and ring modulation, the noise, the
// "ADSR bug", the hard restart, both models; and the sequencer's SID voice (the gate, the stutter, the filter owner).
// node lab/chipstudio/tools/sidtest.js
'use strict';
const CS = require('./load.js').load();
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++; };
const SR = 44100, CL = CS.SID_CLOCK;
// a SID played for `sec` seconds: writes [time s, reg, value]; the output at 44.1 kHz
function play(model, writes, sec) {
  const bl = new CS.Blip(CL, SR, 2048), sid = new CS.SID(bl, model, CL), n = Math.round(sec * SR), out = new Float32Array(n), T = new Float32Array(1024);
  const W = writes.slice().sort((a, b) => a[0] - b[0]); let wi = 0;
  for (let at = 0; at < n; at += 1024) {
    const m = Math.min(1024, n - at), t1 = (at + m) / SR;
    while (wi < W.length && W[wi][0] < t1) { sid.write(W[wi][1], W[wi][2], (W[wi][0] - at / SR) * CL); wi++; }
    sid.end(m * CL / SR); T.fill(0); bl.read(T, m, 1); out.set(T.subarray(0, m), at);
  }
  return out;
}
const freqReg = f => Math.round(f * 16777216 / CL);
const voice = (f, ctl, ad, sr, pw) => [[0, 0, freqReg(f) & 255], [0, 1, freqReg(f) >> 8], [0, 2, (pw || 2048) & 255], [0, 3, (pw || 2048) >> 8], [0, 5, ad], [0, 6, sr], [0, 24, 15], [0, 4, ctl]];
// the frequency from the zero crossings (upward) over a stretch
function pitch(x, a, b) {
  let m = 0; for (let i = a; i < b; i++) m += x[i]; m /= b - a;
  let first = -1, last = -1, n = 0;
  for (let i = a + 1; i < b; i++) if (x[i - 1] - m < 0 && x[i] - m >= 0) { const fr = i - 1 + (m - x[i - 1]) / (x[i] - x[i - 1]); if (first < 0) first = fr; else n++; last = fr; }
  return n / ((last - first) / SR);
}
const env = (x, a, b) => { let p = 0; for (let i = a; i < b; i++) p = Math.max(p, Math.abs(x[i])); return p; };
const cents = (f, g) => 1200 * Math.log2(f / g);
// the energy above f Hz against all (a crude spectrum: one DFT bin a 100 Hz step)
function hiShare(x, a, n, f) {
  let hi = 0, all = 0;
  for (let k = 1; k < 200; k++) { const w = 2 * Math.PI * k * 100 / SR; let re = 0, im = 0; for (let i = 0; i < n; i++) { const h = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / n); re += x[a + i] * h * Math.cos(w * i); im += x[a + i] * h * Math.sin(w * i); } const e = re * re + im * im; all += e; if (k * 100 >= f) hi += e; }
  return hi / all;
}
for (const model of ['6581', '8580']) {
  // pitch: each wave at A4 (gate on, attack 0, sustain full)
  for (const [nm, w] of [['triangle', 0x11], ['sawtooth', 0x21], ['pulse', 0x41]]) {
    const x = play(model, voice(440, w, 0x00, 0xF0), 0.5), f = pitch(x, 4410, 22050);
    ok(Math.abs(cents(f, 440)) < 2, model + ' ' + nm + ' A4 ' + f.toFixed(2) + ' Hz');
  }
  const lo = play(model, voice(55, 0x21, 0x00, 0xF0), 0.6); ok(Math.abs(cents(pitch(lo, 4410, 26000), 55)) < 2, model + ' sawtooth A1 ' + pitch(lo, 4410, 26000).toFixed(2) + ' Hz');
}
// the envelope: attack 8 (100 ms in the data sheet), decay 8 (300 ms) to sustain 8 (8/15), release 8 (300 ms)
{
  const x = play('8580', voice(440, 0x21, 0x88, 0x88).concat([[0.8, 4, 0x20]]), 1.4), P = t => env(x, Math.round(t * SR), Math.round(t * SR) + 441);
  const top = P(0.098); ok(P(0.04) < top * 0.6 && P(0.04) > top * 0.25, 'attack 8: 40 % up at 40 ms (' + (P(0.04) / top).toFixed(2) + ')');
  ok(Math.abs(P(0.7) / top - 8 / 15) < 0.06, 'decay 8 settles at sustain 8 (' + (P(0.7) / top).toFixed(2) + ')');
  ok(P(1.25) < top * 0.06, 'release 8 gone by 450 ms (' + (P(1.25) / top).toFixed(3) + ')');
  ok(P(0.86) < P(0.79) * 0.75 && P(0.86) > P(0.79) * 0.2, 'release falls (exponential) (' + (P(0.86) / P(0.79)).toFixed(2) + ')');
}
// the ADSR bug: a fast rate set after a slow one has counted past it waits for the 15-bit counter to come round
{
  const x = play('8580', voice(440, 0x21, 0xF0, 0xF0).concat([[0.01, 5, 0x00]]), 0.2);
  const t = []; for (let k = 0; k < 40; k++) t.push(env(x, Math.round((0.01 + k * 0.002) * SR), Math.round((0.012 + k * 0.002) * SR)));
  const start = t.findIndex(v => v > 0.01);
  ok(start >= 7 && start <= 18, 'ADSR bug: the new attack waits ≈ 32768 cycles (' + (start * 2) + ' ms)');
}
// the filter: a sawtooth at 200 Hz through each mode at a low cutoff
{
  const base = voice(200, 0x21, 0x00, 0xF0), at = 8820, n = 4096;
  const dry = play('8580', base, 0.4), sh0 = hiShare(dry, at, n, 2000);
  const lp = play('8580', base.concat([[0, 21, 0], [0, 22, 30], [0, 23, 0x01], [0, 24, 0x1F]]), 0.4);
  const hp = play('8580', base.concat([[0, 21, 0], [0, 22, 30], [0, 23, 0x01], [0, 24, 0x4F]]), 0.4);
  const bp = play('8580', base.concat([[0, 21, 0], [0, 22, 60], [0, 23, 0xF1], [0, 24, 0x2F]]), 0.4);
  ok(hiShare(lp, at, n, 2000) < sh0 * 0.2, 'low pass takes the top off (' + (hiShare(lp, at, n, 2000) / sh0).toFixed(3) + ')');
  ok(hiShare(hp, at, n, 2000) > sh0 * 1.5, 'high pass keeps the top (' + (hiShare(hp, at, n, 2000) / sh0).toFixed(2) + ')');
  ok(env(bp, at, at + n) > 0.01 && env(bp, at, at + n) < env(dry, at, at + n) * 1.5, 'band pass with resonance sounds, bounded');
  const l81 = play('6581', base.concat([[0, 21, 0], [0, 22, 30], [0, 23, 0x01], [0, 24, 0x1F]]), 0.4);
  ok(hiShare(l81, at, n, 2000) < sh0 * 0.5, '6581 low pass too (' + (hiShare(l81, at, n, 2000) / sh0).toFixed(3) + ')');
  const mute = play('8580', base.concat([[0, 24, 0x00]]), 0.3); ok(env(mute, 4410, 13000) < 1e-3, 'master volume 0 is silent');
}
// hard sync and ring modulation change the tone; the noise is broad
{
  const v1 = voice(440, 0x21, 0x00, 0xF0), v3 = [[0, 14, freqReg(300) & 255], [0, 15, freqReg(300) >> 8], [0, 18, 0x00]];
  const plain = play('8580', v1.concat(v3), 0.3), sync = play('8580', v1.slice(0, -1).concat(v3, [[0, 4, 0x23]]), 0.3);
  const same = (x, lag) => { let d = 0, e = 0; for (let i = 6000; i < 12000; i++) { d += (x[i] - x[i + lag]) ** 2; e += x[i] * x[i]; } return d / e; }, L3 = SR / 300;
  ok(same(sync, Math.round(L3)) < 0.05 && same(plain, Math.round(L3)) > 0.3, 'hard sync: the voice repeats at its master\'s rate (' + same(sync, Math.round(L3)).toFixed(3) + ')');
  const v4 = voice(400, 0x11, 0x00, 0xF0).slice(0, -1);   // (the crude spectrum's bins are 100 Hz apart: tones on them)
  const ring = play('8580', v4.concat(v3, [[0, 4, 0x15]]), 0.3), tri = play('8580', v4.concat(v3, [[0, 4, 0x11]]), 0.3);
  ok(hiShare(ring, 4410, 4096, 1000) > hiShare(tri, 4410, 4096, 1000) * 2, 'ring modulation adds sidebands (' + (hiShare(ring, 4410, 4096, 1000) / hiShare(tri, 4410, 4096, 1000)).toFixed(1) + ')');
  const nz = play('8580', voice(2000, 0x81, 0x00, 0xF0), 0.3); ok(hiShare(nz, 4410, 4096, 3000) > 0.4 && env(nz, 4410, 13000) > 0.03, 'noise is broadband (' + hiShare(nz, 4410, 4096, 3000).toFixed(2) + ')');
}
// the hard restart: the envelope starts from zero at once
{
  const x = play('8580', voice(440, 0x21, 0x80, 0xF0).concat([[0.3, 0x100, 0]]), 0.4);
  ok(env(x, Math.round(0.302 * SR), Math.round(0.305 * SR)) < env(x, Math.round(0.28 * SR), Math.round(0.29 * SR)) * 0.2, 'hard restart: the level drops to zero and attacks again');
}
// the sequencer: a C64 project's notes become gates, the volume macro's 0 a stutter, the filter follows its note
{
  const p = CS.newProject('c64'), s = p.songs[0]; s.len = 6 * 16 * 2; s.loop = -1;
  p.insts.push({ kind: 'sid', name: 'Stutter', layers: [CS.layer({ sid: Object.assign({}, CS.SID_DEF, { w: 2, a: 0, d: 0, s: 15, r: 0 }), vol: CS.mac([15, 15, 15, 0, 0, 15, 15, 15, 0, 0], 0) })] });
  s.tracks.C1 = { notes: [{ t: 0, d: 60, p: 69, v: 127, i: p.insts.length - 1 }] };
  s.tracks.C2 = { notes: [{ t: 0, d: 60, p: 45, v: 127, i: 1 }] };
  const q = CS.normalize(p), r = new CS.Renderer(SR, 1024); r.setProject(q); r.seq.load(CS.compile(q, q.songs[0])); r.seq.start(0);
  const W = []; for (let k = 0; k < 14; k++) W.push(r.seq.frame([]));
  const g = W.map(w => { let v = null; for (let i = 0; i < w.length; i += 2) if (w[i] === 0xF0004) v = w[i + 1] & 1; return v; });
  ok(g[0] === 1 && g[3] === 0 && g[5] === 1, 'the volume macro\'s 0 lets the gate go, a level takes it again (' + g.join('') + ')');
  ok(W[5].includes(0xF0100), 'the stutter restarts the envelope (hard restart)');
  const fc = W.map(w => { for (let i = 0; i < w.length; i += 2) if (w[i] === 0xF0016) return w[i + 1]; return null; }).filter(v => v != null);
  ok(fc.length > 3 && fc[fc.length - 1] < fc[0], 'the filter bass sweeps its cutoff down (' + fc.slice(0, 4).join(' ') + ' …)');
  const rt = W[0].indexOf(0xF0017); ok(rt >= 0 && (W[0][rt + 1] & 7) === 2, 'only the filtered voice is routed to the filter');
}
console.log(bad ? bad + ' failed' : 'all ok'); process.exit(bad ? 1 : 0);
