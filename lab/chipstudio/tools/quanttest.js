// BIT8YTE test: the quantize (js/core/qplan.js). Notes land on the grid (straight, triplet, swung, through tempo changes
// and grooves), the strength moves them part of the way, the range leaves far-off notes alone, the ends follow only
// when asked, a note never ends up shorter than a frame nor before the song's start, and notes already on the grid
// stay as they are.
//   node lab/chipstudio/tools/quanttest.js
const L = require('./load.js'); const CS = L.load();
let fail = 0; const ok = (c, m) => { console.log((c ? 'ok  ' : 'FAIL') + ' ' + m); if (!c) fail++; };
const J = x => JSON.stringify(x);
const song = (t16, extra) => Object.assign(CS.newSong('q'), { t16, bar: 16, len: 16 * t16 * 8 }, extra || {});
const N = (t, d, p) => ({ t, d, p: p || 60, v: 100, i: 0 });
// straight 1/16 at 6 frames a 16th
{
  const s = song(6), tm = CS.TM(s), ns = [N(1, 5), N(4, 4), N(14, 3), N(24, 6)];
  const n = CS.quantize(ns, tm, 1, { str: 100, end: 1 });
  ok(J(ns.map(x => x.t)) === J([0, 6, 12, 24]), 'starts on the 16ths (' + ns.map(x => x.t) + ')');
  ok(ns.every(x => x.d % 6 === 0 && x.d >= 6), 'ends on the 16ths, at least one step long (' + ns.map(x => x.d) + ')');
  ok(n === 3, 'the note on the grid already is left (' + n + ' changed)');
  ok(CS.quantize(ns, tm, 1, { end: 1 }) === 0, 'again: nothing moves');
}
// lengths kept when the ends are off
{
  const s = song(6), tm = CS.TM(s), ns = [N(2, 5), N(16, 7)];
  CS.quantize(ns, tm, 1, { end: 0 }); ok(J(ns.map(x => [x.t, x.d])) === J([[0, 5], [18, 7]]), 'end off: starts move, lengths kept');
}
// strength
{
  const s = song(6), tm = CS.TM(s), ns = [N(4, 6), N(20, 6)];
  CS.quantize(ns, tm, 1, { str: 50, end: 0 }); ok(J(ns.map(x => x.t)) === J([5, 19]), 'strength 50%: half way (' + ns.map(x => x.t) + ')');
  const z = [N(4, 6)]; ok(CS.quantize(z, tm, 1, { str: 0 }) === 0 && z[0].t === 4, 'strength 0%: nothing moves');
}
// range
{
  const s = song(12), tm = CS.TM(s), ns = [N(13, 12), N(17, 12)];   // 1 and 5 frames off of 12 (half a step: 6)
  CS.quantize(ns, tm, 1, { rng: 50, end: 0 }); ok(J(ns.map(x => x.t)) === J([12, 17]), 'range 50%: the near note moves, the far one stays (' + ns.map(x => x.t) + ')');
}
// swing on 1/16 (pairs of 16ths): 66% puts the second 16th of each 8th two thirds of the way
{
  const s = song(12), tm = CS.TM(s), ns = [N(0, 6), N(12, 6), N(24, 6), N(36, 6)];
  CS.quantize(ns, tm, 1, { sw: 66, end: 0 });
  ok(J(ns.map(x => x.t)) === J([0, 16, 24, 40]), 'swing 66%: off-beats to two thirds (' + ns.map(x => x.t) + ')');
  const b = [N(15, 6)]; CS.quantize(b, tm, 1, { sw: 75, end: 0 }); ok(b[0].t === 18, 'swing 75%: a note near the dotted place lands there (' + b[0].t + ')');
}
// triplets: 1/8T is 4/3 of a 16th
{
  const s = song(6), tm = CS.TM(s), ns = [N(7, 4), N(17, 4)];
  CS.quantize(ns, tm, 4 / 3, { end: 0 }); ok(J(ns.map(x => x.t)) === J([8, 16]), '1/8T: on the triplet points (' + ns.map(x => x.t) + ')');
}
// a tempo change: the grid follows the tempo map (16ths of 6, then of 4 frames from 16th 16)
{
  const s = song(6, { tempo: [{ at: 16, t16: 4 }] }), tm = CS.TM(s), F = tm.at(16);
  const ns = [N(F + 5, 4), N(F + 9, 4)]; CS.quantize(ns, tm, 1, { end: 0 });
  ok(J(ns.map(x => x.t - F)) === J([4, 8]), 'after a tempo change: 4-frame 16ths (' + ns.map(x => x.t - F) + ')');
}
// a groove (alternating 16ths of 7 and 5 frames)
{
  const s = song(6, { groove: [7, 5] }), tm = CS.TM(s);
  if (tm.simple) ok(true, 'groove: (not a song setting here: skipped)');
  else { const ns = [N(6, 3), N(13, 3)]; CS.quantize(ns, tm, 1, { end: 0 }); ok(J(ns.map(x => x.t)) === J([7, 12]), 'groove: the swung 16ths of the tempo map (' + ns.map(x => x.t) + ')'); }
}
// edges: never before 0, never shorter than a frame; a short note whose end lands on its start keeps a step
{
  const s = song(6), tm = CS.TM(s), a = [N(0, 1)], b = [N(1, 1)];
  CS.quantize(a, tm, 1, { end: 1 }); ok(a[0].t === 0 && a[0].d === 6, 'a tiny note keeps one step (' + a[0].d + ')');
  CS.quantize(b, tm, 1, { end: 1, str: 40 }); ok(b[0].t >= 0 && b[0].d >= 1, 'a weak pull keeps it at least a frame long (' + b[0].t + ',' + b[0].d + ')');
}
// the settings
{
  const o = CS.qNorm({ q: 'nope', str: 140, sw: 10, rng: -3, end: 0 });
  ok(o.q === 'grid' && o.str === 100 && o.sw === 50 && o.rng === 0 && o.end === 0, 'settings clamped (' + J(o) + ')');
  ok(J(CS.qNorm(null)) === J(CS.QDEF), 'no settings: the defaults');
}
// a real song: quantizing a demo's channel to its own grid changes no note that already sat on it
{
  const p = CS.normalize(JSON.parse(J(CS.DEMOS.fc[0].make()))), s = p.songs[0], tm = CS.TM(s);
  const id = Object.keys(s.tracks).find(k => s.tracks[k].notes.length > 20), tr = s.tracks[id];
  const on = tr.notes.filter(n => Math.abs(tm.step(n.t) - Math.round(tm.step(n.t))) < 1e-9 && Math.abs(tm.step(n.t + n.d) - Math.round(tm.step(n.t + n.d))) < 1e-9);
  const before = J(on); CS.quantize(on, tm, 1, { end: 1 }); ok(J(on) === before, 'demo ' + id + ': ' + on.length + ' notes already on 1/16 stay put');
}
console.log(fail ? fail + ' FAIL' : 'all ok'); process.exit(fail ? 1 : 0);
