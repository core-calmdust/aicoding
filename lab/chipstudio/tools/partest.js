// BIT8YTE test: [12-17 こあ「任意のパラメータをオートメーション」] the parameter lines (track.auto['p:<path>'],
// CS.PARAMS): the knob's value moving frame by frame for the channel's notes (the 2A03 duty over its macro, the SID's
// cutoff and pulse width, an FM operator's level), only on that channel and without changing the instrument, kept by
// normalize, the arrange window's block edits and the trim; a path the channel's kind has not is not played.
//   node lab/chipstudio/tools/partest.js
'use strict';
const CS = require('./load.js').load();
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++; };
// the register writes of n frames (the sequencer as the page plays it)
function frames(p, n) {
  const q = CS.normalize(CS.clone(p)), r = new CS.Renderer(44100, 1024); r.setProject(q); r.seq.load(CS.compile(q, q.songs[0])); r.seq.start(0);
  const W = []; for (let k = 0; k < n; k++) W.push(r.seq.frame([])); return W;
}
// a register's value each frame (the last written, held between writes)
const reg = (W, a, f) => { let cur = null; return W.map(w => { for (let i = 0; i < w.length; i += 2) if (w[i] === a) cur = f ? f(w[i + 1]) : w[i + 1]; return cur; }); };

// the registry: every entry a range, a step, a name; paths unique per channel kind
{
  const seen = new Set(); let dup = 0, badE = 0;
  for (const e of CS.PARAMS) { for (const k of e.kinds) { const id = k + '|' + e.p; if (seen.has(id)) dup++; seen.add(id); } if (!(e.hi > e.lo) || !(e.st >= 1) || !e.n) badE++; }
  ok(!dup && !badE && CS.PARAMS.length > 60, `registry: ${CS.PARAMS.length} parameters, none twice for a kind, each with a range and name`);
  ok(CS.parDef('p:d', 'P1').hi === 3 && CS.parDef('p:d', 'V1').hi === 7, 'the duty: 0-3 on the 2A03 pulse, 0-7 on the VRC6 pulse (its kind\'s range)');
  ok(CS.autoFits('p:sid.fc', 'C1') && !CS.autoFits('p:sid.fc', 'P1') && !CS.autoFits('p:nothing', 'P1'), 'autoFits: a parameter only where its knob is');
}
// the 2A03 duty: the line moves it, over the zone's duty macro
{
  const p = CS.normalize(CS.clone(CS.newProject())), s = p.songs[0];
  for (const id in s.tracks) s.tracks[id].notes = [];
  s.len = 240; s.loop = -1; s.tracks.P1 = { notes: [{ t: 0, d: 220, p: 69, v: 127, i: 0 }] };
  for (const L of p.insts[0].layers) L.duty = CS.mac([1]);   // (a macro holding 25 %, in every velocity zone)
  const base = reg(frames(p, 120), 0x4000, v => v >> 6);
  ok(base[60] === 1, 'without a line the macro sets the duty (' + base[60] + ')');
  s.tracks.P1.auto = { 'p:d': [[0, 0], [90, 3]] };
  const d = reg(frames(p, 120), 0x4000, v => v >> 6);
  ok(d[5] === 0 && d[45] === 2 && d[100] === 3, `the line moves the duty over the macro (${d[5]} → ${d[45]} → ${d[100]})`);
  ok(p.insts[0].layers.every(L => L.duty.v[0] === 1), 'the instrument itself is not changed');
  // the same instrument on another channel keeps its own duty
  s.tracks.P2 = { notes: [{ t: 0, d: 220, p: 64, v: 127, i: 0 }] };
  const d2 = reg(frames(p, 120), 0x4004, v => v >> 6);
  ok(d2[100] === 1, 'another channel playing the instrument keeps its own value (' + d2[100] + ')');
}
// the SID: the cutoff (the filter's owner reads it) and the pulse width
{
  const p = CS.newProject('c64'), s = p.songs[0]; s.len = 200; s.loop = -1;
  p.insts.push({ kind: 'sid', name: 'Filt', layers: [CS.layer({ sid: Object.assign({}, CS.SID_DEF, { w: 4, a: 0, d: 0, s: 15, r: 0, flt: 1, fc: 1024, fmode: 1, pw: 2048 }), vol: CS.mac([15]) })] });
  const ii = p.insts.length - 1;
  s.tracks.C1 = { notes: [{ t: 0, d: 190, p: 57, v: 127, i: ii }], auto: { 'p:sid.fc': [[0, 200], [100, 1800]], 'p:sid.pw': [[0, 512]] } };
  const W = frames(p, 150), hi = reg(W, 0xF0016), pw = reg(W, 0xF0003);
  const at = t => Math.round(CS.autoAt(s.tracks.C1.auto['p:sid.fc'], t) / 8) * 8 >> 3;
  ok(hi[2] === at(2) && hi[50] === Math.round(1000 / 8) && hi[120] === 1800 >> 3, `the cutoff follows its line (${hi[2] * 8} → ${hi[50] * 8} → ${hi[120] * 8})`);
  ok(pw[10] === 512 >> 8, 'the pulse width stands at the line (' + (pw[10] << 8) + ')');
  ok(p.insts[ii].layers[0].sid.fc === 1024, 'the SID instrument keeps its cutoff');
}
// an FM operator's level (the MD): the modulator's TL moving changes the brightness
{
  const p = CS.newProject('md'), s = p.songs[0]; s.len = 200; s.loop = -1; const ii = p.insts.findIndex(I => I.kind === 'fm4');
  s.tracks.Y1 = { notes: [{ t: 0, d: 190, p: 57, v: 127, i: ii }], auto: { 'p:fm.ops.0.tl': [[0, 0], [100, 100]] } };
  const W = frames(p, 150), tl = reg(W, 0x90040 + CS.FM4_SLOT_OF[0] * 4);
  ok(tl[3] != null && tl[120] > tl[3] + 80, `OP1's total level follows its line (${tl[3]} → ${tl[120]})`);
}
// kept: normalize (a parameter of no knob dropped), the block edits, the trim (a flat parameter line stays)
{
  const p = CS.normalize(CS.clone(CS.newProject())), s = p.songs[0];
  s.tracks.P1 = { notes: [], auto: { 'p:d': [[0, 2.4], [10, 9]], 'p:nothing': [[0, 1]] } };
  const q = CS.normalize(CS.clone(p)), A = q.songs[0].tracks.P1.auto;
  ok(A['p:d'] && A['p:d'][1][1] === 3 && !A['p:nothing'], 'normalize: kept within its range, a parameter of no knob dropped (' + JSON.stringify(A) + ')');
  const tr = { auto: { 'p:d': [[0, 1], [50, 1], [100, 1]] } }; CS.autoTrim(tr);
  ok(tr.auto && tr.auto['p:d'] && tr.auto['p:d'].length >= 1, 'autoTrim: a flat parameter line stays (only the − of the list takes it out)');
  const tr2 = { auto: { vol: [[0, 100], [50, 100]] }, mix: 100 }; CS.autoTrim(tr2);
  ok(!tr2.auto, 'autoTrim: a flat volume line at the fader is still none');
}
{
  const p = CS.normalize(CS.clone(CS.newProject())), s = p.songs[0]; s.len = 16 * 16 * 4;
  for (const id in s.tracks) s.tracks[id].notes = [];
  s.tracks.P1 = { notes: [{ t: 0, d: 10, p: 60, v: 100, i: 0 }], auto: { 'p:d': [[0, 0], [96, 3]] } };
  const bar = s.bar * s.t16, B = CS.arr.grab(s, ['P1'], 0, bar); CS.arr.paste(s, B, ['P2'], 2 * bar);
  const P = s.tracks.P2.auto && s.tracks.P2.auto['p:d'];
  const nr = (a, b) => Math.abs(a - b) < 0.6;
  ok(P && CS.autoAt(P, 2 * bar) === 0 && nr(CS.autoAt(P, 2 * bar + 48), CS.autoAt(s.tracks.P1.auto['p:d'], 48)) && nr(CS.autoAt(P, 4 * bar), 3) && CS.autoAt(P, 2 * bar - 10) === 0, 'a block copied carries the parameter line to another channel (' + JSON.stringify(P) + ')');
}
// a parameter line on a channel whose kind has not the knob: not played (compile leaves it out)
{
  const p = CS.normalize(CS.clone(CS.newProject())), s = p.songs[0]; s.len = 100;
  s.tracks.TRI = { notes: [{ t: 0, d: 50, p: 60, v: 100, i: 0 }], auto: { 'p:d': [[0, 1]] } };
  const c = CS.compile(p, s); ok(!(c.auto.TRI && c.auto.TRI.par), 'the triangle has no duty: its line is not played');
}
// parInst: copied along the paths only, the rest shared
{
  const base = { fm: { alg: 1, ops: [{ tl: 1 }, { tl: 2 }] }, fdsw: [[1, 2]], duty: { v: [1] } }, o = CS.parInst(base, [['fm', 'ops', 1, 'tl'], ['nope', 'x']], [77, 5]);
  ok(o.fm.ops[1].tl === 77 && base.fm.ops[1].tl === 2 && o.fm.ops[0] === base.fm.ops[0] && o.fdsw === base.fdsw && !('nope' in o), 'parInst: copy-on-write along the path, the rest shared, a missing path skipped');
}
console.log(bad ? bad + ' FAIL' : 'all ok'); process.exit(bad ? 1 : 0);
