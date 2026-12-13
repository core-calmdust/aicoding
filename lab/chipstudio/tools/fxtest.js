// CHIP STUDIO test: the effects added in phase 5 (volume slide, fine pitch, note slide, the pulse sweep, the DPCM
// start / delta counter and the retrigger), checked on the register writes the sequencer makes.
//   node lab/chipstudio/tools/fxtest.js
const L = require('./load.js'); const CS = L.load();
const writes = (fn, frames) => {
  const p = CS.newProject(), s = p.songs[0]; s.len = frames || 64; s.loop = -1; s.tracks = {};
  p.samples = [{ name: 'k', data: Array.from({ length: 257 }, (_, i) => (i * 37) & 255), rate: 15, loop: false, dac: 64 }];
  p.insts.push({ name: 'flat', color: '#fff', layers: [{ from: 0 }] }); const flat = p.insts.length - 1;
  fn(s, flat);
  return CS.songFrames(p, s).out;
};
const reg = (fr, a) => { let v = null; for (let i = 0; i < fr.length; i += 2) if (fr[i] === a) v = fr[i + 1]; return v; };
const regs = (F, a) => F.map(f => reg(f, a));
const per = (F, lo, hi) => { let L0 = null, H0 = null; return F.map(f => { const l = reg(f, lo), h = reg(f, hi); if (l != null) L0 = l; if (h != null) H0 = h; return L0 == null ? null : L0 | ((H0 & 7) << 8); }); };
const ok = [];
// volume slide: down one step every frame (-8 eighths a frame), from 15
{
  const F = writes((s, I) => { s.tracks.P1 = { notes: [{ t: 0, d: 40, p: 60, v: 127, i: I, fx: { vsl: -8 } }] }; });
  const v = regs(F, 0x4000).slice(0, 12).map(x => x == null ? null : x & 15);
  let last = 15, mono = true, n = 0; for (const x of v) if (x != null) { if (x > last) mono = false; last = x; n++; }
  ok.push(['volume slide falls every frame', mono && last <= 5 && n >= 8]);
}
// fine pitch: +8/16 semitone raises the note (a shorter period) by half a semitone
{
  const A = per(writes((s, I) => { s.tracks.P1 = { notes: [{ t: 0, d: 20, p: 60, v: 127, i: I }] }; }), 0x4002, 0x4003)[2];
  const B = per(writes((s, I) => { s.tracks.P1 = { notes: [{ t: 0, d: 20, p: 60, v: 127, i: I, fx: { fine: 8 } }] }; }), 0x4002, 0x4003)[2];
  ok.push(['fine pitch: half a semitone up', Math.abs(A / B - Math.pow(2, 0.5 / 12)) < 0.004]);
}
// note slide: up 7 semitones at 1 semitone a frame, then it stays
{
  const P = per(writes((s, I) => { s.tracks.P1 = { notes: [{ t: 0, d: 30, p: 60, v: 127, i: I, fx: { ns: 7, nss: 16 } }] }; }), 0x4002, 0x4003);
  const A = per(writes((s, I) => { s.tracks.P1 = { notes: [{ t: 0, d: 30, p: 67, v: 127, i: I }] }; }), 0x4002, 0x4003)[2];
  ok.push(['note slide climbs frame by frame', P[1] > P[2] && P[2] > P[3]]);
  ok.push(['note slide lands 7 semitones up', P[12] === A]);
}
// the hardware sweep: $4001 written at the note, its period written once, then left to the chip
{
  const F = writes((s, I) => { s.tracks.P1 = { notes: [{ t: 0, d: 30, p: 72, v: 127, i: I, fx: { sw: 0x79, vd: 8, vs: 16 } }, { t: 32, d: 10, p: 72, v: 127, i: I }] }; });
  const sw = regs(F, 0x4001), lo = regs(F, 0x4002);
  ok.push(['sweep: $4001 = $F9 at the note', sw[0] === 0xF9]);
  ok.push(['sweep: no period writes while it sweeps (even with vibrato)', lo.slice(1, 30).every(x => x == null)]);
  ok.push(['sweep: the next note turns it off and writes its period', sw[32] === 0x08 && lo[32] != null]);
}
// DPCM: start 2 × 64 bytes in, delta counter 100
{
  const F = writes((s) => { s.tracks.DPCM = { notes: [{ t: 0, d: 10, p: 0, v: 127, i: 0, fx: { doff: 2, dz: 100 } }, { t: 20, d: 10, p: 0, v: 127, i: 0 }] }; });
  ok.push(['DPCM start offset', reg(F[0], 0x4012) === 2 && reg(F[0], 0x4013) === 16 - 8]);
  ok.push(['DPCM delta counter', reg(F[0], 0x4011) === 100 && reg(F[20], 0x4011) === 64]);
}
// retrigger: a DPCM sample every 4 frames while the note lasts; a pulse note restarts its volume macro
{
  const F = writes((s) => { s.tracks.DPCM = { notes: [{ t: 0, d: 16, p: 0, v: 127, i: 0, fx: { rtg: 4 } }] }; });
  const starts = F.map((f, i) => f.some((x, j) => j % 2 === 0 && x === 0x4015 && f[j + 1] === 0x1F) ? i : -1).filter(i => i >= 0);
  ok.push(['DPCM retrigger every 4 frames', JSON.stringify(starts.slice(0, 4)) === '[0,4,8,12]']);
  const G = writes((s, I) => { s.tracks.P1 = { notes: [{ t: 0, d: 30, p: 60, v: 127, i: 0, fx: { rtg: 6 } }] }; });
  const v = regs(G, 0x4000).map(x => x == null ? null : x & 15); let cur = null; const vv = v.map(x => (x != null ? (cur = x) : cur));
  ok.push(['pulse retrigger restarts the volume macro', vv[6] === vv[0] && vv[12] === vv[0] && vv[5] !== vv[0]]);
}
// effects a channel cannot play are left out
ok.push(['sweep only on the 2A03 pulses', CS.fxMore({ sw: 0x79 }, 'vpulse') === null && CS.fxMore({ sw: 0x79 }, 'pulse').sw === 0x79]);
let bad = 0; for (const [n, v] of ok) { console.log((v ? 'ok  ' : 'FAIL') + ' ' + n); if (!v) bad++; }
process.exit(bad ? 1 : 0);
