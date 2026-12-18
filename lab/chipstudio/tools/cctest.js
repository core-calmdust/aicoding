// BIT8YTE test: [12-17 こあ「オートメーションに MIDI の CC も好きにセット、定番のものは標準でその通りに」] each line's MIDI
// controller (track.cc, CS.ccOf): the standard ones (CC 7 / 11 / 1 / 10, the bend wheel, the GM2 sound controllers on
// the sound's knobs), kept by normalize only where it differs; a controller's value read onto the line's range and
// back; the MIDI file export writing each line as its controller (or leaving it out); automation recording routing a
// controller to every line set to it (autorec.js).
//   node lab/chipstudio/tools/cctest.js
'use strict';
const CS = require('./load.js').load(), fs = require('fs'), path = require('path'), vm = require('vm');
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++; };

// the standard controllers
ok(CS.ccOf(null, 'vol') === 7 && CS.ccOf(null, 'exp') === 11 && CS.ccOf(null, 'mod') === 1 && CS.ccOf(null, 'pan') === 10 && CS.ccOf(null, 'pb') === CS.CC_PB, 'standard: VOL 7, EXP 11, MOD 1, PAN 10, PB the bend wheel');
ok(CS.ccOf(null, 'p:sid.fc') === 74 && CS.ccOf(null, 'p:sid.res') === 71 && CS.ccOf(null, 'p:sid.a') === 73 && CS.ccOf(null, 'p:sid.r') === 72 && CS.ccOf(null, 'p:fmod.depth') === 77, 'standard: SID cutoff 74, resonance 71, attack 73, release 72; FDS mod depth 77');
ok(CS.ccOf(null, 'p:fm.ops.0.tl') === -1 && CS.ccOf(null, 'p:d') === -1, 'a knob with no standard controller: none');
ok(Object.keys(CS.CC_STD).every(k => CS.autoR(k)), 'every standard entry names a real line');
ok(CS.ccOf({ cc: { vol: 20 } }, 'vol') === 20 && CS.ccOf({ cc: { vol: 125 } }, 'vol') === 7 && CS.ccOf({ cc: { vol: -1 } }, 'vol') === -1, 'track.cc wins; 120-127 (channel mode) not taken');
ok(CS.ccName(7) === 'Volume' && CS.ccName(74) === 'Cutoff' && CS.ccName(40) === 'LSB 8' && CS.ccName(3) === '' && CS.ccLabel(CS.CC_PB) === 'PB' && CS.ccLabel(-1) === '—', 'names and labels');
// normalize: only what differs, and only for lines that exist
{
  const tr = { notes: [], cc: { vol: 7, exp: 20, 'p:sid.fc': 74, 'p:sid.res': 30, pb: -1, nope: 5, mod: 300 } }; CS.autoClean(tr);
  ok(JSON.stringify(tr.cc) === JSON.stringify({ exp: 20, 'p:sid.res': 30, pb: -1 }), 'autoClean keeps only the changed ones (' + JSON.stringify(tr.cc) + ')');
  const t2 = { notes: [], cc: { vol: 7 } }; CS.autoClean(t2); ok(!('cc' in t2), 'all standard: track.cc dropped');
  const p = CS.newProject(), s = p.songs[0]; s.tracks.P1 = { notes: [], cc: { vol: 21, exp: 11 } };
  const q = CS.normalize(CS.clone(p)); ok(JSON.stringify(q.songs[0].tracks.P1.cc) === '{"vol":21}', 'normalize keeps it through save / load');
}
// values in and out
{
  const near = (a, b, e) => Math.abs(a - b) <= (e || 0.51);
  ok(near(CS.ccIn('vol', 'P1', 100), 100) && near(CS.ccIn('exp', 'P1', 127), 100) && near(CS.ccIn('mod', 'P1', 64), 64), 'in: CC 7 100 = fader 100 %, CC 11 127 = 100 %, mod as is');
  ok(CS.ccIn('pan', 'P1', 0) === -100 && CS.ccIn('pan', 'P1', 64) === 0 && CS.ccIn('pan', 'P1', 127) === 100, 'in: pan from the middle (0 / 64 / 127 → L100 / C / R100)');
  ok(CS.ccIn('pb', 'P1', 0, true) === -100 && CS.ccIn('pb', 'P1', 8192, true) === 0 && CS.ccIn('pb', 'P1', 16383, true) === 100, 'in: the bend wheel');
  ok(CS.ccIn('p:sid.fc', 'C1', 127) === 2047, 'in: a knob across its range (CUT 0-2047: 127 → 2047, within the range)');
  ok(CS.ccIn('p:sid.fc', 'C1', 0) === 0 && CS.ccIn('p:sid.fc', 'C1', 64) % 8 === 0, 'in: a knob in its steps');
  ok(near(CS.ccIn('p:fm.ops.0.dt', 'Y1', 0), -3) && near(CS.ccIn('p:fm.ops.0.dt', 'Y1', 64), 0), 'in: a ± knob from the middle');
  ok(CS.ccIn('vol', 'P1', 64, true) > 0 && CS.ccIn('p:sid.fc', 'C1', 16383, true) > 2000, 'in: the bend wheel on a one-way line: across its range');
  let rt = true; for (let v = 0; v < 128; v++) for (const [k, id] of [['vol', 'P1'], ['exp', 'P1'], ['mod', 'P1'], ['pan', 'P1']]) if (CS.ccOut(k, id, CS.ccIn(k, id, v)) !== v) rt = false;
  ok(rt, 'out(in(v)) = v for VOL, EXP, MOD, PAN, every value 0-127');
  let rb = true; for (let v = 0; v < 16384; v += 37) if (Math.abs(CS.ccOut('pb', 'P1', CS.ccIn('pb', 'P1', v, true), true) - v) > 1) rb = false; ok(rb, 'the bend: out(in(v)) within 1');
}
// the MIDI file: each line as its controller
const evs = bin => {   // every channel message of every track: [tick, status, a, b]
  const u = bin, o = []; let p = 14;
  while (p + 8 <= u.length) {
    const len = (u[p + 4] << 24 | u[p + 5] << 16 | u[p + 6] << 8 | u[p + 7]) >>> 0; let q = p + 8; const end = q + len; let t = 0, run = 0;
    const vlq = () => { let v = 0, c; do { c = u[q++]; v = (v << 7) | (c & 127); } while (c & 128); return v; };
    while (q < end) { t += vlq(); let st = u[q]; if (st < 0x80) st = run; else { q++; if (st < 0xF0) run = st; }
      if (st === 0xFF) { q++; const n = vlq(); q += n; } else if (st === 0xF0 || st === 0xF7) { const n = vlq(); q += n; }
      else { const hi = st & 0xF0, a = u[q++], b = hi === 0xC0 || hi === 0xD0 ? 0 : u[q++]; o.push([t, hi, a, b]); } }
    p = end;
  }
  return o;
};
{
  const p = CS.newProject(), s = p.songs[0]; for (const id in s.tracks) s.tracks[id].notes = []; s.len = 192; s.loop = -1;
  s.tracks.P1 = { notes: [{ t: 0, d: 96, p: 60, v: 100, i: 0 }], auto: { vol: [[0, 100], [96, 50]], exp: [[0, 100], [96, 20]] } };
  let E = evs(CS.smf.write(p, s));
  const cc = n => E.filter(e => e[1] === 0xB0 && e[2] === n);
  ok(cc(7).length > 5 && cc(11).length > 5, 'standard: the volume line as CC 7, expression as CC 11 (' + cc(7).length + ', ' + cc(11).length + ')');
  s.tracks.P1.cc = { vol: 20, exp: -1 }; E = evs(CS.smf.write(p, s));
  ok(!cc(7).length && cc(20).length > 5 && !cc(11).length, 'set: the volume line as CC 20, expression left out');
  ok(cc(20).some(e => e[3] === 50) && cc(20)[0][3] === 100, 'CC 20 carries the line (100 → 50)');
  s.tracks.P1.cc = { vol: CS.CC_PB }; E = evs(CS.smf.write(p, s));
  ok(E.some(e => e[1] === 0xE0) && !E.some(e => e[1] === 0xB0 && e[2] === 101), 'the volume on the bend wheel: pitch bend messages, no bend-range RPN');
  // a sound's knob: the SID's cutoff as CC 74 (standard), then as CC 30
  const q = CS.newProject('c64'), t = q.songs[0]; for (const id in t.tracks) t.tracks[id].notes = []; t.len = 192; t.loop = -1;
  t.tracks.C1 = { notes: [{ t: 0, d: 96, p: 60, v: 100, i: 0 }], auto: { 'p:sid.fc': [[0, 0], [96, 2047]] } };
  E = evs(CS.smf.write(q, t));
  ok(cc(74).length > 5 && cc(74)[cc(74).length - 1][3] === 127, 'a knob line: the SID cutoff as CC 74, up to 127');
  t.tracks.C1.cc = { 'p:sid.fc': 30 }; E = evs(CS.smf.write(q, t)); ok(!cc(74).length && cc(30).length > 5, '… set to CC 30');
}
// recording: a controller writes every line of the picked channel set to it
{
  const src = fs.readFileSync(path.join(__dirname, '../js/ui/autorec.js'), 'utf8'), sb = { window: { CS }, CS, performance: { now: () => Date.now() } }; vm.createContext(sb); vm.runInContext(src, sb);
  const p = CS.newProject('c64'), s = p.songs[0]; s.tracks.C1 = { notes: [], auto: { 'p:sid.fc': [[0, 100]] }, cc: { exp: 74 } };
  const app = { S: { ch: 'C1', autoRec: 'latch' }, playing: true, pend: null, song: () => s, track: id => s.tracks[id || 'C1'], livePos: () => 30, begin() { this.pend = 1; }, commit() {}, sendSong() {}, roll: {}, refreshTracks() {} };
  const R = new sb.window.StudioAutoRec(app);
  ok(R.cc(74, 127) === true, 'CC 74 moved: written');
  const L = s.tracks.C1.auto; ok(L['p:sid.fc'].some(q => q[0] === 30 && q[1] >= 2040) && L.exp && L.exp.some(q => q[0] === 30 && q[1] === 100), 'both lines set to CC 74 written (the cutoff to the top, EXP to 100 %)');
  ok(R.cc(7, 64) === true && L.vol && L.vol.some(q => q[0] === 30 && q[1] === 64), 'CC 7: the volume line');
  ok(R.cc(11, 64) === false, 'CC 11, now set to nothing here: not written');
  ok(R.bend(16383) === true && L.pb && L.pb.some(q => q[0] === 30 && q[1] === 100), 'the bend wheel: the bend line');
  s.tracks.C1.cc.pb = -1; ok(R.bend(0) === false, 'the bend set to none: the wheel writes nothing');
}
console.log(bad ? bad + ' FAIL' : 'all ok'); process.exit(bad ? 1 : 0);
