// BIT8YTE — the SFC's S-DSP (js/core/spc.js): the BRR codec (a sound through it and back, the loop), each sample's
// pitch at its root, the envelope's times (ADSR, GAIN, the release), the echo (its delay, the feedback, the FIR),
// the noise, pitch modulation, the volume's sides; and the sequencer's voice (key on / off, the kit, the GAIN release).
// node lab/chipstudio/tools/spctest.js
'use strict';
const CS = require('./load.js').load();
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++; };
const SR = 48000, CL = CS.CPU;
// the DSP played for `sec` seconds: writes [time s, reg, value]; the output (left, right) at 48 kHz
function play(writes, sec, lib) {
  const bL = new CS.Blip(CL, SR, 2048), bR = new CS.Blip(CL, SR, 2048), M = new CS.SFCM(bL, bR); M.setPcm(lib || CS.sfcKit());
  const n = Math.round(sec * SR), L = new Float32Array(n), R = new Float32Array(n), T = new Float32Array(1024);
  const W = [[0, 0x6C, 0x20], [0, 0x0C, 127], [0, 0x1C, 127]].concat(writes).sort((a, b) => a[0] - b[0]); let wi = 0;
  for (let at = 0; at < n; at += 1024) {
    const m = Math.min(1024, n - at), t1 = (at + m) / SR;
    while (wi < W.length && W[wi][0] < t1) { M.write(0xB0000 | W[wi][1], W[wi][2], (W[wi][0] - at / SR) * CL); wi++; }
    M.end(m * CL / SR); T.fill(0); bL.read(T, m, 1); L.set(T.subarray(0, m), at); T.fill(0); bR.read(T, m, 1); R.set(T.subarray(0, m), at);
  }
  return { L, R, M };
}
const K = CS.sfcKit(), at = k => K.findIndex(e => e.kit === k);
const pitchReg = (k, f) => { const B = CS.brrOf(K[k]); return Math.round(4096 * B.sr / 32000 * f / (440 * Math.pow(2, (B.root - 69) / 12))); };
const voice = (x, k, f, a1, a2, vl, vr) => { const p = pitchReg(k, f); return [[0, x * 16, vl == null ? 80 : vl & 255], [0, x * 16 + 1, vr == null ? 80 : vr & 255], [0, x * 16 + 2, p & 255], [0, x * 16 + 3, p >> 8], [0, x * 16 + 4, k], [0, x * 16 + 5, a1], [0, x * 16 + 6, a2]]; };
function freq(x, a, b) {
  let m = 0; for (let i = a; i < b; i++) m += x[i]; m /= b - a;
  let first = -1, last = -1, n = 0;
  for (let i = a + 1; i < b; i++) if (x[i - 1] - m < 0 && x[i] - m >= 0) { const fr = i - 1 + (m - x[i - 1]) / (x[i] - x[i - 1]); if (first < 0) first = fr; else n++; last = fr; }
  return n / ((last - first) / SR);
}
// the frequency of a rich tone: the autocorrelation's first strong peak (refined between samples)
function acf(x, a, b, lo, hi) {
  const n = b - a, c = L => { let s = 0; for (let i = a; i < a + n - L; i++) s += x[i] * x[i + L]; return s; }, c0 = c(0); let best = 0, bv = -1, prev = c(Math.floor(SR / hi) - 1);
  for (let L = Math.floor(SR / hi); L <= Math.ceil(SR / lo); L++) { const v = c(L); if (v > bv) { bv = v; best = L; } }
  const y0 = c(best - 1), y1 = bv, y2 = c(best + 1), d = (y0 - y2) / (2 * (y0 - 2 * y1 + y2)); return SR / (best + d);
}
const pk = (x, a, b) => { let p = 0; for (let i = Math.max(0, a); i < b; i++) p = Math.max(p, Math.abs(x[i])); return p; };
const S = t => Math.round(t * SR);
const cents = (f, g) => 1200 * Math.log2(f / g);
// BRR: every instrument and drum through the codec: its sound kept (signal against the error), the loop on a block
for (const e of K) {
  const B = CS.brrOf(e), x = CS.pcmFloat(e), d = CS.brr.decode(B, x.length); let er = 0, pw = 0;
  for (let i = 0; i < x.length; i++) { const v = x[i] * 32767; er += (d[i] - v) ** 2; pw += v * v; }
  const snr = 10 * Math.log10(pw / Math.max(1, er));
  ok(snr > (e.loop >= 0 && x.length <= 64 ? 22 : 18), 'BRR ' + e.name + ': ' + snr.toFixed(1) + ' dB, ' + B.bytes + ' bytes' + (B.loopB >= 0 ? ', loop at block ' + B.loopB : ''));
  if (e.loop >= 0) ok(B.loopB * 16 === e.loop && (B.blocks - B.loopB) * 16 === x.length - e.loop, '  ' + e.name + ': its loop is whole blocks, unmoved');
}
// a loop not on a block: padded and stretched to whole blocks, its pitch kept
{
  const sr = 22050, x = new Float32Array(1000); for (let i = 0; i < x.length; i++) x[i] = Math.sin(2 * Math.PI * 441 * i / sr) * 0.8;
  const e = { name: 't', sr, d: CS.pcmEncode(x), loop: 1000 - 50 * 5, root: 69 + 12 * Math.log2(441 / 440) };   // (the loop: five periods, 250 samples)
  const B = CS.brrOf(e); ok(((B.blocks - B.loopB) * 16) % 16 === 0 && Math.abs((B.blocks - B.loopB) * 16 - 250) <= 8, 'a loop of 250 samples becomes ' + (B.blocks - B.loopB) * 16 + ' (whole blocks)');
  const lib = [e], p = Math.round(4096 * B.sr / 32000 * 440 / (440 * Math.pow(2, (B.root - 69) / 12)));
  const r = play([[0, 0, 100], [0, 1, 100], [0, 2, p & 255], [0, 3, p >> 8], [0, 4, 0], [0, 5, 0x8F], [0, 6, 0xE0], [0.01, 0x4C, 1]], 0.6, lib);
  const f = freq(r.L, S(0.3), S(0.55)); ok(Math.abs(cents(f, 440)) < 6, 'the stretched loop plays at its pitch: ' + f.toFixed(1) + ' Hz');
}
// pitch: the instruments at A4 (at their root's rate, through the interpolation)
for (const k of ['sfc_saw', 'sfc_sq', 'sfc_str', 'sfc_ep', 'sfc_bas', 'sfc_flt']) {
  const f0 = k === 'sfc_bas' ? 110 : 440, r = play(voice(0, at(k), f0, 0x8F, 0xE0).concat([[0.01, 0x4C, 1]]), 0.7), f = acf(r.L, S(0.35), S(0.5), f0 * 0.8, f0 * 1.25);
  ok(Math.abs(cents(f, f0)) < 4, k + ' at ' + f0 + ' Hz: ' + f.toFixed(2) + ' Hz');
}
// the envelope: attack 4 (A = 4: 410 ms... the table: rate 9, 320 samples a step, 64 steps → 640 ms)
{
  const r = play(voice(0, at('sfc_sq'), 440, 0x84, 0xE0).concat([[0.01, 0x4C, 1]]), 1.2), P = t => pk(r.L, S(t), S(t) + 480);
  const top = P(1.0); ok(P(0.33) > top * 0.4 && P(0.33) < top * 0.62, 'attack 4: half way at 320 ms (' + (P(0.33) / top).toFixed(2) + ')');
  ok(P(0.75) > top * 0.97, 'attack 4: full by 660 ms');
}
{
  // decay 0 (1.2 s for its whole fall) to sustain level 3 (4/8), then held (SR 0)
  const r = play(voice(0, at('sfc_sq'), 440, 0x8F, 0x60).concat([[0.01, 0x4C, 1]]), 2.2), P = t => pk(r.L, S(t), S(t) + 480), top = P(0.02);
  ok(Math.abs(P(1.9) / top - 0.5) < 0.06, 'decay to sustain level 3: half (' + (P(1.9) / top).toFixed(2) + ')');
  ok(P(0.3) < top * 0.92 && P(0.3) > P(1.9), 'the decay falls (exponential)');
}
{
  // key off: the release (8 ms to silence); a GAIN fade (bent down, rate 18) from where the envelope was
  const r = play(voice(0, at('sfc_sq'), 440, 0x8F, 0xE0).concat([[0.01, 0x4C, 1], [0.3, 0x5C, 1]]), 0.5), P = t => pk(r.L, S(t), S(t) + 96);
  ok(P(0.28) > 0.05 && P(0.312) < P(0.28) * 0.05, 'key off: silent within 10 ms (' + (P(0.312) / P(0.28)).toFixed(3) + ')');
  const g = play(voice(0, at('sfc_sq'), 440, 0x8F, 0xE0).concat([[0.01, 0x4C, 1], [0.3, 5, 0x00], [0.3, 7, 0xB2]]), 1.5), Q = t => pk(g.L, S(t), S(t) + 480);
  ok(Q(0.5) < Q(0.28) * 0.85 && Q(0.5) > Q(0.28) * 0.2 && Q(1.4) < Q(0.5) * 0.6, 'GAIN bent down: a fade (' + (Q(0.5) / Q(0.28)).toFixed(2) + ', ' + (Q(1.4) / Q(0.28)).toFixed(2) + ')');
  const d = play(voice(0, at('sfc_sq'), 440, 0x00, 0x00).concat([[0, 7, 0x40], [0.01, 0x4C, 1]]), 0.3), full = play(voice(0, at('sfc_sq'), 440, 0x00, 0x00).concat([[0, 7, 0x7F], [0.01, 0x4C, 1]]), 0.3);
  ok(Math.abs(pk(d.L, S(0.1), S(0.25)) / pk(full.L, S(0.1), S(0.25)) - 0.5) < 0.03, 'GAIN direct 0x40: half the level');
}
// volume: the sides, the surround's inverted right, the main volume
{
  const r = play(voice(0, at('sfc_sq'), 440, 0x8F, 0xE0, 100, 25).concat([[0.01, 0x4C, 1]]), 0.3);
  ok(Math.abs(pk(r.R, S(0.1), S(0.25)) / pk(r.L, S(0.1), S(0.25)) - 0.25) < 0.03, 'left 100, right 25: a quarter on the right');
  const s = play(voice(0, at('sfc_sq'), 440, 0x8F, 0xE0, 80, -80).concat([[0.01, 0x4C, 1]]), 0.3); let c = 0, e = 0;
  for (let i = S(0.1); i < S(0.25); i++) { c += s.L[i] * s.R[i]; e += s.L[i] * s.L[i]; }
  ok(c / e < -0.95, 'a negative volume inverts that side (correlation ' + (c / e).toFixed(2) + ')');
  const m = play(voice(0, at('sfc_sq'), 440, 0x8F, 0xE0).concat([[0.01, 0x4C, 1], [0.1, 0x0C, 0], [0.1, 0x1C, 0]]), 0.3); ok(pk(m.L, S(0.15), S(0.25)) < 1e-4, 'main volume 0 is silent');
}
// the echo: a short blip comes back after EDL × 16 ms, fed back (softer each time), through the FIR
{
  const echo = (edl, efb, fir) => play(voice(0, at('sfc_sine'), 440, 0x8F, 0xE0).concat([[0, 0x7D, edl], [0, 0x0D, efb & 255], [0, 0x2C, 100], [0, 0x3C, 100], [0, 0x4D, 1], [0, 0x6C, 0x00]], fir.map((v, i) => [0, 0x0F + 16 * i, v & 255]), [[0.05, 0x4C, 1], [0.07, 0x5C, 1]]), 0.6);
  const r = echo(4, 64, CS.FIR_PRESETS.flat), P = t => pk(r.L, S(t), S(t) + 240);
  const dry = P(0.06), e1 = P(0.06 + 0.064), e2 = P(0.06 + 0.128);
  ok(P(0.095) < dry * 0.05 && e1 > dry * 0.5, 'the echo comes back 64 ms later (EDL 4): ' + (e1 / dry).toFixed(2));
  ok(e2 < e1 * 0.65 && e2 > e1 * 0.3, 'fed back at 64/128: half again (' + (e2 / e1).toFixed(2) + ')');
  // (an 8-tap average passes 0.70 of 1.8 kHz; the sine's root is 500 Hz, its top 4×)
  const hiE = (fir, f) => play(voice(0, at('sfc_sine'), f, 0x8F, 0xE0).concat([[0, 0x7D, 4], [0, 0x0D, 0], [0, 0x2C, 100], [0, 0x3C, 100], [0, 0x4D, 1], [0, 0x6C, 0x00]], fir.map((v, i) => [0, 0x0F + 16 * i, v & 255]), [[0.05, 0x4C, 1], [0.07, 0x5C, 1]]), 0.3);
  const fl = hiE(CS.FIR_PRESETS.flat, 1800), av = hiE([16, 16, 16, 16, 16, 16, 16, 16], 1800), g3 = pk(av.L, S(0.124), S(0.13)) / pk(fl.L, S(0.124), S(0.13));
  ok(g3 > 0.62 && g3 < 0.78, 'a low-pass FIR (eight taps of 16) softens a 1.8 kHz echo to ' + g3.toFixed(2));
  const off = play(voice(0, at('sfc_sine'), 440, 0x8F, 0xE0).concat([[0, 0x7D, 4], [0, 0x2C, 100], [0, 0x3C, 100], [0, 0x4D, 0], [0.05, 0x4C, 1], [0.07, 0x5C, 1]]), 0.3);
  ok(pk(off.L, S(0.11), S(0.14)) < 1e-3, 'a voice without its echo bit leaves nothing in the delay');
}
// the chip's integer behaviour: the interpolation's weights (each position's four add to 2048, nothing past 1.94
// samples, the centre 1301-1305), the FIR's first seven taps wrapping at 16 bits (a loud echo through taps adding past
// 128 cracks over to the other sign), a new delay taking hold only at the buffer's turn
{
  const Gs = CS.SDSP_GAUSS; let dev = 0; for (let f = 0; f < 256; f++) dev = Math.max(dev, Math.abs(Gs[255 - f] + Gs[511 - f] + Gs[256 + f] + Gs[f] - 2048));
  ok(dev === 0 && Gs.slice(0, 16).every(v => v === 0) && Gs[511] >= 1295 && Gs[511] <= 1310 && Gs[256] > 360 && Gs[256] < 390, 'the interpolation\'s weights: the four add to 2048, the far tail 0, the centre ' + Gs[511]);
  const D = new CS.SDSP({ add() {} }, { add() {} }, CS.CPU), fill = v => { D.eb.fill(v); D.fhL.fill(v >> 1); D.fhR.fill(v >> 1); };
  D.write(0x7D, 1); D.tick(); for (let i = 0; i < 2; i++) D.tick();
  ok(D.edl === 1, 'the delay set at the buffer\'s turn (EDL ' + D.edl + ')');
  D.write(0x7D, 3); D.tick(); ok(D.edl === 1, 'a new delay waits for the pointer to come round (' + D.edl + ')');
  for (let i = 0; i < 520; i++) D.tick(); ok(D.edl === 3, 'and then takes hold (' + D.edl + ')');
  D.write(0x6C, 0x20); D.write(0x2C, 127); D.write(0x0C, 0);
  [100, 100, 0, 0, 0, 0, 0, 0].forEach((v, i) => D.write(0x0F + 16 * i, v)); fill(30000); D.tick();
  ok(D.o16L < 0, 'two taps adding to 200/128 on a loud echo wrap round (' + D.o16L + ')');
  [0, 0, 0, 0, 0, 0, 100, 100].forEach((v, i) => D.write(0x0F + 16 * i, v)); fill(30000); D.tick();
  ok(D.o16L > 20000, 'the last tap clips instead (' + D.o16L + ')');
}
// the noise: broad; its rate from FLG
{
  const r = play(voice(0, at('sfc_sq'), 440, 0x8F, 0xE0).concat([[0, 0x3D, 1], [0, 0x6C, 0x20 | 28], [0.01, 0x4C, 1]]), 0.3); let z = 0;
  for (let i = S(0.1) + 1; i < S(0.25); i++) if ((r.L[i - 1] < 0) !== (r.L[i] < 0)) z++;
  ok(z / 0.15 > 4000 && pk(r.L, S(0.1), S(0.25)) > 0.05, 'noise at rate 28: ' + Math.round(z / 0.15 / 2) + ' crossings a second (÷2)');
}
// pitch modulation: voice 1's pitch moved by voice 0's output
{
  const base = voice(0, at('sfc_sine'), 6, 0x8F, 0xE0, 0, 0).concat(voice(1, at('sfc_sine'), 440, 0x8F, 0xE0));
  const a = play(base.concat([[0.01, 0x4C, 3]]), 0.6), b = play(base.concat([[0, 0x2D, 2], [0.01, 0x4C, 3]]), 0.6);
  const f1 = freq(a.L, S(0.1), S(0.18)), fb1 = freq(b.L, S(0.1), S(0.18)), fb2 = freq(b.L, S(0.18), S(0.26));
  ok(Math.abs(cents(f1, 440)) < 5 && Math.abs(cents(fb1, fb2)) > 30, 'pitch modulation bends the voice after (' + fb1.toFixed(0) + ' / ' + fb2.toFixed(0) + ' Hz, without: ' + f1.toFixed(0) + ')');
}
// the sequencer: notes key on and off, the kit picks samples by note, a GAIN release fades
{
  const p = CS.newProject('sfc'), s = p.songs[0]; s.len = 6 * 16 * 2; s.loop = -1;
  const kitI = p.insts.findIndex(I => I.layers[0].spc && I.layers[0].spc.kit), ep = p.insts.findIndex(I => I.name === 'E.Piano');
  s.tracks.D1 = { notes: [{ t: 0, d: 20, p: 69, v: 127, i: ep }, { t: 48, d: 20, p: 72, v: 127, i: ep }] };
  s.tracks.D8 = { notes: [{ t: 0, d: 6, p: 36, v: 127, i: kitI }, { t: 24, d: 6, p: 38, v: 127, i: kitI }] };
  const q = CS.normalize(p), r = new CS.Renderer(SR, 1024); r.setProject(q); r.seq.load(CS.compile(q, q.songs[0])); r.seq.start(0);
  const W = []; for (let k = 0; k < 60; k++) W.push(r.seq.frame([]));
  const val = (w, a) => { let v = null; for (let i = 0; i < w.length; i += 2) if (w[i] === a) v = w[i + 1]; return v; };
  const kon = W.map(w => val(w, 0xB004C));
  ok(kon[0] === 0x81 && kon[24] === 0x80 && kon[48] === 0x01, 'key on: both at the start, the kit at step 4, the piano at step 8 (' + [kon[0], kon[24], kon[48]].join(' ') + ')');
  const src = [0, 24].map(k => { let v = null; for (let j = 0; j <= k; j++) { const x = val(W[j], 0xB0074); if (x != null) v = x; } return v; });
  ok(src[0] === 0 && src[1] === 2, 'the kit: C2 the kick (sample 0), D2 the snare (sample 2) (' + src.join(' ') + ')');
  const g = W.map(w => val(w, 0xB0007)).filter(v => v != null);
  ok(g.includes(0xA0 | q.insts[ep].layers[0].spc.rel), 'a note let go fades by the GAIN (its release rate)');
  const eon = W.map(w => val(w, 0xB004D)).filter(v => v != null); ok(eon.length && (eon[0] & 1) && !(eon[0] & 0x80), 'echo for the piano, not the kit');
  const edl = W.map(w => val(w, 0xB007D)).filter(v => v != null); ok(edl[0] === CS.ECHO_DEF.edl, 'the song\'s echo delay written (' + edl[0] + ')');
  const ram = CS.sfcRam(q, q.songs[0]); ok(ram.all < CS.SPC_RAM && ram.smp > 0, 'the sound RAM: ' + (ram.all / 1024).toFixed(1) + ' KB of 64');
}
console.log(bad ? bad + ' failed' : 'all ok'); process.exit(bad ? 1 : 0);
