// CHIP STUDIO test: FamiTracker instrument files (.fti). Every demo instrument on every channel kind is written as a
// .fti, read back, and a phrase played with both is compared register write by register write. The bytes are checked
// against the layout FamiTracker writes, and broken files must be refused.
//   node lab/chipstudio/tools/ftitest.js
const L = require('./load.js'); const CS = L.load();
let fail = 0; const ok = (c, m) => { if (!c) { fail++; console.log('FAIL', m); } };
const P = CS.newProject(); P.chips = { VRC6: true, VRC7: true, FDS: true, MMC5: true, N163: 4, '5B': true };
const CHS = CS.channels(P).filter(c => c.kind !== 'dpcm');
const seen = new Set();
const regs = (proj, song) => CS.songFrames(proj, song).out.map(w => w.join(','));
function play(I, ch) {
  const p = JSON.parse(JSON.stringify(P)); p.insts = [I]; const s = p.songs[0]; s.len = 96 * 2; s.loop = 0; s.tracks = {};
  const base = ch.kind === 'noise' ? 6 : ch.kind === 'tri' || ch.kind === 'saw' ? 40 : 60;
  s.tracks[ch.id] = { notes: [0, 5, 7, 12].map((o, k) => ({ t: k * 40, d: k === 3 ? 60 : 30, p: base + o, v: 100, i: 0 })) };
  return regs(CS.normalize(p), p.songs[0]);
}
for (const ch of CHS) {
  for (const I0 of P.insts) {
    if (!CS.instFits(I0, ch.kind) || seen.has(I0.name + ch.chip + ch.kind)) continue; seen.add(I0.name + ch.chip + ch.kind);
    // one zone: a .fti holds one; what a tracker instrument cannot hold is taken out first (the writer warns of it)
    const I = JSON.parse(JSON.stringify(I0)); I.layers = [I.layers[0]]; const Ly = I.layers[0];
    Ly.cspd = 1; Ly.cdir = 0; Ly.env = 0; if (ch.kind === 'fm') { Ly.vol = Ly.arp = Ly.pit = Ly.duty = null; Ly.sus = false; }
    if (Ly.fdsw && Ly.fdsw.length > 1) Ly.fdsw = [Ly.fdsw[0]]; if (Ly.fmod) Ly.fmod.rel = false;
    const W = CS.fti.write(I, 0, ch), R = CS.fti.read(W.file, ch.kind), W2 = CS.fti.write(R.inst, 0, ch);
    const same = W.file.length === W2.file.length && W.file.every((b, k) => b === W2.file[k]);
    const A = play(I, ch), B = play(R.inst, ch); let bad = 0, first = '';
    for (let f = 0; f < Math.max(A.length, B.length); f++) if (A[f] !== B[f]) { if (!bad) { const a = (A[f] || '').split(','), b = (B[f] || '').split(','); let k = 0; while (k < a.length && a[k] === b[k]) k++; k -= k % 2; first = 'frame ' + f + '\n   ' + a.slice(k, k + 24) + '\n   ' + b.slice(k, k + 24); } bad++; }
    console.log(ch.id.padEnd(4), I0.name.padEnd(14), W.type.padEnd(9), String(W.file.length).padStart(5), 'B', bad ? 'DIFF ' + bad : 'same', same ? '' : 'bytes differ', W.warn.join(','), R.warn.join(','));
    if (bad) console.log('  ', first);
    ok(!bad, ch.id + ' ' + I0.name + ' sound'); ok(same, ch.id + ' ' + I0.name + ' bytes twice'); ok(R.inst.kind === CS.famOf(ch.kind), ch.id + ' family ' + R.inst.kind);
  }
}
// the layout: a 2A03 instrument with a volume macro (loop 1, release 2) and nothing else
{
  const I = { name: 'Ab', kind: 'pulse', layers: [CS.layer({ name: 'Normal', vol: { v: [15, 12, 8, 4], loop: 1, rel: 2 }, arp: null, pit: null, duty: null, d: 0, cspd: 1, cdir: 0 })] };
  const u = CS.fti.write(I, 0, CHS[0]).file, h = String.fromCharCode(...u.slice(0, 6));
  const i32 = o => u[o] | u[o + 1] << 8 | u[o + 2] << 16 | u[o + 3] << 24;
  ok(h === 'FTI2.4', 'header ' + h); ok(u[6] === 1, 'type 2A03'); ok(i32(7) === 2 && u[11] === 65 && u[12] === 98, 'name');
  ok(u[13] === 5 && u[14] === 1, 'macro count, volume on'); ok(i32(15) === 4 && i32(19) === 1 && i32(23) === 2 && i32(27) === 0, 'volume count loop release setting');
  ok([...u.slice(31, 35)].join() === '15,12,8,4', 'volume values'); ok(u[35] === 0 && u[36] === 0 && u[37] === 0 && u[38] === 0, 'other macros off');
  ok(i32(39) === 0 && i32(43) === 0 && u.length === 47, 'no DPCM keys or samples, length ' + u.length);
  // a DPCM key in a 2A03 file becomes one of our samples
  const v = Array.from(u.slice(0, 39)); const push32 = x => v.push(x & 255, (x >> 8) & 255, (x >> 16) & 255, (x >>> 24) & 255);
  push32(1); v.push(37, 1, 0x80 | 12, 64); push32(1); push32(0); push32(4); v.push(...'kick'.split('').map(c => c.charCodeAt(0))); push32(3); v.push(0x55, 0xAA, 0x0F);
  const R = CS.fti.read(Uint8Array.from(v), 'pulse');
  ok(R.samples.length === 1 && R.samples[0].rate === 12 && R.samples[0].loop && R.samples[0].dac === 64 && R.samples[0].data.join() === '85,170,15', 'DPCM key → sample ' + JSON.stringify(R.samples));
  ok(R.inst.layers[0].vol.v.join() === '15,12,8,4' && R.inst.layers[0].vol.loop === 1 && R.inst.layers[0].vol.rel === 2, 'volume back');
  // refused: not a .fti, a newer version, cut off
  const bad = (b, m) => { let e = null; try { CS.fti.read(b, 'pulse'); } catch (x) { e = x; } ok(e && /^FTI:/.test(e.message), m + ' refused ' + (e && e.message)); };
  bad(Uint8Array.from([1, 2, 3, 4, 5, 6, 7]), 'not FTI'); bad(Uint8Array.from([70, 84, 73, 51, 46, 48, 1]), 'version 3.0'); bad(u.slice(0, 30), 'cut off');
  // several zones: the edited one is written, with a warning
  const J = JSON.parse(JSON.stringify(P.insts[1])); J.layers.push(Object.assign({}, J.layers[0], { name: 'Soft' }));
  ok(CS.fti.write(J, 1, CHS[0]).warn.includes('ftiZone'), 'zone warning');
}
console.log(fail ? fail + ' FAIL' : 'all same');
process.exit(fail ? 1 : 0);
