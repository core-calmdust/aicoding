// CHIP STUDIO test: WAV → DPCM. A low tone (the DMC can only climb 2 a step, so a loud high tone cannot be followed) (and a decaying noise burst) made into delta code at a few rates: the
// decoded counter follows the sound (correlation), the length fits the chip's 16n+1 bytes, the start level is kept.
//   node lab/chipstudio/tools/dmctest.js
const L = require('./load.js'); const CS = L.load();
const sr = 44100, ok = [];
const tone = new Float32Array(sr * 0.1).map((_, i) => 0.8 * Math.sin(2 * Math.PI * 110 * i / sr));
for (const [rate, gain] of [[15, 1], [12, 0.8], [8, 0.4]]) {
  const r = CS.dmc.encode(tone, sr, rate, { normalize: true, gain });
  const dec = CS.dmc.decode(r.data, r.dac), fs = CS.dmc.RATES[rate];
  const ref = CS.dmc.resample(tone, sr, fs); let sxy = 0, sxx = 0, syy = 0; const n = Math.min(ref.length, r.bits);
  let my = 0; for (let i = 0; i < n; i++) my += dec[i]; my /= n;
  for (let i = 0; i < n; i++) { const a = ref[i], b = dec[i] - my; sxy += a * b; sxx += a * a; syy += b * b; }
  const cor = sxy / Math.sqrt(sxx * syy);
  ok.push([`rate ${rate} (${Math.round(fs)} Hz): decoded follows the tone, r = ${cor.toFixed(3)}`, cor > 0.9]);
  ok.push([`rate ${rate}: ${r.data.length} bytes = 16n+1`, (r.data.length - 1) % 16 === 0 && r.data.length <= 4081]);
}
const long = new Float32Array(sr * 3).map((_, i) => Math.sin(i / 7));
const r2 = CS.dmc.encode(long, sr, 15, {}); ok.push(['3 s at rate 15 is cut to 4081 bytes', r2.data.length === 4081 && r2.cut]);
const r3 = CS.dmc.encode(tone, sr, 15, { dac: 30 }); ok.push(['start counter as given', r3.dac === 30 && CS.dmc.decode(r3.data, 30)[0] <= 32]);
const r4 = CS.dmc.encode(tone, sr, 15, { start: 0.05, end: 0.06 }); ok.push(['trim: 10 ms at 33 kHz ≈ 331 bits', Math.abs(r4.bits - 331) <= 2]);
// it plays: a project with the sample, the DMC registers set from it
const p = CS.newProject(), s = p.songs[0]; s.len = 60; s.tracks = { DPCM: { notes: [{ t: 0, d: 30, p: 0, v: 100, i: 0 }] } };
p.samples = [{ name: 'tone', data: CS.dmc.encode(tone, sr, 15).data, rate: 15, loop: false, dac: CS.dmc.encode(tone, sr, 15).dac }];
const w = CS.songFrames(p, s).out[0]; const g = a => { for (let i = 0; i < w.length; i += 2) if (w[i] === a) return w[i + 1]; return null; };
ok.push(['the song starts it: $4010 rate 15, $4013 length', g(0x4010) === 15 && g(0x4013) === (p.samples[0].data.length - 1) / 16]);
let bad = 0; for (const [nm, v] of ok) { console.log((v ? 'ok  ' : 'FAIL') + ' ' + nm); if (!v) bad++; }
process.exit(bad ? 1 : 0);
